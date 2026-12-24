/* La Binch Ultimate — optional per-character session plan.
   A local checklist, NOT a real WoW quest-completion signal. */
(()=>{'use strict';
const $=id=>document.getElementById(id),KEY='binch.ultimate.session.v1.', EXACT='binch.ultimate.session.v2:';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const durations=[30,60,120], quota=n=>n===30?3:n===60?5:8;
const bounded=(x,n)=>typeof x==='string'?x.trim().slice(0,n):'';
const safeChecked=x=>Array.isArray(x)?[...new Set(x.map(v=>bounded(v,100)).filter(Boolean))].slice(-30):[];
function safeRows(rows){
 const seen=new Set(),out=[];
 for(const raw of Array.isArray(rows)?rows.slice(0,40):[]){
  const id=bounded(raw?.id,100),title=bounded(raw?.title,120),page=bounded(raw?.page,40);
  if(!id||!title||!/^[a-z0-9-]+$/.test(page)||seen.has(id))continue;
  seen.add(id);out.push({id,title,page,category:bounded(raw.category,50),origin:bounded(raw.origin,80)});
 }
 return out;
}
const HISTORY_LIMIT=5;
function safeHistory(raw){
 const seen=new Set(),out=[];
 for(const item of Array.isArray(raw)?raw.slice(0,HISTORY_LIMIT):[]){
  const id=bounded(item?.id,100),closedAt=bounded(item?.closedAt,35),duration=item?.duration;
  if(!id||seen.has(id)||!durations.includes(duration)||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(closedAt)||Number.isNaN(Date.parse(closedAt)))continue;
  const rows=safeRows(item.rows).slice(0,quota(duration));if(!rows.length)continue;
  seen.add(id);out.push({id,closedAt,duration,rows,checked:safeChecked(item.checked).filter(id=>rows.some(row=>row.id===id))});
 }
 return out;
}
const empty=()=>({duration:60,checked:[],active:null,history:[]});
const clean=x=>{const s=typeof x==='string'?x.trim().normalize('NFC'):'';return s.length<=120?s:''};
let current=null,state=empty(),closeArmed=false,storageBlocked=false,rawSeen=null,scopeSeen=null;
function character(){
 try{const p=JSON.parse(localStorage.getItem('grimoire.hub.v3'))||{},name=clean(p.data?.pseudo),realm=clean(p.data?.realm),race=clean(p.race),classe=clean(p.classe);
 const legacy=[name,race,classe].map(x=>encodeURIComponent(x.toLocaleLowerCase('fr'))).join('.');
 if(!name||!race||!classe||(p.data?.realm!=null&&p.data.realm!==''&&!realm))return null;
 const key=realm?EXACT+JSON.stringify([name.toLowerCase(),realm.toLowerCase(),race,classe]):KEY+legacy;
 return {key,name,realm,race,classe,legacy:KEY+legacy};
 }catch{return null}
}
function readState(scope){
 if(!scope)return {raw:null,value:empty(),blocked:true};
 let v={},raw=null;try{raw=localStorage.getItem(scope.key);if(raw!==null){v=JSON.parse(raw);if(!v||typeof v!=='object'||Array.isArray(v))throw Error('invalid session')}
 const duration=durations.includes(v.duration)?v.duration:60;
 const savedDuration=v.active?.duration, rows=durations.includes(savedDuration)?safeRows(v.active.rows).slice(0,quota(savedDuration)):[];
 const checked=safeChecked(v.checked),history=safeHistory(v.history),active=rows.length?{duration:savedDuration,rows,checked:safeChecked(v.active.checked).filter(id=>rows.some(row=>row.id===id))}:null;
 // A new exact-identity carnet must never silently discard malformed records.
 if(scope.realm&&raw!==null){const canonical=x=>Array.isArray(x)?x.map(canonical):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])])):x;const equal=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));const sameList=(a,b)=>Array.isArray(a)&&equal(a,b);if(!durations.includes(v.duration)||!sameList(v.checked,checked)||!sameList(v.history,history)||!(v.active===null||(active&&equal(v.active,active))))throw Error('invalid exact session')}
 return {raw,value:{...v,duration,checked,active,history},blocked:false};
 }catch{return {raw:null,value:empty(),blocked:true}}
}
function load(force=false){const scope=character(),key=scope?.key??null;if(!force&&key===current&&scopeSeen!==null)return;current=key;scopeSeen=scope;closeArmed=false;const result=readState(scope);state=result.value;storageBlocked=result.blocked;rawSeen=result.raw;}
function fresh(){const scope=character();let changed=scope?.key!==scopeSeen?.key;try{changed=changed||(!storageBlocked&&current!==null&&localStorage.getItem(current)!==rawSeen)}catch{changed=true}if(changed){load(true);render();announce('Personnage ou carnet modifié ailleurs. Vérifie la session affichée avant de réessayer.');return false}return !storageBlocked}
function save(next=state){
 if(storageBlocked||character()?.key!==current)return false;
 try{if(localStorage.getItem(current)!==rawSeen)return false;const raw=JSON.stringify(next);localStorage.setItem(current,raw);if(localStorage.getItem(current)!==raw)return false;rawSeen=raw;state=next;return true}catch{return false}
}
function legacyExists(scope){try{return !!scope?.realm&&localStorage.getItem(scope.legacy)!==null}catch{return false}}
function publicSummary(){const scope=character(),r=readState(scope),active=r.value.active,checked=active?.checked??[];return {key:scope?.key??null,identity:scope?scope.name+' · '+(scope.realm||'sans royaume (carnet manuel)')+' · '+scope.race+' · '+scope.classe:'Profil à compléter',blocked:r.blocked,legacy:legacyExists(scope),active:!!active,duration:active?.duration??r.value.duration,total:active?.rows.length??0,done:checked.length,next:active?.rows.find(x=>!checked.includes(x.id))?.title??'',history:r.value.history.length};}
function openSession(expectedKey){const panel=$('binch-ultimate-session');if(!panel||expectedKey!==character()?.key)return false;load(true);window.BinchUltimate?.refresh?.();panel.open=true;for(let parent=panel.parentElement?.closest?.('details');parent;parent=parent.parentElement?.closest?.('details'))parent.open=true;render();const summary=panel.querySelector?.('summary');summary?.focus({preventScroll:true});summary?.scrollIntoView?.({block:'start',behavior:'instant'});return true;}
window.BinchUltimateSession=Object.freeze({summary:publicSummary,open:openSession});
function recommendations(){const plan=window.BinchUltimate?.getPlan();return safeRows(scopeSeen?.realm&&plan?.sessionIdentity!==scopeSeen.key?[]:plan?.actions?.filter(x=>x.when==='now'))}
function tasks(){return state.active?.rows??recommendations().slice(0,quota(state.duration))}
function checkedLater(item){
 const index=state.history.findIndex(x=>x.id===item.id);
 return new Set(index>0?state.history.slice(0,index).flatMap(x=>x.checked):[]);
}
function historyRemaining(item){const later=checkedLater(item);return item.rows.filter(row=>!item.checked.includes(row.id)&&!later.has(row.id))}
function resumedRows(item,duration){
 const remaining=historyRemaining(item),known=new Set(item.rows.map(row=>row.id));
 return [...remaining,...recommendations().filter(row=>!known.has(row.id))].slice(0,quota(duration));
}
function renderHistory(){
 const host=$('binch-session-history-list');if(!host)return;
 $('binch-session-history-count').textContent=state.history.length+' / '+HISTORY_LIMIT+' sessions récentes conservées pour ce personnage.';
 host.innerHTML=state.history.length?state.history.map(item=>{
  const remaining=historyRemaining(item),later=checkedLater(item),date=new Date(item.closedAt).toLocaleString('fr-FR',{dateStyle:'short',timeStyle:'short'});
  const label='Reprendre '+Math.min(remaining.length,quota(state.duration))+' / '+remaining.length+' tâches restantes';
  return '<details class="binch-session-receipt"><summary>'+esc(date)+' · '+item.checked.length+' / '+item.rows.length+' cochées · '+item.duration+' min</summary><ul>'+item.rows.map(row=>'<li>'+ (item.checked.includes(row.id)?'✓ Cochée : ':later.has(row.id)?'○ Non cochée alors (cochée ensuite) : ':'○ À reprendre : ')+esc(row.title)+'</li>').join('')+'</ul>'+
   (remaining.length&&!state.active&&!storageBlocked?'<button type="button" data-session-resume="'+esc(item.id)+'">'+esc(label)+'</button><small>La durée choisie limite le nombre de tâches ; de nouvelles suggestions peuvent compléter les places libres. Les autres restent dans ce bilan.</small>':'')+'</details>';
 }).join(''):'<p>Aucun bilan encore. Terminer une session conserve ici son récapitulatif.</p>';
}
function resumeHistory(id){
 if(!fresh()||state.active)return;
 const item=state.history.find(x=>x.id===id);if(!item||!historyRemaining(item).length)return;
 const rows=resumedRows(item,state.duration);if(!rows.length)return;
 const next={...state,active:{duration:state.duration,rows,checked:[]}};
 if(commitNotice(next,'Nouvelle session à partir du bilan : aucune quête du jeu n’a été modifiée.'))closeArmed=false;
}
const checkedIds=()=>state.active?.checked??state.checked;
function announce(text){$('binch-session-message').textContent=text}
function commitNotice(next,text){if(save(next)){announce(text);render();return true}load(true);render();announce('Écriture non confirmée. Carnet relu sans réécriture ; vérifie le nouvel état avant de réessayer.');return false}
function openTask(row){if(row)window.BinchUltimate?.open?.(row.page)}
function render(){
 const host=$('binch-ultimate-session');if(!host)return;load();
 const list=$('binch-session-list'),rows=storageBlocked?[]:tasks(),checked=new Set(checkedIds());
 const scopeLabel=$('binch-session-identity');scopeLabel.textContent=publicSummary().identity+(legacyExists(scopeSeen)?' · ancien carnet sans royaume conservé à part. Aucune attribution automatique.':'');
 const pick=$('binch-ultimate-session-duration');pick.value=String(state.active?.duration??state.duration);pick.disabled=!!state.active||storageBlocked;
 const count=rows.filter(x=>checked.has(x.id)).length;
 const next=rows.find(x=>!checked.has(x.id));
 $('binch-session-progress').textContent=count+' / '+rows.length+' tâches cochées manuellement · '+(state.active?.duration??state.duration)+' min';
 $('binch-session-mode').textContent=state.active?'Session en cours : les recommandations nouvelles ne déplacent pas ta liste.':'Proposition : la liste suit tes recommandations jusqu’au démarrage.';
 $('binch-session-start').hidden=!!state.active;$('binch-session-start').disabled=!rows.length||storageBlocked;
 $('binch-session-finish').hidden=!state.active;$('binch-session-finish').disabled=storageBlocked;
 $('binch-session-finish').textContent=closeArmed?'Confirmer la fin de session':'Terminer la session';
 $('binch-session-keep').hidden=!closeArmed;
 $('binch-session-next').hidden=!state.active||!next;
 $('binch-session-next-title').textContent=next?.title??'';
 $('binch-session-next-title').parentElement.hidden=!state.active||!next;
 $('binch-session-clear').hidden=!!state.active;$('binch-session-clear').disabled=storageBlocked;
 if(storageBlocked)announce('Identité incomplète ou historique/stockage illisible : conservé sans modification.');$('binch-ultimate-session-copy').disabled=storageBlocked;
 list.innerHTML=rows.length?rows.map((x,i)=>'<article class="binch-session-check"><label><input type="checkbox" data-session-done="'+esc(x.id)+'" '+(checked.has(x.id)?'checked':'')+(storageBlocked?' disabled':'')+'><span><strong>'+esc(x.title)+'</strong><small>'+esc(x.category)+' · '+esc(x.origin||'source locale')+'</small></span></label><button type="button" data-session-open="'+esc(x.page)+'">Ouvrir</button></article>').join(''):'<p>Pas de mission accessible à planifier. Mets ton profil à jour.</p>';
 renderHistory();
 if(typeof document.dispatchEvent==='function'&&typeof Event==='function')document.dispatchEvent(new Event('binch:session-changed'));
}
function summary(){
 const plan=window.BinchUltimate?.getPlan(),list=tasks(),completed=new Set(checkedIds());
 return 'LA BINCH — PLAN DE SESSION '+(state.active?.duration??state.duration)+' MIN\n'+publicSummary().identity+' · niveau '+(plan?.profile?.level||'?')+'\n'+list.map((x,i)=>(completed.has(x.id)?'[x] ':'[ ] ')+(i+1)+'. '+x.title+' — '+x.category).join('\n')+'\n\nListe de préparation personnelle, pas un état des quêtes du jeu.';
}
function mount(){
 const parent=$('binch-ultimate-briefing');if(!parent||$('binch-ultimate-session'))return false;
 const panel=document.createElement('details');panel.id='binch-ultimate-session';panel.className='binch-ultimate-session';
 panel.innerHTML='<summary>Préparer ma session WoW · itinéraire et checklist</summary><div class="binch-session-inner"><p>Choisis ton temps disponible, puis coche tes tâches au fil de la partie. Ces coches n’affectent jamais ton journal de quêtes WoW ni les Secrets & incontournables. Les suggestions du briefing et les anciens objectifs personnels restent des repères locaux, pas des observations certifiées de ce royaume.</p><p id="binch-session-identity" role="status"></p><div class="binch-session-controls"><label>Temps disponible<select id="binch-ultimate-session-duration"><option value="30">30 minutes</option><option value="60">1 heure</option><option value="120">2 heures</option></select></label><button type="button" id="binch-session-start">Démarrer ma session</button><button type="button" id="binch-session-finish" hidden>Terminer la session</button><button type="button" id="binch-session-keep" hidden>Garder ma session</button><button type="button" id="binch-ultimate-session-copy">Copier mon programme</button><button type="button" id="binch-session-clear">Réinitialiser les coches</button></div><p id="binch-session-mode"></p><p id="binch-session-progress" role="status"></p><p hidden>À reprendre : <strong id="binch-session-next-title"></strong></p><button type="button" id="binch-session-next" hidden>Ouvrir la prochaine tâche</button><p id="binch-session-message" role="status"></p><div id="binch-session-list"></div><section class="binch-session-history" aria-labelledby="binch-session-history-title"><h3 id="binch-session-history-title">Mes dernières sessions</h3><p id="binch-session-history-count" role="status"></p><div id="binch-session-history-list"></div><small>Bilan manuel, pas un journal WoW. Rien n’est envoyé au jeu.</small></section><small>La session est gardée sur cet appareil, pour ce personnage seulement. Rien n’est envoyé au jeu.</small></div>';
 const actions=$('binch-ultimate-actions');if(actions)actions.after(panel);else parent.append(panel);
 $('binch-ultimate-session-duration').onchange=e=>{if(!fresh())return;const duration=Number(e.target.value);if(!state.active&&durations.includes(duration))commitNotice({...state,duration},'Durée enregistrée.')};
 $('binch-session-clear').onclick=()=>{if(!fresh())return;if(!state.active)commitNotice({...state,checked:[]},'Coches de la proposition réinitialisées.')};
 $('binch-session-start').onclick=()=>{
  if(!fresh()||state.active)return;
  const rows=tasks();if(!rows.length)return;
  commitNotice({...state,active:{duration:state.duration,rows,checked:state.checked.filter(id=>rows.some(row=>row.id===id))}},'Session démarrée. La liste ne bougera plus pendant la partie.');
 };
 $('binch-session-finish').onclick=()=>{
  if(!fresh()||!state.active)return;
  if(!closeArmed){closeArmed=true;announce('Confirme la fin : le bilan manuel restera dans Mes dernières sessions. Ton journal WoW ne change pas.');render();return}
  const elapsedIds=new Set(state.active.rows.map(row=>row.id)),closedAt=new Date().toISOString();
  const receipt={...state.active,id:Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,12),closedAt};
  const next={...state,checked:state.checked.filter(id=>!elapsedIds.has(id)),active:null,history:[receipt,...state.history].slice(0,HISTORY_LIMIT)};
  if(!save(next)){load(true);render();announce('Bilan non confirmé. Carnet relu sans réécriture ; vérifie le nouvel état avant de réessayer.');return}
  closeArmed=false;announce('Session terminée et bilan local conservé. Tu peux préparer la suivante.');render();
 };
 $('binch-session-keep').onclick=()=>{if(!fresh())return;closeArmed=false;announce('Session conservée.');render()};
 $('binch-session-next').onclick=()=>{if(fresh()&&state.active)openTask(tasks().find(row=>!checkedIds().includes(row.id)))};

 $('binch-ultimate-session-copy').onclick=async()=>{
  if(!fresh())return;const value=summary(),button=$('binch-ultimate-session-copy');
  try{await navigator.clipboard.writeText(value);button.textContent='Programme copié ✓';setTimeout(()=>button.textContent='Copier mon programme',1700)}catch{window.prompt('Copier mon plan de session',value)}
 };
 panel.addEventListener('change',e=>{
  const box=e.target.closest('[data-session-done]');if(!box)return;
  if(!fresh())return;const id=box.dataset.sessionDone;if(!tasks().some(row=>row.id===id))return;
  const set=new Set(checkedIds());if(box.checked)set.add(id);else set.delete(id);
  const next=state.active?{...state,active:{...state.active,checked:[...set]}}:{...state,checked:[...set].slice(-30)};
  if(!commitNotice(next,''))return;
  [...$('binch-session-list').querySelectorAll('[data-session-done]')].find(input=>input.dataset.sessionDone===id)?.focus({preventScroll:true});
 });
 panel.addEventListener('click',e=>{const resume=e.target.closest('[data-session-resume]');if(resume){resumeHistory(resume.dataset.sessionResume);return}const b=e.target.closest('[data-session-open]');if(b&&fresh())window.BinchUltimate?.open?.(b.dataset.sessionOpen)});
 document.addEventListener('binch:ultimate-updated',()=>{if(panel.open){if(character()?.key!==current)announce('');render()}});
 window.addEventListener('storage',e=>{if(!e.key||e.key==='grimoire.hub.v3'||e.key===current){load(true);announce('');if(panel.open)render()}});
 panel.addEventListener('toggle',()=>{if(panel.open)render()});
 load();if(state.active){panel.open=true;render()}
 if(typeof document.dispatchEvent==='function'&&typeof Event==='function')document.dispatchEvent(new Event('binch:session-changed'));
 return true;
}
function init(){if(mount())return;const home=$('page-hub');if(!home)return;const mo=new MutationObserver(()=>{if(mount())mo.disconnect()});mo.observe(home,{childList:true,subtree:true});setTimeout(()=>mo.disconnect(),12000)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();