import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {once} from 'node:events';
import {createLabServer} from '../labs/kitchen-relay/relay-http.mjs';
test('authenticated loopback transport: publish, read, propose, refuse, revoke',async()=>{
 const deviceToken=randomBytes(32).toString('base64url'),assistantToken=randomBytes(32).toString('base64url');
 const server=createLabServer({deviceToken,assistantToken});server.listen(0,'127.0.0.1');await once(server,'listening');
 const base='http://127.0.0.1:'+server.address().port;
 const call=async(path,token,body,extra={})=>{const r=await fetch(base+path,{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{}),...extra},body:JSON.stringify(body)});return {code:r.status,data:await r.json()}};
 try{
  assert.equal((await call('/v1/read',null,{scope:'stock'})).code,401);
  assert.equal((await call('/v1/publish',assistantToken,{scope:'stock',expectedRevision:0})).code,403);
  assert.equal((await call('/v1/publish',deviceToken,{scope:'stock',expectedRevision:0,text:'private'})).code,400);
  assert.equal((await call('/v1/publish',deviceToken,{scope:'stock',expectedRevision:0},{Origin:'https://example.test'})).code,403);
  assert.equal((await call('/v1/publish',deviceToken,{scope:'stock',expectedRevision:0})).code,200);
  const report=await call('/v1/read',assistantToken,{scope:'stock'});assert.match(report.data.report.text,/DEMO FICTIVE KITCHEN/);
  const p=await call('/v1/propose',assistantToken,{kind:'courses',expectedRevision:report.data.revision});assert.equal(p.code,200);
  assert.equal((await call('/v1/ack',assistantToken,{id:p.data.proposal.id,decision:'accepted',expectedRevision:p.data.revision})).code,403);
  const a=await call('/v1/ack',deviceToken,{id:p.data.proposal.id,decision:'refused',expectedRevision:p.data.revision});assert.equal(a.data.proposal.state,'refused');
  assert.equal((await call('/v1/revoke',deviceToken,{expectedRevision:a.data.revision})).code,200);
  assert.equal((await call('/v1/read',assistantToken,{scope:'stock'})).code,401);
 }finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve))}
});
