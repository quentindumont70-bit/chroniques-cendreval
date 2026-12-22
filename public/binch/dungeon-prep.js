/* La Binch — une préparation distincte par sortie, locale et hors WoW. */
(()=>{
'use strict';
const KEY='binch.dungeon.prep.v1',ROSTER='binch.guild.roster.v1',EVENTS='binch.guild.events.v1',MAX=200000;
const TASKS=[
 ['roles','Groupe confirmé : tank, soigneur et DPS'],
 ['quests','Quêtes du donjon récupérées et partagées'],
 ['gear','Équipement réparé et sac suffisamment vide'],
 ['consumables','Eau, nourriture, potions et composants prêts'],
 ['meeting','Point de rendez-vous et horaires communiqués'],
 ['strategies','Boss et mécaniques étudiés (si sources fiables)'],
 ['loot','Règles de butin décidées avant de partir']
];
const ROLES=['Tank','Soigneur','DPS','Flexible'];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/œ/g,'oe').trim();
const object=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k)?o[k]:undefined;
const dungeonKey=d=>encodeURIComponent(d);
const safeId=id=>typeof id==='string'&&/^[A-Za-z0-9._-]{1,120}$/.test(id);
const contextKey=(d,id='')=>id?'sortie:'+encodeURIComponent(d)+':'+encodeURIComponent(id):dungeonKey(d);
function parse(raw){
 if(raw===null)return {dungeon:'',notes:{},checked:{},contexts:{}};
 if(typeof raw!=='string'||raw.length>MAX)throw Error('Préparation trop volumineuse');
 const d=JSON.parse(raw);
 if(!object(d))throw Error('Données invalides');
 const state={...d,dungeon:d.dungeon??'',notes:d.notes??{},checked:d.checked??{},contexts:d.contexts??{}};
 if(typeof state.dungeon!=='string'||state.dungeon.length>120||!object(state.notes)||!object(state.checked)||!object(state.contexts)
  ||Object.values(state.notes).some(n=>typeof n!=='string'||n.length>500)
  ||Object.values(state.checked).some(v=>!object(v)||TASKS.some(([id])=>own(v,id)!==undefined&&typeof own(v,id)!=='boolean'))
  ||Object.values(state.contexts).some(v=>v!==''&&!safeId(v)))throw Error('Données de préparation invalides');
 dungeonKey(state.dungeon); // refuses malformed surrogate characters before use
 return state
}
function dateOk(s){return typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+'T12:00:00Z'))&&new Date(s+'T12:00:00Z').toISOString().slice(0,10)===s}
function localDate(d=new Date()){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
function matchingEvents(d,events,today=localDate()){
 if(!d||!Array.isArray(events)||events.length>100)return [];
 const counts=new Map();
 for(const e of events)if(e&&typeof e.id==='string')counts.set(e.id,(counts.get(e.id)||0)+1);
 return events.filter(e=>e&&safeId(e.id)&&counts.get(e.id)===1&&e.done!==true&&e.kind==='Donjon'
  &&typeof e.title==='string'&&e.title.length<=100&&norm(e.title).includes(norm(d.name))&&dateOk(e.date)&&e.date>=today
  &&typeof e.time==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(e.time)&&Number.isInteger(e.size)&&e.size>=2&&e.size<=40)
 .sort((a,b)=>a.date.localeCompare(b.date)||a.time.localeCompare(b.time)||a.id.localeCompare(b.id));
}
function rosterCoverage(e){
 if(!e)return null;
 const attendees=Array.isArray(e.attendees)?e.attendees:[],counts={Tank:0,Soigneur:0,DPS:0,Flexible:0};
 const names=new Set(),confirmed=[];
 let ambiguous=!Array.isArray(e.attendees)&&e.attendees!==undefined||attendees.length>80;
 for(const a of attendees.slice(0,80)){
  if(!a||typeof a.name!=='string'||!a.name.trim()||a.name.length>36||!ROLES.includes(a.role)||!['Confirmé','Incertain','Absent'].includes(a.status)){ambiguous=true;continue}
  const name=norm(a.name);if(names.has(name)){ambiguous=true;continue}names.add(name);
  if(a.status==='Confirmé'){confirmed.push(a);counts[a.role]++}
 }
 const gaps=e.size===5&&!ambiguous?{Tank:Math.max(0,1-counts.Tank),Soigneur:Math.max(0,1-counts.Soigneur),DPS:Math.max(0,3-counts.DPS)}:null;
 return {confirmed,counts,gaps,ambiguous,remaining:Math.max(0,e.size-confirmed.length),excess:Math.max(0,confirmed.length-e.size)}
}
function coverageLines(e,r){
 if(r.ambiguous)return ['Inscriptions ambiguës ou invalides : vérifie le calendrier avant de conclure sur l’effectif.'];
 const lines=[r.confirmed.length+'/'+e.size+' confirmé(s) · '+r.remaining+' place(s) restante(s)'+(r.excess?' · '+r.excess+' en surnombre':''),
  'Tank '+r.counts.Tank+' · Soigneur '+r.counts.Soigneur+' · DPS '+r.counts.DPS+' · Flexible '+r.counts.Flexible+' (non assigné)'];
 if(r.gaps)lines.push('Rôles à compléter pour un groupe de 5 : '+r.gaps.Tank+' tank, '+r.gaps.Soigneur+' soigneur, '+r.gaps.DPS+' DPS.');
 else lines.push('Taille différente de 5 : composition à décider.');
 return lines
}
function changedState(state,d,eventId,action,payload){
 const k=contextKey(d,eventId),dk=dungeonKey(d);
 if(action==='select')return {...state,dungeon:d,contexts:{...state.contexts,[dk]:eventId}};
 if(action==='check'){
  if(!TASKS.some(([id])=>id===payload.id)||typeof payload.value!=='boolean')throw Error('Tâche invalide');
  return {...state,checked:{...state.checked,[k]:{...(own(state.checked,k)||{}),[payload.id]:payload.value}}}
 }
 if(action==='note'){
  if(typeof payload!=='string'||payload.length>500)throw Error('Note invalide');
  return {...state,notes:{...state.notes,[k]:payload}}
 }
 if(action==='clear'){
  const notes={...state.notes},checked={...state.checked};delete notes[k];delete checked[k];return {...state,notes,checked}
 }
 throw Error('Action inconnue')
}
if(typeof module!=='undefined'&&module.exports){module.exports={TASKS,parse,contextKey,matchingEvents,rosterCoverage,coverageLines,changedState};return}
const $=id=>document.getElementById(id);
let state=parse(null),snapshotRaw=null,selected='',eventId='',search='',dirty=false,blocked=false;
function status(message,error=false){$('binch-dungeon-status').textContent=message;$('binch-dungeon-status').dataset.error=String(error)}
function read(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}}
function catalog(){return Array.isArray(window.GRIMOIRE_DUNGEONS)?window.GRIMOIRE_DUNGEONS.filter(d=>d&&typeof d.name==='string'&&d.name.length>0&&d.name.length<=120):[]}
function current(){return catalog().find(d=>d.name===selected)}
function candidates(){return matchingEvents(current(),read(EVENTS,[]))}
function outing(){return eventId?candidates().find(e=>e.id===eventId):null}
function active(){return !!current()&&(!eventId||!!outing())}
function checks(){return own(state.checked,contextKey(selected,eventId))||{}}
function note(){return own(state.notes,contextKey(selected,eventId))||''}
function generalMembers(){
 const data=read(ROSTER,{});return Array.isArray(data.members)?data.members.filter(m=>m&&m.status==='Confirmé'&&typeof m.name==='string'&&typeof m.role==='string'&&m.group>0&&m.group<=8).slice(0,40):[]
}
function load(keepSelection=false){
 try{
  snapshotRaw=localStorage.getItem(KEY);state=parse(snapshotRaw);blocked=false;
  if(!keepSelection){selected=state.dungeon;eventId=own(state.contexts,dungeonKey(selected))||''}
  return true
 }catch(e){blocked=true;status('Préparation locale illisible : aucune modification autorisée.',true);return false}
}
function persist(next){
 try{
  if(blocked||localStorage.getItem(KEY)!==snapshotRaw){
   status('Préparation modifiée ailleurs : aucune écriture. Sauve le texte ailleurs ou annule puis recharge.',true);return false
  }
  const raw=JSON.stringify(next);parse(raw);localStorage.setItem(KEY,raw);
  if(localStorage.getItem(KEY)!==raw)throw Error('Écriture non confirmée');
  state=next;snapshotRaw=raw;return true
 }catch(e){status('Écriture non confirmée. Tes données ou ton brouillon restent disponibles.',true);return false}
}
function init(){
 const host=$('page-gm');if(!host||$('binch-dungeon-prep'))return;
 const section=document.createElement('section');section.id='binch-dungeon-prep';section.className='panel section';
 section.innerHTML='<div class="eyebrow">LA BINCH / PRÉPARATION DES INSTANCES</div><h2>Préparer un donjon</h2>'+
 '<p class="muted">Chaque sortie du calendrier possède sa propre checklist et ses notes. La préparation libre, conservée à part, ne valide jamais une nouvelle sortie.</p>'+
 '<div class="binch-dungeon-controls"><label>Rechercher un donjon<input id="binch-dungeon-search" type="search" placeholder="Nom, zone, continent"></label><label>Instance<select id="binch-dungeon-select"><option value="">Choisir un donjon</option></select></label></div>'+
 '<label class="binch-dungeon-context">Préparation<select id="binch-dungeon-outing"><option value="">Préparation libre</option></select></label>'+
 '<div id="binch-dungeon-info" class="binch-dungeon-info"></div>'+
 '<section class="binch-dungeon-checks"><h3>Checklist avant le départ</h3><div id="binch-dungeon-checklist"></div></section>'+
 '<label class="binch-dungeon-notes">Notes de préparation<textarea id="binch-dungeon-note" maxlength="500" rows="3" placeholder="Quêtes à prendre, chemin, rendez-vous, consignes…"></textarea></label>'+
 '<p class="muted">Les notes ne sont enregistrées qu’après validation.</p><div class="binch-dungeon-actions"><button type="button" id="binch-dungeon-save-note">Enregistrer les notes</button><button type="button" id="binch-dungeon-cancel-note">Annuler le brouillon</button></div>'+
 '<div id="binch-dungeon-roster"></div><div id="binch-dungeon-events"></div>'+
 '<div class="binch-dungeon-actions"><button type="button" id="binch-dungeon-copy">Copier le briefing Discord</button><button type="button" id="binch-dungeon-clear">Réinitialiser cette préparation</button></div>'+
 '<label id="binch-dungeon-copybox" hidden>Briefing à copier<textarea id="binch-dungeon-report" readonly rows="8"></textarea></label><p id="binch-dungeon-status" role="status" aria-live="polite"></p>';
 const calendar=$('binch-guild-calendar');if(calendar)calendar.insertAdjacentElement('afterend',section);else host.append(section);
 load();
 const searchInput=$('binch-dungeon-search'),select=$('binch-dungeon-select'),context=$('binch-dungeon-outing'),field=$('binch-dungeon-note');
 function options(){
  const terms=search.split(/\s+/).filter(Boolean);
  const filtered=catalog().filter(d=>terms.every(t=>norm([d.name,d.zone,d.continent].join(' ')).includes(t)));
  select.innerHTML='<option value="">Choisir un donjon ('+filtered.length+')</option>'+filtered.map(d=>'<option value="'+esc(d.name)+'"'+(d.name===selected?' selected':'')+'>'+esc(d.name)+'</option>').join('');
  if(selected&&!filtered.some(d=>d.name===selected))select.insertAdjacentHTML('beforeend','<option value="'+esc(selected)+'" selected>'+esc(selected)+' (hors filtre)</option>');
  const list=candidates();context.innerHTML='<option value="">Préparation libre</option>'+list.map(e=>'<option value="'+esc(e.id)+'"'+(e.id===eventId?' selected':'')+'>'+esc(e.date+' '+e.time+' · '+e.title)+'</option>').join('');
  if(eventId&&!list.some(e=>e.id===eventId))context.insertAdjacentHTML('beforeend','<option value="'+esc(eventId)+'" selected>Sortie indisponible (préparation conservée)</option>');
  context.disabled=!current()||blocked;
 }
 function guard(){
  if(!dirty)return false;status('Enregistre ou annule les notes avant de changer de préparation.',true);field.focus();return true
 }
 function copyHide(){$('binch-dungeon-copybox').hidden=true;$('binch-dungeon-report').value=''}
 function render(message='',error=false){
  options();const d=current(),e=outing(),valid=active(),done=checks();
  if(!dirty)field.value=note();
  field.disabled=(!valid||blocked)&&!dirty;field.readOnly=(!valid||blocked)&&dirty;
  $('binch-dungeon-save-note').disabled=!dirty||!valid||blocked;
  $('binch-dungeon-cancel-note').disabled=!dirty;
  $('binch-dungeon-copy').disabled=!valid||blocked||dirty;
  $('binch-dungeon-clear').disabled=!valid||blocked||dirty;
  if(!d){
   $('binch-dungeon-info').textContent='Sélectionne une instance du catalogue pour préparer ta sortie.';
   $('binch-dungeon-checklist').innerHTML='';$('binch-dungeon-roster').innerHTML='';$('binch-dungeon-events').innerHTML='';
  }else{
   const levels=Array.isArray(d.levels)?d.levels.join('–'):'non confirmés';
   $('binch-dungeon-info').innerHTML='<h3>'+esc(d.name)+'</h3><p>'+esc(d.zone||'Zone inconnue')+' · '+esc(d.continent||'')+' · Niveaux indicatifs '+esc(levels)+'</p><p><strong>'+esc(e?'Sortie : '+e.date+' à '+e.time:eventId?'Sortie indisponible — aucune modification de cette préparation.':'Préparation libre, indépendante du calendrier.')+'</strong></p><small>Les niveaux viennent de l’index. Stratégies et butin restent à vérifier.</small>';
   $('binch-dungeon-checklist').innerHTML=valid?TASKS.map(([id,text])=>'<label><input type="checkbox" data-dungeon-task="'+id+'"'+(done[id]?' checked':'')+(blocked||dirty?' disabled':'')+'> <span>'+esc(text)+'</span></label>').join(''):'';
   const general=generalMembers();const r=rosterCoverage(e);
   if(e)$('binch-dungeon-roster').innerHTML='<h3>Composition de cette sortie</h3>'+coverageLines(e,r).map(x=>'<p>'+esc(x)+'</p>').join('')+
    (r.ambiguous?'':r.confirmed.length?'<p>'+esc(r.confirmed.map(m=>m.name+' ('+m.role+')').join(', '))+'</p>':'<p class="muted">Aucune inscription confirmée.</p>');
   else $('binch-dungeon-roster').innerHTML='<h3>Registre général (pas un groupe de sortie confirmé)</h3><p>'+esc(general.map(m=>m.name+' ('+m.role+')').join(', ')||'Aucun membre confirmé dans le registre général.')+'</p>';
   const upcoming=candidates();$('binch-dungeon-events').innerHTML=upcoming.length?'<p class="muted">'+upcoming.length+' sortie(s) disponible(s) dans le sélecteur. Les rôles et coches restent indépendants.</p>':'<p class="muted">Aucune sortie correspondante dans le calendrier GM.</p>';
  }
  const count=TASKS.filter(([id])=>done[id]===true).length;
  status(blocked?'Préparation locale illisible : aucune modification autorisée.':message||(!valid?'Choisis une préparation disponible.':count+' / '+TASKS.length+' préparatifs effectués · sauvegarde locale.'),blocked||error)
 }
 function choose(d,id){
  if(guard()){options();return}
  if(blocked){options();return}
  if(id&&!matchingEvents(catalog().find(x=>x.name===d),read(EVENTS,[])).some(x=>x.id===id)){options();return}
  if(persist(changedState(state,d,id,'select'))){selected=d;eventId=id;copyHide();render()}else{load(true);render('Sélection non enregistrée ; vérifie le stockage.',true)}
 }
 searchInput.oninput=()=>{search=norm(searchInput.value);options()};
 select.onchange=()=>{const d=select.value;const remembered=own(state.contexts,dungeonKey(d))||'';choose(d,remembered&&matchingEvents(catalog().find(x=>x.name===d),read(EVENTS,[])).some(e=>e.id===remembered)?remembered:'')};
 context.onchange=()=>choose(selected,context.value);
 $('binch-dungeon-checklist').addEventListener('change',ev=>{
  const input=ev.target.closest('input[data-dungeon-task]');if(!input||!active()||blocked||dirty){render();return}
  if(persist(changedState(state,selected,eventId,'check',{id:input.dataset.dungeonTask,value:input.checked}))){copyHide();render()}
  else{load(true);render('Case non enregistrée. Vérifie la préparation actualisée.',true)}
 });
 field.oninput=()=>{const next=field.value!==note();if(next===dirty)return;dirty=next;copyHide();render(dirty?'Notes modifiées : enregistre le brouillon.':'')};
 $('binch-dungeon-save-note').onclick=()=>{
  if(!dirty||blocked||!active())return;
  if(persist(changedState(state,selected,eventId,'note',field.value))){dirty=false;copyHide();render('Notes enregistrées.')}
 };
 $('binch-dungeon-cancel-note').onclick=()=>{dirty=false;load(true);copyHide();render('Brouillon annulé.')};
 $('binch-dungeon-clear').onclick=()=>{
  if(guard()||blocked||!active()||!confirm('Effacer uniquement les notes et la checklist de cette préparation ?'))return;
  if(persist(changedState(state,selected,eventId,'clear'))){copyHide();render('Cette préparation a été réinitialisée.')}
 };
 $('binch-dungeon-copy').onclick=async()=>{
  if(guard()||blocked||!active())return;
  try{if(localStorage.getItem(KEY)!==snapshotRaw){load(true);render('Préparation actualisée : vérifie avant de copier.',true);return}}catch(e){status('Stockage inaccessible : copie refusée.',true);return}
  const d=current(),e=outing(),done=checks(),level=Array.isArray(d.levels)?d.levels.join('–'):'À confirmer';
  const lines=['LA BINCH — BRIEFING DONJON',d.name,e?'Sortie '+e.date+' à '+e.time+' · '+e.title:'Préparation libre — groupe non confirmé','Zone : '+(d.zone||'à confirmer')+' · Niveaux indicatifs : '+level,'',
   ...TASKS.map(([id,t])=>(done[id]?'[x] ':'[ ] ')+t)];
  if(note().trim())lines.push('','Notes : '+note().trim());
  if(e){const r=rosterCoverage(e);lines.push('',...coverageLines(e,r));if(!r.ambiguous)lines.push(...r.confirmed.map(m=>m.name+' — '+m.role))}
  lines.push('','Données d’instance indicatives. Vérifier les particularités de WoW Forever en jeu.');
  const report=$('binch-dungeon-report');report.value=lines.join('\n');$('binch-dungeon-copybox').hidden=false;report.focus();report.select?.();
  try{await navigator.clipboard.writeText(report.value);status('Briefing copié. Aucun envoi automatique.')}
  catch{status('Briefing affiché : copie le texte sélectionnable. Aucun envoi automatique.')}
 };
 function changed(){copyHide();render(dirty?'Notes non enregistrées : le calendrier ou le registre a changé.':'',dirty)}
 document.addEventListener('binch:roster-change',changed);document.addEventListener('binch:calendar-change',changed);
 window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
 window.addEventListener('storage',e=>{
  if(e.key===KEY||e.key===null){
   if(dirty){status('Préparation modifiée ailleurs. Ton brouillon est conservé.',true);return}
   load(true);copyHide();render('Préparation actualisée depuis un autre onglet.')
  }else if(e.key===EVENTS||e.key===ROSTER)changed()
 });
 render()
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
