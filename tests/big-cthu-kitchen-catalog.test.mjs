import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const read=n=>readFileSync(new URL('../big-cthu-beta/'+n,import.meta.url),'utf8');
const env={};
for(const n of ['kitchen-shared.js','spartiate-fuel.js'])vm.runInNewContext(read(n),env);
const B=env.BCKitchen,F=env.BCFuel;
test('Kitchen retains 150 or more unique recipes and stable IDs',()=>{
  assert.ok(B.recipes.length>=150);
  assert.equal(new Set(B.recipes.map(r=>r[0])).size,B.recipes.length);
  assert.equal(new Set(B.recipes.map(r=>r[1])).size,B.recipes.length);
  for(let n=1;n<=150;n++){
    const r=B.recipes.find(x=>x[0]==='BK-'+String(n).padStart(3,'0'));
    assert.ok(r,'missing recipe '+n);
    assert.ok(r[4].length>=3&&r[4].every(x=>typeof x[0]==='string'&&Number.isFinite(x[1])&&x[1]>0));
    assert.ok(r[5].length>0&&r[6].length===4&&r[6].every(x=>Number.isFinite(x)&&x>=0));
  }
});
test('new catalogue IDs work in menu summary and nutrition suggestions',()=>{
  const day='2026-12-05',plan={date:day,portions:6,meals:Array.from({length:7},()=>['BK-117','BK-126','BK-150'])};
  assert.ok(B.validPlan(plan));
  const result=B.summarize(plan,day);
  assert.equal(result.status,'planned');
  assert.equal(result.entries.length,3);
  assert.equal(result.total[1],['BK-117','BK-126','BK-150'].reduce((sum,id)=>sum+B.recipes.find(r=>r[0]===id)[6][1],0));
  assert.ok(F.suggest(F.blank(),day,result,B.recipes,30).every(r=>!['BK-117','BK-126','BK-150'].includes(r.id)));
});
test('Kitchen and Nutrition consume the shared catalogue',()=>{
  assert.match(read('kitchen.html'),/RECIPES=globalThis\.BCKitchen\.recipes/);
  assert.match(read('nutrition.html'),/B\.recipes/);
  assert.match(read('kitchen.html'),/value="new"/);
});
