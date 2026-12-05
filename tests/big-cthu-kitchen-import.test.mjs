import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const env={};
vm.runInNewContext(readFileSync(new URL('../big-cthu-beta/kitchen-shared.js',import.meta.url),'utf8'),env);
const B=env.BCKitchen;
const text=['Titre : Poulet de test','Catégorie : Volailles','Durée : 25 min','Portions : 2','Ingrédients :','0,4 kg de filet de poulet','Brocoli : 300 g','20 g beurre','Préparation :','Cuire le poulet à cœur.','Cuire le brocoli.'].join('\n');
test('strict text import scales quantities and preserves instructions',()=>{
  const p=B.importRecipe(text);
  assert.ok(p.ok,JSON.stringify(p.errors));
  assert.equal(JSON.stringify(p.draft.ingredients),JSON.stringify([['filet de poulet',200],['Brocoli',150],['beurre',10]]));
  assert.equal(p.draft.method.split('\n').length,2);
  assert.equal(B.recipes.length,150);
});
test('unknown units, missing servings and quantity ranges are rejected',()=>{
  for(const s of [text.replace('20 g beurre','2 cuillères beurre'),text.replace('Portions : 2\n',''),text.replace('20 g beurre','20 g à 30 g beurre')])assert.equal(B.importRecipe(s).ok,false);
});
test('macro estimates sum explicit values per 100 g; incomplete values remain unknown',()=>{
  const row=(code,g)=>({name:code,g,values:B.foodProfiles.find(p=>p[0]===code)[2]});
  const result=B.calculateMacros([row('36017',200),row('20057',150),row('16400',10)]);
  assert.ok(result.ok);
  assert.equal(JSON.stringify(result.totals),JSON.stringify([343.2,51.2,11.8,3.3]));
  const partial=B.calculateMacros([row('12110',100)]);
  assert.equal(partial.ok,false);
  assert.ok(partial.totals.every(x=>x===null));
  assert.equal(B.calculateMacros([{name:'invalide',g:100,values:[100,80,40,0]}]).ok,false);
});
