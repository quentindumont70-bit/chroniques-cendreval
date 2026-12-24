const test=require('node:test');
const assert=require('node:assert/strict');
const source=require('node:fs').readFileSync(require.resolve('../public/binch/session-queue.js'),'utf8');
const {inspectReturn,decisions,decide}=require('node:vm').runInThisContext('(module=>{'+source+';return module.exports})')({});
const identity=['demo','test','Humain','Mage'];
const q=(id,complete=false)=>({id,title:'Test '+id,complete});
const at='2025-01-03T00:00:00Z',from='2025-01-02T00:00:00Z';
const delta={from,to:at,reference:{identity,log:[q(1),q(2),q(3),q(5,true)]}};
const last={name:'Demo',realm:'Test',queueProfile:identity.slice(2),capturedAt:at,
 questLog:[q(1,true),q(4),q(5)],questIdList:['2','4'],sessionDelta:delta};
const ids=['q:1','q:2','q:3','q:4','q:5','p:local','p:lost'];
const rows=ids.map((id,i)=>({id,state:i===1?1:i===4?2:0}));
const plan={steps:[{id:'p:open'},{id:'q:1'}]};
const personal=[{id:'open',title:'Libre',done:false},{id:'local',title:'Local',done:true}];
const inspect=(capture=last,readable=true,parts=identity)=>inspectReturn(parts,capture,readable,plan,rows,personal,Date.parse(at)+1000);
const find=(report,id)=>report.lines.find(x=>x.id===id);
test('Journal, indicateurs, conflits et intentions locales restent indépendants',()=>{
 const original=JSON.stringify({plan,rows,last,personal});
 const report=inspect();
 assert.equal(report.from,from);
 assert.equal(report.lines.length,8);
 assert.equal(find(report,'q:1').kind,'ready');
 assert.equal(find(report,'q:2').kind,'flag');
 assert.equal(find(report,'q:3').kind,'absent');
 assert.equal(find(report,'q:3').title,'Test 3');
 assert.equal(find(report,'q:4').kind,'conflict');
 assert.equal(find(report,'q:5').conflict,true);
 assert.equal(find(report,'p:local').kind,'closed');
 assert.equal(find(report,'p:lost').kind,'unknown');
 assert.equal(find(report,'p:open').state,undefined);
 assert.equal(JSON.stringify({plan,rows,last,personal}),original);
});
test('Identités incomplètes, homonymes, autre classe et autre race ne reprennent aucune preuve',()=>{
 for(const [i,value] of [[0,'other'],[1,'autre'],[1,''],[2,'Elfe'],[3,'Prêtre']]){
  const parts=identity.slice();parts[i]=value;
  const r=inspect(last,true,parts);
  assert.equal(r.dated,false);
  assert.equal(find(r,'q:2').kind,'unknown');
  assert.equal(find(r,'q:3').title,'Quête #3');
 }
 assert.equal(inspect({...last,queueProfile:null}).dated,false);
});
test('Journal vide, absent, invalide ou dupliqué et référence incohérente',()=>{
 assert.equal(find(inspect({...last,questLog:[]}),'q:1').kind,'absent');
 assert.equal(find(inspect(last,false),'q:1').kind,'unknown');
 assert.equal(find(inspect({...last,questLog:[q(1),q(1)]}),'q:1').kind,'unknown');
 for(const patch of [{from:at},{to:from},{reference:{...delta.reference,identity:['demo','other','Humain','Mage']}}]){
  const report=inspect({...last,sessionDelta:{...delta,...patch}});
  assert.equal(report.from,null);
  assert.equal(find(report,'q:3').title,'Quête #3');
 }
});
test('La fraîcheur vient du jeu. Une ancienne file reste lisible sans migration automatique',()=>{
 assert.equal(inspect().old,false);
 assert.equal(inspectReturn(identity,last,true,plan,rows,personal,Date.parse(at)+86400000).old,true);
 for(const capturedAt of [null,'invalide','2030-01-01T00:00:00Z'])
  assert.equal(inspect({...last,capturedAt,updated:at}).dated,false);
 assert.deepEqual(decisions({version:1,rows}),[]);
 assert.equal(inspect({...last,sessionDelta:{from,to:at}}).from,null);
});
test('Journal limité, réouverture, annulation exacte, aucun ajout de ligne hors file',()=>{
 const initial={version:1,route:plan,rows,extra:true};
 const done=decide(initial,'q:2','toggle');
 assert.equal(rows[1].state,1);
 assert.equal(done.rows[1].state,2);
 const reopened=decide(done,'q:2','toggle');
 assert.equal(reopened.rows[1].state,0);
 const undo=decide(decide(reopened,'q:2','undo'),'q:2','undo');
 assert.deepEqual(undo.rows,rows);
 assert.equal(undo.route,plan);
 assert.equal(undo.extra,true);
 assert.throws(()=>decide(initial,'p:open','toggle'));
 assert.throws(()=>decide({...done,rows},'q:2','undo'));
 assert.throws(()=>decide(done,'q:3','undo'));
 assert.throws(()=>decisions({decisions:[{id:'q:1',before:-1,after:2}]}));
 let state=initial;
 for(let i=0;i<42;i++)state=decide(state,'q:1','toggle');
 assert.equal(decisions(state).length,32);
});
