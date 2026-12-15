/* La Binch — une hauteur stable pendant le défilement.
   Le menu compact de bureau ne change qu'au seuil de largeur, jamais à la molette. */
(()=>{'use strict';
function mount(){
 const nav=document.querySelector('#app nav.nav');
 if(!nav||nav.dataset.binchScrollLayout==='stable')return;
 nav.dataset.binchScrollLayout='stable';
 const desktop=window.matchMedia('(min-width: 751px)');
 const layout=()=>{
  nav.classList.toggle('binch-nav-condensed',desktop.matches);
  nav.dataset.scrollMode=desktop.matches?'compact':'full';
 };
 layout();
 desktop.addEventListener('change',layout);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();
