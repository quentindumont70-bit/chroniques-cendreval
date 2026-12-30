(function(){
'use strict';
const KEY='big-cthu-anniversaires-v1', MAX=250, BACKUP_LIMIT=100000, BACKUP_HEADER='BIG CTHU - ANNIVERSAIRES V1', MONTHS=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
const localDay=new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Paris',day:'numeric',month:'numeric',year:'numeric'});
const now=()=>{const p=Object.fromEntries(localDay.formatToParts(new Date()).map(x=>[x.type,Number(x.value)]));return {year:p.year,month:p.month,day:p.day};};
const epoch=(y,m,d)=>Date.UTC(y,m-1,d);
const daysIn=(y,m)=>new Date(Date.UTC(y,m,0)).getUTCDate();
const textDate=(d,m)=>(d===1?'1ᵉʳ':d)+' '+MONTHS[m-1];
function clean(o,today=now()){
 if(!o||typeof o.name!=='string')return null;
 const name=o.name.trim().replace(/\s+/gu,' ').normalize('NFC');
 const day=o.day,month=o.month,year=o.year??null;
 if(!name||name.length>80||/[\u0000-\u001f\u007f]/u.test(name)||!Number.isInteger(day)||!Number.isInteger(month)||month<1||month>12||day<1||day>daysIn(2000,month))return null;
 if(year!==null&&(!Number.isInteger(year)||year<1900||year>today.year||daysIn(year,month)<day||epoch(year,month,day)>epoch(today.year,today.month,today.day)))return null;
 return {name,day,month,year};
}
const key=x=>[x.name.toLocaleLowerCase('fr'),x.month,x.day].join('|');
function nextFor(x,today=now()){
 let y=today.year;
 const target=t=>epoch(t,x.month,Math.min(x.day,daysIn(t,x.month)));
 const t=epoch(today.year,today.month,today.day);
 if(target(y)<t)y++;
 const date=new Date(target(y));
 return {x,y,date,distance:(target(y)-t)/86400000};
}
function ordered(list,today=now()){return list.map(x=>nextFor(x,today)).sort((a,b)=>a.distance-b.distance||a.x.name.localeCompare(b.x.name,'fr'));}
const searchWords=s=>s.toLocaleLowerCase('fr').normalize('NFD').replace(/\p{M}/gu,'').replace(/œ/gu,'oe').replace(/æ/gu,'ae').split(/[^\p{L}\p{N}]+/u).filter(Boolean);
function matchesName(name,query){
 const words=searchWords(query), haystack=searchWords(name).join(' ');
 return words.every(word=>haystack.includes(word));
}
function birthdayDigest(raw,today=now()){
 if(raw===null)return {state:'ready',today:[],upcoming:[]};
 try{const rows=JSON.parse(raw);if(!Array.isArray(rows)||rows.length>MAX)throw Error();const valid=rows.map(x=>clean(x,today));if(valid.some(x=>!x))throw Error();const all=ordered([...new Map(valid.map(x=>[key(x),x])).values()],today);return {state:'ready',today:all.filter(x=>x.distance===0).map(x=>x.x.name),upcoming:all.filter(x=>x.distance>0&&x.distance<=7).map(x=>({name:x.x.name,distance:x.distance,date:x.date.toISOString().slice(0,10)}))};}catch{return {state:'error',today:[],upcoming:[]}}
}
function birthdayNamesForDay(raw,today=now()){
 try{
  const list=JSON.parse(raw);
  if(!Array.isArray(list)||list.length>MAX)return [];
  const valid=list.map(x=>clean(x,today));
  if(valid.some(x=>!x))return [];
  return [...new Set(ordered(valid,today).filter(x=>x.distance===0).map(x=>x.x.name))];
 }catch{return [];}
}
function importCandidates(raw,today=now()){
 if(!raw||raw.v!==1||!Array.isArray(raw.people)||!raw.people.length||raw.people.length>20) return null;
 const entries=raw.people.map(x=>clean(x,today));
 if(entries.some(x=>!x))return null;
 return [...new Map(entries.map(x=>[key(x),x])).values()];
}
function parseHash(hash,today=now()){
 if(typeof hash!=='string'||!hash.startsWith('#ajout=')||hash.length>6500)return null;
 try{return importCandidates(JSON.parse(decodeURIComponent(hash.slice(7))),today);}catch{return null;}
}
function parsePaste(input,source,today=now()){
 const raw=typeof input==='string'?input.trim():'';
 if(!raw||raw.length>7000)return null;
 if(raw.startsWith('#'))return parseHash(raw,today);
 if(/^[a-z][a-z0-9+.-]*:\/\//i.test(raw)){
  try{
   const url=new URL(raw);
   if(url.origin!==source?.origin||url.pathname!==source?.pathname||url.search||url.username||url.password)return null;
   return parseHash(url.hash,today);
  }catch{return null;}
 }
 const lines=raw.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
 if(lines.length>20)return null;
 const people=lines.map(line=>{
  const m=line.match(/^([^;\n]{1,80})\s*;\s*(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?$/u);
  return m?{name:m[1],day:Number(m[2]),month:Number(m[3]),year:m[4]?Number(m[4]):null}:null;
 });
 return importCandidates({v:1,people},today);
}
function formatBackup(list){
 const dd=n=>String(n).padStart(2,'0');
 return [BACKUP_HEADER,...list.map(x=>x.name+'\t'+dd(x.day)+'/'+dd(x.month)+(x.year?'/'+x.year:''))].join('\n')+'\n';
}
function parseBackup(raw,today=now()){
 if(typeof raw!=='string'||raw.length>30000)return null;
 const lines=raw.replace(/^\uFEFF/u,'').trimEnd().split(/\r?\n/);
 if(lines.shift()!==BACKUP_HEADER||lines.length<1||lines.length>MAX)return null;
 const rows=lines.map(line=>{
  const m=line.match(/^([^\t\r\n]{1,80})\t(\d{2})\/(\d{2})(?:\/(\d{4}))?$/u);
  return m?clean({name:m[1],day:Number(m[2]),month:Number(m[3]),year:m[4]?Number(m[4]):null},today):null;
 });
 if(rows.some(x=>!x))return null;
 return [...new Map(rows.map(x=>[key(x),x])).values()];
}
function merge(list,incoming){
 const known=new Set(list.map(key)), added=incoming.filter(x=>{const k=key(x);if(known.has(k))return false;known.add(k);return true;});
 if(added.length+list.length>MAX)throw Error('Le carnet est plein.');
 return [...list,...added];
}
if(typeof module!=='undefined'&&module.exports){module.exports={clean,nextFor,ordered,importCandidates,parseHash,parsePaste,formatBackup,parseBackup,merge,key,matchesName,birthdayNamesForDay,birthdayDigest};return;}
const $=id=>document.getElementById(id);
const cockpit=$('cockpit-birthdays'),compact=$('compactBirthdays');
if(cockpit||compact){
 const names=$('cockpit-birthday-names');
 const refresh=()=>{
  const local=document.body?.dataset?.cockpitView==='local';let allowed=!local;try{allowed=allowed||JSON.parse(document.body.dataset.localPulseScope||'null')?.includes('agenda')===true}catch{}
  // The legacy personal birthday pill was hidden for Steph: keep the compact
  // card on the same personal profile, and never read the hidden carnet.
  allowed=allowed&&document.body?.dataset?.profile!=='steph';
  if(compact)compact.hidden=!allowed;
  if(!allowed){if(cockpit)cockpit.hidden=true;if(names)names.textContent='';if(compact){$('compactBirthdayCount').textContent='';$('compactBirthdayNext').textContent=''}return}
  let digest;try{digest=birthdayDigest(localStorage.getItem(KEY))}catch{digest={state:'error',today:[],upcoming:[]}}
  const found=digest.today,label=found.join(' · ');if(names&&names.textContent!==label)names.textContent=label;if(cockpit)cockpit.hidden=!found.length;
  if(compact){const short=a=>a.slice(0,2).join(' · ')+(a.length>2?' +'+(a.length-2):'');$('compactBirthdayCount').textContent=digest.state==='error'?'Carnet à vérifier':found.length?found.length+' aujourd’hui'+(digest.upcoming.length?' · '+digest.upcoming.length+' à venir':''):digest.upcoming.length?digest.upcoming.length+' dans 7 jours':'Aucun dans 7 jours';const near=digest.upcoming[0];$('compactBirthdayNext').textContent=found.length?short(found):near?near.name+' · '+(near.distance===1?'demain':'dans '+near.distance+' jours'):'Ouvrir le carnet';}
 };
 refresh();
 window.addEventListener('pageshow',refresh);
 window.addEventListener('focus',refresh);document.addEventListener('bigcthu:pulse-scope',refresh);
 if(typeof MutationObserver==='function'&&document.body)new MutationObserver(refresh).observe(document.body,{attributes:true,attributeFilter:['data-profile']});
 window.addEventListener('storage',e=>{if(e.key===KEY||e.key===null)refresh();});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});
 setInterval(()=>{if(!document.hidden)refresh();},60000);
 return;
}
if(!$('birthday-form'))return;
let entries=[],editing=null,pending=[],readable=true,selectionVersion=0,previewOrigin='';
const status=x=>{$('status').textContent=x;};
function load(){
 try{
  const raw=localStorage.getItem(KEY);const obj=raw===null?[]:JSON.parse(raw);
  if(!Array.isArray(obj)||obj.length>MAX)throw Error();
  entries=obj.map(x=>{const p=clean(x);if(!p)throw Error();return p;});
 }catch{readable=false;status('Impossible de lire le carnet sur cet appareil. Rien n’a été effacé.');$('save').disabled=true;$('seed-add').disabled=true;}
}
function persist(list){
 if(!readable)return false;
 try{localStorage.setItem(KEY,JSON.stringify(list));entries=list;return true;}
 catch{status('Impossible d’enregistrer sur cet appareil. Le carnet précédent est intact.');return false;}
}
const el=(tag,txt)=>{const a=document.createElement(tag);if(txt!==undefined)a.textContent=txt;return a;};
const delta=n=>n===0?'Aujourd’hui':n===1?'Demain':'Dans '+n+' jours';
function render(){
 $('backup-save').disabled=!readable||!entries.length;
 const sorted=ordered(entries),next=$('next');
 const available=readable&&sorted.length>0;
 $('birthday-find').hidden=!available;$('quick-find').hidden=!available;
 $('quick-add').disabled=!readable;
 $('empty').hidden=!readable||available;
 if(sorted.length){const top=sorted[0];next.replaceChildren(el('strong',top.x.name),el('br'),document.createTextNode(delta(top.distance)+' · '+textDate(top.date.getUTCDate(),top.date.getUTCMonth()+1)));}else next.textContent='Aucune date enregistrée.';
 renderList(sorted);
}
function renderList(sorted=ordered(entries)){
 const query=$('birthday-search').value.trim(),list=$('birthdays');
 const filtered=sorted.filter(item=>matchesName(item.x.name,query));
 list.replaceChildren();$('birthday-clear').hidden=!query;
 $('birthday-count').textContent=!query?'':!filtered.length?'Aucun proche trouvé.':filtered.length+' résultat'+(filtered.length===1?'':'s')+'.';
 for(const item of filtered){
  const x=item.x,row=el('li'),info=el('div'),action=el('div');action.className='actions';
  info.append(el('strong',x.name),el('small',textDate(x.day,x.month)+(x.year?' '+x.year:'')+' · '+delta(item.distance)));
  const edit=el('button','Modifier'),del=el('button','Supprimer');edit.type=del.type='button';
  edit.setAttribute('aria-label','Modifier '+x.name);del.setAttribute('aria-label','Supprimer '+x.name);
  edit.onclick=()=>begin(x);del.onclick=()=>{if(!confirm('Supprimer l’anniversaire de '+x.name+' ?'))return;if(persist(entries.filter(y=>key(y)!==key(x)))){if(editing===key(x))reset();render();status('Anniversaire supprimé.');}};
  action.append(edit,del);row.append(info,action);list.append(row);
 }
}
function reset(){editing=null;$('quick-add').hidden=false;$('birthday-form').reset();$('form-title').textContent='Ajouter un anniversaire';$('save').textContent='Ajouter';$('cancel').hidden=true;}
function begin(x){editing=key(x);$('quick-add').hidden=true;$('name').value=x.name;$('day').value=x.day;$('month').value=x.month;$('year').value=x.year??'';$('form-title').textContent='Modifier un anniversaire';$('save').textContent='Enregistrer';$('cancel').hidden=false;$('name').focus();}
for(let i=1;i<=31;i++){const o=el('option',i);o.value=i;$('day').append(o);}
MONTHS.forEach((m,i)=>{const o=el('option',m);o.value=i+1;$('month').append(o);});$('year').max=now().year;
$('quick-add').onclick=()=>$('name').focus();
$('quick-find').onclick=()=>$('birthday-search').focus();
$('birthday-search').addEventListener('input',()=>renderList());
$('birthday-clear').onclick=()=>{$('birthday-search').value='';renderList();$('birthday-search').focus();};
$('cancel').onclick=()=>{reset();status('Modification annulée.');};
$('birthday-form').addEventListener('submit',e=>{
 e.preventDefault();const p=clean({name:$('name').value,day:Number($('day').value),month:Number($('month').value),year:$('year').value?Number($('year').value):null});
 if(!p){status('Vérifie le prénom et la date. L’année est facultative.');return;}
 if(entries.some(x=>key(x)===key(p)&&key(x)!==editing)){status('Cet anniversaire est déjà dans ton carnet.');return;}
 if(!editing&&entries.length>=MAX){status('Le carnet est plein.');return;}
 const edited=!!editing;
 if(persist(edited?entries.map(x=>key(x)===editing?p:x):[...entries,p])){if(!matchesName(p.name,$('birthday-search').value))$('birthday-search').value='';reset();render();status(edited?'Anniversaire mis à jour.':'Anniversaire ajouté.');}
});
function showPreview(candidates,focus=false){
 pending=[];$('seed-panel').hidden=true;
 if(!candidates)return false;
 const known=new Set(entries.map(key));
 pending=candidates.filter(x=>!known.has(key(x)));
 if(!pending.length)return true;
 $('seed-items').textContent=pending.map(x=>x.name+' · '+textDate(x.day,x.month)+(x.year?' '+x.year:'')).join('\n');
 $('seed-panel').hidden=false;
 if(focus)$('seed-title').focus();
 return true;
}
$('paste-preview').onclick=()=>{
 selectionVersion++;previewOrigin='paste';
 const valid=showPreview(parsePaste($('birth-paste').value,location),true);
 $('paste-status').textContent=!valid?'Liste non reconnue. Colle un lien Anniversaires de Big Cthu, ou une ligne par date : Prénom ; JJ/MM.':pending.length?'Vérifie les dates ci-dessus puis confirme leur ajout.':'Toutes ces dates sont déjà dans ton carnet.';
};
function readSeed(){
 const h=location.hash;if(!h.startsWith('#ajout='))return;
 selectionVersion++;previewOrigin='link';
 try{history.replaceState(null,'',location.pathname+location.search);}catch{}
 if(!showPreview(parseHash(h)))status('Ce lien d’ajout ne contient pas de date valide.');
 else if(!pending.length)status('Toutes ces dates sont déjà dans ton carnet.');
}
$('seed-cancel').onclick=()=>{selectionVersion++;pending=[];$('seed-panel').hidden=true;};
$('seed-add').onclick=()=>{
 if(!pending?.length)return;
 try{
  const merged=merge(entries,pending),n=merged.length-entries.length;
  if(n&&!persist(merged))return;
  $('seed-cancel').click();$('birth-paste').value='';render();const result=n?n+' anniversaire'+(n>1?'s ajoutés.':' ajouté.'):'Déjà dans ton carnet.';status(result);if(previewOrigin==='backup')$('backup-status').textContent=result;else $('paste-status').textContent=result;
 }catch(e){status(e.message);}
};
$('backup-save').onclick=()=>{
 if(!readable||!entries.length)return;
 let objectURL='';
 try{
  objectURL=URL.createObjectURL(new Blob([formatBackup(entries)],{type:'text/plain;charset=utf-8'}));
  const link=el('a');link.href=objectURL;link.download='Big-Cthu-anniversaires.txt';document.body.append(link);
  try{link.click();}finally{link.remove();}
  $('backup-status').textContent='Sauvegarde préparée. Retrouve le fichier dans tes téléchargements ou dans Fichiers.';
 }catch{$('backup-status').textContent='La sauvegarde n’a pas pu être préparée.';}
 finally{if(objectURL)setTimeout(()=>URL.revokeObjectURL(objectURL),30000);}
};
$('backup-load').addEventListener('change',async e=>{
 const ticket=++selectionVersion, file=e.target.files?.[0];e.target.value='';
 if(!file)return;
 showPreview(null);previewOrigin='backup';
 if(file.size>BACKUP_LIMIT){$('backup-status').textContent='Ce fichier est trop volumineux.';return;}
 try{
  const candidates=parseBackup(await file.text());
  if(ticket!==selectionVersion)return;
  const valid=showPreview(candidates,true);
  $('backup-status').textContent=!valid?'Ce fichier n’est pas une sauvegarde Anniversaires valide. Rien n’a été modifié.':pending.length?'Vérifie les dates ci-dessus puis confirme leur ajout.':'Toutes ces dates sont déjà dans ton carnet.';
 }catch{if(ticket===selectionVersion)$('backup-status').textContent='Impossible de lire ce fichier. Rien n’a été modifié.';}
});
load();render();readSeed();window.addEventListener('hashchange',readSeed);window.addEventListener('pageshow',render);
})();
