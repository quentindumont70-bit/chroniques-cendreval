import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html=fs.readFileSync(new URL('../big-cthu-beta/equipements.html',import.meta.url),'utf8');
const sandbox={module:{exports:{}}};vm.runInNewContext(html.match(/<script id="fit-core">([\s\S]*?)<\/script>/)[1],sandbox);
const C=sandbox.module.exports;
test('centimetres, millimetres, comma, exact boundary and max',()=>{
 const a=C.compute('cm',['56,5','58','52.5'],['56','58','53'],['57','',''],'0');
 assert.equal(a[0].margin,500);assert.equal(a[0].state,'ok');assert.equal(a[1].state,'ok');assert.equal(a[2].state,'short');
 assert.equal(C.mm('565','mm'),C.mm('56,5','cm'));
});
test('uncertainty fails conservative, upper bound respected',()=>{
 const a=C.compute('mm',['560','580','540'],['560','570','500'],['570','575','540'],'2');
 assert.equal(a[0].state,'uncertain');assert.equal(a[1].state,'short');assert.equal(a[2].state,'uncertain');
});
test('invalid input, reversed ranges, huge tolerance',()=>{
 const f=(min,max,e)=>C.compute('cm',['56','58','53'],min,max,e);
 assert.throws(()=>f(['','',''],['','',''],'0'));assert.throws(()=>f(['56','57','52'],['55','',''],'0'));
 assert.throws(()=>f(['56','57','52'],['','',''],'56'));assert.throws(()=>C.mm('2e3','mm'));assert.throws(()=>C.mm('-2','mm'));
});
test('summary includes caveats and only explicit draft append, no truncation',()=>{
 const a=C.compute('cm',['56','58','53'],['56','57','52'],['','',''],'0'),s=C.summary(a,'Tuyau fictif');
 assert.match(s,/Ventilation/);assert.match(s,/Tuyau fictif/);assert.equal(C.appendNote('Note existante',s),'Note existante\n\n'+s);assert.throws(()=>C.appendNote('a'.repeat(800),s));
});
test('offline cache alignment and self-contained tool',()=>{
 const sw=fs.readFileSync(new URL('../big-cthu-beta/sw.js',import.meta.url),'utf8'),diag=fs.readFileSync(new URL('../big-cthu-beta/tournee-controle-iphone.html',import.meta.url),'utf8');
 assert(sw.includes('./equipements.html'));assert.equal(sw.match(/big-cthu-public-v2-v\d+/)[0],diag.match(/big-cthu-public-v2-v\d+/)[0]);
 assert(!html.match(/<script id="fit-core">([\s\S]*?)<\/script>/)[1].includes('localStorage'));
});
