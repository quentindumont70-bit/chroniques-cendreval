/* La Binch · chronique des imports, progression et comparaison. Tout reste local. */
(()=>{'use strict';
const KEY='binch.command.progress.v1',MAX=60,READABLE=new Set(['GetQuestLogTitle','C_QuestLog.GetInfo']);
const normalize=v=>typeof v==='string'?v.normalize('NFC').trim().toLowerCase():'';
const integer=v=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0;
const finiteDate=v=>typeof v==='string'&&Number.isFinite(Date.parse(v));
const safeText=(v,max=100)=>typeof v==='string'?v.slice(0,max):'';
function snapshot(state,last){
 const name=normalize(state?.data?.pseudo),realm=normalize(last?.realm),activeRealm=normalize(state?.data?.realm);
 if(!name||name!==normalize(last?.name)||activeRealm&&activeRealm!==realm||!finiteDate(last?.updated)||!integer(last?.level)||last.level<1||last.level>60)return null;
 const inv=Array.isArray(last.inventory)&&last.inventory.length>0&&last.inventory.every(i=>i&&integer(Number(i.id))&&i.id>0&&integer(Number(i.count??1)));
 const copper=inv?last.inventory.filter(i=>Number(i.id)===2770).reduce((sum,i)=>sum+Number(i.count??1),0):null;
 const log=last.questLog,known=READABLE.has(last.questLogAPI)&&Array.isArray(log)&&log.length<=100&&log.every(q=>q&&Number.isSafeInteger(q.id)&&q.id>0&&typeof q.complete==='boolean')&&new Set(log.map(q=>q.id)).size===log.length;
 return {id:name+'-'+realm,name:safeText(last.name),realm:safeText(last.realm),level:last.level,xp:integer(last.xp)?last.xp:null,xpMax:integer(last.xpMax)&&last.xpMax>0?last.xpMax:null,
  copper:integer(copper)?copper:null,inventoryKnown:!!inv,questCount:known?log.length:null,questReady:known?log.filter(q=>q.complete).length:null,
  capturedAt:finiteDate(last.capturedAt)?last.capturedAt:null,updated:last.updated,zone:safeText(last.zone),ts:Date.parse(last.updated)};
}
function readHistory(raw){
 if(raw===null)return {};
 try{const value=JSON.parse(raw);return value&&typeof value==='object'&&!Array.isArray(value)?value:null}catch{return null}
}
function recordsFor(db,id){
 const value=Object.hasOwn(db,id)?db[id]:undefined;if(value===undefined)return [];
 if(!Array.isArray(value)||value.some(s=>!s||typeof s!=='object'||Array.isArray(s)||!Number.isFinite(s.ts)||!integer(s.level)||s.level<1||s.level>60||!finiteDate(s.updated)||Date.parse(s.updated)!==s.ts||
  !(s.copper===null||integer(s.copper))||(s.id!==undefined&&s.id!==id)||s.capturedAt!=null&&!finiteDate(s.capturedAt)))return null;
 const sorted=[...value].sort((a,b)=>a.ts-b.ts);return new Set(sorted.map(s=>s.ts)).size===sorted.length?sorted:null;
}
function observeState(db,current){
 if(!db||!current)return null;const rows=recordsFor(db,current.id);
 if(!rows||rows.some(s=>s.ts===current.ts)||rows.length>=MAX&&current.ts<rows[rows.length-MAX].ts)return null;
 // Legacy timestamps are import dates. New capture data never changes them.
 return {...db,[current.id]:[...rows,current].sort((a,b)=>a.ts-b.ts).slice(-MAX)}
}
const signed=n=>(n>=0?'+':'')+n.toLocaleString('fr-FR');
function compare(a,b){
 if(!a||!b||a.id&&b.id&&a.id!==b.id||a.ts>=b.ts)return{lines:[],warning:'Choisis deux imports différents dans l’ordre chronologique.'};
 const ac=finiteDate(a.capturedAt)?Date.parse(a.capturedAt):null,bc=finiteDate(b.capturedAt)?Date.parse(b.capturedAt):null;
 if(ac!==null&&bc!==null&&bc<=ac)return{lines:[],warning:'La capture du second import est identique ou antérieure : aucun gain calculé.'};
 const lines=[],level=b.level-a.level;
 if(level>0)lines.push(signed(level)+' niveau'+(level>1?'x':'')+' ('+a.level+' → '+b.level+')');
 else if(level<0)lines.push('Niveau différent : vérifier le personnage');
 else if(integer(a.xp)&&integer(b.xp))lines.push(signed(b.xp-a.xp)+' XP au même niveau');
 else lines.push('XP non disponible sur les deux relevés');
 if(a.inventoryKnown===true&&b.inventoryKnown===true&&integer(a.copper)&&integer(b.copper))lines.push(signed(b.copper-a.copper)+' minerai(s) de cuivre (net)');
 if(integer(a.questCount)&&integer(b.questCount))lines.push(signed(b.questCount-a.questCount)+' quête(s) dans le journal');
 if(integer(a.questReady)&&integer(b.questReady))lines.push(signed(b.questReady-a.questReady)+' quête(s) prête(s) à rendre (solde)');
 if(a.zone&&b.zone&&a.zone!==b.zone)lines.push(a.zone+' → '+b.zone);
 return{lines,warning:ac===null||bc===null?'Écart entre imports ; date de capture incomplète. Aucun temps de jeu déduit.':'Écart entre deux captures ; les écarts de sac et de quêtes sont des soldes, pas des gains de récolte ou quêtes terminées.'}
}
if(typeof module!=='undefined'&&module.exports){module.exports={KEY,MAX,snapshot,readHistory,recordsFor,observeState,compare};return}
const $=id=>document.getElementById(id);
const read=(k,f)=>{try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}};
const stamp=t=>new Date(t).toLocaleString('fr-FR');
let selectedId='',from=null,to=null,explicit=false,writeFailed=false;
function character(){return snapshot(read('grimoire.hub.v3',{}),read('grimoire.bridge.last',{}))}
function history(){try{return readHistory(localStorage.getItem(KEY))}catch{return null}}
function observe(){
 writeFailed=false;const current=character();if(!current)return;
 const raw=history(),next=observeState(raw,current);if(!next)return;
 try{const bytes=JSON.stringify(next);localStorage.setItem(KEY,bytes);if(localStorage.getItem(KEY)!==bytes)throw Error('Écriture non vérifiée')}catch{writeFailed=true}
}
function clear(){
 for(const id of ['from','to','timeline','details','copytext']){const el=$('binch-command-progress-'+id);if(!el)continue;if(id==='from'||id==='to'){el.replaceChildren();el.disabled=true}else if(id==='copytext'){el.value='';el.hidden=true}else el.textContent=''}
 const copy=$('binch-command-progress-copy');if(copy)copy.disabled=true;
}
function renderHistory(current,records){
 const a=$('binch-command-progress-from'),b=$('binch-command-progress-to'),timeline=$('binch-command-progress-timeline'),copy=$('binch-command-progress-copy'),detail=$('binch-command-progress-details'),fallback=$('binch-command-progress-copytext');
 if(!a||!b||!timeline||!detail||!copy||!fallback)return;
 fallback.value='';fallback.hidden=true;
 if(selectedId!==current.id){selectedId=current.id;explicit=false}
 if(!explicit||!records.some(r=>r.ts===from)||!records.some(r=>r.ts===to)||from>=to){
  explicit=false;to=records.at(-1)?.ts??null;from=records.at(-2)?.ts??null;
 }
 function fill(el,value,rows){el.replaceChildren();for(const r of rows){const o=document.createElement('option');o.value=String(r.ts);o.textContent='Import '+stamp(r.ts)+' · niv. '+r.level;el.append(o)}if(value!==null)el.value=String(value);el.disabled=records.length<2}
 fill(a,from,records);fill(b,to,records);if(records.length<2){a.disabled=b.disabled=true;detail.textContent='Deux imports au minimum pour comparer.';copy.disabled=true}
 else{
  const left=records.find(r=>r.ts===from),right=records.find(r=>r.ts===to),r=compare(left,right);
  detail.replaceChildren();const h=document.createElement('strong');h.textContent=r.lines.length?r.lines.join(' · '):'Comparaison non disponible';const warn=document.createElement('p');warn.textContent=r.warning;detail.append(h,warn);copy.disabled=!r.lines.length;
 }
 timeline.replaceChildren();
 for(const r of records.slice(-8).reverse()){
  const row=document.createElement('li'),date=document.createElement('strong'),meta=document.createElement('span'),extra=document.createElement('small');
  date.textContent='Import '+stamp(r.ts)+' · niveau '+r.level;
  meta.textContent=(r.zone||'Zone non disponible')+' · '+(integer(r.xp)?r.xp.toLocaleString('fr-FR')+(integer(r.xpMax)&&r.xpMax>0?' / '+r.xpMax.toLocaleString('fr-FR'):'')+' XP':'XP non disponible');
  let words=[finiteDate(r.capturedAt)?'Capture '+stamp(r.capturedAt):'Date de capture non disponible'];if(r.inventoryKnown===true&&integer(r.copper))words.push(r.copper+' cuivre');if(integer(r.questCount)&&integer(r.questReady))words.push(r.questReady+' prête(s) à rendre / '+r.questCount+' quêtes actives');extra.textContent=words.join(' · ');
  row.append(date,meta,extra);timeline.append(row);
 }
}
function render(){
 const box=$('binch-command-progress'),summary=$('binch-command-progress-summary'),count=$('binch-command-progress-count');if(!box||!summary)return;
 if(count)count.textContent='Suivi des imports';
 const current=character(),db=history();if(!current){selectedId='';clear();summary.textContent='Aucune sauvegarde GrimoireSync datée importée pour ce personnage.';return}
 const records=db&&recordsFor(db,current.id);
 if(!records){selectedId='';clear();summary.textContent='Historique local illisible : conservé sans modification.';return}
 if(count)count.textContent=records.length+' sauvegarde(s) suivie(s)';
 const prior=records.filter(s=>s.ts<current.ts).at(-1),archived=records.some(s=>s.ts>current.ts);
 if(writeFailed){summary.textContent='Import visible, mais sauvegarde de la chronique non confirmée. Les relevés précédents restent disponibles.'}
 else if(!prior)summary.textContent=archived?'Import ancien : aucune sauvegarde antérieure à comparer.':'Aucune sauvegarde antérieure pour le moment. Les écarts apparaîtront au prochain import daté.';
 else{const r=compare(prior,current);const lines=r.lines.map(s=>s.replace(' XP au même niveau',' XP depuis le précédent import'));summary.textContent=(archived?'Import ancien · ':'')+(lines.length?lines.join(' · ')+' · comparaison avec '+stamp(prior.ts):r.warning)}
 renderHistory(current,records)
}
function mount(){
 const host=$('page-command')?.querySelector('.binch-command-hero');if(!host||$('binch-command-progress'))return;
 const el=document.createElement('aside');el.id='binch-command-progress';el.className='binch-command-progress';
 el.innerHTML='<div class="binch-command-label">CHRONIQUE DE SESSION <span id="binch-command-progress-count">Suivi des imports</span></div><p id="binch-command-progress-summary" role="status">En attente du premier import.</p>'+
 '<details class="binch-progress-dates"><summary>Comparer mes imports et voir la chronologie</summary><p>Un bilan entre deux relevés du même personnage, pas une mesure du temps de jeu. Aucun envoi externe.</p><div class="binch-progress-selects"><label>Depuis l’import<select id="binch-command-progress-from"></select></label><label>Jusqu’à l’import<select id="binch-command-progress-to"></select></label></div><div id="binch-command-progress-details" role="status" aria-live="polite"></div><button id="binch-command-progress-copy" type="button" disabled>Copier le bilan choisi</button><textarea id="binch-command-progress-copytext" readonly hidden aria-label="Bilan à copier" rows="4"></textarea><p class="binch-progress-caption">Les huit derniers relevés sur cet appareil (jusqu’à 60 conservés).</p><ol id="binch-command-progress-timeline"></ol></details>';
 host.after(el);observe();render();
 function update(){observe();render()}
 document.addEventListener('grimoire:sync',update);document.addEventListener('binch:profile-changed',render);document.addEventListener('binch:profile-updated',render);
 window.addEventListener('storage',e=>{if(e.key===KEY||e.key==='grimoire.bridge.last'||e.key==='grimoire.hub.v3'||e.key===null)update()});
 $('binch-command-refresh')?.addEventListener('click',update);
 const left=$('binch-command-progress-from'),right=$('binch-command-progress-to'),copy=$('binch-command-progress-copy');
 if(left&&right){left.addEventListener('change',()=>{from=Number(left.value);explicit=true;if(from>=to){const d=history(),c=character(),rs=d&&c&&recordsFor(d,c.id);to=rs?.find(r=>r.ts>from)?.ts??null}render()});right.addEventListener('change',()=>{to=Number(right.value);explicit=true;if(to<=from){const d=history(),c=character(),rs=d&&c&&recordsFor(d,c.id);from=rs?.filter(r=>r.ts<to).at(-1)?.ts??null}render()})}
 copy?.addEventListener('click',async()=>{const c=character(),d=history(),rs=c&&d&&recordsFor(d,c.id);if(!rs||selectedId!==c.id)return;const a=rs.find(r=>r.ts===from),b=rs.find(r=>r.ts===to),r=compare(a,b);if(!r.lines.length)return;
 const report=['LA BINCH — BILAN DE DEUX IMPORTS',c.name+' · '+(c.realm||'Royaume non indiqué'),stamp(a.ts)+' → '+stamp(b.ts),...r.lines,r.warning].join('\n');const field=$('binch-command-progress-copytext');field.value=report;field.hidden=false;field.focus();field.select();
 try{await navigator.clipboard.writeText(report)}catch{/* texte sélectionnable si refus */}});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})();
