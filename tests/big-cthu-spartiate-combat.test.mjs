import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const page=readFileSync(new URL('../big-cthu-beta/spartiate.html',import.meta.url),'utf8');const env={};vm.runInNewContext(page.match(/<script id="sp-combat-core">([\s\S]*?)<\/script>/)[1],env);const C=env.BCSpCombat;

const d='2026-12-05',event={date:d,count:1},checks=[C.first([true,false,false])===1,C.first([true,true])===0,C.first([])===0,C.clamp(-1,4)===0,C.clamp(9,4)===3,C.clamp(3,0)===0,C.remaining(120000,1000)===119,C.remaining(1000,2000)===0,C.remaining(1001,1000)===1,C.restSeconds('90')===90,C.restSeconds('0')===120,C.autoRest(event,d,d,true,true),!C.autoRest(event,d,d,false,true),!C.autoRest(event,d,d,true,false),!C.autoRest(event,d,'2026-12-06',true,true),!C.autoRest({...event,count:0},d,d,true,true),!C.autoRest(null,d,d,true,true)];

test('navigation, elapsed-time clock and automatic rest guards',()=>checks.forEach((v,i)=>assert.equal(v,true,'check '+i)));
test('combat reuses original panel and timer, no parallel workout store',()=>{assert.match(page,/host\.append\(panel\)/);assert.match(page,/marker\.replaceWith\(panel\)/);assert.match(page,/new CustomEvent\('sp-force-saved'/);assert.match(page,/spStartRest\(C\.restSeconds/);assert.match(page,/if\(!c\.checked\)c\.click\(\)/);assert.match(page,/spCombatInit\(\);/)});
