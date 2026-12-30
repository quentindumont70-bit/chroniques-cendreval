/* Shared local-only navigation. Reads one existing preference; never writes storage. */
(function(root){'use strict';
 const VIEW='big-cthu-cockpit-view-v1',PAGES=['home','agenda','maison','capture'];
 function mode(storage){try{return JSON.parse(storage.getItem(VIEW))==='full'?'full':'local'}catch{return 'local'}}
 function items(page){if(!PAGES.includes(page))return [];const home=page==='home'?'':'./index.html';return [['home','Accueil',home+'#haut'],['todo','To-do',home+'#priorities'],['tools','Outils',home+'#catalogue'],['capture','Capture',page==='capture'?'#cthu-shell-top':'./capture.html']]}
 function active(page,hash=''){if(page==='capture')return 'capture';if(page==='agenda'||page==='maison')return 'tools';if(page!=='home')return null;let id='';try{id=decodeURIComponent(hash.slice(1))}catch{}if(['priorities','activePulse','dailyNow','quickPriority','localPriorityCycle'].includes(id)||id.startsWith('priority-'))return 'todo';if(['activePulse','radar','nextSession','cthu-local-tools','localPriorityCycle','quickPriority','dailyNow','routineHost'].includes(id)||id.startsWith('session='))return null;if(['catalogue','localTentacles','modules','favoriteSettings'].includes(id))return 'tools';return 'home'}
 const api={mode,items,active};if(typeof module!=='undefined'&&module.exports){module.exports=api;return}
 const $=id=>document.getElementById(id);
 function mount(){const page=document.body?.dataset?.cthuShellPage;if(!PAGES.includes(page))return;const home=page==='home';let navs=home?[$('cockpitLocalTopnav'),$('cockpitLocalDock')]:[$('cthuModuleNav')];navs=navs.filter(Boolean);if(!navs.length)return;
  for(const nav of navs){nav.replaceChildren();for(const [id,title,href] of items(page)){const a=document.createElement('a');a.textContent=title;a.href=href;a.dataset.destination=id;nav.append(a)}}
  function refresh(){let local=true;try{local=mode(root.localStorage)==='local'}catch{};const current=active(page,location.hash);for(const nav of navs){if(!home)nav.hidden=!local;for(const link of nav.querySelectorAll('a')){if(local&&link.dataset.destination===current)link.setAttribute('aria-current',page==='capture'?'page':'location');else link.removeAttribute('aria-current')}}document.body.dataset.cthuShellMode=local?'local':'full'}
  refresh();document.addEventListener('bigcthu:local-view',refresh);window.addEventListener('hashchange',refresh);window.addEventListener('pageshow',refresh);window.addEventListener('storage',e=>{if(e.key===VIEW||e.key===null)refresh()});
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})(typeof window==='undefined'?globalThis:window);
