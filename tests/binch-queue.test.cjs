const test = require('node:test');
const assert = require('node:assert/strict');
const source = require('node:fs').readFileSync(require.resolve('../public/binch/session-queue.js'),'utf8');
const {change,decode,journal,routePlan,routeSources,itinerary,grouped,fillPlan,routeProgress,routeStateChange,startPlannedRoute,routeBrief} = require('node:vm').runInThisContext('(module => {'+source+'; return module.exports;})')({});
test('Ordre stable, doublons, limites et suppression', () => {
 const one = change([], 'q:99','add');
 const two = change(one,'p:test','add');
 assert.deepEqual(change(two,'p:test','add'),two);
 assert.deepEqual(change(two,'q:99','up'),two);
 assert.deepEqual(change(two,'p:test','down'),two);
 assert.deepEqual(change(two,'p:test','up'),two.slice().reverse());
 assert.deepEqual(change(two,'p:test','remove'),one);
});
test('États réversibles sans mutation', () => {
 const before = change([], 'p:test','add');
 for (const n of [1,2,0]) {
   const after = change(before,'p:test',n);
   assert.equal(after[0].state,n);
   assert.equal(before[0].state,0);
   assert.deepEqual(decode(JSON.stringify({version:1,rows:after})),after);
 }
});
test('Anciennes installations et formats à protéger', () => {
 assert.deepEqual(decode(null),[]);
 const row = {id:'q:1',state:0};
 for (const rows of [[row,row],[null],[{...row,state:3}],[{...row,id:'x'}]])
   assert.throws(()=>decode(JSON.stringify({version:1,rows})));
 for (const raw of ['{','null','{"version":2,"rows":[]}']) assert.throws(()=>decode(raw));
});
test('Journal limité à une capture compatible et au bon royaume', () => {
 const q = {id:999999,title:'Test',complete:true};
 const last = {name:'Test',realm:'A',questLogAPI:'GetQuestLogTitle',questLog:[q,null,{id:-1,title:'X'}]};
 assert.deepEqual(journal(last,'test','a'),[q]);
 assert.deepEqual(journal(last,'test','B'),[]);
 assert.deepEqual(journal(last,'other','a'),[]);
 assert.deepEqual(journal({...last,questLogAPI:'unavailable'},'test','a'),[]);
});

const sample={capturedAt:'2020-01-01T10:00:00Z',zone:'Position uniquement',questIdList:['3'],
 questLog:[{id:1,complete:false},{id:2,complete:true},{id:3,complete:false}]};
const objectives=[{id:'a',zone:'z',done:false},{id:'b',done:true},{id:'c',zone:'y',done:false}];
const titles=new Map(['q:1','q:2','q:3','p:a','p:b','p:c'].map(id=>[id,id]));
const step=(id,minutes=5,zone='')=>({id,minutes,zone});
const pool=(rows=[])=>routeSources(sample,objectives,titles,rows,true);
test('Réserves de temps, ordre et complétion limitée au budget',()=>{
 const sources=pool();
 const base={budget:15,steps:[step('q:1',10),step('p:c',10)]};
 const plan=fillPlan(base,sources,5);
 assert.equal(base.steps.length,2);
 const result=itinerary(plan,sources);
 assert.equal(result.used,15);
 assert.equal(result.lines[1].reason,'Hors budget');
 assert.deepEqual(result.transfer,['q:1','p:a']);
 assert.equal(itinerary({...plan,budget:30},sources).used,25);
});
test('La zone du personnage ne localise pas les quêtes. Regroupement stable et choix local.',()=>{
 const sources=pool();
 assert.equal(sources.get('q:1').zone,'');
 const steps=[step('q:1'),step('p:c'),step('p:a')];
 assert.deepEqual(grouped(steps,sources).map(x=>x.id),['p:c','p:a','q:1']);
 const assigned=[step('q:1',5,'z'),...steps.slice(1)];
 assert.deepEqual(grouped(assigned,sources).map(x=>x.id),['q:1','p:a','p:c']);
 assert.equal(steps[0].zone,'');
});
test('Quête prête, validée, disparue, objectif terminé ou ligne faite ne passent pas dans la file',()=>{
 const sources=pool([{id:'p:a',state:2},{id:'p:c',state:1}]);
 const plan={budget:60,steps:[...titles.keys(),'q:9'].map(id=>step(id))};
 const {used,transfer}=itinerary(plan,sources);
 assert.equal(used,10);
 assert.deepEqual(transfer,['q:1']);
 assert.equal(itinerary(plan,routeSources(null,[],titles,[],false)).used,0);
 assert.equal(routeSources({...sample,capturedAt:null},[],titles,[],true).get('q:1').reason,'Capture non datée');
});
test('Lecture rétrocompatible, format endommagé refusé',()=>{
 assert.deepEqual(routePlan(null),{budget:30,steps:[]});
 assert.deepEqual(routePlan('{"version":1,"rows":[]}'),routePlan(null));
 for(const route of [null,{budget:90,steps:[]},{budget:15,steps:[step('q:1'),step('q:1')]},
   {budget:30,steps:[step('p:a',-1)]},{budget:30,steps:[step('p:a',5,'a'.repeat(81))]}])
  assert.throws(()=>routePlan(JSON.stringify({version:1,rows:[],route})));
});


test('Une capture future, incohérente ou trop ancienne pour WoW ne permet pas un transfert de quête',()=>{
 for(const capturedAt of [null,123,'1900-01-01T10:00:00Z',new Date(Date.now()+3600000).toISOString()]){
  const sources=routeSources({...sample,capturedAt},objectives,titles,[],true);
  assert.equal(sources.get('q:1').reason,'Capture non datée');
  assert.equal(sources.get('q:2').reason,'Capture non datée');
  assert.deepEqual(itinerary({budget:15,steps:[step('q:1'),step('p:a')]},sources).transfer,['p:a']);
 }
});
test('Une zone inconnue reste en fin de groupement et n’est pas assimilée à une zone observée',()=>{
 const known=new Map([['z','Zone Z']]);
 const sources=routeSources(sample,objectives,titles,[],true,known);
 assert.equal(sources.get('p:c').zone,'');
 const steps=[step('q:1',5,'removed'),step('p:a'),step('p:c')];
 assert.deepEqual(grouped(steps,sources,known).map(x=>x.id),['p:a','q:1','p:c']);
 assert.equal(itinerary({budget:15,steps},sources,known).lines[0].zone,'');
 const full={version:1,rows:[],route:{budget:30,steps:[{...step('q:1'),unexpected:'x'}]}};
 assert.throws(()=>routePlan(JSON.stringify(full)));
});


test('Progression : coches locales distinctes des quêtes rendues ou absentes',()=>{
 const plan={budget:60,steps:[step('q:1'),step('q:2'),step('q:3'),step('q:99'),step('p:a'),step('p:c')]};
 const rows=[{id:'q:1',state:0},{id:'q:99',state:2},{id:'p:a',state:1},{id:'p:c',state:2}];
 const progress=routeProgress(plan,pool(rows),rows);
 assert.equal(progress.done,2);
 assert.equal(progress.running,1);
 assert.equal(progress.reserve,2);
 assert.equal(progress.planned,1);
 assert.equal(progress.next.step.id,'p:a');
 assert.equal(progress.entries[3].kind,'done');
 assert.equal(progress.entries[3].reason,'Non observée dans le journal');
 assert.equal(routeProgress(plan,pool(),[]).done,0);
 assert.equal(routeProgress(plan,pool(),[]).next.step.id,'q:1');
});
test('États depuis la route : aucun ajout implicite et aucune écriture des sources',()=>{
 const plan={budget:15,steps:[step('q:1',10),step('p:a',10),step('q:2'),step('q:99'),step('p:c')]};
 const rows=[{id:'q:1',state:0},{id:'p:a',state:0},{id:'q:2',state:0},{id:'q:99',state:1}];
 const sources=pool(rows),before=JSON.stringify({plan,rows,sample,objectives});
 for(const id of ['p:a','q:2','q:99','p:c','not-present']){
   assert.equal(routeStateChange(plan,sources,rows,id,1),null);
   assert.equal(routeStateChange(plan,sources,rows,id,2),null);
 }
 assert.equal(routeStateChange(plan,sources,rows,'q:1',3),null);
 assert.equal(routeStateChange(plan,sources,rows,'q:1',0),null);
 const running=routeStateChange(plan,sources,rows,'q:1',1);
 assert.equal(running[0].state,1);
 const finished=routeStateChange(plan,pool(running),running,'q:1',2);
 assert.equal(finished[0].state,2);
 assert.equal(routeProgress(plan,pool(finished),finished).done,1);
 assert.equal(routeStateChange(plan,pool(finished),finished,'q:1',1),null);
 assert.deepEqual(routeStateChange(plan,pool(finished),finished,'q:1',0),rows);
 assert.equal(routeStateChange(plan,sources,rows,'q:99',0)[3].state,0);
 assert.equal(JSON.stringify({plan,rows,sample,objectives}),before);
});
test('Aucune prochaine étape quand la source a expiré ou est hors budget',()=>{
 const plan={budget:15,steps:[step('q:1',60),step('q:2'),step('q:99')]};
 const rows=[{id:'q:1',state:1},{id:'q:2',state:0},{id:'q:99',state:2}];
 const progress=routeProgress(plan,pool(rows),rows);
 assert.equal(progress.next,null);
 assert.equal(progress.running,0);
 assert.equal(progress.reserve,2);
 assert.equal(progress.done,1);
 assert.equal(routeStateChange(plan,pool(rows),rows,'q:1',2),null);
 const missing=routeProgress(plan,new Map(),rows);
 assert.equal(missing.next,null);
 assert.equal(missing.done,1);
});
test('Démarrage direct : une seule ligne ajoutée en cours, jamais le lot ni les sources',()=>{
 const plan={budget:30,steps:[step('q:1'),step('q:2'),step('p:a'),step('p:c')]};
 const rows=[{id:'p:c',state:2}];
 const sources=pool(rows),before=JSON.stringify({plan,rows,sample,objectives});
 assert.equal(startPlannedRoute(plan,sources,rows,'p:a'),null,'ne saute pas le prochain objectif');
 assert.equal(startPlannedRoute(plan,sources,rows,'q:2'),null,'prête à rendre');
 assert.equal(startPlannedRoute(plan,sources,rows,'p:c'),null,'déjà cochée');
 assert.equal(startPlannedRoute(plan,new Map(),rows,'q:1'),null,'source disparue');
 const started=startPlannedRoute(plan,sources,rows,'q:1');
 assert.deepEqual(started,[{id:'p:c',state:2},{id:'q:1',state:1}]);
 assert.equal(startPlannedRoute(plan,pool(started),started,'q:1'),null,'pas de doublon');
 assert.equal(startPlannedRoute(plan,pool(started),started,'p:a'),null,'reprend une étape en cours');
 const full=Array.from({length:220},(_,i)=>({id:'q:'+(i+1000),state:0}));
 assert.equal(startPlannedRoute(plan,pool(full),full,'q:1'),null,'file pleine');
 assert.equal(JSON.stringify({plan,rows,sample,objectives}),before);
});
test('Résumé de reprise : priorité à la ligne en cours, les réserves ne deviennent pas des coches',()=>{
 const plan={budget:15,steps:[step('q:1',5,'z'),step('q:2'),step('p:a',5),step('p:c',5)]};
 const rows=[{id:'p:a',state:1},{id:'p:c',state:2}];
 const brief=routeBrief(plan,pool(rows),rows);
 assert.deepEqual(brief,{total:4,done:1,running:1,planned:1,reserve:1,budget:15,
    next:{kind:'running',title:'p:a',minutes:5,zone:'z',needsTransfer:false}});
 const unstarted=routeBrief(plan,pool(),[]);
 assert.equal(unstarted.next.title,'q:1');
 assert.equal(unstarted.next.needsTransfer,true);
 assert.equal(routeBrief(plan,new Map(),rows).next,null);
 assert.equal(routeBrief(plan,new Map(),rows).done,1);
});
test('Intégration des scripts navigateur (DOM minimal) : reprise active, transfert jamais au clic du tableau, changement de profil',()=>{
 const vm=require('node:vm');
 const registry=new Map(),storage=new Map([
   ['grimoire.hub.v3',JSON.stringify({data:{pseudo:'Demo',realm:'Test',level:12},race:'Humain',classe:'Mage'})],
   ['binch.custom.objectives.v1.demo.Humain.Mage',JSON.stringify([{id:'fake',title:'Objectif test',zone:'elwynn',done:false}])],
   ['binch.queue.v1.'+JSON.stringify(['demo','test','Humain','Mage']),JSON.stringify({version:1,rows:[{id:'p:fake',state:1}],route:{budget:15,steps:[step('p:fake',10)]}})]
 ]);
 class Element extends EventTarget{
   constructor(tag){super();this.tag=tag;this.children=[];this._text='';this._id='';}
   set id(v){this._id=v;if(v)registry.set(v,this);}
   get id(){return this._id;}
   set innerHTML(html){this._innerHTML=html;for(const m of html.matchAll(/<([a-z0-9]+)[^>]*?\sid="([^"]+)"/g)){const el=new Element(m[1]);el.id=m[2];this.append(el);}}
   get innerHTML(){return this._innerHTML||'';}
   set textContent(v){this._text=String(v);this.children=[];}
   get textContent(){return this._text;}
   append(...children){this.children.push(...children);}
   before(){}
   querySelector(){return null;}
   contains(node){return this.children.includes(node);}
   get firstElementChild(){return this.children[0]||null;}
   setAttribute(){}
   focus(){}
 }
 const doc=new EventTarget();
 doc.readyState='complete';doc.documentElement={};doc.activeElement=null;
 doc.getElementById=id=>registry.get(id)||null;doc.createElement=t=>new Element(t);
 doc.querySelector=()=>null;
 const hub=new Element('section');hub.id='page-hub';
 const win=new EventTarget();
 win.GRIMOIRE_ZONES=[{id:'elwynn',name:'Forêt d’Elwynn'}];
 const context=vm.createContext({document:doc,window:win,Event,MutationObserver:class{observe(){}},
  localStorage:{getItem:key=>storage.get(key)??null,setItem:()=>{throw Error('Écriture inattendue du tableau')}},
  queueMicrotask});
 vm.runInContext(source,context);
 vm.runInContext(require('node:fs').readFileSync(require.resolve('../public/binch/play-identity.js'),'utf8'),context);
 vm.runInContext(require('node:fs').readFileSync(require.resolve('../public/binch/play-now.js'),'utf8'),context);
 const text=id=>registry.get(id).textContent,call=id=>registry.get(id).dispatchEvent(new Event('click'));
 assert.match(text('binch-play-route-progress'),/demo · test · 0 \/ 1/);
 assert.equal(text('binch-play-route-next'),'À reprendre : Perso · Objectif test · 10 min prévues · Forêt d’Elwynn');
 assert.equal(text('binch-play-route-open'),'Reprendre ma route');
 let opened=0;doc.addEventListener('binch:plan-route',()=>opened++);
 const before=JSON.stringify([...storage]);call('binch-play-route-open');
 assert.equal(opened,1);assert.equal(JSON.stringify([...storage]),before);
 storage.set('grimoire.hub.v3',JSON.stringify({data:{pseudo:'Demo',realm:'Autre',level:12},race:'Humain',classe:'Mage'}));
 doc.dispatchEvent(new Event('binch:route-changed'));
 assert.match(text('binch-play-route-progress'),/demo · autre · Aucune route/);
 assert.doesNotMatch(text('binch-play-route-next'),/Objectif test/);
 assert.equal(text('binch-play-route-open'),'Préparer ma route');
 storage.set('binch.queue.v1.'+JSON.stringify(['demo','autre','Humain','Mage']),'corrompu');
 doc.dispatchEvent(new Event('binch:route-changed'));
 assert.equal(text('binch-play-route-progress'),'Route non disponible');
 assert.equal(text('binch-play-route-open'),'Ouvrir Ma route');
});
