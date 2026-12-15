(()=>{'use strict';
function mount(){
 const nav=document.querySelector('#app nav.nav');
 if(!nav||nav.dataset.binchLayout==='menu')return;
 nav.classList.remove('binch-nav-condensed');
 nav.dataset.binchLayout='menu';
 const more=document.createElement('button');
 more.type='button';more.id='binch-nav-more';more.textContent='Tout';
 more.setAttribute('aria-expanded','false');
 more.setAttribute('aria-label','Afficher tous les onglets');
 nav.append(more);
 const pins=new Set(['hub','progression','metiers']);
 const sync=()=>{
   let selection='';
   for(const node of nav.querySelectorAll('button[data-page]')){
     const extra=!pins.has(node.dataset.page);
     node.toggleAttribute('data-binch-extra',extra);
     if(extra&&node.classList.contains('active'))selection=node.textContent.trim();
   }
   more.toggleAttribute('data-active-extra',Boolean(selection));
   if(selection)more.title='Onglet ouvert : '+selection;else more.removeAttribute('title');
 };
 const toggle=open=>{
   nav.dataset.binchOpen=String(open);
   more.textContent=open?'Réduire':'Tout';
   more.setAttribute('aria-expanded',String(open));
   more.setAttribute('aria-label',open?'Réduire les onglets':'Afficher tous les onglets');
 };
 toggle(false);sync();
 more.addEventListener('click',()=>toggle(nav.dataset.binchOpen!=='true'));
 nav.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.dataset.binchOpen==='true'){
   e.preventDefault();toggle(false);more.focus();
 }});
 nav.addEventListener('click',e=>{
   const button=e.target.closest('button[data-page]');
   if(!button||nav.dataset.binchOpen!=='true')return;
   const focused=document.activeElement===button;
   toggle(false);
   if(focused&&button.hasAttribute('data-binch-extra'))more.focus({preventScroll:true});
 });
 new MutationObserver(sync).observe(nav,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();
