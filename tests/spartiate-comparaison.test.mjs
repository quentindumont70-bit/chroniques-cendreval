import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const html=readFileSync(new URL('../big-cthu-beta/spartiate.html',import.meta.url),'utf8');
const env={};
runInNewContext(html.match(/<script id="sp-route-code">([\s\S]*?)<\/script>/)[1],env);
const {timeline,differences,read,KEY}=env.BCSpRoute;
const base=Object.freeze({date:'2001-01-02',name:'Test A',variant:'Test',load:'2,75 kg',tempo:'Lent',unit:'reps',series:[4,3],propre:true,note:''});
const prior={...base,date:'2001-01-01',series:[2,4,1]};
const compare=(rows,sample=base)=>timeline(rows,sample,base.date);

test('Dates civiles, totaux, volume exact en grammes et séries manquantes',()=>{
 const rows=Object.freeze([prior,base]);
 const [day,before]=compare(rows);
 assert.equal(day.date,base.date);
 assert.equal(day.total,7);
 assert.equal(day.volume,19250);
 assert.equal(day.best,4);
 assert.equal(day.count,2);
 const table=differences(day,before);
 assert.deepEqual([...table.at(-1)],[3,null,1]);
 assert.deepEqual([...table.at(-2)],[2,3,4]);
 assert.equal(rows[0],prior);
});

test('Plusieurs saisies le même jour ne créent pas un ordre de séries',()=>{
 const [day,before]=compare([prior,base,{...base,series:[5]}]);
 assert.equal(day.total,12);
 assert.equal(day.best,5);
 assert.equal(day.volume,33000);
 assert.equal(differences(day,before).length,4);
 assert.equal(differences(day).length,4);
});

test('Filtre des conditions, des dates et du marquage propre',()=>{
 const changes=[{variant:'Autre'},{load:'3 kg'},{tempo:'Rapide'},{unit:'sec'},
  {name:'Test B'},{propre:false},{date:'2001-01-03'}];
 assert.equal(compare(changes.map(x=>({...base,...x}))).length,0);
 for(const k of ['load','tempo','variant']){
  const incomplete={...base,[k]:''};
  assert.equal(compare([incomplete],incomplete).length,0);
 }
 assert.equal(compare([{...base,name:'TEST A'}]).length,1);
});

test('Aucune conversion implicite des charges libres, durées et cycles',()=>{
 for(const patch of [{unit:'sec'},{unit:'cycles'},...['2 x 5 kg','5','0 kg','5 lb','sac 5 kg','-1 kg','5-6 kg'].map(load=>({load}))]){
  const row={...base,...patch};
  const [day]=compare([row],row);
  assert.equal(day.volume,null);
  assert.equal(differences(day).length,3);
 }
});

test('Anciennes entrées conservées et lecture sans écriture',()=>{
 const data=JSON.stringify([base,prior]);
 const store={getItem(key){assert.equal(key,KEY);return data}};
 assert.equal(compare(read(store)).length,2);
 assert.equal(JSON.stringify(read(store)),data);
 assert.throws(()=>read({getItem:()=>'{'}));
 assert.equal(compare([]).length,0);
});
