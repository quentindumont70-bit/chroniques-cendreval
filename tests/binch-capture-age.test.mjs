import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
const source=readFileSync(new URL('../public/binch/index.html',import.meta.url),'utf8');
const helper=source.match(/window\.BinchCapture=\(\(\)=>\{[\s\S]*?\n\}\)\(\);/)[0];
const sandbox={window:{}};
vm.runInNewContext(helper,sandbox);
const {fromGameSeconds,state,label}=sandbox.window.BinchCapture;
const now=Date.parse('2026-12-09T15:00:00Z');
const h=3600000;
const fixture=(age)=>({capturedAt:new Date(now-age*h).toISOString(),updated:new Date(now).toISOString()});
test('reimporting an eight-day-old file does not make the game capture recent',()=>{
 const x=state(fixture(192),now);
 assert.equal(x.kind,'old');
 assert.match(label(x),/^Capture ancienne/);
 assert.equal(x.at.toISOString(),'2026-12-01T15:00:00.000Z');
});
test('freshness boundaries are elapsed capture time, not browser import time',()=>{
 for(const [age,kind] of [[0,'recent'],[23,'recent'],[24,'stale'],[167,'stale'],[168,'old']])
  assert.equal(state(fixture(age),now).kind,kind);
});
test('only valid Lua epoch seconds become a capture time',()=>{
 assert.equal(fromGameSeconds(now/1000,now),new Date(now).toISOString());
 for(const stamp of [0,null,'oops',-1,now,now/1000+3600,Infinity,now/1000+.1])
  assert.equal(fromGameSeconds(stamp,now),null);
});
test('legacy and invalid captures never fall back to import date',()=>{
 for(const capturedAt of [undefined,null,'broken',new Date(now+h).toISOString()]){
  const x=state({...fixture(0),capturedAt},now);
  assert.equal(x.kind,'unknown');
  assert.equal(label(x),'Capture non datée');
 }
});
