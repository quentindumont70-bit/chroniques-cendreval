import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=f=>readFileSync(new URL('../big-cthu-beta/'+f,import.meta.url),'utf8');
function check(index,tour,assert){
 const defs=index.slice(index.indexOf("const items="),index.indexOf("const $=s=>"));
 const search=index.slice(index.indexOf("const normalize=s=>"),index.indexOf("const host=$('#tiles')"));
 const run=new Function('q','isSteph',defs+"\nconst profile=isSteph?'steph':'bobinch';const $=()=>({value:q});"+search+"return accessible.map(i=>i[3]);");
 assert(run('BSI',false)[0]==='ordos-direct');
 assert(run('ordonnance',false)[0]==='ordos-direct');
 assert(run('Topaze',false).join()==='todo-prive');
 assert(!run('',false).includes('ordos-direct')&&!run('BSI',true).includes('ordos-direct'));
 assert(index.includes("b.href='./tournee-complete.html#ordos'"));
 const f=tour.slice(tour.indexOf('function tqOpenRequestedView('),tour.indexOf('let tqOpenedRequestedView='));
 let clicked=0;
 const op=new Function('document',f+'\nreturn tqOpenRequestedView;')({querySelector:s=>({click:()=>{assert(s==='nav.tabs button[data-t="ordo"]');clicked++;}})});
 assert(op('#ordos')&&clicked===1);
 assert(!op('#print')&&!op('#ordos?id=abc')&&!op('#import-json')&&clicked===1);
 assert(tour.includes('render();lockNow();tqOpenedRequestedView=tqOpenRequestedView(location.hash)'));
}
test('Ouvrir Ordos sans modifier le cockpit ni contourner le coffre',()=>check(read('index.html'),read('tournee-complete.html'),assert.ok));
