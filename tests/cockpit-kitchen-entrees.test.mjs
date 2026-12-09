import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=f=>readFileSync(new URL('../big-cthu-beta/'+f,import.meta.url),'utf8');
function run(index,kitchen,assert){
 const defs=index.slice(index.indexOf("const items="),index.indexOf("const $=s=>"));
 const search=index.slice(index.indexOf("const normalize=s=>"),index.indexOf("const host=$('#tiles')"));
 const probe=new Function("q",defs+"\nconst profile='bobinch',isSteph=false;const $=()=>({value:q});"+search+"return accessible;");
 for(const q of ['Stock','MON STOCK','stock cuisine','placard','cuisiner avec mon stock']){
  const rows=probe(q);assert(rows.length===1&&rows[0][4]==='./kitchen.html#stock');
 }
 for(const q of ['courses','mes courses','LISTE DE COURSES','faire les courses']){
  const rows=probe(q);assert(rows.length===1&&rows[0][4]==='./kitchen.html#courses');
 }
 assert(probe('garde-manger').some(x=>x[3]==='pantry'));
 assert(probe('Nutrition').some(x=>x[3]==='nutrition'));
 assert(probe('BSI')[0][3]==='ordos-direct');
 assert(probe('Topaze').map(x=>x[3]).join()==='todo-prive');
 assert(!probe('').some(x=>x[3]==='kitchen-direct'));
 assert(index.includes("if(i[3]==='kitchen-direct'){b.href=i[4];}"));
 assert(kitchen.includes("['tabShop','shop','courses']")&&kitchen.includes("['tabPantry','pantry','stock']")&&kitchen.includes('tab(location.hash.slice(1))'));
}
test('Recherche du cockpit : stock et courses ouvrent le bon écran de Kitchen',()=>run(read('index.html'),read('kitchen.html'),assert.ok));
