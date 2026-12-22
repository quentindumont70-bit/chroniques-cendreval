/* La Binch · journal de progression. Comparaisons issues uniquement des imports locaux. */
(()=>{'use strict';
const $=id=>document.getElementById(id),KEY='binch.command.progress.v1';
const load=(k,f)=>{try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}};
function character(){const state=load('grimoire.hub.v3',{}),last=load('grimoire.bridge.last',{}),name=String(state.data?.pseudo||'').toLowerCase();if(!last.name||String(last.name).toLowerCase()!==name||!last.updated)return null;
 const ids=Array.isArray(last.inventory)?last.inventory:[],copper=ids.filter(i=>i&&Number(i.id)===2770).reduce((n,i)=>{const qty=Number(i.count??1);return Number.isSafeInteger(qty)&&qty>=0?n+qty:n},0);
 return {id:name+'-'+String(last.realm||'').toLowerCase(),name:last.name,level:Number(last.level)||1,xp:Number(last.xp),xpMax:Number(last.xpMax),copper,updated:last.updated,zone:last.zone||'',ts:Date.parse(last.updated)};}
function readHistory(){
 try{const raw=localStorage.getItem(KEY);if(raw===null)return {};const value=JSON.parse(raw);
  return value&&typeof value==='object'&&!Array.isArray(value)?value:null}catch{return null}
}
function recordsFor(db,id){
 const value=db[id];
 if(value===undefined)return [];
 if(!Array.isArray(value)||value.some(s=>!s||typeof s!=='object'||Array.isArray(s)||!Number.isFinite(s.ts)||!Number.isFinite(s.level)||typeof s.updated!=='string'||Date.parse(s.updated)!==s.ts||!Number.isFinite(s.copper)))return null;
 return [...value].sort((a,b)=>a.ts-b.ts);
}
function observe(){
 const current=character();if(!current||!Number.isFinite(current.ts))return;
 const db=readHistory(),history=db&&recordsFor(db,current.id);
 if(!history||history.some(s=>s.ts===current.ts)||history.length>=60&&current.ts<history[history.length-60].ts)return;
 history.push(current);history.sort((a,b)=>a.ts-b.ts);db[current.id]=history.slice(-60);
 try{localStorage.setItem(KEY,JSON.stringify(db))}catch{}
}
function render(){
 const box=$('binch-command-progress');if(!box)return;
 const count=$('binch-command-progress-count');
 if(count)count.textContent='Suivi des imports';
 const current=character();if(!current||!Number.isFinite(current.ts)){$('binch-command-progress-summary').textContent='Aucune sauvegarde GrimoireSync datée importée pour ce personnage.';return}
 const db=readHistory(),records=db&&recordsFor(db,current.id);
 if(!records){$('binch-command-progress-summary').textContent='Historique local illisible : conservé sans modification.';return}
 const prior=records.filter(s=>s.ts<current.ts).at(-1),archived=records.some(s=>s.ts>current.ts);
 if(count)count.textContent=records.length+' sauvegarde(s) suivie(s)';
 if(!prior){$('binch-command-progress-summary').textContent=archived?'Import ancien : aucune sauvegarde antérieure à comparer.':'Aucune sauvegarde antérieure pour le moment. Les écarts apparaîtront au prochain import daté.';return}
 const levelDiff=current.level-prior.level;
 const xpDiff=levelDiff===0&&Number.isFinite(current.xp)&&Number.isFinite(prior.xp)?current.xp-prior.xp:null;
 const copperDiff=current.copper-prior.copper;
 const summaries=[];
 if(levelDiff>0)summaries.push('+'+levelDiff+' niveau'+(levelDiff>1?'x':''));
 else if(levelDiff<0)summaries.push('Niveau différent : vérifier le personnage');
 else if(xpDiff!==null)summaries.push((xpDiff>=0?'+':'')+xpDiff.toLocaleString('fr-FR')+' XP depuis le précédent import');
 if(Number.isFinite(copperDiff))summaries.push((copperDiff>0?'+':'')+copperDiff+' minerai(s) de cuivre (net)');
 const stamp=new Date(prior.ts).toLocaleString('fr-FR');
 $('binch-command-progress-summary').textContent=(archived?'Import ancien · ':'')+summaries.join(' · ')+' · comparaison avec '+stamp;
}
function mount(){
 const host=$('page-command')?.querySelector('.binch-command-hero');if(!host||$('binch-command-progress'))return;
 const el=document.createElement('aside');el.id='binch-command-progress';el.className='binch-command-progress';
 el.innerHTML='<div class="binch-command-label">CHRONIQUE DE SESSION <span id="binch-command-progress-count">Suivi des imports</span></div><p id="binch-command-progress-summary" role="status">En attente du premier import.</p>';
 host.after(el);
 observe();render();
 document.addEventListener('grimoire:sync',()=>{observe();render()});
 window.addEventListener('storage',e=>{if(e.key===KEY||e.key==='grimoire.bridge.last'){observe();render()}});
 document.getElementById('binch-command-refresh')?.addEventListener('click',()=>{observe();render()});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})();