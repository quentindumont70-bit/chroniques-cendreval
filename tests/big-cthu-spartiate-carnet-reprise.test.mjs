import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const page=readFileSync(new URL('../big-cthu-beta/spartiate.html',import.meta.url),'utf8');

function start(){
 const row={date:'2026-01-05',name:'Exercice fictif',variant:'Variante test',load:'Charge de test',
  tempo:'Lent',unit:'cycles',series:[4,4],propre:true,note:'Ancienne note'};
 function el(){return {textContent:'',value:'',checked:false,children:[],
  append(...items){this.children.push(...items)},replaceChildren(){this.children=[]},
  get childElementCount(){return this.children.length},setAttribute(){},focus(){this.focused=true}}}
 const ids = {}, doc={getElementById(id){return ids[id]??=el()},createElement:el};
 const form=doc.getElementById('sp-route-form');
 form.elements=Object.fromEntries(['name','date','variant','load','tempo','unit','results','note','propre'].map(k=>[k,el()]));
 let writes=0,confirmations=0,consent=false;
 const env={document:doc,window:{addEventListener(){}},localStorage:{getItem(){return JSON.stringify([row])},setItem(){writes++}},
  confirm(){confirmations++;return consent}};
 vm.runInNewContext(page.match(/<script id="sp-route-code">([\s\S]*?)<\/script>/)[1],env);
 const button=ids['sp-route-history'].children[0].children[1];
 return {form,button,ids,get writes(){return writes},get confirmations(){return confirmations},allow(){consent=true}};
}

test('reprise copies only conditions; no old repetitions, note or validation',()=>{
 const run=start();
 run.button.onclick();
 const f=run.form.elements;
 assert.equal(f.name.value,'Exercice fictif');assert.equal(f.variant.value,'Variante test');
 assert.equal(f.load.value,'Charge de test');assert.equal(f.tempo.value,'Lent');assert.equal(f.unit.value,'cycles');
 assert.notEqual(f.date.value,'2026-01-05');
 assert.equal(f.results.value,'');assert.equal(f.note.value,'');assert.equal(f.propre.checked,false);
 assert.equal(f.results.focused,true);assert.equal(run.writes,0);assert.equal(run.confirmations,0);
});
test('existing draft is protected unless replacement is confirmed',()=>{
 const run=start();
 const f=run.form.elements;
 f.results.value='2 / 3';f.note.value='Note en cours';
 run.button.onclick();
 assert.equal(f.results.value,'2 / 3');assert.equal(f.note.value,'Note en cours');
 assert.equal(run.confirmations,1);assert.equal(run.writes,0);
 run.allow();run.button.onclick();
 assert.equal(f.results.value,'');assert.equal(f.note.value,'');
 assert.equal(run.confirmations,2);assert.equal(run.writes,0);
});
