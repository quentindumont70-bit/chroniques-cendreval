/* La Binch / Journal de quêtes issu des SavedVariables (aucune quête inventée). */
(()=>{'use strict';
const $=id=>document.getElementById(id);
let filter='all',search='';let visible=[],exportVersion=0,pinInFlight=false;
const questPinId=q=>'quest:'+Number(q.id);
const isPinned=q=>window.BinchPinned?.has?.(questPinId(q))===true;
const fold=v=>String(v??'').toLocaleLowerCase('fr').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/œ/g,'oe').trim();
function read(key){try{return JSON.parse(localStorage.getItem(key))||{}}catch{return {}}}
function render(){
 const list=$('binch-command-quest-list'),state=$('binch-command-quest-status');if(!list||!state)return;
 const p=read('grimoire.hub.v3'),name=String(p.data?.pseudo||'').trim().toLowerCase(),last=read('grimoire.bridge.last'),same=!!name&&String(last.name||'').toLowerCase()===name;
 list.textContent='';visible=[];exportVersion++;const copy=$('binch-command-quest-copy'),fallback=$('binch-command-quest-export'),copyStatus=$('binch-command-quest-copy-status');if(copy)copy.disabled=true;if(fallback){fallback.hidden=true;fallback.value=''}if(copyStatus)copyStatus.textContent='';const pinStatus=$('binch-command-quest-pin-status');if(pinStatus)pinStatus.textContent='';
 if(!same){state.textContent='Aucune sauvegarde confirmée pour ce personnage. Importe GrimoireSync.lua pour récupérer les quêtes.';return}
 const api=last.questLogAPI||'unavailable',quests=Array.isArray(last.questLog)?last.questLog.filter(q=>q&&Number.isSafeInteger(Number(q.id))&&Number(q.id)>0&&typeof q.title==='string'&&q.title.trim()).slice(0,100):[];
 if(api==='unavailable'){state.textContent='Le client ne transmet pas encore les quêtes via une API reconnue. Le suivi manuel reste disponible.';return}
 const ready=quests.filter(q=>q.complete===true).length;
 state.textContent=quests.length+' quêtes identifiées · '+ready+' prêtes à rendre selon la sauvegarde · API '+api+' · pas de suivi en direct.';
 if(!quests.length){const m=document.createElement('p');m.className='binch-command-quest-empty';m.textContent='Aucune quête identifiable dans le dernier export. Ce résultat ne prouve pas que ton journal est vide.';list.append(m);return}
 const shown=quests.filter(q=>(filter==='all'||(filter==='pinned'?isPinned(q):filter==='ready'?q.complete===true:q.complete!==true))&&(!search||search.split(/\s+/).every(word=>fold(q.title).includes(word)||String(q.id).includes(word)))).sort((a,b)=>Number(b.complete===true)-Number(a.complete===true));
 if(!shown.length){const empty=document.createElement('p');empty.className='binch-command-quest-empty';empty.textContent='Aucune quête correspondant au filtre actuel.';list.append(empty);return}
 visible=shown;if(copy)copy.disabled=false;
 for(const quest of shown){
  const row=document.createElement('div');row.className='binch-command-quest-entry';
  const mark=document.createElement('span');mark.className='binch-command-quest-mark';mark.textContent=quest.complete===true?'✓':'◇';
  const content=document.createElement('div');const title=document.createElement('strong');title.textContent=quest.title;const meta=document.createElement('small');meta.textContent='#'+quest.id+(quest.complete===true?' · Prête à rendre (selon l’export)':quest.complete===false?' · À poursuivre':' · Statut non confirmé');
  content.append(title,meta);
  const btn=document.createElement('button'),pinned=isPinned(quest);
  btn.id='binch-quest-pin-'+Number(quest.id);btn.type='button';btn.textContent=pinned?'★':'☆';btn.title=(pinned?'Désépingler ':'Épingler ')+quest.title;btn.setAttribute('aria-label',btn.title);btn.setAttribute('aria-pressed',String(pinned));
  btn.addEventListener('click',()=>{
   const target=$('binch-command-quest-pin-status'),api=window.BinchPinned;
   if(!api?.set||!api?.has){if(target)target.textContent='Carnet indisponible. Aucun changement confirmé.';return}
   const previous=isPinned(quest);
   pinInFlight=true;
   try{api.set({id:questPinId(quest),n:Number(last.level)||1,c:'Quête importée',t:quest.title,d:'Quête présente dans la sauvegarde WoW, identifiant '+quest.id+'.',s:'next',source:'GrimoireSync'})}catch{}finally{pinInFlight=false}
   if(isPinned(quest)===previous){if(target)target.textContent='Aucun changement confirmé. Vérifie le stockage local.';return}
   render();
   if(target)target.textContent=previous?'Quête retirée des épingles.':'Quête épinglée au parcours.';
   ($(btn.id)||$('binch-command-quest-filter'))?.focus?.();
  });
  row.append(mark,content,btn);list.append(row);
 }
}
function mount(){
 const host=$('page-command')?.querySelector('.binch-command'),discovery=$('binch-command-discoveries'),stats=host?.querySelector('.binch-command-stats');
 if(!host||$('binch-command-questlog'))return;
 const section=document.createElement('section');section.id='binch-command-questlog';section.className='binch-command-questlog';
 section.innerHTML='<div class="binch-command-label"><span>JOURNAL DE QUÊTES</span><span>GRIMOIRESYNC · SAUVEGARDE LOCALE</span></div><div class="binch-command-quest-heading"><h3>Mes quêtes <em>en cours</em></h3><button type="button" id="binch-command-quest-import">↻ Actualiser via GrimoireSync</button></div><div class="binch-command-quest-controls"><input type="search" id="binch-command-quest-search" placeholder="Rechercher une quête ou son ID" aria-label="Rechercher dans mes quêtes"><select id="binch-command-quest-filter" aria-label="Filtrer les quêtes"><option value="all">Toutes</option><option value="ready">Prêtes à rendre</option><option value="pinned">Épinglées</option><option value="pending">Non prêtes / statut inconnu</option></select></div><p id="binch-command-quest-status"></p><p id="binch-command-quest-pin-status" role="status"></p><button type="button" id="binch-command-quest-copy" disabled>Copier les quêtes de cette vue</button><p id="binch-command-quest-copy-status" role="status"></p><textarea id="binch-command-quest-export" aria-label="Liste des quêtes à copier manuellement" readonly hidden rows="5"></textarea><div id="binch-command-quest-list"></div>';
 (discovery||stats)?.after(section);
 $('binch-command-quest-search').addEventListener('input',e=>{search=fold(e.target.value);render()});
 $('binch-command-quest-filter').addEventListener('change',e=>{filter=e.target.value;render()});
 $('binch-command-quest-copy').addEventListener('click',async()=>{
 if(!visible.length)return;
 const version=++exportVersion,status=$('binch-command-quest-copy-status'),fallback=$('binch-command-quest-export');
 fallback.hidden=true;fallback.value='';
 const body=['Quêtes La Binch · dernier import GrimoireSync',...visible.map(q=>(q.complete===true?'[À rendre] ':q.complete===false?'[À poursuivre] ':'[Statut non confirmé] ')+'#'+q.id+' '+String(q.title).replace(/\s+/g,' ').trim())].join('\n');
 try{await navigator.clipboard.writeText(body);if(version===exportVersion)status.textContent='Liste copiée.'}
 catch{if(version!==exportVersion)return;fallback.hidden=false;fallback.value=body;fallback.focus();fallback.select();status.textContent='Copie automatique indisponible : le texte est prêt à sélectionner.'}
});
 $('binch-command-quest-import').addEventListener('click',()=>{document.body.classList.remove('binch-command-focus');document.querySelector('#app nav.nav [data-page="sync"]')?.click()});
 document.addEventListener('binch:pins-changed',()=>{if(!pinInFlight)render()});
 document.addEventListener('grimoire:sync',render);$('binch-command-refresh')?.addEventListener('click',render);
 window.addEventListener('storage',e=>{if(e.key==='grimoire.bridge.last'||e.key==='grimoire.hub.v3')render()});
 render();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})();