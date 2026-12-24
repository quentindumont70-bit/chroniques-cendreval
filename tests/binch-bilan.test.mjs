import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const source=file=>readFileSync(new URL('../public/binch/'+file,import.meta.url),'utf8');
const bridge=source('index.html').split('/* Date du relevé WoW')[1].split('*/').slice(1).join('*/').split('</script>')[0];
const key='grimoire.bridge.last';
const payload=(time,log,name='Demo',realm='Test')=>
 `GF6|C:${name},${realm},12,MAGE,Human,Alliance,Zone,0,${time},50,200,0|P:|Q:|L:${log}|LS:GetQuestLogTitle|I:|E:|AH:Test,Alliance,0,0|A:`;
const first=payload(1700000000,'1,TestA,0;2,TestB,0;4,TestD,1');
const next=payload(1700001000,'1,TestA,1;3,TestC,0;4,TestD,0');

function start(){
 const store=new Map(),window={};
 const env={window,document:{readyState:'loading',addEventListener(){},dispatchEvent(){},getElementById(){return null}},
  setTimeout(){},CustomEvent:class{},confirm:()=>false,localStorage:{
   get length(){return store.size},key:i=>[...store.keys()][i]??null,
   getItem:k=>store.get(k)??null,removeItem:k=>store.delete(k),
   setItem(k,v){if(env.block===k)throw Error('quota');store.set(k,v)}
  }};
 runInNewContext(source('grimoire-capture-delta.js'),env);
 runInNewContext(bridge,env);
 const sync=window.BinchSync;
 const load=text=>sync.importCharacter(sync.parsePayload(text));
 const last=()=>JSON.parse(store.get(key));
 return {env,store,load,last,delta:window.BinchCaptureDelta};
}

test('Two actual imports, additions, ready, missing and reopened are distinct',()=>{
 const {load,last,delta}=start();
 load(first);
 assert.equal(last().sessionDelta,null);
 load(next);
 assert.deepEqual(last().sessionDelta.journal,{added:[3],ready:[1],absent:[2],reopened:[4]});
 assert.match(delta.summary(last()).join(' '),/absence ne confirme pas/);
 const saved=last();
 load(next);
 assert.deepEqual(last(),saved);
});
test('Malformed, stale, future, foreign realm and conflicting inputs leave all stores unchanged',()=>{
 const {load,store}=start();
 load(next);
 const before=[...store];
 for(const input of [first,'garbage',next.replace('TestC','Changed'),next.replace('TestC,0','TestC,x'),
  next.replace('TestC,0','TestC,0;3,TestC,1'),next.replace(',Test,',',Other,'),
  next.slice(0,-3),next.replace('1700001000','0'),next.replace('1700001000','4102444800'),
  next.replace('|I:','|I:broken')]){
  assert.throws(()=>load(input));
  assert.deepEqual([...store],before);
 }
});
test('Character change requires consent, then preserves the original reference across switches',()=>{
 const {env,store,load,last}=start();
 load(first);
 const before=[...store],other=payload(1700000500,'7,Other,0','Second');
 assert.equal(load(other),false);
 assert.deepEqual([...store],before);
 env.confirm=()=>true;
 load(other);
 assert.equal(last().sessionDelta,null);
 assert.equal(last().name,'Second');
 assert.throws(()=>load(payload(1699999999,'1,Old,0')));
 load(next);
 assert.equal(last().sessionDelta.from,new Date(1700000000000).toISOString());
 assert.deepEqual(last().sessionDelta.journal.absent,[2]);
 load(other);
 assert.equal(last().name,'Second');
});
test('Quota failure on final store rolls back the import including the parked character',()=>{
 const {env,store,load}=start();
 load(first);
 const before=[...store];
 env.confirm=()=>true;
 env.block=key;
 assert.throws(()=>load(payload(1700000500,'7,Other,0','Second')));
 assert.deepEqual([...store],before);
});
test('Readable empty log differs from unavailable log, legacy captures remain readable',()=>{
 const {load,last,delta}=start();
 load(first);
 load(payload(1700001000,'').replace('GetQuestLogTitle','unavailable'));
 assert.equal(last().sessionDelta.journal,null);
 assert.match(delta.summary(last()).join(' '),/indisponible/);
 assert.equal(delta.compare({...last(),capturedAt:null},last()),null);
 assert.equal(delta.compare(last(),last()),null);
 assert.equal(delta.compare({...last(),realm:'Other'},last()),null);
 load(payload(1700002000,''));
 load(payload(1700003000,''));
 assert.deepEqual(last().sessionDelta.journal.absent,[]);
 assert.match(delta.summary(last()).join(' '),/Aucun changement/);
});


test('Returning through another character cannot bypass legacy same-name realm isolation',()=>{
 const {env,store,load,last}=start();
 load(first);
 env.confirm=()=>true;
 load(payload(1700000500,'7,Other,0','Second'));
 const saved=[...store];
 assert.throws(()=>load(payload(1700002000,'9,O,0','Demo','OtherRealm')),/même nom/);
 assert.deepEqual([...store],saved);
 load(next);
 assert.equal(last().name,'Demo');
 assert.equal(last().realm,'Test');
 assert.deepEqual(last().sessionDelta.journal.added,[3]);
});
test('An accepted snapshot binds race/class and professions; same-time differences never rewrite it',()=>{
 const {env,store,load,last}=start();
 const original=first.replace('|P:','|P:Cuisine,10,75');
 load(original);
 const before=[...store];
 assert.throws(()=>load(original.replace('Cuisine,10','Cuisine,11')),/même date/);
 assert.throws(()=>load(next.replace('MAGE,Human','WARRIOR,Human')),/Race ou classe/);
 assert.deepEqual([...store],before);
 env.confirm=()=>true;
 load(payload(1700000500,'7,Other,0','Second'));
 load(original);
 assert.deepEqual(last().queueProfile,['Humain','Mage']);
 assert.deepEqual(last().skills,{Cuisine:10});
});

test('Le relevé de comparaison ne conserve que le journal précédent de la même identité',()=>{
 const {load,last,delta}=start();
 load(first);
 const a=last();
 load(next);
 const b=last();
 assert.deepEqual(b.sessionDelta.reference.identity,['demo','test','Humain','Mage']);
 assert.deepEqual(b.sessionDelta.reference.log,a.questLog);
 assert.equal(b.sessionDelta.reference.inventory,undefined);
 assert.equal(delta.compare({...a,queueProfile:['Humain','Prêtre']},b),null);
 assert.equal(delta.compare({...a,queueProfile:undefined},b).reference,undefined);
 load(payload(1700002000,'7,TestE,0'));
 assert.deepEqual(last().sessionDelta.reference.log,b.questLog);
 assert.ok(!JSON.stringify(last().sessionDelta.reference).includes('TestB'));
});
