const test = require('node:test');
const assert = require('node:assert/strict');
const source = require('node:fs').readFileSync(require.resolve('../public/binch/session-queue.js'),'utf8');
const {change,decode,journal} = require('node:vm').runInThisContext('(module => {'+source+'; return module.exports;})')({});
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
