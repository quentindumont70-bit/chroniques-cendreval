import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {readPortable,validWorkspace,MAX_BACKUP_BYTES} from '../product-lab/big-cthu/schema.mjs';
import {startHttpFixture,A,A2,B} from './fixtures/big-cthu-http-bench.mjs';
import {SESSION_COOKIE,MAX_BODY_BYTES} from '../product-lab/big-cthu/http-adapter.mjs';

const frontend={exports:{}};
new Function('module',readFileSync('public/big-cthu-decouverte/decouverte.js','utf8'))(frontend);
const item=(id,tool='maison',done=false,title='Dossier fictif')=>({id,tool,title,date:'',done});
const f={taskId:'dossier',action:{title:'Préparer une pièce fictive',done:false},replies:[
 {id:'rep-a',label:'Réponse fictive A',receivedAt:'',remindedAt:''},
 {id:'rep-b',label:'Réponse fictive B',receivedAt:'',remindedAt:''}]};
const v1={version:1,active:['maison','courses'],items:[item('dossier'),item('courses','courses')]};
const v3={...v1,version:2,followups:[f]};
const copy=x=>structuredClone(x);
function variant(fn){const v=copy(v3);fn(v);return v;}
test('V3 portable validity equals current preview on malformed, hidden, complete and legacy examples',()=>{
 const examples=[
  v1,v3,variant(s=>s.active=['courses']),variant(s=>s.followups=[]),
  variant(s=>{s.items[0].done=true;s.followups[0].action.done=true;for(const r of s.followups[0].replies)r.receivedAt='2026-12-24';}),
  variant(s=>s.items[0].done=true),
  variant(s=>s.followups[0].taskId='absent'),
  variant(s=>s.followups[0].taskId='courses'),
  variant(s=>s.followups.push(copy(f))),
  variant(s=>s.followups[0].replies[1].id='rep-a'),
  variant(s=>s.followups[0].replies[1].label='réponse fictive a'),
  variant(s=>s.followups[0].replies[0].receivedAt='2026-02-29'),
  variant(s=>s.followups[0].replies[0].owner='secret'),
  variant(s=>s.followups[0].replies=[]),
  variant(s=>s.followups[0].replies.push({id:'c',label:'C',receivedAt:'',remindedAt:''})),
  variant(s=>s.followups[0].action.title=' '),
  variant(s=>s.followups[0].action.done='true'),
  variant(s=>s.version=1),
  variant(s=>s.followups[0].replies[0].label='<img src=x onerror=alert(1)>')
 ];
 for(const s of examples){
  assert.equal(validWorkspace(s),frontend.exports.validState(s),JSON.stringify(s));
  if(validWorkspace(s))assert.deepEqual(readPortable(JSON.stringify(s)),frontend.exports.decode(JSON.stringify(s)));
  else assert.throws(()=>readPortable(JSON.stringify(s)),e=>e.code==='INVALID_BACKUP');
 }
});
async function withFixture(fn){const f=await startHttpFixture();try{await fn(f)}finally{await f.close();}}
async function api(f,handle,body,path='/api/me/workspace'){
 const headers={Cookie:SESSION_COOKIE+'='+handle};
 if(body){headers.Origin=f.base;headers['Content-Type']='application/json';}
 const r=await fetch(f.base+path,{method:body?'POST':'GET',headers,body:body?JSON.stringify(body):undefined});
 return {status:r.status,payload:await r.json()};
}
const ok=r=>{assert.equal(r.status,200,JSON.stringify(r));return r.payload;};
const reject=(r,status,code)=>{assert.equal(r.status,status,JSON.stringify(r));assert.equal(r.payload.error.code,code);};
const restore=(f,h,rev,s,replaceExisting=false)=>api(f,h,{op:'import',expectedRevision:rev,backup:JSON.stringify(s),replaceExisting});
const mutate=(f,h,rev,change)=>api(f,h,{op:'mutate',expectedRevision:rev,change});
test('V3 actual HTTP: two devices with exact independent replies, stale write blocked, different identity stays untouched',()=>withFixture(async bench=>{
 const other=variant(s=>{s.items[0].title='Autre dossier fictif';s.followups[0].replies[0].label='Autre personne fictive';});
 assert.deepEqual(ok(await restore(bench,A,0,v3)).state,v3);
 assert.deepEqual(ok(await restore(bench,B,0,other)).state,other);
 assert.deepEqual(ok(await api(bench,A2)).state,v3);
 reject(await mutate(bench,A,1,{kind:'toggle',id:'dossier'}),400,'INVALID_REQUEST');
 reject(await mutate(bench,A,1,{kind:'follow-receive',id:'dossier',replyId:'bravo',date:'2026-12-24'}),404,'NOT_FOUND');
 reject(await mutate(bench,A,1,{kind:'follow-remind',id:'dossier',replyId:'rep-a',date:'2026-02-29'}),400,'INVALID_REQUEST');
 reject(await mutate(bench,A,1,{kind:'follow-action',id:'dossier',done:true,tenant:'bravo'}),400,'INVALID_REQUEST');
 const done=ok(await mutate(bench,A,1,{kind:'follow-action',id:'dossier',done:true}));
 assert.deepEqual(done.state,frontend.exports.update(v3,{kind:'follow-action',id:'dossier'}));
 reject(await mutate(bench,A2,1,{kind:'follow-receive',id:'dossier',replyId:'rep-b',date:'2026-12-24'}),409,'CONFLICT');
 assert.deepEqual(ok(await api(bench,A2)),done);
 const remind=ok(await mutate(bench,A2,2,{kind:'follow-remind',id:'dossier',replyId:'rep-a',date:'2026-12-24'}));
 const receiveB=ok(await mutate(bench,A,3,{kind:'follow-receive',id:'dossier',replyId:'rep-b',date:'2026-12-24'}));
 assert.deepEqual(receiveB.state,frontend.exports.update(remind.state,{kind:'follow-receive',id:'dossier',replyId:'rep-b',date:'2026-12-24'}));
 assert.equal(receiveB.state.followups[0].replies[0].remindedAt,'2026-12-24');
 assert.equal(receiveB.state.followups[0].replies[0].receivedAt,'');
 reject(await mutate(bench,A,4,{kind:'toggle',id:'dossier'}),400,'INVALID_REQUEST');
 reject(await mutate(bench,A,4,{kind:'follow-remind',id:'dossier',replyId:'rep-b',date:'2026-12-24'}),400,'INVALID_REQUEST');
 const receiveA=ok(await mutate(bench,A2,4,{kind:'follow-receive',id:'dossier',replyId:'rep-a',date:'2026-12-25'}));
 const closed=ok(await mutate(bench,A,5,{kind:'toggle',id:'dossier'}));
 assert.deepEqual(closed.state,frontend.exports.update(receiveA.state,{kind:'toggle',id:'dossier'}));
 reject(await mutate(bench,A,6,{kind:'follow-reopen',id:'dossier',replyId:'rep-a'}),400,'INVALID_REQUEST');
 assert.equal(ok(await mutate(bench,A,6,{kind:'toggle',id:'dossier'})).revision,7);
 const reopened=ok(await mutate(bench,A2,7,{kind:'follow-reopen',id:'dossier',replyId:'rep-b'}));
 assert.equal(reopened.state.followups[0].replies[0].receivedAt,'2026-12-25');
 assert.equal(reopened.state.followups[0].replies[1].receivedAt,'');
 const hidden=ok(await mutate(bench,A,8,{kind:'activate',active:['courses']}));
 reject(await mutate(bench,A2,9,{kind:'follow-action',id:'dossier',done:false}),404,'NOT_FOUND');
 assert.deepEqual(hidden.state.followups,reopened.state.followups);
 const returned=ok(await mutate(bench,A2,9,{kind:'activate',active:v3.active}));
 assert.deepEqual(returned.state,reopened.state);
 assert.deepEqual(frontend.exports.decode(ok(await api(bench,A2,undefined,'/api/me/workspace/export')).backup),reopened.state);
 assert.deepEqual(ok(await api(bench,B)).state,other);
 reject(await restore(bench,A,10,v1),409,'REPLACE_REQUIRED');
 assert.deepEqual(ok(await api(bench,A)).state,reopened.state);
}));
test('V1 creates V3 only when tracking; generated reply identifiers, explicit removal confirmations and no orphan state',()=>withFixture(async bench=>{
 ok(await restore(bench,A,0,v1));
 reject(await mutate(bench,A,1,{kind:'track',id:'dossier',actionTitle:'Pièce fictive',replyLabels:['Deux','deux']}),400,'INVALID_REQUEST');
 reject(await mutate(bench,A,1,{kind:'track',id:'courses',actionTitle:'Pièce fictive',replyLabels:['Une']}),400,'INVALID_REQUEST');
 reject(await mutate(bench,A,1,{kind:'track',id:'dossier',actionTitle:'Pièce fictive',replyLabels:['Une'],replyId:'supplied'}),400,'INVALID_REQUEST');
 const track={kind:'track',id:'dossier',actionTitle:'Pièce fictive',replyLabels:['Une','Deux']};
 const created=ok(await mutate(bench,A,1,track));
 assert.equal(created.state.version,2);assert.deepEqual(created.state.items,v1.items);
 for(const r of created.state.followups[0].replies)assert.match(r.id,/^[a-f0-9-]{36}$/);
 reject(await mutate(bench,A,2,track),400,'INVALID_REQUEST');
 reject(await mutate(bench,A,2,{kind:'remove',id:'dossier'}),400,'CONFIRM_REQUIRED');
 reject(await mutate(bench,A,2,{kind:'untrack',id:'dossier',confirmation:'yes'}),400,'CONFIRM_REQUIRED');
 const untracked=ok(await mutate(bench,A,2,{kind:'untrack',id:'dossier',confirmation:'UNTRACK_FOLLOWUP'}));
 assert.deepEqual(untracked.state.items,v1.items);assert.deepEqual(untracked.state.followups,[]);
 ok(await mutate(bench,A,3,track));
 const removed=ok(await mutate(bench,A,4,{kind:'remove',id:'dossier',confirmation:'REMOVE_TRACKED_TASK'}));
 assert.deepEqual(removed.state.items,[v1.items[1]]);assert.deepEqual(removed.state.followups,[]);
}));
test('Portable limit matches preview and HTTP envelope accepts large valid escaped JSON while rejecting oversize',()=>withFixture(async bench=>{
 const large={version:1,active:['courses'],items:Array.from({length:300},(_,i)=>item('i-'+i,'courses',false,'\\'.repeat(160)))};
 const canonical=JSON.stringify(large);
 const target=MAX_BACKUP_BYTES-Buffer.byteLength(canonical);
 const padded=canonical+' '.repeat(target);
 assert.equal(Buffer.byteLength(padded),MAX_BACKUP_BYTES);
 assert.deepEqual(frontend.exports.decode(padded),large);
 const command={op:'import',expectedRevision:0,backup:padded,replaceExisting:false};assert.ok(Buffer.byteLength(JSON.stringify(command))<MAX_BODY_BYTES);
 assert.deepEqual(ok(await api(bench,A,command)).state,large);
 reject(await api(bench,A,{...command,expectedRevision:1,replaceExisting:true,backup:padded+' '}),400,'INVALID_BACKUP');
 assert.deepEqual(ok(await api(bench,A)).state,large);
}));
