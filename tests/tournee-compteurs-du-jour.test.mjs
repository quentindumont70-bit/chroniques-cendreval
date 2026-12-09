import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
function run(source,assert){
 const helpers=source.slice(source.indexOf('function tqDayCounts('),source.indexOf('function initials('));
 const {tqDayCounts,tqDayCountLabel}=new Function(helpers+'\nreturn {tqDayCounts,tqDayCountLabel};')();
 const plans=['f','a','r','c'].map(id=>({id}));
 const run=(l,d,a)=>tqDayCounts(l,d,a);
 const fmt=x=>JSON.stringify(x);
 assert(fmt(run(plans,['f','f','c','hors'],['a','c','a']))===fmt({total:4,done:1,absent:1,remaining:1,conflict:1,handled:2}));
 assert(tqDayCountLabel(run(plans,['f','c'],['a','c']))==='1 réalisé · 1 absent · 1 restant · 1 à vérifier');
 assert(fmt(run([{id:'a'},{id:'a'}],[],['a','a']))===fmt({total:1,done:0,absent:1,remaining:0,conflict:0,handled:1}));
 assert(run([],['hors'],['hors']).total===0);
 assert(source.includes('ROUT()?L.length+\' passages prévus\':tqDayCountLabel(c)'));
 assert(source.includes('function doneSet(){return st.get("done_"+dkey(day),[]).concat(st.get("abs_"+dkey(day),[]))}'));
 assert(source.includes('const done=!ROUT()&&doneIds.includes(p.id)&&!away.includes(p.id)'));
 assert(source.includes('statut${c.conflict===1?"":"s"} contradictoire'));
}
test('Tournée : réalisé, absent, restant et double statut',()=>run(readFileSync(new URL('../big-cthu-beta/tournee-complete.html',import.meta.url),'utf8'),assert.ok));
