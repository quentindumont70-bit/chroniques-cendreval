import test from 'node:test';
import assert from 'node:assert/strict';
import {request as rawRequest} from 'node:http';
import {existsSync,readFileSync} from 'node:fs';
import {startHttpFixture,A,A2,B} from './fixtures/big-cthu-http-bench.mjs';
import {createWorkspaceHttpHandler,MAX_BODY_BYTES,SESSION_COOKIE} from '../product-lab/big-cthu/http-adapter.mjs';

const API='/api/me/workspace',EXPORT=API+'/export';
const cookie=handle=>SESSION_COOKIE+'='+handle;
const withFixture=async fn=>{const f=await startHttpFixture();try{return await fn(f);}finally{await f.close();}};
async function call(f,handle,path=API,{method='GET',body,headers={},origin=f.base}={}){
 const h={};
 if(handle)h.Cookie=cookie(handle);
 if(method==='POST'){if(origin!==null)h.Origin=origin;h['Content-Type']='application/json';}
 Object.assign(h,headers);
 const res=await fetch(f.base+path,{method,headers:h,body:body===undefined?undefined:typeof body==='string'||Buffer.isBuffer(body)?body:JSON.stringify(body)});
 const text=await res.text();
 return {status:res.status,body:JSON.parse(text),headers:res.headers,text};
}
const post=(f,h,body,options={})=>call(f,h,API,{method:'POST',body,...options});
const item=(id,tool,title,date='',done=false)=>({id,tool,title,date,done});
const backupA={version:1,active:['agenda','courses','maison'],items:[
 item('a-event','agenda','Rendez-vous Alpha fictif','2026-03-29'),item('a-only','courses','Pomme Alpha fictive'),item('same','maison','Balcon Alpha fictif','2026-03-28',true)
]};
const backupB={version:1,active:['courses'],items:[item('b-only','courses','Poire Bravo fictive'),item('same','courses','Riz Bravo fictif')]};
const read=(f,h)=>call(f,h);
const restore=(f,h,revision,state,replaceExisting=false)=>post(f,h,{op:'import',expectedRevision:revision,backup:JSON.stringify(state),replaceExisting});
const mutate=(f,h,revision,change)=>post(f,h,{op:'mutate',expectedRevision:revision,change});
function error(res,status,code){
 assert.equal(res.status,status);assert.equal(res.body.error.code,code);
 assert.deepEqual(Object.keys(res.body),['error']);assert.deepEqual(Object.keys(res.body.error),['code','message']);
 assert.doesNotMatch(res.text,/fixture-http|opaque-alpha|opaque-bravo|SQLite|SELECT|tenant_key|stack/i);
 assert.equal(res.headers.get('cache-control'),'no-store, private');assert.equal(res.headers.get('access-control-allow-origin'),null);
}
function ok(res,status=200){
 assert.equal(res.status,status);assert.equal(res.headers.get('content-type'),'application/json; charset=utf-8');
 assert.equal(res.headers.get('cache-control'),'no-store, private');
 assert.equal(res.headers.get('x-content-type-options'),'nosniff');
 assert.equal(res.headers.get('cross-origin-resource-policy'),'same-origin');
 assert.equal(res.headers.get('access-control-allow-origin'),null);assert.equal(res.headers.get('set-cookie'),null);
 return res.body;
}
async function raw(f,path,{method='GET',headers={},chunks=[]}={}){
 return new Promise((resolve,reject)=>{
  const req=rawRequest(f.base+path,{method,headers},res=>{
   const body=[];res.on('data',x=>body.push(x));res.on('end',()=>{
    const text=Buffer.concat(body).toString('utf8');
    resolve({status:res.statusCode,body:JSON.parse(text),text,headers:new Headers(res.headers)});
   });
  });req.on('error',reject);for(const chunk of chunks)req.write(chunk);req.end();
 });
}

test('Loopback-only factory: no public origin, no hidden login or listener in production lab',()=>{
 const service={run:async()=>({})};
 for(const origin of ['https://example.invalid','http://192.0.2.1:8080','http://127.0.0.1:8000/path','http://127.0.0.1','http://127.0.0.1:8000/','http://user@127.0.0.1:8000'])
  assert.throws(()=>createWorkspaceHttpHandler({service,origin}));
 assert.throws(()=>createWorkspaceHttpHandler({origin:'http://127.0.0.1:8000'}));
 assert.equal(typeof createWorkspaceHttpHandler({service,origin:'http://127.0.0.1:8000'}),'function');
 assert.equal(typeof createWorkspaceHttpHandler({service,origin:'https://127.0.0.1:8000'}),'function');
 const src=readFileSync('product-lab/big-cthu/http-adapter.mjs','utf8');
 assert.doesNotMatch(src,/createServer\(|\.listen\(|fixture-http|Set-Cookie/);
 const staticJs=readFileSync('public/big-cthu-decouverte/decouverte.js','utf8');
 assert.doesNotMatch(staticJs,/\/api\/me\/workspace|http-adapter|fixture-http/);
 assert.equal(existsSync('public/product-lab'),false);
 if(existsSync('pages-dist'))assert.equal(existsSync('pages-dist/product-lab'),false);
});
test('Actual HTTP: two fictional identities, same identity on second device, restore/export and IDs isolated',async()=>{
 await withFixture(async f=>{
  assert.deepEqual(ok(await read(f,A)),{revision:0,exists:false,state:null});
  assert.deepEqual(ok(await read(f,B)),{revision:0,exists:false,state:null});
  assert.deepEqual(ok(await post(f,A,{op:'create',expectedRevision:0}),201).state,{version:1,active:[],items:[]});
  assert.deepEqual(ok(await restore(f,A,1,backupA)).state,backupA);
  assert.deepEqual(ok(await restore(f,B,0,backupB)).state,backupB);
  assert.deepEqual(ok(await read(f,A2)).state,backupA);
  assert.deepEqual(JSON.parse(ok(await call(f,A,EXPORT)).backup),backupA);
  assert.deepEqual(JSON.parse(ok(await call(f,B,EXPORT)).backup),backupB);
  error(await post(f,A,{op:'mutate',expectedRevision:2,spaceId:'bravo',change:{kind:'toggle',id:'same'}}),400,'INVALID_REQUEST');
  error(await mutate(f,A,2,{kind:'toggle',id:'b-only'}),404,'NOT_FOUND');
  error(await mutate(f,A,2,{kind:'add',id:'b-only',tool:'courses',title:'Intrusion',date:''}),400,'INVALID_REQUEST');
  error(await mutate(f,B,1,{kind:'remove',id:'a-only'}),404,'NOT_FOUND');
  error(await call(f,A,API+'?spaceId=bravo'),400,'INVALID_REQUEST');
  error(await call(f,A,API+'/bravo'),404,'NOT_FOUND');
  const edited=ok(await mutate(f,A,2,{kind:'toggle',id:'same'}));
  assert.equal(edited.state.items.find(x=>x.id==='same').done,false);
  assert.deepEqual(ok(await read(f,B)),{revision:1,exists:true,state:backupB});
  const hidden=ok(await mutate(f,A,3,{kind:'activate',active:['agenda']}));
  assert.equal(hidden.state.items.length,3);assert.equal(hidden.state.active.length,1);
  assert.equal(JSON.parse(ok(await call(f,A,EXPORT)).backup).items.length,3);
  assert.deepEqual(ok(await read(f,A2)).state,hidden.state);
 });
});
test('Opaque cookie only, revocation server side, no identity/header/query fallbacks',async()=>{
 await withFixture(async f=>{
  await restore(f,A,0,backupA);await restore(f,B,0,backupB);
  for(const handle of [undefined,'guessed-no-real-session-1234','invalid'])error(await read(f,handle),401,'AUTH_REQUIRED');
  error(await call(f,null,API,{headers:{Authorization:'Bearer '+A}}),401,'AUTH_REQUIRED');
  error(await call(f,A,API,{headers:{Authorization:'Bearer '+B}}),401,'AUTH_REQUIRED');
  error(await call(f,null,API,{headers:{'X-User-Id':'alpha','X-Tenant-Id':'alpha'}}),401,'AUTH_REQUIRED');
  error(await call(f,null,API,{headers:{Cookie:cookie(A)+'; '+cookie(B)}}),401,'AUTH_REQUIRED');
  error(await call(f,null,API,{headers:{Cookie:'other='+A}}),401,'AUTH_REQUIRED');
  const a=ok(await call(f,null,API,{headers:{Cookie:'unrelated=123; '+cookie(A)+'; another=true'}}));
  assert.deepEqual(a.state,backupA);
  f.revoke(A);
  error(await read(f,A),401,'AUTH_REQUIRED');
  error(await call(f,A,EXPORT),401,'AUTH_REQUIRED');
  error(await mutate(f,A,1,{kind:'toggle',id:'a-only'}),401,'AUTH_REQUIRED');
  assert.deepEqual(ok(await read(f,A2)).state,backupA);
  assert.deepEqual(ok(await read(f,B)).state,backupB);
 });
});
test('Reject cross-origin, same-site-other-origin, preflight, missing write Origin and Host spoof',async()=>{
 await withFixture(async f=>{
  await restore(f,A,0,backupA);
  const command={op:'mutate',expectedRevision:1,change:{kind:'toggle',id:'a-only'}};
  for(const origin of [f.otherBase,'https://foreign.invalid','null',null])
   error(await post(f,A,command,{origin}),403,'FORBIDDEN_ORIGIN');
  error(await call(f,A,API,{headers:{Origin:f.otherBase}}),403,'FORBIDDEN_ORIGIN');
  error(await call(f,A,EXPORT,{headers:{'Sec-Fetch-Site':'cross-site'}}),403,'FORBIDDEN_ORIGIN');
  error(await post(f,A,command,{headers:{'Sec-Fetch-Site':'same-site'}}),403,'FORBIDDEN_ORIGIN');
  error(await call(f,A,API,{method:'OPTIONS',headers:{Origin:f.otherBase,'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'content-type'}}),403,'FORBIDDEN_ORIGIN');
  const spoofed=await raw(f,API,{headers:{Host:'foreign.invalid',Cookie:cookie(A),'X-Forwarded-Host':new URL(f.base).host}});
  error(spoofed,403,'INVALID_HOST');
  // Caller-provided forwarding headers cannot select another tenant or origin.
  assert.deepEqual(ok(await call(f,A,API,{headers:{'X-Forwarded-Host':'foreign.invalid','X-Tenant-Id':'bravo'}})).state,backupA);
  const method=await call(f,A,EXPORT,{method:'POST',body:command});
  error(method,405,'METHOD_NOT_ALLOWED');assert.equal(method.headers.get('allow'),'GET');
  error(await call(f,A,API,{method:'POST',body:{op:'read'}}),400,'INVALID_REQUEST');
  assert.deepEqual(ok(await read(f,A)),{revision:1,exists:true,state:backupA});
 });
});
test('Actual HTTP optimistic concurrency: one write succeeds; stale conflict is recoverable and deletion scoped',async()=>{
 await withFixture(async f=>{
  await restore(f,A,0,backupA);await restore(f,B,0,backupB);
  const [one,two]=await Promise.all([
   mutate(f,A,1,{kind:'add',tool:'courses',title:'Concurrent un fictif',date:''}),
   mutate(f,A2,1,{kind:'add',tool:'courses',title:'Concurrent deux fictif',date:''})
  ]);
  assert.deepEqual([one.status,two.status].sort(),[200,409]);
  error(one.status===409?one:two,409,'CONFLICT');
  const actual=ok(await read(f,A));assert.equal(actual.revision,2);
  assert.equal(actual.state.items.filter(i=>i.title.startsWith('Concurrent')).length,1);
  const retry=ok(await mutate(f,A2,2,{kind:'add',tool:'courses',title:'Reprise explicite fictive',date:''}));
  assert.equal(retry.revision,3);assert.equal(retry.state.items.length,5);
  error(await restore(f,A,3,backupB),409,'REPLACE_REQUIRED');
  error(await post(f,A,{op:'delete',expectedRevision:3,confirmation:'yes'}),400,'CONFIRM_REQUIRED');
  const cleared=ok(await post(f,A,{op:'delete',expectedRevision:3,confirmation:'DELETE_WORKSPACE'}));
  assert.deepEqual(cleared,{revision:4,exists:false,state:null});
  error(await call(f,A2,EXPORT),404,'NOT_FOUND');
  error(await restore(f,A2,3,backupA,true),409,'CONFLICT');
  assert.deepEqual(ok(await read(f,B)),{revision:1,exists:true,state:backupB});
  const reopened=ok(await post(f,A2,{op:'create',expectedRevision:4}),201);
  assert.deepEqual(reopened,{revision:5,exists:true,state:{version:1,active:[],items:[]}});
 });
});
test('JSON body validation: media, malformed bytes, large declared and chunked data, no mutation',async()=>{
 await withFixture(async f=>{
  await restore(f,A,0,backupA);
  error(await post(f,A,'{invalid'),400,'INVALID_REQUEST');
  error(await post(f,A,'[]'),400,'INVALID_REQUEST');
  error(await post(f,A,'true'),400,'INVALID_REQUEST');
  error(await post(f,A,Buffer.from([0xff,0xff])),400,'INVALID_REQUEST');
  error(await post(f,A,'{"op":"mutate","__proto__":{"tenant":"bravo"},"expectedRevision":1,"change":{"kind":"toggle","id":"a-only"}}'),400,'INVALID_REQUEST');
  error(await post(f,A,'{}',{headers:{'Content-Type':'text/plain'}}),415,'UNSUPPORTED_MEDIA');
  error(await post(f,A,'{}',{headers:{'Content-Encoding':'gzip'}}),415,'UNSUPPORTED_MEDIA');
  error(await post(f,A,' '.repeat(MAX_BODY_BYTES+1)),413,'PAYLOAD_TOO_LARGE');
  const chunked=await raw(f,API,{method:'POST',headers:{Origin:f.base,Cookie:cookie(A),'Content-Type':'application/json','Transfer-Encoding':'chunked'},chunks:[Buffer.alloc(MAX_BODY_BYTES,32),Buffer.from('x')]});
  error(chunked,413,'PAYLOAD_TOO_LARGE');
  const wrongCharset=await post(f,A,'{}',{headers:{'Content-Type':'application/json; charset=iso-8859-1'}});
  error(wrongCharset,415,'UNSUPPORTED_MEDIA');
  assert.deepEqual(ok(await read(f,A)),{revision:1,exists:true,state:backupA});
 });
});
test('Unexpected server error produces redacted response, never SQL or exception details',async()=>{
 const f=await startHttpFixture({overrideService:{run:async()=>{throw Error('SQL SELECT tenant_key secret-token private stack');}}});
 try{
  const res=await read(f,A);error(res,500,'INTERNAL_ERROR');
  assert.doesNotMatch(res.text,/secret-token|private stack/);
 }finally{await f.close();}
});
