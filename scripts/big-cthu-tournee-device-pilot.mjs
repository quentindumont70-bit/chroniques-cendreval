// IN-MEMORY TEST FIXTURE ONLY. No web listener, device enrollment endpoint or clinical input.
import { randomBytes, webcrypto } from 'node:crypto';
const { subtle } = webcrypto;
const ecdsa={name:'ECDSA',hash:'SHA-256'};
const token=()=>randomBytes(32).toString('base64url');
const ttl=120_000;
const maxPending=8;
const shape=/^[A-Za-z0-9_-]{43}$/;
const modes=new Set(['link-device','pull-test']);
const keyOK=key=>key?.type==='public'&&key.algorithm?.name==='ECDSA'&&key.algorithm?.namedCurve==='P-256'&&key.usages.length===1&&key.usages[0]==='verify';

export function deviceProofBytes({purpose,device,nonce,expiresAt}){
 if(!modes.has(purpose)||typeof device!=='string'||!shape.test(device)||typeof nonce!=='string'||!shape.test(nonce)||!Number.isSafeInteger(expiresAt))throw Error('Demande invalide.');
 return new TextEncoder().encode(JSON.stringify(['bigcthu-tournee-device-pilot-v1',purpose,device,nonce,expiresAt]));
}

export function createLocalDevicePilot({verifyOwner,clock=Date.now}){
 const devices=new Map(),pending=new Map();
 function prune(){
  for(const [id,p] of pending)if(p.challenge.expiresAt<=clock())pending.delete(id);
 }
 async function owner(session){
  const id=await verifyOwner(session);
  if(typeof id!=='string'||!id)throw Error('Titulaire requis.');
  return id;
 }
 function issue(purpose,device,key,id){
  prune();
  if(pending.size>=maxPending)throw Error('Trop de demandes actives.');
  const challenge=Object.freeze({purpose,device,nonce:token(),expiresAt:clock()+ttl});
  pending.set(challenge.nonce,{challenge,key,id});
  return challenge;
 }
 async function beginLink(session,key){
  const id=await owner(session);
  if(!keyOK(key))throw Error('Clé appareil invalide.');
  return issue('link-device',token(),key,id);
 }
 async function prove(nonce,signature,purpose,id=null){
  prune();
  const p=pending.get(nonce);
  if(!p||p.challenge.purpose!==purpose||(id!==null&&p.id!==id))throw Error('Demande absente ou expirée.');
  if(!(signature instanceof Uint8Array)||signature.byteLength!==64)throw Error('Preuve appareil invalide.');
  pending.delete(nonce); // consume before await: concurrent submissions cannot both succeed
  if(!await subtle.verify(ecdsa,p.key,signature,deviceProofBytes(p.challenge)))throw Error('Preuve appareil invalide.');
  if(p.challenge.expiresAt<=clock())throw Error('Demande expirée.');
  return p;
 }
 async function confirmLink(session,nonce,signature){
  const id=await owner(session);
  const p=await prove(nonce,signature,'link-device',id);
  await owner(session).then(current=>{if(current!==p.id)throw Error('Titulaire requis.');});
  if(p.challenge.expiresAt<=clock())throw Error('Demande expirée.');
  if(devices.size>=maxPending)throw Error('Trop d’appareils associés au pilote.');
  const device=p.challenge.device;
  devices.set(device,{id:p.id,key:p.key});
  return {device};
 }
 function requestTest(device){
  const d=devices.get(device);
  if(!d)throw Error('Appareil non associé.');
  return issue('pull-test',device,d.key,d.id);
 }
 async function confirmTest(nonce,signature){
  const p=await prove(nonce,signature,'pull-test');
  const d=devices.get(p.challenge.device);
  if(!d||p.key!==d.key)throw Error('Appareil non associé.');
  return {status:'fixture-connected',device:p.challenge.device}; // no patient input, ever
 }
 async function revoke(session,device){
  const id=await owner(session),d=devices.get(device);
  if(!d||d.id!==id)throw Error('Appareil non associé.');
  devices.delete(device);
  for(const [nonce,p] of pending)if(p.challenge.device===device)pending.delete(nonce);
  return {status:'revoked'};
 }
 return Object.freeze({beginLink,confirmLink,requestTest,confirmTest,revoke});
}
