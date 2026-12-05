import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const page=readFileSync(new URL('../big-cthu-beta/spartiate-suivi.html',import.meta.url),'utf8');
const env={};vm.runInNewContext(page.match(/<script id="sp-evolution-core">([\s\S]*?)<\/script>/)[1],env);
const B=env.BCSpEvolution;

const d='2026-12-05',now='2026-12-19',rows=[{id:'a',date:d,weight:'65',dips:'10',waist:''},{id:'b',date:'2026-12-12',weight:'66',dips:'',waist:'80'},{id:'c',date:now,weight:'67',dips:'12',waist:'79'},{id:'f',date:'2027-01-01',weight:'99'},{id:'old',date:'2026-12-04',weight:'100'},{id:'bad',date:'2026-02-30',weight:55}];
const s=B.summary(rows,'weight',now),p=B.plot(s.points);
const checks=[B.elapsed(d)===0,B.cycle('2026-12-04').before,B.cycle('2027-02-27').finished,B.cycle('2026-12-12').week===2,B.elapsed('2026-02-30')===null,s.points.length===3,s.delta===2,B.summary(rows,'dips',now).delta===2,B.summary(rows,'waist',now).delta===null,B.value({dips:0},'dips')===0,B.value({weight:''},'weight')===null,B.value({weight:null},'weight')===null,B.value({weight:'-1'},'weight')===null,B.summary([...rows,{id:'x',date:d,weight:64}],'weight',now).ambiguous,B.summary([...rows,{id:'x',date:now,weight:69}],'weight',now).delta===null,p.points.length===3,p.points.every(x=>Number.isFinite(x.x)&&Number.isFinite(x.y)),B.plot([])===null,B.plot([{day:0,v:0}]).max>0,B.summary(rows,'invalid',now).points.length===0];

test('cycle and evolution use only recorded values',()=>checks.forEach((v,i)=>assert.equal(v,true,'check '+i)));
test('photo page preserves local-only storage',()=>{assert.match(page,/connect-src 'none'/);assert.match(page,/spartiate-photo-local-v1/);assert.doesNotMatch(page,/<script src=/)});
