(()=>{
'use strict';
const css=document.createElement('link');css.rel='stylesheet';css.href='./equipment-paperdoll.css?v=003';document.head.append(css);
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const slots={1:'Tête',2:'Cou',3:'Épaules',4:'Chemise',5:'Torse',6:'Taille',7:'Jambes',8:'Pieds',9:'Poignets',10:'Mains',11:'Anneau I',12:'Anneau II',13:'Bijou I',14:'Bijou II',15:'Dos',16:'Main droite',17:'Main gauche',18:'Distance',19:'Tabard'};
const quality=['Médiocre','Commun','Inhabituel','Rare','Épique','Légendaire'];
const qualityOf=item=>Number.isInteger(item?.quality)&&quality[item.quality]?item.quality:-1;
const countOf=item=>Math.max(1,Number(item?.count)||1);
function read(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}}
function history(profile,capture){
 const parts=window.BINCH_GEAR_TRANSITION.identity(profile);
 if(!parts)return {message:'Identité incomplète. Historique non attribué.'};
 const legacy='binch.armory.history.v2.'+[parts[1],parts[0]].map(encodeURIComponent).join('.');
 const key='binch.armory.history.v3.'+JSON.stringify(parts);
 try{
  const suffix=localStorage.getItem(legacy)!==null?' Ancien historique conservé à part, identité non vérifiable.':'';
  const raw=localStorage.getItem(key),list=raw===null?[]:JSON.parse(raw);
  if(!Array.isArray(list)||list.length>20||!list.every(row=>Number.isFinite(Date.parse(row.date))&&window.BINCH_GEAR_TRANSITION.itemList(row.equipment)))
   throw Error();
  if(!capture.ok)return {message:'Comparaison suspendue.'+suffix};
  const ms=Date.parse(capture.date);
  const recent=list.slice().sort((a,b)=>Date.parse(b.date)-Date.parse(a.date));
  const latest=recent[0];
  if(latest&&Date.parse(latest.date)>ms)return {message:'Un relevé plus récent existe. Historique inchangé.'+suffix};
  if(latest&&Date.parse(latest.date)===ms&&JSON.stringify(latest.equipment)!==JSON.stringify(capture.equipment))
   return {message:'Deux équipements pour la même date. Comparaison suspendue.'+suffix};
  if(capture.equipment.length&&(!latest||Date.parse(latest.date)<ms)){
   if(localStorage.getItem(key)!==raw)throw Error();
   recent.unshift({date:capture.date,equipment:capture.equipment});
   const payload=JSON.stringify(recent.slice(0,20));localStorage.setItem(key,payload);if(localStorage.getItem(key)!==payload)throw Error('Historique non confirmé.');
  }
  const previous=recent.find(r=>Date.parse(r.date)<ms);
  if(!previous||!capture.equipment.length)return {message:'Deux relevés datés avec équipement sont nécessaires.'+suffix};
  const old=new Map(previous.equipment.map(x=>[x.slot,x.id]));
  const changed=capture.equipment.filter(x=>old.has(x.slot)&&old.get(x.slot)!==x.id);
  return {message:changed.length+' changement(s) sur les emplacements communs depuis le '+new Date(previous.date).toLocaleString('fr-FR')+'.'+suffix,changed};
 }catch{return {message:'Historique local indisponible. Vérifie le stockage.'}}
}
function go(slug){const page=$('#page-'+slug);if(!page)return;document.querySelectorAll('#app .page').forEach(x=>x.classList.toggle('active',x===page));document.querySelectorAll('#app nav.nav [data-page]').forEach(x=>x.classList.toggle('active',x.dataset.page===slug));scrollTo({top:0,behavior:'instant'})}
function nav(){const root=$('#app nav.nav');if(!root||root.querySelector('[data-page="equipment"]'))return;const button=document.createElement('button');button.type='button';button.dataset.page='equipment';button.textContent='Équipement';const gm=root.querySelector('[data-page="gm"]');root.insertBefore(button,gm||null);button.onclick=()=>{go('equipment');render()}}
function mount(){const main=$('#app main');if(!main||$('#page-equipment'))return;nav();const page=document.createElement('section');page.id='page-equipment';page.className='page';page.innerHTML='<section class="panel section binch-equipment"><header><div><div class="eyebrow">ARSENAL DU PERSONNAGE</div><h2>Équipement & inventaire</h2><p>Lecture locale du dernier import GrimoireSync. Aucun objet n’est envoyé ni transféré.</p></div><button type="button" id="binch-equipment-sync">Importer un relevé</button></header><div id="binch-equipment-summary"></div><section class="binch-armory-history"><h3>Historique de mes équipements</h3><p class="muted">Comparaison des derniers imports conservés uniquement dans ton navigateur. Les objets absents de l’export ne sont pas interprétés comme des pertes en jeu.</p><div id="binch-armory-history-list"></div></section><div class="binch-equipment-layout"><section><h3>Équipement porté</h3><div id="binch-equipment-slots"></div></section><section><h3>Objets dans les sacs</h3><div class="binch-bag-controls"><input id="binch-bag-search" type="search" placeholder="Rechercher un objet…"><select id="binch-bag-quality" aria-label="Qualité minimum"><option value="0">Toutes les qualités</option><option value="2">Inhabituel et plus</option><option value="3">Rare et plus</option><option value="4">Épique et plus</option></select><select id="binch-bag-sort" aria-label="Ordre du sac"><option value="bag">Ordre des sacs</option><option value="quality">Rareté décroissante</option><option value="count">Quantité décroissante</option><option value="name">Nom de l’objet</option></select></div><p id="binch-bag-summary" aria-live="polite"></p><div id="binch-bag-list"></div></section></div></section>';main.append(page);$('#binch-equipment-sync').onclick=()=>{
 go('sync');

 const section=document.getElementById('binch-direct-import');
 if(section){section.scrollIntoView({block:'center'});section.tabIndex=-1;section.focus({preventScroll:true})}
 };$('#binch-bag-search').oninput=render;$('#binch-bag-quality').onchange=render;$('#binch-bag-sort').onchange=render;render()}
function render(){
 const page=$('#page-equipment');if(!page||!page.classList.contains('active'))return;
 const profile=read('grimoire.hub.v3',{}),core=window.BINCH_GEAR_TRANSITION;
 const capture=core.observed(profile,localStorage),same=capture.ok,imported=capture.last||{};
 const equipment=same?imported.equipment:[],inventory=capture.bag?imported.inventory:[];
 const resolved=window.BinchPlayIdentity.resolve(profile);
 const who=resolved.complete?[resolved.name,resolved.realm,resolved.race,resolved.classe].join(' · '):'Profil incomplet';
 const q=($('#binch-bag-search')?.value||'').trim().toLocaleLowerCase('fr'),minQuality=Number($('#binch-bag-quality')?.value||0),sort=$('#binch-bag-sort')?.value||'bag';

 const total=inventory.reduce((n,x)=>n+countOf(x),0),rare=inventory.filter(x=>qualityOf(x)>=3).reduce((n,x)=>n+countOf(x),0);
 const trail=history(profile,capture);
 $('#binch-armory-history-list').innerHTML='<p>'+esc(trail.message)+'</p>'+(trail.changed||[]).map(x=>'<p>'+esc(slots[x.slot]||x.slot)+' · '+esc(x.name||'#'+x.id)+'</p>').join('');
 const stamp=same?window.BinchCapture.label(window.BinchCapture.state(imported)):'';
 const summary=$('#binch-equipment-summary');
 summary.setAttribute('role','status');
 summary.innerHTML='<article><strong>'+esc(who)+'</strong><span>'+esc(same?(capture.parked?'Archive locale · ':'')+stamp:capture.reason)+'</span><small>'+
   (same?(equipment.length?equipment.length+' pièce(s) observée(s)':'Équipement non renseigné')+' · '+(capture.bag?inventory.length+' piles · '+total+' unités · '+rare+' rares ou mieux':'Sacs non confirmés'):
   'Aucune pièce attribuée. Importe GrimoireSync pour ce personnage.')+'</small></article>';
 const bySlot=new Map(equipment.filter(x=>Number.isInteger(Number(x.slot))&&Number(x.slot)>0).map(x=>[Number(x.slot),x]));
 const primary=[1,2,3,5,6,7,8,10,15,16,17,18],secondary=Object.keys(slots).map(Number).filter(x=>!primary.includes(x));
 const card=(slot,compact=false)=>{const item=bySlot.get(slot),qualityId=qualityOf(item);
  return '<article class="binch-slot q'+qualityId+(compact?' compact':'')+'"><span>'+slot+'</span><div><small>'+slots[slot]+'</small><strong>'+(item?esc(item.name||('Objet '+item.id)):'Non observé')+'</strong></div>'+(item?'<em>'+(quality[qualityId]||'Qualité inconnue')+'</em>':'')+'</article>'};
 $('#binch-equipment-slots').innerHTML='<div class="binch-paperdoll"><i></i><span class="head"></span><span class="body"></span><span class="arms"></span><span class="legs"></span><b>'+esc(same?profile.race:'Aventurier')+'<small>'+esc(same?profile.classe:'Classe inconnue')+'</small></b></div><div class="binch-gear-left">'+primary.slice(0,6).map(x=>card(x)).join('')+'</div><div class="binch-gear-right">'+primary.slice(6).map(x=>card(x)).join('')+'</div><div class="binch-gear-extra">'+secondary.map(x=>card(x,true)).join('')+'</div>';
 const rows=inventory.filter(x=>(!minQuality||qualityOf(x)>=minQuality)&&(!q||String(x.name||'').toLocaleLowerCase('fr').includes(q)||String(x.id).includes(q)));
 rows.sort((a,b)=>sort==='quality'?qualityOf(b)-qualityOf(a)||String(a.name||'').localeCompare(String(b.name||''),'fr'):sort==='count'?countOf(b)-countOf(a):sort==='name'?String(a.name||'').localeCompare(String(b.name||''),'fr'):(Number(a.bag)||0)-(Number(b.bag)||0)||(Number(a.slot)||0)-(Number(b.slot)||0));
 $('#binch-bag-summary').textContent=!capture.bag?'Sacs non confirmés pour ce profil.':rows.length+' pile(s) affichée(s) · '+rows.reduce((n,x)=>n+countOf(x),0)+' unités · '+(capture.bag?'au relevé':'données indisponibles');
 $('#binch-bag-list').innerHTML=rows.length?rows.map(item=>'<article class="binch-bag-item q'+qualityOf(item)+'"><span>◆</span><div><strong>'+esc(item.name||('Objet '+item.id))+'</strong><small>Sac '+Number(item.bag||0)+' · emplacement '+Number(item.slot||0)+' · #'+Number(item.id||0)+'</small></div><b>× '+countOf(item)+'</b></article>').join(''):'<p class="binch-equipment-empty">'+(inventory.length?'Aucun objet ne correspond aux filtres.':'Aucun objet confirmé dans la dernière sauvegarde de ce personnage.')+'</p>';
}

const start=()=>setTimeout(mount,0);if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();for(const event of ['grimoire:sync','binch:profile-changed','binch:profile-updated'])document.addEventListener(event,render);window.addEventListener('storage',e=>{if(!e.key||e.key.startsWith('grimoire.bridge.parked.')||e.key==='grimoire.bridge.last'||e.key==='grimoire.hub.v3')render()});
})();
