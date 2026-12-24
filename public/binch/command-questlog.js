/* La Binch / Journal de quêtes issu des SavedVariables (aucune quête inventée). */
(()=>{'use strict';
const $=id=>document.getElementById(id);
let filter='all',search='',back=null;let visible=[],exportVersion=0,pinInFlight=false,displayStamp='',displayReport=null;
const clean=v=>typeof v==='string'?v.trim():'';
const identityValue=v=>clean(v).normalize('NFC').toLowerCase();
const questPinId=(q,identity)=>'quest:'+q.id+':'+encodeURIComponent(JSON.stringify(identity));
const isPinned=(q,identity)=>window.BinchPinned?.has?.(questPinId(q,identity))===true;
function inspect(profile,last,rawQueue,now=Date.now()){
 const identity=[identityValue(profile.data?.pseudo),identityValue(profile.data?.realm),clean(profile.race),clean(profile.classe)];
 const [name,realm,race,cls]=identity;
 const blocked=reason=>({known:false,identity,reason});
 if(!identity.every(Boolean)||identityValue(last.name)!==name||identityValue(last.realm)!==realm||
    JSON.stringify(last.queueProfile)!==JSON.stringify([race,cls]))return blocked('Identité complète non confirmée (nom, royaume, race et classe).');
 const date=Date.parse(last.capturedAt);
 if(!Number.isSafeInteger(date)||date<Date.UTC(2004,0,1)||date>now+5*60000)return blocked('Date du relevé de jeu non fiable.');
 const log=last.questLog;
 if(!['GetQuestLogTitle','C_QuestLog.GetInfo'].includes(last.questLogAPI)||!Array.isArray(log)||log.length>100||
    new Set(log.map(q=>q?.id)).size!==log.length||!log.every(q=>Number.isSafeInteger(q?.id)&&q.id>0&&typeof q.complete==='boolean'&&clean(q.title)))
   return blocked('Journal non exploitable. Aucune quête ni remise déduite.');
 const flagsKnown=Array.isArray(last.questIdList)&&last.questIdList.every(id=>typeof id==='string'&&/^[1-9]\d{0,7}$/.test(id));
 const flags=new Set(flagsKnown?last.questIdList:[]);
 let rows=new Map(),route=new Map(),localKnown=true;
 try{
  const data=rawQueue==null?{version:1,rows:[]}:JSON.parse(rawQueue);
  const validId=id=>typeof id==='string'&&/^(q:[1-9]\d{0,15}|p:[\w-]{1,100})$/.test(id);
  if(data?.version!==1||!Array.isArray(data.rows)||data.rows.length>220||!data.rows.every(r=>validId(r?.id)&&[0,1,2].includes(r.state))||new Set(data.rows.map(r=>r.id)).size!==data.rows.length)throw Error();
  rows=new Map(data.rows.map(r=>[r.id,r.state]));
  if(Object.hasOwn(data,'route')){
   const p=data.route;
   if(!p||![15,30,60].includes(p.budget)||!Array.isArray(p.steps)||p.steps.length>24||new Set(p.steps.map(t=>t?.id)).size!==p.steps.length||!p.steps.every(t=>validId(t?.id)&&[5,10,15,20,25,30,45,60].includes(t.minutes)&&typeof t.zone==='string'&&t.zone.length<=80))throw Error();
   route=new Map(p.steps.map((t,i)=>[t.id,i+1]));
  }
 }catch{localKnown=false;}
 const quests=log.map((q,index)=>{const id='q:'+q.id,conflict=flags.has(String(q.id)),state=localKnown?rows.get(id):undefined,rank=localKnown?route.get(id):undefined;
  return {id:q.id,title:clean(q.title).slice(0,160),complete:q.complete,conflict,state,rank,index};
 });
 return {known:true,identity,capturedAt:last.capturedAt,old:now-date>=86400000,flagsKnown,localKnown,quests};
}
function journalRouteAction(quest,report){
 if(!report?.known||!report.localKnown||!quest)return null;
 if(Number.isInteger(quest.rank)&&quest.rank>0)return 'existing';
 return quest.complete===false&&!quest.conflict&&quest.state!==2?'prepare':null;
}
if(typeof document==='undefined'){module.exports={inspect,questPinId,journalRouteAction};return;}
const fold=v=>String(v??'').toLocaleLowerCase('fr').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/œ/g,'oe').trim();
function read(key){try{return JSON.parse(localStorage.getItem(key))||{}}catch{return {}}}
function snapshot(){
 const p=read('grimoire.hub.v3'),last=read('grimoire.bridge.last');
 const identity=[identityValue(p.data?.pseudo),identityValue(p.data?.realm),clean(p.race),clean(p.classe)];
 let queue=null;
 try{queue=localStorage.getItem('binch.queue.v1.'+JSON.stringify(identity))}catch{queue='invalid'}
 return {last,report:inspect(p,last,queue),stamp:JSON.stringify([p.data?.pseudo,p.data?.realm,p.race,p.classe,last,queue])};
}
function localLabel(q,report){
 if(!report.localKnown)return 'File / route non lisible';
 return (q.rank?'Route · étape '+q.rank:'Hors route')+' · '+(q.state===undefined?'Hors file':'File : '+['À faire','En cours','Fait'][q.state]);
}
const questStatus=q=>q.conflict?'Indicateurs contradictoires':q.complete?'Prête à rendre au relevé':'À poursuivre au relevé';
function requestJournalRoute(quest,report,stamp,kind){
 const check=snapshot();if(check.stamp!==stamp||journalRouteAction(quest,check.report)!==kind){render();$('binch-command-quest-status').textContent='Profil, relevé ou route modifiés. Vérifie la quête avant de préparer la route.';return}
 const hub=document.querySelector('#app nav.nav [data-page="hub"]');if(!hub)return;
 document.body.classList.remove('binch-command-focus');hub.click();
 requestAnimationFrame(()=>document.dispatchEvent(new CustomEvent('binch:journal-plan-quest',{detail:{id:'q:'+quest.id,identity:report.identity,kind,stamp}})));
}
function render(){
 const list=$('binch-command-quest-list'),state=$('binch-command-quest-status');if(!list||!state)return;
 const {last,report,stamp}=snapshot();displayStamp=stamp;displayReport=report;
 const returnControl=$('binch-command-quest-back');if(returnControl)document.querySelector?.('.binch-command-quest-actions')?.prepend(returnControl);list.textContent='';visible=[];exportVersion++;const copy=$('binch-command-quest-copy'),fallback=$('binch-command-quest-export'),copyStatus=$('binch-command-quest-copy-status');if(copy)copy.disabled=true;if(fallback){fallback.hidden=true;fallback.value=''}if(copyStatus)copyStatus.textContent='';const pinStatus=$('binch-command-quest-pin-status');if(pinStatus)pinStatus.textContent='';
 const backButton=$('binch-command-quest-back');if(backButton){if(back&&(!report.known||JSON.stringify(back.identity)!==JSON.stringify(report.identity)))back=null;backButton.hidden=!back;if(back)backButton.textContent=back.source==='remises'?'Retour à cette remise':back.source==='planning'?'Retour à cette préparation':'Retour à cette étape';}
 const card=document.querySelector?.('.binch-command-quests');if(card){card.querySelector('p').textContent=report.known?'Journal importé : quêtes et remises au dernier relevé, pas en direct.':'Journal non confirmé pour cette identité.';card.querySelector('.binch-command-warning').textContent=report.known?report.quests.length+' quête(s) · '+(report.old?'capture ancienne':'relevé daté'):'◈ Données non vérifiées';}
 if(!report.known){state.textContent=report.reason+' Importe GrimoireSync.lua pour récupérer les quêtes.';return}
 const {quests,identity}=report;
 const ready=quests.filter(q=>q.complete&&!q.conflict).length,conflicts=quests.filter(q=>q.conflict).length,unplanned=quests.filter(q=>!q.complete&&!q.conflict&&q.rank===undefined&&q.state===undefined).length;
 state.textContent=identity.join(' · ')+' · Relevé du '+new Date(report.capturedAt).toLocaleString('fr-FR')+(report.old?' · Capture ancienne (24 h ou plus)':'')+' · '+quests.length+' quêtes · '+ready+' prête(s) · '+conflicts+' contradiction(s)'+(report.localKnown?' · '+unplanned+' à poursuivre hors file et route':' · File ou route illisible')+(!report.flagsKnown?' · Validations non vérifiables':'')+' · pas de suivi en direct.';
 if(!quests.length){const m=document.createElement('p');m.className='binch-command-quest-empty';m.textContent='Journal lisible et vide au relevé. Vérifie en jeu pour connaître l’état actuel.';list.append(m);return}
 const shown=quests.filter(q=>(filter==='all'||(filter==='pinned'?isPinned(q,identity):filter==='ready'?q.complete&&!q.conflict:filter==='conflicts'?q.conflict:filter==='unplanned'?report.localKnown&&!q.complete&&!q.conflict&&q.rank===undefined&&q.state===undefined:!q.complete&&!q.conflict))&&(!search||search.split(/\s+/).every(word=>fold(q.title).includes(word)||String(q.id).includes(word)))).sort((a,b)=>Number(b.conflict)-Number(a.conflict)||Number(b.complete)-Number(a.complete)||(a.rank??Infinity)-(b.rank??Infinity)||a.index-b.index);
 if(!shown.length){const empty=document.createElement('p');empty.className='binch-command-quest-empty';empty.textContent='Aucune quête correspondant au filtre actuel.';list.append(empty);return}
 visible=shown;if(copy)copy.disabled=false;
 for(const quest of shown){
  const row=document.createElement('div');row.className='binch-command-quest-entry';row.id='binch-journal-entry-'+quest.id;row.tabIndex=-1;
  const mark=document.createElement('span');mark.className='binch-command-quest-mark';mark.textContent=quest.conflict?'!':quest.complete?'✓':'◇';if(quest.conflict)row.className+=' is-conflict';
  const content=document.createElement('div');const title=document.createElement('strong');title.textContent=quest.title;const meta=document.createElement('small');meta.textContent='#'+quest.id+' · '+questStatus(quest)+' · '+localLabel(quest,report);
  content.append(title,meta);
  const btn=document.createElement('button'),pinned=isPinned(quest,identity);
  btn.id='binch-quest-pin-'+Number(quest.id);btn.type='button';btn.textContent=pinned?'★':'☆';btn.title=(pinned?'Désépingler ':'Épingler ')+quest.title;btn.setAttribute('aria-label',btn.title);btn.setAttribute('aria-pressed',String(pinned));
  btn.addEventListener('click',()=>{
   const target=$('binch-command-quest-pin-status'),api=window.BinchPinned;
   if(snapshot().stamp!==stamp){render();if(target)target.textContent='Profil ou relevé modifié. Vérifie avant d’épingler.';return}
   if(!api?.set||!api?.has){if(target)target.textContent='Carnet indisponible. Aucun changement confirmé.';return}
   const previous=isPinned(quest,identity);
   pinInFlight=true;
   try{api.set({id:questPinId(quest,identity),n:Number(last.level)||1,c:'Quête importée',t:quest.title,d:'Quête présente dans la sauvegarde WoW, identifiant '+quest.id+'.',s:'next',source:'GrimoireSync'})}catch{}finally{pinInFlight=false}
   if(isPinned(quest,identity)===previous){if(target)target.textContent='Aucun changement confirmé. Vérifie le stockage local.';return}
   render();
   if(target)target.textContent=previous?'Quête retirée des épingles.':'Quête épinglée au parcours.';
   ($(btn.id)||$('binch-command-quest-filter'))?.focus?.();
  });
  row.append(mark,content,btn);
  const routeAction=journalRouteAction(quest,report);
  if(routeAction){const routeButton=document.createElement('button');routeButton.type='button';routeButton.className='binch-journal-route-action';routeButton.textContent=routeAction==='existing'?'Voir dans ma route':'Préparer cette quête';routeButton.setAttribute('aria-label',routeButton.textContent+' : '+quest.title);routeButton.addEventListener('click',()=>requestJournalRoute(quest,report,stamp,routeAction));row.className+=' has-route-action';row.append(routeButton)}
  list.append(row);if(back?.id==='q:'+quest.id){row.classList.add('is-linked');row.append($('binch-command-quest-back'));}
 }
}
function mount(){
 const host=$('page-command')?.querySelector('.binch-command'),discovery=$('binch-command-discoveries'),stats=host?.querySelector('.binch-command-stats');
 if(!host||$('binch-command-questlog'))return;
 const section=document.createElement('section');section.id='binch-command-questlog';section.className='binch-command-questlog';
 section.innerHTML='<div class="binch-command-label"><span>JOURNAL DE QUÊTES</span><span>GRIMOIRESYNC · SAUVEGARDE LOCALE</span></div><div class="binch-command-quest-heading"><h3>Mes quêtes <em>en cours</em></h3><button type="button" id="binch-command-quest-import">↻ Actualiser via GrimoireSync</button></div><div class="binch-command-quest-controls"><input type="search" id="binch-command-quest-search" placeholder="Rechercher une quête ou son ID" aria-label="Rechercher dans mes quêtes"><select id="binch-command-quest-filter" aria-label="Filtrer les quêtes"><option value="all">Toutes</option><option value="ready">Prêtes à rendre</option><option value="pinned">Épinglées</option><option value="pending">À poursuivre</option><option value="unplanned">À poursuivre · hors route et file</option><option value="conflicts">Contradictions</option></select></div><p id="binch-command-quest-status"></p><div class="binch-command-quest-actions"><button type="button" hidden id="binch-command-quest-back">Retour à mon étape</button><button type="button" id="binch-command-quest-route">Préparer ma route</button><button type="button" id="binch-command-quest-turnins">Remises à vérifier</button></div><small>Les épingles de quête sont désormais séparées par identité complète. Les anciennes épingles non attribuées restent stockées, mais ne sont pas reprises automatiquement.</small><p id="binch-command-quest-pin-status" role="status"></p><button type="button" id="binch-command-quest-copy" disabled>Copier les quêtes de cette vue</button><p id="binch-command-quest-copy-status" role="status"></p><textarea id="binch-command-quest-export" aria-label="Liste des quêtes à copier manuellement" readonly hidden rows="5"></textarea><div id="binch-command-quest-list"></div>';
 (discovery||stats)?.after(section);
 $('binch-command-quest-search').addEventListener('input',e=>{search=fold(e.target.value);render()});
 $('binch-command-quest-filter').addEventListener('change',e=>{filter=e.target.value;render()});
 $('binch-command-quest-copy').addEventListener('click',async()=>{
 if(!visible.length)return;
 if(snapshot().stamp!==displayStamp){render();return;}
 const version=++exportVersion,status=$('binch-command-quest-copy-status'),fallback=$('binch-command-quest-export');
 fallback.hidden=true;fallback.value='';
 const report=displayReport;
 const body=['Quêtes La Binch · '+report.identity.join(' · '),'Relevé de jeu : '+report.capturedAt+(report.old?' (ancien)':''),'Aucune validation en jeu certifiée.',...(!report.flagsKnown?['Validations non vérifiables.']:[]),...visible.map(q=>(q.conflict?'[À vérifier] ':q.complete?'[À rendre] ':'[À poursuivre] ')+'#'+q.id+' '+q.title.replace(/\s+/g,' ').trim()+' · '+localLabel(q,report))].join('\n');
 try{await navigator.clipboard.writeText(body);if(version===exportVersion)status.textContent='Liste copiée.'}
 catch{if(version!==exportVersion)return;fallback.hidden=false;fallback.value=body;fallback.focus();fallback.select();status.textContent='Copie automatique indisponible : le texte est prêt à sélectionner.'}
});
 $('binch-command-quest-import').addEventListener('click',()=>{document.body.classList.remove('binch-command-focus');document.querySelector('#app nav.nav [data-page="sync"]')?.click()});
 document.addEventListener('binch:pins-changed',()=>{if(!pinInFlight)render()});
 const open=(event,detail)=>{const hub=document.querySelector('#app nav.nav [data-page="hub"]');if(!hub)return;document.body.classList.remove('binch-command-focus');hub.click();requestAnimationFrame(()=>document.dispatchEvent(new CustomEvent(event,{detail})))};
 const reveal=target=>{if(!target)return;target.focus({preventScroll:true});requestAnimationFrame(()=>requestAnimationFrame(()=>target.scrollIntoView({block:'start',behavior:'instant'})));};
 const showJournal=()=>{section.tabIndex=-1;reveal(section);};
 const cardLink=document.querySelector?.('.binch-command-quests [data-command-link]');
 if(cardLink){cardLink.removeAttribute('data-command-link');cardLink.textContent='Voir mon journal';cardLink.addEventListener('click',e=>{e.preventDefault();e.stopImmediatePropagation();showJournal()},true);}
 document.addEventListener('binch:journal-quest',e=>{
   const d=e.detail,report=snapshot().report;
   if(!d||!['route','remises','planning'].includes(d.source)||!report.known||JSON.stringify(d.identity)!==JSON.stringify(report.identity)||!report.quests.some(q=>'q:'+q.id===d.id))return;
   const nav=document.querySelector('#app nav.nav [data-page="command"]');if(!nav)return;
   back={id:d.id,source:d.source,identity:report.identity};filter='all';search='';
   $('binch-command-quest-search').value='';$('binch-command-quest-filter').value='all';
   nav.click();render();const item=$('binch-journal-entry-'+d.id.slice(2));if(item)reveal(item);
 });
 $('binch-command-quest-back')?.addEventListener('click',()=>{
  if(!back)return;const d=back;back=null;
  if(d.source==='planning'){const {report,stamp}=snapshot();const quest=report.known&&JSON.stringify(d.identity)===JSON.stringify(report.identity)?report.quests.find(q=>'q:'+q.id===d.id):null;const action=journalRouteAction(quest,report);if(action){requestJournalRoute(quest,report,stamp,action);return}render();$('binch-command-quest-status').textContent='Cette préparation n’est plus disponible. Vérifie le relevé et la route.';return}
  open('binch:journal-return',d);
 });
 $('binch-command-quest-route')?.addEventListener('click',()=>open('binch:plan-route'));
 $('binch-command-quest-turnins')?.addEventListener('click',()=>open('binch:turn-ins'));
 document.addEventListener('binch:profile-updated',render);document.addEventListener('binch:route-changed',()=>{if(snapshot().stamp!==displayStamp)render()});
 document.addEventListener('grimoire:sync',render);$('binch-command-refresh')?.addEventListener('click',render);
 window.addEventListener('storage',e=>{if(!e.key||e.key==='grimoire.bridge.last'||e.key==='grimoire.hub.v3'||e.key.startsWith('binch.queue.v1.'))render()});
 render();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})();