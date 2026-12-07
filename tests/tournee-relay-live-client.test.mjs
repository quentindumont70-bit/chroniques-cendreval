import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createClient,createLiveClient,makeDevice} from '../big-cthu-beta/tournee-relay-client.js';

test('le client réel signe uniquement pour le canal réel sans transmettre de fiche',async()=>{
 const device=await makeDevice(), id='a'.repeat(32);
 const pub=await crypto.subtle.importKey('jwk',device.jwk,{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
 const requests=[];
 const transport=async(url,opt)=>{
  const raw=JSON.parse(opt.body);
  assert.equal(url.href,'https://relais.example.invalid/pull');assert.equal(opt.redirect,'error');
  assert.equal(opt.credentials,'omit');assert.equal(opt.cache,'no-store');
  assert.deepEqual(Object.keys(raw).sort(),['device','nonce','sig','ts']);requests.push(raw);
  return new Response(JSON.stringify({proposal:null}),{status:200});
 };
 assert.equal(await createLiveClient('https://relais.example.invalid/',transport).pull(id,device.privateKey),null);
 assert.equal(await createClient('https://relais.example.invalid/',transport).pull(id,device.privateKey),null);
 for(const [i,p] of requests.entries()){
  const body=scope=>new TextEncoder().encode(JSON.stringify([scope,id,p.nonce,p.ts]));
  const sig=Buffer.from(p.sig,'base64url'),alg={name:'ECDSA',hash:'SHA-256'};
  assert.equal(await crypto.subtle.verify(alg,pub,sig,body('big-cthu-tournee-live-pull-v1')),i===0);
  assert.equal(await crypto.subtle.verify(alg,pub,sig,body('big-cthu-tournee-pull-v1')),i===1);
 }
});
test('la version active épingle un canal réel uniquement',async()=>{
 const html=await readFile(new URL('../big-cthu-beta/tournee-complete.html',import.meta.url),'utf8');
 assert.match(html,/const TQ_LIVE_RELAY=Object.freeze\(\{"endpoint":"https:\/\/big-cthu-liaison-tournee\.[^"]+","key":\{/);
 assert.doesNotMatch(html,/LIVE_ADMIN_TOKEN|SIGNING_KEY_JWK/);
 assert.match(html,/TQ_LIVE_RELAY\?tqRelayLiveBlock\(\):tqRelayTestBlock\(\)/);
 assert.match(html,/function tqRelayLiveBlock\(\)\{\s*if\(!TQ_LIVE_RELAY\)return ''/);
 const source=await readFile(new URL('../big-cthu-beta/tournee-relay-live-ui.js',import.meta.url),'utf8');
 assert.match(source,/bc-tournee-relais-reception-reelle-v1/);
 assert.doesNotMatch(source,/relais-test-tournee\.quentin|bc-tournee-relais-reception-fictive-v1/);
});
