/* Private, proposed rhythms only. No patient metadata crosses this interface. */
const TYPE='big-cthu-tournee-rhythm-v1';
const MAX_AGE_MS=15*60*1000;
const TOKEN=/^[A-Za-z0-9_-]{20,72}$/;
const DAY=/^\d{4}-\d{2}-\d{2}$/;
const ENVELOPE='aud,day,exp,from,iat,id,sig,type';

function dateOK(s){
 if(typeof s!=='string'||!DAY.test(s))return false;
 const d=new Date(s+'T12:00:00Z');
 return Number.isFinite(+d)&&d.toISOString().slice(0,10)===s;
}
function sigBytes(s){
 if(typeof s!=='string'||!/^[A-Za-z0-9_-]{86}$/.test(s))throw Error('Signature de consigne invalide.');
 const bytes=Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')+'=='),c=>c.charCodeAt(0));
 if(bytes.length!==64)throw Error('Signature de consigne invalide.');
 return bytes;
}
export function canonicalRhythm(x){
 return new TextEncoder().encode(JSON.stringify([TYPE,x.id,x.aud,x.iat,x.exp,x.day,x.from]));
}
export async function verifyRhythm(envelope,{deviceId,publicKey,now=Date.now(),subtle=crypto.subtle}){
 if(!envelope||Object.keys(envelope).sort().join(',')!==ENVELOPE||envelope.type!==TYPE||
   typeof envelope.id!=='string'||!TOKEN.test(envelope.id)||
   typeof deviceId!=='string'||!TOKEN.test(deviceId)||envelope.aud!==deviceId||
   !Number.isInteger(envelope.day)||envelope.day<0||envelope.day>6||
   !dateOK(envelope.from)||!Number.isSafeInteger(envelope.iat)||!Number.isSafeInteger(envelope.exp)||
   envelope.iat>now+30000||envelope.exp<=now||envelope.exp<=envelope.iat||envelope.exp-envelope.iat>MAX_AGE_MS)
  throw Error('Consigne mal formée, expirée ou destinée à un autre appareil.');
 const signed=canonicalRhythm(envelope);
 const sig=sigBytes(envelope.sig);
 const {id,day,from,exp}=envelope;
 if(!await subtle.verify({name:'ECDSA',hash:'SHA-256'},publicKey,sig,signed))throw Error('Signature de consigne invalide.');
 return Object.freeze({id:'inbox-'+id,day,from,exp});
}
// The caller supplies the device-authenticated transport. No URL, credentials,
// forms, target name or other vault content are accepted by this receiver.
export async function receiveRhythm(pull,trust){
 const envelope=await pull();
 return envelope===null?null:verifyRhythm(envelope,trust);
}
