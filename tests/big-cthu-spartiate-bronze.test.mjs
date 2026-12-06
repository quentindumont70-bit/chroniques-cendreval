import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const page=readFileSync(new URL('../big-cthu-beta/spartiate.html',import.meta.url),'utf8');const env={};for(const id of ['sp-bronze-core','sp-academy-core','sp-custom-core'])vm.runInNewContext(page.match(new RegExp('<script id="'+id+'">([\\s\\S]*?)<\\/script>'))[1],env);const B=env.BCSpBronze;

const keys=Object.keys(B.REGIONS),g=B.geometry([80,24,80,40,80,83,80,116,80,148,101,64,110,64]);
const checks=[keys.length===30,keys.every(k=>B.REGIONS[k].length>0),Object.keys(B.HIGHLIGHT).length===8,!!g,g.torso.startsWith('M'),g.torso.endsWith('Z'),!g.torso.includes('NaN'),B.geometry([])===null,B.geometry(Array(14).fill(NaN))===null,B.segment([0,0],[0,0],4,2)==='',B.segment([0,0],[10,10],4,2).includes('Q'),B.segment([0,0],[10,10],-1,2)==='',g.hand[0]===110];

test('bronze articulated geometry and muscle tags',()=>{checks.forEach((v,i)=>assert.equal(v,true,'check '+i));assert.ok(env.BCSpCustom.MOVES.every(k=>B.REGIONS[k]));for(const k of Object.keys(env.BCSpAcademy.MOTIONS))for(const f of [0,.25,.5,.75,1]){const g=B.geometry(env.BCSpAcademy.interpolate(k,f));for(const part of ['torso','neck','thigh','calf','upperArm','forearm'])assert.ok(g[part]&&!g[part].includes('NaN'),k+' '+part)}});
test('local bronze illustration uses existing animation controls',()=>{assert.match(page,/id="sp-bronze-style"/);assert.match(page,/B.geometry\(A.interpolate\(k,f\)\)/);assert.match(page,/zones principales illustrées, sans mesure/);assert.match(page,/prefers-reduced-motion: reduce/)});
