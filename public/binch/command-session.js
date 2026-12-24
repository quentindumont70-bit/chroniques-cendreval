/* La Binch · chronique de captures datées, liée à l'identité entière. Local uniquement. */
(()=>{'use strict';
const KEY='binch.command.progress.v2',LEGACY_KEY='binch.command.progress.v1',MAX=60,READABLE=new Set(['GetQuestLogTitle','C_QuestLog.GetInfo']);
const clean=v=>{const s=typeof v==='string'?v.normalize('NFC').trim():'';return s.length<=120?s:''};
const norm=v=>clean(v).toLowerCase();
const integer=v=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0;
const finiteDate=v=>typeof v==='string'&&Number.isFinite(Date.parse(v));
function dateOf(v,now=Date.now()){
 if(typeof v!=='string'||!/^\d{4}-\d\d-\d\dT(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d+)?)?(?:Z|[+-]\d\d:\d\d)$/.test(v))return null;
 const ms=Date.parse(v),day=new Date(v.slice(0,10)+'T00:00:00Z');
 return Number.isFinite(ms)&&Number.isFinite(+day)&&day.toISOString().slice(0,10)===v.slice(0,10)&&ms>=Date.UTC(2004,0,1)&&ms<=now+300000?ms:null;
}
function scope(state){
 const name=clean(state?.data?.pseudo),realm=clean(state?.data?.realm),race=clean(state?.race),classe=clean(state?.classe);
 if(!name||!realm||!race||!classe)return null;
 const identity=[norm(name),norm(realm),race,classe];return {id:JSON.stringify(identity),identity,name,realm,race,classe};
}
function snapshot(state,last,now=Date.now()){
 const p=scope(state);
 if(!p||norm(last?.name)!==p.identity[0]||norm(last?.realm)!==p.identity[1]||!Array.isArray(last?.queueProfile)||last.queueProfile.length!==2||clean(last.queueProfile[0])!==p.race||clean(last.queueProfile[1])!==p.classe)return null;
 const ts=dateOf(last?.capturedAt,now);
 if(ts===null||!integer(last?.level)||last.level<1||last.level>60)return null;
 const occupied=new Set();
 const inv=last.inventoryObservedValid===true&&Array.isArray(last.inventory)&&last.inventory.length>0&&last.inventory.length<=500&&last.inventory.every(i=>{
  if(!i||!integer(i.id)||i.id<1||!integer(i.count)||i.count<1||!integer(i.bag)||i.bag>4||!integer(i.slot)||i.slot<1||i.slot>100)return false;
  const key=i.bag+':'+i.slot;if(occupied.has(key))return false;occupied.add(key);return true;
 });
 const copper=inv?last.inventory.filter(i=>i.id===2770).reduce((sum,i)=>sum+i.count,0):null;
 const log=last.questLog,known=READABLE.has(last.questLogAPI)&&Array.isArray(log)&&log.length<=100&&log.every(q=>q&&Number.isSafeInteger(q.id)&&q.id>0&&typeof q.complete==='boolean'&&clean(q.title))&&new Set(log.map(q=>q.id)).size===log.length;
 const flagsKnown=Array.isArray(last.questIdList)&&last.questIdList.every(id=>typeof id==='string'&&/^[1-9]\d{0,7}$/.test(id)),flags=new Set(flagsKnown?last.questIdList:[]);
 const readyKnown=known&&flagsKnown&&!log.some(q=>flags.has(String(q.id)));
 const xpMax=integer(last.xpMax)&&last.xpMax>0?last.xpMax:null,xp=xpMax!==null&&integer(last.xp)&&last.xp<=xpMax?last.xp:null;
 return {...p,level:last.level,xp,xpMax,copper:integer(copper)?copper:null,inventoryKnown:!!inv&&integer(copper),questCount:known?log.length:null,questReady:readyKnown?log.filter(q=>q.complete).length:null,
  capturedAt:new Date(ts).toISOString(),updated:finiteDate(last.updated)?last.updated:null,zone:clean(last.zone),ts};
}
function readHistory(raw){if(raw===null)return {};try{const v=JSON.parse(raw);return v&&typeof v==='object'&&!Array.isArray(v)?v:null}catch{return null}}
const nullableInt=x=>x===null||integer(x);
function validRecord(r,id){
 return !!r&&r.id===id&&Array.isArray(r.identity)&&JSON.stringify(r.identity)===id&&JSON.stringify([norm(r.name),norm(r.realm),clean(r.race),clean(r.classe)])===id&&r.identity.every(clean)&&
  integer(r.ts)&&dateOf(r.capturedAt)===r.ts&&integer(r.level)&&r.level>=1&&r.level<=60&&nullableInt(r.xp)&&nullableInt(r.xpMax)&&(r.xpMax===null?r.xp===null:r.xpMax>0&&(r.xp===null||r.xp<=r.xpMax))&&
  typeof r.inventoryKnown==='boolean'&&nullableInt(r.copper)&&(r.inventoryKnown?integer(r.copper):r.copper===null)&&nullableInt(r.questCount)&&nullableInt(r.questReady)&&(r.questCount===null?r.questReady===null:r.questCount<=100&&(r.questReady===null||r.questReady<=r.questCount))&&
  typeof r.zone==='string'&&r.zone.length<=120&&(r.updated===null||finiteDate(r.updated));
}
function bucketFor(db,id){
 if(!db)return null;const v=Object.hasOwn(db,id)?db[id]:undefined;if(v===undefined)return {records:[],conflicts:[]};
 if(!v||typeof v!=='object'||Array.isArray(v)||!Array.isArray(v.records)||v.records.length>MAX||!v.records.every(r=>validRecord(r,id))||new Set(v.records.map(r=>r.ts)).size!==v.records.length||
    !Array.isArray(v.conflicts)||v.conflicts.length>MAX||new Set(v.conflicts).size!==v.conflicts.length||!v.conflicts.every(ts=>integer(ts)&&v.records.some(r=>r.ts===ts)))return null;
 return {...v,records:[...v.records].sort((a,b)=>a.ts-b.ts),conflicts:[...v.conflicts]};
}
const sameCapture=(a,b)=>!!a&&!!b&&['id','ts','level','xp','xpMax','copper','inventoryKnown','questCount','questReady','zone'].every(k=>a[k]===b[k]);
function observation(db,current){
 if(!current)return {kind:'invalid',next:null};const bucket=bucketFor(db,current.id);if(!bucket)return{kind:'blocked',next:null};
 const existing=bucket.records.find(s=>s.ts===current.ts);
 if(existing){
  if(bucket.conflicts.includes(current.ts))return{kind:'conflict',next:null};
  if(sameCapture(existing,current))return{kind:'duplicate',next:null};
  return {kind:'conflict',next:{...db,[current.id]:{...bucket,conflicts:[...bucket.conflicts,current.ts]}}};
 }
 if(bucket.records.length>=MAX&&current.ts<bucket.records[0].ts)return{kind:'old',next:null};
 const records=[...bucket.records,current].sort((a,b)=>a.ts-b.ts).slice(-MAX);
 const conflicts=bucket.conflicts.filter(ts=>records.some(r=>r.ts===ts));
 return{kind:'added',next:{...db,[current.id]:{...bucket,records,conflicts}}};
}
function observeState(db,current){return observation(db,current).next}
const signed=n=>(n>=0?'+':'')+n.toLocaleString('fr-FR');
function compare(a,b){
 if(!a||!b||a.id!==b.id||!validRecord(a,a.id)||!validRecord(b,b.id)||a.ts>=b.ts)return{lines:[],warning:'Choisis deux captures distinctes, datées, du même personnage complet, dans l’ordre chronologique.'};
 if(b.level<a.level)return{lines:[],warning:'Niveau en baisse, données à vérifier : aucun écart calculé.'};
 const lines=[],level=b.level-a.level;
 if(level>0)lines.push(signed(level)+' niveau'+(level>1?'x':'')+' ('+a.level+' → '+b.level+')');
 else if(integer(a.xp)&&integer(b.xp)&&a.xpMax===b.xpMax){if(b.xp!==a.xp)lines.push(signed(b.xp-a.xp)+' XP au même niveau')}
 else lines.push('XP non comparable sur les deux captures');
 if(a.inventoryKnown&&b.inventoryKnown&&integer(a.copper)&&integer(b.copper)&&a.copper!==b.copper)lines.push(signed(b.copper-a.copper)+' minerai(s) de cuivre observé(s) (solde)');
 if(integer(a.questCount)&&integer(b.questCount)&&a.questCount!==b.questCount)lines.push(signed(b.questCount-a.questCount)+' quête(s) dans le journal');
 if(integer(a.questReady)&&integer(b.questReady)&&a.questReady!==b.questReady)lines.push(signed(b.questReady-a.questReady)+' quête(s) prête(s) à rendre (solde)');
 if(a.zone&&b.zone&&a.zone!==b.zone)lines.push(a.zone+' → '+b.zone);
 if(!lines.length)lines.push('Aucun écart sur les indicateurs comparables');return{lines,warning:'Écarts entre deux captures datées. Les écarts de sac observé et de quêtes sont des soldes, pas des gains de jeu. Aucun temps de jeu déduit.'};
}
if(typeof module!=='undefined'&&module.exports){module.exports={KEY,LEGACY_KEY,MAX,scope,snapshot,readHistory,bucketFor,observeState,observation,compare};return}
const $=id=>document.getElementById(id);
const read=(k,f)=>{try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}};
const stamp=t=>new Date(t).toLocaleString('fr-FR');
let selectedId='',from=null,to=null,explicit=false,writeFailed=false,failedId='',displayed=null;
function character(){return snapshot(read('grimoire.hub.v3',{}),read('grimoire.bridge.last',{}))}
function selectedScope(){return scope(read('grimoire.hub.v3',{}))}
function history(){try{const raw=localStorage.getItem(KEY);return {raw,db:readHistory(raw)}}catch{return{raw:null,db:null}}}
function observe(){
 writeFailed=false;failedId='';const current=character();if(!current)return;const h=history(),next=observeState(h.db,current);if(!next)return;
 try{const again=character();if(!sameCapture(again,current)||localStorage.getItem(KEY)!==h.raw)throw Error('Conflit');const bytes=JSON.stringify(next);localStorage.setItem(KEY,bytes);if(localStorage.getItem(KEY)!==bytes)throw Error('Écriture non vérifiée')}catch{writeFailed=true;failedId=current.id}
}
function clear(){
 displayed=null;for(const id of ['from','to','timeline','details','copytext']){const el=$('binch-command-progress-'+id);if(!el)continue;if(id==='from'||id==='to'){el.replaceChildren();el.disabled=true}else if(id==='copytext'){el.value='';el.hidden=true}else el.textContent=''}
 const copy=$('binch-command-progress-copy');if(copy)copy.disabled=true;
}
function usable(bucket){return bucket.records.filter(r=>!bucket.conflicts.includes(r.ts))}
function renderHistory(p,bucket,raw,blocked=false){
 const a=$('binch-command-progress-from'),b=$('binch-command-progress-to'),timeline=$('binch-command-progress-timeline'),copy=$('binch-command-progress-copy'),detail=$('binch-command-progress-details'),fallback=$('binch-command-progress-copytext');
 if(!a||!b||!timeline||!detail||!copy||!fallback)return;
 fallback.value='';fallback.hidden=true;
 if(selectedId!==p.id){selectedId=p.id;explicit=false}
 const records=usable(bucket);
 if(!explicit||!records.some(r=>r.ts===from)||!records.some(r=>r.ts===to)||from>=to){
  explicit=false;to=records.at(-1)?.ts??null;from=records.at(-2)?.ts??null;
 }
 function fill(el,value,rows){el.replaceChildren();for(const r of rows){const o=document.createElement('option');o.value=String(r.ts);o.textContent=stamp(r.ts)+' · niv. '+r.level;el.append(o)}if(value!==null)el.value=String(value);el.disabled=blocked||records.length<2}
 fill(a,from,records);fill(b,to,records);
 if(blocked||records.length<2){detail.textContent=blocked?'Écriture ou relevé actuel à vérifier avant de comparer.':'Deux captures fiables au minimum pour comparer.';copy.disabled=true}
 else{
  const r=compare(records.find(r=>r.ts===from),records.find(r=>r.ts===to));detail.replaceChildren();const h=document.createElement('strong');h.textContent=r.lines.length?r.lines.join(' · '):'Comparaison non disponible';const warn=document.createElement('p');warn.textContent=r.warning;detail.append(h,warn);copy.disabled=!r.lines.length;
 }
 timeline.replaceChildren();
 for(const r of bucket.records.slice(-8).reverse()){
  const row=document.createElement('li'),date=document.createElement('strong'),meta=document.createElement('span'),extra=document.createElement('small');
  date.textContent='Capture '+stamp(r.ts)+' · niveau '+r.level;
  if(bucket.conflicts.includes(r.ts)){date.textContent='Capture '+stamp(r.ts)+' · à vérifier';meta.textContent='Relevé de même date contradictoire : exclu des comparaisons.';row.append(date,meta);timeline.append(row);continue}
  meta.textContent=(r.zone||'Zone non disponible')+' · '+(integer(r.xp)?r.xp.toLocaleString('fr-FR')+' / '+r.xpMax.toLocaleString('fr-FR')+' XP':'XP non disponible');
  let words=[r.updated?'Import '+stamp(r.updated):'Date d’import non disponible'];if(r.inventoryKnown&&integer(r.copper))words.push(r.copper+' cuivre observé');else words.push('Cuivre non vérifiable');if(integer(r.questCount))words.push((integer(r.questReady)?r.questReady+' prête(s) à rendre / ':'')+r.questCount+' quêtes actives');extra.textContent=words.join(' · ');
  row.append(date,meta,extra);timeline.append(row);
 }
 displayed={id:p.id,raw,from,to,blocked,stamp:JSON.stringify(character())};
}
function render(){
 const box=$('binch-command-progress'),summary=$('binch-command-progress-summary'),count=$('binch-command-progress-count');if(!box||!summary)return;const copyStatus=$('binch-command-progress-copy-status');if(copyStatus)copyStatus.textContent='';
 const legacy=$('binch-command-progress-legacy');if(legacy){try{legacy.hidden=localStorage.getItem(LEGACY_KEY)===null}catch{legacy.hidden=false}}
 if(count)count.textContent='Suivi des captures';
 const p=selectedScope(),current=character(),h=history(),bucket=p&&bucketFor(h.db,p.id);
 if(!p){selectedId='';clear();summary.textContent='Identité complète requise : nom, royaume, race et classe.';return}
 if(!bucket){selectedId='';clear();summary.textContent='Historique local illisible : conservé sans modification.';return}
 if(count)count.textContent=bucket.records.length+' capture(s)'+(bucket.conflicts.length?' · '+bucket.conflicts.length+' à vérifier':'');
 const state=current?observation(h.db,current):{kind:'invalid'},prior=current?usable(bucket).filter(s=>s.ts<current.ts).at(-1):null,archived=current&&usable(bucket).some(s=>s.ts>current.ts);
 const failed=writeFailed&&failedId===p.id;const blocked=failed||state.kind==='conflict'||state.kind==='blocked';
 if(failed)summary.textContent='Sauvegarde de la chronique non confirmée. Aucun nouveau bilan calculé.';
 else if(!current)summary.textContent='Relevé actif non daté ou identité non confirmée. Seules les captures historiques de ce personnage sont comparables.';
 else if(state.kind==='conflict')summary.textContent='Même date de jeu, observations contradictoires. Relevé exclu des comparaisons ; données conservées.';
 else if(state.kind==='old')summary.textContent='Capture trop ancienne pour la chronique limitée à 60 relevés fiables. Aucun ajout.';
 else if(state.kind==='added')summary.textContent='Capture visible mais pas encore enregistrée dans la chronique. Actualise avant de comparer.';
 else if(!prior)summary.textContent=archived?'Capture ancienne : aucune capture antérieure à comparer.':'Première capture fiable. Les écarts apparaîtront après une deuxième capture datée.';
 else{const r=compare(prior,current);summary.textContent=(archived?'Capture ancienne · ':'')+(r.lines.length?r.lines.join(' · ')+' · comparaison avec '+stamp(prior.ts):r.warning)}
 renderHistory(p,bucket,h.raw,blocked||state.kind==='added');
}
function mount(){
 const host=$('page-command')?.querySelector('.binch-command-hero');if(!host||$('binch-command-progress'))return;
 const el=document.createElement('aside');el.id='binch-command-progress';el.className='binch-command-progress';
 el.innerHTML='<div class="binch-command-label">CHRONIQUE DE SESSION <span id="binch-command-progress-count">Suivi des captures</span></div><p id="binch-command-progress-summary" role="status">En attente du premier import.</p><p id="binch-command-progress-legacy" hidden>Historique v1 conservé, non attribué automatiquement. Seules les captures datées d’identité entière sont comparées.</p>'+
 '<details class="binch-progress-dates"><summary>Comparer mes captures et voir la chronologie</summary><p>Dates du jeu, pas dates de transfert. Comparaisons uniquement pour l’identité entière ; aucun temps joué ni quête terminée déduit.</p><div class="binch-progress-selects"><label>Depuis la capture<select id="binch-command-progress-from"></select></label><label>Jusqu’à la capture<select id="binch-command-progress-to"></select></label></div><div id="binch-command-progress-details" role="status"></div><button id="binch-command-progress-copy" type="button" class="secondary">Copier le bilan</button><p id="binch-command-progress-copy-status" role="status"></p><textarea id="binch-command-progress-copytext" readonly hidden aria-label="Bilan à copier"></textarea><ol id="binch-command-progress-timeline"></ol></details>';
 host.after(el);observe();render();
 function update(){observe();render()}
 document.addEventListener('grimoire:sync',update);document.addEventListener('binch:profile-changed',render);document.addEventListener('binch:profile-updated',render);
 window.addEventListener('storage',e=>{if([KEY,LEGACY_KEY,'grimoire.bridge.last','grimoire.hub.v3',null].includes(e.key))update()});
 $('binch-command-refresh')?.addEventListener('click',update);
 const left=$('binch-command-progress-from'),right=$('binch-command-progress-to'),copy=$('binch-command-progress-copy');
 if(left&&right){left.addEventListener('change',()=>{from=Number(left.value);explicit=true;if(from>=to){const p=selectedScope(),h=history(),rs=p&&bucketFor(h.db,p.id);to=rs?usable(rs).find(r=>r.ts>from)?.ts??null:null}render()});right.addEventListener('change',()=>{to=Number(right.value);explicit=true;if(to<=from){const p=selectedScope(),h=history(),rs=p&&bucketFor(h.db,p.id);from=rs?usable(rs).filter(r=>r.ts<to).at(-1)?.ts??null:null}render()})}
 copy?.addEventListener('click',async()=>{
  const p=selectedScope(),h=history(),bucket=p&&bucketFor(h.db,p.id),status=$('binch-command-progress-copy-status');if(status)status.textContent='';
  if(!p||!bucket||!displayed||displayed.blocked||displayed.id!==p.id||displayed.raw!==h.raw||displayed.from!==from||displayed.to!==to||displayed.stamp!==JSON.stringify(character())){render();if(status)status.textContent='Profil ou relevé modifié : vérifie la comparaison avant de recopier.';return}
  const rs=usable(bucket),a=rs.find(r=>r.ts===from),b=rs.find(r=>r.ts===to),r=compare(a,b);if(!r.lines.length)return;
  const report=['LA BINCH — BILAN DE DEUX CAPTURES',p.name+' · '+p.realm+' · '+p.race+' · '+p.classe,stamp(a.ts)+' → '+stamp(b.ts),...r.lines,r.warning].join('\n');const field=$('binch-command-progress-copytext');field.value=report;field.hidden=false;field.focus();field.select();
  try{await navigator.clipboard.writeText(report);if(status)status.textContent='Bilan copié.'}catch{if(status)status.textContent='Copie indisponible : sélectionne le texte pour le copier.'}
 });
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})();
