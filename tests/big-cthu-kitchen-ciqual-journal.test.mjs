import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const read=n=>readFileSync(new URL('../big-cthu-beta/'+n,import.meta.url),'utf8');
const env={};
vm.runInNewContext(read('kitchen-shared.js'),env);
vm.runInNewContext(read('nutrition.html').match(/<script>\n([\s\S]*?)<\/script>/)[1],env);
const B=env.BCKitchen,J=env.BCJournal,date='2026-12-05',base={id:'a',date,meal:'Déjeuner'};
test('Ciqual entry scales the consumed weight and freezes reference values',()=>{
 const e=J.foodEntry(B.searchFoods('36017')[0],200,base);
 assert.ok(J.valid(e));
 assert.equal(JSON.stringify(e.macros),'[220,46.8,3,0]');
 assert.equal(e.food.code,'36017');
 assert.equal(e.food.grams,200);
 assert.equal(J.valid({...e,macros:[1,2,3,4]}),false);
 assert.equal(J.foodEntry(B.searchFoods('36017')[0],0,base),null);
});
test('partial food values and legacy journal entries stay compatible',()=>{
 const e=J.foodEntry(B.searchFoods('12110')[0],40,base);
 const old=J.recipeEntry(B.recipes[0],1,{...base,id:'b'});
 assert.ok(J.valid(e)&&J.valid(old));
 assert.equal(e.macros[3],null);
 assert.equal(J.summarize([e,old],date).known[3],1);
 assert.ok(J.valid({...base,kind:'manual',recipe:null,portions:null,name:'Aliment libre',amount:'',macros:[null,null,null,null]}));
});
test('corrupt journal data is not silently discarded',()=>{
 const e=J.foodEntry(B.searchFoods('22000')[0],100,base);
 assert.equal(J.read({getItem:()=>JSON.stringify([e])}).status,'ok');
 assert.equal(J.read({getItem:()=>JSON.stringify([e,e])}).status,'blocked');
 assert.equal(J.read({getItem:()=>'invalid'}).status,'blocked');
});
