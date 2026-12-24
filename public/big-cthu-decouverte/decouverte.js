/* Découverte : stockage local dédié. Ne lit ni n'exporte les autres espaces Big Cthu. */
(function(){
'use strict';
const KEY='big-cthu-decouverte-v1';
const tools={
 agenda:{name:'Agenda',icon:'◷',intro:'Rendez-vous et dates importantes à retrouver au bon moment.',example:'Ex. Passer à la bibliothèque',label:'Rendez-vous ou événement',action:'Ajouter un événement',empty:'Aucun événement pour le moment. Ajoute une date à ne pas oublier.'},
 courses:{name:'Courses',icon:'☑',intro:'Prépare ta liste et coche les articles au fur et à mesure.',example:'Ex. Pommes',label:'Article',action:'Ajouter un article',empty:'Ta liste est vide. Ajoute le premier article dont tu as besoin.'},
 maison:{name:'Maison',icon:'⌂',intro:'Retrouve les petits travaux et les tâches à suivre, avec une date si utile.',example:'Ex. Ranger le balcon',label:'Tâche ou petit chantier',action:'Ajouter une tâche',empty:'Rien à suivre pour le moment. Note un premier projet.'}
};
const ids=Object.keys(tools),MAX=300,MAX_BYTES=250000;
const own=(o,k)=>Object.hasOwn(o,k),validTool=id=>ids.includes(id);
const exact=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>own(o,k));
function empty(){return {version:1,active:[],items:[]}}
function validDate(value){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
 const d=new Date(value+'T00:00:00Z');return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===value&&value>='1900-01-01'&&value<='2200-12-31';
}
function validItem(x){
 return exact(x,['id','tool','title','date','done'])&&typeof x.id==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(x.id)&&validTool(x.tool)&&typeof x.title==='string'&&x.title.trim()===x.title&&x.title.length>=1&&x.title.length<=160&&typeof x.done==='boolean'&&
 (x.tool==='courses'?x.date==='':x.tool==='agenda'?validDate(x.date):x.date===''||validDate(x.date));
}
function validState(s){
 return exact(s,['version','active','items'])&&s.version===1&&Array.isArray(s.active)&&s.active.length<=ids.length&&s.active.every(validTool)&&new Set(s.active).size===s.active.length&&Array.isArray(s.items)&&s.items.length<=MAX&&s.items.every(validItem)&&new Set(s.items.map(x=>x.id)).size===s.items.length;
}
function decode(raw){
 if(raw===null)return empty();
 if(typeof raw!=='string'||raw.length>MAX_BYTES)throw Error('Sauvegarde trop volumineuse.');
 const state=JSON.parse(raw);
 if(!validState(state))throw Error('Format de sauvegarde non reconnu.');
 return state;
}
function update(s,op){
 if(!validState(s))throw Error('Données locales illisibles.');
 if(op.kind==='activate'){
  const next={...s,active:[...op.active]};
  if(!next.active.length||!validState(next))throw Error('Choisis au moins un outil.');
  return next;
 }
 const current=s.items.find(x=>x.id===op.id);
 if(op.kind==='add'){
  if(s.items.length>=MAX||!validItem(op.item)||!s.active.includes(op.item.tool)||s.items.some(x=>x.id===op.item.id))throw Error('Impossible d’ajouter cet élément.');
  return {...s,items:[...s.items,op.item]};
 }
 if(!current||!s.active.includes(current.tool))throw Error('Élément indisponible.');
 if(op.kind==='remove')return {...s,items:s.items.filter(x=>x.id!==op.id)};
 if(op.kind==='toggle')return {...s,items:s.items.map(x=>x.id===op.id?{...x,done:!x.done}:x)};
 if(op.kind==='edit'){
  const item={...current,title:op.title,date:op.date};
  if(!validItem(item))throw Error('Vérifie le titre et la date.');
  return {...s,items:s.items.map(x=>x.id===op.id?item:x)};
 }
 throw Error('Action inconnue.');
}
function overview(s){
 return s.active.map(tool=>({tool,open:s.items.filter(x=>x.tool===tool&&!x.done),done:s.items.filter(x=>x.tool===tool&&x.done).length}));
}
function upcoming(s){
 return s.items.filter(x=>s.active.includes(x.tool)&&!x.done&&x.date).slice().sort((a,b)=>a.date.localeCompare(b.date)||a.title.localeCompare(b.title,'fr')).slice(0,12);
}
if(typeof document==='undefined'){module.exports={KEY,empty,validDate,validState,decode,update,overview,upcoming};return;}
const $=id=>document.getElementById(id);
let raw=null,state=empty(),blocked=false,current='',editing=null,pendingImport=null,filter='open';
function status(message){$('status').textContent=message}
function reload(){
 try{raw=localStorage.getItem(KEY);state=decode(raw);blocked=false;}
 catch{blocked=true;status('Stockage local inaccessible ou illisible. Rien ne sera écrasé.')}
}
function commit(next){
 if(blocked)return false;
 try{
  if(!validState(next)||localStorage.getItem(KEY)!==raw)throw Error('L’espace a changé dans un autre onglet. Recharge la page avant de continuer.');
  const value=JSON.stringify(next);localStorage.setItem(KEY,value);
  if(localStorage.getItem(KEY)!==value)throw Error('L’enregistrement n’a pas été confirmé.');
  raw=value;state=next;return true;
 }catch(e){status(e.message||'Impossible d’enregistrer. Aucune modification confirmée.');return false;}
}
function act(op,message){
 try{if(!commit(update(state,op)))return false;render(false);status(message);return true;}
 catch(e){status(e.message);return false;}
}
function el(tag,text,cls){const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(cls)node.className=cls;return node;}
function link(to,text,cls='secondary'){const a=el('a',text,cls);a.href='#'+to;return a;}
function button(text,handler,label){const b=el('button',text);b.type='button';b.onclick=handler;if(label)b.setAttribute('aria-label',label);return b;}
const plural=(n,one,many)=>n+' '+(n===1?one:many);
function formatDate(value){return new Date(value+'T12:00:00').toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'});}
function safeGo(target){if(location.hash==='#'+target){render(true)}else location.hash=target;}
function route(){
 const requested=location.hash.slice(1);
 if(requested==='data'||requested==='catalogue')return requested;
 if(!state.active.length)return 'welcome';
 if(validTool(requested)&&state.active.includes(requested))return requested;
 return 'cockpit';
}
function renderNav(view){
 const dock=$('dock');dock.hidden=!state.active.length;
 dock.replaceChildren();
 for(const [id,name,icon] of [['cockpit','Cockpit','⌂'],...state.active.map(id=>[id,tools[id].name,tools[id].icon]),['catalogue','Outils','＋']]){
  const a=link(id,'','');a.append(el('span',icon),el('b',name));if(view===id)a.setAttribute('aria-current','page');dock.append(a);
 }
}
function renderCatalogue(){
 const choices=$('choices');choices.replaceChildren();
 for(const id of ids){
  const info=tools[id],label=el('label',undefined,'choice'),input=el('input');input.type='checkbox';input.name='tool';input.value=id;input.checked=state.active.includes(id);
  const copy=el('div');copy.append(el('span',info.icon,'tool-icon'),el('strong',info.name),el('small',info.intro));label.append(input,copy);choices.append(label);
 }
 $('cancel-selection').hidden=!state.active.length;
 const refresh=()=>{$('activate').disabled=blocked||!choices.querySelector('input:checked')};
 choices.onchange=refresh;refresh();
}
function renderCockpit(){
 const modules=$('modules');modules.replaceChildren();
 const summary=overview(state);$('summary').textContent=plural(state.active.length,'outil actif','outils actifs')+' · '+plural(summary.reduce((n,x)=>n+x.open.length,0),'élément à faire','éléments à faire');
 for(const item of summary){
  const info=tools[item.tool],card=el('article',undefined,'module-card');
  card.append(el('span',info.icon,'tool-icon'),el('h2',info.name),el('p',info.intro),el('strong',item.open.length+' à faire · '+plural(item.done,'terminé','terminés')));
  if(item.open.length)card.append(el('small',item.open[0].title));
  card.append(link(item.tool,item.open.length?'Ouvrir '+info.name:'Commencer · '+info.name,'primary'));modules.append(card);
 }
 const next=$('next-list');next.replaceChildren();
 const entries=upcoming(state);
 $('next-description').textContent=entries.length?'Dates des outils actifs, échéances passées incluses · aucun rappel automatique.':'Ajoute un événement ou une échéance dans tes outils pour les voir ici.';
 for(const item of entries){
  const li=el('li'),text=el('div',undefined,'item-label');text.append(el('strong',item.title),el('small',formatDate(item.date)+' · '+tools[item.tool].name));li.append(text,link(item.tool,'Ouvrir'));next.append(li);
 }
}
function resetForm(id){
 editing=null;$('item-title').value='';$('item-date').value='';$('form-heading').textContent=tools[id].action;$('save-item').textContent='Ajouter';$('cancel-edit').hidden=true;
}
function renderTool(id,changed){
 const info=tools[id];if(changed){filter='open';$('filter').value=filter;resetForm(id)}
 $('tool-eyebrow').textContent='MES OUTILS';$('tool-title').textContent=info.name;$('tool-intro').textContent=info.intro;
 $('title-label').textContent=info.label;$('item-title').placeholder=info.example;
 $('date-field').hidden=id==='courses';$('item-date').required=id==='agenda';
 $('date-field').querySelector('label').textContent=id==='agenda'?'Date':'Date (facultative)';
 $('save-item').disabled=blocked;
 const entries=state.items.filter(x=>x.tool===id),shown=entries.filter(x=>filter==='all'||(filter==='done'?x.done:!x.done));
 if(id==='agenda')shown.sort((a,b)=>a.date.localeCompare(b.date)||a.title.localeCompare(b.title,'fr'));
 $('list-count').textContent=entries.filter(x=>!x.done).length+' à faire · '+plural(entries.filter(x=>x.done).length,'terminé','terminés');
 const list=$('items');list.replaceChildren();
 if(!shown.length){const li=el('li',entries.length?'Aucun élément dans cette vue.':info.empty);list.append(li);}
 for(const item of shown){
  const li=el('li',undefined,item.done?'item-done':'');li.dataset.item=item.id;
  const check=button(item.done?'✓':'○',()=>act({kind:'toggle',id:item.id},item.done?'Élément rouvert.':'Élément terminé.'),(item.done?'Rouvrir ':'Terminer ')+item.title);check.className='check';check.setAttribute('aria-pressed',String(item.done));
  const copy=el('div',undefined,'item-label');copy.append(el('strong',item.title));if(item.date)copy.append(el('small',formatDate(item.date)));
  const controls=el('div',undefined,'item-controls');
  const edit=button('Modifier',()=>{
   editing=item.id;$('item-title').value=item.title;$('item-date').value=item.date;$('form-heading').textContent='Modifier';$('save-item').textContent='Enregistrer';$('cancel-edit').hidden=false;$('item-title').focus();
  },'Modifier '+item.title);
  const remove=button('Supprimer',()=>{if(confirm('Supprimer cet élément de ton espace d’essai ?')){if(editing===item.id)resetForm(id);act({kind:'remove',id:item.id},'Élément supprimé.')}},'Supprimer '+item.title);
  for(const b of [check,edit,remove])b.disabled=blocked;
  controls.append(edit,remove);li.append(check,copy,controls);list.append(li);
 }
}
function render(focus){
 const view=route(),changed=view!==current;current=view;
 for(const section of ['welcome','catalogue','cockpit','tool','data'])$(section).hidden=section!==(validTool(view)?'tool':view);
 if(view==='cockpit')renderCockpit();else if(view==='catalogue')renderCatalogue();else if(validTool(view))renderTool(view,changed);
 renderNav(view);
 $('data-link').hidden=view==='data';$('export').disabled=blocked;$('restore').disabled=blocked||!pendingImport;
 if(focus){const title=$(validTool(view)?'tool-title':view+'-title');title?.focus({preventScroll:true});window.scrollTo({top:0,behavior:'instant'});}
}
$('discover').onclick=()=>safeGo('catalogue');
$('selection').onsubmit=e=>{
 e.preventDefault();const active=[...$('choices').querySelectorAll('input:checked')].map(e=>e.value);
 if(act({kind:'activate',active},'Tes outils sont prêts.'))safeGo('cockpit');
};
$('item-form').onsubmit=e=>{
 e.preventDefault();if(!validTool(current))return;
 const title=$('item-title').value.trim(),date=current==='courses'?'':$('item-date').value;
 const id=editing||((globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2)));
 const op=editing?{kind:'edit',id,title,date}:{kind:'add',item:{id,tool:current,title,date,done:false}};
 if(act(op,editing?'Modification enregistrée.':'Élément ajouté.')){resetForm(current);$('item-title').focus();}
};
$('cancel-edit').onclick=()=>{if(validTool(current))resetForm(current)};
$('filter').onchange=e=>{filter=e.target.value;render(false)};
$('export').onclick=()=>{
 if(blocked)return;const data=JSON.stringify(state,null,2);const url=URL.createObjectURL(new Blob([data],{type:'application/json'}));const a=el('a');a.href=url;a.download='big-cthu-mon-espace.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);status('Sauvegarde préparée. Conserve-la dans un endroit privé.');
};
$('import-file').onchange=async e=>{
 const file=e.target.files[0];pendingImport=null;$('restore').disabled=true;$('import-info').textContent='';
 if(!file)return;
 try{if(file.size>MAX_BYTES)throw Error('Fichier trop volumineux.');const text=await file.text();if($('import-file').files[0]!==file)return;const next=decode(text);if(!next.active.length&&next.items.length)throw Error('Espace incomplet.');pendingImport=next;$('import-info').textContent=next.active.length+' outil(s), '+next.items.length+' élément(s) dans cette sauvegarde.';$('restore').disabled=blocked;}
 catch(e){if($('import-file').files[0]!==file)return;$('import-info').textContent='Fichier refusé : '+e.message;}
};
$('restore').onclick=()=>{
 if(!pendingImport||blocked||!confirm('Remplacer uniquement le contenu de cet espace d’essai local ?'))return;
 if(commit(pendingImport)){pendingImport=null;$('import-file').value='';$('import-info').textContent='Sauvegarde restaurée.';render(false);status('Sauvegarde restaurée.');}
};
window.addEventListener('hashchange',()=>{status('');render(true)});
window.addEventListener('storage',e=>{if(e.key!==KEY&&e.key!==null)return;status('Ton espace a été modifié dans un autre onglet. Recharge la page avant de modifier.');blocked=true;render(false);});
reload();render(false);
})();
