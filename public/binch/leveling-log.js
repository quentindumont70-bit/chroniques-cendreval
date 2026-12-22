/* La Binch — journal de progression manuel, indépendant de GrimoireSync. */
(()=>{'use strict';
const PREFIX='binch.leveling.log.v1.',$=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function read(k,f){try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}}
function profile(){const p=read('grimoire.hub.v3',{});return{name:String(p.data?.pseudo||'Aventurier').trim(),cls:p.classe||'',race:p.race||'',level:Math.max(1,Math.min(60,Number(p.data?.level)||1))}}
function key(p){return PREFIX+[p.name,p.race,p.cls].map(s=>encodeURIComponent(String(s).toLocaleLowerCase('fr'))).join('.')}
function valid(x){return x&&Number.isInteger(x.level)&&x.level>=1&&x.level<=60&&typeof x.when==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x.when)&&!Number.isNaN(Date.parse(x.when+'T00:00:00'))&&typeof x.note==='string'&&x.note.length<=240&&typeof x.zone==='string'&&x.zone.length<=100&&Number.isInteger(x.minutes)&&x.minutes>=0&&x.minutes<=1440}
function parseSnapshot(raw){
 const value=raw===null?[]:JSON.parse(raw);
 if(!Array.isArray(value)||value.length>240)throw Error('Journal non reconnu ou plus de 240 sessions.');
 const ids=new Set();
 for(const x of value){
  if(!valid(x)||typeof x.id!=='string'||!x.id||ids.has(x.id))throw Error('Session non reconnue ou identifiant ambigu.');
  ids.add(x.id);
 }
 return value;
}
function commitSnapshot(storage,snapshot,next,currentKey){
 if(snapshot.key!==currentKey||storage.getItem(snapshot.key)!==snapshot.raw)throw Error('Le journal a changé. Réessaie sans écraser les autres sessions.');
 const encoded=JSON.stringify(next);parseSnapshot(encoded);storage.setItem(snapshot.key,encoded);
}
let loadedKey='',entries=[],show='recent',period='all',editing=null,snapshot=null,storageError='';
function load(p){
 const k=key(p);loadedKey=k;entries=[];snapshot=null;storageError='';
 try{const raw=localStorage.getItem(k);entries=parseSnapshot(raw);snapshot={key:k,raw};return true}
 catch(err){storageError='Journal illisible ou ambigu : aucune modification autorisée. Les données originales sont conservées.';return false}
}
function save(next,expected=snapshot){
 try{if(!expected)throw Error('Journal illisible.');commitSnapshot(localStorage,expected,next,key(profile()));return true}
 catch(err){alert('Enregistrement impossible : '+err.message);return false}
}
function date(){const d=new Date();return[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
function cutoff(days){const d=new Date();d.setDate(d.getDate()-days+1);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
function resetForm(){const form=$('binch-level-log-form');editing=null;form.reset();form.elements.namedItem('when').value=date();form.elements.namedItem('level').value=profile().level;$('binch-level-log-submit').textContent='Enregistrer ma session';$('binch-level-log-cancel').hidden=true}
function fingerprint(x){return JSON.stringify(x)}
function init(){
 const hub=$('page-hub');if(!hub||$('binch-leveling-journal'))return;
 const box=document.createElement('section');box.id='binch-leveling-journal';box.className='panel section';
 box.innerHTML='<div class="eyebrow">LA BINCH / CHRONIQUES DU LEVELING</div><h2>Journal de progression</h2>'+
 '<p class="muted">Consigne tes sessions et tes niveaux atteints sans addon. Les durées sont celles que tu saisis toi-même ; aucune estimation d’XP ou synchronisation automatique.</p>'+
 '<form id="binch-level-log-form" class="binch-level-log-form">'+
 '<label>Date<input name="when" type="date" required></label>'+
 '<label>Niveau atteint<input name="level" type="number" min="1" max="60" required></label>'+
 '<label>Durée jouée (minutes)<input name="minutes" type="number" min="0" max="1440" value="60" required></label>'+
 '<label>Zone / activité<input name="zone" maxlength="100" placeholder="Ex. : Mulgore"></label>'+
 '<label class="binch-level-log-note">Bilan de session<textarea name="note" maxlength="240" rows="2" placeholder="Quêtes, métiers, découvertes…"></textarea></label>'+
 '<button type="submit" id="binch-level-log-submit">Enregistrer ma session</button><button type="button" id="binch-level-log-cancel" hidden>Annuler la modification</button></form>'+
 '<div class="binch-level-log-actions" aria-label="Période du bilan"><button type="button" data-level-log-period="7">7 jours</button><button type="button" data-level-log-period="30">30 jours</button><button type="button" data-level-log-period="all">Historique complet</button><button type="button" id="binch-level-log-copy">Copier le bilan</button></div><textarea id="binch-level-log-report" aria-label="Bilan à copier" rows="6" readonly hidden></textarea>'+
 '<div id="binch-level-log-summary" aria-live="polite" role="status"></div><div id="binch-level-log-insights" class="binch-level-log-insights"></div>'+
 '<div class="binch-level-log-actions"><button type="button" data-level-log-view="recent">Dernières sessions</button><button type="button" data-level-log-view="all">Toutes</button><button type="button" id="binch-level-log-export">Exporter JSON</button><label class="binch-level-log-import-label">Importer JSON<input id="binch-level-log-import" type="file" accept=".json,application/json" hidden></label></div>'+
 '<div id="binch-level-log-list"></div>';
 const plan=$('binch-session-planner');
 if(plan)plan.insertAdjacentElement('afterend',box);else hub.append(box);
 const form=$('binch-level-log-form');form.elements.namedItem('when').value=date();
 const p=profile();form.elements.namedItem('level').value=p.level;load(p);
 form.onsubmit=e=>{
  e.preventDefault();if(key(profile())!==loadedKey){alert("Le personnage a changé. Vérifie le journal avant de recommencer.");render();return;}if(!load(profile())){alert(storageError);return;}
  if(!editing&&entries.length>=240){alert('Limite de 240 sessions atteinte. Exporte le journal avant de faire de la place.');return;}
  const d=new FormData(form);
  const x={id:Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9),when:String(d.get('when')),level:Number(d.get('level')),minutes:Number(d.get('minutes')),zone:String(d.get('zone')||'').trim(),note:String(d.get('note')||'').trim()};
  if(!valid(x)){alert('Date, niveau ou durée invalide.');return;}
  if(editing){
   const index=entries.findIndex(item=>item.id===editing.id);
   if(editing.key!==loadedKey||index<0||fingerprint(entries[index])!==editing.original){alert('Cette session a changé depuis son ouverture. Tes modifications n’ont pas été enregistrées.');return;}
   const next=entries.slice();next[index]={...entries[index],...x,id:editing.id};if(!save(next))return;resetForm();
  }else{if(!save([...entries,x]))return;form.elements.namedItem('note').value='';}
  render()
 };
 $('binch-level-log-cancel').onclick=resetForm;
 $('binch-level-log-copy').onclick=async()=>{
  render();const area=$('binch-level-log-report');area.hidden=false;area.focus();area.select();
  try{await navigator.clipboard.writeText(area.value)}catch{/* texte sélectionnable si le navigateur refuse */}
 };
 box.addEventListener('click',e=>{
  const range=e.target.closest('[data-level-log-period]');if(range){period=range.dataset.levelLogPeriod;render();return;}
  const edit=e.target.closest('[data-level-log-edit]');if(edit){
   if(editing&&!confirm('Abandonner la modification en cours ?'))return;
   if(!load(profile())){alert(storageError);return;}const item=entries.find(x=>x.id===edit.dataset.levelLogEdit);if(!item)return;
   editing={key:loadedKey,id:item.id,original:fingerprint(item)};
   for(const name of ['when','level','minutes','zone','note'])form.elements.namedItem(name).value=item[name];
   $('binch-level-log-submit').textContent='Enregistrer la correction';$('binch-level-log-cancel').hidden=false;
   form.scrollIntoView({block:'nearest'});form.elements.namedItem('when').focus();return;
  }
  const view=e.target.closest('[data-level-log-view]');if(view){show=view.dataset.levelLogView;render();return;}
  const del=e.target.closest('[data-level-log-remove]');if(!del)return;
  if(!load(profile())){alert(storageError);return;}const item=entries.find(x=>x.id===del.dataset.levelLogRemove);if(!item)return;
  const expected=snapshot,next=entries.filter(x=>x!==item);
  if(confirm('Supprimer cette session du '+item.when+' ?')&&save(next,expected)){if(editing?.id===item.id)resetForm();render()}
 });
 $('binch-level-log-export').onclick=()=>{
  if(!load(profile())){alert(storageError);return;}const data={format:'binch-leveling-journal-v1',character:loadedKey.slice(PREFIX.length),entries:entries.map(({id,...rest})=>rest)};
  const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download='la-binch-journal-leveling.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);
 };
 $('binch-level-log-import').onchange=async e=>{
  const file=e.target.files?.[0];e.target.value='';if(!file)return;const target=key(profile());
  if(file.size>150000){alert('Journal trop volumineux.');return;}
  try{
   const data=JSON.parse(await file.text());
   if(data.format!=='binch-leveling-journal-v1'||!Array.isArray(data.entries)||data.entries.length>240)throw Error('Format non reconnu');
   const incoming=data.entries.map(x=>{if(!valid(x))throw Error('Session invalide');return {...x}});
   if(target!==key(profile()))throw Error('Personnage changé pendant la lecture.');
   if(!load(profile()))throw Error(storageError);
   const expected=snapshot,current=entries.slice();
   if(data.character!==loadedKey.slice(PREFIX.length)&&!confirm('Journal d’un autre personnage : l’importer dans le profil actuel ?'))return;
   const fingerprint=x=>JSON.stringify([x.when,x.level,x.minutes,x.zone,x.note]);
   const seen=new Set(current.map(fingerprint));
   const fresh=incoming.filter(x=>{const k=fingerprint(x);if(seen.has(k))return false;seen.add(k);return true});
   if(current.length+fresh.length>240)throw Error('Import dépasserait la limite de 240 sessions : aucune session ajoutée.');
   if(!fresh.length){alert('Aucune nouvelle session à importer.');return;}
   if(!confirm('Ajouter '+fresh.length+' sessions sans effacer le journal actuel ?'))return;
   if(save([...current,...fresh.map(x=>({...x,id:Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9)}))],expected))render();
  }catch(err){alert('Import impossible : '+err.message)}
 };
 document.addEventListener('grimoire:sync',render);
 window.addEventListener('storage',render);
 render();
}
function render(){
 if(!$('binch-level-log-list'))return;
 const p=profile(),previous=loadedKey;load(p);
 if(previous!==loadedKey)resetForm();
 for(const id of ['binch-level-log-submit','binch-level-log-export','binch-level-log-import','binch-level-log-copy'])$(id).disabled=!!storageError;
 if(storageError){$('binch-level-log-summary').textContent=storageError;$('binch-level-log-insights').textContent='';$('binch-level-log-list').textContent='';$('binch-level-log-report').hidden=true;return;}
 const selected=period==='all'?entries:entries.filter(x=>x.when>=cutoff(Number(period))&&x.when<=date());
 const list=selected.slice().sort((a,b)=>b.when.localeCompare(a.when)||b.id.localeCompare(a.id));
 const total=selected.reduce((sum,x)=>sum+x.minutes,0);
 const max=selected.length?Math.max(...selected.map(x=>x.level)):null;
 const days=new Set(selected.map(x=>x.when)).size;
 $('binch-level-log-summary').textContent=selected.length+' session(s) consignées · '+days+' jour(s) distinct(s) · '+(Math.round(total/60*10)/10).toLocaleString('fr-FR')+' h déclarées'+(max!==null?' · niveau max consigné : '+max:'')+'.';
 const zones=new Map();for(const x of selected){const label=x.zone.trim()||'Zone non indiquée';const value=zones.get(label)||{mins:0,count:0};value.mins+=x.minutes;value.count++;zones.set(label,value)}
 const popular=[...zones.entries()].sort((a,b)=>b[1].mins-a[1].mins).slice(0,4);
 const first=list.length?list[list.length-1].level:null,last=list.length?list[0].level:null;
 const trend=list.length>=2?'Niveaux déclarés : '+first+' → '+last:'Pas assez de sessions pour dégager une progression.';
 const activity=new Map();for(const x of selected)activity.set(x.when,(activity.get(x.when)||0)+x.minutes);
 const latestDays=[...activity.entries()].sort((a,b)=>b[0].localeCompare(a[0])).slice(0,7);
 const area=$('binch-level-log-report');area.value=[p.name+' · '+(period==='all'?'Historique complet':period+' derniers jours'),$('binch-level-log-summary').textContent,trend,...popular.map(([name,stat])=>name+' : '+stat.mins+' min'),...latestDays.map(([day,minutes])=>day+' : '+minutes+' min')].join('\n');
 const recent=latestDays.length?'<div class="binch-level-insight-head"><strong>Derniers jours joués dans cette période</strong></div><div class="binch-level-days">'+latestDays.map(([day,minutes])=>'<div><small>'+esc(day)+'</small><strong>'+minutes+' min</strong></div>').join('')+'</div>':'';

 $('binch-level-log-insights').innerHTML=popular.length?
 '<div class="binch-level-insight-head"><strong>Répartition du temps déclaré par zone</strong><small>'+esc(trend)+'</small></div>'+
 popular.map(([name,stat])=>'<div class="binch-level-insight"><span>'+esc(name)+'</span><div class="binch-level-insight-track"><i style="width:'+(total>0?(100*stat.mins/total).toFixed(1):'0')+'%"></i></div><small>'+(Math.round(stat.mins/60*10)/10).toLocaleString('fr-FR')+' h · '+stat.count+' session(s)</small></div>').join(''):
 '<p class="muted">Aucune statistique sur cette période.</p>';
 $('binch-level-log-insights').insertAdjacentHTML('beforeend',recent);
 boxButtons();
 const shown=show==='recent'?list.slice(0,7):list;
 $('binch-level-log-list').innerHTML=shown.length?shown.map(x=>'<article class="binch-level-log-entry"><div><small>'+esc(x.when)+' · '+x.minutes+' min'+(x.zone?' · '+esc(x.zone):'')+'</small><strong>Niveau '+x.level+'</strong>'+(x.note?'<p>'+esc(x.note)+'</p>':'')+'</div><div class="binch-level-entry-actions"><button type="button" data-level-log-edit="'+esc(x.id)+'">Modifier</button><button type="button" data-level-log-remove="'+esc(x.id)+'" aria-label="Supprimer cette session">×</button></div></article>').join(''):'<p class="muted">Aucune session sur cette période.</p>';
}
function boxButtons(){document.querySelectorAll('[data-level-log-period]').forEach(b=>{const active=b.dataset.levelLogPeriod===period;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active))});document.querySelectorAll('[data-level-log-view]').forEach(b=>b.classList.toggle('active',b.dataset.levelLogView===show))}
if(typeof module==='object'&&module.exports){module.exports={parseSnapshot,commitSnapshot};return;}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();