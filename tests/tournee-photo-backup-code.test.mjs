import {test} from 'node:test';
import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';
import {generatePhotoRecoveryCode,validPhotoRecoveryCode,indexedDbPhotoCodeStore,readPhotoRecoveryCode,activatePhotoRecoveryCode} from '../big-cthu-beta/tournee-photo-backup-code.mjs';
import {makeVerifiedPhotoRecord,readVerifiedPhoto} from '../big-cthu-beta/tournee-photo-identity.mjs';
import {exportFuturePhotoBundle,verifyFuturePhotoCopy,previewFuturePhotoRestore,restoreFuturePhotoBundle} from '../big-cthu-beta/tournee-photo-future-backup.mjs';
if(!globalThis.crypto)globalThis.crypto=webcrypto;
const newKey=()=>crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
// IDB-shaped fixture, guarantees one atomic add per key and rejected duplicate. Uses real WebCrypto.
function fakeIdb(initial={}){
 const maps=new Map(Object.entries(initial).map(([name,map])=>[name,new Map(map)]));
 const stores=new Map(Object.keys(initial).map(name=>[name,name==='bigcthu_tournee_photos_v1'?'photos':'wrapped']));
 const ops=[];
 const idb={open(name){const req={};setImmediate(()=>{
  if(!maps.has(name)){maps.set(name,new Map());req.result={objectStoreNames:{contains:k=>stores.get(name)===k},createObjectStore:k=>stores.set(name,k),close(){}};req.transaction={abort(){req.aborted=true;maps.delete(name);stores.delete(name)}};req.onupgradeneeded?.();if(req.aborted)return;}
  const db={objectStoreNames:{contains:k=>stores.get(name)===k},close(){},transaction(store,mode){
   assert.equal(store,stores.get(name));const map=maps.get(name),tx={error:null},queue=[],writes=new Map();let active=true,scheduled=false,processing=false;
   const schedule=()=>{if(!scheduled){scheduled=true;setImmediate(step)}};
   const step=()=>{scheduled=false;if(!active)return;processing=true;
    const job=queue.shift();if(job){try{job.req.result=job.f();job.req.onsuccess?.()}catch(e){tx.error=e;active=false;job.req.error=e;job.req.onerror?.();tx.onerror?.();tx.onabort?.();return}finally{processing=false}schedule();return}
    try{for(const [k,v] of writes){if(map.has(k))throw Error('ConstraintError');map.set(k,v)}active=false;tx.oncomplete?.()}catch(e){active=false;tx.error=e;tx.onerror?.();tx.onabort?.()}
   };
   const queueReq=f=>{assert(active);const req={};queue.push({req,f});if(!processing)schedule();return req};
   tx.abort=()=>{if(active){active=false;writes.clear();tx.onabort?.()}};
   tx.objectStore=()=>({
    get:k=>queueReq(()=>structuredClone(map.get(k))),
    getAllKeys:()=>queueReq(()=>[...map.keys()].sort()),
    getAll:()=>queueReq(()=>[...map.keys()].sort().map(k=>structuredClone(map.get(k)))),
    add:(v,k)=>queueReq(()=>{assert.equal(mode,'readwrite');if(map.has(k)||writes.has(k))throw Error('ConstraintError');ops.push(['add',name,k]);writes.set(k,structuredClone(v));return k})
   });schedule();return tx;
  }};req.result=db;req.onsuccess?.();
 });return req}};
 return {idb,maps,ops};
}
test('independent wrapped code persists via readback; concurrent activation never overwrites; wrong key/tamper fails closed',async()=>{
 const key=await newKey(),otherKey=await newKey(),device=fakeIdb(),store=indexedDbPhotoCodeStore(device.idb);
 const a=generatePhotoRecoveryCode(),b=generatePhotoRecoveryCode();assert(validPhotoRecoveryCode(a));assert.notEqual(a,b);assert.equal(a.length,47);assert.equal(await readPhotoRecoveryCode(store,key),null);
 await assert.rejects(activatePhotoRecoveryCode(store,key,a,false));assert.equal(await readPhotoRecoveryCode(store,key),null);
 const results=await Promise.allSettled([activatePhotoRecoveryCode(store,key,a,true),activatePhotoRecoveryCode(store,key,b,true)]);
 assert.equal(results.filter(r=>r.status==='fulfilled').length,1);const code=await readPhotoRecoveryCode(indexedDbPhotoCodeStore(device.idb),key);
 assert([a,b].includes(code));const wrapped=device.maps.get('bigcthu_tournee_backup_code_v1').get('active');assert.deepEqual(Object.keys(wrapped).sort(),['cipher','iv','v']);assert(!JSON.stringify(wrapped).includes(code));
 await assert.rejects(readPhotoRecoveryCode(store,otherKey),/non vérifiable/);await assert.rejects(activatePhotoRecoveryCode(store,otherKey,b,true),/existe déjà/);assert.equal(await readPhotoRecoveryCode(store,key),code);
 const changed={...wrapped,cipher:(wrapped.cipher[0]==='A'?'B':'A')+wrapped.cipher.slice(1)};device.maps.get('bigcthu_tournee_backup_code_v1').set('active',changed);
 await assert.rejects(readPhotoRecoveryCode(store,key));await assert.rejects(activatePhotoRecoveryCode(store,key,b,true));assert.deepEqual(device.maps.get('bigcthu_tournee_backup_code_v1').get('active'),changed);
 console.log('actual AES-GCM wrapper, new store/reload, one concurrent winner, tamper/wrong key no overwrite');
});
test('fresh device with separately conserved random code restores original v2 backup, patient and photo provenance preserved; legacy excluded; no secret in exported file',async()=>{
 const key=await newKey(),otherKey=await newKey(),patient={id:'fictif',n:'ALPHA FICTIF',a:'RUE FICTIVE'},patients=[patient];
 const url='data:image/jpeg;base64,'+Buffer.from([255,216,1,2,3,255,217]).toString('base64');
 const rec=await makeVerifiedPhotoRecord({cryptoKey:key,patient,id:'photo-fictive',at:10,url});
 const legacy={at:11,iv:'AAAAAAAAAAAAAAAA',cipher:'AAAA'};const source=fakeIdb({bigcthu_tournee_photos_v1:[['fictif\0photo-fictive',rec],['fictif\0legacy-fictive',legacy]]});
 const src={cryptoKey:key,patients,idb:source.idb},code=generatePhotoRecoveryCode(),wrapped=indexedDbPhotoCodeStore(source.idb);await activatePhotoRecoveryCode(wrapped,key,code,true);
 const exportCode=await readPhotoRecoveryCode(indexedDbPhotoCodeStore(source.idb),key);
 const file=await exportFuturePhotoBundle(src,exportCode);assert.equal(file.photoCount,1);assert.equal(file.excluded.legacy,1);assert(!file.text.includes(code));assert(!file.text.includes('ALPHA FICTIF'));assert(!file.text.includes('photo-fictive'));
 const checked=await verifyFuturePhotoCopy(file.text,exportCode,src);assert(checked.matches);assert.equal(checked.fileVerifiedCount,1);assert.equal(checked.excluded.legacy,1);
 const dest=fakeIdb({bigcthu_tournee_photos_v1:[]}),dst={cryptoKey:otherKey,patients,idb:dest.idb};assert.equal(await readPhotoRecoveryCode(indexedDbPhotoCodeStore(dest.idb),otherKey),null);
 await assert.rejects(previewFuturePhotoRestore(file.text,generatePhotoRecoveryCode(),dst));assert.equal(dest.maps.get('bigcthu_tournee_photos_v1').size,0);
 const preview=await previewFuturePhotoRestore(file.text,code,dst);assert.equal(preview.add,1);assert.equal(dest.maps.get('bigcthu_tournee_photos_v1').size,0);
 const restored=await restoreFuturePhotoBundle(file.text,code,dst,{...preview,approved:true});assert.equal(restored.added,1);
 const restoredRow=dest.maps.get('bigcthu_tournee_photos_v1').get('fictif\0photo-fictive');const decoded=await readVerifiedPhoto(restoredRow,'fictif\0photo-fictive',otherKey,patient);assert.equal(decoded.status,'verified');assert.equal(decoded.url,url);
 const dstCheck=await verifyFuturePhotoCopy(file.text,code,dst);assert(dstCheck.matches);
 await activatePhotoRecoveryCode(indexedDbPhotoCodeStore(dest.idb),otherKey,code,true);assert.equal(await readPhotoRecoveryCode(indexedDbPhotoCodeStore(dest.idb),otherKey),code);
 assert.deepEqual(source.maps.get('bigcthu_tournee_photos_v1').get('fictif\0legacy-fictive'),legacy);assert.equal(source.maps.get('bigcthu_tournee_photos_v1').size,2);
 const oldPhrase='ancienne-phrase-fictive-longue',old=await exportFuturePhotoBundle(src,oldPhrase);assert((await verifyFuturePhotoCopy(old.text,oldPhrase,src)).matches);
 const tampered=JSON.parse(file.text);tampered.cipher=(tampered.cipher[0]==='A'?'B':'A')+tampered.cipher.slice(1);await assert.rejects(previewFuturePhotoRestore(JSON.stringify(tampered),code,dst));
 assert.equal(dest.maps.get('bigcthu_tournee_photos_v1').size,1);console.log('real v2 crypto, source preserved, new device with different vault key restores one exact photo, legacy excluded, old phrase compatible');
});
test('zero verified photos produces no file',async()=>{
 const key=await newKey(),patient={id:'fictif',n:'ALPHA FICTIF',a:'RUE FICTIVE'};
 const d=fakeIdb({bigcthu_tournee_photos_v1:[['fictif\0legacy',{at:11,iv:'AAAAAAAAAAAAAAAA',cipher:'AAAA'}]]});
 await assert.rejects(exportFuturePhotoBundle({cryptoKey:key,patients:[patient],idb:d.idb},generatePhotoRecoveryCode()),/Aucune nouvelle photo vérifiée/);
 assert.equal(d.maps.get('bigcthu_tournee_photos_v1').size,1);
});
