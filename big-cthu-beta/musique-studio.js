/* V130 : Studio orienté prochaine action. Réutilise le journal Passions, sans nouvelle base. */
(function(){
'use strict';
const KEY='big-cthu-v2-passions-v1',LIMIT=1500,PAGE=20;
const MODES=['nutrition','muscu','escalade','musique','gaming'];
const STATUS=['planned','active','done'];
const $=id=>document.getElementById(id);
const valid=x=>!!x&&typeof x.id==='string'&&x.id.length>0&&x.id.length<=120&&
 MODES.includes(x.mode)&&typeof x.title==='string'&&x.title.trim().length>0&&x.title.length<=140&&
 typeof x.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x.date)&&
 typeof x.metric==='string'&&x.metric.length<=60&&
 typeof x.note==='string'&&x.note.length<=1200&&STATUS.includes(x.status);
let blocked=false,rows=[],pageSize=PAGE,view='open',viewSearch='',draft=null;
const VIEWS=['open','active','planned','done','all'];
function draftGuard(){if(!draft)return false;notice('Enregistre ou annule les modifications avant de changer de vue.',true);draft.input.focus();return true}
function changeView(next){view=VIEWS.includes(next)?next:'open';const control=$('studio-view');if(control)control.value=view;pageSize=PAGE}
function openLink(){const item=rows.find(x=>x.mode==='musique'&&x.id===linkedProjectId());if(item)changeView(item.status==='done'?'done':'open')}
function read(){
 try{
  const raw=localStorage.getItem(KEY);
  if(raw===null)return [];
  const data=JSON.parse(raw);
  if(!Array.isArray(data)||data.length>LIMIT||!data.every(valid)||
   new Set(data.map(x=>x.id)).size!==data.length)throw Error('Invalid existing passions');
  return data;
 }catch(e){blocked=true;notice('Atelier existant illisible ou stockage indisponible : aucune modification autorisée.',true);return null}
}
function notice(message,error=false){
 const el=$('studio-status');if(el){el.textContent=message;el.dataset.error=error?'true':'false'}
}
function persist(next){
 if(blocked){notice('Données protégées : aucune modification enregistrée.',true);return false}
 try{
  const json=JSON.stringify(next);
  localStorage.setItem(KEY,json);
  if(localStorage.getItem(KEY)!==json)throw Error('Write not confirmed');
  rows=next;notice('Enregistré localement dans ton atelier.');
  return true;
 }catch(e){notice('Sauvegarde indisponible : conserve cette page et vérifie ton stockage.',true);return false}
}
function currentData(){
 const loaded=read();
 if(loaded===null)return null;
 return loaded;
}
function today(){
 const d=new Date();
 return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
}
function element(tag,css,text){
 const x=document.createElement(tag);if(css)x.className=css;
 if(text!==undefined)x.textContent=text;return x;
}
const searchText=value=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/œ/g,'oe').replace(/æ/g,'ae');
function linkedProjectId(){
 const hash=typeof location!=='undefined'&&typeof location.hash==='string'?location.hash:'';
 if(!hash.startsWith('#studio='))return '';
 try{return decodeURIComponent(hash.slice(8))}catch{return ''}
}
function resumeCandidate(entries){
 return entries.filter(x=>x.mode==='musique'&&x.status!=='done').sort((a,b)=>
  (a.status==='active'?0:1)-(b.status==='active'?0:1)||b.date.localeCompare(a.date))[0];
}
function renderResume(entries){
 const panel=$('studio-resume'),item=resumeCandidate(entries);
 if(!panel)return;
 panel.hidden=!item;
 if(!item)return;
 $('studio-resume-title').textContent=item.title;
 $('studio-resume-note').textContent=item.note||'Aucune prochaine action renseignée.';
 $('studio-resume-button').textContent=item.status==='planned'?'Ouvrir le prochain projet':'Reprendre ce projet';
}
function render(jumpToLink=true,alreadyVisible=null){
 const host=$('studio-list');if(!host)return;
 if(!alreadyVisible)host.replaceChildren();
 const all=rows.filter(x=>x.mode==='musique');
 renderResume(all);
 const projects=all.filter(x=>view==='all'||(view==='open'?x.status!=='done':x.status===view))
  .sort((a,b)=>['active','planned','done'].indexOf(a.status)-['active','planned','done'].indexOf(b.status)||b.date.localeCompare(a.date));
 const archive=$('studio-archive-count');if(archive){const completed=all.filter(x=>x.status==='done').length;archive.textContent=completed+' terminé(s) conservé(s). Terminé dans Studio ne signifie pas publié sur YouTube ou Suno.'}
 const words=searchText(viewSearch).trim().split(/\s+/).filter(Boolean);
 const current=words.length?projects.filter(x=>{
  const hay=searchText(x.title+' '+x.note+' '+x.metric);
  return words.every(w=>hay.includes(w));
 }):projects;
 const count=$('studio-count');if(count){const active=current.filter(x=>x.status==='active').length;count.textContent=words.length?current.length+' / '+projects.length+' projets':view==='open'?(active?active+' en cours · '+(current.length-active)+' à démarrer':current.length+' piste(s) à démarrer'):current.length+' projet(s)'}
 if(!current.length){host.append(element('p','muted',words.length?'Aucun projet trouvé. Efface ou change la recherche pour revoir tes projets.':view==='done'?'Aucune archive pour le moment.':view==='open'?'Aucun projet en cours : une idée suffit pour commencer.':'Aucun projet dans cette vue.'));return}
 const linkedId=words.length?'':linkedProjectId();
 const visible=current.slice(0,pageSize),linked=current.find(x=>x.id===linkedId);
 if(linked&&!visible.includes(linked))visible.unshift(linked);
 for(const item of visible){
  if(alreadyVisible?.has(item.id))continue;
  const card=element('article','project'),name=element('strong','',item.title),date=element('small','',item.date+' · '+(item.status==='active'?'En cours':item.status==='done'?'Terminé dans Studio':'À démarrer'));
  card.id='studio-'+item.id;card.tabIndex=-1;
  card.append(name,date);
  if(item.note)card.append(element('p','',item.note));
  const actions=element('div','project-actions');
  if(item.status==='done'){
   const reopen=element('button','','Réouvrir');
   reopen.type='button';reopen.setAttribute('aria-label','Réouvrir le projet '+item.title);
   reopen.addEventListener('click',()=>{
    if(draftGuard()||!confirm('Réouvrir « '+item.title+' » dans Studio ?'))return;
    const loaded=currentData();if(!loaded)return;
    const target=loaded.find(x=>x.id===item.id&&x.mode==='musique');
    if(!target||target.status!=='done'){rows=loaded;render(false);notice('Ce projet a changé ailleurs : liste actualisée.',true);return}
    if(persist(loaded.map(x=>x.id===item.id?{...x,status:'active'}:x))){render(false);notice('Projet réouvert : retrouve-le dans En cours.')}
   });
   const link=element('a','','Historique');link.href='./passions.html#musique';
   actions.append(reopen,link);card.append(actions);host.append(card);continue;
  }
  const done=element('button','','✓ Terminé');done.type='button';
  done.setAttribute('aria-label','Terminer le projet '+item.title);
  done.addEventListener('click',()=>{
   if(draftGuard()||!confirm('Marquer « '+item.title+' » comme terminé ?'))return;
   const loaded=currentData();if(!loaded)return;
   const target=loaded.find(x=>x.id===item.id&&x.mode==='musique');
   if(!target||target.status==='done'){rows=loaded;render();notice('Projet déjà modifié ailleurs : liste actualisée.',true);return}
   if(persist(loaded.map(x=>x.id===item.id?{...x,status:'done'}:x)))render();
  });
  const edit=element('button','','Modifier titre ou action');edit.type='button';
  edit.setAttribute('aria-label','Modifier le titre ou la prochaine action de '+item.title);
  edit.addEventListener('click',()=>{
   if(draftGuard()||card.querySelector('.studio-edit'))return;
   const form=element('form','studio-edit');
   const label=element('label','','Prochaine action pour '+item.title);
   const input=element('textarea','studio-edit-input');
   input.maxLength=1200;input.value=item.note||'';
   label.append(input);form.append(label);
   const titleLabel=element('label','','Titre du projet');const titleInput=element('input','studio-edit-title');titleInput.type='text';titleInput.maxLength=140;titleInput.required=true;titleInput.value=item.title;titleLabel.append(titleInput);form.append(titleLabel);
   const controls=element('div','project-actions');
   const save=element('button','','Enregistrer');save.type='submit';
   const cancel=element('button','','Annuler');cancel.type='button';
   cancel.addEventListener('click',()=>{draft=null;card.removeChild(form);const loaded=read();if(loaded!==null){rows=loaded;render(false);$('studio-'+item.id)?.focus()}else edit.focus()});
   controls.append(save,cancel);form.append(controls);
   form.addEventListener('submit',event=>{
    event.preventDefault();
    const note=input.value.trim(),title=titleInput.value.trim();
    if(!title||title.length>140||note.length>1200){notice('Vérifie le titre (140 caractères) et la prochaine action (1200 caractères).',true);return}
    const loaded=currentData();if(!loaded)return;
    const target=loaded.find(x=>x.id===item.id&&x.mode==='musique');
    if(!target||target.status!==item.status||target.note!==item.note||target.title!==item.title){notice('Ce projet a changé ailleurs. Ton brouillon est conservé ici ; copie-le si nécessaire puis annule et rouvre le projet.',true);return}
    if(title===target.title&&note===target.note){draft=null;rows=loaded;render(false);notice('Aucun changement à enregistrer.');$('studio-'+item.id)?.focus();return}
    const next=loaded.map(x=>x.id===item.id?{...x,title,note,date:today()}:x);
    if(persist(next)){draft=null;render();$('studio-'+item.id)?.focus()}
   });
   draft={id:item.id,input};card.append(form);input.focus();
  });
  const link=element('a','','Historique');link.href='./passions.html#musique';
  if(item.status==='planned'){
   const start=element('button','','Démarrer');start.type='button';
   start.setAttribute('aria-label','Démarrer le projet '+item.title);
   start.addEventListener('click',()=>{
    if(draftGuard())return;
    const loaded=currentData();if(!loaded)return;
    const target=loaded.find(x=>x.id===item.id&&x.mode==='musique');
    if(!target||target.status!=='planned'){rows=loaded;render(false);notice('Ce projet a changé ailleurs : liste actualisée.',true);return}
    if(persist(loaded.map(x=>x.id===item.id?{...x,status:'active'}:x))){
     render(false);$('studio-'+item.id)?.focus();notice('Projet passé en cours.',false);
    }
   });
   actions.append(start);
  }
  actions.append(done,edit,link);card.append(actions);host.append(card);
 }
 const remaining=current.length-visible.length;
 if(remaining>0){
  const next=element('button','primary studio-more','Afficher '+Math.min(PAGE,remaining)+' projet'+(Math.min(PAGE,remaining)>1?'s':'')+' de plus');
  next.type='button';
  next.setAttribute('aria-controls','studio-list');
  next.addEventListener('click',()=>{
   const firstNew=current.slice(pageSize,pageSize+PAGE).find(x=>!visible.includes(x));
   pageSize+=PAGE;
   // Keep the existing cards and any draft fields they contain.
   host.removeChild(next);
   render(false,new Set(visible.map(item=>item.id)));
   if(firstNew)$('studio-'+firstNew.id)?.focus();
  });
  host.append(next);
 }
 const target=linked?$('studio-'+linked.id):null;
 if(target)target.classList.add('is-deep-linked');
 if(target&&jumpToLink&&typeof target.scrollIntoView==='function'){
  const jump=()=>target.scrollIntoView({block:'center',behavior:'auto'});
  if(typeof requestAnimationFrame==='function')requestAnimationFrame(jump);else jump();
 }
}
function setup(){
 const form=$('studio-form');if(!form)return;
 const initial=read();if(initial!==null)rows=initial;
 openLink();render();
 form.addEventListener('submit',event=>{
  event.preventDefault();
  if(draftGuard())return;
  if(blocked){notice('Sauvegarde bloquée pour protéger tes entrées existantes.',true);return}
  const title=$('studio-title').value.trim(),next=$('studio-next').value.trim();
  if(!title||!next||title.length>140||next.length>1200)return;
  const loaded=currentData();if(!loaded)return;
  if(loaded.length>=LIMIT){notice('Atelier plein : 1500 entrées maximum.',true);return}
  const item={id:'studio-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,12),mode:'musique',title,date:today(),metric:'',note:next,status:'active'};
  if(!valid(item)){notice('Projet invalide, aucune entrée ajoutée.',true);return}
  if(persist([...loaded,item])){$('studio-title').value='';$('studio-next').value='';render();$('studio-title').focus()}
 });
 window.addEventListener('storage',event=>{if(event.key===KEY){blocked=false;if(draft){notice('Une autre page a changé l’atelier. Ton brouillon reste ici.',true);return}const loaded=read();if(loaded!==null)rows=loaded;render()}});
 const search=$('studio-search'),control=$('studio-view');
 $('studio-resume-button')?.addEventListener('click',()=>{
  if(draftGuard())return;
  const loaded=currentData();if(loaded===null)return;
  rows=loaded;
  const item=resumeCandidate(rows);
  if(!item){render(false);return}
  if(search)search.value='';
  viewSearch='';changeView('open');render(false);
  const target=$('studio-'+item.id);
  target?.scrollIntoView?.({block:'center',behavior:'auto'});
  target?.focus();
 });
 search?.addEventListener('input',()=>{if(draftGuard()){search.value=viewSearch;return}viewSearch=search.value;pageSize=PAGE;render(false)});
 control?.addEventListener('change',()=>{if(draftGuard()){control.value=view;return}changeView(control.value);render(false)});
 window.addEventListener('hashchange',()=>{if(draftGuard())return;if(search)search.value='';viewSearch='';openLink();pageSize=PAGE;render()});
 window.addEventListener('pageshow',()=>{if(!blocked&&!draft){const loaded=read();if(loaded!==null)rows=loaded;render()}});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',setup,{once:true});else setup();
})();
