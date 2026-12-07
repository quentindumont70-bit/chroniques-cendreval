import test from 'node:test';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const h=readFileSync(new URL('../big-cthu-beta/tournee-complete.html',import.meta.url),'utf8');
test('recherche dans toutes les fiches du coffre, classement et résultat complet',()=>{
 for(const m of h.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi))if(m[2].trim())new vm.Script(m[2]);
 const start=h.indexOf('function sFold'),end=h.indexOf('/* complétude des fiches */',start);
 assert.ok(start>=0&&end>start);
 const list=h.match(/^function patList\(\)\{[\s\S]+?^\}/m)?.[0];
 assert.ok(list);
 vm.runInNewContext(`
const target={id:'fixture-unique',n:'Bérénice Dœur-Fictive',a:'69005 Exemple',h:'8h',soins:'Essai',labo:'Labo Azur'};
const P=Array.from({length:16},(_,i)=>({id:'sim-'+i,n:'Exemple '+i,a:'69002',h:'7 h',soins:'Essai Berenice et Fictive',labo:'Labo Azur'})).concat(target);
const result={};const document={getElementById:()=>result};
const rdvGet=()=>[],photosOf=()=>[],picts=()=>'',initials=()=>'',esc=s=>s,sortPats=x=>x,sortRow=()=>'',psortOf=()=>'manual';
let q='',flt='l2',EDIT=false;
${h.slice(start,end)}
${list}
assert.equal(match(target),false);
q='fictive  berenice';assert.equal(match(target),true);
assert.match(patList(),/filtre temporairement ignoré/);
assert.match(patList(),/17 fiches trouvées/);
assert.ok(patList().indexOf('fixture-unique')<patList().indexOf('sim-0'));
q='labo azur';assert.equal(P.filter(match).length,17);
q='fictive doeur';assert.equal(P.filter(match).length,1);
q='NOT IN COFFRE';assert.match(patList(),/Aucune fiche correspondante/);
qsRun('fictive BÉRÉNICE');assert.match(result.innerHTML,/17 fiches trouvées/);
assert.equal((result.innerHTML.match(/<button class="li"/g)||[]).length,17);
assert.ok(result.innerHTML.indexOf('fixture-unique')<result.innerHTML.indexOf('sim-0'));
qsRun('absente');assert.match(result.innerHTML,/Aucune fiche correspondante/);
`,{assert});
});