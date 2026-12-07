import test from 'node:test';
import assert from 'node:assert/strict';
import {readSources,period} from './adapter.mjs';

const calls=[],storage={getItem(k){calls.push(k);return {'big-cthu-spartiate-v1':'{"week":2}', 'big-cthu-v2-strength-v1':'[]','big-cthu-spartiate-coach-v1':'invalid','big-cthu-spartiate-custom-v1':null}[k]??null}};
const none=readSources(storage,[]),emptyCalls=calls.length,prog=readSources(storage,['programme']),force=readSources(storage,['performances','progression']),coach=readSources(storage,['recuperation']),merguez=readSources(storage,['full_metal_merguez']),end=period('2026-12-07',7);
const checks=[emptyCalls===0,Object.keys(none).length===0,prog.programme.week===2,prog.programme.templates.length===0,Array.isArray(force.performances),calls.filter(k=>k==='big-cthu-v2-strength-v1').length===1,coach.recuperation===null,merguez.full_metal_merguez===null,calls.length===5,end.from==='2026-12-01',period('2026-03-01',7).from==='2026-02-23',readSources({getItem(){throw Error()}},['performances']).performances===null,!calls.some(k=>/photo|vault|nutrition|tournee/i.test(k))];

test('opt-in local reads, no unrelated keys, blocked sources and date windows',()=>checks.forEach((v,i)=>assert.equal(v,true,'check '+i)));
