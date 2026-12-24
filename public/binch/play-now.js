/* La Binch — mode jeu : accès direct aux actions utiles, sans attendre l'IA. */
(()=>{'use strict';
const $=id=>document.getElementById(id),LEGACY='binch.play-session.v1',OLD='binch.play-session.v2:',PREFIX='binch.play-session.v3:';
function read(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}}
function profile(){const state=read('grimoire.hub.v3')||{},last=read('grimoire.bridge.last')||{},d=state.data||{},p=window.BinchPlayIdentity?.resolve(state,last)||{name:d.pseudo||'Aventurier',named:!!d.pseudo,realm:'',level:Math.max(1,Math.min(60,Number(d.level)||1)),zone:d.zone||'Zone inconnue',imported:null,key:null};return {...p,hasImport:!!p.imported,capture:p.imported?window.BinchCapture?.state(p.imported):null};}
function oldChecks(p){if(!p.named)return false;try{const name=p.name.trim().normalize('NFC').toLowerCase(),old=read(LEGACY);return localStorage.getItem(OLD+JSON.stringify([name,p.level]))!==null||(old&&String(old.character||'').trim().normalize('NFC').toLowerCase()===name&&old.level===p.level)}catch{return false}}
function html(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','"':'&quot;',"'":'&#39;'}[c]))}
function go(page){const button=document.querySelector('#app nav.nav [data-page="'+page+'"]');if(button){button.click();window.scrollTo({top:0,behavior:'auto'});return true}return false}
function save(p,observed,id,checked){const current=profile();if(current.key!==p.key){paint();return}const ok=window.BinchPlayIdentity?.setCheck(localStorage,p.key,observed,id,checked);paint();if(!ok)$('binch-play-check-status').textContent='Checklist modifiée ailleurs ou indisponible : aucune coche remplacée. Vérifie le nouvel affichage.';}
function paintRoute(){
 const card=$('binch-play-route-resume');
 if(!card)return;
 const brief=window.BinchRouteResume?.summary();
 const link=$('binch-play-return');
 link.textContent='Depuis ma dernière session'+(brief?.gaps?' · '+brief.gaps+' écart(s)':'')+(brief?.old?' · capture ancienne':'');
 const remises=$('binch-play-turnins');
 const report=brief?.remises;
 const first=$('binch-play-first');
 if(first){const p=profile(),hasRoute=!!brief?.total,n=brief?.next;const title=$('binch-play-first-title'),text=$('binch-play-first-text'),primary=$('binch-play-first-action'),route=$('binch-play-first-route');
  title.textContent=hasRoute?'Mon prochain geste de route':'Commencer ici';
  text.textContent=hasRoute?(n?(n.kind==='running'?'À reprendre : ':'À jouer : ')+n.title+' · '+n.minutes+' min prévues':'Route locale : '+brief.done+' / '+brief.total+' étapes cochées. Vérifie les réserves ou prépare la suite.'):(p.named?'Ajoute un objectif personnel lié à ton profil, puis inclus-le dans Ma route. Les quêtes WoW restent non confirmées sans relevé.':'Renseigne ton nom de personnage pour retrouver tes objectifs locaux. Tu peux aussi importer ton journal plus tard.');
  primary.textContent=p.named?'Ajouter ou retrouver un objectif local':'Renseigner mon personnage';
  primary.hidden=hasRoute;route.hidden=!hasRoute&&!p.named;route.textContent=hasRoute?(n?'Reprendre ma route':'Revoir ma route'):'Préparer ma route';
 }
 remises.textContent='Remises à vérifier'+(report?.known?' · '+report.ready+' prête(s)'+(report.conflicts?' · '+report.conflicts+' contradiction(s)':'')+(!report.flagsKnown?' · validations non vérifiables':''):' · relevé non confirmé')+(report?.old?' · capture ancienne':'');
 const label=$('binch-play-route-progress'),next=$('binch-play-route-next'),action=$('binch-play-route-open');
 if(!brief){
   label.textContent='Route non disponible';next.textContent='Vérifie la file locale dans ton carnet.';
   action.textContent='Ouvrir Ma route';return;
 }
 label.textContent=(brief.identity?brief.identity+' · ':'')+(brief.total?brief.done+' / '+brief.total+' étapes cochées · '+brief.budget+' min prévues':'Aucune route préparée');
 if(brief.next){
   const n=brief.next;
   next.textContent=(n.kind==='running'?'À reprendre : ':'À jouer : ')+n.title+' · '+n.minutes+' min prévues'+(n.zone?' · '+n.zone:'');
   action.textContent=n.kind==='running'?'Reprendre ma route':'Jouer ma route';
 }else{
   next.textContent=brief.total?(brief.reserve?brief.reserve+' étape(s) en réserve · à vérifier':'Toutes les étapes sont cochées localement.'):'Prépare des étapes sur un créneau de 15, 30 ou 60 minutes.';
   action.textContent=brief.total?'Revoir ma route':'Préparer ma route';
 }
}
function paintSession(){const card=$('binch-play-session-resume');if(!card)return;const summary=window.BinchUltimateSession?.summary();card.hidden=!summary;if(!summary)return;const button=$('binch-play-session-open');$('binch-play-session-identity').textContent=summary.identity;button.disabled=!summary.key||summary.blocked;
 $('binch-play-session-next').textContent=summary.blocked?'Carnet indisponible : vérifie ton profil ou le stockage.':summary.active?(summary.done+' / '+summary.total+' tâches cochées · '+summary.duration+' min prévues. '+(summary.next?'À reprendre : '+summary.next:'Tout est coché, tu peux conserver ton bilan.')):summary.history?'Aucune session en cours. '+summary.history+' '+(summary.history===1?'bilan local':'bilans locaux')+' à retrouver.':'Pas encore de checklist en cours : prépare 30, 60 ou 120 minutes.';
 $('binch-play-session-legacy').hidden=!summary.legacy;button.textContent=summary.active?'Reprendre ma checklist':'Ouvrir mon carnet de session';button.onclick=()=>{if(!window.BinchUltimateSession?.open(summary.key))paintSession()};}
function paint(){
 const p=profile(),panel=$('binch-play-today');if(!panel)return;
 $('binch-play-title').textContent='Prêt pour le niveau '+p.level+' → '+Math.min(60,p.level+1)+' ?';
 $('binch-play-character').textContent=p.name+(p.realm?' · '+p.realm:' · profil manuel sans royaume')+' · '+p.zone;
 const status=$('binch-play-status');
 status.textContent=p.hasImport?(p.capture?window.BinchCapture.label(p.capture):'Capture non datée')+' · import manuel, pas de suivi en direct.':(p.unassigned?'Capture conservée mais non attribuée à cette identité. ':'Pas de sauvegarde importée pour ce personnage. ')+'Le mode jeu fonctionne aussi sans synchronisation.';
 const snapshot=window.BinchPlayIdentity?.snapshot(localStorage,p.key)||{done:{},blocked:true};const done=snapshot.done,notice=$('binch-play-check-status');notice.textContent=!p.key?'Renseigne ton personnage et sa classe pour enregistrer ces coches.':snapshot.blocked?'Checklist illisible : aucune donnée remplacée.':oldChecks(p)?'Anciennes coches conservées, non attribuées automatiquement à ce profil. Revalide ces trois repères si besoin.':!p.realm?'Coches de ce profil manuel, distinctes d’un profil avec royaume.':'Coches propres à ce personnage, royaume, classe et niveau.';const items=[['route','Consulter ma route de progression','progression'],['jobs','Choisir un objectif de métier','metiers'],['sync','Mettre à jour mes données après /reload','sync']];
 const tasks=$('binch-play-steps');
 const active=document.activeElement, focused=tasks.contains(active)?active.id:null;
 tasks.textContent='';
 for(const [key,label,page] of items){
  const wrap=document.createElement('div');wrap.className='binch-play-task';
  const checkbox=document.createElement('input');checkbox.type='checkbox';checkbox.checked=done[key]===true;checkbox.disabled=snapshot.blocked;checkbox.id='binch-play-check-'+key;checkbox.addEventListener('change',()=>save(p,snapshot,key,checkbox.checked));
  const title=document.createElement('label');title.htmlFor=checkbox.id;title.textContent=label;
  const open=document.createElement('button');open.type='button';open.id='binch-play-open-'+key;open.textContent='Ouvrir';open.setAttribute('aria-label','Ouvrir '+label);open.addEventListener('click',()=>go(page));
  wrap.append(checkbox,title,open);tasks.append(wrap);
 }
 if(focused)$(focused)?.focus({preventScroll:true});
 paintRoute();paintSession();
}
function mount(){
 const hub=$('page-hub');if(!hub||$('binch-play-today'))return;
 const panel=document.createElement('section');panel.id='binch-play-today';panel.className='panel section';panel.setAttribute('aria-label','Mode jeu');
 panel.innerHTML='<div class="eyebrow">MODE JEU · SANS CONFIGURATION SUPPLÉMENTAIRE</div><h2 id="binch-play-title">Prêt pour ton prochain niveau ?</h2><p id="binch-play-character"></p><p id="binch-play-status" role="status"></p><section id="binch-play-first" class="panel section" aria-label="Premier geste utile"><strong id="binch-play-first-title">Commencer ici</strong><p id="binch-play-first-text"></p><button id="binch-play-first-action" type="button">Renseigner mon personnage</button><button id="binch-play-first-route" type="button" hidden>Préparer ma route</button><small>Sans import, ce sont des objectifs personnels, pas des quêtes WoW certifiées.</small></section><div class="binch-play-actions"><button id="binch-play-command" type="button">✦ Poste de commandement — 2e écran</button><button id="binch-play-route" type="button">▶ Jouer : ouvrir mon carnet de route</button><button id="binch-play-sync" type="button">↻ Actualiser après /reload</button></div><section id="binch-play-route-resume" aria-label="Ma route locale"><div class="eyebrow">MA ROUTE LOCALE</div><strong id="binch-play-route-progress"></strong><p id="binch-play-route-next"></p><button id="binch-play-route-open" type="button">Ouvrir Ma route</button><a id="binch-play-return" href="#bq-return">Depuis ma dernière session</a><a id="binch-play-turnins" href="#bq-turn-ins">Remises à vérifier</a><small>Étapes choisies sur cet appareil · pas un suivi en jeu.</small></section><section id="binch-play-session-resume" aria-label="Mon carnet de session" hidden><div class="eyebrow">MON CARNET DE SESSION · 30 / 60 / 120 MIN</div><strong id="binch-play-session-identity"></strong><p id="binch-play-session-next" role="status"></p><p id="binch-play-session-legacy" hidden>Ancien carnet sans royaume conservé à part, non attribué automatiquement.</p><button id="binch-play-session-open" type="button">Ouvrir mon carnet de session</button><small>Checklist et bilans personnels, distincts des quêtes, de Ma route et des remises.</small></section><details><summary>Mes 3 repères de préparation (facultatifs)</summary><div id="binch-play-steps"></div><p id="binch-play-check-status" class="muted" role="status">La checklist est locale.</p></details>';
 const hero=hub.querySelector('#binch-front')||hub.firstElementChild;
 if(hero)hero.before(panel);else hub.append(panel);
 const first=$('binch-play-first');
 if(first&&typeof hub.before==='function')hub.before(first);
 $('binch-play-command').addEventListener('click',()=>go('command'));
 $('binch-play-route').addEventListener('click',()=>go('progression'));
 $('binch-play-first-route').addEventListener('click',()=>document.dispatchEvent(Object.assign(new Event('binch:plan-route'),{resume:!!window.BinchRouteResume?.summary()?.next})));
 $('binch-play-first-action').addEventListener('click',()=>{
  const named=profile().named,target=named?$('binch-personal-objectives'):$('pseudo');
  if(!target){$('binch-play-first-text').textContent='Ce panneau n’est pas encore disponible. Réessaie après l’ouverture du Grimoire.';return;}
  for(let parent=target.closest?.('details');parent;parent=parent.parentElement?.closest?.('details'))parent.open=true;
  const control=named?target.querySelector('input[name="title"]'):target;
  requestAnimationFrame(()=>requestAnimationFrame(()=>{target.scrollIntoView({block:'start',behavior:'instant'});control?.focus({preventScroll:true});}));
 });
 $('binch-play-turnins').addEventListener('click',e=>{e.preventDefault();document.dispatchEvent(new Event('binch:turn-ins'))});
 $('binch-play-return').addEventListener('click',e=>{e.preventDefault();document.dispatchEvent(new Event('binch:return-review'))});
 $('binch-play-route-open').addEventListener('click',()=>{
   // Already in the hub. Opening the planner resets its selector to the
   // active character; no route or queue state changes until confirmation.
   document.dispatchEvent(Object.assign(new Event('binch:plan-route'),{resume:!!window.BinchRouteResume?.summary()?.next}));
 });
 document.addEventListener('binch:route-changed',paintRoute);document.addEventListener('binch:session-changed',paintSession);document.addEventListener('binch:ultimate-updated',paintSession);
 $('binch-play-sync').addEventListener('click',()=>go('sync'));
 window.addEventListener('storage',e=>{if(!e.key||e.key.startsWith('binch.ultimate.session.')||e.key.startsWith(PREFIX)||e.key.startsWith(OLD)||[LEGACY,'grimoire.hub.v3','grimoire.bridge.last'].includes(e.key))paint()});
 document.addEventListener('grimoire:sync',paint);document.addEventListener('binch:profile-updated',paint);
 for(const field of ['pseudo','level'])$(field)?.addEventListener('input',()=>queueMicrotask(paint));
 paint();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})();
