import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const html=await readFile(new URL('../big-cthu-beta/tournee-complete.html',import.meta.url),'utf8');
const cadence=html.match(/\/\* Native roster command pilot; inactive without a verified owner transport\. \*\/\n([\s\S]*?)(?=\nfunction onDate)/)[1];
const store=html.match(/async function tqCommitVaultKey[\s\S]*?(?=\nasync function tqSaveWeeks)/)[0];
const onDate=html.match(/^function onDate[^\n]+/m)[0];
const before="\nlet secureBooted=true,secureKey={},secureConflictDetected=false,secureGen=0,secureLastWrittenRecord='record',tqBusy=false;\nconst SECURE_KEY='key',P=[{id:'p-test',j:[0,1,2,3,4,5,6],add:['2098-12-01'],rm:['2098-12-05']},{id:'other',j:[1]}], keys=new Map();\nlet stale=false, failOnce=false, saved=0, owner=true, invalidWeeks=false;\nconst localStorage={getItem:()=>stale?'other':'record'};\nconst TOUR_STORE={getItem:k=>keys.get(k)??null,setItem:(k,v)=>{keys.set(k,v);secureGen++},removeItem:k=>{keys.delete(k);secureGen++}};\nasync function ensureVaultSaved(){if(failOnce){failOnce=false;throw Error('write failed')}saved++}\nfunction tqWeeks(){if(invalidWeeks)throw Error('illisible');return []}\nfunction render(){}\nconst ALL=[0,1,2,3,4,5,6];\nfunction DT(s){return new Date(s+'T12:00:00Z')}\nfunction tqOverride(){return null}\n\n/* Big Cthu, module de commandes non activé. Aucun transport ni accès au coffre. */\n";
const after="return {readRules:tourCommandReadRules,onDate,bind:()=>createTourneeNativeCommandSession(()=>owner),setOwner:v=>owner=v,setStale:v=>stale=v,gen:()=>secureGen,bump:()=>secureGen++,setFailure:()=>failOnce=true,writes:()=>saved,patient:P[0],setWeeks:v=>invalidWeeks=v};";
const mock=()=>new Function(before+cadence+store+'\n'+onDate+'\n'+after)();
const action={id:'test-1',op:'rythme-passages',target:'p-test',from:'2098-12-01',days:[5],version:0};
test('le coffre natif ne change pas avant validation et sauvegarde la règle à date',async()=>{
 const x=mock(), adapter=x.bind();
 assert.equal((await adapter.stage(action)).status,'awaiting-confirmation');
 assert.equal(x.writes(),0);
 assert.deepEqual(await adapter.confirm(),{status:'saved',version:1});
 assert.deepEqual(await adapter.stage(action),{status:'already-applied',version:1});
 assert.equal(x.onDate(x.patient,'2098-11-30'),true);
 assert.equal(x.onDate(x.patient,'2098-12-02'),false);
 assert.equal(x.onDate(x.patient,'2098-12-05'),false); // retrait explicite
 assert.equal(x.onDate(x.patient,'2098-12-01'),true);  // ajout explicite
 assert.equal(x.onDate(x.patient,'2098-12-12'),true);
});
test('les vérifications de titulaire, d’onglet et de version bloquent les écritures',async()=>{
 const x=mock(), adapter=x.bind();
 await adapter.stage(action);x.bump();await assert.rejects(adapter.confirm());
 x.setOwner(false);await assert.rejects(adapter.stage(action));x.setOwner(true);
 x.setStale(true);await assert.rejects(adapter.stage(action));x.setStale(false);
 x.setWeeks(true);await assert.rejects(adapter.stage(action));
 assert.equal(x.readRules().version,0);
 assert.equal(x.writes(),0);
});
test('un échec de sauvegarde restaure la valeur précédente',async()=>{
 const x=mock(), adapter=x.bind();
 await adapter.stage(action);x.setFailure();await assert.rejects(adapter.confirm());
 assert.equal(x.readRules().version,0);
});
