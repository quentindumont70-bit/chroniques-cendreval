/* Municipal public dates, no address or personal data. CCPA official 2026 and 2027 calendars. */
(function(){'use strict';
function makeSchedule(){
 const years={2026:{ordures:[[2,9,16,23,30],[6,13,20,27],[6,13,20,27],[3,10,17,24,30],[7,15,22,29],[5,12,19,26],[3,10,17,24,31],[7,14,21,28],[4,11,18,25],[2,9,16,23,30],[6,13,20,27],[4,11,18,24,31]],tri:[[12,26],[9,23],[9,23],[7,20],[4,18],[1,15,29],[13,27],[10,24],[7,21],[5,19],[2,16,30],[14,28]]},
  2027:{"ordures":[[8,15,22,29],[5,12,19,26],[5,12,19,26],[2,9,16,23,30],[7,14,21,28],[4,11,18,25],[2,9,16,23,30],[6,13,20,27],[3,10,17,24],[1,8,15,22,29],[5,12,19,26],[3,10,17,24,31]],"tri":[[11,25],[8,22],[8,22],[5,19],[3,17,31],[14,28],[12,26],[9,23],[6,20],[4,18],[2,15,29],[13,27]]}};
 return Object.entries(years).flatMap(([year,months])=>Object.entries(months).flatMap(([kind,ms])=>ms.flatMap((days,m)=>days.map(d=>({kind,date:year+'-'+String(m+1).padStart(2,'0')+'-'+String(d).padStart(2,'0')}))))).sort((a,b)=>a.date.localeCompare(b.date));
}
function dayParis(now){const p=new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);return ['year','month','day'].map(t=>p.find(x=>x.type===t).value).join('-')}
function shift(day,n){const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)}
function upcoming(schedule,today){return schedule.filter(x=>x.date>=today).map(x=>({...x,evening:shift(x.date,-1)}))}
const schedule=makeSchedule();
const names={ordures:'Ordures ménagères',tri:'Tri sélectif'};
const fmt=d=>new Intl.DateTimeFormat('fr-FR',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'}).format(new Date(d+'T12:00:00Z'));
function el(tag,cls,value){const n=document.createElement(tag);if(cls)n.className=cls;if(value)n.textContent=value;return n}
const KEY='big-cthu-v2-collectes-reglage-v1';
const emptyManual=()=>({ordures:null,tri:null});
const emptyPref=()=>({version:1,mode:'unset',manual:emptyManual()});
const plain=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const exact=(x,keys)=>plain(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
function validDay(s){if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s)||s<'2000-01-01'||s>'2100-12-31')return false;const d=new Date(s+'T12:00:00Z');return Number.isFinite(+d)&&d.toISOString().slice(0,10)===s;}
const validCadence=x=>x===null||exact(x,['anchor','interval'])&&validDay(x.anchor)&&[7,14].includes(x.interval);
function validPref(p){return exact(p,['version','mode','manual'])&&p.version===1&&['official','manual','off'].includes(p.mode)&&exact(p.manual,['ordures','tri'])&&Object.values(p.manual).every(validCadence)&&(p.mode!=='manual'||Object.values(p.manual).some(Boolean));}
function decode(raw){if(raw===null)return emptyPref();const p=JSON.parse(raw);if(!validPref(p))throw Error('Réglage illisible.');return p;}
function manualSchedule(manual,today){
 if(!validDay(today)||!exact(manual,['ordures','tri'])||!Object.values(manual).every(validCadence))return [];
 const horizon=shift(today,90),out=[];
 for(const kind of ['ordures','tri']){
  const c=manual[kind];if(!c)continue;
  const delta=Math.round((new Date(today+'T12:00:00Z')-new Date(c.anchor+'T12:00:00Z'))/86400000);
  let date=shift(c.anchor,Math.max(0,Math.ceil(delta/c.interval))*c.interval);
  if(!validDay(date))continue;
  // Always retain the first known future date, even outside the 90-day list.
  do{out.push({kind,date});date=shift(date,c.interval)}while(validDay(date)&&date<=horizon);
 }
 return out.sort((a,b)=>a.date.localeCompare(b.date));
}
if(typeof document==='undefined'){module.exports={KEY,makeSchedule,dayParis,shift,upcoming,manualSchedule,validPref,decode};return;}
function current(){try{const raw=typeof localStorage==='undefined'?null:localStorage.getItem(KEY);return {known:true,raw,pref:decode(raw)}}catch{return {known:false,raw:null,pref:emptyPref()}}}
const stateByRoot=new WeakMap();
function writePreference(p,expected){
 if(!validPref(p))throw Error('Indique au moins une date valide et le rythme choisi.');
 if(localStorage.getItem(KEY)!==expected)throw Error('Le réglage a changé ailleurs. Recharge avant de réessayer.');
 const raw=JSON.stringify(p);localStorage.setItem(KEY,raw);
 if(localStorage.getItem(KEY)!==raw)throw Error('Enregistrement non confirmé.');
}
function attach(root){
 if(stateByRoot.has(root))return stateByRoot.get(root);
 const state={expected:null};stateByRoot.set(root,state);
 const settings=root.querySelector('[data-collectes-settings]'),form=root.querySelector('[data-collectes-form]');
 const feedback=root.querySelector('[data-collectes-settings-status]')||root.querySelector('[data-collectes-feedback]');
 function hydrate(){
  if(!form?.elements)return;
  const c=current();state.expected=c.raw;
  for(const kind of ['ordures','tri']){
   const cadence=c.pref.manual[kind];form.elements.namedItem(kind+'Date').value=cadence?.anchor||'';
   form.elements.namedItem(kind+'Interval').value=String(cadence?.interval||(kind==='tri'?14:7));
  }
  if(feedback)feedback.textContent=c.known?'Réglage chargé.':'Réglage illisible : aucun remplacement.';
 }
 function setMode(mode){
  try{const c=current();if(!c.known)throw Error('Réglage illisible : aucune modification.');
   writePreference({...c.pref,mode},c.raw);render();hydrate();if(feedback)feedback.textContent=mode==='off'?'Collectes masquées. Ton rythme reste conservé.':'Calendrier Saint-Denis activé sur cet appareil.';
  }catch(e){if(feedback)feedback.textContent=e.message}
 }
 root.querySelector('[data-collectes-activate]')?.addEventListener?.('click',()=>setMode('official'));
 root.querySelector('[data-collectes-official]')?.addEventListener?.('click',()=>setMode('official'));
 root.querySelector('[data-collectes-hide]')?.addEventListener?.('click',()=>setMode('off'));
 root.querySelector('[data-collectes-reload]')?.addEventListener?.('click',hydrate);
 settings?.addEventListener?.('toggle',()=>{if(settings.open)hydrate()});
 form?.addEventListener?.('submit',e=>{
  e.preventDefault();
  try{const c=current();if(!c.known)throw Error('Réglage illisible : aucune modification.');
   const manual=emptyManual();
   for(const kind of ['ordures','tri']){const anchor=form.elements.namedItem(kind+'Date').value,interval=Number(form.elements.namedItem(kind+'Interval').value);if(anchor)manual[kind]={anchor,interval};}
   writePreference({version:1,mode:'manual',manual},state.expected);render();hydrate();if(feedback)feedback.textContent='Rythme manuel enregistré. Vérifie les reports auprès de ta commune.';
  }catch(e){if(feedback)feedback.textContent=e.message}
 });
 hydrate();if(settings&&typeof location!=='undefined'&&location.hash==='#collectesReglage')settings.open=true;return state;
}
function render(){
 const today=dayParis(new Date()),c=current(),mode=c.known?c.pref.mode:'invalid';
 const future=upcoming(mode==='manual'?manualSchedule(c.pref.manual,today):mode==='off'||mode==='invalid'?[]:schedule,today);
 const compact=document.getElementById?.('compactCollectes');if(compact){const local=document.body?.dataset?.cockpitView==='local';let allowed=!local;try{allowed=allowed||JSON.parse(document.body.dataset.localPulseScope||'null')?.includes('maison')===true}catch{}compact.hidden=!allowed||mode==='off';const title=document.getElementById('compactCollecteCount'),detail=document.getElementById('compactCollecteNext');
  if(!allowed||mode==='off'){title.textContent='';detail.textContent=''}else if(mode==='invalid'){title.textContent='Réglage à vérifier';detail.textContent='Aucune date confirmée'}else if(mode==='unset'){title.textContent='À configurer';detail.textContent='Pas de collecte attribuée'}else{const next=['ordures','tri'].map(k=>future.find(e=>e.kind===k)).filter(Boolean).sort((a,b)=>a.date.localeCompare(b.date));const label=x=>x.kind==='ordures'?'Ordures':'Tri';const first=next[0];const urgent=next.filter(x=>x.date===today||x.evening===today);title.textContent=urgent.length?urgent.map(x=>label(x)+(x.date===today?' auj.':' ce soir')).join(' · '):first?label(first)+' '+fmt(first.date):'Aucune date confirmée';detail.textContent=next.length?next.map(x=>label(x)+' '+fmt(x.date)).join(' · ')+(mode==='manual'?' · prévision':''):'Ouvrir Maison';}}

 for(const root of document.querySelectorAll('[data-cthu-collectes]')){
  attach(root);const host=root.querySelector('[data-collectes-next]');if(!host)continue;
  const source=root.querySelector('[data-collectes-source]');
  if(source)source.textContent=mode==='manual'?'Ton rythme manuel · prévisions hors reports et jours fériés.':mode==='official'?'Saint-Denis-en-Bugey · calendriers officiels 2026–2027 activés sur cet appareil.':mode==='off'?'Collectes masquées sur cet appareil. Les réglages sont conservés.':mode==='invalid'?'Réglage illisible. Aucune date ni modification confirmée.':'Calendrier non configuré. Aperçu historique Saint-Denis-en-Bugey (2026–2027), pas une collecte attribuée à ton adresse.';
  const activate=root.querySelector('[data-collectes-activate]');if(activate)activate.hidden=!['unset','off'].includes(mode);
  const official=root.querySelector('[data-collectes-official-details]');if(official)official.hidden=!['official','unset'].includes(mode);
  const manual=root.querySelector('[data-collectes-manual-details]');if(manual)manual.hidden=mode!=='manual';
  host.replaceChildren();
  if(!['off','invalid'].includes(mode))for(const kind of ['ordures','tri']){
   const x=future.find(e=>e.kind===kind),row=el('div','cthu-collecte-row'),title=el('strong','',(kind==='ordures'?'🟢 ':'🟡 ')+names[kind]);row.append(title);
   if(x){row.append(el('span','',fmt(x.date)));const urgent=x.evening===today?'À sortir ce soir':x.date===today?'Collecte aujourd’hui':'À sortir '+fmt(x.evening)+' au soir';row.append(el('small',mode!=='unset'&&(x.evening===today||x.date===today)?'cthu-collecte-urgent':'',(mode==='unset'?'Aperçu · ':mode==='manual'?'Prévision · ':'')+urgent))}
   else row.append(el('small','',mode==='manual'?'Rythme de ce bac non configuré.':'Prochaine date à confirmer sur le calendrier officiel.'));
   host.append(row);
  }
  if(mode==='off'||mode==='invalid')host.append(el('p','',mode==='off'?'Tu peux réactiver le calendrier ou ton rythme manuel dans les réglages.':'Le stockage est préservé.'));
  const detail=root.querySelector('[data-collectes-list]');if(detail){detail.replaceChildren();if(mode==='official'||mode==='unset'){for(const x of future)detail.append(el('li','',fmt(x.date)+' · '+names[x.kind]+' — sortie '+fmt(x.evening)+' au soir'));if(!future.length)detail.append(el('li','','Aucune date officielle à venir dans Big Cthu.'));}}
  const manualList=root.querySelector('[data-collectes-manual-list]');if(manualList){manualList.replaceChildren();if(mode==='manual')for(const x of future.filter(e=>e.date<=shift(today,90)))manualList.append(el('li','',fmt(x.date)+' · '+names[x.kind]+' — prévision manuelle'));}
 }
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',render,{once:true});else render();window.addEventListener('pageshow',render);document.addEventListener('bigcthu:pulse-scope',render);window.addEventListener('storage',e=>{if(e.key===KEY||e.key===null)render()});document.addEventListener('visibilitychange',()=>{if(!document.hidden)render()});setInterval(()=>{if(!document.hidden)render()},60000);
})();
