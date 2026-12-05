import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const page=readFileSync(new URL('../big-cthu-beta/spartiate.html',import.meta.url),'utf8');
const env={};for(const id of ['spartiate-coach-code','sp-progression-code'])vm.runInNewContext(page.match(new RegExp('<script id="'+id+'">([\\s\\S]*?)<\\/script>'))[1],env);

const P=env.BCSpProgress,d='2026-12-05',base={exercise:'Dips',weight:15,reps:10,count:3,date:d},good={sleep:5,energy:5,sore:1,pain:'no'},m={id:'a',date:d,weight:25,cycles:4,sets:3,quality:'clean',rir:2};
const r=P.comparable([base,{...base,date:'2026-12-06'},{...base,weight:10},{...base,exercise:'Full Metal Merguez'},{...base,date:'2026-12-09'}],'dips',15,'2026-12-06');
const checks=[r.length===2,r[0].reps===30,r[0].min===10,P.progression(r,10,'yes',good).includes('Palier envisageable'),!P.progression(r,10,'',good).includes('Palier envisageable'),P.progression(r,10,'yes',{...good,pain:'yes'}).includes('Récupération'),P.progression(r.slice(0,1),10,'yes',good).includes('Consolide'),P.progression([],10,'yes',good).includes('Aucune'),P.validRow(m),!P.validRow({...m,rir:1}),P.weekly([m],[d]).cycles===12,P.weekly([m],[]).sets===0,P.weekly(null,[d])===null,P.readRows({getItem:()=>'{x'}).status==='blocked',P.readRows({getItem:()=>JSON.stringify([m,m])}).status==='blocked',P.complexAdvice({...m,quality:'rough'}).includes('Réduis'),P.comparable([{...base,exercise:'Full Metal Merguez'}],'Full Metal Merguez',15,d).length===0];

test('comparable loads, progression safeguards, local complex journal',()=>checks.forEach((v,i)=>assert.equal(v,true,'check '+i)));
