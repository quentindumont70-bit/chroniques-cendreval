/* La Binch — carnet indépendant des sorties effectuées, sans mutation du calendrier. */
(()=>{
'use strict';
const KEY='binch.dungeon.journal.v1',MAX=150,OUTCOMES=['Terminé','Interrompu','Exploration'];
const validDate=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d+'T12:00:00Z'))&&new Date(d+'T12:00:00Z').toISOString().slice(0,10)===d;
function validEntry(x){return !!x&&typeof x.id==='string'&&/^[a-z0-9-]{1,60}$/.test(x.id)&&typeof x.dungeon==='string'&&x.dungeon.trim()&&x.dungeon.length<=120&&validDate(x.date)&&OUTCOMES.includes(x.outcome)&&(x.minutes===null||Number.isInteger(x.minutes)&&x.minutes>=1&&x.minutes<=600)&&['success','next'].every(k=>typeof x[k]==='string'&&x[k].length<=500)}
function parse(raw){
 if(raw===null)return {version:1,entries:[]};
 if(typeof raw!=='string'||raw.length>200000)throw Error('Carnet trop volumineux');
 const s=JSON.parse(raw);
 if(!s||s.version!==1||!Array.isArray(s.entries)||s.entries.length>MAX||!s.entries.every(validEntry)||new Set(s.entries.map(x=>x.id)).size!==s.entries.length)throw Error('Carnet illisible');
 return s;
}
function change(raw,action,entry){
 const s=parse(raw);let entries=s.entries;
 if(action==='add'){if(entries.length>=MAX||!validEntry(entry)||entries.some(e=>e.id===entry.id))throw Error('Ajout impossible');entries=[...entries,entry]}
 else if(action==='edit'){if(!validEntry(entry)||!entries.some(e=>e.id===entry.id))throw Error('Version absente');entries=entries.map(e=>e.id===entry.id?{...e,...entry}:e)}
 else if(action==='delete'){if(!entries.some(e=>e.id===entry))throw Error('Version absente');entries=entries.filter(e=>e.id!==entry)}
 else throw Error('Action inconnue');
 const next={...s,entries};parse(JSON.stringify(next));return next;
}
function write(storage,expected,action,entry){
 if(storage.getItem(KEY)!==expected)throw Error('Carnet modifié dans un autre onglet');
 const raw=JSON.stringify(change(expected,action,entry));storage.setItem(KEY,raw);
 if(storage.getItem(KEY)!==raw)throw Error('Écriture non confirmée');
 return raw;
}
function list(s,dungeon){return s.entries.filter(e=>!dungeon||e.dungeon===dungeon).slice().sort((a,b)=>b.date.localeCompare(a.date)||b.id.localeCompare(a.id))}
function report(s,dungeon){
 const rows=list(s,dungeon),next=rows.filter(e=>e.next.trim()).slice(0,3);
 return {total:rows.length,done:rows.filter(e=>e.outcome==='Terminé').length,next:next.map(e=>({date:e.date,dungeon:e.dungeon,text:e.next})),latest:rows[0]??null};
}
if(typeof module!=='undefined'&&module.exports){module.exports={KEY,parse,change,write,list,report,validEntry};return}
const $=id=>document.getElementById(id),today=()=>{const d=new Date();return[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
function init(){
 const host=$('binch-dungeon-prep');if(!host||$('binch-dungeon-journal'))return;
 const section=document.createElement('details');section.id='binch-dungeon-journal';section.className='panel section';
 section.innerHTML='<summary>📜 Carnet des donjons · préparer le prochain</summary><p class="muted">Note ce qui s’est réellement passé, puis retrouve tes leçons avant la prochaine sortie. Aucun calendrier, classement ou personnage n’est modifié.</p>'+
 '<div class="binch-dungeon-controls"><label>Donjon<select id="bdj-dungeon"><option value="">Choisir un donjon</option></select></label><label>Afficher l’historique<select id="bdj-filter"><option value="">Tous les donjons</option></select></label></div>'+
 '<div class="binch-dungeon-controls"><label>Date de la sortie<input id="bdj-date" type="date"></label><label>Résultat<select id="bdj-outcome"><option>Terminé</option><option>Interrompu</option><option>Exploration</option></select></label></div>'+
 '<label class="binch-dungeon-notes">Durée (minutes, facultatif)<input id="bdj-minutes" type="number" min="1" max="600" inputmode="numeric"></label>'+
 '<label class="binch-dungeon-notes">Ce qui a marché<textarea id="bdj-success" maxlength="500" rows="3" placeholder="Une mécanique comprise, un rôle bien joué…"></textarea></label>'+
 '<label class="binch-dungeon-notes">À retenir pour la prochaine sortie<textarea id="bdj-next" maxlength="500" rows="3" placeholder="Une difficulté, une quête oubliée, une idée…"></textarea></label>'+
 '<div class="binch-dungeon-actions"><button type="button" id="bdj-save">Enregistrer la sortie</button><button type="button" id="bdj-cancel">Annuler le brouillon</button></div><p id="bdj-status" role="status" aria-live="polite"></p>'+
 '<div id="bdj-recap"></div><div class="binch-dungeon-actions"><button type="button" id="bdj-copy">Copier les dernières leçons</button></div><label id="bdj-copybox" hidden>Résumé à copier<textarea id="bdj-copytext" readonly rows="6"></textarea></label><div id="bdj-list"></div>';
 host.after(section);
 let state=parse(null),raw=null,bad=false,editing=null,dirty=false,changedElsewhere=false;
 const catalog=()=>Array.isArray(window.GRIMOIRE_DUNGEONS)?[...new Set(window.GRIMOIRE_DUNGEONS.map(d=>d?.name).filter(n=>typeof n==='string'&&n.trim()&&n.length<=120))]:[];
 const names=()=>[...new Set([...catalog(),...state.entries.map(e=>e.dungeon)])].sort((a,b)=>a.localeCompare(b,'fr'));
 const status=t=>{$('bdj-status').textContent=t};
 function load(){try{const next=localStorage.getItem(KEY);state=parse(next);raw=next;bad=false;return true}catch{bad=true;status('Carnet illisible : aucune écriture autorisée.');return false}}
 function node(tag,text){const el=document.createElement(tag);el.textContent=text;return el}
 function opts(id,empty){const el=$(id),old=el.value;el.replaceChildren();let o=node('option',empty);o.value='';el.append(o);for(const n of names()){o=node('option',n);o.value=n;el.append(o)}if([...el.options].some(o=>o.value===old))el.value=old}
 function reset(){editing=null;dirty=false;changedElsewhere=false;$('bdj-dungeon').value=$('binch-dungeon-select')?.value||'';$('bdj-date').value=today();$('bdj-outcome').value=OUTCOMES[0];for(const k of ['minutes','success','next'])$('bdj-'+k).value='';}
 function render(){
  opts('bdj-dungeon','Choisir un donjon');opts('bdj-filter','Tous les donjons');const filter=$('bdj-filter').value,r=report(state,filter);
  $('bdj-save').disabled=bad||changedElsewhere;$('bdj-save').textContent=editing?'Enregistrer les modifications':'Enregistrer la sortie';$('bdj-cancel').disabled=!dirty&&!editing&&!changedElsewhere;
  $('bdj-recap').replaceChildren(node('h3','Dernières leçons'+(filter?' · '+filter:'')),node('p',r.total+' sortie(s) notée(s), '+r.done+' terminée(s).'));
  for(const x of r.next){const p=node('p',x.date+' · '+x.dungeon+' : '+x.text);$('bdj-recap').append(p)}
  if(!r.next.length)$('bdj-recap').append(node('p','Aucune leçon consignée pour ce filtre.'));
  $('bdj-copy').disabled=!r.next.length||bad;$('bdj-copybox').hidden=true;$('bdj-copytext').value='';
  const listEl=$('bdj-list');listEl.replaceChildren();
  for(const e of list(state,filter).slice(0,30)){
   const card=node('article','');card.className='binch-journal-entry';card.append(node('h3',e.dungeon),node('p',e.date+' · '+e.outcome+(e.minutes===null?'':' · '+e.minutes+' min')));
   if(e.success)card.append(node('p','Réussi : '+e.success));if(e.next)card.append(node('p','À retenir : '+e.next));
   const row=node('div','');row.className='binch-dungeon-actions';
   const button=(label,fn)=>{const b=node('button',label);b.type='button';b.disabled=bad||dirty||changedElsewhere;b.onclick=fn;row.append(b)};
   button('Modifier',()=>{if(dirty||bad)return;if(localStorage.getItem(KEY)!==raw){load();render();status('Carnet actualisé, recommence.');return}editing=e.id;$('bdj-dungeon').value=e.dungeon;$('bdj-date').value=e.date;$('bdj-outcome').value=e.outcome;$('bdj-minutes').value=e.minutes??'';$('bdj-success').value=e.success;$('bdj-next').value=e.next;dirty=true;render();$('bdj-dungeon').focus()});
   button('Retirer',()=>{if(dirty||bad||!confirm('Retirer cette sortie du carnet uniquement ?'))return;try{raw=write(localStorage,raw,'delete',e.id);state=parse(raw);render();status('Sortie retirée.')}catch{load();render();status('Suppression non confirmée.')}});
   card.append(row);listEl.append(card)
  }
  if(r.total>30)listEl.append(node('p','30 dernières sorties affichées ; toutes les entrées restent dans la sauvegarde locale. Filtre par donjon pour affiner.'));
 }
 load();render();reset();render();
 for(const k of ['dungeon','date','outcome','minutes','success','next'])$('bdj-'+k).addEventListener('input',()=>{if(!dirty){dirty=true;render()}});
 $('bdj-filter').onchange=render;
 section.addEventListener('toggle',()=>{if(section.open&&!dirty&&!editing){const d=$('binch-dungeon-select')?.value;if(d&&catalog().includes(d)){$('bdj-dungeon').value=d;$('bdj-filter').value=d;render()}}});
 $('bdj-save').onclick=()=>{if(bad||changedElsewhere)return;try{
  const v=$('bdj-minutes').value,id=editing||Date.now().toString(36)+'-'+Array.from(crypto.getRandomValues(new Uint32Array(2)),n=>n.toString(36)).join('-');
  const e={id,dungeon:$('bdj-dungeon').value,date:$('bdj-date').value,outcome:$('bdj-outcome').value,minutes:v===''?null:Number(v),success:$('bdj-success').value.trim(),next:$('bdj-next').value.trim()};
  if(!names().includes(e.dungeon)||!validEntry(e)||e.date>today())throw Error('Vérifie le donjon, la date passée ou présente et la durée.');
  raw=write(localStorage,raw,editing?'edit':'add',e);state=parse(raw);reset();$('bdj-filter').value=e.dungeon;render();status('Sortie enregistrée. Calendrier inchangé.');
 }catch(e){status(e.message||'Sauvegarde non confirmée. Brouillon conservé.')}};
 $('bdj-cancel').onclick=()=>{load();reset();render();status(bad?'Carnet illisible, aucune écriture.':'Brouillon annulé.')};
 $('bdj-copy').onclick=async()=>{if(bad)return;try{if(localStorage.getItem(KEY)!==raw){if(!dirty){load();render()}status('Carnet modifié ailleurs, actualise avant de copier.');return}const r=report(state,$('bdj-filter').value),t=['LA BINCH — LEÇONS DE DONJONS',...r.next.map(e=>e.date+' · '+e.dungeon+' : '+e.text)].join('\n');$('bdj-copytext').value=t;$('bdj-copybox').hidden=false;$('bdj-copytext').focus();$('bdj-copytext').select();try{await navigator.clipboard.writeText(t);status('Résumé copié. Aucun envoi.')}catch{status('Résumé sélectionnable. Aucun envoi.')}}catch{status('Copie indisponible.')}};
 window.addEventListener('storage',e=>{if(e.key!==KEY&&e.key!==null)return;if(dirty){changedElsewhere=true;render();status('Carnet modifié ailleurs : brouillon conservé. Copie tes notes puis annule avant de recommencer.');return}load();render()});
 window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
