import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
const read=n=>readFileSync(new URL('../big-cthu-beta/'+n,import.meta.url),'utf8');
const source=read('kitchen-shared.js'),html=read('kitchen.html');
function fixture(data=new Map()){
 const storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
 const env={document:{readyState:'loading',addEventListener(){}},addEventListener(){},localStorage:storage};
 vm.runInNewContext(source,env);
 return {B:env.BCKitchen,storage,data};
}
const {B}=fixture(),fest=B.recipes.slice(150,160);
test('The original 150 base recipe tuples remain byte-identical after serialization',()=>{
 assert.equal(createHash('sha256').update(JSON.stringify(B.recipes.slice(0,150))).digest('hex'),'b481034a2c8c0fd1d831d0ef80a762f903f889ca59bc4d0971cdcc6d918268c5');
 assert.equal(B.recipes.length,160);
});
test('Ten genuine illustrated recipes: stable IDs, positive quantities, instructions, estimated macros',()=>{
 assert.equal(fest.length,10);
 for(let i=0;i<10;i++){
  const r=fest[i];assert.equal(r[0],'BK-'+(151+i));assert.equal(r[2],'Apéro & fêtes');
  assert.ok(r[4].length>=2&&r[4].every(x=>typeof x[0]==='string'&&Number.isFinite(x[1])&&x[1]>0));
  assert.ok(r[5].length>40&&r[6].length===4&&r[6].every(x=>Number.isFinite(x)&&x>=0));
 }
 const photos=JSON.parse(html.match(/FEST_PHOTOS=(\{[^\n]*?\})(?:,|;)/)[1]);
 assert.equal(Object.keys(photos).length,10);
 for(const r of fest){
   const b=Buffer.from(photos[r[0]].split(',')[1],'base64');
   assert.equal(b.subarray(0,3).toString('hex'),'ffd8ff');
   assert.ok(b.length>10000&&b.length<50000);
 }
});
test('All ten IDs can feed existing menu and nutrition summary',()=>{
 const day='2026-12-05';
 for(const r of fest){
  const plan={date:day,portions:6,meals:Array.from({length:7},()=>[r[0],'',''])};
  assert.ok(B.validPlan(plan));
  assert.equal(B.summarize(plan,day).entries[0].id,r[0]);
  assert.equal(B.summarize(plan,day).total[1],r[6][1]);
 }
});
test('A pre-existing user recipe sharing the seasonal title is preserved',()=>{
 const key='big-cthu-kitchen-personal-recipes-v1';
 const prior=['BK-P-fetes-old001',fest[0][1],'Végétarien',15,[['aubergine',100]],'Cuire jusqu’à tendreté.',[50,2,2,4]];
 const payload=JSON.stringify([prior]),data=new Map([[key,payload]]);
 const {B:R}=fixture(data);
 assert.equal(R.recipes.length,161);
 assert.ok(R.recipes.some(x=>x[0]===prior[0]));
 assert.equal(data.get(key),payload);
});
