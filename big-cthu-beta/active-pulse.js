/* V187 — navigation directe Maison, Agenda et Capture sans données dupliquées. */
(function(){
'use strict';
const SHOP_KEY='big-cthu-kitchen-shopping-v1';
const SHOP_GROUPS=new Set(['Sans préférence','Supermarché','Marché','Produits frais','Épicerie','Boucher','Fromager','La Vie Claire · frais','La Vie Claire · épicerie','Poissonnerie']);
function shoppingDigest(){const {rows,bad}=read(SHOP_KEY);if(bad||rows.length>500||!rows.every(x=>x&&typeof x.id==='string'&&x.id.length<=100&&typeof x.name==='string'&&x.name.trim()&&x.name.length<=120&&SHOP_GROUPS.has(x.group)&&typeof x.done==='boolean')||new Set(rows.map(x=>x.id)).size!==rows.length)return {bad:true};const remaining=rows.filter(x=>!x.done).length;return {bad:false,total:rows.length,remaining,checked:rows.length-remaining}}

const SPORT_KEY='big-cthu-spartiate-rythme-v1';
// Mirroir de D dans Spartiate : test de parité du plan, jamais une séance générée.
const SPORT_STEPS=[['Le Bouclier',['0','1','2','3','4']],['La Lance',['0','1','2','3','4','5']],['Les Piliers',['0','1','2','3','4','wheel']],['Le Souffle',[]],['L’Armure',['0','1','2','3','4','5']],['L’Endurance du guerrier',['0','1','2','3','wheel','5']],['Le Temple',[]]];
function sportDigest(){
 try{const raw=localStorage.getItem(SPORT_KEY);if(raw===null)return {bad:false,card:null};const v=JSON.parse(raw),period=SPORT_STEPS.length,total=period*12;
 if(!v||!['manual','calendar'].includes(v.mode)||!Number.isInteger(v.position)||v.position<0||v.position>total||!v.checks||typeof v.checks!=='object'||Array.isArray(v.checks))return {bad:true};
 if(v.mode==='calendar')return {bad:false,card:null};
 const slots=Object.entries(v.checks);
 if(slots.length>total||slots.some(([k,checks])=>{const slot=Number(k);if(!Number.isInteger(slot)||String(slot)!==k||slot<0||slot>=total||!checks||typeof checks!=='object'||Array.isArray(checks))return true;const keys=SPORT_STEPS[slot%period][1];return Object.entries(checks).some(([id,value])=>!keys.includes(id)||typeof value!=='boolean')}))return {bad:true};
 if(v.position===total)return {bad:false,card:null};
 const index=v.position%period,[name,keys]=SPORT_STEPS[index],checks=v.checks[v.position]||{},done=keys.filter(k=>checks[k]===true).length;
 return {bad:false,card:{kind:'Sport',title:'Reprendre Spartiate · '+name,next:'Semaine '+(Math.floor(v.position/period)+1)+'/12 · Étape '+(index+1)+'/7 · '+(keys.length?done+' / '+keys.length+' exercices cochés':index===6?'Repos à valider':'Cardio à valider'),url:'./spartiate.html#sp-entry',rank:4,timeGroup:'undated'}};
 }catch{return {bad:true}}
}

const SOURCES=[
 {key:'big-cthu-v2-pantry-v1',kind:'Stock',url:'./garde-manger.html',limit:2},
 {key:'big-cthu-v2-agenda-v1',kind:'Agenda',url:'./agenda.html#events',limit:2},
 {key:'big-cthu-v2-inbox-v1',kind:'Captures',url:'./capture.html#list',limit:2},
 {key:'big-cthu-v2-demo-tasks',kind:'Priorités',url:'#priorities',limit:2},
 {key:'big-cthu-v2-maison-v1',kind:'Maison',url:'./maison.html#jobs',limit:2},
 {key:'big-cthu-v2-passions-v1',kind:'Musique',url:'./musique.html#studio-list',limit:2},
 {key:'big-cthu-v2-next-session-v1',kind:'Jeux',url:'#nextSession',limit:2}
];
const $=id=>document.getElementById(id);
function validDate(day){return typeof day==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(day)&&!Number.isNaN(Date.parse(day+'T12:00:00Z'))&&new Date(day+'T12:00:00Z').toISOString().slice(0,10)===day}
function read(key){
 try{
  const raw=localStorage.getItem(key);
  if(raw===null)return {rows:[],bad:false};
  const rows=JSON.parse(raw);
  if(!Array.isArray(rows)||rows.length>3000)throw Error('unexpected list');
  return {rows,bad:false};
 }catch(e){return {rows:[],bad:true}}
}
// The local scope is a presentation filter, not an access boundary. The full view stays
// unchanged. Never read a hidden family just to derive its count or next action.
function scopedKinds(){
 if(document.body?.dataset?.cockpitView!=='local')return null;
 const mapping={nutrition:'Stock',agenda:'Agenda',maison:'Maison',gaming:'Jeux'};
 const kinds=new Set(['Captures','Priorités']);let ids=null;
 try{ids=JSON.parse(document.body.dataset.localPulseScope||'null')}catch{}
 const supported=['agenda','maison','nutrition','sport','collection','budget','voyages','learning','gaming','tools'];
 const known=Array.isArray(ids)&&ids.length<=supported.length&&new Set(ids).size===ids.length&&ids.every(id=>typeof id==='string'&&supported.includes(id));
 if(known)for(const id of ids){if(mapping[id])kinds.add(mapping[id])}
 return {kinds,unknown:!known,sport:known&&ids.includes('sport')};
}
// Compact direct-link qualification mirrors the target modules' data constraints.
// It never reads a second storage key or repairs invalid rows; the detailed
// Pulse keeps its existing tolerant projection. A target that cannot read its
// list is shown as a list fallback, never promised as an exact fiche.
function compactTargetReadable(kind,rows){
 const limits={Stock:1000,Agenda:1000,Captures:500,Priorités:500,Maison:1000,Musique:1500,Jeux:100};
 if(rows.length>(limits[kind]||0)||new Set(rows.map(x=>x?.id)).size!==rows.length)return false;
 const str=(v,n,nonempty=false)=>typeof v==='string'&&v.length<=n&&(!nonempty||v.length>0);
 return rows.every(x=>{
  if(!x||typeof x.id!=='string')return false;
  if(kind==='Agenda')return str(x.title,120,true)&&validDate(x.date)&&(!x.time||/^([01]\d|2[0-3]):[0-5]\d$/.test(x.time))&&['perso','maison','musique','sport','travail','autre'].includes(x.category)&&(!x.notes||String(x.notes).length<=800);
  if(kind==='Priorités')return x.id.length<=120&&str(x.text,160)&&(x.done===undefined||typeof x.done==='boolean');
  if(kind==='Maison')return str(x.name,120)&&['todo','doing','done'].includes(x.status)&&Number.isFinite(Number(x.amount))&&Number(x.amount)>=0&&Number(x.amount)<=100000000;
  if(kind==='Captures')return x.id.length>0&&str(x.title,140,true)&&['inbox','task','maison','agenda','nutrition','sport','musique','gaming'].includes(x.target)&&(!x.notes||str(x.notes,1000))&&(!x.due||typeof x.due==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x.due))&&['new','sent','done'].includes(x.status);
  if(kind==='Stock')return str(x.name,90,true)&&str(x.quantity,40)&&['frigo','congelateur','placard','autre'].includes(x.place)&&['DLC','DDM','inconnue'].includes(x.kind)&&typeof x.date==='string'&&(!x.date||validDate(x.date));
  if(kind==='Musique')return str(x.id,120,true)&&['nutrition','muscu','escalade','musique','gaming'].includes(x.mode)&&str(x.title,140,true)&&!!x.title.trim()&&typeof x.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x.date)&&str(x.metric,60)&&str(x.note,1200)&&['planned','active','done'].includes(x.status);
  if(kind==='Jeux')return str(x.id,80,true)&&str(x.game,60,true)&&!!x.game.trim()&&str(x.text,180,true)&&!!x.text.trim()&&typeof x.done==='boolean';
  return false;
 });
}
function collect(expanded=false,limit=8,kind='all',term='',pinned=[],scope=null){
 const favorites=new Set(pinned);
 const favoriteKey=(source,item)=>item.id?source.kind+':'+item.id:'';
 const pinnedItem=(source,item)=>favorites.has(favoriteKey(source,item));
 const now=new Date();
 const today=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
 const clock=String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0');
 const end=new Date(now);end.setDate(end.getDate()+7);
 const pastDDM=new Date(now);pastDDM.setDate(pastDDM.getDate()-14);
 const oldestDDM=[pastDDM.getFullYear(),String(pastDDM.getMonth()+1).padStart(2,'0'),String(pastDDM.getDate()).padStart(2,'0')].join('-');
 const stop=[end.getFullYear(),String(end.getMonth()+1).padStart(2,'0'),String(end.getDate()).padStart(2,'0')].join('-');
 const nearDate=new Date(now);nearDate.setDate(nearDate.getDate()+2);
 const near=[nearDate.getFullYear(),String(nearDate.getMonth()+1).padStart(2,'0'),String(nearDate.getDate()).padStart(2,'0')].join('-');
 const results=[],pinnedItems=[],summaryItems=[],todoActions=[],dailyGroups={today:[],late:[],future:[],undated:[],captures:[]};
 let warnings=0,total=0,compactVisible=0,urgentCompact=0,urgentTotal=0;
 const counts={},matchCounts={},compactDay={agenda:null,priority:null,late:0,agendaError:false,priorityError:false,otherTotal:0,nextOther:null,targetPartial:false};
 const compactOrder=(a,b)=>Number(b.timeGroup==='late')-Number(a.timeGroup==='late')||a.rank-b.rank||String(a.due||a.date||'9999-12-31').localeCompare(String(b.due||b.date||'9999-12-31'));
 const isActive=(source,item)=>(source.kind==='Maison'||source.kind==='Musique')&&item.status==='doing'||source.kind==='Musique'&&item.status==='active';
 const period=(source,item)=>{
  if(source.kind==='Priorités')return 'today';
  if(!['Stock','Agenda','Maison'].includes(source.kind))return 'undated';
  const day=item.due||item.date||'';
  return !day?'undated':day<today?'late':day===today?'today':day<=stop?'week':'later';
 };
 let todayTotal=0,weekTotal=0,undatedTotal=0,activeTotal=0;
 let matchedToday=0,matchedWeek=0,matchedUndated=0,matchedActive=0;
 let compactToday=0,compactWeek=0,compactUndated=0,compactActive=0;
 let matchedTotal=0,matchedCompact=0,matchedUrgent=0,matchedUrgentCompact=0;
 const needle=String(term||'').trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 for(const source of SOURCES){
  if(scope&&!scope.kinds.has(source.kind))continue;
  const {rows,bad}=read(source.key);
  if(bad){warnings++;if(source.kind==='Agenda')compactDay.agendaError=true;if(source.kind==='Priorités')compactDay.priorityError=true;continue}
  let selected=[];
  if(source.kind==='Stock')selected=rows.filter(x=>x&&typeof x.name==='string'&&x.name.trim()&&x.name.length<=90&&validDate(x.date)&&x.date<=stop&&['DLC','DDM'].includes(x.kind)&&(x.kind==='DLC'||x.date>=oldestDDM)).sort((a,b)=>(a.kind==='DLC'?0:1)-(b.kind==='DLC'?0:1)||a.date.localeCompare(b.date)).map(x=>({id:typeof x.id==='string'&&x.id.length>0&&x.id.length<=120?x.id:'',title:x.name,date:x.date,rank:x.kind==='DLC'?(x.date<=today?0:x.date<=near?1:5):8,next:x.kind+' · '+(x.date<today?(x.kind==='DLC'?'Date limite dépassée : ':'DDM dépassée, qualité à vérifier : '):'Échéance : ')+x.date}));
  if(source.kind==='Agenda')selected=rows.filter(x=>x&&typeof x.title==='string'&&x.title.trim()&&x.title.length<=120&&validDate(x.date)&&x.date>=today&&x.date<=stop&&(!x.time||/^([01]\d|2[0-3]):[0-5]\d$/.test(x.time))&&(x.date>today||!x.time||x.time>=clock)).sort((a,b)=>(a.date+' '+(a.time||'00:00')).localeCompare(b.date+' '+(b.time||'00:00'))).map(x=>({id:typeof x.id==='string'&&x.id.length>0&&x.id.length<=120?x.id:'',title:x.title,date:x.date,rank:x.date===today?1:4,next:'Le '+x.date+(x.time?' · '+x.time:'')}));
  if(source.kind==='Captures')selected=rows.filter(x=>x&&x.status==='new'&&typeof x.title==='string'&&x.title.trim()&&x.title.length<=140).map(x=>({id:typeof x.id==='string'&&x.id.length>0&&x.id.length<=120?x.id:'',title:x.title,rank:4,next:x.target==='agenda'?(scope&&!scope.kinds.has('Agenda')?'Agenda hors de Ma journée · capture à traiter':'À envoyer vers Agenda'):x.target==='task'?'À envoyer vers Priorités':x.target==='maison'?(scope&&!scope.kinds.has('Maison')?'Maison hors de Ma journée · capture à traiter':'À envoyer vers Maison'):'À traiter dans Capture'}));
  if(source.kind==='Priorités')selected=rows.filter(x=>x&&typeof x.text==='string'&&x.text.trim()&&x.text.length<=160&&!x.done).map(x=>({id:typeof x.id==='string'&&x.id.length>0&&x.id.length<=120?x.id:'',title:x.text,rank:2,next:''}));
  if(source.kind==='Maison')selected=rows.filter(x=>x&&typeof x.name==='string'&&x.name.trim()&&x.name.length<=120&&['todo','doing'].includes(x.status)).map(x=>{
   const due=validDate(x.due)?x.due:'';
   const notes=typeof x.notes==='string'?x.notes.slice(0,180):'';
   const rank=due&&due<=today?1:due&&due<=near?1.5:x.priority==='haute'?2:x.status==='doing'?3:6;
   return {id:typeof x.id==='string'&&x.id.length>0&&x.id.length<=120?x.id:'',title:x.name,rank,due,dateInvalid:!!x.due&&!due,status:x.status,next:(due?'Date cible : '+due+(notes?' · ':''):'')+notes};
  }).sort((a,b)=>a.rank-b.rank||(a.due||'9999').localeCompare(b.due||'9999')||(a.status==='doing'?0:1)-(b.status==='doing'?0:1));
  if(source.kind==='Musique')selected=rows.filter(x=>x&&x.mode==='musique'&&['active','planned'].includes(x.status)&&typeof x.title==='string'&&x.title.trim()&&x.title.length<=140) .sort((a,b)=>(a.status==='active'?0:1)-(b.status==='active'?0:1)||String(b.date||'').localeCompare(String(a.date||''))).map(x=>({id:typeof x.id==='string'&&x.id.length>0&&x.id.length<=120?x.id:'',title:x.title,status:x.status,rank:x.status==='active'?5:7,next:typeof x.note==='string'?x.note.slice(0,180):''}));
  if(source.kind==='Jeux')selected=rows.filter(x=>x&&x.done===false&&typeof x.game==='string'&&x.game.length<=60&&typeof x.text==='string'&&x.text.trim()&&x.text.length<=180).map(x=>({id:typeof x.id==='string'&&x.id.length>0&&x.id.length<=80?x.id:'',title:x.game,rank:9,next:x.text}));
  counts[source.kind]=selected.length;
  if(source.kind==='Agenda')compactDay.agenda={today:selected.filter(x=>x.date===today).length,next:selected[0]||null};
  if(source.kind==='Priorités')compactDay.priority={count:selected.length,next:selected[0]||null};
  compactDay.late+=selected.filter(item=>period(source,item)==='late').length;
  activeTotal+=selected.filter(item=>isActive(source,item)).length;
  todayTotal+=selected.filter(item=>['late','today'].includes(period(source,item))).length;
  weekTotal+=selected.filter(item=>['late','today','week'].includes(period(source,item))).length;
  undatedTotal+=selected.filter(item=>period(source,item)==='undated').length;
  urgentTotal+=selected.filter(item=>item.rank<=2).length;
  urgentCompact+=selected.slice(0,source.limit).filter(item=>item.rank<=2).length;
  total+=selected.length;
  compactVisible+=Math.min(selected.length,source.limit);
  // In urgency view, select urgent rows BEFORE limiting each module.
  const eligible=kind==='Urgentes'?selected.filter(item=>item.rank<=2):kind==='Aujourd’hui'?selected.filter(item=>['late','today'].includes(period(source,item))):kind==='Semaine'?selected.filter(item=>['late','today','week'].includes(period(source,item))):kind==='Sans date'?selected.filter(item=>period(source,item)==='undated'):kind==='Actifs'?selected.filter(item=>isActive(source,item)):selected;
  const shown=needle?eligible.filter(item=>(item.title+' '+(item.next||'')).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().includes(needle)):eligible;
  matchCounts[source.kind]=shown.length;
  matchedActive+=shown.filter(item=>isActive(source,item)).length;
  compactActive+=shown.slice(0,source.limit).filter(item=>isActive(source,item)).length;
  matchedToday+=shown.filter(item=>['late','today'].includes(period(source,item))).length;
  matchedWeek+=shown.filter(item=>['late','today','week'].includes(period(source,item))).length;
  matchedUndated+=shown.filter(item=>period(source,item)==='undated').length;
  compactToday+=shown.slice(0,source.limit).filter(item=>['late','today'].includes(period(source,item))).length;
  compactWeek+=shown.slice(0,source.limit).filter(item=>['late','today','week'].includes(period(source,item))).length;
  compactUndated+=shown.slice(0,source.limit).filter(item=>period(source,item)==='undated').length;
  matchedTotal+=shown.length;
  matchedCompact+=Math.min(shown.length,source.limit);
  matchedUrgent+=shown.filter(item=>item.rank<=2).length;
  matchedUrgentCompact+=shown.slice(0,source.limit).filter(item=>item.rank<=2).length;
  const toCard=item=>({...item,timeGroup:period(source,item),kind:source.kind,favoriteKey:favoriteKey(source,item),favorite:pinnedItem(source,item),url:source.kind==='Maison'&&item.id?'./maison.html#job='+encodeURIComponent(item.id):source.kind==='Agenda'&&item.id?'./agenda.html#event='+encodeURIComponent(item.id):source.kind==='Captures'&&item.id?'./capture.html#capture='+encodeURIComponent(item.id):source.kind==='Priorités'&&item.id?'#priority-'+encodeURIComponent(item.id):source.kind==='Musique'&&item.id?'./musique.html#studio='+encodeURIComponent(item.id):source.kind==='Stock'&&item.id?'./garde-manger.html#food='+encodeURIComponent(item.id):source.kind==='Jeux'&&item.id?'#session='+encodeURIComponent(item.id):source.url});
  // The compact shortcuts are derived from the same parsed rows, not from filtered
  // or pinned output. If a native ID is missing, malformed or ambiguous, open the
  // source list rather than claiming an exact destination.
  const readable=compactTargetReadable(source.kind,rows);if(!readable&&rows.length)compactDay.targetPartial=true;
  const compactCard=item=>{const card=toCard(item),safe=readable&&typeof item.id==='string'&&/^[A-Za-z0-9._-]{1,120}$/.test(item.id);return {...card,url:safe?card.url:source.url,exactTarget:!!safe&&card.url!==source.url}};if(!['Agenda','Priorités'].includes(source.kind))todoActions.push(...shown.map(compactCard));
  if(source.kind==='Agenda'||source.kind==='Priorités'){
   const summary=source.kind==='Agenda'?compactDay.agenda:compactDay.priority;
   const candidate=summary.next?compactCard(summary.next):null;summary.targetIssue=!readable;summary.shortcut=candidate?{url:candidate.url,exactTarget:candidate.exactTarget}:null;
  }else{
   compactDay.otherTotal+=selected.length;
   // Find the next other action using the native ranks; overdue first, then
   // priority/date, and preserve native order on exact ties.
   for(const item of selected){const base={...item,timeGroup:period(source,item)};if(!compactDay.nextOther||compactOrder(base,compactDay.nextOther)<0)compactDay.nextOther=compactCard(item)}
  }
  pinnedItems.push(...selected.filter(item=>pinnedItem(source,item)).map(toCard));
  if(scope){
   summaryItems.push(...selected.slice().sort((a,b)=>a.rank-b.rank).slice(0,2).map(toCard));
   // Local calendar projection only. Keep the existing detailed action list and its ranking unchanged.
   const daily=source.kind==='Agenda'?rows.filter(x=>x&&typeof x.title==='string'&&x.title.trim()&&x.title.length<=120&&validDate(x.date)&&x.date>=today&&x.date<=stop&&(!x.time||/^([01]\d|2[0-3]):[0-5]\d$/.test(x.time))).map(x=>({id:typeof x.id==='string'&&x.id.length>0&&x.id.length<=120?x.id:'',title:x.title,date:x.date,time:x.time||'',passed:x.date===today&&!!x.time&&x.time<clock,rank:0})):selected;
   if(source.kind!=='Priorités')for(const item of daily){const card=toCard(item),group=source.kind==='Captures'?'captures':card.timeGroup==='week'||card.timeGroup==='later'?'future':card.timeGroup;dailyGroups[group]?.push(card)}
  }
  const ordered=shown.slice().sort((a,b)=>(a.rank<=2?0:1)-(b.rank<=2?0:1)||(a.rank<=2&&b.rank<=2?a.rank-b.rank:0)||Number(pinnedItem(source,b))-Number(pinnedItem(source,a))||a.rank-b.rank);
  for(const item of ordered.slice(0,expanded?limit:source.limit))results.push(toCard(item));
 }
 counts.Urgentes=urgentTotal;
 counts['Aujourd’hui']=todayTotal;counts.Semaine=weekTotal;counts['Sans date']=undatedTotal;counts.Actifs=activeTotal;
 if(scope?.kinds.has('Stock')){const shop=shoppingDigest();if(shop.bad)warnings++;else if(shop.remaining>0)dailyGroups.undated.unshift({kind:'Courses',title:'Reprendre mes courses',next:shop.remaining+' restant(s) · '+shop.checked+' / '+shop.total+' cochés',url:'./kitchen.html#courses',rank:4,timeGroup:'undated'})}
 if(scope?.sport){const sport=sportDigest();if(sport.bad)warnings++;else if(sport.card)dailyGroups.undated.unshift(sport.card)}
 for(const group of ['today','late','future'])dailyGroups[group].sort((a,b)=>Number(!!a.passed)-Number(!!b.passed)||String(a.date||a.due||'').localeCompare(String(b.date||b.due||''))||String(a.time||'99:99').localeCompare(String(b.time||'99:99'))||a.rank-b.rank);
 return {compactDay,dailyGroups,todoActions:todoActions.sort((a,b)=>a.rank-b.rank||Number(b.favorite)-Number(a.favorite)),summaryItems:summaryItems.sort((a,b)=>a.rank-b.rank).slice(0,2),items:results.sort((a,b)=>a.rank-b.rank),pinnedItems:pinnedItems.sort((a,b)=>(a.rank<=2?0:1)-(b.rank<=2?0:1)||a.rank-b.rank),warnings,total,compactVisible,counts,urgentCompact,matchCounts,matchedTotal,matchedCompact,matchedUrgent,matchedUrgentCompact,matchedToday,matchedWeek,matchedUndated,compactToday,compactWeek,compactUndated,matchedActive,compactActive};
}
function node(tag,text,className){
 const x=document.createElement(tag);
 x.textContent=text;
 if(className)x.className=className;
 return x;
}
let expanded=false,selectedKind='all',pageSize=8,searchTerm='',pinMessage='',searchFrame=false,nowSignature='';
const DAY_GROUPS=[['today','Aujourd’hui'],['late','Retards'],['future','À venir'],['undated','Sans date'],['captures','À classer']];
let dayChoice='',dayLimit=2;
function dateLabel(date){return validDate(date)?date.split('-').reverse().join('/'):''}
function renderLocalNow(scope,groups,priorityCount,warnings){
 const panel=$('dailyNow'),list=$('dailyNowList'),status=$('dailyNowStatus'),all=$('dailyNowAll'),tabs=$('dailyNowTabs'),more=$('dailyNowMore');
 if(!panel||!list||!status||!all||!tabs||!more)return;
 panel.hidden=!scope;
 const notice=$('dailyScopeNotice'),noticeText=$('dailyScopeText');
 if(notice&&noticeText){const omitted=scope?[['Agenda','Agenda'],['Maison','Maison'],['Stock','Cuisine'],['Jeux','Jeux']].filter(([kind])=>!scope.kinds.has(kind)).map(([,label])=>label):[];if(scope&&!scope.sport)omitted.push('Sport');notice.hidden=!scope||(!scope.unknown&&!omitted.length);noticeText.textContent=!scope?'':scope.unknown?'Choix des outils illisible : Ma journée ne consulte que les priorités et les captures. Aucun outil n’est activé automatiquement.':omitted.length?'Non inclus dans Ma journée : '+omitted.join(', ')+'. Leurs données ne sont pas consultées dans ce fil. Elles restent dans les outils.':'';}
 if(!scope){if(nowSignature){list.replaceChildren();tabs.replaceChildren();status.textContent='';nowSignature=''}dayChoice='';dayLimit=2;return}
 const count=DAY_GROUPS.reduce((n,[k])=>n+groups[k].length,0);
 const message=scope.unknown?'Choix des tentacules illisible : seules les priorités et les captures sont lues.':warnings?'Certaines données sont illisibles ; ce fil peut être incomplet.':count?'Dates, tâches et idées de tes outils actifs. Tes priorités restent dans leur liste ci-dessous.':priorityCount?'Aucun rendez-vous, échéance ou capture visible dans tes outils actifs. '+(priorityCount===1?'Ta priorité est ci-dessous.':'Tes '+priorityCount+' priorités sont ci-dessous.'):'Aucune action visible dans tes outils actifs. Ajoute une priorité ou active les outils dont tu as besoin.';
 if(!DAY_GROUPS.some(([k])=>k===dayChoice&&groups[k].length)){dayChoice=DAY_GROUPS.find(([k])=>groups[k].length)?.[0]||'';dayLimit=2}
 const rows=groups[dayChoice]||[],limit=Math.min(rows.length,dayLimit);
 const cards=rows.slice(0,limit).map(item=>{const day=dateLabel(item.date||item.due),label=item.kind==='Agenda'?(item.time?(item.passed?'Heure passée · ':'')+item.time:'Sans heure')+(day?' · '+day:'')+' · Agenda':item.kind==='Captures'?'Capture à classer':(day?day+' · ':item.dateInvalid?'Date à vérifier · ':'')+item.kind;return{url:item.url,title:item.title,label,next:['Captures','Jeux','Stock','Courses','Sport'].includes(item.kind)?item.next:''}});
 const signature=JSON.stringify({message,cards,groupCounts:DAY_GROUPS.map(([k])=>groups[k].length),dayChoice,dayLimit});
 if(signature!==nowSignature){
  nowSignature=signature;status.textContent=message;list.replaceChildren();tabs.replaceChildren();tabs.hidden=!count;
  for(const [k,label] of DAY_GROUPS){const button=node('button',label+' · '+groups[k].length);button.type='button';button.setAttribute('aria-pressed',String(dayChoice===k));button.disabled=!groups[k].length;button.onclick=()=>{dayChoice=k;dayLimit=2;render();tabs.children[DAY_GROUPS.findIndex(([id])=>id===k)]?.focus?.({preventScroll:true})};tabs.append(button)}
  for(const item of cards){const link=node('a','');link.href=item.url;link.append(node('small',item.label),node('strong',item.title));if(item.next)link.append(node('small',item.next));list.append(link)}
  more.hidden=limit===rows.length&&dayLimit===2;more.textContent=limit<rows.length?'Afficher '+Math.min(8,rows.length-limit)+' de plus ('+limit+' / '+rows.length+')':'Replier la liste ('+rows.length+')';more.setAttribute('aria-expanded',String(dayLimit>2));more.onclick=()=>{dayLimit=limit<rows.length?Math.min(rows.length,dayLimit+8):2;render();more.focus?.({preventScroll:true})};
 }
 all.onclick=()=>{selectedKind='all';searchTerm='';expanded=false;pageSize=8;render()};
}
function scheduleSearchRender(){
 if(searchFrame)return;
 if(typeof requestAnimationFrame!=='function'){render();return}
 searchFrame=true;
 requestAnimationFrame(()=>{searchFrame=false;render()});
}
function renderCompactDay(compactDay,warnings,scope,todoActions=[]){
 const dayDate=$('compactDayDate');if(dayDate){const date=new Date();dayDate.textContent=new Intl.DateTimeFormat('fr-FR',{weekday:'short',day:'numeric',month:'short',timeZone:'Europe/Paris'}).format(date);}
 const text=(id,value)=>{const n=$(id);if(n)n.textContent=value};
 const setLink=(node,shortcut,title,fallback,label)=>{
  if(!node)return;node.href=shortcut?.url||fallback;
  node.setAttribute?.('aria-label',label+(title?' · '+title+' · '+(shortcut?.exactTarget?'Ouvrir cette fiche':'Ouvrir la liste source'):' · Ouvrir la liste'));
 };
 const agendaBox=$('compactAgenda');if(agendaBox){const hidden=!!scope&&!scope.kinds.has('Agenda'),a=hidden?null:compactDay.agenda;agendaBox.hidden=hidden;
  const count=hidden?'':(compactDay.agendaError||a?.targetIssue)?'À vérifier':a?a.today+' RDV restant(s) aujourd’hui':'—';
  text('compactAgendaCount',count);text('compactAgendaNext',a?.next?(a.next.next||'')+' · '+a.next.title:'');setLink(agendaBox,a?.shortcut,a?.next?.title,'./agenda.html#events','Agenda local · '+count);
 }
 const priorityBox=$('compactPriority'),p=compactDay.priority,pCount=(compactDay.priorityError||p?.targetIssue)?'À vérifier':p?p.count+compactDay.otherTotal+' à faire':'—';
 text('compactPriorityCount',pCount);text('compactPriorityNext',p?.next?.title||compactDay.nextOther?.title||'');setLink(priorityBox,null,null,'#priorities','To-do locale · '+pCount);
 const partial=!!scope?.unknown||warnings>0||compactDay.targetPartial,next=compactDay.nextOther;
 const count=compactDay.late+' en retard · '+compactDay.otherTotal+' autre(s)'+(partial?' · partiel':'');
 const detail=next?next.kind+' · '+next.title:scope?.unknown?'Choix des outils illisible.':warnings?'Certaines données sont illisibles.':compactDay.targetPartial?'Certaines données sont à vérifier.':'Aucun autre rappel local repéré';
 text('compactActionCount',count);text('compactActionDetail',detail);setLink($('compactAction'),next,next?next.kind+' · '+next.title:'','#activePulse','Autres actions locales · '+count);
}
let todoLimit=20;let todoSignature='';
function renderUnifiedTodo(actions,summary,scope,warnings){const host=$('tasklist');if(!host||!host.querySelectorAll)return;for(const old of host.querySelectorAll('.todo-source-row'))old.remove();const shown=actions.slice(0,todoLimit);for(const item of shown){const row=node('div','','task todo-source-row'),a=node('a','');a.href=item.url;const title=node('strong',item.title),label=node('small',item.kind+' · Ouvrir la fiche source','todo-source-badge');a.append(title,label);if(item.next)a.append(node('small',item.next));row.append(a);const open=node('a','↗','tag');open.href=item.url;open.setAttribute('aria-label','Ouvrir '+item.kind+' : '+item.title);row.append(open);host.append(row)}const more=$('todoMore');if(more){more.hidden=actions.length<=todoLimit;more.textContent='Afficher '+Math.min(20,Math.max(0,actions.length-todoLimit))+' rappels de plus';more.onclick=()=>{todoLimit+=20;render()}}const count=$('count');if(count){const p=summary.priority;count.textContent=(summary.priorityError||p?.targetIssue?'Tâches à vérifier':(p?.count||0)+' tâche(s)')+' · '+summary.otherTotal+' rappel(s)'+(warnings||scope?.unknown?' · partiel':'')}const empty=$('empty');if(empty)empty.hidden=actions.length>0||host.querySelectorAll('.task:not(.todo-source-row)').length>0}
function render(){
 const root=$('activePulseList');if(!root)return;
 const pins=window.BigCthuActionFavorites;
 const allPins=pins?pins.read():{ids:[],blocked:false};
 const scope=scopedKinds();
 if(scope&&SOURCES.some(source=>source.kind===selectedKind)&&!scope.kinds.has(selectedKind)){selectedKind='all';expanded=false;pageSize=8}
 const pinState=scope?{...allPins,ids:allPins.ids.filter(reference=>scope.kinds.has(String(reference).split(':')[0]))}:allPins;
 const {compactDay,dailyGroups,todoActions,items,pinnedItems,warnings,total,compactVisible,counts,urgentCompact,matchCounts,matchedTotal,matchedCompact,matchedUrgent,matchedUrgentCompact,matchedToday,matchedWeek,matchedUndated,compactToday,compactWeek,compactUndated,matchedActive,compactActive}=collect(expanded,pageSize,selectedKind,searchTerm,pinState.ids,scope);
 renderLocalNow(scope,dailyGroups,counts.Priorités||0,warnings);
 // Compact home projection from the existing action pass; no extra storage read or new state.
 renderCompactDay(compactDay,warnings,scope,todoActions);renderUnifiedTodo(todoActions,compactDay,scope,warnings);

 const visible=(selectedKind==='all'?items:selectedKind==='Urgentes'?items.filter(item=>item.rank<=2):selectedKind==='Aujourd’hui'?items.filter(item=>['late','today'].includes(item.timeGroup)):selectedKind==='Semaine'?items.filter(item=>['late','today','week'].includes(item.timeGroup)):selectedKind==='Sans date'?items.filter(item=>item.timeGroup==='undated'):selectedKind==='Actifs'?items.filter(item=>['Maison','Musique'].includes(item.kind)&&['doing','active'].includes(item.status)):items.filter(item=>item.kind===selectedKind)).slice().sort((a,b)=>(a.rank<=2?0:1)-(b.rank<=2?0:1)||(a.rank<=2&&b.rank<=2?a.rank-b.rank:0)||Number(b.favorite)-Number(a.favorite)||a.rank-b.rank);
 const available=selectedKind==='all'?matchedTotal:selectedKind==='Urgentes'?matchedUrgent:selectedKind==='Aujourd’hui'?matchedToday:selectedKind==='Semaine'?matchedWeek:selectedKind==='Sans date'?matchedUndated:selectedKind==='Actifs'?matchedActive:(matchCounts[selectedKind]||0);
 const compact=selectedKind==='all'?matchedCompact:selectedKind==='Urgentes'?matchedUrgentCompact:selectedKind==='Aujourd’hui'?compactToday:selectedKind==='Semaine'?compactWeek:selectedKind==='Sans date'?compactUndated:selectedKind==='Actifs'?compactActive:Math.min(available,2);
 root.replaceChildren();
 const count=$('activePulseCount');if(count)count.textContent=available===visible.length?available+' action'+(available>1?'s':'')+' retrouvée'+(available>1?'s':''):available+' actions · '+visible.length+' affichées';
 const heroCount=$('cinemaPulseCount');const localCount=$('cockpitLocalCount');if(localCount)localCount.textContent=total?total+' action'+(total===1?'':'s')+' à reprendre':warnings?'Actions à vérifier':'Aucune action en attente';
 if(heroCount)heroCount.textContent=total===0?(warnings?'Certaines actions indisponibles':'Aucune action en attente'):total+' action'+(total>1?'s':'')+' à reprendre';
 if(!visible.length)root.append(node('p',warnings?'Certaines données sont illisibles : impossible de garantir que tout est à jour.':searchTerm?'Aucune action ne correspond à la recherche. Efface le filtre pour revenir aux rappels.':selectedKind==='all'?(scope?'Aucune action à reprendre dans les tentacules actives et les outils transversaux.':'Aucune action en attente dans tes modules locaux. Tu peux simplement continuer ta journée.'):'Aucune action en attente dans cette catégorie.','muted'));
 const pinAction=(reference)=>{if(!pins||!reference)return;const outcome=pins.toggle(reference);pinMessage=outcome.message;if(outcome.ok)render();else{const status=$('activePulsePinStatus');if(status)status.textContent=pinMessage}};
 const pinnedHost=$('activePulsePinned'),pinnedWrap=$('activePulsePinnedWrap');
 if(pinnedWrap)pinnedWrap.hidden=!pinnedItems.length;
 if(pinnedHost){pinnedHost.replaceChildren();for(const item of pinnedItems.slice(0,6)){
   const link=node('a','★ '+item.kind+' · '+item.title.slice(0,75),'active-pulse-pinned-link');link.href=item.url;pinnedHost.append(link);
  }
  if(pinnedItems.length>6)pinnedHost.append(node('span','+'+(pinnedItems.length-6)+' autres favoris épinglés','muted'));
 }
 for(const item of visible){
  const card=node('div','','active-pulse-card'+(item.favorite?' is-pinned':''));
  const link=node('a','','active-pulse-item'+(item.rank<=2?' is-urgent':''));
  link.href=item.url;
  const timeLabel=item.timeGroup==='late'?'En retard · ':item.timeGroup==='today'&&item.kind!=='Priorités'?'Aujourd’hui · ':item.timeGroup==='week'?'Cette semaine · ':'';
  link.append(node('small',(item.favorite?'★ ':'')+timeLabel+item.kind),node('strong',item.title));
  if(item.next)link.append(node('span',item.next,'active-pulse-next'));
  card.append(link);
  if(item.favoriteKey){const button=node('button',item.favorite?'★':'☆','active-pulse-star');
   button.type='button';button.setAttribute('aria-label',(item.favorite?'Retirer des favoris : ':'Épingler : ')+item.title.slice(0,100));
   button.setAttribute('aria-pressed',item.favorite?'true':'false');button.title=item.favorite?'Retirer des favoris':'Épingler cette action';
   button.onclick=()=>pinAction(item.favoriteKey);button.disabled=pinState.blocked||!pins;
   card.append(button);
  }
  root.append(card);
 }
 const toggle=$('activePulseToggle');
 if(toggle){toggle.hidden=available<=compact;toggle.textContent=expanded?(visible.length<available&&pageSize<48?'Afficher encore':'Afficher moins'):'Afficher plus d’actions';toggle.setAttribute('aria-expanded',expanded?'true':'false');toggle.onclick=()=>{if(!expanded){expanded=true;pageSize=8}else if(visible.length<available&&pageSize<48){pageSize=Math.min(48,pageSize+16)}else{expanded=false;pageSize=8}render()}}
 const category=$('activePulseCategory');if(category){for(const option of Array.from(category.options||[])){const hidden=!!scope&&SOURCES.some(source=>source.kind===option.value)&&!scope.kinds.has(option.value);option.disabled=hidden;option.hidden=hidden}category.value=selectedKind;category.onchange=()=>{selectedKind=category.value;expanded=false;pageSize=8;render()}}
 const fast=[['activePulseToday','Aujourd’hui'],['activePulseWeek','Semaine'],['activePulseActive','Actifs']];
 for(const [id,kind] of fast){const button=$(id);if(!button)continue;button.setAttribute('aria-pressed',selectedKind===kind?'true':'false');button.onclick=()=>{selectedKind=selectedKind===kind?'all':kind;expanded=false;pageSize=8;render()}}
 const search=$('activePulseSearch');if(search){if(search.value!==searchTerm)search.value=searchTerm;search.oninput=()=>{const next=search.value.slice(0,100);if(next===searchTerm)return;searchTerm=next;expanded=false;pageSize=8;scheduleSearchRender()};search.onkeydown=e=>{if(e.key==='Escape'&&searchTerm){searchTerm='';expanded=false;pageSize=8;render()}}}
 const clear=$('activePulseClear');if(clear){clear.hidden=!searchTerm;clear.onclick=()=>{searchTerm='';expanded=false;pageSize=8;render();if(search&&typeof search.focus==='function')search.focus()}}
 const pinPick=$('activePulsePinPick'),pinButton=$('activePulsePinButton'),pinStatus=$('activePulsePinStatus');
 if(pinPick&&pinButton){
  const previous=pinPick.value;
  pinPick.replaceChildren();
  for(const item of visible){if(!item.favoriteKey)continue;
   const option=node('option',(item.favorite?'★ ':'')+item.kind+' · '+item.title.slice(0,65));option.value=item.favoriteKey;pinPick.append(option);
  }
  for(const reference of pinState.ids){
   if(visible.some(item=>item.favoriteKey===reference))continue;
   const option=node('option','★ Favori hors sélection · '+reference.split(':')[0]);option.value=reference;pinPick.append(option);
  }
  const choices=[...visible.filter(item=>item.favoriteKey).map(item=>item.favoriteKey),...pinState.ids];
  const current=choices.includes(previous)?previous:(choices[0]||'');
  pinPick.value=current;
  const updatePinButton=()=>{const pinned=pinState.ids.includes(pinPick.value);pinButton.textContent=pinned?'Retirer des favoris':'Épingler cette action';pinButton.disabled=!pinPick.value||pinState.blocked||!pins};
  pinPick.onchange=updatePinButton;updatePinButton();
  pinButton.onclick=()=>pinAction(pinPick.value);
 }
 if(pinStatus)pinStatus.textContent=pinState.blocked?'Favoris locaux illisibles : aucun favori ne sera modifié.':pinMessage;
 const status=$('activePulseStatus');
 if(status)status.textContent=scope?.unknown?'Choix des tentacules illisible : seules les priorités et les captures sont lues.':warnings?'Certaines données locales sont illisibles ; aucune n’a été modifiée.':available>visible.length?'Affichage de '+visible.length+' sur '+available+' actions. Rappels lus localement, sans copie.':'Rappels lus localement, sans copie ni synchronisation.';
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',render,{once:true});else render();
window.addEventListener('pageshow',render);
window.addEventListener('focus',render);
document.addEventListener('bigcthu:changes',render);document.addEventListener('bigcthu:todo-render',render);
document.addEventListener('bigcthu:pulse-scope',render);
window.addEventListener('storage',e=>{if(e.key===null||e.key===SHOP_KEY||e.key===SPORT_KEY||SOURCES.some(s=>s.key===e.key))render()});
})();