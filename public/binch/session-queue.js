/* Local intentions only. Source records are never written or embedded. */
(() => {
 'use strict';
 const prefix = 'binch.queue.v1.';
 const states = ['À faire', 'En cours', 'Fait'];
 const clean = x => typeof x === 'string' ? x.trim() : '';
 const fold = x => clean(x).normalize('NFC').toLowerCase();
 const valid = id => typeof id === 'string' && /^(q:[1-9]\d{0,15}|p:[\w-]{1,100})$/.test(id);
 function decode(raw) {
   if (raw === null) return [];
   const data = JSON.parse(raw);
   if (data?.version !== 1 || !Array.isArray(data.rows) || data.rows.length > 220 ||
       !data.rows.every(r => valid(r?.id) && [0,1,2].includes(r.state)) ||
       new Set(data.rows.map(r => r.id)).size !== data.rows.length) throw Error('Invalid queue');
   return data.rows;
 }
 function change(rows, id, action) {
   const next = rows.slice();
   const i = rows.findIndex(r => r.id === id);
   if (i < 0) {
     if (action === 'add' && valid(id) && rows.length < 220) next.push({id,state:0});
   } else if (action === 'remove') next.splice(i,1);
   else if ([0,1,2].includes(action)) next[i] = {id,state:action};
   else {
     const j = i + (action === 'up' ? -1 : action === 'down' ? 1 : 0);
     if (next[j]) [next[i],next[j]] = [next[j],next[i]];
   }
   return next;
 }
 function journal(last, name, realm) {
   if (!fold(name) || fold(last?.name) !== fold(name) || fold(last.realm) !== fold(realm) ||
       !['GetQuestLogTitle','C_QuestLog.GetInfo'].includes(last.questLogAPI) ||
       !Array.isArray(last.questLog)) return [];
   return last.questLog.slice(0,100).filter(q => Number.isSafeInteger(q?.id) && q.id > 0 && clean(q.title));
 }
 // A route is an optional extension of the v1 queue, under the same character lock.
 const budgets=[15,30,60], slots=[5,10,15,20,25,30,45,60], maxSteps=24;
 function routePlan(raw){
   const data=raw===null?{}:JSON.parse(raw);
   if(!Object.hasOwn(data,'route'))return {budget:30,steps:[]};
   const plan=data.route;
   const exact=(value,keys)=>value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===keys.length&&keys.every(k=>Object.hasOwn(value,k));
   if(!exact(plan,['budget','steps'])||!budgets.includes(plan.budget)||!Array.isArray(plan.steps)||plan.steps.length>maxSteps||
      !plan.steps.every(s=>exact(s,['id','minutes','zone'])&&valid(s.id)&&slots.includes(s.minutes)&&typeof s.zone==='string'&&s.zone.length<=80)||
      new Set(plan.steps.map(s=>s.id)).size!==plan.steps.length)throw Error('Invalid route');
   return plan;
 }
 // Keep historical observations usable for planning, but never treat an invalid
 // or future timestamp as dated evidence (same bounds as BinchCapture.state).
 function validCaptureDate(last,now=Date.now()){
   const ms=typeof last?.capturedAt==='string'?Date.parse(last.capturedAt):NaN;
   return Number.isSafeInteger(ms)&&ms>=Date.UTC(2004,0,1)&&ms<=now+5*60000;
 }
 function routeSources(last,personal,titles,rows,readable,zones){
   const sources=new Map(),states=new Map(rows.map(r=>[r.id,r.state]));
   const completed=new Set((Array.isArray(last?.questIdList)?last.questIdList:[]).map(String));
   const put=(id,zone,reason)=>{
     if(!titles.has(id))return;
     const state=states.get(id);
     sources.set(id,{title:titles.get(id),zone,state,reason:reason||(state===2?'Fait dans la file':'')});
   };
   if(readable)for(const q of last.questLog){
     const reason=!validCaptureDate(last)?'Capture non datée':completed.has(String(q.id))?'Déjà validée selon la capture':
       q.complete?'Prête à rendre':'';
     put('q:'+q.id,'',reason);
   }
   if(Array.isArray(personal))for(const item of personal.slice(0,120)){
     if(item&&!item.done){
       const zone=clean(item.zone);
       put('p:'+item.id,!zones||zones.has(zone)?zone:'','');
     }
   }
   return sources;
 }
 const zoneFor=(step,sources,zones)=>{
   const zone=step.zone||sources.get(step.id)?.zone||'';
   return !zones||zones.has(zone)?zone:'';
 };
 function itinerary(plan,sources,zones){
   let used=0;
   const transfer=[];
   const lines=plan.steps.map(step=>{
     const src=sources.get(step.id);
     const reason=src?src.reason:step.id.startsWith('q:')?'Non observée dans le journal':'Objectif fermé ou absent';
     const zone=zoneFor(step,sources,zones);
     if(reason)return {step,src,zone,reason};
     if(used+step.minutes>plan.budget)return {step,src,zone,reason:'Hors budget'};
     used+=step.minutes;
     if(src.state===undefined)transfer.push(step.id);
     return {step,src,zone,end:used};
   });
   return {used,lines,transfer};
 }
 function grouped(steps,sources,zones){
   const zone=s=>zoneFor(s,sources,zones);
   const order=new Map();
   for(const step of steps)if(!order.has(zone(step)))order.set(zone(step),order.size);
   const rank=s=>zone(s)?order.get(zone(s)):Infinity;
   return [...steps].sort((a,b)=>rank(a)-rank(b));
 }
 function fillPlan(plan,sources,minutes){
   const steps=plan.steps.slice(),seen=new Set(steps.map(s=>s.id));
   let left=plan.budget-itinerary(plan,sources).used;
   for(const [id,src] of sources){
     if(left<minutes||steps.length>=maxSteps)break;
     if(src.reason||seen.has(id))continue;
     steps.push({id,minutes,zone:''});
     left-=minutes;
   }
   return {...plan,steps};
 }
 // Progress is derived from the route and the local queue only. A capture
 // can make an item unavailable, but can never count as a local completion.
 function routeProgress(plan,sources,rows,zones){
   const fromQueue=new Map(rows.map(r=>[r.id,r.state]));
   const {lines}=itinerary(plan,sources,zones);
   const entries=lines.map(line=>{
     const local=fromQueue.get(line.step.id);
     const kind=local===2?'done':line.reason?'reserve':local===1?'running':'planned';
     return {...line,local,kind};
   });
   const count=kind=>entries.filter(e=>e.kind===kind).length;
   const next=entries.find(e=>e.kind==='running')||entries.find(e=>e.kind==='planned')||null;
   return {entries,done:count('done'),running:count('running'),planned:count('planned'),reserve:count('reserve'),next};
 }
 function routeStateChange(plan,sources,rows,id,target,zones){
   const line=routeProgress(plan,sources,rows,zones).entries.find(e=>e.step.id===id);
   if(!line||line.local===undefined||![0,1,2].includes(target)||line.local===target)return null;
   // Reopening a local mark is always possible. Starting/finishing requires
   // a retained, eligible step, not a stale capture, reserve or removed row.
   if(target!==0&&(line.reason||line.local===2))return null;
   return change(rows,id,target);
 }
 // Start only the first eligible (and not yet transferred) step. Keep the
 // plan untouched and insert the queue row and its state in the same write.
 function startPlannedRoute(plan,sources,rows,id,zones){
   const next=routeProgress(plan,sources,rows,zones).next;
   if(!next||next.step.id!==id||next.kind!=='planned'||next.local!==undefined||
      !valid(id)||rows.length>=220||rows.some(r=>r.id===id))return null;
   return [...rows,{id,state:1}];
 }
 function routeBrief(plan,sources,rows,zones){
   const progress=routeProgress(plan,sources,rows,zones);
   return {
     total:progress.entries.length, done:progress.done, running:progress.running,
     planned:progress.planned, reserve:progress.reserve, budget:plan.budget,
     next:progress.next?{kind:progress.next.kind,title:progress.next.src.title,
       minutes:progress.next.step.minutes,zone:progress.next.zone||'',needsTransfer:progress.next.local===undefined}:null
   };
 }
 // A route check reads the capture, never the character form or the import time.
 function inspectReturn(parts,last,readable,plan,rows,personal,now=Date.now()){
   const [name,realm,race,cls]=parts;
   const exact=!!(name&&realm&&race&&cls&&fold(last?.name)===fold(name)&&fold(last?.realm)===fold(realm)&&
     JSON.stringify(last?.queueProfile)===JSON.stringify([race,cls]));
   const dated=exact&&validCaptureDate(last,now);
   const old=dated&&now-Date.parse(last.capturedAt)>=86400000;
   const delta=last?.sessionDelta,ref=delta?.reference;
   const paired=dated&&delta?.to===last.capturedAt&&validCaptureDate({capturedAt:delta?.from},now)&&
     Date.parse(delta.from)<Date.parse(last.capturedAt)&&
     JSON.stringify(ref?.identity)===JSON.stringify([fold(name),fold(realm),race,cls]);
   const validLog=log=>Array.isArray(log)&&log.length<=100&&log.every(q=>Number.isSafeInteger(q?.id)&&q.id>0&&
     typeof q.complete==='boolean'&&clean(q.title))&&new Set(log.map(q=>q.id)).size===log.length;
   const current=dated&&readable&&validLog(last.questLog)?last.questLog:null;
   const prior=paired&&validLog(ref.log)?ref.log:null;
   const flags=new Set(dated&&Array.isArray(last.questIdList)?last.questIdList.filter(x=>typeof x==='string'&&/^[1-9]\d{0,7}$/.test(x)):[]);
   const byId=new Map(rows.map(row=>[row.id,row.state]));
   const ids=new Set([...plan.steps.map(s=>s.id),...byId.keys()]);
   const lines=[];
   for(const id of ids){
     const state=byId.get(id);
     const manual=id.startsWith('p:');
     const token=id.slice(2);
     let title,kind,detail,conflict=false;
     if(manual){
       const item=Array.isArray(personal)&&personal.find(x=>x&&String(x.id)===token);
       title=clean(item?.title).slice(0,100)||'Objectif '+token;
       kind=!item||!clean(item.title)?'unknown':item.done?'closed':'manual';
       detail=kind==='unknown'?'Objectif local introuvable':kind==='closed'?'Objectif personnel coché':'Objectif personnel ouvert';
       conflict=kind==='closed'&&state!==2;
     }else{
       const find=log=>log?.find(q=>String(q.id)===token);
       const q=find(current),before=find(prior);
       const flagged=flags.has(token);
       title=clean(q?.title||before?.title).slice(0,160)||'Quête #'+token;
       kind=!dated?'unknown':flagged&&q?'conflict':flagged?'flag':!current?'unknown':
         !q?'absent':q.complete?'ready':'active';
       detail={
         unknown:!exact?'Identité non confirmée':!dated?'Date non fiable':'Journal indisponible',
         conflict:'Signalée validée et encore dans le journal',
         flag:'Identifiant signalé validé par l’export',
         absent:'Absente du journal · issue inconnue',
         ready:'Prête à rendre',
         active:'En cours au relevé'
       }[kind];
       if(prior&&current){
         if(before&&!q)detail='Plus au journal · '+(flagged?'signalée validée':'issue inconnue');
         if(!before&&q)detail='Apparue · '+detail;
         if(before&&q&&q.complete!==before.complete&&!flagged)
           detail=q.complete?'Devenue prête à rendre':'De nouveau en cours';
       }
       conflict=kind==='conflict'||(state===2&&!!q)||(kind==='flag'&&state!==2);
     }
     lines.push({id,title,kind,detail,state,manual,conflict});
   }
   return {dated,old,from:paired?delta.from:null,to:dated?last.capturedAt:null,lines};
 }
 // Remises: a read-only lane separate from the local planning/decision state.
 // No destination is inferred from the player's current zone or quest title.
 function turnIns(parts,last,plan,rows,zones=new Map(),now=Date.now()){
   const [name,realm,race,cls]=parts;
   const exact=!!(name&&realm&&race&&cls&&fold(last?.name)===fold(name)&&fold(last?.realm)===fold(realm)&&
     JSON.stringify(last?.queueProfile)===JSON.stringify([race,cls]));
   const dated=exact&&validCaptureDate(last,now);
   const unknown=reason=>({known:false,reason,old:false,capturedAt:null,ready:[],conflicts:[]});
   if(!exact)return unknown('Identité complète de la capture non confirmée.');
   if(!dated)return unknown('Date du relevé de jeu non fiable.');
   const log=last.questLog;
   if(!['GetQuestLogTitle','C_QuestLog.GetInfo'].includes(last.questLogAPI)||!Array.isArray(log)||log.length>100||
     !log.every(q=>Number.isSafeInteger(q?.id)&&q.id>0&&typeof q.complete==='boolean'&&clean(q.title))||
     new Set(log.map(q=>q.id)).size!==log.length)return unknown('Journal indisponible : aucune remise déduite.');
   const flagsKnown=Array.isArray(last.questIdList)&&last.questIdList.every(id=>typeof id==='string'&&/^[1-9]\d{0,7}$/.test(id));
   const flagged=new Set(flagsKnown?last.questIdList:[]);
   const planned=new Map(plan.steps.map((step,i)=>[step.id,{step,i}]));
   const local=new Map(rows.map(r=>[r.id,r.state]));
   const ready=[],conflicts=[];
   for(const quest of log){
     const id='q:'+quest.id, flag=flagged.has(String(quest.id));
     // Even a non-ready quest can contradict the validation list.
     if(!quest.complete&&!flag)continue;
     const inRoute=planned.get(id),zone=inRoute?.step.zone||'';
     const item={id,title:clean(quest.title).slice(0,160),ready:quest.complete,flag,
       zone:zones.has(zone)?zone:'',zoneLabel:zones.get(zone)||'',rank:inRoute?.i??null,
       local:local.get(id)??null};
     (flag?conflicts:ready).push(item);
   }
   const rank=(a,b)=>(a.rank??Infinity)-(b.rank??Infinity)||0;
   ready.sort(rank);conflicts.sort(rank);
   return {known:true,reason:'',flagsKnown,old:now-Date.parse(last.capturedAt)>=86400000,
     capturedAt:last.capturedAt,ready,conflicts};
 }
 function turnInsText(report,parts){
   if(!report.known)return '';
   const line=x=>'#'+x.id.slice(2)+' '+x.title.replace(/\s+/g,' ')+
     (x.zoneLabel?' · Zone choisie : '+x.zoneLabel:' · Zone à vérifier');
   return ['LA BINCH — REMISES À VÉRIFIER',parts.filter(Boolean).join(' · '),
     'Relevé de jeu : '+report.capturedAt+(report.old?' (ancien)':''),
     'Journal importé, pas un suivi en jeu. Aucune remise certifiée.',
     ...(!report.flagsKnown?['Indicateurs de validation non exploitables.']:[]),
     'Prêtes à rendre selon le relevé ('+report.ready.length+')',
     ...report.ready.map(x=>'[ ] '+line(x)),
     'Contradictions à vérifier ('+report.conflicts.length+')',
     ...report.conflicts.map(x=>'[?] '+line(x)+' · signalée validée et au journal')].join('\n');
 }
 // Only explicit decisions in this panel enter the undo stack. Any other
 // state change on that row invalidates its history, including remove/re-add.
 function decisions(data){
   if(!Object.hasOwn(data,'decisions'))return [];
   const log=data.decisions;
   if(!Array.isArray(log)||log.length>32||!log.every(e=>valid(e?.id)&&[0,1,2].includes(e.before)&&
      [0,2].includes(e.after)&&e.before!==e.after&&Number.isSafeInteger(e.at)&&e.at>0&&e.at<8640000000000000))
     throw Error('Historique local illisible');
   return log;
 }
 function decide(data,id,action,at=Date.now()){
   const log=decisions(data),entry=log.at(-1),row=data.rows.find(r=>r.id===id);
   if(!row||!valid(id))throw Error('Ligne absente');
   if(action==='undo'){
     if(entry?.id!==id||row.state!==entry.after)throw Error('Décision périmée');
     return {...data,rows:change(data.rows,id,entry.before),decisions:log.slice(0,-1)};
   }
   if(action!=='toggle')throw Error('Action inconnue');
   const after=row.state===2?0:2;
   return {...data,rows:change(data.rows,id,after),decisions:[...log,{id,before:row.state,after,at}].slice(-32)};
 }

 // An explicit journal shortcut is bound to the exact active profile, journal and local queue.
 // It only selects an existing UI control; it does not create a route or queue row.
 function journalPlanChoice(detail,parts,profile,last,raw,plan,sources,rows,now=Date.now()){
   if(!profile||typeof profile!=='object'||!detail||!['prepare','existing'].includes(detail.kind)||!valid(detail.id)||!detail.id.startsWith('q:')||
      !Array.isArray(parts)||parts.length!==4||!parts.every(Boolean)||JSON.stringify(parts)!==JSON.stringify(detail.identity))return null;
   const stamp=JSON.stringify([profile.data?.pseudo,profile.data?.realm,profile.race,profile.classe,last,raw]);
   if(stamp!==detail.stamp)return null;try{if(JSON.stringify(routePlan(raw))!==JSON.stringify(plan)||JSON.stringify(decode(raw))!==JSON.stringify(rows))return null}catch{return null}
   if(!turnIns(parts,last,plan,rows,new Map(),now).known)return null;
   const quest=last.questLog.find(q=>'q:'+q.id===detail.id);
   if(!quest)return null;
   const existing=plan.steps.some(s=>s.id===detail.id),source=sources.get(detail.id);
   if(detail.kind==='existing'&&existing)return {id:detail.id,kind:'existing',title:clean(quest.title).slice(0,160)};
   if(detail.kind!=='prepare'||existing||plan.steps.length>=maxSteps||!source||source.reason||quest.complete!==false||
      (Array.isArray(last.questIdList)&&last.questIdList.some(id=>String(id)===String(quest.id)))||rows.some(row=>row.id===detail.id&&row.state===2))return null;
   return {id:detail.id,kind:'prepare',title:clean(quest.title).slice(0,160)};
 }

 if (typeof document === 'undefined') {
   module.exports = {turnIns,turnInsText,inspectReturn,decisions,decide,decode,change,journal,routePlan,routeSources,itinerary,grouped,fillPlan,routeProgress,routeStateChange,startPlannedRoute,routeBrief,journalPlanChoice};
   return;
 }
 const read = key => {
   const raw = localStorage.getItem(key);
   try { return JSON.parse(raw); } catch { return null; }
 };
 // Legacy profiles omit realm even after a bridge import.
 function active() {
   const profile = read('grimoire.hub.v3') || {};
   const last = read('grimoire.bridge.last');
   const name = clean(profile.data?.pseudo) || 'Aventurier';
   const realm = clean(profile.data?.realm) || (fold(last?.name) === fold(name) ? clean(last.realm) : '');
   return prefix + JSON.stringify([name.toLowerCase(),fold(realm),clean(profile.race),clean(profile.classe)]);
 }
 function identity(key) {
   const parts = JSON.parse(key.slice(prefix.length));
   if (!Array.isArray(parts) || parts.length !== 4 || !parts.every(v => typeof v === 'string' && v.length <= 120)) throw Error();
   return parts;
 }
 function sources(key) {
   const [name,realm,race,cls] = identity(key);
   const titles = new Map();
   for (const q of journal(capture(key),name,realm))
     titles.set('q:'+q.id, 'Quête · '+clean(q.title).slice(0,160));
   const personal = read('binch.custom.objectives.v1.'+[name,race,cls].map(encodeURIComponent).join('.'));
   if (Array.isArray(personal)) for (const item of personal.slice(0,120)) {
     if (valid('p:'+item?.id) && item?.id && clean(item.title) && !item.done)
       titles.set('p:'+item.id,'Perso · '+clean(item.title).slice(0,100));
   }
   return titles;
 }
 // Resolve archived references only for the character shown in the selector.
 function capture(key){
   const [name,realm,race,cls]=identity(key);
   const matches=x=>x&&fold(x.name)===fold(name)&&fold(x.realm)===fold(realm);
   const last=read('grimoire.bridge.last');
   if(matches(last)&&(last.queueProfile?JSON.stringify(last.queueProfile)===JSON.stringify([race,cls]):key===active()))return last;
   const parked=read('grimoire.bridge.parked.v1.'+JSON.stringify([fold(name),fold(realm)]));
   return matches(parked)&&JSON.stringify(parked.queueProfile)===JSON.stringify([race,cls])?parked:null;
 }
 function candidates(last,titles,rows){
   const inFile=new Set(rows.map(r=>r.id));
   const available=new Map();
   if(window.BinchCaptureDelta?.readableLog(last)){
     const done=new Set((Array.isArray(last.questIdList)?last.questIdList:[]).map(String));
     for(const q of last.questLog){
       const id='q:'+q.id;
       if(q.complete===false&&!done.has(String(q.id))&&titles.has(id)&&!inFile.has(id))
         available.set(id,titles.get(id));
     }
   }
   for(const [id,title] of titles)if(id.startsWith('p:')&&!inFile.has(id))available.set(id,title);
   return available;
 }
 function review(host,last,available,capacity,commit){
   const el=(tag,text)=>{const node=document.createElement(tag);node.textContent=text;return node};
   const report=el('details','');
   report.className='bq-report';
   const header=el('summary','Bilan des imports · préparer la file');
   report.append(header,el('strong','Observé dans GrimoireSync'));
   const api=window.BinchCaptureDelta;
   const lines=last&&api?.summary?api.summary(last):['Aucune capture correspondante sur cet appareil.'];
   for(const line of lines)report.append(el('p',line));
   const selected=new Set();
   const send=el('button','Ajouter à la file');
   send.type='button';
   send.disabled=true;
   const hint=el('p','');
   hint.setAttribute('role','status');
   for(const [prefix,name] of [['q:','Quêtes encore en cours'],['p:','Intentions locales · objectifs ouverts']]){
     const group=el('fieldset','');
     group.append(el('legend',name));
     for(const [id,title] of available){
       if(!id.startsWith(prefix))continue;
       const label=el('label',''),input=document.createElement('input');
       input.type='checkbox';
       input.value=id;
       input.onchange=()=>{
         if(input.checked)selected.add(id);else selected.delete(id);
         send.disabled=!selected.size||selected.size>capacity;
         hint.textContent=selected.size>capacity?'Places restantes : '+capacity:selected.size+' sélectionné(s) · ajout dans l’ordre des coches';
       };
       label.append(input,el('span',title));
       group.append(label);
     }
     if(group.children.length===1)group.append(el('p',prefix==='q:'&&!api?.readableLog(last)?'Journal non lisible.':'Aucun nouvel élément à ajouter.'));
     report.append(group);
   }
   if(available.size){
     send.onclick=()=>{if(!send.disabled){send.disabled=true;commit([...selected])}};
     report.append(hint,send);
   }
   report.append(el('p','Les entrées déjà dans la file et les quêtes prêtes à rendre sont exclues de la sélection.'));
   host.replaceChildren(report);
 }
 function routeContext(key,last,titles,rows,plan={steps:[]}){
   const [name,,race,cls]=identity(key);
   const personal=read('binch.custom.objectives.v1.'+[name,race,cls].map(encodeURIComponent).join('.'));
   const readable=!!window.BinchCaptureDelta?.readableLog(last);
   const zones=new Map();
   for(const z of window.GRIMOIRE_ZONES||[])if(clean(z?.id)&&z.id.length<=80&&clean(z.name))zones.set(z.id,z.name);
   const items=routeSources(last,personal,titles,rows,readable,zones);
   const sources=new Map();
   for(const {id} of rows)if(items.has(id))sources.set(id,items.get(id));
   for(const [id,src] of items)sources.set(id,src);
   const audit=inspectReturn(identity(key),last,readable,plan,rows,personal);
   const remises=turnIns(identity(key),last,plan,rows,zones);
   const signature=JSON.stringify([last?.capturedAt,last?.updated,last?.zone,readable,[...sources],audit]);
   return {audit,remises,sources,last,readable,zones,rows,room:220-rows.length,signature};
 }
 // The dashboard reads only the ACTIVE full character identity. It never
 // opens an archived route implicitly and never writes to the storage.
 function activeRouteBrief(){
   try{
     const key=active(),raw=localStorage.getItem(key),rows=decode(raw),plan=routePlan(raw);
     const context=routeContext(key,capture(key),sources(key),rows,plan);
     const brief=routeBrief(plan,context.sources,rows,context.zones);
     if(brief.next)brief.next.zone=context.zones.get(brief.next.zone)||'';
     return {...brief,remises:{known:context.remises.known,ready:context.remises.ready.length,conflicts:context.remises.conflicts.length,flagsKnown:context.remises.flagsKnown===true,old:context.remises.old},gaps:context.audit.lines.filter(x=>x.conflict).length,old:context.audit.old,identity:identity(key).slice(0,2).filter(Boolean).join(' · ')};
   }catch{return null;}
 }
 window.BinchRouteResume=Object.freeze({summary:activeRouteBrief});
 function routeView(panel,plan,context,save,feedback,updateState,openTurnIns,openQuest,journalChoice=null,journalDetail=null,requireChoice=false,onManualChoice=()=>{}){
   const {sources,last,readable,zones,rows,room}=context;
   const {lines,used,transfer}=itinerary(plan,sources,zones);
   const el=(tag,text='')=>{const n=document.createElement(tag);n.textContent=text;return n};
   const button=(text,action,disabled=false)=>{
     const b=el('button',text);
     b.type='button';b.disabled=disabled;b.onclick=action;return b;
   };
   const select=(label,choices,value)=>{
     const s=el('select');s.setAttribute('aria-label',label);
     for(const [v,t] of choices)s.add(new Option(t,v));
     s.value=String(value);return s;
   };
   const times=slots.map(m=>[m,m+' min']);
   const zoneName=id=>zones.get(id)||'Zone inconnue';
   const summary=el('summary','Ma route · '+used+' / '+plan.budget+' min');
   const note=el('p',feedback);
   note.setAttribute('role','status');
   const meter=el('progress');
   meter.max=plan.budget;meter.value=used;meter.setAttribute('aria-label','Minutes prévues');
   const controls=el('div');
   for(const minutes of budgets){
     const b=button(minutes+' min',()=>save({...plan,budget:minutes},'budget-'+minutes));
     b.dataset.focus='budget-'+minutes;
     b.setAttribute('aria-pressed',String(plan.budget===minutes));controls.append(b);
   }
   const stamp=last&&window.BinchCapture?window.BinchCapture.label(window.BinchCapture.state(last)):'Aucune capture datée';
   const area=clean(last?.zone);
   const dated=validCaptureDate(last);
   const origin=el('p',stamp+(dated?' · Position au relevé : '+(area&&fold(area)!=='unknown'?area:'inconnue'):' · Position non confirmée.'));
   const ready=context.remises.ready.length;
   const info=el('p',context.remises.known?'Journal au relevé · '+ready+' prête(s) à rendre, hors sélection · '+context.remises.conflicts.length+' contradiction(s). Vérifie en jeu si le relevé est ancien.':
     readable&&dated?'Journal disponible · identité complète des remises non confirmée. Les remises restent à vérifier.':
     'Journal non daté ou indisponible · seuls les objectifs personnels ouverts sont proposés.');
   panel.replaceChildren(summary,controls,meter,el('p',(plan.budget-used)+' min libres pour les activités restantes · Créneaux choisis, pas un chronomètre ni un calcul de trajet.'),origin,info,note);
   const remisesButton=button('Voir les remises à vérifier',openTurnIns);remisesButton.className='bq-turnins-link';panel.append(remisesButton);
   const progress=routeProgress(plan,sources,rows,zones);
   if(progress.entries.length){
     const follow=el('section');follow.className='bq-follow';follow.tabIndex=-1;
     const completed=el('progress');completed.max=progress.entries.length;completed.value=progress.done;
     completed.setAttribute('aria-label','Étapes cochées dans la file locale');
     follow.append(el('h3','Jouer ma route'),el('b',progress.done+' / '+progress.entries.length+' étape(s) cochée(s) localement'),completed,
       el('p',progress.running+' en cours · '+progress.planned+' prévue(s) · '+progress.reserve+' en réserve / à vérifier'));
     const next=progress.next;
     if(next){
       follow.append(el('h4',next.kind==='running'?'Reprendre':'Prochaine étape'),el('p',next.src.title+' · '+next.step.minutes+' min prévues'));
       if(openQuest&&next.step.id.startsWith('q:')&&context.remises.known){const journal=button('Voir cette quête dans le journal',()=>openQuest(next.step.id,'route'));journal.className='bq-journal-link';follow.append(journal);}
       if(next.local===undefined){
         const action=button('Ajouter et commencer',()=>updateState(next.step.id,1,'follow-next',true),room<=0);
         action.dataset.focus='follow-next';action.className='bq-follow-primary';
         follow.append(action,el('p',room<=0?'File pleine · libère une place.':'Ajoute uniquement cette étape à la file et la marque en cours.'));
       }else{
         const action=button(next.kind==='running'?'Terminer l’étape en cours':'Commencer l’étape suivante',()=>updateState(next.step.id,next.kind==='running'?2:1,'follow-next'));
         action.dataset.focus='follow-next';action.className='bq-follow-primary';follow.append(action);
       }
     }else follow.append(el('p',progress.done===progress.entries.length?'Route cochée ! Tu peux préparer la suite ou rouvrir une étape.':'Pas d’étape disponible maintenant. Vérifie les réserves ou importe un journal récent.'));
     follow.append(el('p','Ces coches sont tes intentions locales, pas des validations WoW. Le journal importé reste intact.'));
     panel.append(follow);
   }
   const pickable=[...sources].filter(([id,s])=>!s.reason&&!plan.steps.some(step=>step.id===id));
   if(pickable.length&&lines.length<maxSteps){
     const explicitChoice=requireChoice||journalChoice?.kind==='existing';
     const picker=select('Étape à prévoir',[...(explicitChoice?[['','Choisir une étape']]:[]),...pickable.map(([id,s])=>[id,s.title+(id.startsWith('q:')?' · #'+id.slice(2):'')+' · '+zoneName(s.zone)])],journalChoice?.kind==='prepare'?journalChoice.id:explicitChoice?'':pickable[0][0]);
     let boundJournal=journalChoice?.kind==='prepare'?journalDetail:null,backControl=null;
     const contextNote=el('p',journalChoice?.kind==='prepare'?'Quête #'+journalChoice.id.slice(2)+' · '+journalChoice.title+'. Choisis ton créneau, puis Inclure. Aucun ajout automatique.':explicitChoice?(journalChoice?.kind==='existing'?'Étape déjà présente dans la route. Choisis explicitement pour en ajouter une autre.':'Sélection précédente indisponible. Choisis explicitement une étape. Aucun ajout automatique.') :'');
     contextNote.className='bq-journal-selection';contextNote.hidden=!contextNote.textContent;
     picker.dataset.focus='picker';
     const duration=select('Créneau par étape',times,5);
     const line=el('div');
     const add=button('Inclure',()=>{
       if(!picker.value)return;
       const step={id:picker.value,minutes:Number(duration.value),zone:''};
       save({...plan,steps:[...plan.steps,step]},'time-'+lines.length,[],boundJournal,true);
     },!picker.value);
     picker.onchange=()=>{add.disabled=!picker.value;boundJournal=null;onManualChoice();if(backControl)backControl.hidden=true;if(!contextNote.hidden)contextNote.textContent='Sélection manuelle. Choisis le créneau puis Inclure.'};
     const fill=button('Compléter',()=>save(fillPlan(plan,sources,Number(duration.value)),'group'));
     duration.onchange=()=>{fill.disabled=Number(duration.value)>plan.budget-used};
     duration.onchange();
     line.append(duration,add,fill);fill.hidden=!!journalChoice||explicitChoice;
     if(journalChoice||explicitChoice){const prep=el('section');prep.className='bq-journal-prep';prep.append(contextNote);if(journalChoice?.kind==='prepare'&&openQuest){backControl=button('Retour à cette quête dans le journal',()=>openQuest(journalChoice.id,'planning'));backControl.className='bq-journal-link';prep.append(backControl)}prep.append(picker,line);panel.append(prep)}else panel.append(picker,line,el('p','Compléter utilise le créneau choisi pour chaque étape, en privilégiant la file ouverte puis les autres objectifs.'));
   }else panel.append(el('p',lines.length>=maxSteps?'24 étapes maximum.':'Aucune autre étape disponible dans les sources locales.'));
   if(!lines.length)return;
   const group=button('Regrouper par zone',()=>save({...plan,steps:grouped(plan.steps,sources,zones)},'group'),lines.length<2);
   group.dataset.focus='group';
   panel.append(group,el('p','La zone d’une quête est à préciser. Les zones choisies ici restent locales.'));
   const ordered=el('section');
   ordered.className='bq-stops';
   let previous=null;
   lines.forEach(({step,src,zone,reason,end},i)=>{
     if(previous!==zone)ordered.append(el('h4',zoneName(zone)));
     previous=zone;
     const card=el('article');
     const title=src?.title||step.id;
     const entry=progress.entries[i],state=entry.local;
     const observed=step.id.startsWith('p:')?'Objectif local':'Journal';
     const status=reason||(observed==='Journal'?'En cours au relevé':observed);
     const local=state===undefined?'Pas encore dans la file':'File locale : '+states[state];
     card.append(el('b',(i+1)+'. '+title),el('p',(entry.kind==='done'?'Cochée localement':reason?'En réserve':(end-step.minutes)+'–'+end+' min')+' · '+status),el('p',local));
     if(entry.kind==='done')card.className='bq-finished';
     else if(reason)card.className='bq-reserve';
     else if(entry.kind==='running')card.className='bq-running';
     if(state!==undefined){
       const actions=el('div');actions.className='bq-play-actions';
       const addAction=(label,target)=>{
         const b=button(label,()=>updateState(step.id,target,'state-'+i+'-'+target));
         b.setAttribute('aria-label',label+' · '+title);b.dataset.focus='state-'+i+'-'+target;
         actions.append(b);
       };
       if(!reason&&state===0)addAction('Commencer',1);
       if(!reason&&state!==2)addAction('Fait ✓',2);
       if(state!==0)addAction('Remettre à faire',0);
       if(actions.children.length)card.append(actions);
     }
     const update=patch=>plan.steps.map((s,j)=>j===i?{...s,...patch}:s);
     const orphan=step.zone&&!zones.has(step.zone)?[[step.zone,'Ancienne zone inconnue · à préciser']]:[];
     const place=select('Zone de '+title,[['',src?.zone?'Objectif · '+zoneName(src.zone):'Zone à préciser'],...orphan,...[...zones].map(([id,name])=>[id,'Choix · '+name])],step.zone);
     place.dataset.focus='zone-'+i;
     place.onchange=()=>save({...plan,steps:update({zone:place.value})},place.dataset.focus);
     const time=select('Durée de '+title,times,step.minutes);
     time.dataset.focus='time-'+i;
     time.onchange=()=>save({...plan,steps:update({minutes:Number(time.value)})},time.dataset.focus);
     const tools=el('div');tools.append(time);
     for(const [text,label,offset] of [['↑','Monter',-1],['↓','Descendre',1],['×','Retirer de la route',0]]){
       const j=i+offset;
       const b=button(text,()=>{
         const steps=plan.steps.slice();
         steps.splice(i,1);
         if(offset)steps.splice(j,0,step);
         save({...plan,steps},'time-'+Math.min(j,steps.length-1));
       },j<0||j>=lines.length);
       b.setAttribute('aria-label',label+' · '+title);
       tools.append(b);
     }
     if(openQuest&&step.id.startsWith('q:')&&context.remises.known&&last.questLog.some(q=>'q:'+q.id===step.id))card.append(button('Voir cette quête dans le journal',()=>openQuest(step.id,'route')));
     card.dataset.routeItem=step.id;card.append(place,tools);ordered.append(card);
   });
   panel.append(ordered);
   const send=button('Vers la file · '+transfer.length+' ajout(s)',()=>save(plan,'file',transfer),!transfer.length||transfer.length>room);
   send.className='bq-transfer';
   panel.append(send,el('p',transfer.length>room?'File pleine. Libère des places avant le transfert.':'Seules les étapes retenues absentes de la file seront ajoutées, dans cet ordre. Les lignes existantes ne bougent pas.'));
 }
 function turnInsView(host,report,parts,stillCurrent,openAtlas,openQuest){
   const el=(tag,text='')=>{const n=document.createElement(tag);n.textContent=text;return n};
   const button=(label,fn)=>{const b=el('button',label);b.type='button';b.onclick=fn;return b};
   const summary=el('summary','Remises à vérifier'+(report.known?' · '+report.ready.length+' prête(s)':''));
   host.replaceChildren(summary);
   host.append(el('p',parts.filter(Boolean).join(' · ')));
   if(!report.known){host.append(el('p',report.reason+' Importe un relevé compatible ; zéro remise n’est pas confirmé.'));return;}
   const capture=new Date(report.capturedAt).toLocaleString('fr-FR',{dateStyle:'short',timeStyle:'short'});
   host.append(el('p','Relevé de jeu : '+capture+(report.old?' · Capture ancienne (24 h ou plus). Vérifie en jeu.':'')),
     el('p','Les remises sont distinctes de ta route et de ses coches. Aucune remise n’est certifiée. Les destinations choisies ne sont pas des positions de PNJ.'));
   if(!report.flagsKnown)host.append(el('p','Indicateurs de validation non exploitables : contradictions non évaluées.'));
   const feedback=el('p');feedback.setAttribute('role','status');
   const guard=fn=>()=>{if(!stillCurrent()){feedback.textContent='Capture ou sélection modifiée. Rouvre les remises pour les actualiser.';return;}fn()};
   const copy=button('Copier ma liste de remises',guard(async()=>{
     const body=turnInsText(report,parts);
     const fallback=()=>{if(!stillCurrent())return;manual.hidden=false;manual.value=body;manual.focus();manual.select();feedback.textContent='Sélection manuelle prête.';};
     try{if(!navigator.clipboard?.writeText){fallback();return;}await navigator.clipboard.writeText(body);if(stillCurrent())feedback.textContent='Liste copiée.';}catch{fallback();}
   }));
   const manual=el('textarea');manual.readOnly=true;manual.rows=5;manual.hidden=true;manual.setAttribute('aria-label','Liste des remises à copier manuellement');
   host.append(copy,feedback,manual);
   for(const [items,title,conflict] of [[report.ready,'Prêtes à rendre selon le journal',false],[report.conflicts,'Indicateurs contradictoires · vérifier en jeu',true]]){
     const group=el('section');group.className='bq-remises-group';
     group.append(el('h3',title+' · '+items.length));
     if(!items.length)group.append(el('p',conflict?(report.flagsKnown?'Aucune contradiction observée.':'Indicateurs indisponibles.'):'Aucune quête prête dans le relevé lisible.'));
     for(const item of items){
       const card=el('article');card.className=conflict?'bq-remise-conflict':'bq-remise-ready';
       card.dataset.remise=item.id;
       card.append(el('b',item.title),el('p','#'+item.id.slice(2)+' · '+(conflict?'Signalée validée et encore au journal'+(item.ready?' (prête)':' (non prête)'):'Prête au relevé')));
       const local=item.local===null?'Pas dans la file':('File locale : '+states[item.local]);
       card.append(el('p',(item.rank===null?'Hors route':'Route · étape '+(item.rank+1))+' · '+local),
         el('p',item.zoneLabel?'Zone choisie dans ta route : '+item.zoneLabel:'Zone de remise non confirmée.'));
       // Use the existing Forever Wowhead reference convention, without
       // promising that all custom quest IDs are indexed by that site.
       const link=el('a','Chercher la quête #'+item.id.slice(2)+' sur Wowhead ↗');
       link.href='https://www.wowhead.com/forever/fr/quest='+item.id.slice(2);
       link.target='_blank';link.rel='noopener noreferrer';
       link.onclick=e=>{if(!stillCurrent()){e.preventDefault();feedback.textContent='Capture ou sélection modifiée. Rouvre les remises.';}};
       card.append(link);if(openQuest)card.append(button('Voir cette quête dans le journal',guard(()=>openQuest(item.id,'remises'))));
       if(item.zone)card.append(button('Voir l’Atlas · '+item.zoneLabel,guard(()=>openAtlas(item.zone))));
       group.append(card);
     }
     host.append(group);
   }

 }
 function returnView(host,context,plan,data,act,jump,message){
   const {audit,rows,sources,zones}=context;
   const {lines,dated,old,from,to}=audit;
   const el=(tag,text='')=>{const n=document.createElement(tag);n.textContent=text;return n};
   const button=(label,fn)=>{
     const n=el('button',label);n.type='button';n.onclick=fn;return n;
   };
   const stamp=value=>new Date(value).toLocaleString('fr-FR',{dateStyle:'short',timeStyle:'short'});
   const conflicts=lines.filter(x=>x.conflict).length;
   const heading=el('summary','Depuis ma dernière session · '+conflicts+' écart(s)');
   const local=lines.filter(x=>x.state===2).length;
   const period=el('p',!dated?'Aucun relevé daté pour cette identité complète.':
     (from?stamp(from)+' → ':'Pas de comparaison antérieure fiable · ')+stamp(to));
   host.replaceChildren(heading,period);
   if(from){
     const facts=window.BinchCaptureDelta?.facts?.(context.last);
     if(facts?.length)host.append(el('p',facts.join(' · ')));
   }
   if(old)host.append(el('p','Capture ancienne (24 h ou plus). Vérifie en jeu avant de reprendre.'));
   const next=routeProgress(plan,sources,rows,zones).next;
   host.append(el('p',local+' cochée(s) localement · '+(lines.length-local)+' non cochée(s), réserves comprises.'));
   if(next&&(!next.step.id.startsWith('q:')||dated)){
     const go=button('Voir la prochaine étape · '+next.src.title,jump);
     go.className='bq-jump';host.append(go);
   }else host.append(el('p','Aucune étape de route disponible. Consulte les réserves ou prépare une route.'));
   host.append(el('p','Une absence, une quête prête ou un indicateur de validation ne datent pas une remise. Les coches ne modifient que la file.'));
   const status=el('p',message);status.setAttribute('role','status');host.append(status);
   let log;
   try{log=decisions(data)}catch{host.append(el('p','Historique illisible. Décisions bloquées.'));return}
   const previous=log.at(-1);
   if(previous){
     const history=el('details');
     history.append(el('summary','Décisions locales · '+log.length));
     for(const entry of [...log].reverse()){
       const name=lines.find(x=>x.id===entry.id)?.title||entry.id;
       history.append(el('p',stamp(entry.at)+' · '+name+' · '+states[entry.before]+' → '+states[entry.after]));
     }
     const undo=button('Annuler ma dernière décision',()=>act(previous.id,'undo'));
     undo.disabled=!rows.some(r=>r.id===previous.id&&r.state===previous.after);
     host.append(undo,history);
   }
   if(!lines.length){host.append(el('p','File et route vides pour ce personnage.'));return}
   const filters=el('div'),results=el('section');
   const views=[['Tout',()=>true],['Écarts',x=>x.conflict],['À revoir',x=>x.state!==2],['Manuel',x=>x.manual]];
   const draw=index=>{
     host.dataset.view=String(index);
     [...filters.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
     results.replaceChildren();
     const matches=lines.filter(views[index][1]);
     const shown=Number(host.dataset.limit)||8;
     for(const x of matches.slice(0,shown)){
       const item=el('article');
       if(x.conflict)item.className='bq-gap';
       item.append(el('b',x.title),el('p',(x.conflict?'Écart · ':'')+x.detail),
         el('p',x.state===undefined?'Route seule · hors file':'File locale · '+states[x.state]));
       if(x.state!==undefined){
         const label=x.state===2?'Rouvrir dans la file':'Cocher dans la file';
         const b=button(label,()=>act(x.id,'toggle'));
         b.dataset.decision=x.id;b.setAttribute('aria-label',label+' · '+x.title);
         item.append(b);
       }
       results.append(item);
     }
     if(!results.children.length)results.append(el('p','Aucun élément pour ce filtre.'));
     if(matches.length>shown){
       const more=button('Afficher la suite · '+(matches.length-shown),()=>{
         host.dataset.limit=String(shown+8);
         draw(index);
         const card=results.children[shown];
         card.tabIndex=-1;card.focus();
       });
       results.append(more);
     }
   };
   views.forEach(([label],i)=>filters.append(button(label,()=>{host.dataset.limit='8';draw(i)})));
   host.append(filters,results);
   draw(Number(host.dataset.view)||0);
 }
 function mount() {
   const anchor = document.getElementById('binch-resume');
   if (!anchor || document.getElementById('binch-queue')) return;
   const box = document.createElement('details');
   box.id = 'binch-queue';
   box.innerHTML = `<summary>Prochaine session <span></span></summary>
    <p>Sur cet appareil · Les états de la file ne changent ni WoW ni tes objectifs.</p>
    <label>Personnage<select id="bq-person"></select></label>
    <details id="bq-return"></details>
    <details id="bq-turn-ins"></details>
    <details id="bq-route"></details>
    <section id="bq-review"></section>
    <div><select aria-label="Quête ou objectif personnel" id="bq-choice"></select><button type="button">Ajouter</button></div>
    <p role="status"></p><ol></ol>`;
   anchor.after(box);
   const [person,choice] = box.querySelectorAll('select');
   const add = box.querySelector('button'), list = box.querySelector('ol');
   const status = box.querySelector('[role=status]'), summary = box.querySelector('span');
   const host=box.querySelector('#bq-review');
   const route=box.querySelector('#bq-route');
   const auditPanel=box.querySelector('#bq-return');
   const remisesPanel=box.querySelector('#bq-turn-ins');
   const openTurnIns=(reset=false)=>{
     if(reset){current=null;render();}
     box.open=true;route.open=false;auditPanel.open=false;
     if(host.firstElementChild)host.firstElementChild.open=false;
     remisesPanel.open=true;const el=remisesPanel.querySelector('summary');el?.focus({preventScroll:true});el?.scrollIntoView({block:'start',behavior:'instant'});
   };
   document.addEventListener('binch:turn-ins',()=>openTurnIns(true));
   document.addEventListener('binch:turn-ins-return',()=>openTurnIns(false));
   const reveal=(target)=>{if(!target)return;target.focus({preventScroll:true});requestAnimationFrame(()=>requestAnimationFrame(()=>target.scrollIntoView({block:'start',behavior:'instant'})));};
   const jump=()=>{
     auditPanel.open=false;remisesPanel.open=false;
     route.open=true;
     const target=route.querySelector('.bq-follow')||route.querySelector('summary');
     reveal(target);
   };
   document.addEventListener('binch:return-review',()=>{
     current=null;
     box.open=true;
     render();
     route.open=false;remisesPanel.open=false;
     if(host.firstElementChild)host.firstElementChild.open=false;
     auditPanel.open=true;
     const focus=auditPanel.querySelector('summary')||box.querySelector('summary');
     focus.focus();focus.scrollIntoView({block:'start'});
   });
   document.addEventListener('binch:journal-return',e=>{
     const d=e.detail;if(!d||!['route','remises'].includes(d.source))return;
     try{if(JSON.stringify(identity(active()))!==JSON.stringify(d.identity))return;}catch{return;}
     current=null;box.open=true;render();
     if(d.source==='remises'){openTurnIns(false);const item=[...remisesPanel.querySelectorAll('[data-remise]')].find(x=>x.dataset.remise===d.id);if(item){item.tabIndex=-1;reveal(item);}}
     else{auditPanel.open=false;remisesPanel.open=false;route.open=true;const item=[...route.querySelectorAll('[data-route-item]')].find(x=>x.dataset.routeItem===d.id);if(item){item.tabIndex=-1;reveal(item);}else jump();}
   });
   document.addEventListener('binch:journal-plan-quest',e=>{
     journalIntent=e.detail||{};journalInvalid=false;current=null;
     box.open=true;auditPanel.open=false;remisesPanel.open=false;route.open=true;render();
     if(host.firstElementChild)host.firstElementChild.open=false;
     if(journalIntent){
       const item=[...route.querySelectorAll('[data-route-item]')].find(x=>x.dataset.routeItem===journalIntent.id);
       if(item){item.tabIndex=-1;reveal(item);return}
       const picker=route.querySelector('[data-focus="picker"]');if(picker&&picker.value===journalIntent.id){picker.focus({preventScroll:true});const prep=picker.closest('.bq-journal-prep')||picker;requestAnimationFrame(()=>requestAnimationFrame(()=>prep.scrollIntoView({block:'start',behavior:'instant'})));return}
     }
     reveal(route.querySelector('summary'));
   });
   document.addEventListener('binch:plan-route',e=>{
     journalIntent=null;journalInvalid=false;
     auditPanel.open=false;remisesPanel.open=false;
     current=null;
     box.open=true;
     route.open=true;
     render();
     if(host.firstElementChild)host.firstElementChild.open=false;
     if(e.resume){jump();return;}
     route.querySelector('summary')?.focus();
     route.scrollIntoView({block:'start'});
   });
   const openReport=()=>{
     box.open=true;
     route.open=false;remisesPanel.open=false;
     const report=host.firstElementChild;
     if(!report){box.querySelector('summary').focus();return;}
     report.open=true;
     report.querySelector('summary').focus();
     report.scrollIntoView({block:'start'});
   };
   document.addEventListener('binch:review-session',()=>{
     current=null;
     render();
     openReport();
   });
   // The optional manual checkpoint remains independent of the last two imports.
   const connect=()=>{
     const footer=document.querySelector('#binch-command-checkpoint .bc-footer');
     if(!footer||document.getElementById('bq-from-checkpoint'))return;
     const jump=document.createElement('button');
     jump.id='bq-from-checkpoint';
     jump.type='button';
     jump.textContent='Préparer ma file depuis les derniers imports';
     jump.onclick=()=>{
       document.querySelector('#app nav.nav button[data-page="hub"]')?.click();
       requestAnimationFrame(()=>document.dispatchEvent(new Event('binch:review-session')));
     };
     footer.prepend(jump);
   };
   connect();
   window.addEventListener('load',connect);
   let current, selected,journalIntent=null,journalInvalid=false;
   function render(message = '') {
     const previous = choice.value;
     const expanded=host.firstElementChild?.open;
     host.replaceChildren();
     auditPanel.replaceChildren();
     remisesPanel.replaceChildren();
     route.replaceChildren();
     list.replaceChildren();
     add.disabled = true;
     choice.replaceChildren();
     try {
       const profile = active();
       if (current !== profile) selected = profile;
       current = profile;
       const keys = new Set([profile]);
       for (let i=0; i<localStorage.length; i++) {
         const key = localStorage.key(i);
         if(key?.startsWith('grimoire.bridge.parked.v1.')){
           const old=read(key),parts=old?.queueProfile;
           if(Array.isArray(parts)&&parts.length===2&&fold(old.name)&&fold(old.realm)){
             const other=prefix+JSON.stringify([clean(old.name).toLowerCase(),fold(old.realm),...parts]);
             try{identity(other);keys.add(other)}catch{/* ignore malformed profiles */}
           }
         }
         if (!key?.startsWith(prefix)) continue;
         try { identity(key); keys.add(key); } catch { /* unrelated or damaged */ }
       }
       if (!keys.has(selected)) selected = profile;
       person.replaceChildren(...Array.from(keys,key => new Option(identity(key).filter(Boolean).join(' · '),key)));
       person.value = selected;
       const key = selected, raw = localStorage.getItem(key);
       if(auditPanel.dataset.profile!==key){auditPanel.dataset.profile=key;auditPanel.dataset.view='0';auditPanel.dataset.limit='8'}
       const rows = decode(raw), titles = sources(key), plan=routePlan(raw);
       const title = id => titles.get(id) || (id.startsWith('q:') ? 'Quête #'+id.slice(2)+' · capture indisponible' : 'Objectif terminé ou absent · '+id.slice(2));
       const pending = rows.filter(r => r.state !== 2);
       summary.textContent = identity(key)[0]+' · '+(pending.length ? pending.length+' à finir · '+title(pending[0].id) : rows.length ? 'Tout est fait' : 'Choisir mes priorités');
       for (const [id,label] of titles) if (!rows.some(r => r.id === id)) choice.add(new Option(label,id));
       if ([...choice.options].some(o => o.value === previous)) choice.value = previous;
       choice.disabled = add.disabled = !choice.length || rows.length >= 220;
       status.textContent = message || (rows.length >= 220 ? 'File pleine.' : !titles.size ? 'Ajoute un objectif personnel ou importe un journal GrimoireSync.' : !choice.length ? 'Tous les choix disponibles sont dans la file.' : '');
       const last=capture(key),available=candidates(last,titles,rows);
       review(host,last,available,220-rows.length,ids=>edit(ids[0],'batch',ids));
       host.firstElementChild.open=!!expanded;
       const context=routeContext(key,last,titles,rows,plan);
       let journalChoice=null;
       if(journalIntent){
         journalChoice=key===profile?journalPlanChoice(journalIntent,identity(key),read('grimoire.hub.v3')||{},read('grimoire.bridge.last')||{},raw,plan,context.sources,rows):null;
         if(!journalChoice){journalIntent=null;journalInvalid=true;message=(message?message+' ':'')+'Sélection du journal périmée ou indisponible. Choisis de nouveau une étape.';status.textContent=message;}
       }
       returnView(auditPanel,context,plan,JSON.parse(raw)||{rows},(id,action)=>edit(id,'decision',[],{decision:action}),jump,message);
       const stillCurrent=()=>{try{return selected===key&&active()===profile&&localStorage.getItem(key)===raw&&
         JSON.stringify(turnIns(identity(key),capture(key),plan,rows,context.zones))===JSON.stringify(context.remises);}catch{return false;}};
       const openQuest=(id,source)=>{
         if(source==='planning'&&(!journalIntent||!journalPlanChoice(journalIntent,identity(key),read('grimoire.hub.v3')||{},read('grimoire.bridge.last')||{},localStorage.getItem(key),plan,context.sources,rows))){render('Sélection du journal modifiée. Rouvre le journal.');return}
         if(!stillCurrent()||key!==active()||!context.remises.known||!last.questLog.some(q=>'q:'+q.id===id)){status.textContent='Quête ou identité modifiée. Actualise le relevé actif.';return;}
         document.dispatchEvent(new CustomEvent('binch:journal-quest',{detail:{id,source,identity:identity(key)}}));
       };
       turnInsView(remisesPanel,context.remises,identity(key),stillCurrent,zone=>{
         const nav=document.querySelector('#app nav.nav button[data-page="progression"]');
         if(!nav)return;
         nav.click();
         document.dispatchEvent(new CustomEvent('binch:atlas-remise',{detail:{zone}}));
       },key===profile?openQuest:null);
       routeView(route,plan,context,(next,focus,ids=[],journal=null,pickerAction=false)=>edit(ids[0],'route',ids,{next,focus,journal,pickerAction}),message,
         (id,target,focus,insert=false)=>edit(id,'route-state',[],{next:plan,focus,transition:{id,target,insert}}),()=>openTurnIns(false),key===profile?openQuest:null,
         journalChoice,journalIntent,journalInvalid,()=>{if(journalIntent||journalInvalid){journalIntent=null;journalInvalid=true}});
       async function edit(id,action,ids=[],draft=null) {
         const commit = () => {
           if (selected !== key || active() !== profile || localStorage.getItem(key) !== raw ||
               (action === 'add' && sources(key).get(id) !== titles.get(id)))
             return render('Données modifiées ailleurs. Vérifie la file et réessaie.');
           let next;
           if(draft){
             const now=routeContext(key,capture(key),sources(key),rows,plan);
             if(now.signature!==context.signature)return render('Sources modifiées. Vérifie ta route.');
             if(draft.journal){
               const choice=journalPlanChoice(draft.journal,identity(key),read('grimoire.hub.v3')||{},read('grimoire.bridge.last')||{},raw,plan,now.sources,rows);
               if(choice?.kind!=='prepare'||draft.next.budget!==plan.budget||draft.next.steps.length!==plan.steps.length+1||draft.next.steps.at(-1)?.id!==choice.id||
                  JSON.stringify(draft.next.steps.slice(0,-1))!==JSON.stringify(plan.steps))return render('Quête du journal modifiée. Choisis de nouveau une étape.');
             }
             if(draft.decision){
               const updated=decide(JSON.parse(raw),id,draft.decision);
               const serialized=JSON.stringify(updated);
               decisions(updated);decode(serialized);routePlan(serialized);
               localStorage.setItem(key,serialized);
               render(draft.decision==='undo'?'Décision annulée.':'File locale mise à jour.');
               const target=[...auditPanel.querySelectorAll('[data-decision]')].find(b=>b.dataset.decision===id);
               (target||auditPanel.querySelector('summary'))?.focus();
               return;
             }
             if(ids.length&&(ids.length>now.room||JSON.stringify(itinerary(plan,now.sources).transfer)!==JSON.stringify(ids)))
               return render('La sélection a changé. Vérifie ta route.');
             if(draft.transition){
               const {id,target,insert}=draft.transition;
               next=insert&&target===1?startPlannedRoute(plan,now.sources,rows,id,now.zones):
                 routeStateChange(plan,now.sources,rows,id,target,now.zones);
               if(!next)return render('Étape non disponible. Vérifie ta file et ta route.');
             }else next=ids.reduce((acc,k)=>change(acc,k,'add'),rows);
           }else if(action==='batch'){
             const fresh=capture(key),allowed=candidates(fresh,sources(key),rows);
             if(JSON.stringify(fresh)!==JSON.stringify(last)||!ids.length||ids.length+rows.length>220||
               new Set(ids).size!==ids.length||ids.some(k=>!available.has(k)||allowed.get(k)!==available.get(k)))
               return render('Sources modifiées. Vérifie le bilan et sélectionne à nouveau.');
             next=ids.reduce((acc,k)=>change(acc,k,'add'),rows);
           }else next=change(rows,id,action);
           const data={...JSON.parse(raw),version:1,rows:next};
           if(draft)data.route=draft.next;
           if(Object.hasOwn(data,'decisions')){
             const log=decisions(data);
             data.decisions=log.filter(e=>rows.some(r=>r.id===e.id&&next.some(n=>n.id===r.id&&n.state===r.state)));
           }
           const value=JSON.stringify(data);
           routePlan(value);
           decode(value);
           localStorage.setItem(key,value);
           if(draft?.pickerAction){journalIntent=null;journalInvalid=false}
           if(draft){
             if(ids.length)route.open=false;
             render(draft.transition?'État local enregistré : '+states[draft.transition.target]+'.':ids.length?ids.length+' étape(s) ajoutée(s) à la file.':'Route enregistrée sur cet appareil.');
             const control=ids.length?list.children[rows.length]?.querySelector('select'):
               route.querySelector('[data-focus="'+draft.focus+'"]:enabled')||
               (draft.transition?route.querySelector('[data-focus="follow-next"]:enabled'):null);
             (control||route.querySelector('summary'))?.focus();
             return;
           }
           if(action==='batch')host.firstElementChild.open=false;
           render(action==='batch'?ids.length+' priorité(s) ajoutée(s) à la file locale.':'File enregistrée sur cet appareil.');
           const index = next.findIndex(r => r.id === id);
           const row = list.children[index < 0 ? Math.min(rows.findIndex(r => r.id === id),next.length-1) : index];
           const target = row?.querySelector('[data-move="'+action+'"]:enabled') || row?.querySelector('select') || person;
           target.focus();
         };
         try {
           if (navigator.locks) await navigator.locks.request(key,commit);
           else commit();
         } catch { render('Écriture impossible. Vérifie le stockage local.'); }
       }
       add.onclick = () => { if (choice.value) edit(choice.value,'add'); };
       rows.forEach(({id,state},i) => {
         const li = document.createElement('li'), label = document.createElement('strong');
         label.textContent = (i+1)+'. '+title(id);
         li.dataset.state = state;
         const select = document.createElement('select');
         states.forEach(s => select.add(new Option(s)));
         select.selectedIndex = state;
         select.setAttribute('aria-label','État de '+label.textContent);
         select.onchange = () => edit(id,select.selectedIndex);
         li.append(label,select);
         for (const [action,text,hint,disabled] of [['up','↑','Monter',i===0],['down','↓','Descendre',i===rows.length-1],['remove','×','Retirer',false]]) {
           const button = document.createElement('button');
           button.type = 'button';
           button.textContent = text;
           button.dataset.move = action;
           button.disabled = disabled;
           button.setAttribute('aria-label',hint+' '+label.textContent);
           button.onclick = () => edit(id,action);
           li.append(button);
         }
         list.append(li);
       });
     } catch {
       summary.textContent = 'File indisponible';
       status.textContent = 'Stockage inaccessible ou format inconnu. Aucune donnée remplacée.';
     }
     document.dispatchEvent(new Event('binch:route-changed'));
   }
   person.onchange = () => { selected = person.value; render(); };
   for (const event of ['grimoire:sync','binch:profile-updated','binch:objectives-change'])
     document.addEventListener(event,() => render());
   window.addEventListener('storage',e => {
     if (!e.key || [selected,'grimoire.hub.v3','grimoire.bridge.last'].includes(e.key) ||
         e.key.startsWith('grimoire.bridge.parked.v1.') || e.key.startsWith(prefix) || e.key.startsWith('binch.custom.objectives.')) render('Données modifiées ailleurs. File actualisée, vérifie tes choix.');
   });
   box.ontoggle = () => { if (box.open&&!auditPanel.open&&!remisesPanel.open&&!route.open&&!host.firstElementChild?.open) render(); };
   render();
 }
 const observer = new MutationObserver(() => {
   if (document.getElementById('binch-resume')) { observer.disconnect(); mount(); }
 });
 if (document.getElementById('binch-resume')) mount();
 else observer.observe(document.documentElement,{childList:true,subtree:true});
})();
