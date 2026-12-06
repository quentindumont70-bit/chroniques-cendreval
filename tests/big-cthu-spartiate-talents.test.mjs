import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const page=readFileSync(new URL('../big-cthu-beta/spartiate.html',import.meta.url),'utf8');const env={};vm.runInNewContext(page.match(/<script id="sp-talent-core">([\s\S]*?)<\/script>/)[1],env);const T=env.BCSpTalents;

const now='2026-12-06',a={now,force:[{date:now,exercise:'Dips'},{date:now,exercise:'Dips'},{date:'2026-12-05',exercise:'Rowing'},{date:'2026-12-07',exercise:'Dips'},{date:now,exercise:'Merguez'}],templates:[{id:'a',rows:[{key:'ell'},{key:'dip'}]}],checks:{[now]:{'custom:a:0':true,'custom:a:1':true},'2026-12-05':{'custom:a:1':true}},coach:{[now]:{},'2026-12-05':{}},merguez:[{date:now,quality:'clean',rir:2},{date:'2026-12-05',quality:'rough',rir:3}],cafe:{date:'2026-12-6',checks:{x:true,y:true,z:false}},ritualKeys:['x','y','z']},r=T.compute(a);
const checks=[r.length===5,r[0].value===2,r[0].nodes[0].unlocked===true,r[0].nodes[1].unlocked===false,r[1].value===1,r[2].value===2,r[2].nodes[1].unlocked===true,r[2].nodes[2].unlocked===false,r[3].value===1,r[4].value===2,T.compute({...a,cafe:null})[2].value===null,T.compute({...a,force:null})[0].nodes.every(n=>n.unlocked===null),T.compute({...a,templates:null})[1].value===null,T.compute({...a,cafe:{date:'2026-12-5',checks:{x:true}}})[2].value===0,T.compute({...a,now:'2027-03-01',force:[{date:'2027-02-28',exercise:'Dips'}]})[0].value===0];

test('five symbolic talent branches from existing documented activity',()=>checks.forEach((v,i)=>assert.equal(v,true,'check '+i)));
test('talents use local read-only stores, explicit unavailable state',()=>{const ui=page.match(/<script id="sp-talent-ui">([\s\S]*?)<\/script>/)[1];assert.match(page,/href="#sp-talents"/);assert.match(ui,/aria-pressed/);assert.match(ui,/sp-coach-change/);assert.doesNotMatch(ui,/setItem|fetch\(/)});
