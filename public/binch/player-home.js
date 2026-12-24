(()=>{
'use strict';
const PROFILE='grimoire.hub.v3',DONE='binch.route.done.v1.',PIN='binch.route.pins.v1.',$=id=>document.getElementById(id),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const glyph={Guerrier:'⚔',Paladin:'✧',Chasseur:'➶',Voleur:'✦','Prêtre':'✢',Chaman:'ϟ',Mage:'✣','Démoniste':'⬡',Druide:'❧',Humain:'⚜',Nain:'◆',Elfe:'☾',Gnome:'⚙',Orc:'✦',MortVivant:'☠',Tauren:'◉',Troll:'⟡'};
const milestones={Guerrier:[[10,'Posture défensive'],[30,'Posture berserker']],Paladin:[[12,'Rédemption'],[20,'Arme de classe']],Chasseur:[[10,'Apprivoiser ton familier']],Voleur:[[10,'Arme du maître voleur'],[20,'Poisons et thé de chardon']],Prêtre:[[10,'Sort racial du prêtre'],[20,'Pouvoir de protection']],Chaman:[[4,'Totem de Terre'],[10,'Totem de Feu'],[30,'Totem d’Air']],Mage:[[30,'Baguette de Tabetha']],Démoniste:[[2,'Invocation du diablotin'],[10,'Marcheur du Vide']],Druide:[[10,'Forme d’ours'],[16,'Forme aquatique'],[20,'Forme de félin']]};
function read(k,f={}){try{return JSON.parse(localStorage.getItem(k))||f}catch{return f}}
function profile(){const p=read(PROFILE),d=p.data||{},last=read('grimoire.bridge.last'),name=d.pseudo||'Aventurier',same=String(last.name||'').trim().toLocaleLowerCase('fr')===String(name).trim().toLocaleLowerCase('fr');return {...p,name,level:Math.max(1,Math.min(60,+d.level||1)),zone:(same?last.zone:null)||d.zone||'Zone non synchronisée'}}
function key(p){return (p.name+'-'+p.race+'-'+p.classe).toLowerCase().replace(/[^a-z0-9]+/g,'-')}
function cabestanReminder(p){
 const q=window.BinchDiscoveries?.guideReminder?.('bag-ratchet');
 return q?{id:q.id,n:q.level,c:q.category,t:q.title,d:q.description,source:q.source,s:p.level>=q.level?'now':'future',done:q.done}:null;
}
function route(p){
 const alliance=['Humain','Nain','Elfe','Gnome'],horde=['Orc','Tauren','Troll','MortVivant'];
 const faction=alliance.includes(p.race)?'Alliance':horde.includes(p.race)?'Horde':'Neutre';
 const allowed=z=>z&&Array.isArray(z.levels)&&z.levels.length>=2&&
   (['Neutre','Mixte'].includes(z.faction||'Neutre')||faction==='Neutre'||z.faction===faction);
 const cabestan=cabestanReminder(p),out=cabestan?[cabestan]:[],zone=(window.GRIMOIRE_ZONES||[]).filter(z=>allowed(z)&&z.levels[0]<=p.level+5&&z.levels[1]>=p.level-2)
   .sort((a,b)=>Math.abs(a.levels[0]-p.level)-Math.abs(b.levels[0]-p.level))[0];if(zone)out.push({id:'z-'+zone.id,n:p.level,c:'Zone',t:'Explorer '+zone.name,d:zone.places,s:'now'});for(const [n,t] of (milestones[p.classe]||[]).filter(x=>x[0]>=p.level-2&&x[0]<=p.level+12).slice(0,2))out.push({id:'c-'+n+'-'+t,n,c:'Quête de classe',t,d:'Étape essentielle pour '+p.classe+'.',s:n<=p.level?'now':'next'});const dungeon=(window.GRIMOIRE_DUNGEONS||[]).filter(d=>d.levels[0]<=p.level+8&&d.levels[1]>=p.level).sort((a,b)=>Math.abs(a.levels[0]-p.level)-Math.abs(b.levels[0]-p.level))[0];if(dungeon)out.push({id:'d-'+dungeon.id,n:dungeon.levels[0],c:'Donjon',t:dungeon.name,d:'Rassemble les quêtes avant le départ.',s:dungeon.levels[0]<=p.level?'now':'next'});for(const job of (p.jobs||[]).slice(0,2))out.push({id:'j-'+job,n:p.level,c:'Métier',t:'Faire progresser '+job,d:'Maître, recettes et composants à vérifier.',s:'now'});out.push({id:'sleep',n:14,c:'Secret',t:'La chaîne du sac de couchage',d:'Un incontournable Forever à préparer tôt.',s:p.level>=12?'now':'future'},{id:'level',n:Math.min(60,p.level+1),c:'Progression',t:'Préparer le niveau '+Math.min(60,p.level+1),d:'Compétences, consommables et prochain trajet.',s:'next'});return out.sort((a,b)=>a.n-b.n)}

function rawPins(p){const v=read(PIN+key(p),{});return v&&typeof v==='object'&&!Array.isArray(v)?v:{}}
function questPinScope(p){
 const fold=v=>typeof v==='string'?v.trim().normalize('NFC').toLowerCase():'';
 const parts=[fold(p.name),fold(p.data?.realm),String(p.race||'').trim(),String(p.classe||'').trim()];
 return parts.every(Boolean)?encodeURIComponent(JSON.stringify(parts)):'';
}
function pins(p=profile()){
 const scope=questPinScope(p);
 return Object.fromEntries(Object.entries(rawPins(p)).filter(([id])=>!id.startsWith('quest:')||
    (scope&&/^quest:[1-9]\d*:/.test(id)&&id.slice(id.indexOf(':',6)+1)===scope)));
}
function writePins(p,v){try{localStorage.setItem(PIN+key(p),JSON.stringify(v))}catch{}document.dispatchEvent(new CustomEvent('binch:pins-changed'))}
function pinItem(item,p=profile()){
 const v=rawPins(p);if(item.id.startsWith('quest:')&&(!questPinScope(p)||item.id.slice(item.id.indexOf(':',6)+1)!==questPinScope(p)))return;
 if(v[item.id])delete v[item.id];else v[item.id]={id:item.id,n:Number(item.n)||p.level,c:item.c,t:item.t,d:item.d||'',s:item.s||'next',source:item.source||''};
 writePins(p,v);renderRoute()
}
function enhanceProfile(){
 const hub=$('page-hub'),form=hub?.querySelector('.panel.section:has(#pseudo)');
 if(!form||form.closest('#binch-edit-profile'))return;
 const wrap=document.createElement('details');wrap.id='binch-edit-profile';wrap.className='binch-edit-profile';
 const title=document.createElement('summary');title.innerHTML='<span>✎ Modifier mon personnage</span><small>Informations manuelles et corrections du profil synchronisé</small>';
 wrap.append(title);form.replaceWith(wrap);wrap.append(form);
 const last=read('grimoire.bridge.last',{});
 const p=profile();wrap.open=!(last.name&&String(last.name).toLowerCase()===p.name.toLowerCase());
}
function showGuard(p,all,done,activePins,resumeId){
 const target=$('binch-priority-guard');if(!target)return;
 const selected=all.filter(i=>activePins[i.id]&&!done[i.id]).slice(0,7);
 const shown=selected.filter(i=>i.id!==resumeId);
 target.hidden=!shown.length;
 target.innerHTML=shown.length?'<header><h2>Mes épingles</h2></header><div class="binch-guard-list">'+shown.map(i=>{
   const guide=questLink(i.id),label='<small>'+esc(i.c)+' · niveau '+i.n+'</small><strong>'+esc(i.t)+'</strong><span>Voir l’objectif ↗</span>';
   return guide?'<a href="'+esc(guide)+'">'+label+'</a>':'<button type="button" data-guard-go="'+esc(i.id)+'">'+label+'</button>';
 }).join('')+'</div>':'';
 target.querySelectorAll('[data-guard-go]').forEach(b=>b.onclick=()=>{
  const item=shown.find(i=>i.id===b.dataset.guardGo);if(item)openRouteDetail(item,p);
 });
}

function syncExternalButtons(){
 const present=pins();
 document.querySelectorAll('[data-route-pin-external]').forEach(b=>{
  const on=!!present[b.dataset.routePinExternal];b.textContent=on?'★ Épinglé':'☆ Épingler';b.setAttribute('aria-pressed',String(on));b.classList.toggle('is-pinned',on);
 })
}
window.BinchPinned={has:id=>!!pins()[id],set:item=>pinItem(item)};
function xp(last){const x=Number(last.xp),m=Number(last.xpMax);if(!(last.xp!==undefined&&last.xp!==null&&last.xp!==''&&last.xpMax!==undefined&&last.xpMax!==null&&last.xpMax!==''&&Number.isFinite(x)&&Number.isFinite(m)&&m>0&&x>=0&&x<=m))return '<div class="binch-xp-missing binch-xp-manual"><b>Progression manuelle</b><small>Tu peux noter ton niveau, préparer ta route et suivre tes objectifs sans installer d’addon. Le suivi automatique de l’XP n’est pas encore disponible dans cette bêta.</small><button type="button" class="binch-xp-edit" id="binch-xp-edit-profile">Modifier mon niveau</button></div>';return '<div class="binch-xp-line"><span>Expérience</span><b>'+x.toLocaleString('fr-FR')+' / '+m.toLocaleString('fr-FR')+'</b></div><div class="binch-xp-bar" role="progressbar" aria-valuemin="0" aria-valuemax="'+m+'" aria-valuenow="'+x+'"><i style="width:'+(x/m*100).toFixed(2)+'%"></i></div>'}
function updateLevelRing(last,p){
 const ring=$('binch-level-ring');
 if(!ring)return;
 const rawXP=last?.xp,rawMax=last?.xpMax;
 const current=Number(rawXP),max=Number(rawMax);
 const valid=rawXP!==undefined&&rawXP!==null&&rawXP!==''&&rawMax!==undefined&&rawMax!==null&&rawMax!==''&&Number.isFinite(current)&&Number.isFinite(max)&&max>0&&current>=0&&current<=max;
 const badge=ring.parentElement;
 badge.classList.toggle('binch-level-has-xp',valid);
 badge.classList.toggle('binch-level-no-xp',!valid);
 const next=Math.min(60,(Number(p.level)||1)+1);
 if(valid){
  const percent=Math.max(0,Math.min(100,100*current/max));
  ring.style.setProperty('--binch-xp-angle',(percent*3.6).toFixed(2)+'deg');
  ring.setAttribute('role','progressbar');
  ring.setAttribute('aria-valuemin','0');
  ring.setAttribute('aria-valuemax',String(max));
  ring.setAttribute('aria-valuenow',String(current));
  ring.setAttribute('aria-valuetext',percent.toLocaleString('fr-FR',{maximumFractionDigits:1})+' %');
  ring.setAttribute('aria-label','Expérience vers le niveau '+next);
  badge.title=current.toLocaleString('fr-FR')+' / '+max.toLocaleString('fr-FR')+' XP — '+percent.toLocaleString('fr-FR',{maximumFractionDigits:1})+' % vers le niveau '+next;
 }else{
  ring.style.setProperty('--binch-xp-angle','0deg');
  ring.removeAttribute('role');
  ring.removeAttribute('aria-valuemin');
  ring.removeAttribute('aria-valuemax');
  ring.removeAttribute('aria-valuenow');
  ring.removeAttribute('aria-valuetext');
  ring.setAttribute('aria-label','XP non synchronisée : progression circulaire inconnue');
  badge.title='XP non synchronisée. Aucune progression inventée.';
 }
}
let cat='Toutes';
function mount(){
 const hub=$('page-hub');if(!hub||$('binch-adventure-home'))return;
 const root=document.createElement('section');root.id='binch-adventure-home';
 root.innerHTML='<section id="binch-resume" class="binch-resume" aria-label="Reprendre l’aventure"></section>'+'<section class="binch-character-card"><div class="binch-portrait"><span id="binch-race-glyph"></span><b id="binch-class-glyph"></b></div><div><div class="binch-kicker">CARNET D’AVENTURE</div><h1 id="binch-home-name"></h1><p id="binch-home-meta"></p><div id="binch-fresh"></div><div id="binch-home-xp"></div></div><div class="binch-level"><span id="binch-level-ring" class="binch-level-ring" aria-label="Expérience non synchronisée"></span><small>NIVEAU</small><strong id="binch-home-level"></strong><span id="binch-home-zone"></span></div></section>'+
 '<section id="binch-priority-guard" class="binch-priority-guard" aria-label="Objectifs épinglés"></section>'+
 '<section class="binch-route"><header><div><div class="binch-kicker">TA ROUTE, MAINTENANT</div><h2>Les prochaines étapes</h2><p>Épingle les étapes qui comptent, coche celles que tu termines. Une seule timeline pour tes objectifs.</p></div><div id="binch-route-count"></div></header><div class="binch-route-tools"><input id="binch-route-search" type="search" placeholder="Quête, donjon, métier, recette…"><div id="binch-route-filters"></div></div><div id="binch-route-list"></div></section>';
 hub.prepend(root);hub.classList.add('binch-adventure-ready');
 $('binch-route-search').oninput=renderRoute;
 root.addEventListener('click',e=>{if(e.target.closest('#binch-xp-edit-profile')){const profile=$('binch-edit-profile');if(profile){profile.open=true;profile.scrollIntoView({behavior:'smooth',block:'start'});const level=$('level');if(level)level.focus();}}});
 enhanceProfile();
 // Other deferred modules may initialize before the adventure panel exists.
 document.dispatchEvent(new Event('binch:adventure-ready'));
}
const CAT_FORM_GUIDE_ID='c-20-Forme de félin';
function routeSearch(s){return String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLocaleLowerCase('fr')}
function routeGuide(item,p){
 if(item.id!==CAT_FORM_GUIDE_ID||p.classe!=='Druide'||p.race!=='Tauren')return '';
 return '<h3>Forme de félin · Tauren</h3><p>'+(p.level<20?'Disponible au niveau 20.':'Suis l’étape qui apparaît dans ton journal de quêtes.')+'</p>'+
 '<ol><li><b>Les Pitons-du-Tonnerre :</b> prends la quête de l’esprit du félin chez Turak Runetotem.</li>'+
 '<li><b>Reflet-de-Lune :</b> parle à Dendrite Starblaze, puis suis sa quête jusqu’au Grand Esprit du Félin.</li>'+
 '<li><b>Stormrage Barrow Den :</b> récupère les trois reliques (Fang, Claw, Silent Shadow), puis rends-les à l’esprit.</li>'+
 '<li><b>Termine la chaîne :</b> suis la bénédiction, repasse voir Dendrite puis retourne chez Turak. Vérifie que la forme est apprise avant de cocher le jalon.</li></ol>'+
 '<a href="https://azeroth.wiki/forever/attunements/cat-form" target="_blank" rel="noopener noreferrer">Fiches de quêtes WoW Forever ↗</a>';
}
function questLink(id){return window.BinchDiscoveries?.guideHref(id==='sleep'?'bag-quest':id)||({'j-Travail du cuir':'#tdc','j-Dépeçage':'#binch-skinning','z-thousand-needles':'#page-mille-pointes'})[id]||''}
function openRouteDetail(item,p){
 cat='Toutes';$('binch-route-search').value='';renderRoute();
 const row=[...$('binch-route-list').querySelectorAll('[data-done]')].find(b=>b.dataset.done===item.id)?.closest('article');
 const guide=row?.querySelector('[data-route-guide]');
 if(guide){guide.open=true;window.BinchObjectiveDetails.focus(guide.querySelector('summary'));return}
 const open=row?.querySelector('[data-route-open]');
 if(open){open.click();return}
 window.BinchObjectiveDetails.show({title:item.t,category:item.c,level:item.n,description:item.d,source:item.source},row?()=>window.BinchObjectiveDetails.focus(row):null);
}
function routeActions(i,p,checked,guideOpen){
 const guide=routeGuide(i,p);
 const quest=questLink(i.id);
 const nav=quest?'<a class="binch-route-action" href="'+esc(quest)+'">Ouvrir le guide ↗</a>':i.c==='Zone'||i.c==='Donjon'?'<button type="button" class="binch-route-action" data-route-open="'+esc(i.id)+'">'+(i.c==='Zone'?'Carte ↗':'Préparer ↗')+'</button>':!guide?'<button type="button" class="binch-route-action" data-route-detail="'+esc(i.id)+'">Voir la fiche ↗</button>':'';
 return '<div class="binch-route-actions">'+nav+'<button type="button" class="binch-route-action" data-done="'+esc(i.id)+'" aria-label="Terminé : '+esc(i.t)+'" aria-pressed="'+checked+'">'+(checked?'↶ Remettre à faire':'✓ Marquer terminé')+'</button></div>'+
 (guide?'<details class="binch-route-guide" data-route-guide="'+esc(i.id)+'"'+(guideOpen?' open':'')+'><summary>Voir le guide</summary>'+guide+'</details>':'');
}
function resumeCaptureHint(p){
 const imported=read('grimoire.bridge.last',{}),captureApi=window.BinchCapture;
 const identity=value=>String(value??'').trim().normalize('NFC').toLowerCase();
 const sameName=!!identity(imported.name)&&identity(imported.name)===identity(p.name);
 const knownRealm=identity(p.data?.realm),importedRealm=identity(imported.realm);
 const sameProfile=sameName&&(!knownRealm||!importedRealm||knownRealm===importedRealm);
 const capture=sameProfile?captureApi?.state(imported):null;
 if(capture?.kind==='recent')return '';
 if(capture?.kind==='stale'||capture?.kind==='old')return captureApi.label(capture);
 return sameProfile?'Capture non datée':'Profil manuel · aucune capture pour ce personnage';
}
let lastResumeCompletion=null;
function setRouteDone(p,id,value){
 const state=read(DONE+key(p));
 try{
  state[id]=value;
  localStorage.setItem(DONE+key(p),JSON.stringify(state));
 }catch{return false}
 document.dispatchEvent(new CustomEvent('binch:route-complete',{detail:{id,done:value}}));
 return true;
}
function renderResume(p,all,done,stored){
 const panel=$('binch-resume');if(!panel)return;
 const available=all.filter(i=>!done[i.id]&&i.n<=p.level&&i.s!=='future');
 const objective=available.find(i=>stored[i.id])||
   available.filter(i=>i.c==='Quête de classe').sort((a,b)=>b.n-a.n)[0]||
   available.find(i=>i.s==='now');
 const quest=objective&&questLink(objective.id);
 const content=objective?'<p class="binch-resume-kind">'+(stored[objective.id]?'Objectif épinglé':'Étape conseillée')+' · '+esc(objective.c)+'</p><h2>'+esc(objective.t)+'</h2>':
   '<p class="binch-resume-kind">Ton carnet</p><h2>Choisir une étape</h2>';
 const source=resumeCaptureHint(p);
 const sourceHint=source?'<p class="binch-resume-kind">'+esc(source)+'</p>':'';
 const pinnedButton=all.some(i=>stored[i.id]&&!done[i.id])?'<button type="button" data-resume-pins>Mes épingles</button>':'';
 const importButton=source?'<button type="button" data-resume-nav="sync">Importer une capture</button>':'';
 const canComplete=objective?.c==='Quête de classe';
 const completion=lastResumeCompletion?.profile===key(p)&&done[lastResumeCompletion.id]?lastResumeCompletion:null;
 const feedback=completion?'<p class="binch-resume-kind" role="status">'+esc(completion.title)+' : terminée.</p>':'';
 const completeButton=canComplete?'<button type="button" data-resume-done>Déjà faite</button>':'';
 const undoButton=completion?'<button type="button" data-resume-undo>Annuler</button>':'';
 const html=content+sourceHint+feedback+'<div class="binch-resume-actions">'+(quest?'<a class="binch-resume-primary" href="'+esc(quest)+'">Ouvrir le guide</a>':'<button type="button" class="binch-resume-primary" data-resume-route>'+ (objective?'Voir l’objectif':'Voir les étapes') +'</button>')+
   '<button type="button" data-resume-nav="discoveries">Quêtes</button><button type="button" data-resume-nav="specs">Talents</button><button type="button" data-resume-nav="progression">Atlas</button>'+pinnedButton+importButton+completeButton+undoButton+'</div>';
 if(panel.innerHTML!==html)panel.innerHTML=html;
 const mark=panel.querySelector('[data-resume-done]');
 if(mark)mark.onclick=()=>{
  if(!setRouteDone(p,objective.id,true)){mark.textContent='Enregistrement impossible';return}
  lastResumeCompletion={profile:key(p),id:objective.id,title:objective.t};
  renderRoute();
  panel.querySelector('[data-resume-undo]')?.focus({preventScroll:true});
 };
 const undo=panel.querySelector('[data-resume-undo]');
 if(undo)undo.onclick=()=>{
  if(!setRouteDone(p,completion.id,false)){undo.textContent='Annulation impossible';return}
  lastResumeCompletion=null;
  renderRoute();
  panel.querySelector('[data-resume-done]')?.focus({preventScroll:true});
 };
 const pinned=panel.querySelector('[data-resume-pins]');
 if(pinned)pinned.onclick=()=>{
  cat='Épinglés';$('binch-route-search').value='';renderRoute();
  const filter=$('binch-route-filters')?.querySelector('[data-cat="Épinglés"]');
  filter?.focus({preventScroll:true});
  filter?.scrollIntoView({block:'center',behavior:'auto'});
 };
 const resume=panel.querySelector('[data-resume-route]');
 if(resume)resume.onclick=()=>objective?openRouteDetail(objective,p):window.BinchObjectiveDetails.focus($('binch-route-search'));
 panel.querySelectorAll('[data-resume-nav]').forEach(button=>button.onclick=()=>{
  document.querySelector('#app nav.nav button[data-page="'+button.dataset.resumeNav+'"]')?.click();
  const page=$('page-'+button.dataset.resumeNav);const title=page?.querySelector('.binch-atlas-plate h1')||page?.querySelector('h2');
  if(title){title.tabIndex=-1;title.focus({preventScroll:true});}
  if(button.dataset.resumeNav==='sync'&&title)title.scrollIntoView({block:'start',behavior:'auto'});
  else window.scrollTo({top:0,behavior:'auto'});
 });
 return objective?.id;
}
function renderRoute(){
 const p=profile(),natural=route(p),stored=pins(p),done=read(DONE+key(p));
 // The Cabestan card is the source of truth, including after reload or manual undo.
 const bag=natural.find(q=>q.id==='discovery:bag-ratchet');if(bag)done[bag.id]=bag.done;
 const sleep=window.BinchDiscoveries?.guideReminder?.('bag-quest');if(sleep?.done)done.sleep=true;
 const all=natural.concat(Object.values(stored).filter(i=>i&&!natural.some(n=>n.id===i.id)))
   .sort((a,b)=>Number(a.n)-Number(b.n)||String(a.t).localeCompare(String(b.t),'fr'));
 const pinned=all.filter(i=>stored[i.id]);
 const cats=['Toutes','Épinglés',...new Set(all.map(i=>i.c))],query=routeSearch($('binch-route-search').value);
 if(!cats.includes(cat))cat='Toutes';
 $('binch-route-filters').innerHTML=cats.map(c=>'<button class="'+(c===cat?'active':'')+'" data-cat="'+esc(c)+'" aria-pressed="'+(c===cat)+'">'+esc(c)+'</button>').join('');
 $('binch-route-filters').querySelectorAll('button').forEach(b=>b.onclick=()=>{cat=b.dataset.cat;renderRoute()});
 const selected=all.filter(i=>(cat==='Toutes'||(cat==='Épinglés'?!!stored[i.id]:i.c===cat))&&(!query||routeSearch(i.t+' '+i.d+' '+i.c).includes(query)));
 $('binch-route-count').innerHTML='<b>'+pinned.filter(i=>!done[i.id]).length+'</b><span>épinglée(s) à faire</span>';
 const list=$('binch-route-list');
 const openGuides=new Set([...list.querySelectorAll('[data-route-guide][open]')].map(e=>e.dataset.routeGuide));
 list.innerHTML=selected.map((i,n)=>'<article data-category="'+esc(i.c)+'" class="binch-route-step '+esc(i.s||'next')+' cat-'+esc(i.c.toLocaleLowerCase('fr').replace(/[^a-z0-9]/g,'-'))+' '+(done[i.id]?'done':'')+' '+(stored[i.id]?'pinned':'')+'"><i>'+(done[i.id]?'✓':n+1)+'</i><div class="binch-route-task"><div class="binch-route-main"><small>'+esc(i.c)+' · niveau '+i.n+'</small><strong>'+esc(i.t)+'</strong><span>'+esc(i.d)+'</span></div><button type="button" class="binch-route-pin" data-route-pin="'+esc(i.id)+'" aria-label="'+(stored[i.id]?'Désépingler ':'Épingler ')+esc(i.t)+'" aria-pressed="'+!!stored[i.id]+'" title="Épingler / désépingler">'+(stored[i.id]?'★':'☆')+'</button>'+routeActions(i,p,!!done[i.id],openGuides.has(i.id))+'</div></article>').join('')||'<p class="binch-route-empty">Aucun résultat pour ce filtre.</p>';
 list.querySelectorAll('[data-done]').forEach(b=>b.onclick=()=>{
  const id=b.dataset.done;
  if(!setRouteDone(p,id,!done[id]))return;
  renderRoute();
  [...list.querySelectorAll('[data-done]')].find(next=>next.dataset.done===id)?.focus({preventScroll:true});
 });
 list.querySelectorAll('[data-route-open]').forEach(b=>b.onclick=()=>{
  const item=all.find(x=>x.id===b.dataset.routeOpen);if(!item)return;
  const zone=item.c==='Zone',slug=zone?'progression':'gm';
  const nav=document.querySelector('#app nav.nav [data-page="'+slug+'"]');
  if(nav)nav.click();
  if(zone){
   const id=item.id.replace(/^z-/,'');
   const filter=$('binch-zone-filter');let chooser=$('binch-zone-choice');
   if(chooser&&![...chooser.options].some(o=>o.value===id)&&filter){filter.value='all';filter.dispatchEvent(new Event('change',{bubbles:true}));chooser=$('binch-zone-choice');}
   if(chooser&&[...chooser.options].some(o=>o.value===id)){chooser.value=id;chooser.dispatchEvent(new Event('change',{bubbles:true}));}
   $('binch-zone-planner')?.scrollIntoView({behavior:'smooth',block:'start'});
  }else{
   const section=$('binch-dungeon-prep'),wrapper=section?.closest('details.binch-gm-workspace-group');if(wrapper)wrapper.open=true;
   const field=$('binch-dungeon-select'),search=$('binch-dungeon-search');
   if(search){search.value='';search.dispatchEvent(new Event('input',{bubbles:true}));}
   if(field&&[...field.options].some(o=>o.value===item.t)){field.value=item.t;field.dispatchEvent(new Event('change',{bubbles:true}));}
   section?.scrollIntoView({behavior:'smooth',block:'start'});
  }
 });
 list.querySelectorAll('[data-route-detail]').forEach(b=>b.onclick=()=>{const item=all.find(i=>i.id===b.dataset.routeDetail);if(item)openRouteDetail(item,p)});
 list.querySelectorAll('[data-route-pin]').forEach(b=>b.onclick=()=>{const i=all.find(i=>i.id===b.dataset.routePin);if(i)pinItem(i,p)});
 const resumeId=renderResume(p,all,done,stored);showGuard(p,all,done,stored,resumeId);syncExternalButtons();
}
function render(){mount();if(!$('binch-adventure-home'))return;const p=profile(),imported=read('grimoire.bridge.last'),matches=String(imported.name||'').trim().toLocaleLowerCase('fr')===String(p.name).trim().toLocaleLowerCase('fr'),last=matches?imported:{},capture=matches?window.BinchCapture?.state(last):null;$('binch-home-name').textContent=p.name;$('binch-home-level').textContent=p.level;$('binch-home-zone').textContent=p.zone;$('binch-home-meta').textContent=[p.race,p.classe,p.data?.role].filter(Boolean).join(' · ');$('binch-race-glyph').textContent=glyph[p.race]||'◆';$('binch-class-glyph').textContent=glyph[p.classe]||'✦';const badge=$('binch-fresh');const marker=document.createElement('span');marker.textContent='● '+(capture?window.BinchCapture.label(capture):matches?'Capture non datée':'Profil manuel');marker.classList.toggle('fresh',capture?.kind==='recent');badge.replaceChildren(marker);$('binch-home-xp').innerHTML=xp(last);updateLevelRing(last,p);renderRoute()}
const start=()=>setTimeout(render,0);if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();document.addEventListener('grimoire:sync',render);
document.addEventListener('binch:profile-updated',render);
document.addEventListener('binch:pins-changed',()=>{if($('binch-route-list'))renderRoute()});
document.addEventListener('click',event=>{
 const btn=event.target.closest('[data-route-pin-external]');
 if(!btn)return;
 event.preventDefault();event.stopPropagation();
 const d=btn.dataset;
 const item={id:d.routePinExternal,n:Number(d.routeLevel)||profile().level,c:d.routeCategory||'Objectif',t:d.routeTitle||'Objectif à suivre',d:d.routeDescription||'',s:'next',source:d.routeSource||''};
 pinItem(item);
});
document.addEventListener('binch:external-complete',e=>{
 const p=profile(),done=read(DONE+key(p));if(!e.detail?.id)return;
 done[e.detail.id]=!!e.detail.done;
 localStorage.setItem(DONE+key(p),JSON.stringify(done));if($('binch-route-list'))renderRoute();
});
window.addEventListener('storage',render);
})();
