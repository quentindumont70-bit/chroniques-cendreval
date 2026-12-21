/* La Binch Ultimate — optional per-character session plan.
   A local checklist, NOT a real WoW quest-completion signal. */
(()=>{'use strict';
const $=id=>document.getElementById(id),KEY='binch.ultimate.session.v1.';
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
let current='',state={duration:60,checked:[],active:null};
let closeArmed=false;
function character(){
 try{const p=JSON.parse(localStorage.getItem('grimoire.hub.v3'))||{};return [p.data?.pseudo||'aventurier',p.race||'',p.classe||''].map(x=>encodeURIComponent(String(x).trim().toLocaleLowerCase('fr'))).join('.')}
 catch{return 'aventurier..'}
}
function load(){
 const k=character();if(k===current)return;current=k;closeArmed=false;
 let v={};try{v=JSON.parse(localStorage.getItem(KEY+k))||{}}catch{}
 const duration=durations.includes(v.duration)?v.duration:60;
 const savedDuration=v.active?.duration, rows=durations.includes(savedDuration)?safeRows(v.active.rows).slice(0,quota(savedDuration)):[];
 const checked=safeChecked(v.checked);
 state={duration,checked,active:rows.length?{duration:savedDuration,rows,checked:safeChecked(v.active.checked).filter(id=>rows.some(row=>row.id===id))}:null};
}
function save(){try{localStorage.setItem(KEY+current,JSON.stringify(state));return true}catch{return false}}
function tasks(){const plan=window.BinchUltimate?.getPlan();return state.active?.rows??safeRows(plan?.actions?.filter(x=>x.when==='now')).slice(0,quota(state.duration))}
const checkedIds=()=>state.active?.checked??state.checked;
function announce(text){$('binch-session-message').textContent=text}
function saveNotice(text){announce(save()?text:'Enregistrement indisponible : ce changement ne survivra peut-être pas à la fermeture de la page.')}
function openTask(row){if(row)window.BinchUltimate?.open?.(row.page)}
function render(){
 const host=$('binch-ultimate-session');if(!host)return;load();
 const list=$('binch-session-list'),rows=tasks(),checked=new Set(checkedIds());
 const pick=$('binch-ultimate-session-duration');pick.value=String(state.active?.duration??state.duration);pick.disabled=!!state.active;
 const count=rows.filter(x=>checked.has(x.id)).length;
 const next=rows.find(x=>!checked.has(x.id));
 $('binch-session-progress').textContent=count+' / '+rows.length+' tâches cochées manuellement · '+(state.active?.duration??state.duration)+' min';
 $('binch-session-mode').textContent=state.active?'Session en cours : les recommandations nouvelles ne déplacent pas ta liste.':'Proposition : la liste suit tes recommandations jusqu’au démarrage.';
 $('binch-session-start').hidden=!!state.active;$('binch-session-start').disabled=!rows.length;
 $('binch-session-finish').hidden=!state.active;
 $('binch-session-finish').textContent=closeArmed?'Confirmer la fin de session':'Terminer la session';
 $('binch-session-keep').hidden=!closeArmed;
 $('binch-session-next').hidden=!state.active||!next;
 $('binch-session-next-title').textContent=next?.title??'';
 $('binch-session-next-title').parentElement.hidden=!state.active||!next;
 $('binch-session-clear').hidden=!!state.active;
 list.innerHTML=rows.length?rows.map((x,i)=>'<article class="binch-session-check"><label><input type="checkbox" data-session-done="'+esc(x.id)+'" '+(checked.has(x.id)?'checked':'')+'><span><strong>'+esc(x.title)+'</strong><small>'+esc(x.category)+' · '+esc(x.origin||'source locale')+'</small></span></label><button type="button" data-session-open="'+esc(x.page)+'">Ouvrir</button></article>').join(''):'<p>Pas de mission accessible à planifier. Mets ton profil à jour.</p>';
}
function summary(){
 const plan=window.BinchUltimate?.getPlan(),list=tasks(),completed=new Set(checkedIds());
 return 'LA BINCH — PLAN DE SESSION '+(state.active?.duration??state.duration)+' MIN\n'+(plan?.profile?.className||'Personnage')+' niveau '+(plan?.profile?.level||'?')+'\n'+list.map((x,i)=>(completed.has(x.id)?'[x] ':'[ ] ')+(i+1)+'. '+x.title+' — '+x.category).join('\n')+'\n\nListe de préparation personnelle, pas un état des quêtes du jeu.';
}
function mount(){
 const parent=$('binch-ultimate-briefing');if(!parent||$('binch-ultimate-session'))return false;
 const panel=document.createElement('details');panel.id='binch-ultimate-session';panel.className='binch-ultimate-session';
 panel.innerHTML='<summary>Préparer ma session WoW · itinéraire et checklist</summary><div class="binch-session-inner"><p>Choisis ton temps disponible, puis coche tes tâches au fil de la partie. Ces coches n’affectent jamais ton journal de quêtes WoW ni les Secrets & incontournables.</p><div class="binch-session-controls"><label>Temps disponible<select id="binch-ultimate-session-duration"><option value="30">30 minutes</option><option value="60">1 heure</option><option value="120">2 heures</option></select></label><button type="button" id="binch-session-start">Démarrer ma session</button><button type="button" id="binch-session-finish" hidden>Terminer la session</button><button type="button" id="binch-session-keep" hidden>Garder ma session</button><button type="button" id="binch-ultimate-session-copy">Copier mon programme</button><button type="button" id="binch-session-clear">Réinitialiser les coches</button></div><p id="binch-session-mode"></p><p id="binch-session-progress" role="status"></p><p hidden>À reprendre : <strong id="binch-session-next-title"></strong></p><button type="button" id="binch-session-next" hidden>Ouvrir la prochaine tâche</button><p id="binch-session-message" role="status"></p><div id="binch-session-list"></div><small>La session est gardée sur cet appareil, pour ce personnage seulement. Rien n’est envoyé au jeu.</small></div>';
 const actions=$('binch-ultimate-actions');if(actions)actions.after(panel);else parent.append(panel);
 $('binch-ultimate-session-duration').onchange=e=>{load();const duration=Number(e.target.value);if(!state.active&&durations.includes(duration)){state.duration=duration;saveNotice('');render()}};
 $('binch-session-clear').onclick=()=>{load();if(!state.active){state.checked=[];saveNotice('Coches de la proposition réinitialisées.');render()}};
 $('binch-session-start').onclick=()=>{
  load();if(state.active)return;
  const rows=tasks();if(!rows.length)return;
  state.active={duration:state.duration,rows,checked:state.checked.filter(id=>rows.some(row=>row.id===id))};
  saveNotice('Session démarrée. La liste ne bougera plus pendant la partie.');render();
 };
 $('binch-session-finish').onclick=()=>{
  load();if(!state.active)return;
  if(!closeArmed){closeArmed=true;announce('Confirme pour retirer cette session et ses coches. Ton journal WoW ne change pas.');render();return}
  const elapsedIds=new Set(state.active.rows.map(row=>row.id));
  state.checked=state.checked.filter(id=>!elapsedIds.has(id));state.active=null;closeArmed=false;
  saveNotice('Session terminée. Tu peux préparer la suivante.');render();
 };
 $('binch-session-keep').onclick=()=>{closeArmed=false;announce('Session conservée.');render()};
 $('binch-session-next').onclick=()=>{load();if(state.active)openTask(tasks().find(row=>!checkedIds().includes(row.id)))};

 $('binch-ultimate-session-copy').onclick=async()=>{
  load();const value=summary(),button=$('binch-ultimate-session-copy');
  try{await navigator.clipboard.writeText(value);button.textContent='Programme copié ✓';setTimeout(()=>button.textContent='Copier mon programme',1700)}catch{window.prompt('Copier mon plan de session',value)}
 };
 panel.addEventListener('change',e=>{
  const box=e.target.closest('[data-session-done]');if(!box)return;
  load();const id=box.dataset.sessionDone;if(!tasks().some(row=>row.id===id))return;
  const set=new Set(checkedIds());if(box.checked)set.add(id);else set.delete(id);
  if(state.active)state.active.checked=[...set];else state.checked=[...set].slice(-30);
  saveNotice('');render();
  [...$('binch-session-list').querySelectorAll('[data-session-done]')].find(input=>input.dataset.sessionDone===id)?.focus({preventScroll:true});
 });
 panel.addEventListener('click',e=>{const b=e.target.closest('[data-session-open]');if(b)window.BinchUltimate?.open?.(b.dataset.sessionOpen)});
 document.addEventListener('binch:ultimate-updated',()=>{if(panel.open){if(character()!==current)announce('');render()}});
 window.addEventListener('storage',e=>{if(!e.key||e.key==='grimoire.hub.v3'||e.key===KEY+current){current='';announce('');if(panel.open)render()}});
 panel.addEventListener('toggle',()=>{if(panel.open)render()});
 load();if(state.active){panel.open=true;render()}
 return true;
}
function init(){if(mount())return;const home=$('page-hub');if(!home)return;const mo=new MutationObserver(()=>{if(mount())mo.disconnect()});mo.observe(home,{childList:true,subtree:true});setTimeout(()=>mo.disconnect(),12000)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();