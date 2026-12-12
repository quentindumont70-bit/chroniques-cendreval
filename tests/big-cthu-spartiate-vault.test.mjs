import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {webcrypto} from 'node:crypto';
import {readFileSync} from 'node:fs';
const page=readFileSync(new URL('../big-cthu-beta/spartiate-suivi.html',import.meta.url),'utf8');
const env={crypto:webcrypto,TextEncoder,TextDecoder,Uint8Array,btoa,atob};vm.runInNewContext(page.match(/<script id="sp-vault-core">([\s\S]*?)<\/script>/)[1],env);
const V=env.BCSpVault;

const local={[V.KEYS[0]]:JSON.stringify({week:1,checks:{'2026-12-05':{wheel:true}}})},r={id:'a',date:'2026-12-05',week:'0',weight:'65',waist:'',dips:'10',pulls:'10',wheel:'',cardio:'',notes:'',photos:{}},p={version:1,created:'2026-12-05T00:00:00Z',local,photos:[r]};
const a=V.plan(p,{},[]),b=V.plan(p,local,[r]),c=V.plan(p,{[V.KEYS[0]]:'different'},[{...r,weight:'66'}]);
const checks=[V.payloadOK(p),a.addPhotos.length===1,Object.keys(a.addLocal).length===1,a.conflicts.length===0,b.addPhotos.length===0,Object.keys(b.addLocal).length===0,b.conflicts.length===0,c.conflicts.length===2,!V.payloadOK({...p,local:{nutrition:'{}'}}),!V.payloadOK({...p,photos:[r,r]}),!V.photoOK({...r,date:'2026-02-30'}),!V.photoOK({...r,photos:{unknown:'/9j/'}}),!V.photoOK({...r,weight:'-1'}),!V.localOK(V.KEYS[0],'{bad'),!V.localOK(V.KEYS[0],JSON.stringify({week:13,checks:{}})),!V.payloadOK({...p,version:2})];

test('schema, privacy scope, non-destructive restoration',()=>checks.forEach((v,i)=>assert.equal(v,true,'check '+i)));
test('real WebCrypto encryption, wrong password and tamper rejection',async()=>{const password='test-only-1234567',text=await V.encrypt(p,password);assert.ok(!text.includes('2026-12-05'));assert.equal(JSON.stringify(await V.decrypt(text,password)),JSON.stringify(p));await assert.rejects(V.decrypt(text,'wrong-password-123'));const e=JSON.parse(text);e.data=(e.data[0]==='A'?'B':'A')+e.data.slice(1);await assert.rejects(V.decrypt(JSON.stringify(e),password));assert.notEqual(await V.encrypt(p,password),text)});
test('no external scripts or network connection',()=>{assert.match(page,/connect-src 'none'/);assert.doesNotMatch(page,/<script src=/)});

test('encrypted backup keeps the workout journal and rhythm without overwriting newer entries',async()=>{
 const workout={date:'2026-12-06',name:'Exercice fictif',variant:'Variante test',load:'Charge de test',
  tempo:'Contrôlé',unit:'reps',series:[2,3],propre:true,note:'Note fictive réservée au fichier'};
 const a='big-cthu-spartiate-carnet-v1',b='big-cthu-spartiate-rythme-v1';
 const rhythm={mode:'manual',position:3,checks:{'2':{dip:true}}};
 const added={[a]:JSON.stringify([workout]),[b]:JSON.stringify(rhythm)};
 const newer={[a]:JSON.stringify([{...workout,series:[4]}]),[b]:JSON.stringify({...rhythm,position:4})};
 const saved={...p,local:{...local,...added}};
 assert.equal(V.payloadOK(saved),true);
 assert.equal(V.payloadOK(p),true);
 assert.equal(V.localOK(a,JSON.stringify([{...workout,series:[0]}])),false);
 assert.equal(V.localOK(b,JSON.stringify({...rhythm,position:85})),false);
 const encrypted=await V.encrypt(saved,'test-backup-only-123');
 assert.ok(!encrypted.includes(workout.note));
 const opened=await V.decrypt(encrypted,'test-backup-only-123');
 assert.equal(JSON.stringify(opened.local),JSON.stringify(saved.local));
 const restore=V.plan(opened,{},[]);
 assert.equal(restore.addLocal[a],added[a]); assert.equal(restore.addLocal[b],added[b]);
 const conflict=V.plan(opened,newer,[]);
 assert.equal(conflict.addLocal[a],undefined); assert.equal(conflict.addLocal[b],undefined);
 assert.ok(conflict.conflicts.includes(a)&&conflict.conflicts.includes(b));
});
