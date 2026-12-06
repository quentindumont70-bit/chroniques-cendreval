import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const page=readFileSync(new URL('../big-cthu-beta/spartiate-suivi.html',import.meta.url),'utf8');const env={};vm.runInNewContext(page.match(/<script id="sp-monument-core">([\s\S]*?)<\/script>/)[1],env);const M=env.BCSpMonument;

const now='2026-12-13',f=[{date:'2026-12-05',count:3},{date:'2026-12-05',count:2},{date:'2026-12-12',count:4},{date:'2026-12-14',count:50},{date:'2026-12-04',count:100}],c={'2026-12-05':{},'2026-12-12':{},'2026-12-14':{}},m=[{date:'2026-12-06',sets:2,cycles:3}],w=M.calendar(now,f,c,m),z=M.calendar(now,null,null,null),r=[{name:'Développé',weight:10,date:'2026-12-06'},{name:'Dips',weight:15,date:'2026-12-13'},{name:'Dips',weight:10,date:'2026-12-05'}];
const checks=[w.length===12,w[0].sets===5,w[0].forceDays===1,w[0].cycles===6,w[0].recovery===1,w[1].sets===4,w[1].state==='current',w[2].state==='future',w[2].sets===0,w[11].end==='2027-02-27',z[0].sets===null,z[0].recovery===null,M.calendar('invalid',[],{},[]).length===0,M.calendar('2027-03-01',[{date:'2027-02-27',count:3},{date:'2027-02-28',count:9}],{},[])[11].sets===3,M.filter(r,'developpe','name').length===1,M.filter(r,'dips','name')[0].weight===10,M.filter(r,'','recent')[0].date==='2026-12-13',M.filter(null,'','name')===null];

test('monument calendar uses real dates, distinct force days, recovery and complex cycles',()=>checks.forEach((v,i)=>assert.equal(v,true,'check '+i)));
test('monument retains strict privacy and text export',()=>{assert.match(page,/connect-src 'none'/);assert.match(page,/id="monument-weeks"/);assert.match(page,/id="pantheon-export"/);assert.match(page,/MON.filter\(r.records/);assert.doesNotMatch(page,/<script src=/)});
