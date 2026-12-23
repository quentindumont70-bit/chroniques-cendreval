const test = require('node:test');
const assert = require('node:assert/strict');
const source = require('node:fs').readFileSync(require.resolve('../public/binch/session-queue.js'),'utf8');
const {change,decode,journal,routePlan,routeSources,itinerary,grouped,fillPlan} = require('node:vm').runInThisContext('(module => {'+source+'; return module.exports;})')({});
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
