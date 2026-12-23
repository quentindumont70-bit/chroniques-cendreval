/* La Binch · point de départ choisi explicitement et comparaison de relevés datés. */
(()=>{'use strict';
const KEY='binch.command.checkpoint.v1',MAX_CHARS=20,MAX_BYTES=200000,READABLE=['GetQuestLogTitle','C_QuestLog.GetInfo'];
const norm=x=>typeof x==='string'?x.normalize('NFC').trim().toLowerCase():'';
const text=(x,max=100)=>typeof x==='string'?x.trim().slice(0,max):'';
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k)?o[k]:undefined;
const pos=x=>Number.isSafeInteger(x)&&x>0, nonneg=x=>Number.isSafeInteger(x)&&x>=0;
const date=x=>typeof x==='string'&&Number.isFinite(Date.parse(x));
function identity(profile){const n=norm(profile?.data?.pseudo),r=norm(profile?.data?.realm);if(!n||!r||n.length>80||r.length>80)return null;try{return encodeURIComponent(JSON.stringify([n,r]))}catch{return null}}
function equipment(rows){
 if(!Array.isArray(rows)||rows.length>40)return null;
 const slots=new Set(),out=[];
 for(const x of rows){const slot=Number(x?.slot),id=Number(x?.id);if(!Number.isInteger(slot)||slot<1||slot>25||!pos(id)||slots.has(slot))return null;slots.add(slot);out.push({slot,id,name:text(x.name)})}
 return out.sort((a,b)=>a.slot-b.slot);
}
function bag(rows){
 if(!Array.isArray(rows)||rows.length>2500)return null;
 const positions=new Set(),items=new Map();
 for(const x of rows){const b=Number(x?.bag),slot=Number(x?.slot),id=Number(x?.id),count=Number(x?.count);if(x?.bag==null||x?.slot==null||!nonneg(b)||!pos(slot)||!pos(id)||!pos(count)||count>100000||positions.has(b+'|'+slot))return null;
  positions.add(b+'|'+slot);const old=items.get(id),name=text(x.name);if(old){old.count+=count;if(!old.name&&name)old.name=name}else items.set(id,{id,count,name})
 }
 return [...items.values()].sort((a,b)=>a.id-b.id);
}
function quests(rows,api){
 if(!READABLE.includes(api)||!Array.isArray(rows)||rows.length>100)return null;
 const ids=new Set(),out=[];
 for(const x of rows){if(!pos(x?.id)||typeof x.complete!=='boolean'||ids.has(x.id))return null;ids.add(x.id);out.push({id:x.id,complete:x.complete,title:text(x.title)})}
 return out.sort((a,b)=>a.id-b.id);
}
function snapshot(profile,last){
 const id=identity(profile);if(!id||norm(profile.data.pseudo)!==norm(last?.name)||norm(profile.data.realm)!==norm(last?.realm)||!date(last?.capturedAt))return null;
 return {id,capturedAt:last.capturedAt,level:pos(last.level)&&last.level<=100?last.level:null,xp:nonneg(last.xp)?last.xp:null,zone:text(last.zone),equipment:equipment(last.equipment),bag:bag(last.inventory),quests:quests(last.questLog,last.questLogAPI)};
}
function validCapture(s,id){
 if(!s||s.id!==id||!date(s.capturedAt)||!(s.level===null||pos(s.level)&&s.level<=100)||!(s.xp===null||nonneg(s.xp))||typeof s.zone!=='string'||s.zone.length>100)return false;
 const validRows=(rows,max,fn,key)=>rows===null||Array.isArray(rows)&&rows.length<=max&&rows.every(fn)&&new Set(rows.map(x=>x[key])).size===rows.length;
 const named=x=>typeof x.name==='string'&&x.name.length<=100;
 return validRows(s.equipment,40,x=>x&&Number.isInteger(x.slot)&&x.slot>=1&&x.slot<=25&&pos(x.id)&&named(x),'slot')&&validRows(s.bag,2500,x=>x&&pos(x.id)&&pos(x.count)&&named(x),'id')&&validRows(s.quests,100,x=>x&&pos(x.id)&&typeof x.complete==='boolean'&&typeof x.title==='string'&&x.title.length<=100,'id');
}
function parse(raw){
 if(raw===null)return {version:1,characters:{}};
 if(typeof raw!=='string'||raw.length>MAX_BYTES)throw Error('Points de départ trop volumineux');
 const s=JSON.parse(raw);if(!s||s.version!==1||!s.characters||typeof s.characters!=='object'||Array.isArray(s.characters)||Object.keys(s.characters).length>MAX_CHARS)throw Error('Points de départ illisibles');
 for(const [id,x] of Object.entries(s.characters)){let pair;try{pair=JSON.parse(decodeURIComponent(id))}catch{throw Error('Identité invalide')}
  if(!Array.isArray(pair)||pair.length!==2||identity({data:{pseudo:pair[0],realm:pair[1]}})!==id||!validCapture(x,id))throw Error('Point de départ invalide');
 }
 return s;
}
function persist(storage,expected,id,action,snap){
 if(!id||storage.getItem(KEY)!==expected)throw Error('Points de départ modifiés ailleurs');
 const state=parse(expected),old=own(state.characters,id),characters={...state.characters};
 if(action==='set'){if(!validCapture(snap,id)||old&&Date.parse(snap.capturedAt)<Date.parse(old.capturedAt))throw Error('Relevé de départ invalide ou antérieur');characters[id]=snap}
 else if(action==='delete'){if(!old)throw Error('Aucun point à retirer');delete characters[id]}
 else throw Error('Action inconnue');
 const raw=JSON.stringify({...state,characters});parse(raw);storage.setItem(KEY,raw);if(storage.getItem(KEY)!==raw)throw Error('Écriture non confirmée');return raw;
}
function compare(a,b){
 if(!a||!b||a.id!==b.id||Date.parse(b.capturedAt)<=Date.parse(a.capturedAt))return null;
 const out={equipment:null,bag:null,quests:null,summary:[]};
 if(a.level!==null&&b.level!==null){if(a.level!==b.level)out.summary.push('Niveau observé : '+a.level+' → '+b.level);else if(a.xp!==null&&b.xp!==null)out.summary.push('XP au même niveau : '+(b.xp-a.xp>=0?'+':'')+(b.xp-a.xp).toLocaleString('fr-FR'))}
 if(a.zone&&b.zone&&a.zone!==b.zone)out.summary.push('Zone : '+a.zone+' → '+b.zone);
 if(a.equipment&&b.equipment){const x=new Map(a.equipment.map(e=>[e.slot,e])),y=new Map(b.equipment.map(e=>[e.slot,e]));out.equipment=[];
  for(const slot of [...new Set([...x.keys(),...y.keys()])].sort((a,b)=>a-b)){const before=x.get(slot)||null,after=y.get(slot)||null;if(!before||!after||before.id!==after.id)out.equipment.push({slot,before,after})}}
 if(a.bag&&b.bag){const x=new Map(a.bag.map(e=>[e.id,e])),y=new Map(b.bag.map(e=>[e.id,e]));out.bag=[];
  for(const id of new Set([...x.keys(),...y.keys()])){const before=x.get(id),after=y.get(id),delta=(after?.count||0)-(before?.count||0);if(delta)out.bag.push({id,name:after?.name||before?.name||'',before:before?.count||0,after:after?.count||0,delta})}
  out.bag.sort((a,b)=>Math.abs(b.delta)-Math.abs(a.delta)||a.id-b.id);
 }
 if(a.quests&&b.quests){const x=new Map(a.quests.map(e=>[e.id,e])),y=new Map(b.quests.map(e=>[e.id,e]));out.quests=[];
  for(const id of new Set([...x.keys(),...y.keys()])){const before=x.get(id),after=y.get(id);const state=!before?'apparue':!after?'non revue':!before.complete&&after.complete?'devenue prête':before.complete&&!after.complete?'état modifié':null;if(state)out.quests.push({id,title:after?.title||before?.title||'',state})}
  out.quests.sort((a,b)=>Number(b.state==='devenue prête')-Number(a.state==='devenue prête')||a.id-b.id);
 }
 return out;
}
if(typeof module!=='undefined'&&module.exports){module.exports={KEY,identity,snapshot,parse,persist,compare,equipment,bag,quests};return}
const $=id=>document.getElementById(id),read=(k,f)=>{try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}};
const SLOT={1:'Tête',2:'Cou',3:'Épaules',4:'Chemise',5:'Torse',6:'Taille',7:'Jambes',8:'Pieds',9:'Poignets',10:'Mains',11:'Anneau I',12:'Anneau II',13:'Bijou I',14:'Bijou II',15:'Dos',16:'Main droite',17:'Main gauche',18:'Distance',19:'Tabard'};
const item=x=>x?(x.name||'Objet')+' (#'+x.id+')':'non observé';
const stamp=x=>new Date(x.capturedAt).toLocaleString('fr-FR');
function mount(){
 const host=$('binch-command-progress');if(!host||$('binch-command-checkpoint'))return;
 const section=document.createElement('details');section.id='binch-command-checkpoint';section.className='panel section';
 section.innerHTML='<summary id="bc-title">Avant / après ma session · relevés GrimoireSync <span id="bc-badge" class="bc-badge"></span></summary><p class="muted">Garde explicitement le relevé de départ avant un donjon ou une séance de leveling, puis importe un nouveau fichier après ta session. Compare les deux captures, pas l’heure à laquelle elles ont été importées.</p><div class="bc-steps"><div class="bc-step"><strong>1 · Avant la session</strong><p id="bc-reference"></p><button type="button" id="bc-save">Garder ce relevé de départ</button></div><div class="bc-step"><strong>2 · Après la session</strong><p id="bc-current"></p><button type="button" id="bc-sync">Ouvrir GrimoireSync</button></div></div><div class="bc-actions"><button type="button" id="bc-clear">Retirer mon point de départ</button></div><p id="bc-status" role="status" aria-live="polite"></p><div id="bc-result"></div><div class="bc-actions"><button id="bc-copy" type="button">Préparer le bilan à copier</button></div><label id="bc-copybox" hidden>Bilan à copier<textarea id="bc-copytext" readonly rows="7"></textarea></label><div class="bc-actions bc-footer"><button id="bc-backup" type="button">Sauvegardes locales</button><button id="bc-top" type="button">Retour au cockpit</button></div><p class="muted">Comparaison locale : une pièce non observée n’est pas déclarée perdue ; une quête non revue n’est pas déclarée rendue ; les écarts de sac sont des quantités observées, pas du butin certain. Aucun changement dans WoW ou dans tes imports. Referme ce bilan pour retrouver les outils flottants.</p>';
 host.after(section);
 // Tous les raccourcis empruntent la navigation existante ; aucune écriture de profil.
 const reveal=(el,focus)=>{if(!el)return;requestAnimationFrame(()=>{el.scrollIntoView({block:'start',behavior:'instant'});if(focus)focus.focus({preventScroll:true});})};
 const goPage=name=>document.querySelector('#app nav.nav button[data-page="'+name+'"]')?.click();
 const open=()=>{if(!$('page-command')?.classList.contains('active'))goPage('command');section.open=true;reveal(section,$('bc-title'))};
 const button=(id,label,fn)=>{const b=document.createElement('button');b.type='button';b.id=id;b.className='bc-shortcut';b.textContent=label;b.onclick=fn;return b};
 const controls=$('page-command')?.querySelector('.binch-command-controls');
 if(controls&&!$('bc-command-shortcut'))controls.append(button('bc-command-shortcut','Avant / après ma session',open));
 const hub=$('page-hub');
 if(hub&&!$('bc-hub-shortcut')){
  const row=document.createElement('div');row.id='bc-hub-shortcut';row.className='bc-hub-shortcut';
  const label=document.createElement('span');label.textContent='Prépare ton prochain bilan GrimoireSync.';
  row.append(label,button('bc-hub-open','Avant / après ma session',open));const anchor=$('binch-adventure-home');if(anchor?.parentElement===hub)anchor.after(row);else hub.prepend(row);
 }
 $('bc-sync').onclick=()=>{goPage('sync');const page=$('page-sync');const title=page?.querySelector('h1,h2');if(title)title.tabIndex=-1;reveal(page,title)};
 $('bc-backup').onclick=()=>{goPage('hub');const backup=$('binch-local-backup');if(backup){backup.open=true;reveal(backup,backup.querySelector('summary'))}};
 $('bc-top').onclick=()=>{section.open=false;const top=$('page-command')?.querySelector('.binch-command-top');reveal(top,$('bc-command-shortcut'))};
 let state=parse(null),raw=null,bad=false,display=null;
 const profile=()=>read('grimoire.hub.v3',{}),status=t=>{$('bc-status').textContent=t};
 function load(){try{const next=localStorage.getItem(KEY);state=parse(next);raw=next;bad=false;return true}catch{bad=true;status('Point de départ illisible : aucune écriture autorisée.');return false}}
 function node(tag,t){const n=document.createElement(tag);n.textContent=t;return n}
 function category(root,title,rows,fn){
  const box=node('details','');box.className='bc-category';box.append(node('summary',title+' · '+(rows===null?'non comparable':rows.length+' changement(s)')));
  if(rows===null)box.append(node('p','Un des deux relevés ne contient pas une lecture suffisamment fiable.'));
  else if(!rows.length)box.append(node('p','Aucun écart observé dans cette section.'));
  else {const ul=node('ul','');for(const r of rows.slice(0,100))ul.append(node('li',fn(r)));box.append(ul);if(rows.length>100)box.append(node('p','100 premiers écarts affichés ; le bilan à copier contient la totalité.'))}
  box.open=rows!==null&&rows.length>0&&rows.length<=10;root.append(box);
 }
 const eqLine=r=>(SLOT[r.slot]||'Emplacement '+r.slot)+' : '+item(r.before)+' → '+item(r.after);
 const bagLine=r=>(r.name||'Objet')+' (#'+r.id+') : '+r.before+' → '+r.after+' ('+(r.delta>0?'+':'')+r.delta+' observé)';
 const questLine=r=>(r.title||'Quête')+' (#'+r.id+') · '+r.state;
 function render(){
  const p=profile(),id=identity(p),current=snapshot(p,read('grimoire.bridge.last',{})),reference=id?own(state.characters,id)||null:null,d=compare(reference,current);
  display={id,current,reference,d,raw};$('bc-current').textContent=current?'Capture actuelle : '+stamp(current):'Capture actuelle non confirmée (personnage, royaume et date de capture requis).';
  $('bc-reference').textContent=reference?'Point de départ : '+stamp(reference):'Aucun point de départ pour ce personnage.';
  $('bc-save').disabled=bad||!current||!!reference&&Date.parse(current.capturedAt)<=Date.parse(reference.capturedAt);$('bc-save').textContent=reference?'Remplacer le point de départ':'Garder ce relevé de départ';$('bc-clear').disabled=bad||!reference;$('bc-copy').disabled=!d||bad;
  $('bc-copybox').hidden=true;$('bc-copytext').value='';const root=$('bc-result');root.replaceChildren();
  const badge=$('bc-badge');
  badge.textContent=bad?'Lecture seule':!reference?'À préparer':!d?'En attente d’un nouvel import':'Bilan disponible';
  badge.dataset.ready=String(!!d&&!bad);
  if(!d){root.append(node('p',!reference?'Après avoir gardé un point de départ, importe une capture plus récente.':!current?'Import non confirmé : le point de départ est conservé.':'Aucune capture strictement plus récente : le point de départ est conservé.'));return}
  const cards=node('div','');cards.className='bc-metrics';
  for(const [name,rows] of [['Équipement',d.equipment],['Sacs',d.bag],['Quêtes',d.quests]]){
   const card=node('div','');card.className='bc-metric';card.append(node('strong',rows===null?'—':String(rows.length)),node('span',name),node('small',rows===null?'Non comparable':'Écarts observés'));cards.append(card);
  }
  root.append(cards);
  if(d.summary.length)root.append(node('p',d.summary.join(' · ')));
  category(root,'Équipement observé',d.equipment,eqLine);category(root,'Quantités observées dans les sacs',d.bag,bagLine);category(root,'Journal des quêtes',d.quests,questLine);
 }
 function fresh(){const prev=display,p=profile(),id=identity(p),cur=snapshot(p,read('grimoire.bridge.last',{}));if(localStorage.getItem(KEY)!==prev.raw||id!==prev.id||JSON.stringify(cur)!==JSON.stringify(prev.current)){load();render();status('Relevé ou point de départ actualisé : recommence ton choix.');return false}return true}
 $('bc-save').onclick=()=>{try{if(bad||!fresh()||!display.current)return;if(display.reference&&!confirm('Remplacer uniquement le point de départ de ce personnage ?'))return;if(!fresh())return;raw=persist(localStorage,raw,display.id,'set',display.current);state=parse(raw);render();status('Point de départ enregistré localement.')}catch(e){status(e.message||'Écriture non confirmée.')}};
 $('bc-clear').onclick=()=>{try{if(bad||!fresh()||!display.reference||!confirm('Retirer uniquement le point de départ de ce personnage ?'))return;if(!fresh())return;raw=persist(localStorage,raw,display.id,'delete');state=parse(raw);render();status('Point de départ retiré.')}catch(e){status(e.message||'Écriture non confirmée.')}};
 $('bc-copy').onclick=()=>{try{if(bad||!fresh()||!display.d)return;const {d,reference,current}=display,part=(name,rows,fn)=>[name,...(rows===null?['Non comparable']:rows.length?rows.map(fn):['Aucun écart observé'])];const t=['LA BINCH — BILAN DE SESSION','Du '+stamp(reference)+' au '+stamp(current),...d.summary,...part('Équipement',d.equipment,eqLine),...part('Sacs',d.bag,bagLine),...part('Quêtes',d.quests,questLine),'Écarts de relevés observés uniquement, pas de butin ni quêtes rendues supposés.'].join('\n');$('bc-copytext').value=t;$('bc-copybox').hidden=false;$('bc-copytext').focus();$('bc-copytext').select();status('Bilan sélectionnable. Aucun envoi automatique.')}catch{status('Bilan indisponible.')}};
 load();render();for(const evt of ['grimoire:sync','binch:profile-changed','binch:profile-updated'])document.addEventListener(evt,()=>{render();status(bad?'Point de départ illisible : aucune écriture autorisée.':'Relevé actualisé, point de départ inchangé.')});
 window.addEventListener('storage',e=>{if(e.key===KEY||e.key===null){load();render()}else if(['grimoire.hub.v3','grimoire.bridge.last'].includes(e.key))render()});
}
function start(){mount();if($('binch-command-checkpoint'))return;const page=$('app');if(page){const ob=new MutationObserver(()=>{mount();if($('binch-command-checkpoint'))ob.disconnect()});ob.observe(page,{childList:true,subtree:true});setTimeout(()=>ob.disconnect(),15000)}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
