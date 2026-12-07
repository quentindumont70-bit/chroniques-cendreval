/* A live envelope is not a test envelope. Not wired to a transport yet. */
export const LIVE_TYPE='big-cthu-tournee-live-rhythm-v1';
const MAX_AGE=15*60*1000;
const ID=/^[A-Za-z0-9_-]{32}$/;
const DAY=/^\d{4}-\d{2}-\d{2}$/;
const encoder=new TextEncoder();
const fields='aud,day,exp,from,iat,id,sig,type';
const dateOK=s=>typeof s==='string'&&DAY.test(s)&&Number.isFinite(Date.parse(s+'T12:00:00Z'))&&new Date(s+'T12:00:00Z').toISOString().slice(0,10)===s;
export function canonicalLiveRhythm(x){
 return encoder.encode(JSON.stringify([LIVE_TYPE,x.id,x.aud,x.iat,x.exp,x.day,x.from]));
}
export async function receiveLiveRhythm(pull,{deviceId,publicKey,now=Date.now(),subtle=crypto.subtle}){
 const x=await pull();
 if(x===null)return null;
 if(!x||Object.keys(x).sort().join(',')!==fields||x.type!==LIVE_TYPE||
  typeof x.id!=='string'||!ID.test(x.id)||typeof deviceId!=='string'||!ID.test(deviceId)||x.aud!==deviceId||
  !Number.isInteger(x.day)||x.day<0||x.day>6||!dateOK(x.from)||
  !Number.isSafeInteger(x.iat)||!Number.isSafeInteger(x.exp)||x.iat>now+30000||x.exp<=now||x.exp<=x.iat||x.exp-x.iat>MAX_AGE||
  typeof x.sig!=='string'||!/^[A-Za-z0-9_-]{86}$/.test(x.sig))throw Error('Consigne réelle invalide, expirée ou adressée ailleurs.');
 const bytes=Uint8Array.from(atob(x.sig.replaceAll('-','+').replaceAll('_','/')+'=='),c=>c.charCodeAt(0));
 const payload=canonicalLiveRhythm(x),pick=Object.freeze({id:'relais-'+x.id,day:x.day,from:x.from,exp:x.exp});
 if(bytes.length!==64||!await subtle.verify({name:'ECDSA',hash:'SHA-256'},publicKey,bytes,payload))throw Error('La signature de la consigne est invalide.');
 return pick;
}
