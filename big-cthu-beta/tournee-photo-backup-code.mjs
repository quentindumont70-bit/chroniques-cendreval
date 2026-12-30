// Device-only wrapping of an independent photo recovery code. No patient data, network,
// plaintext storage, or replacement. The recovered code still uses the original v2 backup format.
const DB='bigcthu_tournee_backup_code_v1', STORE='wrapped', SLOT='active';
const enc=new TextEncoder(),dec=new TextDecoder('utf-8',{fatal:true});
const AAD=enc.encode('tournee-photo-backup-code|v1|active');
const codePattern=/^TQ1-[A-Za-z0-9_-]{43}$/;
const b64u=bytes=>btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
function un64u(s){
 if(typeof s!=='string'||!/^[A-Za-z0-9_-]+$/.test(s)||s.length>512)throw Error('Enveloppe invalide');
 const padded=s.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-s.length%4)%4),bytes=Uint8Array.from(atob(padded),c=>c.charCodeAt(0));
 if(b64u(bytes)!==s)throw Error('Enveloppe non canonique');
 return bytes;
}
export function generatePhotoRecoveryCode(){return 'TQ1-'+b64u(crypto.getRandomValues(new Uint8Array(32)))}
export function validPhotoRecoveryCode(code){if(!codePattern.test(code))return false;try{return un64u(code.slice(4)).length===32}catch{return false}}
async function wrap(code,key){
 if(!validPhotoRecoveryCode(code)||!key)throw Error('Code ou coffre invalide');
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const cipher=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:AAD},key,enc.encode(code)));
 return {v:1,iv:b64u(iv),cipher:b64u(cipher)};
}
async function unwrap(record,key){
 if(!key||!record||record.v!==1||Object.keys(record).sort().join(',')!=='cipher,iv,v')throw Error('Code enregistré non vérifiable');
 const iv=un64u(record.iv),cipher=un64u(record.cipher);
 if(iv.length!==12||cipher.length!==63)throw Error('Code enregistré non vérifiable');
 const code=dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:AAD},key,cipher));
 if(!validPhotoRecoveryCode(code))throw Error('Code enregistré non vérifiable');
 return code;
}
export function indexedDbPhotoCodeStore(idb=globalThis.indexedDB){
 const open=()=>new Promise((resolve,reject)=>{
  if(!idb)return reject(Error('Stockage local indisponible'));
  const r=idb.open(DB,1);let settled=false;
  const timer=setTimeout(()=>finish(reject,Error('Stockage local bloqué')),3000);
  function finish(f,v){if(settled){if(f===resolve)v?.close();return}settled=true;clearTimeout(timer);f(v)}
  r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains(STORE))r.result.createObjectStore(STORE)};
  r.onblocked=()=>finish(reject,Error('Stockage local bloqué'));r.onerror=()=>finish(reject,Error('Stockage local inaccessible'));r.onsuccess=()=>finish(resolve,r.result);
 });
 async function transaction(mode,action){
  const db=await open();try{return await new Promise((ok,ko)=>{
   const tx=db.transaction(STORE,mode),s=tx.objectStore(STORE),req=action(s);let result;
   req.onsuccess=()=>{result=req.result};req.onerror=()=>ko(Error('Code non enregistré ou emplacement déjà occupé'));
   tx.oncomplete=()=>ok(result);tx.onerror=tx.onabort=()=>ko(Error('Transaction de code non confirmée'));
  })}finally{db.close()}
 }
 return {get:()=>transaction('readonly',s=>s.get(SLOT)),add:record=>transaction('readwrite',s=>s.add(record,SLOT))};
}
export async function readPhotoRecoveryCode(store,key){
 if(!key)throw Error('Coffre indisponible');
 const record=await store.get();
 if(record===undefined||record===null)return null;
 try{return await unwrap(record,key)}catch{throw Error('Code déjà enregistré mais non vérifiable : aucun nouveau code créé')}
}
export async function activatePhotoRecoveryCode(store,key,code,confirmed,valid=()=>true){
 if(confirmed!==true||!valid()||!validPhotoRecoveryCode(code))throw Error('Conservation indépendante du code non confirmée');
 if(await store.get()!=null)throw Error('Un code existe déjà : aucun remplacement');
 const record=await wrap(code,key);
 if(!valid())throw Error('Coffre changé');
 await store.add(record); // IDB add, NOT put; concurrent activation cannot overwrite.
 if(!valid())throw Error('Coffre changé après écriture ; code conservé');
 const readback=await readPhotoRecoveryCode(store,key);
 if(readback!==code||!valid())throw Error('Activation non confirmée ; code conservé');
 return true;
}
