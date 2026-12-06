import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../big-cthu-beta/nutrition.html',import.meta.url),'utf8');
const env={};
vm.runInNewContext(html.match(/<script>\n([\s\S]*?)<\/script>/)[1],env);
const J=env.BCJournal,date='2026-12-06';
const e=(id,date,macros)=>({id,date,meal:'Déjeuner',kind:'manual',name:id,amount:'',recipe:null,portions:null,macros});
test('seven-day trend distinguishes unknown, absent, partial and true zero',()=>{
 const t=J.trend([e('a',date,[500,40,30,10]),e('b',date,[200,null,12,5]),e('c','2026-12-05',[300,20,10,0]),e('d','2026-12-03',[0,0,0,0]),e('e','2026-12-02',[null,null,null,null])],date,1);
 assert.equal(t.days.length,7);
 assert.equal(t.days[0].date,'2026-11-30');
 assert.equal(t.days.at(-1).partial,true);
 assert.equal(t.days.at(-1).value,40);
 assert.equal(t.days.find(d=>d.date==='2026-12-03').value,0);
 assert.equal(t.days.find(d=>d.date==='2026-12-02').value,null);
 assert.equal(t.recorded,4);
 assert.equal(t.fullDays,2);
 assert.equal(t.average,10);
 assert.equal(J.trend([],date,1).average,null);
});
test('current targets are opt-in and energy needs explicit day type',()=>{
 const p={protein:120,training:2300,rest:2100,carbs:30,days:{[date]:'training'}};
 assert.equal(JSON.stringify(J.targetsFor(p,date)),'[2300,120,null,30]');
 assert.equal(J.targetsFor(p,'2026-12-05')[0],null);
 assert.ok(J.targetsFor(null,date).every(v=>v===null));
});
