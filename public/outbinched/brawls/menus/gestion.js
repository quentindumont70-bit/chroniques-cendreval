// play.html is the sole owner of transactions and persistence.
// Only navigate to existing controls. Never click an economic or combat action.
export function gestion(lien,retour){
 const forge=lien.dataset.gestion==='intendance',cible=lien.dataset.cible;
 const boite=document.createElement('dialog'),cadre=document.createElement('iframe');
 boite.className='gestion';boite.setAttribute('aria-label',forge?'Forge et rangs':'Collection et formation');
 boite.innerHTML=`<div><button type="button" class="bouton">‹ Retour aux menus</button><a href="./play.html">Jeu complet ↗</a></div>
 <p role="status">Ouverture de la compagnie…</p>`;
 const message=boite.querySelector('p');
 const secours=()=>{message.hidden=false;message.textContent='Dans le jeu, ouvre Collection & formation'+(forge?', puis Forge & rangs.':'.')};
 boite.querySelector('button').onclick=()=>boite.close();
 cadre.title=boite.getAttribute('aria-label');
 cadre.src='./play.html';
 cadre.onload=()=>{
  if(!boite.open)return;
  const doc=cadre.contentDocument;
  if(!doc||!doc.querySelector('#app')){secours();return}
  // Open the same screens as the engine's own home menu, in the same origin.
  doc.querySelector('[data-a="team"]')?.click();
  if(!doc.querySelector('#preset')){secours();return}
  const slot=doc.querySelector('#preset');
  if(cible&&/^\d$/.test(cible)){
   slot.value=cible;
   slot.dispatchEvent(new Event('change',{bubbles:true}));
  }else if(cible){
   const unite=[...doc.querySelectorAll('[data-info]')].find(b=>b.dataset.info===cible);
   unite?.click();
   // Présélectionner la place conseillée. Le joueur garde le geste « Permuter » ou « Intégrer ».
   const place=doc.querySelector('#slot');
   if(place&&/^[0-7]$/.test(lien.dataset.place||'')){
    place.value=lien.dataset.place;place.dispatchEvent(new Event('change',{bubbles:true}));
   }
  }
  if(forge)doc.querySelector('[data-a="progress"]')?.click();
  if(forge&&!doc.querySelector('#forgeUnit'))secours();
  else{
   message.hidden=true;
   // Positionner l'écran sans activer le bouton économique sélectionné.
   const destination=forge?(cible==='primes'?'[data-a="claim"]':'#forgeUnit'):
     /^\d$/.test(cible)?'#preset':cible?'.sheet':'#preset';
   const sceau=lien.dataset.sceau;
   const bouton=forge&&sceau&&[...doc.querySelectorAll('button[data-id][data-unit]')]
    .find(b=>b.dataset.unit===cible&&b.dataset.id===sceau&&['forge','equip'].includes(b.dataset.a));
   // Téléphone couché : la fiche dépasse l’écran, montrer directement le choix de place et son bouton.
   const emplacement=lien.dataset.place&&doc.querySelector('#slot');
   const zone=emplacement?emplacement:bouton?bouton.closest('.receipt')||bouton:doc.querySelector(destination);
   if((bouton||emplacement)&&zone){
    zone.style.outline='2px solid #ffcc71';
    zone.style.outlineOffset='-2px';
   }
   if(zone)cadre.contentWindow.requestAnimationFrame(()=>{
    if(boite.open&&zone.isConnected)zone.scrollIntoView({block:bouton||emplacement?'center':'nearest',behavior:'instant'});
   });
  }
  // Leave the embedded editor before a battle so that the normal game owns
  // the full viewport and the portal returns to the original Brawls shell.
  doc.addEventListener('click',event=>{
   const action=event.target.closest('button')?.dataset.a;
   if(action!=='home'&&action!=='play')return;
   event.stopPropagation();event.preventDefault();
   if(action==='home')boite.close();
   else location.assign('./play.html#m1');
  },true);
 };
 boite.append(cadre);document.body.append(boite);boite.showModal();
 boite.addEventListener('close',()=>{
  cadre.onload=null;boite.remove();retour();
 },{once:true});
}
