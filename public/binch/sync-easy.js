/* La Binch — synchronisation à permission explicite, sans serveur tiers. */
(()=>{'use strict';
const DB='binch.sync.handles',STORE='files',KEY='grimoire-sync',SIGNATURE='binch.sync.signature.v3',AUTO_KEY='binch.sync.auto.v1',$=id=>document.getElementById(id);
const supportsFile=Boolean(window.showOpenFilePicker&&window.indexedDB);
const supportsFolder=Boolean(window.showDirectoryPicker&&window.indexedDB);
const supported=supportsFile||supportsFolder;
const DRIVE_KEY='grimoire-drive-destination',DRIVE_NAME='GrimoireSync-automatique.txt';
const supportsDrive=Boolean(window.showSaveFilePicker&&window.indexedDB);
let driveHandle=null,driveSignature=null,driveEpoch=0;
const CAPTURES=['GrimoireSync.lua','GrimoireSync-derniere-capture.json'];
let busy=false,handle=null,auto=false,timer=null,restorePanel=()=>{};
function status(msg,state='ok'){for(const id of ['binch-easy-status','binch-sync-assistant-status']){const e=$(id);if(e){e.textContent=msg;e.dataset.state=state}}}
function database(){return new Promise((resolve,reject)=>{const q=indexedDB.open(DB,1);q.onupgradeneeded=()=>{if(!q.result.objectStoreNames.contains(STORE))q.result.createObjectStore(STORE)};q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error||Error('Stockage indisponible'))})}
async function put(h,key=KEY){const db=await database();try{await new Promise((yes,no)=>{const t=db.transaction(STORE,'readwrite');t.objectStore(STORE).put(h,key);t.oncomplete=yes;t.onerror=()=>no(t.error)})}finally{db.close()}}
async function get(key=KEY){const db=await database();try{return await new Promise((yes,no)=>{const t=db.transaction(STORE,'readonly');const q=t.objectStore(STORE).get(key);q.onsuccess=()=>yes(q.result);q.onerror=()=>no(q.error)})}finally{db.close()}}
async function remove(key){const db=await database();try{await new Promise((yes,no)=>{const t=db.transaction(STORE,'readwrite');t.objectStore(STORE).delete(key);t.oncomplete=yes;t.onabort=()=>no(t.error||Error('Oubli annulé'));t.onerror=()=>no(t.error)})}finally{db.close()}}
function driveStatus(message){const el=$('binch-drive-status');if(el)el.textContent=message}
function paintDrive(){
 const button=$('binch-drive-link'), forget=$('binch-drive-forget');
 if(button)button.textContent=driveHandle?'Renouveler l’accès Drive':'Relier le fichier Drive';
 if(forget)forget.hidden=!driveHandle;
}
async function chooseDrive(){
 try{
  let next=driveHandle;
  if(!next)next=await window.showSaveFilePicker({id:'labinch-drive-prive',suggestedName:DRIVE_NAME,types:[{description:'Copie privée GrimoireSync',accept:{'text/plain':['.txt']}}],excludeAcceptAllOption:true});
  if(!next||next.name!==DRIVE_NAME)throw Error('Enregistre le fichier sous '+DRIVE_NAME+' dans ton dossier Drive privé GrimoireSync.');
  if(handle?.kind==='file'&&await next.isSameEntry?.(handle))throw Error('Le fichier source ne peut pas être la destination.');
  if(await next.requestPermission({mode:'readwrite'})!=='granted')throw Error('Écriture non autorisée.');
  await put(next,DRIVE_KEY);driveHandle=next;driveEpoch++;driveSignature=null;
  driveStatus('Fichier relié. En attente de la capture Lua du profil actif.');
  await readNow(false,false);if(auto)startAuto();
 }catch(e){if(e.name!=='AbortError')driveStatus(e.message)}finally{paintDrive()}
}
async function forgetDrive(){
 driveEpoch++;driveSignature=null;driveHandle=null;paintDrive();
 try{await remove(DRIVE_KEY);driveStatus('Copie automatique désactivée. Le fichier Drive existant n’a pas été supprimé.')}
 catch{driveStatus('Copie suspendue pour cet onglet. Le navigateur n’a pas pu oublier l’autorisation.')}
}
async function copyToDrive(file){
 const target=driveHandle,epoch=driveEpoch;
 if(!target||!file||file.name!=='GrimoireSync.lua'||file.size<32||file.size>5*1024*1024||!window.BinchSync)return;
 const signature=keyOf(file);
 if(signature===driveSignature)return;
 let stream;
 try{
  if(await target.queryPermission({mode:'readwrite'})!=='granted'){driveStatus('Autorisation expirée. Clique sur « Renouveler l’accès Drive ».');return}
  const raw=await file.text();
  if(!/^\s*GrimoireSyncDB\s*=\s*\{/.test(raw))throw Error('Ce fichier n’est pas une sauvegarde Lua GrimoireSync.');
  const capture=window.BinchSync.parsePayload(raw);
  if(!isActiveCharacter(capture)){driveStatus('Copie en pause : la capture ne correspond pas au personnage actif.');return}
  const timestamp=Number(capture.timestamp);
  if(!Number.isSafeInteger(timestamp)||timestamp<=0||timestamp*1000>Date.now()+300000)throw Error('Horodatage de capture invalide.');
  const current=await target.getFile();
  if(current.size){
   if(current.size>5*1024*1024)throw Error('Le fichier Drive n’est pas une copie GrimoireSync valide.');
   const old=await current.text();
   if(old===raw){driveSignature=signature;driveStatus('Copie Drive déjà à jour · '+savedAt(file)+'.');return}
   if(!/^\s*GrimoireSyncDB\s*=\s*\{/.test(old))throw Error('Ce fichier Drive n’est pas une copie GrimoireSync. Il reste intact.');
   const saved=window.BinchSync.parsePayload(old);
   if(saved.name!==capture.name||saved.realm!==capture.realm){driveStatus('Le fichier Drive est relié à un autre personnage : il reste intact.');return}
   if(Number(saved.timestamp)>timestamp){driveStatus('Le fichier Drive est plus récent : il reste intact.');return}
  }
  if(epoch!==driveEpoch)return;
  stream=await target.createWritable();
  await stream.write(raw);
  if(epoch!==driveEpoch){await stream.abort();return}
  await stream.close();stream=null;
  driveSignature=signature;
  driveStatus('Copie écrite dans le dossier Drive · '+savedAt(file)+'. Google Drive pour ordinateur assure l’envoi.');
 }catch(e){try{await stream?.abort()}catch{}driveStatus('Copie Drive non effectuée : '+e.message)}
}
async function currentFile(h){
 if(h.kind!=='directory')return h.getFile();
 for(const name of CAPTURES){
  try{return await (await h.getFileHandle(name)).getFile()}
  catch(e){if(e.name!=='NotFoundError')throw e}
 }
 throw Error('Aucune capture dans ce dossier pour le moment. Fais /reload en jeu et attends la copie Drive si tu passes par Drive.');
}
function keyOf(f){return [f.name,f.size,f.lastModified].join(':')}
function isActiveCharacter(snap){
 const norm=value=>String(value??'').trim().normalize('NFC').toLowerCase();
 const read=k=>{try{return JSON.parse(localStorage.getItem(k))||{}}catch{return {}}};
 const p=read('grimoire.hub.v3').data||{},last=read('grimoire.bridge.last');
 const name=norm(p.pseudo),realm=norm(p.realm)||(norm(last.name)===name?norm(last.realm):'');
 return !!name&&name!=='aventurier'&&name===norm(snap.name)&&!!realm&&realm===norm(snap.realm);
}
function savedAt(f){return f.lastModified?new Date(f.lastModified).toLocaleString('fr-FR'):'date inconnue'}
async function importFile(file,automatic=false){if(!file)throw Error('Aucun fichier sélectionné');if(file.size>20*1024*1024)throw Error('Fichier trop volumineux');if(!window.BinchSync)throw Error('Import GrimoireSync indisponible');
const signature=keyOf(file);if(automatic&&localStorage.getItem(SIGNATURE)===signature)return false;
const snap=window.BinchSync.parsePayload(await file.text());
if(automatic&&!auto)return null;
if(automatic&&!isActiveCharacter(snap)){
 status('Capture non appliquée automatiquement : vérifie le personnage et le royaume, puis clique « Actualiser » si tu veux l’importer.','warning');
 return null;
}
status('Profil reconnu : '+snap.name+' · niveau '+snap.level+' · '+snap.zone+' · enregistrement local…');
localStorage.setItem(SIGNATURE,signature); // importer may navigate/reload the page.
try{const result=window.BinchSync.importCharacter(snap);if(result===false){localStorage.removeItem(SIGNATURE);status('Import annulé, ancien profil conservé','warning')}return result!==false}
catch(e){localStorage.removeItem(SIGNATURE);throw e}
}
async function permission(h,request=false){if(!h)return false;let p=await h.queryPermission({mode:'read'});if(p!=='granted'&&request)p=await h.requestPermission({mode:'read'});return p==='granted'}
async function readNow(request=false,automatic=false){if(busy)return;busy=true;try{if(!handle)handle=await get();if(!handle){status('Aucun fichier mémorisé : choisis le dossier de capture GrimoireSync','warning');return}if(!await permission(handle,request)){status('Accès au fichier non autorisé. Clique « Actualiser » pour renouveler la permission.','warning');return}const file=await currentFile(handle);if(automatic&&!auto)return;await copyToDrive(file);const changed=await importFile(file,automatic);if(changed===false&&automatic)status('Aucune nouvelle sauvegarde depuis le dernier import · dernière écriture : '+savedAt(file)+'.');else if(changed)status('Import effectué depuis '+file.name+' · dernière écriture : '+savedAt(file)+'.')}catch(e){status('Lecture impossible : '+e.message,'error')}finally{busy=false;paint()}}
async function choose(folder){
 try{
  const next=folder?await window.showDirectoryPicker({id:'labinch-grimoire',mode:'read'}):(await window.showOpenFilePicker({multiple:false,types:[{description:'Capture GrimoireSync',accept:{'text/plain':['.lua','.txt'],'application/json':['.json']}}]}))[0];
  if(!next)return;
  await put(next);handle=next;
  status(folder?'Dossier mémorisé : seule la capture GrimoireSync est lue.':'Fichier mémorisé pour ce navigateur.');
  await readNow(true,false);if(auto)startAuto();
 }catch(e){if(e.name!=='AbortError')status('Sélection impossible : '+e.message,'error')}paint();
}
function paint(){
 const d=$('binch-easy-folder'),a=$('binch-easy-action'),b=$('binch-easy-refresh'),c=$('binch-easy-auto');
 if(d)d.textContent=handle?.kind==='directory'?'Changer de dossier':'Choisir le dossier de capture';
 if(a)a.textContent=handle?.kind==='file'?'Changer de fichier':'Choisir un fichier';
 if(b)b.disabled=!handle;
 if(c){c.checked=auto;c.disabled=!handle}
}
async function refresh(){
 await readNow(true,false);
 if(auto){try{if(await permission(handle))startAuto()}catch{}}
}
function resumeAuto(){
 restorePanel();
 if(!auto||document.visibilityState!=='visible')return;
 readNow(false,true).finally(startAuto);
}
function stopAuto(){if(timer){clearTimeout(timer);timer=null}}
function startAuto(){
 stopAuto();
 if(!auto||document.visibilityState!=='visible'||!handle)return;
 timer=setTimeout(async()=>{
  timer=null;
  if(!auto||document.visibilityState!=='visible')return;
  await readNow(false,true);
  // A bounded cadence; no intervals accumulate while WoW has focus.
  startAuto();
 },30000);
}
async function toggleAuto(e){auto=Boolean(e.target.checked);if(auto){if(!handle){auto=false;status('Sélectionne d’abord ton fichier','warning')}else if(!await permission(handle,true)){auto=false;status('Le navigateur demande ton autorisation de lecture','warning')}else{status('Surveillance active tant que cet onglet est ouvert. /reload met à jour le fichier.');await readNow(false,true)}}else status('Surveillance mise en pause.');localStorage.setItem(AUTO_KEY,auto?'1':'0');startAuto();paint()}
function pinInVisibleSlot(slot,box){
 if(!slot)return;
 // Some legacy UI builders move existing panels while setting up their own slots.
 // Repair only removal from the visible slot; reuse this node to keep its handlers and live state.
 let remaining=3;
 const pin=()=>{if(box.parentNode!==slot&&remaining>0){remaining--;slot.prepend(box)}};
 restorePanel=()=>{remaining=3;pin()};
 pin();
 if(typeof MutationObserver!=='undefined')new MutationObserver(pin).observe(slot,{childList:true});
}
async function mount(){
 const slot=$('binch-easy-sync-slot'),host=slot||$('grimoire-bridge');
 if(!host||$('binch-easy-sync'))return;
 const box=document.createElement('div');box.id='binch-easy-sync';box.className='binch-easy-panel';
box.innerHTML='<div class="binch-easy-heading"><div><span class="binch-easy-eyebrow">Synchronisation · mode facile</span><h3>Ton personnage, sans ressaisie</h3><p>Installe GrimoireSync une fois, fais <code>/reload</code> en jeu. Choisis ici le dossier qui contient <code>GrimoireSync.lua</code> (ou le dossier Drive de capture), puis active le suivi automatique.</p></div><span class="binch-easy-mark" aria-hidden="true">↻</span></div>'+
(supported?'<div class="binch-easy-actions">'+(supportsFolder?'<button type="button" id="binch-easy-folder">Choisir le dossier de capture</button>':'')+(supportsFile?'<button type="button" id="binch-easy-action">Choisir un fichier</button>':'')+'<button type="button" id="binch-easy-refresh">Actualiser</button></div><label class="binch-easy-toggle"><input type="checkbox" id="binch-easy-auto"><span><strong>Suivre automatiquement les prochains /reload</strong><small>Lecture à ton retour dans l’onglet puis toutes les 30 secondes tant qu’il est visible. Le dossier est recommandé si WoW ou Drive remplace le fichier. Sans l’option Drive, la capture reste sur cet appareil.</small></span></label><p id="binch-easy-status" role="status" aria-live="polite">Aucun fichier sélectionné.</p><div class="binch-easy-explain">Ton navigateur peut demander à nouveau l’autorisation au prochain lancement. Sinon, utilise le bouton d’import manuel situé plus bas.</div>':'<div class="binch-easy-explain">Le suivi local est disponible sur Chrome et Edge compatibles sur PC. Ici, utilise l’import manuel plus bas (capture Lua ou JSON Drive).</div><p id="binch-easy-status" role="status">Import manuel disponible.</p>');if(supported&&supportsDrive)box.insertAdjacentHTML('beforeend','<details class="binch-easy-explain"><summary>Copie vers mon Google Drive privé</summary><p>Choisis <strong>Mon Drive → GrimoireSync</strong> dans le lecteur Google Drive de Windows. Seul le fichier <code>GrimoireSync-automatique.txt</code> reçoit la sauvegarde Lua. La copie se fait au retour dans La Binch et pendant que l’onglet est visible, si le suivi automatique est activé.</p><div class="binch-easy-actions"><button type="button" id="binch-drive-link">Relier le fichier Drive</button><button type="button" id="binch-drive-forget" hidden>Arrêter la copie</button></div><p id="binch-drive-status" role="status">Aucun fichier Drive relié.</p></details>');host.prepend(box);pinInVisibleSlot(slot,box);
if(!supported)return;
if(supportsDrive){
 $('binch-drive-link')?.addEventListener('click',chooseDrive);
 $('binch-drive-forget')?.addEventListener('click',forgetDrive);
 try{driveHandle=await get(DRIVE_KEY)||null;if(driveHandle)driveStatus('Fichier Drive relié.')}catch{driveStatus('Mémorisation du fichier Drive indisponible.')}
 paintDrive();
}
try{handle=await get()}catch(e){status('Mémorisation indisponible : '+e.message,'warning')}
$('binch-easy-folder')?.addEventListener('click',()=>choose(true));$('binch-easy-action')?.addEventListener('click',()=>choose(false));$('binch-easy-refresh').addEventListener('click',refresh);$('binch-easy-auto').addEventListener('change',toggleAuto);paint();
if(handle){auto=localStorage.getItem(AUTO_KEY)==='1';paint();status(auto?'Suivi automatique enregistré. Contrôle de la permission de lecture…':'Fichier mémorisé : clique sur Actualiser, ou active le suivi automatique.');try{if(auto&&await permission(handle)){await readNow(false,true);startAuto()}else if(auto){status('Suivi mémorisé, mais permission expirée : clique sur Actualiser pour la renouveler.','warning')}}catch(e){status('Accès au fichier : '+e.message,'warning')}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')resumeAuto();else stopAuto()});
window.addEventListener('focus',resumeAuto);
window.addEventListener('pagehide',stopAuto);
window.addEventListener('pageshow',e=>{if(e.persisted)resumeAuto()});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();
