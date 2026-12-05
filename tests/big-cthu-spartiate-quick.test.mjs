import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const page=readFileSync(new URL('../big-cthu-beta/spartiate.html',import.meta.url),'utf8');
const force=readFileSync(new URL('../big-cthu-beta/force.html',import.meta.url),'utf8');
const env={};vm.runInNewContext(page.match(/<script id="sp-quick-core">([\s\S]*?)<\/script>/)[1],env);
const Q=env.BCSpQuick;

const d='2026-12-05',sample={key:'dip',exercise:'Dips',date:d,weight:'15',reps:'8',count:'1',id:'a',now:d},r=Q.make(sample),r2=Q.make({...sample,id:'b',count:3,weight:0});
let raw=null;const storage={getItem:()=>raw,setItem:(k,v)=>{raw=v}};
const checks=[Q.valid(r),r.group==='Pectoraux',r.weight===15,r.reps===8,r.count===1,Q.read(storage).length===0,Q.write(storage,a=>Q.append(a,r)).length===1,Q.write(storage,a=>Q.append(a,r2)).length===2,Q.matching(Q.read(storage),'dips',d).length===2,Q.last(Q.read(storage),'DIPS',d).id==='b',Q.write(storage,a=>a.filter(x=>x.id!=='b')).length===1,!Q.valid({...r,weight:''}),!Q.valid({...r,count:0}),Q.SIDE.includes('one'),!Object.hasOwn(Q.MAP,'side')];
function rejects(fn){try{fn();return false}catch{return true}}
checks.push(rejects(()=>Q.make({...sample,weight:''})),rejects(()=>Q.make({...sample,date:'2026-12-06'})),rejects(()=>Q.make({...sample,key:'merguez'})),rejects(()=>Q.append([r],r)),rejects(()=>Q.read({getItem:()=>'{x'})),rejects(()=>Q.read({getItem:()=>JSON.stringify([r,r])})));

test('express entries, latest data, validation and undo',()=>checks.forEach((v,i)=>assert.equal(v,true,'check '+i)));
test('same force store and fresh writes, coach refresh, no timed or complex entry',()=>{assert.match(force,/big-cthu-v2-strength-v1/);assert.match(force,/await locked\(\(\)=>save\(readFresh\(\)/);assert.match(page,/spQuickAttach\(a,e,date,sets\)/);assert.match(page,/sp-force-change/);assert.ok(!Q.MAP.merguez&&!Q.MAP.side)});
