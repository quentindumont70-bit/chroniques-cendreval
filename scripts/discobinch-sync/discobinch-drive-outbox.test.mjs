import test from 'node:test';
import assert from 'node:assert/strict';
import {fetchDiscobinchQueue,parseDiscobinchQueue} from './discobinch-drive-outbox.mjs';
const record={art:'Artiste fictif',alb:'Disque fictif',fmt:'Vinyle',an:'2026'};
const c={id:'fixture-1',op:'add-record',record};
const body=(commands=[c])=>JSON.stringify({schema:'discobinch-outbox-v1',commands});
test('un seul fichier, lecture seule et aucun jeton ni URL dans le résultat',async()=>{
 const accessToken='not-a-real-test-credential';
 const x=await fetchDiscobinchQueue({fileId:'fake-twelve-chars',accessToken,fetcher:async(url,options)=>{
  assert.equal(url,'https://www.googleapis.com/drive/v3/files/fake-twelve-chars?alt=media');
  assert.equal(options.headers.Authorization,'Bearer '+accessToken);
  assert.equal(options.credentials,'omit');assert.equal(options.method,'GET');assert.equal(options.redirect,'error');
  return {ok:true,status:200,text:async()=>body()};
 }});
 assert.deepEqual(x,[{id:c.id,record}]);assert.ok(!JSON.stringify(x).includes(accessToken));
});
test('droits insuffisants, IDs malformés et échecs de réseau ne donnent aucun import',async()=>{
 await assert.rejects(fetchDiscobinchQueue({fileId:'../../secret',accessToken:'not-a-real-test-credential',fetcher:()=>{throw Error('fetch non attendu')}}),/non reconnu/);
 await assert.rejects(fetchDiscobinchQueue({fileId:'fake-twelve-chars',accessToken:'not-a-real-test-credential',fetcher:async()=>({ok:false,status:403})}),/autorisé/);
});
test('refuse suppression, doublon de commande, photo privée et type inconnu',()=>{
 assert.throws(()=>parseDiscobinchQueue(body([{...c,op:'delete-record'}])));
 assert.throws(()=>parseDiscobinchQueue(body([c,c])));
 assert.throws(()=>parseDiscobinchQueue(body([{...c,record:{...record,cover:'https://example.com/private.jpg'}}])));
 assert.throws(()=>parseDiscobinchQueue(body([{...c,record:{...record,fmt:'Inconnu'}}])));
});
