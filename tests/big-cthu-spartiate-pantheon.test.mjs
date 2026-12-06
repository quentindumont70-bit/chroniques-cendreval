import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const page=readFileSync(new URL('../big-cthu-beta/spartiate-suivi.html',import.meta.url),'utf8');const env={};vm.runInNewContext(page.match(/<script id="sp-pantheon-core">([\s\S]*?)<\/script>/)[1],env);const P=env.BCSpPantheon;

const now='2026-12-12',f=[{exercise:'Dips',date:'2026-12-05',weight:15,reps:8,count:2},{exercise:'Dips',date:'2026-12-08',weight:15,reps:10,count:1},{exercise:'Dips',date:'2026-12-08',weight:20,reps:4,count:1},{exercise:'Dips',date:'2026-12-04',weight:15,reps:99,count:1},{exercise:'Dips',date:'2026-12-13',weight:15,reps:100,count:1}],c={'2026-12-05':{a:true,b:false},'2026-12-08':{a:true,b:true},'2026-12-13':{a:true}},b={'2026-12-05':{sleep:4,energy:3,sore:2},'2026-12-08':{sleep:2,energy:5,sore:4}},m=[{date:'2026-12-05',sets:3,cycles:4}],r=P.report(now,c,f,b,m,[{date:'2026-12-05'},{date:'2026-12-05'}]);
const checks=[r.day===7,!r.finished,r.checkDays===2,r.checks===3,r.forceDays===2,r.sets===4,r.merguezDays===1,r.cycles===12,r.checkins===2,r.sleep===3,r.energy===4,r.sore===3,r.photoDays===1,r.records.length===2,r.records[0].best===10,r.records[0].days===2,r.records[1].weight===20,P.report('2027-03-01',null,null,null,null,null).day===84,P.report('2027-03-01',null,null,null,null,null).finished,P.report(now,null,null,null,null,null).sets===null,P.report(now,{},[],{},[],[]).sets===0,!P.inCycle('2027-02-28','2027-03-01'),P.inCycle('2027-02-27','2027-03-01'),!P.inCycle('2026-02-30',now),P.records([{exercise:'Merguez',date:now,weight:25,reps:4}],now).length===0];

test('cycle-bound report, records per load, no fabricated data',()=>checks.forEach((v,i)=>assert.equal(v,true,'check '+i)));
test('private report, opt-in plaintext export without photos',()=>{assert.match(page,/connect-src 'none'/);assert.match(page,/Exporter un résumé personnel non chiffré, sans photo/);assert.match(page,/pantheonPhotoReady=true/);assert.doesNotMatch(page,/<script src=/)});
