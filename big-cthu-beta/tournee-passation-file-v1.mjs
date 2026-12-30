// Local-only, read-only replacement dossier. No server, no credential or photo in URL.
// A cryptographically random 256-bit secret is delivered separately from the ciphertext.
// This is an offline transfer, not named account access, not remote revocation, not HDS.
import {b64u,fromB64u,checkPassation} from './tournee-passation-scope-v4.js';
const ENC=new TextEncoder(),DEC=new TextDecoder('utf-8',{fatal:true});
const MAGIC=ENC.encode('TOURNEE-PASSATION-FICHIER-v1\n'),IV_SIZE=12,TAG_SIZE=16;
export const MAX_FILE_BYTES=25*1024*1024;
const MAX_PLAIN=MAX_FILE_BYTES-MAGIC.length-IV_SIZE-TAG_SIZE;
function prefix(bytes){return bytes.length>=MAGIC.length&&MAGIC.every((x,i)=>x===bytes[i])}
function photoCount(p){return Object.values(p.photos).reduce((n,rows)=>n+rows.length,0)}
function sameCounts(a,b){return photoCount(a)===photoCount(b)&&Object.entries(a.photos).every(([id,L])=>L.length===(b.photos[id]||[]).length)}
function byteView(x){if(x instanceof Uint8Array)return x;if(x instanceof ArrayBuffer)return new Uint8Array(x);throw new TypeError('Fichier invalide.')}
export async function makePassationFile(packet,{cryptoApi=globalThis.crypto,now=Date.now()}={}){
 const safe=checkPassation(packet);
 if(now>safe.exp)throw Error('Passation expirée.');
 // No silent photo truncation. Validation must preserve every chosen record.
 const input=packet.photos||{},expected=Object.values(input).reduce((n,v)=>n+(Array.isArray(v)?v.length:1),0);
 if(photoCount(safe)!==expected||Object.entries(input).some(([id,v])=>(Array.isArray(v)?v.length:1)!==(safe.photos[id]||[]).length))throw Error('Une photo ne correspond pas au dossier. Aucun fichier créé.');
 const plain=ENC.encode(JSON.stringify({version:3,...safe}));
 if(plain.length>MAX_PLAIN)throw new RangeError('Dossier trop volumineux (25 Mo maximum). Réduis la période ; aucune photo n’a été supprimée.');
 const secret=cryptoApi.getRandomValues(new Uint8Array(32)),iv=cryptoApi.getRandomValues(new Uint8Array(IV_SIZE)),code=b64u(secret);
 const key=await cryptoApi.subtle.importKey('raw',secret,'AES-GCM',false,['encrypt']);
 const cipher=new Uint8Array(await cryptoApi.subtle.encrypt({name:'AES-GCM',iv,additionalData:MAGIC},key,plain));
 const bytes=new Uint8Array(MAGIC.length+IV_SIZE+cipher.length);bytes.set(MAGIC);bytes.set(iv,MAGIC.length);bytes.set(cipher,MAGIC.length+IV_SIZE);
 // Verify with independent decrypt before returning downloadable bytes.
 const verified=await openPassationFile(bytes,code,{cryptoApi,now});
 if(!sameCounts(safe,verified)||Object.entries(safe.photos).some(([id,L])=>L.some((u,i)=>u!==verified.photos[id][i])))throw Error('Contrôle photo incomplet. Aucun fichier créé.');
 const filename='tournee-passation-'+safe.days[0]+'-'+safe.days.at(-1)+'.tournee';
 return {bytes,code,filename,photos:photoCount(safe),patients:JSON.parse(safe.state.tidel_Pl).length,expiry:safe.exp};
}
export async function openPassationFile(buffer,code,{cryptoApi=globalThis.crypto,now=Date.now()}={}){
 const bytes=byteView(buffer);
 if(bytes.length>MAX_FILE_BYTES||bytes.length<=MAGIC.length+IV_SIZE+TAG_SIZE||!prefix(bytes))throw TypeError('Dossier chiffré invalide ou trop volumineux.');
 const s=typeof code==='string'?code.trim():'';
 if(!/^[A-Za-z0-9_-]{43}$/.test(s))throw TypeError('Le code séparé du dossier est incomplet.');
 const secret=fromB64u(s);
 if(secret.length!==32||b64u(secret)!==s)throw TypeError('Code du dossier invalide.');
 let plain;
 try{const key=await cryptoApi.subtle.importKey('raw',secret,'AES-GCM',false,['decrypt']);plain=await cryptoApi.subtle.decrypt({name:'AES-GCM',iv:bytes.subarray(MAGIC.length,MAGIC.length+IV_SIZE),additionalData:MAGIC},key,bytes.subarray(MAGIC.length+IV_SIZE))}
 catch{throw Error('Code incorrect ou dossier modifié. Rien n’a été ouvert.')}
 if(plain.byteLength>MAX_PLAIN)throw RangeError('Dossier trop volumineux.');
 let g;try{g=checkPassation(JSON.parse(DEC.decode(plain)))}catch{throw Error('Dossier incompatible ou hors périmètre. Rien n’a été ouvert.')}
 if(now>g.exp){const e=Error('Passation expirée. Demande une nouvelle passation.');e.expired=true;throw e}
 return g;
}
