import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../big-cthu-beta/kitchen-shared.js',import.meta.url),'utf8');
const journal=readFileSync(new URL('../big-cthu-beta/nutrition.html',import.meta.url),'utf8').match(/<script>\n([\s\S]*?)<\/script>/)[1];
const key='big-cthu-kitchen-personal-recipes-v1';
const recipe=['BK-P-test0001','Recette locale de test','Œufs',15,[['œufs sans coquille',100]],'Cuire les œufs à cœur.',[140,13,10,1]];
function setup(data=new Map()){
  const storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
  const env={document:{readyState:'loading',addEventListener(){}},addEventListener(){},localStorage:storage};
  vm.runInNewContext(source,env);
  return {B:env.BCKitchen,storage,data};
}
test('local immutable recipe and version remain usable after reload',()=>{
  const {B,storage,data}=setup();
  const base=B.recipes.length;
  assert.equal(B.addPersonal(storage,recipe).status,'ok');
  assert.equal(B.recipes.length,base+1);
  assert.equal(B.addPersonal(storage,recipe).status,'duplicate');
  const next=['BK-P-test0002','Recette locale de test V2',...recipe.slice(2)];
  assert.equal(B.addPersonal(storage,next).status,'ok');
  const {B:R}=setup(data);
  assert.equal(R.recipes.length,base+2);
  const day='2026-12-05',plan={date:day,portions:6,meals:Array.from({length:7},()=>[recipe[0],'',''])};
  assert.equal(R.summarize(plan,day).entries[0].id,recipe[0]);
  assert.equal(R.summarize(plan,day).total[1],13);
});
test('invalid, stale or corrupt local storage is never overwritten',()=>{
  const {B,storage,data}=setup();
  assert.equal(B.addPersonal(storage,[...recipe.slice(0,6),[null,13,10,1]]).status,'invalid');
  data.set(key,JSON.stringify([recipe]));
  assert.equal(B.addPersonal(storage,['BK-P-test0002','Autre',...recipe.slice(2)]).status,'stale');
  data.set(key,'broken');
  const {B:R}=setup(data);
  assert.equal(R.personalStatus().status,'blocked');
  assert.equal(R.addPersonal(storage,recipe).status,'blocked');
  assert.equal(data.get(key),'broken');
});
test('journal accepts personal recipe identifiers with frozen macros',()=>{
  const env={};vm.runInNewContext(journal,env);
  const J=env.BCJournal,e=J.recipeEntry(recipe,.5,{id:'j1',date:'2026-12-05',meal:'Déjeuner'});
  assert.ok(J.valid(e));assert.equal(e.macros[1],6.5);
});
