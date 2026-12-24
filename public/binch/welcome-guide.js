/* La Binch — première visite, sans synchronisation ni modification du profil. */
(()=>{'use strict';
const $=id=>document.getElementById(id);
function mount(){
 const onboarding=$('onboarding');
 if(!onboarding||$('binch-first-visit'))return;
 const card=onboarding.querySelector('.onboard-card');
 if(!card)return;
 const section=document.createElement('section');
 section.id='binch-first-visit';
 section.setAttribute('aria-label','Présentation de La Binch');
 section.innerHTML='<div class="binch-welcome-kicker">COMPAGNON WOW FOREVER · SANS ADDON OBLIGATOIRE</div>'+
 '<h2>Prépare ta prochaine session</h2>'+
 '<p>Choisis ton personnage ci-dessous, puis note un objectif ou prépare une route locale. Aucun compte externe ni sauvegarde WoW n’est nécessaire pour commencer.</p>'+
 '<details><summary>Ce que tu peux faire dès maintenant</summary><div class="binch-welcome-steps"><div><strong>1. Choisir le personnage</strong><small>Race, classe, puis métiers facultatifs.</small></div><div><strong>2. Préparer une action</strong><small>Objectifs personnels, route et guides de progression.</small></div><div><strong>3. Importer plus tard</strong><small>GrimoireSync apporte un relevé de jeu, jamais un suivi en direct.</small></div></div><p>Les données restent sur cet appareil. La carte, les guides et la planification sont accessibles sans addon ; les quêtes importées ne sont pas inventées ni validées automatiquement.</p></details>';
 const step=$('step-0');if(step?.parentElement===card)card.insertBefore(section,step);else card.append(section);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})();