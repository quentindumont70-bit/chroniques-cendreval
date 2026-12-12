// Browser-side envelope. Keep the 256-bit key out of relay requests and logs.
const enc = new TextEncoder();
const dec = new TextDecoder("utf-8",{fatal:true});
export const MAX_CIPHER = 8_100_000;
export const TOKEN = /^[A-Za-z0-9_-]{43}$/;
export function b64(bytes) {
  let s="";
  for(let i=0;i<bytes.length;i+=0x4000)s+=String.fromCharCode(...bytes.subarray(i,i+0x4000));
  return btoa(s).replace(/=+$/,"").replace(/\+/g,"-").replace(/\//g,"_");
}
export function fromB64(s) {
  if(typeof s!=="string"||!s||!/^[A-Za-z0-9_-]+$/.test(s)||s.length%4===1)throw new TypeError("Jeton invalide");
  const out=Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0));
  if(b64(out)!==s)throw new TypeError("Jeton non canonique");
  return out;
}
export function randomToken(cryptoApi=globalThis.crypto){return b64(cryptoApi.getRandomValues(new Uint8Array(32)))}
const plainFields=new Set(["key","time","name","address","floor","access","photo"]);
function checkDayPayload(p) {
  if(!p||Object.keys(p).sort().join()!=="date,stops,version"||p.version!==1
    ||typeof p.date!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(p.date)||!Array.isArray(p.stops)||p.stops.length>100)throw new TypeError("Passation invalide");
  const t=Date.parse(p.date+"T00:00:00Z");
  if(!Number.isFinite(t)||new Date(t).toISOString().slice(0,10)!==p.date)throw new TypeError("Jour invalide");
  if(p.stops.some((stop,i)=>!stop||stop.key!==String(i+1)||typeof stop.name!=="string"||!stop.name.trim()
    ||Object.keys(stop).some(key=>!plainFields.has(key)||typeof stop[key]!=="string")))throw new TypeError("Fiche invitée invalide");
}
export function checkEnvelope(envelope){
  if(!envelope||Object.keys(envelope).sort().join()!=="cipher,iv"||!/^[A-Za-z0-9_-]{16}$/.test(envelope.iv)
    ||typeof envelope.cipher!=="string"||envelope.cipher.length<23||envelope.cipher.length>MAX_CIPHER
    ||!/^[A-Za-z0-9_-]+$/.test(envelope.cipher))throw new TypeError("Enveloppe chiffrée invalide");
}
const alg=(id,iv)=>({name:"AES-GCM",iv,additionalData:enc.encode("TOURNEE-INVITE-v1:"+id)});
export async function sealDay(id,payload,cryptoApi=globalThis.crypto){
  if(typeof id!=="string"||!TOKEN.test(id))throw new TypeError("Identifiant invalide");
  checkDayPayload(payload);
  const bytes=enc.encode(JSON.stringify(payload));
  if(bytes.length>6_000_000)throw new TypeError("Passation trop volumineuse");
  const secret=cryptoApi.getRandomValues(new Uint8Array(32)), iv=cryptoApi.getRandomValues(new Uint8Array(12));
  const key=await cryptoApi.subtle.importKey("raw",secret,"AES-GCM",false,["encrypt"]);
  const cipher=new Uint8Array(await cryptoApi.subtle.encrypt(alg(id,iv),key,bytes));
  return {keyFragment:b64(secret), envelope:{iv:b64(iv),cipher:b64(cipher)}};
}
export async function openDay(id,keyFragment,envelope,cryptoApi=globalThis.crypto){
  if(typeof id!=="string"||!TOKEN.test(id)||typeof keyFragment!=="string"||!TOKEN.test(keyFragment))throw new TypeError("Lien invalide");
  checkEnvelope(envelope);
  const key=await cryptoApi.subtle.importKey("raw",fromB64(keyFragment),"AES-GCM",false,["decrypt"]);
  const bytes=await cryptoApi.subtle.decrypt(alg(id,fromB64(envelope.iv)),key,fromB64(envelope.cipher));
  const payload=JSON.parse(dec.decode(bytes));checkDayPayload(payload);return payload;
}
