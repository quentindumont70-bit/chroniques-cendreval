import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {Worker} from 'node:worker_threads';
import {openWorkspaceStore} from '../product-lab/big-cthu/sqlite-store.mjs';
import {createWorkspaceService} from '../product-lab/big-cthu/workspace-service.mjs';
import {readPortable,validWorkspace} from '../product-lab/big-cthu/schema.mjs';

// TEST ONLY. No such adapter is bundled, served, or implemented in the lab.
const A='test-opaque-session-alpha-A1',A2='test-opaque-session-alpha-A2',B='test-opaque-session-bravo-B1',C='test-opaque-session-charlie-C1';
const alpha={issuer:'test.invalid/issuer-one',subject:'opaque-alpha'};
const bravo={issuer:'test.invalid/issuer-one',subject:'opaque-bravo'};
const charlie={issuer:'test.invalid/issuer-two',subject:'opaque-alpha'};
const item=(id,tool,title,date='',done=false)=>({id,tool,title,date,done});
const backupA={version:1,active:['agenda','courses','maison'],items:[
 item('a-event','agenda','Bibliothèque Alpha fictive','2026-03-29'),
 item('same-id','courses','Pommes Alpha fictives'),
 item('a-job','maison','Balcon Alpha fictif','2026-03-28',true)
]};
const backupB={version:1,active:['courses'],items:[item('same-id','courses','Poires Bravo fictives'),item('b-only','courses','Pain Bravo fictif')]};
function harness(path=':memory:'){
 const store=openWorkspaceStore(path),sessions=new Map([[A,alpha],[A2,alpha],[B,bravo],[C,charlie]]);
 const verifySession=async handle=>sessions.get(handle)||null;
 return {store,sessions,service:createWorkspaceService({store,verifySession})};
}
const rejected=(p,code)=>assert.rejects(p,e=>e.code===code&&!/alpha|bravo|charlie|tenant_key|SELECT|SQLite/i.test(e.message));
const read=(svc,s)=>svc.run(s,{op:'read'});
const exp=(svc,s)=>svc.run(s,{op:'export'});
const create=(svc,s,expectedRevision=0)=>svc.run(s,{op:'create',expectedRevision});
const change=(svc,s,expectedRevision,change)=>svc.run(s,{op:'mutate',expectedRevision,change});
const restore=(svc,s,expectedRevision,value,replaceExisting=false)=>svc.run(s,{op:'import',expectedRevision,backup:JSON.stringify(value),replaceExisting});
const close=async(fn,path=':memory:')=>{const h=harness(path);try{return await fn(h);}finally{h.store.close();}};
function fileFixture(fn){
 const dir=mkdtempSync(join(tmpdir(),'big-cthu-lab-'));const path=join(dir,'synthetic.sqlite');
 return Promise.resolve().then(()=>fn(path)).finally(()=>rmSync(dir,{recursive:true,force:true}));
}

test('A trusted server verifier is mandatory; opaque sessions only, no client identity or guessed token',async()=>{
 await close(async({service,store,sessions})=>{
  assert.throws(()=>createWorkspaceService({store}));
  await rejected(read(service,undefined),'AUTH_REQUIRED');
  await rejected(read(service,{issuer:alpha.issuer,subject:alpha.subject}),'AUTH_REQUIRED');
  await rejected(read(service,'guessed-but-long-session-1234'),'AUTH_REQUIRED');
  await rejected(read(service,'test-opaque-session-alpha-A1\n'),'AUTH_REQUIRED');
  await rejected(service.run(A,{op:'read',spaceId:'bravo'}),'INVALID_REQUEST');
  await rejected(service.run(A,{op:'export',userId:'bravo'}),'INVALID_REQUEST');
  await rejected(service.run(A,{op:'create',expectedRevision:0,subject:'opaque-bravo'}),'INVALID_REQUEST');
  sessions.set('test-bad-claims-1234',{issuer:'test.invalid',subject:'x',email:'synthetic@example.invalid'});
  await rejected(read(service,'test-bad-claims-1234'),'AUTH_REQUIRED');
  sessions.set('test-empty-claims-1234',{issuer:'test.invalid',subject:''});
  await rejected(read(service,'test-empty-claims-1234'),'AUTH_REQUIRED');
  sessions.set('test-invalid-claims-1234',{issuer:'test.invalid',subject:'bad\nsubject'});
  await rejected(read(service,'test-invalid-claims-1234'),'AUTH_REQUIRED');
  const serviceDown=createWorkspaceService({store,verifySession:async()=>{throw Error('secret verifier internal');}});
  await rejected(read(serviceDown,A),'AUTH_REQUIRED');
  assert.deepEqual(await read(service,A),{revision:0,exists:false,state:null});
 });
});
test('Two identities, same identity on a second device, and equal subject from another issuer',async()=>{
 await close(async({service,sessions})=>{
  assert.equal((await restore(service,A,0,backupA)).revision,1);
  assert.equal((await restore(service,B,0,backupB)).revision,1);
  assert.deepEqual((await read(service,A)).state,backupA);
  assert.deepEqual((await read(service,A2)).state,backupA);
  assert.deepEqual((await read(service,B)).state,backupB);
  assert.deepEqual(await read(service,C),{revision:0,exists:false,state:null});
  await create(service,C);assert.equal((await read(service,C)).state.items.length,0);
  assert.deepEqual(JSON.parse((await exp(service,A)).backup),backupA);
  assert.deepEqual(JSON.parse((await exp(service,B)).backup),backupB);
  const a=await read(service,A);a.state.items[0].title='Tampering with response copy';
  assert.equal((await read(service,A)).state.items[0].title,backupA.items[0].title);
  sessions.delete(A);await rejected(read(service,A),'AUTH_REQUIRED');
  assert.deepEqual((await read(service,A2)).state,backupA);
 });
});
test('Cross-tenant IDs fail like absent IDs, even when same item ID is legal in two spaces',async()=>{
 await close(async({service})=>{
  await restore(service,A,0,backupA);await restore(service,B,0,backupB);
  await rejected(change(service,A,1,{kind:'toggle',id:'b-only'}),'NOT_FOUND');
  await rejected(change(service,A,1,{kind:'remove',id:'b-only'}),'NOT_FOUND');
  await rejected(change(service,A,1,{kind:'edit',id:'b-only',title:'Crossed',date:''}),'NOT_FOUND');
  await rejected(change(service,A,1,{kind:'toggle',id:'same-id',tenant:'bravo'}),'INVALID_REQUEST');
  await rejected(change(service,A,1,{kind:'add',id:'b-only',tool:'courses',title:'Injected',date:''}),'INVALID_REQUEST');
  await rejected(service.run(A,{op:'mutate',expectedRevision:1,spaceId:'B',change:{kind:'toggle',id:'same-id'}}),'INVALID_REQUEST');
  assert.deepEqual(await read(service,A),{revision:1,exists:true,state:backupA});
  const result=await change(service,A,1,{kind:'toggle',id:'same-id'});
  assert.equal(result.state.items.find(i=>i.id==='same-id').done,true);
  assert.deepEqual(await read(service,B),{revision:1,exists:true,state:backupB});
  const added=await change(service,A,2,{kind:'add',tool:'courses',title:'Riz fictif',date:''});
  assert.match(added.state.items.at(-1).id,/^[\da-f-]{36}$/);
  assert.equal(added.state.items.at(-1).done,false);
 });
});
test('Activation, inactive items retained and inaccessible for mutation, portable export includes retained items',async()=>{
 await close(async({service})=>{
  await restore(service,A,0,backupA);
  const hidden=await change(service,A,1,{kind:'activate',active:['agenda']});
  assert.deepEqual(hidden.state.items,backupA.items);
  await rejected(change(service,A,2,{kind:'toggle',id:'same-id'}),'NOT_FOUND');
  await rejected(change(service,A,2,{kind:'edit',id:'same-id',title:'Bad',date:''}),'NOT_FOUND');
  await rejected(change(service,A,2,{kind:'add',tool:'courses',title:'Invisible',date:''}),'INVALID_REQUEST');
  assert.deepEqual(JSON.parse((await exp(service,A)).backup).items,backupA.items);
  const reopened=await change(service,A,2,{kind:'activate',active:backupA.active});
  assert.deepEqual(reopened.state,backupA);
  await rejected(change(service,A,3,{kind:'activate',active:[]}),'INVALID_REQUEST');
  await rejected(change(service,A,3,{kind:'activate',active:['agenda','agenda']}),'INVALID_REQUEST');
  await rejected(change(service,A,3,{kind:'activate',active:new Array(1)}),'INVALID_REQUEST');
  const edited=await change(service,A,3,{kind:'edit',id:'a-event',title:'Rendez-vous modifié fictif',date:'2026-03-30'});
  assert.equal(edited.state.items[0].date,'2026-03-30');
  const removed=await change(service,A,4,{kind:'remove',id:'a-event'});
  assert.equal(removed.state.items.length,2);
 });
});
test('Portable V1/V2 migration preserves every item, ordering, hidden module, title and date; explicit replacement',async()=>{
 await close(async({service})=>{
  const frontend={exports:{}};new Function('module',readFileSync('public/big-cthu-decouverte/decouverte.js','utf8'))(frontend);
  const data={version:1,active:['agenda'],items:[...backupA.items,item('markup','courses','<img src=x onerror=alert(1)>'),item('unicode','maison','Étagère 📚','2028-02-29')]};
  const json=JSON.stringify(data);
  assert.deepEqual(frontend.exports.decode(json),readPortable(json));
  const result=await restore(service,A,0,data);
  assert.equal(result.revision,1);assert.deepEqual(result.state,data);
  const portable=await exp(service,A);assert.deepEqual(JSON.parse(portable.backup),data);
  assert.deepEqual(Object.keys(JSON.parse(portable.backup)),['version','active','items']);
  assert.doesNotMatch(portable.backup,/issuer-one|opaque-alpha|test-opaque-session/);
  await rejected(restore(service,A,1,backupB),'REPLACE_REQUIRED');
  assert.deepEqual(await read(service,A),{revision:1,exists:true,state:data});
  assert.deepEqual((await restore(service,A,1,backupB,true)).state,backupB);
  assert.deepEqual(await read(service,B),{revision:0,exists:false,state:null});
  // Empty explicitly created workspace can be restored without replacement.
  await create(service,B);assert.deepEqual((await restore(service,B,1,data)).state,data);
 });
});
test('Malformed or foreign backups, extra fields, sparse arrays, invalid date and limits never overwrite',async()=>{
 await close(async({service})=>{
  await restore(service,A,0,backupA);
  const malformed=[
   '{broken',JSON.stringify({version:1,active:['agenda'],items:[],spaceId:'bravo'}),
   JSON.stringify({...backupA,items:[{...backupA.items[0],owner:'bravo'}]}),
   JSON.stringify({...backupA,items:[backupA.items[0],backupA.items[0]]}),
   JSON.stringify({...backupA,items:[item('bad','agenda','Date','2026-02-29')]}),
   JSON.stringify({...backupA,active:['tournee']}),
   JSON.stringify({...backupA,items:Array.from({length:301},(_,i)=>item(String(i),'courses','Fictif'))}),
   JSON.stringify({version:2,active:[],items:[]}),
   ' '.repeat(250001),
   '{"version":1,"active":[],"items":[],"__proto__":{"tenant":"bravo"}}'
  ];
  for(const backup of malformed)
   await rejected(service.run(A,{op:'import',expectedRevision:1,backup,replaceExisting:true}),'INVALID_BACKUP');
  await rejected(service.run(A,{op:'import',expectedRevision:1,backup:JSON.stringify(backupB),replaceExisting:'yes'}),'INVALID_REQUEST');
  await rejected(change(service,A,1,{kind:'add',tool:'agenda',title:'Impossible',date:'2026-02-30'}),'INVALID_REQUEST');
  assert.equal(validWorkspace({...backupA,items:new Array(1)}),false);
  assert.equal(validWorkspace({...backupA,active:new Array(1)}),false);
  assert.deepEqual(await read(service,A),{revision:1,exists:true,state:backupA});
 });
});
test('Deletion erases only contents of selected tenant and retains a tombstone; stale revisions cannot resurrect',async()=>{
 await fileFixture(async path=>{
  await close(async({service})=>{
   await restore(service,A,0,backupA);await restore(service,B,0,backupB);
   await rejected(service.run(A,{op:'delete',expectedRevision:1,confirmation:'yes'}),'CONFIRM_REQUIRED');
   await rejected(service.run(A,{op:'delete',expectedRevision:1,confirmation:'DELETE_WORKSPACE',spaceId:'bravo'}),'INVALID_REQUEST');
   const deleted=await service.run(A,{op:'delete',expectedRevision:1,confirmation:'DELETE_WORKSPACE'});
   assert.deepEqual(deleted,{revision:2,exists:false,state:null});
   await rejected(exp(service,A),'NOT_FOUND');
   assert.deepEqual(await read(service,B),{revision:1,exists:true,state:backupB});
   await rejected(change(service,A,1,{kind:'toggle',id:'same-id'}),'CONFLICT');
   await rejected(create(service,A,0),'CONFLICT');
   await rejected(restore(service,A,1,backupA,true),'CONFLICT');
   await rejected(change(service,A,2,{kind:'toggle',id:'same-id'}),'NOT_FOUND');
  },path);
  // Persisted logical contents: only the hashed tenant ID, revision and
  // nullable payload; actual physical data erasure is not claimed.
  const audit=new DatabaseSync(path);
  try{
   const rows=audit.prepare('SELECT tenant_key,revision,payload FROM workspaces ORDER BY revision').all();
   assert.equal(rows.length,2);assert.equal(rows[1].payload,null);assert.equal(rows[1].revision,2);
   assert.match(rows[1].tenant_key,/^[a-f0-9]{64}$/);assert.doesNotMatch(rows[1].tenant_key,/alpha|issuer/);
   assert.deepEqual(JSON.parse(rows[0].payload),backupB);
   assert.deepEqual(audit.prepare('PRAGMA table_info(workspaces)').all().map(row=>row.name),['tenant_key','revision','payload']);
  }finally{audit.close();}
  await close(async({service})=>{
   assert.deepEqual(await read(service,A),{revision:2,exists:false,state:null});
   assert.deepEqual(await read(service,B),{revision:1,exists:true,state:backupB});
   const reopened=await create(service,A,2);
   assert.equal(reopened.revision,3);assert.deepEqual(reopened.state,{version:1,active:[],items:[]});
   await rejected(restore(service,A,2,backupA,true),'CONFLICT');
   assert.equal((await read(service,A)).state.items.length,0);
  },path);
 });
});
test('Independent connections detect stale writes and preserve separate tenant revisions',async()=>{
 await fileFixture(async path=>{
  const one=harness(path),two=harness(path);
  try{
   await restore(one.service,A,0,backupA);await restore(one.service,B,0,backupB);
   assert.equal((await read(two.service,A)).revision,1);
   await change(one.service,A,1,{kind:'add',tool:'courses',title:'Premier fictif',date:''});
   await rejected(change(two.service,A,1,{kind:'add',tool:'courses',title:'Perdu fictif',date:''}),'CONFLICT');
   assert.equal((await read(two.service,A)).revision,2);
   await change(two.service,B,1,{kind:'add',tool:'courses',title:'Bravo indépendant fictif',date:''});
   assert.equal((await read(one.service,B)).revision,2);
   assert.equal((await read(one.service,A)).state.items.some(i=>i.title==='Perdu fictif'),false);
  }finally{one.store.close();two.store.close();}
 });
});
test('Two simultaneous workers using different SQLite connections: one wins the same revision, one conflicts',async()=>{
 await fileFixture(async path=>{
  await close(async({service})=>restore(service,A,0,backupA),path);
  const barrier=new SharedArrayBuffer(4),gate=new Int32Array(barrier);
  const workerCode=`
   const {parentPort,workerData}=require('node:worker_threads');
   (async()=>{
    const {openWorkspaceStore}=await import(workerData.storeUrl);
    const {createWorkspaceService}=await import(workerData.serviceUrl);
    const store=openWorkspaceStore(workerData.path);
    try{
     const service=createWorkspaceService({store,verifySession:async handle=>handle===workerData.session?workerData.claims:null});
     parentPort.postMessage({ready:true});
     Atomics.wait(new Int32Array(workerData.gate),0,0,10000);
     try{const r=await service.run(workerData.session,{op:'mutate',expectedRevision:1,change:{kind:'add',tool:'courses',title:workerData.title,date:''}});
      parentPort.postMessage({ok:true,revision:r.revision});}
     catch(e){parentPort.postMessage({ok:false,code:e.code});}
    }finally{store.close();}
   })().catch(e=>{parentPort.postMessage({fatal:String(e)});});
  `;
  let ready=0;
  const workers=[];
  const run=title=>new Promise((resolve,reject)=>{
   const w=new Worker(workerCode,{eval:true,workerData:{path,gate:barrier,session:A,claims:alpha,title,
    storeUrl:new URL('../product-lab/big-cthu/sqlite-store.mjs',import.meta.url).href,
    serviceUrl:new URL('../product-lab/big-cthu/workspace-service.mjs',import.meta.url).href}});
   workers.push(w);
   const timer=setTimeout(()=>reject(Error('Concurrent test timed out')),15000);
   w.on('message',message=>{
    if(message.ready){ready++;if(ready===2){Atomics.store(gate,0,1);Atomics.notify(gate,0,2);}}
    else{clearTimeout(timer);if(message.fatal)reject(Error(message.fatal));else resolve(message);}
   });
   w.on('error',err=>{clearTimeout(timer);reject(err);});
   w.on('exit',code=>{if(code!==0){clearTimeout(timer);reject(Error('Worker exited '+code));}});
  });
  let results;
  try{results=await Promise.all([run('Concurrent A fictif'),run('Concurrent B fictif')]);}
  finally{await Promise.all(workers.map(w=>w.terminate()));}
  assert.deepEqual(results.map(x=>x.ok?'OK':x.code).sort(),['CONFLICT','OK']);
  await close(async({service})=>{
   const actual=await read(service,A);
   assert.equal(actual.revision,2);
   assert.equal(actual.state.items.filter(i=>i.title.startsWith('Concurrent')).length,1);
   assert.equal(actual.state.items.length,backupA.items.length+1);
  },path);
 });
});
test('Prototype remains outside site assets, no fake authentication or transport bundled into preview',()=>{
 const js=readFileSync('public/big-cthu-decouverte/decouverte.js','utf8');
 const html=readFileSync('public/big-cthu-decouverte/index.html','utf8');
 assert.doesNotMatch(js+html,/product-lab|sqlite-store|workspace-service|test-opaque-session/);
 for(const name of ['schema.mjs','sqlite-store.mjs','workspace-service.mjs']){
  const src=readFileSync('product-lab/big-cthu/'+name,'utf8');
  assert.doesNotMatch(src,/test-opaque-session|createServer\(|listen\(|fetch\(|https?:\/\/|localStorage|process\.env/);
 }
 assert.equal(existsSync('public/product-lab'),false);
 if(existsSync('pages-dist'))assert.equal(existsSync('pages-dist/product-lab'),false);
});

test('Corrupt persisted payload is rejected, never reset or silently overwritten',async()=>{
 await fileFixture(async path=>{
  await close(({service})=>restore(service,A,0,backupA),path);
  const db=new DatabaseSync(path);
  try{db.prepare('UPDATE workspaces SET payload=?').run('{"version":1,"active":["agenda"],"items":[null]}');}
  finally{db.close();}
  await close(async({service})=>{
   await rejected(read(service,A),'CORRUPT_WORKSPACE');
   await rejected(restore(service,A,1,backupB,true),'CORRUPT_WORKSPACE');
   await rejected(service.run(A,{op:'delete',expectedRevision:1,confirmation:'DELETE_WORKSPACE'}),'CORRUPT_WORKSPACE');
  },path);
  const after=new DatabaseSync(path);
  try{
   const row=after.prepare('SELECT revision,payload FROM workspaces').get();
   assert.equal(row.revision,1);assert.equal(row.payload,'{"version":1,"active":["agenda"],"items":[null]}');
  }finally{after.close();}
 });
});
test('Capacity reached and failed mutations leave exact revision and payload',async()=>{
 await close(async({service})=>{
  const maximum={version:1,active:['courses'],items:Array.from({length:300},(_,i)=>item(String(i),'courses','É'.repeat(160)))};
  assert.equal((await restore(service,A,0,maximum)).state.items.length,300);
  await rejected(change(service,A,1,{kind:'add',tool:'courses',title:'Un article de trop',date:''}),'CAPACITY');
  assert.deepEqual(await read(service,A),{revision:1,exists:true,state:maximum});
  assert.deepEqual(JSON.parse((await exp(service,A)).backup),maximum);
 });
});
