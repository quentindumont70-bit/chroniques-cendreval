import test from 'node:test';
import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';
import {createLocalDevicePilot,deviceProofBytes} from '../scripts/big-cthu-tournee-device-pilot.mjs';
const credentials=new Map([[{},'owner-A'],[{},'owner-B']]);
const [owner,other]=credentials.keys();
const {subtle}=webcrypto;
const keypair=()=>subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},false,['sign','verify']);
const sign=async(k,challenge)=>new Uint8Array(await subtle.sign({name:'ECDSA',hash:'SHA-256'},k.privateKey,deviceProofBytes(challenge)));
const make=opts=>createLocalDevicePilot({verifyOwner:s=>credentials.get(s),...opts});
async function associate(p,k){
 const c=await p.beginLink(owner,k.publicKey);
 return p.confirmLink(owner,c.nonce,await sign(k,c));
}
test('association, preuve de possession, et révocation du téléphone fictif',async()=>{
 const p=make(),k=await keypair();
 const {device}=await associate(p,k);
 const c=p.requestTest(device);
 assert.deepEqual(await p.confirmTest(c.nonce,await sign(k,c)),{status:'fixture-connected',device});
 const pending=p.requestTest(device),proof=await sign(k,pending);
 await assert.rejects(p.revoke(other,device),/non associé/);
 assert.deepEqual(await p.revoke(owner,device),{status:'revoked'});
 await assert.rejects(p.confirmTest(pending.nonce,proof),/absente/);
 assert.throws(()=>p.requestTest(device),/non associé/);
});
test('un autre titulaire ou une clé différente ne peut pas confirmer',async()=>{
 const p=make(),k=await keypair(),wrong=await keypair();
 await assert.rejects(p.beginLink({},k.publicKey),/Titulaire/);
 const c=await p.beginLink(owner,k.publicKey);
 await assert.rejects(p.confirmLink(other,c.nonce,await sign(k,c)),/absente/);
 await assert.rejects(p.confirmLink(owner,c.nonce,await sign(wrong,c)),/invalide/);
 assert.throws(()=>p.requestTest(c.device),/non associé/);
});
test('expiration et usage unique, y compris deux confirmations concurrentes',async()=>{
 let time=100_000;
 const p=make({clock:()=>time}),k=await keypair();
 const stale=await p.beginLink(owner,k.publicKey);
 time=stale.expiresAt;
 await assert.rejects(p.confirmLink(owner,stale.nonce,await sign(k,stale)),/expirée/);
 const c=await p.beginLink(owner,k.publicKey),proof=await sign(k,c);
 const out=await Promise.allSettled([p.confirmLink(owner,c.nonce,proof),p.confirmLink(owner,c.nonce,proof)]);
 assert.equal(out.filter(r=>r.status==='fulfilled').length,1);
 const d=p.requestTest(c.device),signed=await sign(k,d);
 await p.confirmTest(d.nonce,signed);
 await assert.rejects(p.confirmTest(d.nonce,signed),/absente/);
});
