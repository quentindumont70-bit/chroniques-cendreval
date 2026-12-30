import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {atomize,isShared} from '../big-cthu-beta/tournee-partage-core.js';
import {pickPatient,pickState} from '../big-cthu-beta/tournee-passation-scope-v4.js';

const html=await readFile(new URL('../big-cthu-beta/tournee-complete.html',import.meta.url),'utf8');
const start=html.indexOf('// RX local-only.'),end=html.indexOf('// End RX data helpers.');
assert.ok(start>0&&end>start);
const {rxRead,rxEntry,rxNext,RX_KEY}=runInNewContext(html.slice(start,end)+';({rxRead,rxEntry,rxNext,RX_KEY})');
const p={id:'palpha',n:'ALPHA FICTIF',a:'ZONE A',h:'08:00',trt:[{n:'FICTIF',q:['','0','a-b',''],r:'a | b'}],pil:'Témoin'};
const b={id:'pbeta',n:'BETA FICTIF',a:'ZONE B'};
const slots=['Matin fictif | test\nSuite','','0','<FICTIF>'];
const photo='rx-00000000-0000-4000-8000-000000000001';
test('Ancien patient et patient neuf sans écriture ni conversion du pilulier',()=>{
 const before=JSON.stringify(p);
 for(const x of [p,b])assert.deepEqual([...rxEntry(rxRead(null),x).slots],['','','','']);
 const raw=rxNext(null,p,slots,photo);
 assert.deepEqual([...rxEntry(rxRead(raw),p).slots],slots);
 assert.equal(JSON.stringify(p),before);
});
test('Édition et retrait sur une seule fiche, vides distincts de zéro',()=>{
 const one=rxNext(null,p,slots,photo),both=rxNext(one,b,slots,null);
 const removed=rxNext(both,p,['','','',''],null);
 assert.deepEqual(JSON.parse(removed).map(x=>x.pid),[b.id]);
 assert.equal(rxNext(removed,b,['','','',''],null),null);
 assert.equal(rxEntry(rxRead(rxNext(one,p,['','','',''],photo)),p).photo,photo);
});
test('Refus des doublons, formes partielles, image étrangère et identité changée',()=>{
 const raw=rxNext(null,p,slots,photo),r=JSON.parse(raw)[0];
 for(const x of ['{','{}',JSON.stringify([r,r]),JSON.stringify([{...r,slots:[1]}]),JSON.stringify([{...r,photo:'access'}])])assert.throws(()=>rxRead(x));
 assert.throws(()=>rxNext(raw,{...p,a:'autre'},slots,null));
 assert.throws(()=>rxNext(raw,p,['x'.repeat(4001),'','',''],null));
});
test('Aucun nouvel atome partagé, aucune projection du texte ou de la photo vers les passations',()=>{
 const base={tidel_Pl:JSON.stringify([p])},withRx={...base,[RX_KEY]:rxNext(null,p,slots,photo)};
 assert.equal(isShared(RX_KEY),false);
 assert.deepEqual(atomize(withRx),atomize(base));
 const day='2026-12-30';
 assert.deepEqual(pickState(withRx,[day],[p.id]),pickState(base,[day],[p.id]));
 assert.deepEqual(pickPatient({...p,[RX_KEY]:withRx[RX_KEY]}),pickPatient(p));
});
