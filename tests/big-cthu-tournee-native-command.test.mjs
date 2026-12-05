import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const html=await readFile(new URL('../big-cthu-beta/tournee-complete.html',import.meta.url),'utf8');
const cadence=html.match(/\/\* Native roster command pilot; inactive without a verified owner transport\. \*\/\n([\s\S]*?)(?=\nfunction onDate)/)[1];
const store=html.match(/async function tqCommitVaultKey[\s\S]*?(?=\nasync function tqSaveWeeks)/)[0];
const onDate=html.match(/^function onDate[^\n]+/m)[0];
const before="\nlet secureBooted=true,secureKey={},secureConflictDetected=false,secureGen=0,secureLastWrittenRecord='record',tqBusy=false;\nconst SECURE_KEY='key',P=[{id:'p-test',j:[0,1,2,3,4,5,6],add:['2098-12-01'],rm:['2098-12-05']},{id:'other',j:[1]}], keys=new Map();\nlet stale=false, failOnce=false, saved=0, owner=true, invalidWeeks=false;\nconst localStorage={getItem:()=>stale?'other':'record'};\nconst TOUR_STORE={getItem:k=>keys.get(k)??null,setItem:(k,v)=>{keys.set(k,v);secureGen++},removeItem:k=>{keys.delete(k);secureGen++}};\nasync function ensureVaultSaved(){if(failOnce){failOnce=false;throw Error('write failed')}saved++}\nfunction tqWeeks(){if(invalidWeeks)throw Error('illisible');return []}\nfunction render(){}\nconst ALL=[0,1,2,3,4,5,6];\nfunction DT(s){return new Date(s+'T12:00:00Z')}\nfunction tqOverride(){return null}\n\n/* Big Cthu, module de commandes non activé. Aucun transport ni accès au coffre. */\n";
const after="return {readRules:tourCommandReadRules,onDate,bind:()=>createTourneeNativeCommandSession(()=>owner),setOwner:v=>owner=v,setStale:v=>stale=v,gen:()=>secureGen,bump:()=>secureGen++,setFailure:()=>failOnce=true,writes:()=>saved,patient:P[0],setWeeks:v=>invalidWeeks=v};";
const mock=()=>new Function(before+cadence+store+'\n'+onDate+'\n'+after)();
const action={id:'test-1',op:'rythme-passages',target:'p-test',from:'2098-12-01',days:[5],version:0};
test('le coffre natif ne change pas avant validation et sauvegarde la règle à date',async()=>{
 const x=mock(), adapter=x.bind();
 assert.equal((await adapter.stage(action)).status,'awaiting-confirmation');
 assert.equal(x.writes(),0);
 assert.deepEqual(await adapter.confirm(),{status:'saved',version:1});
 assert.deepEqual(await adapter.stage(action),{status:'already-applied',version:1});
 assert.equal(x.onDate(x.patient,'2098-11-30'),true);
 assert.equal(x.onDate(x.patient,'2098-12-02'),false);
 assert.equal(x.onDate(x.patient,'2098-12-05'),false); // retrait explicite
 assert.equal(x.onDate(x.patient,'2098-12-01'),true);  // ajout explicite
 assert.equal(x.onDate(x.patient,'2098-12-12'),true);
});
test('les vérifications de titulaire, d’onglet et de version bloquent les écritures',async()=>{
 const x=mock(), adapter=x.bind();
 await adapter.stage(action);x.bump();await assert.rejects(adapter.confirm());
 x.setOwner(false);await assert.rejects(adapter.stage(action));x.setOwner(true);
 x.setStale(true);await assert.rejects(adapter.stage(action));x.setStale(false);
 x.setWeeks(true);await assert.rejects(adapter.stage(action));
 assert.equal(x.readRules().version,0);
 assert.equal(x.writes(),0);
});
test('un échec de sauvegarde restaure la valeur précédente',async()=>{
 const x=mock(), adapter=x.bind();
 await adapter.stage(action);x.setFailure();await assert.rejects(adapter.confirm());
 assert.equal(x.readRules().version,0);
});

import {webcrypto} from 'node:crypto';
import {canonicalTourneeProposal,createSignedTourneeInbox} from '../scripts/big-cthu-tournee-signed.mjs';
const approvedDevice='fake-device-identifier-01', now=Date.parse('2098-11-30T12:00:00Z');
const fakeAlias='fake-alias-no-sensitive-data';
async function signedTest(){
 const x=mock(), adapter=x.bind();
 const signatureOptions={name:'ECDSA',hash:'SHA-256'};
 const kp=await webcrypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},false,['sign','verify']);
 const other=await webcrypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},false,['sign','verify']);
 let clock=now, resolutions=0;
 const box=createSignedTourneeInbox({subtle:webcrypto.subtle,publicKey:kp.publicKey,audience:approvedDevice,adapter,
   clock:()=>clock,resolveTarget:async alias=>{resolutions++;return alias===fakeAlias?'p-test':null}});
 const proposal={version:1,aud:approvedDevice,issuedAt:now,expiresAt:now+60000,command:{...action,target:fakeAlias}};
 const sign=async(p=proposal,key=kp.privateKey)=>({proposal:p,signature:Buffer.from(await webcrypto.subtle.sign(signatureOptions,key,canonicalTourneeProposal(p))).toString('base64url')});
 return {x,box,proposal,sign,other,clock:n=>clock=n,resolutions:()=>resolutions};
}
test('une commande signée passe du canal de test au coffre natif et n’est pas rejouée',async()=>{
 const {x,box,sign}=await signedTest();
 const e=await sign();
 const preview=await box.receive(e);
 assert.equal(preview.status,'awaiting-confirmation');
 assert.equal(JSON.stringify(preview).includes('p-test'),false);
 assert.equal(x.writes(),0);
 assert.deepEqual(await box.confirm(),{status:'saved',version:1});
 assert.equal(x.onDate(x.patient,'2098-12-02'),false);
 assert.equal(x.onDate(x.patient,'2098-12-12'),true);
 assert.equal((await box.receive(e)).status,'already-applied');
 assert.equal(x.writes(),1);
});
test('signature altérée ou autre clé et mauvaise installation rejetées avant résolution locale',async()=>{
 const {box,sign,proposal,other,resolutions,x}=await signedTest();
 const good=await sign();
 await assert.rejects(box.receive({...good,proposal:{...proposal,command:{...proposal.command,days:[4]}}}),/Signature/);
 await assert.rejects(box.receive(await sign(proposal,other.privateKey)),/Signature/);
 await assert.rejects(box.receive(await sign({...proposal,aud:'another-fake-device-id-0001'})),/autre installation/);
 assert.equal(resolutions(),0);
 assert.equal(x.writes(),0);
});
test('une proposition expirée après aperçu ne modifie pas le coffre',async()=>{
 const {x,box,sign,clock}=await signedTest();
 const envelope=await sign();
 await box.receive(envelope);
 clock(now+60001);
 await assert.rejects(box.confirm(),/valide/);
 await assert.rejects(box.receive(envelope),/expirée/);
 assert.equal(x.writes(),0);
});
test('la confirmation exige encore le titulaire, même après vérification de la signature',async()=>{
 const {x,box,sign}=await signedTest();
 await box.receive(await sign());x.setOwner(false);
 await assert.rejects(box.confirm());
 assert.equal(x.writes(),0);
});

test('un refus ne modifie aucun passage et impose un nouvel aperçu',async()=>{
 const {x,box,sign}=await signedTest();
 await box.receive(await sign());
 box.cancel();
 await assert.rejects(box.confirm(),/valide/);
 assert.equal(x.readRules().version,0);
 assert.equal(x.onDate(x.patient,'2098-12-02'),true);
 assert.equal(x.writes(),0);
});

import {createLocalDevicePilot,deviceProofBytes} from '../scripts/big-cthu-tournee-device-pilot.mjs';
test('un appareil fictif associé reçoit une proposition, ne l’applique qu’après validation, puis est révoqué',async()=>{
 const x=mock(), adapter=x.bind(), {subtle}=webcrypto;
 const es={name:'ECDSA',hash:'SHA-256'};
 const makeKey=()=>subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},false,['sign','verify']);
 const [phone,authority]=await Promise.all([makeKey(),makeKey()]);
 const session={};
 const pilot=createLocalDevicePilot({verifyOwner:s=>s===session?'test-owner':null});
 const proof=async c=>new Uint8Array(await subtle.sign(es,phone.privateKey,deviceProofBytes(c)));
 const pair=await pilot.beginLink(session,phone.publicKey);
 const {device}=await pilot.confirmLink(session,pair.nonce,await proof(pair));
 const check=pilot.requestTest(device);
 const verdict=await pilot.confirmTest(check.nonce,await proof(check));
 assert.equal(verdict.status,'fixture-connected');
 const box=createSignedTourneeInbox({subtle,publicKey:authority.publicKey,audience:verdict.device,
   resolveTarget:async alias=>alias===fakeAlias?'p-test':null,adapter,clock:()=>now});
 const proposal={version:1,aud:verdict.device,issuedAt:now,expiresAt:now+60000,command:{...action,target:fakeAlias}};
 const signature=Buffer.from(await subtle.sign(es,authority.privateKey,canonicalTourneeProposal(proposal))).toString('base64url');
 assert.equal((await box.receive({proposal,signature})).status,'awaiting-confirmation');
 assert.equal(x.writes(),0);
 assert.equal((await box.confirm()).status,'saved');
 assert.equal(x.writes(),1);
 await pilot.revoke(session,device);
 assert.throws(()=>pilot.requestTest(device),/non associé/);
});
