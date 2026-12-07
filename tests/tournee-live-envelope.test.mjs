import test from 'node:test';
import assert from 'node:assert/strict';
import {canonicalLiveRhythm,receiveLiveRhythm,LIVE_TYPE} from '../big-cthu-beta/tournee-inbox-live.js';
import {canonicalRhythm} from '../big-cthu-beta/tournee-inbox.js';
const key=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},false,['sign','verify']);
const now=Date.now(),deviceId='B'.repeat(32);
const options={publicKey:key.publicKey,deviceId,now};
const msg={id:'A'.repeat(32),type:LIVE_TYPE,aud:deviceId,iat:now,exp:now+60000,day:5,from:'2098-12-07'};
async function signed(m,canonical=canonicalLiveRhythm){
 const sig=Buffer.from(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},key.privateKey,canonical(m))).toString('base64url');
 return {...m,sig};
}
test('consigne destinée à cet appareil, sans fiche ni texte libre',async()=>{
 const x=await signed(msg);
 const v=await receiveLiveRhythm(async()=>x,options);
 assert.deepEqual(v,{id:'relais-'+msg.id,day:5,from:'2098-12-07',exp:msg.exp});
 assert(Object.isFrozen(v));
 const unwanted=await signed({...msg,patient:'Personne fictive'});
 await assert.rejects(receiveLiveRhythm(async()=>unwanted,options),/invalide/);
});
test('le test ne peut pas faire une proposition réelle, même avec la même clé',async()=>{
 const demo=await signed({...msg,type:'big-cthu-tournee-rhythm-v1'},canonicalRhythm);
 await assert.rejects(receiveLiveRhythm(async()=>demo,options),/invalide/);
 await assert.rejects(receiveLiveRhythm(async()=>({...demo,type:LIVE_TYPE}),options),/signature/);
});
test('un autre appareil, une ancienne consigne ou la date éditée sont refusés',async()=>{
 const x=await signed(msg);
 await assert.rejects(receiveLiveRhythm(async()=>x,{...options,deviceId:'C'.repeat(32)}),/invalide/);
 await assert.rejects(receiveLiveRhythm(async()=>x,{...options,now:msg.exp}),/expirée/);
 await assert.rejects(receiveLiveRhythm(async()=>({...x,day:3}),options),/signature/);
});
