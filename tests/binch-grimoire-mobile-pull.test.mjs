import test from 'node:test';
import assert from 'node:assert/strict';
import {createMobileCapturePull,bindMobileCaptureResume} from '../public/binch/grimoire-mobile-pull.mjs';

const pairedCharacter={name:'Druide Fictif',realm:'Royaume Fictif'};
const older=1760000000;
const recent=older+7200;
const fixedNow=recent*1000+1000;
function make({raw,timestamp=recent,name=pairedCharacter.name,realm=pairedCharacter.realm,level=22,activeName=pairedCharacter.name,activeRealm=pairedCharacter.realm,importedAt=older,read,accept=true}={}){
 let imports=0,reads=0,latest={...pairedCharacter,activeName,activeRealm,capturedAt:new Date(importedAt*1000).toISOString()};
 const sample={name,realm,level,timestamp};
 const packet=JSON.stringify({schema:'labinch.capture.v1',capturedUnix:timestamp,payload:'synthetic'});
 const source=()=>{reads++;return read?read():raw===undefined?packet:raw;};
 const pull=createMobileCapturePull({pairedCharacter,readPrivateCapture:source,now:()=>fixedNow,readImported:()=>latest,
  bridge:{parsePayload(){return sample;},importCharacter(s){imports++;if(!accept)return false;latest={...latest,capturedAt:new Date(s.timestamp*1000).toISOString()};return true;}}
 });
 return {pull,imports:()=>imports,reads:()=>reads};
}
test('Opening imports a newer level 22 capture once',async()=>{const f=make();assert.deepEqual(await f.pull.refresh(),{state:'updated',level:22,capturedAt:recent*1000});assert.equal((await f.pull.refresh()).state,'up-to-date');assert.equal(f.imports(),1);});
test('Stale capture cannot replace a newer phone profile',async()=>{const f=make({timestamp:older-1,level:20});assert.equal((await f.pull.refresh()).state,'stale-capture');assert.equal(f.imports(),0);});
test('Account with a different realm or character cannot import',async()=>{for(const opts of [{realm:'Autre'},{name:'Autre'},{activeName:'Autre'},{activeRealm:'Autre'}]){const f=make(opts);assert.match((await f.pull.refresh()).state,/mismatch/);assert.equal(f.imports(),0);}});
test('Empty, offline, too large, future and malformed are not imports',async()=>{for(const [opts,result] of [[{raw:null},'no-capture'],[{read:()=>{throw Error('offline');}},'source-unreachable'],[{raw:'x'.repeat(6*1024*1024+1)},'invalid-capture'],[{timestamp:recent+3600},'invalid-capture'],[{raw:'{"broken":true}'},'invalid-capture']]){const f=make(opts);assert.equal((await f.pull.refresh()).state,result);assert.equal(f.imports(),0);}});
test('Concurrent open and resume share the existing private read',async()=>{let complete;const f=make({read:()=>new Promise(r=>{complete=r;})});const a=f.pull.refresh(),b=f.pull.refresh();assert.equal(a,b);assert.equal(f.reads(),1);complete(null);assert.equal((await a).state,'no-capture');});
test('Only visible opens and resumes start a read',()=>{let reads=0;const document=new EventTarget(),window=new EventTarget();document.visibilityState='hidden';const stop=bindMobileCaptureResume({refresh(){reads++;return Promise.resolve();}},{document,window});window.dispatchEvent(new Event('pageshow'));assert.equal(reads,0);document.visibilityState='visible';document.dispatchEvent(new Event('visibilitychange'));assert.equal(reads,1);stop();window.dispatchEvent(new Event('pageshow'));assert.equal(reads,1);});
test('Declined import is not reported as synced',async()=>{const f=make({accept:false});assert.equal((await f.pull.refresh()).state,'not-imported');});

test('The observed 1.1 MB payload fits with room for its envelope',async()=>{
 const raw=JSON.stringify({schema:'labinch.capture.v1',capturedUnix:recent,payload:'x'.repeat(1104935)});
 const f=make({raw});
 assert.equal((await f.pull.refresh()).state,'updated');
 assert.equal(f.imports(),1);
});

test('The native Drive text capture works without waiting for the JSON wrapper',async()=>{
 const raw='GF6|C:Druide%20Fictif,Royaume%20Fictif,22,DRUID,TAUREN,Horde,Durotar,0,'+recent+'|';
 const f=make({raw});
 assert.deepEqual(await f.pull.refresh(),{state:'updated',level:22,capturedAt:recent*1000});
 const unrelated=make({raw:'return { secret = "not a capture" }'});
 assert.equal((await unrelated.pull.refresh()).state,'invalid-capture');
});
