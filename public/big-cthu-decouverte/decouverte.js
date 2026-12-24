/* Découverte : stockage local dédié. Ne lit ni n'exporte les autres espaces Big Cthu. */
(function(){
'use strict';
const KEY='big-cthu-decouverte-v1';
const tools={
 agenda:{name:'Agenda',icon:'◷',intro:'Rendez-vous et dates importantes à retrouver au bon moment.',example:'Ex. Passer à la bibliothèque',label:'Rendez-vous ou événement',action:'Ajouter un événement',empty:'Aucun événement pour le moment. Ajoute une date à ne pas oublier.'},
 courses:{name:'Courses',icon:'☑',intro:'Prépare ta liste et coche les articles au fur et à mesure.',example:'Ex. Pommes',label:'Article',action:'Ajouter un article',empty:'Ta liste est vide. Ajoute le premier article dont tu as besoin.'},
 maison:{name:'Maison',icon:'⌂',intro:'Retrouve les petits travaux et les tâches à suivre, avec une date si utile.',example:'Ex. Ranger le balcon',label:'Tâche ou petit chantier',action:'Ajouter une tâche',empty:'Rien à suivre pour le moment. Note un premier projet.'}
};
const ids=Object.keys(tools),MAX=300,MAX_FOLLOWUPS=50,MAX_BYTES=400000;
const validId=id=>typeof id==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(id);
const validText=(v,max=160)=>typeof v==='string'&&v.trim()===v&&v.length>=1&&v.length<=max;
const own=(o,k)=>Object.hasOwn(o,k),validTool=id=>ids.includes(id);
const exact=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>own(o,k));
function empty(){return {version:1,active:[],items:[]}}
function validDate(value){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
 const d=new Date(value+'T00:00:00Z');return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===value&&value>='1900-01-01'&&value<='2200-12-31';
}
function validItem(x){
 return exact(x,['id','tool','title','date','done'])&&validId(x.id)&&validTool(x.tool)&&validText(x.title)&&typeof x.done==='boolean'&&
 (x.tool==='courses'?x.date==='':x.tool==='agenda'?validDate(x.date):x.date===''||validDate(x.date));
}
function validReply(reply){
 return exact(reply,['id','label','receivedAt','remindedAt'])&&validId(reply.id)&&validText(reply.label,100)&&
  (reply.receivedAt===''||validDate(reply.receivedAt))&&(reply.remindedAt===''||validDate(reply.remindedAt));
}
function validFollowup(f){
 return exact(f,['taskId','action','replies'])&&validId(f.taskId)&&exact(f.action,['title','done'])&&
  validText(f.action.title)&&typeof f.action.done==='boolean'&&Array.isArray(f.replies)&&
  f.replies.length>=1&&f.replies.length<=2&&[...f.replies].every(validReply)&&
  new Set(f.replies.map(r=>r.id)).size===f.replies.length&&
  new Set(f.replies.map(r=>r.label.toLocaleLowerCase('fr'))).size===f.replies.length;
}
const followupFor=(s,id)=>s.version===2?s.followups.find(f=>f.taskId===id):null;
const followupReady=f=>!!f&&f.action.done&&f.replies.every(r=>!!r.receivedAt);
function followupNext(f){
 if(!f)return null;
 const waiting=f.replies.filter(r=>!r.receivedAt);
 if(!f.action.done)return {kind:'action',title:f.action.title,waiting};
 if(waiting.length)return {kind:'waiting',title:waiting.map(r=>r.label).join(' · '),waiting};
 return {kind:'ready',title:'Prêt à clôturer',waiting:[]};
}
function validState(s){
 if(!s||!(s.version===1?exact(s,['version','active','items']):s.version===2&&exact(s,['version','active','items','followups'])))return false;
 if(!Array.isArray(s.active)||s.active.length>ids.length||![...s.active].every(validTool)||new Set(s.active).size!==s.active.length||
   !Array.isArray(s.items)||s.items.length>MAX||![...s.items].every(validItem)||new Set(s.items.map(x=>x.id)).size!==s.items.length)return false;
 if(s.version===1)return true;
 return Array.isArray(s.followups)&&s.followups.length<=MAX_FOLLOWUPS&&[...s.followups].every(f=>{
  if(!validFollowup(f))return false;
  const item=s.items.find(x=>x.id===f.taskId);
  return item?.tool==='maison'&&(!item.done||followupReady(f));
 })&&new Set(s.followups.map(f=>f.taskId)).size===s.followups.length;
}
function decode(raw){
 if(raw===null)return empty();
 if(typeof raw!=='string'||new TextEncoder().encode(raw).length>MAX_BYTES)throw Error('Sauvegarde trop volumineuse.');
 const state=JSON.parse(raw);
 if(!validState(state))throw Error('Format de sauvegarde non reconnu.');
 return state;
}
function legacyExport(s){
 if(!validState(s))throw Error('Données locales illisibles.');
 return {version:1,active:s.active,items:s.items};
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
 const f=followupFor(s,op.id);
 if(op.kind==='track'){
  if(current.tool!=='maison'||current.done||f||(s.followups||[]).length>=MAX_FOLLOWUPS||!validFollowup(op.followup)||
    op.followup.taskId!==current.id||op.followup.action.done||op.followup.replies.some(r=>r.receivedAt||r.remindedAt))throw Error('Vérifie l’action et les réponses distinctes à suivre.');
  return {...s,version:2,followups:[...(s.followups||[]),op.followup]};
 }
 if(op.kind==='untrack'){if(!f)throw Error('Suivi indisponible.');return {...s,followups:s.followups.filter(x=>x.taskId!==current.id)};}
 if(['follow-action','follow-remind','follow-receive','follow-reopen'].includes(op.kind)){
  if(!f||current.done)throw Error('Rouvre la démarche avant de la modifier.');
  let next;
  if(op.kind==='follow-action')next={...f,action:{...f.action,done:!f.action.done}};
  else{
   const reply=f.replies.find(r=>r.id===op.replyId);
   if(!reply)throw Error('Réponse indisponible.');
   if(op.kind==='follow-reopen'){if(!reply.receivedAt)throw Error('Réponse déjà en attente.');next={...f,replies:f.replies.map(r=>r.id===reply.id?{...r,receivedAt:''}:r)};}
   else{
    if(reply.receivedAt||!validDate(op.date))throw Error('Réponse déjà reçue ou date invalide.');
    const field=op.kind==='follow-remind'?'remindedAt':'receivedAt';
    next={...f,replies:f.replies.map(r=>r.id===reply.id?{...r,[field]:op.date}:r)};
   }
  }
  return {...s,followups:s.followups.map(x=>x.taskId===current.id?next:x)};
 }
 if(op.kind==='remove'){
  const next={...s,items:s.items.filter(x=>x.id!==op.id)};
  if(s.version===2)next.followups=s.followups.filter(x=>x.taskId!==op.id);
  return next;
 }
 if(op.kind==='toggle'){
  if(!current.done&&f&&!followupReady(f))throw Error('Termine l’action et reçois les réponses avant de clôturer.');
  return {...s,items:s.items.map(x=>x.id===op.id?{...x,done:!x.done}:x)};
 }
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
// Calendar keys follow the device's civil date, not UTC or elapsed hours.
// Stored date strings remain unchanged across DST and time-zone moves.
function localDate(date=new Date()){
 return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
}
function nextDate(date){
 if(!validDate(date))throw Error('Date invalide.');
 const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+1);return d.toISOString().slice(0,10);
}
function dailyDigest(s,today){
 if(!validState(s)||!validDate(today))throw Error('Données quotidiennes invalides.');
 const result={today:[],late:[],future:[],courses:[],undated:[],history:[]};
 for(const item of s.items){
  if(!s.active.includes(item.tool))continue;
  if(item.tool==='agenda'&&item.date<today){result.history.push(item);continue;}
  if(item.done)continue;
  const bucket=item.tool==='courses'?'courses':!item.date?'undated':item.date<today?'late':item.date===today?'today':'future';
  result[bucket].push(item);
 }
 const compare=(a,b)=>a.date.localeCompare(b.date)||a.title.localeCompare(b.title,'fr');
 for(const k of ['today','late','future'])result[k].sort(compare);
 result.history.sort((a,b)=>-compare(a,b));
 return result;
}
function upcoming(s){
 return s.items.filter(x=>s.active.includes(x.tool)&&!x.done&&x.date).slice().sort((a,b)=>a.date.localeCompare(b.date)||a.title.localeCompare(b.title,'fr')).slice(0,12);
}
if(typeof document==='undefined'){module.exports={KEY,empty,validDate,validState,decode,update,overview,upcoming,localDate,nextDate,dailyDigest,followupFor,followupReady,followupNext,legacyExport};return;}
const $=id=>document.getElementById(id);
let raw=null,state=empty(),blocked=false,current='',editing=null,pendingImport=null,filter='open',dailyDate='',undo=null,quickInitialized=false,currentTarget='',returnItem='',historyOpen=false;
const shownCounts={};
function status(message){$('status').textContent=message}
function reload(){
 try{raw=localStorage.getItem(KEY);state=decode(raw);blocked=false;}
 catch{blocked=true;status('Stockage local inaccessible ou illisible. Rien ne sera écrasé.')}
}
function commit(next){
 if(blocked)return false;
 try{
  if(!validState(next)||localStorage.getItem(KEY)!==raw)throw Error('L’espace a changé dans un autre onglet. Recharge la page avant de continuer.');
  const value=JSON.stringify(next);if(new TextEncoder().encode(value).length>MAX_BYTES)throw Error('Espace trop volumineux.');localStorage.setItem(KEY,value);
  if(localStorage.getItem(KEY)!==value)throw Error('L’enregistrement n’a pas été confirmé.');
  raw=value;state=next;return true;
 }catch(e){status(e.message||'Impossible d’enregistrer. Aucune modification confirmée.');return false;}
}
function act(op,message){
 try{if(!commit(update(state,op)))return false;undo=null;render(false);status(message);return true;}
 catch(e){status(e.message);return false;}
}
function el(tag,text,cls){const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(cls)node.className=cls;return node;}
function link(to,text,cls='secondary'){const a=el('a',text,cls);a.href='#'+to;return a;}
function button(text,handler,label){const b=el('button',text);b.type='button';b.onclick=handler;if(label)b.setAttribute('aria-label',label);return b;}
const plural=(n,one,many)=>n+' '+(n===1?one:many);
function formatDate(value){return new Date(value+'T12:00:00').toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'});}
function safeGo(target){if(location.hash==='#'+target){render(true)}else location.hash=target;}
function targetFragment(){
 const match=/^(agenda|courses|maison)\/item\/([a-zA-Z0-9_-]{1,80})$/.exec(location.hash.slice(1));
 return match?{tool:match[1],id:match[2]}:null;
}
function route(){
 const requested=location.hash.slice(1);
 if(requested==='data'||requested==='catalogue')return requested;
 if(!state.active.length)return 'welcome';
 const target=targetFragment();if(target&&state.active.includes(target.tool))return target.tool;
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
function quickFields(id,resetDate=false){
 if(!validTool(id)){$('quick-label').textContent='Titre';$('quick-date-field').hidden=true;$('quick-date').required=false;return;}
 const tool=tools[id];
 $('quick-label').textContent=tool.label;$('quick-title').placeholder=tool.example;
 $('quick-date-field').hidden=id==='courses';$('quick-date').required=id==='agenda';
 $('quick-date-label').textContent=id==='agenda'?'Date':'Date (facultative)';
 if(resetDate)$('quick-date').value=id==='agenda'?localDate():'';
}
function renderQuick(){
 const select=$('quick-tool'),previous=select.value;
 if([...select.options].map(e=>e.value).filter(Boolean).join('|')!==state.active.join('|')){
  select.replaceChildren(...state.active.map(id=>new Option(tools[id].name,id)));
  if(state.active.includes(previous))select.value=previous;
  else if(previous&&$('quick-title').value.trim()){const placeholder=new Option('Choisir un outil','',true,true);placeholder.disabled=true;select.prepend(placeholder);select.value='';dailyFeedback('L’ancien outil est masqué. Choisis l’outil auquel associer ta saisie.');}
  quickFields(select.value,select.value!==previous);
 }
 if(!quickInitialized){
  const d=dailyDigest(state,localDate());$('quick-card').open=!['today','late','future','courses','undated'].some(k=>d[k].length);
  quickInitialized=true;quickFields(select.value,true);
 }
 $('quick-add').disabled=blocked||!state.active.includes(select.value);
}
function dailyFeedback(message){
 const box=$('daily-feedback');$('daily-message').textContent=message;
 box.hidden=!message;$('daily-undo').hidden=!undo;$('daily-undo').disabled=blocked;
 status('');
}
function completeFromCockpit(item,keyboard){
 const live=state.items.find(x=>x.id===item.id);
 if(!live||live.done||!state.active.includes(live.tool)||(live.tool==='agenda'&&live.date<localDate())){dailyFeedback('Cet élément n’est plus disponible. Recharge si nécessaire.');return;}
 try{
  if(!commit(update(state,{kind:'toggle',id:item.id}))){dailyFeedback('Enregistrement non confirmé. '+$('status').textContent);return;}
  undo={id:item.id,title:item.title,raw};render(false);dailyFeedback('Terminé : '+item.title);
  if(keyboard)$('daily-undo').focus();
 }catch(e){dailyFeedback(e.message);}
}
function followLabel(f){
 const next=followupNext(f);
 if(!next)return '';
 return next.kind==='action'?'Prochaine action : '+next.title+' · '+plural(next.waiting.length,'réponse attendue','réponses attendues'):next.kind==='waiting'?'En attente : '+next.title:'Prêt à clôturer';
}
function exactItemLink(item,text='Voir',cls='daily-detail'){
 const a=link(item.tool+'/item/'+item.id,text,cls);a.setAttribute('aria-label','Voir '+item.title);return a;
}
function renderDaily(){
 const today=localDate();dailyDate=today;
 $('daily-date').textContent=new Date(today+'T12:00:00').toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'}).toLocaleUpperCase('fr-FR');
 const d=dailyDigest(state,today);
 const groups=[
  ['today','Aujourd’hui','Rien de daté aujourd’hui.'],
  ['late','À rattraper',''],
  ['courses','Courses à acheter',''],
  ['future','À venir',''],
  ['undated','Maison · sans date',''],
  ['history','Agenda passé · historique','']
 ];
 const digest=$('daily-groups');digest.replaceChildren();
 for(const [key,label,emptyText] of groups){
  const entries=d[key];if(!entries.length&&!emptyText)continue;
  const historic=key==='history';
  const section=el(historic?'details':'section',undefined,'daily-group daily-'+key);section.dataset.bucket=key;
  const heading=el(historic?'strong':'h3',label);heading.id='daily-'+key;section.setAttribute('aria-labelledby',heading.id);
  const title=el(historic?'summary':'div',undefined,'daily-group-heading');title.append(heading,el('span',String(entries.length),'count-pill'));section.append(title);
  if(historic){section.open=historyOpen;section.ontoggle=()=>{if(section.isConnected)historyOpen=section.open;};section.append(el('p','Un rendez-vous passé n’est pas une tâche en retard.','caption'));}
  if(!entries.length)section.append(el('p',emptyText,'caption'));
  else{
   const list=el('ul',undefined,'daily-list'),limit=shownCounts[key]||3;
   for(const item of entries.slice(0,limit)){
    const row=el('li',undefined,'daily-row');row.dataset.item=item.id;row.tabIndex=-1;
    const f=followupFor(state,item.id),ready=!f||followupReady(f);
    let complete;
    if(historic){complete=el('span','◷','daily-marker');complete.setAttribute('aria-hidden','true');}
    else if(!ready){complete=el('span','…','daily-marker');complete.setAttribute('aria-label','Démarche à suivre');}
    else{complete=button('○',null,(f?'Clore la démarche ':'Terminer ')+item.title);complete.className='check';complete.title=f?'Clore la démarche':'Terminer';complete.disabled=blocked;complete.onclick=e=>completeFromCockpit(item,e.detail===0);}
    const copy=el('div',undefined,'daily-label');copy.append(el('strong',item.title));
    let date='';
    if(item.date)date=item.date===today?'Aujourd’hui':item.date===nextDate(today)?'Demain · '+formatDate(item.date):formatDate(item.date);
    copy.append(el('small',tools[item.tool].name+(date?' · '+date:'')+(historic?(item.done?' · noté effectué':' · passé'):'')));
    if(f)copy.append(el('small',followLabel(f),'daily-follow-label'));
    row.append(complete,copy,exactItemLink(item));list.append(row);
   }
   section.append(list);
   if(entries.length>limit){
    const more=button('Voir '+plural(entries.length-limit,'autre élément','autres éléments'),()=>{
     shownCounts[key]=limit+5;if(historic)historyOpen=true;renderDaily();
     const expanded=digest.querySelector('[data-bucket="'+key+'"] .daily-list')?.children[limit];
     expanded?.focus({preventScroll:false});
    });more.className='secondary daily-more';section.append(more);
   }
  }
  digest.append(section);
 }
 const total=d.today.length+d.late.length+d.courses.length+d.future.length+d.undated.length;
 $('daily-intro').textContent=total?plural(d.today.length,'élément aujourd’hui','éléments aujourd’hui')+' · '+d.late.length+' à rattraper':'Une chose à la fois : ajoute ce que tu veux retrouver.';
}
function renderCockpit(){
 const modules=$('modules');modules.replaceChildren();
 const today=localDate();const summary=overview(state).map(x=>x.tool==='agenda'?{...x,open:x.open.filter(e=>e.date>=today)}:x);$('summary').textContent=plural(state.active.length,'outil actif','outils actifs')+' · '+plural(summary.reduce((n,x)=>n+x.open.length,0),'élément à faire','éléments à faire');
 // The first task title remains a preview, but the actionable daily list
 // above it means a user need not leave the cockpit to complete an item.
 for(const item of summary){
  const info=tools[item.tool],card=el('article',undefined,'module-card');
  card.append(el('span',info.icon,'tool-icon'),el('h3',info.name),el('strong',item.tool==='agenda'?item.open.length+' à venir · '+state.items.filter(x=>x.tool==='agenda'&&x.date<today).length+' passé(s)':item.open.length+' à faire · '+plural(item.done,'terminé','terminés')));
  if(item.open.length)card.append(el('small',item.open[0].title));
  card.append(link(item.tool,'Ouvrir '+info.name,'secondary'));modules.append(card);
 }
 if(undo&&undo.raw!==raw)undo=null;
 $('daily-undo').hidden=!undo;$('daily-undo').disabled=blocked;
 renderQuick();renderDaily();
}
function resetForm(id){
 editing=null;$('item-title').value='';$('item-date').value='';$('form-heading').textContent=tools[id].action;$('save-item').textContent='Ajouter';$('cancel-edit').hidden=true;
}
const newId=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
function labelInput(label,id,placeholder,max,required=false){
 const wrap=el('div'),lab=el('label',label),input=el('input');lab.htmlFor=id;input.id=id;input.placeholder=placeholder;input.maxLength=max;input.required=required;input.autocomplete='off';wrap.append(lab,input);return {wrap,input};
}
function followAction(op,message,id){
 if(act(op,message)){
  const row=[...$('items').children].find(x=>x.dataset.item===id);const next=row?.querySelector('.follow-status');
  next?.focus({preventScroll:true});next?.scrollIntoView({block:'center',behavior:'instant'});
 }else{const row=[...$('items').children].find(x=>x.dataset.item===id);const feedback=row?.querySelector('.follow-error');if(feedback){feedback.textContent=$('status').textContent;feedback.focus({preventScroll:true});}}
}
function renderFollowup(item,target){
 const f=followupFor(state,item.id);
 if(!f){
  if(item.done)return null;
  const setup=el('details',undefined,'follow-setup');
  setup.append(el('summary','Suivre une démarche'));
  const form=el('form');form.append(el('p','Une action que tu peux faire maintenant et jusqu’à deux réponses attendues, indépendantes. Aucun message n’est envoyé.','caption'));
  const action=labelInput('Action à faire','follow-action-'+item.id,'Ex. Envoyer les justificatifs',160,true);
  const first=labelInput('Première réponse attendue','follow-first-'+item.id,'Ex. Réponse de l’organisme A',100,true);
  const second=labelInput('Deuxième réponse (facultative)','follow-second-'+item.id,'Ex. Réponse de l’organisme B',100);
  if(state.version===1)form.append(el('p','Ce suivi enrichit le format de sauvegarde. Les anciens fichiers restent importables ; un export compatible V1/V2 sans suivi est disponible.','caption'));
  const save=el('button','Démarrer le suivi','primary');save.type='submit';save.disabled=blocked;
  const feedback=el('p','','follow-error');feedback.setAttribute('role','status');feedback.tabIndex=-1;form.append(action.wrap,first.wrap,second.wrap,save,feedback);setup.append(form);
  form.onsubmit=e=>{
   e.preventDefault();const replies=[first.input.value.trim(),second.input.value.trim()].filter(Boolean).map(label=>({id:newId(),label,receivedAt:'',remindedAt:''}));
   const f={taskId:item.id,action:{title:action.input.value.trim(),done:false},replies};
   followAction({kind:'track',id:item.id,followup:f},'Démarche suivie localement.',item.id);
  };
  return setup;
 }
 const section=el('section',undefined,'follow-card');
 const next=el('div',undefined,'follow-status');next.tabIndex=-1;next.append(el('strong',followLabel(f)),el('small',f.replies.filter(r=>r.receivedAt).length+' / '+f.replies.length+' réponse(s) reçue(s) · '+(f.action.done?'action faite':'action à faire')+(item.done?' · dossier clôturé':'')));
 section.append(next,el('p','Les réponses sont indépendantes de l’action. Clôture quand l’action et toutes les réponses sont terminées.','caption'));
 const action=el('article',undefined,'follow-step');action.append(el('span','ACTION IMMÉDIATE','follow-eyebrow'),el('strong',f.action.title));
 const actionBtn=button(f.action.done?'Rouvrir l’action':'Action faite',()=>followAction({kind:'follow-action',id:item.id},f.action.done?'Action rouverte.':'Action effectuée.',item.id),f.action.done?'Rouvrir l’action '+f.action.title:'Marquer faite : '+f.action.title);
 actionBtn.className='secondary';actionBtn.disabled=blocked||item.done;action.append(actionBtn);section.append(action);
 const replyList=el('div',undefined,'follow-replies');
 for(const reply of f.replies){
  const card=el('article',undefined,'follow-step '+(reply.receivedAt?'follow-received':'follow-waiting'));
  card.dataset.reply=reply.id;
  card.append(el('span',reply.receivedAt?'RÉPONSE REÇUE':'RÉPONSE ATTENDUE','follow-eyebrow'),el('strong',reply.label));
  if(reply.remindedAt)card.append(el('small','Dernière relance notée : '+formatDate(reply.remindedAt)));
  if(reply.receivedAt)card.append(el('small','Reçue le '+formatDate(reply.receivedAt)));
  const controls=el('div',undefined,'follow-controls');
  if(reply.receivedAt){
   const reopen=button('Réouvrir l’attente',()=>followAction({kind:'follow-reopen',id:item.id,replyId:reply.id},'Attente rouverte.',item.id),'Réouvrir l’attente '+reply.label);reopen.disabled=blocked||item.done;controls.append(reopen);
  }else{
   const remind=button('Noter une relance',()=>followAction({kind:'follow-remind',id:item.id,replyId:reply.id,date:localDate()},'Relance notée localement. Aucun message envoyé.',item.id),'Noter une relance '+reply.label);
   const receive=button('Réponse reçue',()=>followAction({kind:'follow-receive',id:item.id,replyId:reply.id,date:localDate()},'Réponse notée reçue.',item.id),'Réponse reçue '+reply.label);
   remind.disabled=blocked||item.done||reply.remindedAt===localDate();receive.disabled=blocked||item.done;controls.append(remind,receive);
  }
  card.append(controls);replyList.append(card);
 }
 const feedback=el('p','','follow-error');feedback.setAttribute('role','status');feedback.tabIndex=-1;section.append(replyList,el('p','Les relances sont des notes locales datées, pas des e-mails ni des rappels envoyés.','caption'),feedback);
 if(item.done)section.append(el('p','Rouvre le dossier si tu veux modifier son suivi.','caption'));
 const untrack=button('Retirer le suivi',()=>{if(confirm('Retirer les notes d’action et de réponses de cette démarche ? La tâche Maison reste intacte.'))act({kind:'untrack',id:item.id},'Suivi retiré, tâche conservée.');},'Retirer le suivi '+item.title);untrack.className='secondary follow-remove';untrack.disabled=blocked;section.append(untrack);
 return section;
}
function renderTool(id,changed,target){
 const info=tools[id],today=localDate(),selected=target?state.items.find(x=>x.id===target&&x.tool===id):null;
 const options=id==='agenda'?[['open','À venir / aujourd’hui'],['all','Tout'],['done','Terminés'],['history','Historique']]:[['open','À faire'],['all','Tout'],['done','Terminé']];
 if(id==='agenda')dailyDate=today;
 if(changed){
  filter=selected?(id==='agenda'&&selected.date<today?'history':selected.done?'all':'open'):'open';
  resetForm(id);
 }
 $('filter').replaceChildren(...options.map(([value,label])=>new Option(label,value)));
 $('filter').value=filter;if(!$('filter').value){filter='open';$('filter').value=filter;}
 $('tool-eyebrow').textContent='MES OUTILS';$('tool-title').textContent=info.name;$('tool-intro').textContent=info.intro;
 $('title-label').textContent=info.label;$('item-title').placeholder=info.example;
 $('date-field').hidden=id==='courses';$('item-date').required=id==='agenda';
 $('date-field').querySelector('label').textContent=id==='agenda'?'Date':'Date (facultative)';
 $('save-item').disabled=blocked;
 const entries=state.items.filter(x=>x.tool===id),shown=entries.filter(x=>filter==='all'||(filter==='history'?x.date<today:filter==='done'?x.done:!x.done&&(id!=='agenda'||x.date>=today)));
 if(id==='agenda')shown.sort((a,b)=>filter==='history'?b.date.localeCompare(a.date)||a.title.localeCompare(b.title,'fr'):a.date.localeCompare(b.date)||a.title.localeCompare(b.title,'fr'));
 $('list-count').textContent=id==='agenda'?entries.filter(x=>!x.done&&x.date>=today).length+' à venir · '+entries.filter(x=>x.date<today).length+' passé(s)':entries.filter(x=>!x.done).length+' à faire · '+plural(entries.filter(x=>x.done).length,'terminé','terminés');
 $('item-focus-note').textContent=target&&!selected?'Cet élément n’est plus disponible dans cet outil.':'';
 const list=$('items');list.replaceChildren();
 if(!shown.length){const li=el('li',entries.length?'Aucun élément dans cette vue.':info.empty);list.append(li);}
 for(const item of shown){
  const f=followupFor(state,item.id),historic=id==='agenda'&&item.date<today;
  const li=el('li',undefined,item.done?'item-done':'');li.dataset.item=item.id;li.tabIndex=-1;
  if(item.id===target){li.classList.add('item-target');li.append(link('cockpit','← Retour au cockpit','target-return'));}
  let check=null;
  if(historic){check=el('span','◷','daily-marker');check.setAttribute('aria-hidden','true');}
  else if(f&&!item.done&&!followupReady(f)){check=el('span','…','daily-marker');check.setAttribute('aria-label','Démarche à suivre');}
  else{check=button(item.done?'✓':'○',()=>{if(item.id===target)filter='all';act({kind:'toggle',id:item.id},item.done?'Élément rouvert.':'Élément terminé.');},(f?(item.done?'Rouvrir la démarche ':'Clore la démarche '):(item.done?'Rouvrir ':'Terminer '))+item.title);check.className='check';check.setAttribute('aria-pressed',String(item.done));check.disabled=blocked;}
  const copy=el('div',undefined,'item-label');copy.append(el('strong',item.title));if(item.date)copy.append(el('small',formatDate(item.date)+(historic?(item.done?' · noté effectué':' · passé, historique'):'')));
  const controls=el('div',undefined,'item-controls');
  const edit=button('Modifier',()=>{
   editing=item.id;$('item-title').value=item.title;$('item-date').value=item.date;$('form-heading').textContent='Modifier';$('save-item').textContent='Enregistrer';$('cancel-edit').hidden=false;$('item-title').focus();
  },'Modifier '+item.title);
  const remove=button('Supprimer',()=>{if(confirm(f?'Supprimer cette démarche et tout son suivi de ton espace d’essai ?':'Supprimer cet élément de ton espace d’essai ?')){if(editing===item.id)resetForm(id);act({kind:'remove',id:item.id},'Élément supprimé.')}},'Supprimer '+item.title);
  for(const b of [edit,remove])b.disabled=blocked;
  controls.append(edit,remove);li.append(check,copy,controls);
  if(id==='maison'){const section=renderFollowup(item,target);if(section)li.append(section);}
  list.append(li);
 }
}
function ensureReturnVisible(id){
 const digest=dailyDigest(state,localDate());
 for(const key of Object.keys(digest)){const index=digest[key].findIndex(x=>x.id===id);if(index>=0){shownCounts[key]=Math.max(shownCounts[key]||3,index+1);if(key==='history')historyOpen=true;return true;}}
 return false;
}
function focusRow(row){if(!row)return false;row.focus({preventScroll:true});row.scrollIntoView({block:'start',behavior:'instant'});return true;}
function render(focus){
 const view=route(),previous=current,priorTarget=currentTarget;
 const fragment=targetFragment(),target=fragment?.tool===view?fragment.id:'';
 const changed=view!==current||target!==currentTarget;current=view;currentTarget=target;
 if(view==='cockpit'&&validTool(previous)&&priorTarget){returnItem=priorTarget;ensureReturnVisible(returnItem);}
 for(const section of ['welcome','catalogue','cockpit','tool','data'])$(section).hidden=section!==(validTool(view)?'tool':view);
 if(view==='cockpit')renderCockpit();else if(view==='catalogue')renderCatalogue();else if(validTool(view))renderTool(view,changed,target);
 renderNav(view);
 $('data-link').hidden=view==='data';$('export').disabled=blocked;$('restore').disabled=blocked||!pendingImport;
 $('export-legacy').hidden=state.version!==2;$('export-legacy').disabled=blocked;
 if(target&&changed&&focusRow([...$('items').children].find(x=>x.dataset.item===target)))return;
 if(view==='cockpit'&&returnItem){const row=[...$('daily-groups').querySelectorAll('[data-item]')].find(x=>x.dataset.item===returnItem);returnItem='';if(focusRow(row))return;}
 if(focus){const title=$(validTool(view)?'tool-title':view+'-title');title?.focus({preventScroll:true});window.scrollTo({top:0,behavior:'instant'});}
}
$('quick-tool').onchange=e=>{quickFields(e.target.value,true);$('quick-add').disabled=blocked||!state.active.includes(e.target.value);};
$('quick-form').onsubmit=e=>{
 e.preventDefault();const tool=$('quick-tool').value;
 if(!state.active.includes(tool))return;
 const title=$('quick-title').value.trim(),date=tool==='courses'?'':$('quick-date').value;
 const id=globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
 try{
  if(!commit(update(state,{kind:'add',item:{id,tool,title,date,done:false}}))){
   dailyFeedback('Enregistrement non confirmé. '+$('status').textContent);return;
  }
  undo=null;$('quick-title').value='';render(false);dailyFeedback('Ajouté : '+title);$('quick-title').focus();
 }catch(e){dailyFeedback(e.message);}
};
$('daily-undo').onclick=()=>{
 const entry=undo;
 if(!entry||entry.raw!==raw||blocked||!state.items.some(x=>x.id===entry.id&&x.done&&state.active.includes(x.tool)))return;
 try{
  if(!commit(update(state,{kind:'toggle',id:entry.id}))){dailyFeedback('Réouverture non confirmée. '+$('status').textContent);return;}
  undo=null;render(false);dailyFeedback('Rouvert : '+entry.title);
 }catch(e){dailyFeedback(e.message);}
};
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
function downloadBackup(payload,filename){
 if(blocked)return;
 const data=JSON.stringify(payload,null,2);const url=URL.createObjectURL(new Blob([data],{type:'application/json'}));const a=el('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);status('Sauvegarde préparée. Conserve-la dans un endroit privé.');
}
$('export').onclick=()=>downloadBackup(state,state.version===2?'big-cthu-mon-espace-v3.json':'big-cthu-mon-espace.json');
$('export-legacy').onclick=()=>{if(state.version===2&&confirm('Exporter seulement les outils et éléments au format V1/V2, sans le suivi des démarches ? Ton espace actuel reste intact.'))downloadBackup(legacyExport(state),'big-cthu-compatible-v1-v2.json');};
$('import-file').onchange=async e=>{
 const file=e.target.files[0];pendingImport=null;$('restore').disabled=true;$('import-info').textContent='';
 if(!file)return;
 try{if(file.size>MAX_BYTES)throw Error('Fichier trop volumineux.');const text=await file.text();if($('import-file').files[0]!==file)return;const next=decode(text);if(!next.active.length&&next.items.length)throw Error('Espace incomplet.');pendingImport=next;$('import-info').textContent=next.active.length+' outil(s), '+next.items.length+' élément(s)'+(next.version===2?', '+next.followups.length+' démarche(s) suivie(s)':'')+' dans cette sauvegarde.';$('restore').disabled=blocked;}
 catch(e){if($('import-file').files[0]!==file)return;$('import-info').textContent='Fichier refusé : '+e.message;}
};
$('restore').onclick=()=>{
 if(!pendingImport||blocked||!confirm(state.version===2&&pendingImport.version===1?'Remplacer cet espace local par une sauvegarde V1/V2 ? Le suivi des démarches actuel sera remplacé.':'Remplacer uniquement le contenu de cet espace d’essai local ?'))return;
 if(commit(pendingImport)){undo=null;quickInitialized=false;pendingImport=null;$('import-file').value='';$('import-info').textContent='Sauvegarde restaurée.';render(false);status('Sauvegarde restaurée.');}
};
window.addEventListener('hashchange',()=>{status('');$('daily-feedback').hidden=true;render(true)});
window.addEventListener('storage',e=>{if(e.key!==KEY&&e.key!==null)return;status('Ton espace a été modifié dans un autre onglet. Recharge la page avant de modifier.');blocked=true;render(false);});
function refreshDaily(){if(dailyDate===localDate())return;if(current==='cockpit'){if($('quick-tool').value==='agenda'&&!$('quick-title').value.trim()&&$('quick-date').value===dailyDate)$('quick-date').value=localDate();renderCockpit();}else if(current==='agenda'){const target=state.items.find(x=>x.id===currentTarget&&x.tool==='agenda');if(filter==='open'&&target?.date<localDate())filter='history';render(false);}}
window.addEventListener('focus',refreshDaily);window.addEventListener('pageshow',refreshDaily);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshDaily()});
setInterval(()=>{if(!document.hidden)refreshDaily()},60000);
reload();render(false);
})();
