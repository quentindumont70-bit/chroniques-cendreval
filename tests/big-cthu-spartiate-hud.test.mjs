import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const page=readFileSync(new URL('../big-cthu-beta/spartiate.html',import.meta.url),'utf8');const env={};vm.runInNewContext(page.match(/<script id="sp-hud-core">([\s\S]*?)<\/script>/)[1],env);const H=env.BCSpHUD;

const d='2026-12-06',rows=[{exercise:'Dips',date:d,count:3},{exercise:' dips ',date:d,count:1},{exercise:'Dips',date:'2026-12-05',count:8},{exercise:'Rowing',date:d,count:5}];
const checks=[H.ratio(60,120)===.5,H.ratio(180,120)===1,H.ratio(-2,120)===0,H.ratio(0,0)===0,H.ratio(NaN,120)===0,H.count(rows,'DIPS',d)===4,H.count(rows,'Rowing',d)===5,H.count(rows,'Curl',d)===0,H.count(null,'Dips',d)===null,H.progress([true,false,true]).done===2,H.progress([true,false,true]).total===3,H.progress([true,false,true]).fraction===2/3,H.progress([]).fraction===0,H.progress(null).total===0];

test('HUD counts actual same-day series, clock and completion ratios',()=>checks.forEach((v,i)=>assert.equal(v,true,'check '+i)));
test('HUD reuses existing timer and force journal without new storage',()=>{assert.match(page,/id="sp-hud-ring"/);assert.match(page,/BCSpHUD.ratio\(s,totalRest\)/);assert.match(page,/H.count\(Q.read\(localStorage\)/);assert.match(page,/sp-force-change','storage'/);assert.match(page,/a.dataset.hudTarget=String\(sets\)/)});
