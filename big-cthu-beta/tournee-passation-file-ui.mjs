import {makePassationPdf} from './tournee-passation-pdf.mjs';
// DOM controls for the local encrypted replacement dossier. No remote storage.
import {makePassationFile,openPassationFile,MAX_FILE_BYTES} from './tournee-passation-file-v1.mjs';
function node(parent,tag,text){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;parent.append(n);return n}
function button(parent,text){const b=node(parent,'button',text);b.type='button';b.className='btn ghost';return b}
function inputLabel(parent,text,type){const l=node(parent,'label',text),i=node(l,'input');i.type=type;i.style.display='block';i.style.width='100%';return i}
export function mountPassationFileExport(host,{packet,valid,equipeParId,partial=false,validateFresh=async()=>true,validateReady=()=>false}){
 const count=Object.values(packet.photos).reduce((n,L)=>n+L.length,0);
 const pdfTitle=node(host,'h4','PDF daté · prêt à ouvrir');
 node(host,'p','Le PDF s’ouvre dans un lecteur PDF, sans ChatGPT. Il n’est pas chiffré par lui-même : privilégie la messagerie professionnelle sécurisée (MonSisra/MSSanté) et vérifie le destinataire autorisé. Évite les liens publics, messageries ordinaires et sauvegardes non sécurisées.');
 const pdfState=node(host,'p','Vérification du document…');pdfState.setAttribute('role','status');
 // Décor désactivable avant d'enregistrer.
 let zen=true;
 const zenLabel=node(host,'label'),zenBox=node(zenLabel,'input');zenBox.type='checkbox';zenBox.checked=zen;node(zenLabel,'span',' 🍃 Ambiance zen (accueil, feuilles, proverbes)');
 try{let pdf,revision=0,armed=null,preparing=false,sharing=false,share=null,expiryTimer=null,watcher=null;
  const clearReady=(message='')=>{armed=null;if(expiryTimer!==null){clearTimeout(expiryTimer);expiryTimer=null}watcher?.abort();watcher=null;if(share){share.textContent='Préparer le partage sécurisé du PDF';share.disabled=preparing||sharing}if(message&&host.isConnected)pdfState.textContent=message};
  const build=()=>{clearReady();revision++;pdf=null;pdf=makePassationPdf(packet,{zen,equipeParId});pdfState.textContent='PDF prêt · '+pdf.patients+' fiche(s) · '+pdf.photos+' photo(s) · '+pdf.pages+' pages · '+(pdf.bytes.length/1048576).toFixed(2)+' Mo. Aucun envoi effectué.'};build();
  zenBox.onchange=()=>{zen=zenBox.checked;try{build()}catch(e){pdfState.textContent=e.message||'PDF non créé.'}};
  const live=()=>host.isConnected&&valid()&&Date.now()<=packet.exp;
  const freshPdf=async()=>{try{if(!live()||!await validateFresh()||!live())throw Error('Source modifiée ou période expirée : ferme et génère à nouveau. Aucun PDF transmis.');return true}catch(e){if(host.isConnected)pdfState.textContent=e.message;return false}};
  const savePdf=button(host,'Enregistrer le PDF dans Fichiers');savePdf.onclick=async()=>{clearReady();const mine=revision;if(!pdf||!await freshPdf()||mine!==revision||!pdf)return;const u=URL.createObjectURL(new Blob([pdf.bytes],{type:'application/pdf'}));const a=document.createElement('a');a.href=u;a.download=pdf.filename;a.rel='noopener';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);pdfState.textContent='Enregistrement demandé. Vérifie le PDF dans Fichiers, puis joins-le directement dans ta messagerie professionnelle.'};
  const fallback='Partage non confirmé. Enregistre le PDF dans Fichiers, puis joins-le directement dans ta messagerie professionnelle.';
  const makeFile=()=>new File([pdf.bytes],pdf.filename,{type:'application/pdf'});
  const canShare=file=>{try{return !!navigator.canShare({files:[file]})}catch{return false}};
  // Web Share needs transient user activation. A slow inventory verification
  // cannot run inside the final native-share gesture. The verified immutable
  // file is armed briefly, invalidated on source/visibility changes.
  if(typeof File==='function'&&typeof navigator.share==='function'&&typeof navigator.canShare==='function'&&pdf&&canShare(makeFile())){
   share=button(host,'Préparer le partage sécurisé du PDF');
   share.onclick=()=>{
    if(preparing||sharing)return;
    const r=armed;
    if(r){
     let ok=false;try{ok=live()&&revision===r.revision&&Date.now()<=r.until&&document.visibilityState!=='hidden'&&validateReady()&&canShare(r.file)}catch{}
     clearReady();if(!ok){pdfState.textContent='Vérification expirée ou source modifiée. Prépare de nouveau le partage.';return}
     if(navigator.userActivation&&navigator.userActivation.isActive===false){pdfState.textContent=fallback;return}
     // No asynchronous work, no promise await, before navigator.share().
     sharing=true;share.disabled=true;let dispatched;
     try{dispatched=navigator.share({files:[r.file]})}catch{sharing=false;share.disabled=false;pdfState.textContent=fallback;return}
     Promise.resolve(dispatched).then(()=>{if(host.isConnected)pdfState.textContent='Le système a accepté le partage. Vérifie l’envoi dans la messagerie choisie.'},()=>{if(host.isConnected)pdfState.textContent=fallback}).finally(()=>{sharing=false;if(host.isConnected)share.disabled=false});
     return;
    }
    if(!pdf||!live())return;preparing=true;share.disabled=true;const mine=revision,pendingPdf=pdf;
    pdfState.textContent='Vérification de la période et des photos avant partage…';
    // Guard the verification itself against modification and a tab hidden or
    // external storage change. All handlers are removed on expiry or use.
    let changed=false;watcher?.abort();const controller=new AbortController();watcher=controller;
    const invalidate=()=>{changed=true;clearReady('Source modifiée ou fenêtre quittée : prépare de nouveau le partage.')};
    for(const ev of ['tournee-photo-copy-changed','visibilitychange'])document.addEventListener(ev,invalidate,{signal:controller.signal});
    for(const ev of ['storage','pagehide','blur'])window.addEventListener(ev,invalidate,{signal:controller.signal});
    (async()=>{try{
     if(!await freshPdf()||changed||watcher!==controller||mine!==revision||pdf!==pendingPdf||!live()||document.visibilityState==='hidden'||!validateReady()){clearReady('Source modifiée, période expirée ou fenêtre quittée : génère ou prépare de nouveau. Aucun PDF transmis.');return}
     const file=makeFile();if(!canShare(file)){clearReady(fallback);return}
     armed={revision:mine,file,until:Date.now()+15000};share.textContent='Partager maintenant le PDF';pdfState.textContent='PDF vérifié. Touche « Partager maintenant le PDF » dans les 15 secondes ; choisis uniquement la messagerie professionnelle.';
     expiryTimer=setTimeout(()=>clearReady('Vérification expirée. Prépare de nouveau le partage.'),15000);
    }catch{clearReady(fallback)}finally{preparing=false;if(host.isConnected)share.disabled=false}})();
   };
  }else node(host,'p','Le partage direct de fichier n’est pas disponible sur cet appareil. Enregistre le PDF dans Fichiers puis joins-le dans la messagerie professionnelle.');

 }catch(e){pdfState.textContent=e.message||'PDF non créé.'}
 const title=node(host,'h4','Alternative · dossier chiffré');
 node(host,'p','Ce dossier conserve les '+count+' photo(s) sélectionnée(s), sans les réduire une seconde fois. '+(partial?'La sélection est partielle ; des photos restent exclues. ':'')+'Le fichier chiffré et son code doivent être transmis séparément à la personne autorisée, par un canal adapté. Le lien d’ouverture seul ne contient aucune donnée. Ce n’est ni un accès nominatif, ni une synchronisation, ni un hébergement HDS.');
 const make=button(host,'Préparer le dossier et son code');
 const status=node(host,'p','Rien n’a été envoyé.');status.setAttribute('role','status');
 const output=node(host,'div');
 const live=()=>host.isConnected&&valid();
 let generation=0;
 make.onclick=async()=>{
  if(!live())return;
  const mine=++generation;make.disabled=true;output.replaceChildren();status.textContent='Préparation locale…';
  try{
   if(!await validateFresh())throw Error('Source modifiée : ferme et génère à nouveau.');
   const r=await makePassationFile(packet);
   if(!live()||mine!==generation)return;
   status.textContent='Dossier préparé et vérifié · '+r.patients+' fiche(s) · '+r.photos+' photo(s). Garde le code en dehors du fichier.';
   const save=button(output,'Enregistrer le fichier chiffré dans Fichiers');
   save.onclick=async()=>{
    if(!live()||mine!==generation)return;
    try{if(!await validateFresh())throw Error('Source modifiée. Génère à nouveau.')}catch(e){status.textContent=e.message;return}
    if(!live()||mine!==generation)return;
    const url=URL.createObjectURL(new Blob([r.bytes],{type:'application/octet-stream'}));
    const a=document.createElement('a');a.href=url;a.download=r.filename;a.rel='noopener';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
    status.textContent='Téléchargement demandé. Vérifie que le fichier est présent dans Fichiers. Aucun envoi effectué.';
   };
   const show=button(output,'Afficher le code séparé');
   const code=node(output,'input');code.type='text';code.readOnly=true;code.autocomplete='off';code.spellcheck=false;code.hidden=true;code.setAttribute('aria-label','Code séparé du dossier');
   show.onclick=()=>{if(!live()||mine!==generation)return;code.hidden=!code.hidden;code.value=code.hidden?'':r.code;show.textContent=code.hidden?'Afficher le code séparé':'Masquer le code';if(!code.hidden){code.focus();code.select()}};
   const copy=button(output,'Copier uniquement le code');
   copy.onclick=async()=>{if(!live()||mine!==generation)return;try{await navigator.clipboard.writeText(r.code);status.textContent='Code copié. Transmets-le séparément au destinataire autorisé.'}catch{code.hidden=false;code.value=r.code;code.focus();code.select();status.textContent='Sélectionne et copie le code.'}};
   const openURL=new URL(location.href);openURL.hash='';openURL.search='?passation-fichier=1';
   const base=node(output,'input');base.readOnly=true;base.value=openURL.href;base.setAttribute('aria-label','Lien public ouvrant le dossier local');base.style.width='100%';
   const copyLink=button(output,'Copier le lien d’ouverture (aucune donnée)');
   copyLink.onclick=async()=>{if(!live()||mine!==generation)return;try{await navigator.clipboard.writeText(openURL.href);status.textContent='Lien d’ouverture copié. Il ne contient ni le dossier ni son code.'}catch{base.focus();base.select()}};
   node(output,'p','Après la période, l’application refuse le dossier. Cela ne peut pas retirer une copie déjà reçue : vérifier l’identité du destinataire et lui demander de supprimer le fichier à la fin.');
  }catch(e){if(live())status.textContent=e.message||'Dossier non préparé.'}finally{if(live())make.disabled=false}
 };
 return title;
}
export function mountPassationFileOpen(host,{onOpen}){
 const title=node(host,'h1','Ouvrir une passation chiffrée');title.tabIndex=-1;
 node(host,'p','Ouvre uniquement le fichier reçu du titulaire autorisé. Le code séparé reste dans cet appareil, n’est pas envoyé et n’est pas conservé. Lecture seule, sans modifier une Tournée locale.');
 const file=inputLabel(host,'Fichier chiffré reçu','file');file.accept='.tournee,application/octet-stream';
 const code=inputLabel(host,'Code reçu séparément','password');code.autocomplete='off';code.spellcheck=false;code.maxLength=60;
 const go=button(host,'Ouvrir en lecture seule');
 const status=node(host,'p','Aucun dossier ouvert.');status.setAttribute('role','status');
 let busy=false;
 go.onclick=async()=>{
  if(busy||!host.isConnected)return;
  const f=file.files?.[0],value=code.value;
  if(!f||f.size>MAX_FILE_BYTES){status.textContent='Sélectionne un dossier chiffré de 25 Mo maximum.';return}
  busy=true;go.disabled=file.disabled=code.disabled=true;status.textContent='Vérification locale du fichier…';
  try{
   const g=await openPassationFile(await f.arrayBuffer(),value);
   if(!host.isConnected)return;
   code.value='';file.value='';onOpen(g);
  }catch(e){if(host.isConnected)status.textContent=e.message||'Dossier non ouvert.'}finally{if(host.isConnected){go.disabled=file.disabled=code.disabled=false;busy=false}}
 };
 title.focus();
}
