/* A scoped detail sheet for objectives without an existing dedicated guide. */
(() => {
'use strict';
const byId=id=>document.getElementById(id);
function source(value){
 try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password?u.href:''}catch{return ''}
}
function focus(el){
 if(!el)return false;
 for(let p=el.parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;
 el.tabIndex=-1;el.focus({preventScroll:true});el.scrollIntoView({block:'start',behavior:'instant'});return true;
}
function show(item,open){
 let dialog=byId('binch-objective-detail');
 if(!dialog){
  dialog=document.createElement('dialog');dialog.id='binch-objective-detail';dialog.setAttribute('aria-labelledby','binch-detail-title');
  dialog.innerHTML='<form method="dialog"><button class="btn" aria-label="Fermer la fiche">Fermer ×</button></form><p id="binch-detail-meta"></p><h2 id="binch-detail-title"></h2><p id="binch-detail-body"></p><div class="binch-detail-links"></div>';
  document.body.append(dialog);
 }
 byId('binch-detail-title').textContent=item.title||'Objectif';
 byId('binch-detail-meta').textContent=[item.category,item.requirement||(item.level>1?'Niveau '+item.level:''),item.zone].filter(Boolean).join(' · ');
 byId('binch-detail-body').textContent=item.description||'Consulte la rubrique associée pour préparer cette étape.';
 const root=dialog.querySelector('.binch-detail-links');root.replaceChildren();
 const href=source(item.source);
 if(href){const a=document.createElement('a');a.textContent='Consulter la source ↗';a.href=href;a.target='_blank';a.rel='noopener noreferrer';root.append(a)}
 if(open){const b=document.createElement('button');b.type='button';b.className='btn';b.textContent=item.openLabel||'Ouvrir la rubrique';b.onclick=()=>{dialog.close();open()};root.append(b)}
 if(!dialog.open)dialog.showModal();
}
window.BinchObjectiveDetails={focus,show};
})();
