import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const page=readFileSync(new URL('../big-cthu-beta/spartiate.html',import.meta.url),'utf8');const env={};vm.runInNewContext(page.match(/<script id="sp-adaptive-core">([\s\S]*?)<\/script>/)[1],env);const A=env.BCSpAdaptive;

const d='2026-12-05',good={sleep:5,energy:5,sore:1,pain:'no'},bad={...good,energy:2},moderate={...good,sore:3},hist=A.recent({'2026-12-02':bad,'2026-12-03':bad,'2026-12-01':bad},d),logs=[{exercise:'Dips',date:'2026-12-01',weight:15,reps:10},{exercise:'Dips',date:'2026-12-03',weight:15,reps:8},{exercise:'Dips',date:'2026-12-03',weight:15,reps:9},{exercise:'Dips',date:d,weight:15,reps:20},{exercise:'Dips',date:'2026-12-04',weight:20,reps:6},{exercise:'Dips',date:'2026-10-01',weight:15,reps:1},{exercise:'Merguez',date:'2026-12-02',weight:20,reps:4},{exercise:'Merguez',date:'2026-12-03',weight:20,reps:5}];
const p=[{name:'Dips',sets:4,target:'8'},{name:'Row',sets:3,target:'10'},{name:'Curl',sets:2,target:'10'}],t=A.trends(logs,d);
const checks=[A.decide(null).mode==='unknown',A.decide({...good,pain:'yes'},hist,4).mode==='hold',A.decide(bad).mode==='rest',A.decide(moderate).mode==='light',A.decide(good).mode==='normal',hist.count===2,hist.tired===2,A.decide(good,hist).mode==='light',A.decide(good,{count:1,tired:1}).mode==='normal',A.decide(good,{count:0,tired:0},2).mode==='light',t.length===1,t[0].delta===-1,t[0].weight===15,t[0].latest===9,A.trends(null,d).length===0,A.preview(p,'hold',20).length===0,A.preview(p,'unknown',60).length===0,A.preview(p,'normal',20).length===2,A.preview(p,'light',60).map(x=>x.suggested).join(',')==='2,1,1',A.preview(p,'normal',60)[0].suggested===4,p[0].sets===4,A.recent(null,d).count===0,A.trends(logs,'invalid').length===0];

test('conservative adaptive decisions, comparable histories, no implicit plan mutation',()=>checks.forEach((v,i)=>assert.equal(v,true,'check '+i)));
test('adaptive view only reads stores and reacts to actual log updates',()=>{const ui=page.match(/<script id="sp-adaptive-ui">([\s\S]*?)<\/script>/)[1];assert.doesNotMatch(ui,/setItem|\.click\(|persist\(/);assert.match(ui,/sp-coach-change/);assert.match(ui,/sp-force-change/);assert.match(page,/sp-session-render/)});
