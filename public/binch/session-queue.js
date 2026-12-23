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
 if (typeof document === 'undefined') {
   module.exports = {decode,change,journal,routePlan,routeSources,itinerary,grouped,fillPlan,routeProgress,routeStateChange,startPlannedRoute,routeBrief};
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
 function routeContext(key,last,titles,rows){
   const [name,,race,cls]=identity(key);
   const personal=read('binch.custom.objectives.v1.'+[name,race,cls].map(encodeURIComponent).join('.'));
   const readable=!!window.BinchCaptureDelta?.readableLog(last);
   const zones=new Map();
   for(const z of window.GRIMOIRE_ZONES||[])if(clean(z?.id)&&z.id.length<=80&&clean(z.name))zones.set(z.id,z.name);
   const items=routeSources(last,personal,titles,rows,readable,zones);
   const sources=new Map();
   for(const {id} of rows)if(items.has(id))sources.set(id,items.get(id));
   for(const [id,src] of items)sources.set(id,src);
   const signature=JSON.stringify([last?.capturedAt,last?.updated,last?.zone,readable,[...sources]]);
   return {sources,last,readable,zones,rows,room:220-rows.length,signature};
 }
 // The dashboard reads only the ACTIVE full character identity. It never
 // opens an archived route implicitly and never writes to the storage.
 function activeRouteBrief(){
   try{
     const key=active(),raw=localStorage.getItem(key),rows=decode(raw),plan=routePlan(raw);
     const context=routeContext(key,capture(key),sources(key),rows);
     const brief=routeBrief(plan,context.sources,rows,context.zones);
     if(brief.next)brief.next.zone=context.zones.get(brief.next.zone)||'';
     return {...brief,identity:identity(key).slice(0,2).filter(Boolean).join(' · ')};
   }catch{return null;}
 }
 window.BinchRouteResume=Object.freeze({summary:activeRouteBrief});
 function routeView(panel,plan,context,save,feedback,updateState){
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
   const ready=readable&&dated?last.questLog.filter(q=>q.complete).length:0;
   const info=el('p',readable&&dated?'Journal au relevé · '+ready+' prête(s) à rendre, hors sélection. Vérifie en jeu si le relevé est ancien.':
     'Journal non daté ou indisponible · seuls les objectifs personnels ouverts sont proposés.');
   panel.replaceChildren(summary,controls,meter,el('p',(plan.budget-used)+' min libres pour les activités restantes · Créneaux choisis, pas un chronomètre ni un calcul de trajet.'),origin,info,note);
   const progress=routeProgress(plan,sources,rows,zones);
   if(progress.entries.length){
     const follow=el('section');follow.className='bq-follow';
     const completed=el('progress');completed.max=progress.entries.length;completed.value=progress.done;
     completed.setAttribute('aria-label','Étapes cochées dans la file locale');
     follow.append(el('h3','Jouer ma route'),el('b',progress.done+' / '+progress.entries.length+' étape(s) cochée(s) localement'),completed,
       el('p',progress.running+' en cours · '+progress.planned+' prévue(s) · '+progress.reserve+' en réserve / à vérifier'));
     const next=progress.next;
     if(next){
       follow.append(el('h4',next.kind==='running'?'Reprendre':'Prochaine étape'),el('p',next.src.title+' · '+next.step.minutes+' min prévues'));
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
     const picker=select('Étape à prévoir',pickable.map(([id,s])=>[id,s.title+' · '+zoneName(s.zone)]),pickable[0][0]);
     picker.dataset.focus='picker';
     const duration=select('Créneau par étape',times,5);
     const line=el('div');
     const add=button('Inclure',()=>{
       const step={id:picker.value,minutes:Number(duration.value),zone:''};
       save({...plan,steps:[...plan.steps,step]},'time-'+lines.length);
     });
     const fill=button('Compléter',()=>save(fillPlan(plan,sources,Number(duration.value)),'group'));
     duration.onchange=()=>{fill.disabled=Number(duration.value)>plan.budget-used};
     duration.onchange();
     line.append(duration,add,fill);
     panel.append(picker,line,el('p','Compléter utilise le créneau choisi pour chaque étape, en privilégiant la file ouverte puis les autres objectifs.'));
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
     card.append(place,tools);ordered.append(card);
   });
   panel.append(ordered);
   const send=button('Vers la file · '+transfer.length+' ajout(s)',()=>save(plan,'file',transfer),!transfer.length||transfer.length>room);
   send.className='bq-transfer';
   panel.append(send,el('p',transfer.length>room?'File pleine. Libère des places avant le transfert.':'Seules les étapes retenues absentes de la file seront ajoutées, dans cet ordre. Les lignes existantes ne bougent pas.'));
 }
 function mount() {
   const anchor = document.getElementById('binch-resume');
   if (!anchor || document.getElementById('binch-queue')) return;
   const box = document.createElement('details');
   box.id = 'binch-queue';
   box.innerHTML = `<summary>Prochaine session <span></span></summary>
    <p>Sur cet appareil · Les états de la file ne changent ni WoW ni tes objectifs.</p>
    <label>Personnage<select id="bq-person"></select></label>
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
   document.addEventListener('binch:plan-route',()=>{
     current=null;
     box.open=true;
     route.open=true;
     render();
     if(host.firstElementChild)host.firstElementChild.open=false;
     route.querySelector('summary')?.focus();
     route.scrollIntoView({block:'start'});
   });
   const openReport=()=>{
     box.open=true;
     route.open=false;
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
   let current, selected;
   function render(message = '') {
     const previous = choice.value;
     const expanded=host.firstElementChild?.open;
     host.replaceChildren();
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
       const context=routeContext(key,last,titles,rows);
       routeView(route,plan,context,(next,focus,ids=[])=>edit(ids[0],'route',ids,{next,focus}),message,
         (id,target,focus,insert=false)=>edit(id,'route-state',[],{next:plan,focus,transition:{id,target,insert}}));
       async function edit(id,action,ids=[],draft=null) {
         const commit = () => {
           if (selected !== key || active() !== profile || localStorage.getItem(key) !== raw ||
               (action === 'add' && sources(key).get(id) !== titles.get(id)))
             return render('Données modifiées ailleurs. Vérifie la file et réessaie.');
           let next;
           if(draft){
             const now=routeContext(key,capture(key),sources(key),rows);
             if(now.signature!==context.signature)return render('Sources modifiées. Vérifie ta route.');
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
           const value=JSON.stringify(data);
           routePlan(value);
           decode(value);
           localStorage.setItem(key,value);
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
   box.ontoggle = () => { if (box.open&&!route.open&&!host.firstElementChild?.open) render(); };
   render();
 }
 const observer = new MutationObserver(() => {
   if (document.getElementById('binch-resume')) { observer.disconnect(); mount(); }
 });
 if (document.getElementById('binch-resume')) mount();
 else observer.observe(document.documentElement,{childList:true,subtree:true});
})();
