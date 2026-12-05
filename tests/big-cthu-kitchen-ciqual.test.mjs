import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const env={};
vm.runInNewContext(readFileSync(new URL('../big-cthu-beta/kitchen-shared.js',import.meta.url),'utf8'),env);
const B=env.BCKitchen;
test('Ciqual snapshot preserves unique codes and missing values',()=>{
  assert.equal(B.foodProfiles.length,3484);
  assert.equal(new Set(B.foodProfiles.map(p=>p[0])).size,3484);
  assert.equal(B.foodProfiles.filter(p=>p[2].every(v=>v!==null)).length,3006);
  assert.ok(B.foodProfiles.every(p=>p[3].every((v,i)=>v===null||p[2][i]===null)));
});
test('bounded accent-insensitive food search and exact codes',()=>{
  assert.ok(B.searchFoods('bœuf haché',4).length===4);
  assert.equal(B.searchFoods('22000')[0][2][3],.06);
  assert.equal(B.searchFoods('comté')[0][0],'12110');
  assert.ok(B.searchFoods('saumon cru').every(p=>/cru/i.test(p[1])));
  assert.ok(B.searchFoods('poulet').length<=35);
  assert.equal(B.searchFoods('').length,0);
  assert.equal(B.searchFoods('inexistant-zzzz').length,0);
});
test('calculator retains legacy example and incomplete-data guard',()=>{
  const row=(code,g)=>({name:code,g,values:B.searchFoods(code)[0][2]});
  assert.equal(JSON.stringify(B.calculateMacros([row('36017',200),row('20057',150),row('16400',10)]).totals),'[343.2,51.2,11.8,3.3]');
  assert.equal(B.calculateMacros([row('12110',100)]).ok,false);
});
