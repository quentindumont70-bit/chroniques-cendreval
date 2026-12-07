import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const h=readFileSync(new URL('../big-cthu-beta/tournee-complete.html',import.meta.url),'utf8');
const x=h.indexOf('const TQ_BATCH_LABS='),y=h.indexOf('function viewPat()',x);
assert.ok(x>=0&&y>x);
function setup(){
 const c=vm.createContext({});
 vm.runInNewContext(`
const a={id:'a',n:'Fiche fictive A',labo:'Ancien labo',j:[1,5],add:['2027-01-03']},b={id:'b',n:'Fiche fictive B'},d={id:'d',n:'Fiche fictive D',labo:'Biogroup'};
let P=[a,b,d],secureGen=1,secureBooted=true,secureKey=true,secureConflictDetected=false,EDIT=true,raw=null,writes=0,logs=0,fail=false;
const CFG={},window={},localStorage={getItem:()=> 'stored'},SECURE_KEY='key',secureLastWrittenRecord='stored',TOUR_STORE={getItem:()=>raw};
const fhLog=()=>{logs++};
const tqCommitVaultKey=async(key,next,old)=>{if(key!=='tidel_Pl'||old!==raw||fail)throw Error('Échec de sauvegarde.');writes++;raw=next};
${h.slice(x,y)}
`,c);
 return expr=>vm.runInContext(expr,c);
}
test('choix de plusieurs fiches, aperçu sans écriture et sauvegarde des seuls champs labo',async()=>{
 for(const m of h.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi))if(m[2].trim())new vm.Script(m[2]);
 const run=setup();
 run("const plan=tqLabBatchPlan('Unibio',['a','b'])");
 assert.equal(run('writes'),0);
 assert.equal(run("plan.changes[0][0].labo"),'Ancien labo');
 assert.equal(run("plan.changes[0][1].labo"),'Unibio');
 assert.equal(await run('tqLabBatchCommit(plan)'),2);
 assert.equal(run('writes'),1);
 assert.equal(run('logs'),2);
 assert.equal(run('JSON.stringify(P[0].add)'), '["2027-01-03"]');
 assert.equal(run('JSON.stringify(P[0].j)'), '[1,5]');
 assert.equal(run('P[2]===d'),true);
 assert.equal(run('JSON.parse(raw)[1].labo'),'Unibio');
 run("const plan2=tqLabBatchPlan('Biogroup',['a','d'])");
 assert.equal(await run('tqLabBatchCommit(plan2)'),1);
 assert.equal(run("P[0].labo"),'Biogroup');
});
test('refus de fiche absente, accès non local, aperçu périmé ou sauvegarde en échec',async()=>{
 const run=setup();
 assert.throws(()=>run("tqLabBatchPlan('Unibio',['z'])"),/fiches ont changé/);
 assert.throws(()=>run("tqLabBatchPlan('Unibio',['a','a'])"),/Choisis/);
 assert.throws(()=>run("CFG.ref={};tqLabBatchPlan('Unibio',['a'])"),/coffre local/);
 run("delete CFG.ref;const plan=tqLabBatchPlan('Unibio',['a','b']);secureGen++");
 await assert.rejects(run('tqLabBatchCommit(plan)'),/Relance/);
 run("const second=tqLabBatchPlan('Unibio',['a','b']);fail=true");
 await assert.rejects(run('tqLabBatchCommit(second)'),/Échec/);
 assert.equal(run('P[0]===a&&P[1]===b&&raw===null&&writes===0'),true);
});