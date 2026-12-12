import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { webcrypto as cryptoApi } from "node:crypto";
import { createGuestSqlStore } from "../src/tournee/guest-store-d1.mjs";
import { sealDay, openDay, randomToken } from "../src/tournee/guest-envelope.mjs";
import { createGuestRelay } from "../src/tournee/guest-relay.mjs";
const schema=readFileSync(new URL("../drizzle/0000_tournee_guest_invites.sql",import.meta.url),"utf8").replace("--> statement-breakpoint","");
const chart={date:"2026-12-14",version:1,stops:[{key:"1",name:"Seulement fictif"}]};
const demoPin="3174";
const wrap=db=>({prepare:sql=>({bind:(...args)=>({
  first:async()=>db.prepare(sql).get(...args)??null,
  run:async()=>({success:true,meta:{changes:Number(db.prepare(sql).run(...args).changes)}})
})})});
function options(){
  let now=Date.parse("2026-12-13T16:00:00Z");
  const pepper=cryptoApi.getRandomValues(new Uint8Array(32));
  return {core:{authorizeOwner:caller=>caller==="demo-owner"?"owner":null,pepper,clock:()=>now,cryptoApi},advance:ms=>now+=ms};
}
test("SQLite persistant : invitation et session survivent vraiment à la fermeture de la base",async()=>{
 const dir=mkdtempSync(join(tmpdir(),"tq-d1-"));const path=join(dir,"test.sqlite");let db;
 const {core}=options();
 try{
  db=new DatabaseSync(path);db.exec(schema);
  const id=randomToken(cryptoApi), pack=await sealDay(id,chart,cryptoApi);
  let relay=await createGuestRelay({...core,store:createGuestSqlStore(wrap(db),{cryptoApi})});
  assert.equal((await relay.create("demo-owner",{id,pin:demoPin,envelope:pack.envelope,expiresAt:core.clock()+10000})).ok,true);
  db.close();db=new DatabaseSync(path);
  relay=await createGuestRelay({...core,store:createGuestSqlStore(wrap(db),{cryptoApi})});
  const result=await relay.claim(id,demoPin);assert(result.ok);
  db.close();db=new DatabaseSync(path);
  relay=await createGuestRelay({...core,store:createGuestSqlStore(wrap(db),{cryptoApi})});
  assert.deepEqual(await openDay(id,pack.keyFragment,(await relay.read(id,result.lease)).envelope,cryptoApi),chart);
  assert.equal((await relay.revoke("demo-owner",id)).ok,true);
  assert.equal((await relay.read(id,result.lease)).ok,false);
 }finally{db?.close();rmSync(dir,{recursive:true,force:true})}
});
test("deux connexions à la même base : une seule ouverture simultanée est acceptée",async()=>{
 const dir=mkdtempSync(join(tmpdir(),"tq-d1-"));const path=join(dir,"test.sqlite");
 const a=new DatabaseSync(path), b=new DatabaseSync(path), {core}=options();
 try {
  a.exec(schema);
  const relays=await Promise.all([a,b].map(db=>createGuestRelay({...core,store:createGuestSqlStore(wrap(db),{cryptoApi})})));
  const id=randomToken(cryptoApi), pack=await sealDay(id,chart,cryptoApi);
  await relays[0].create("demo-owner",{id,pin:demoPin,envelope:pack.envelope,expiresAt:core.clock()+10000});
  const outcomes=await Promise.all(relays.map(r=>r.claim(id,demoPin)));
  assert.equal(outcomes.filter(r=>r.ok).length,1);
 }finally{a.close();b.close();rmSync(dir,{recursive:true,force:true})}
});
test("purge ciblée des seules invitations expirées, par lots limités",async()=>{
 const db=new DatabaseSync(":memory:");db.exec(schema);
 try{
  const {core,advance}=options(),store=createGuestSqlStore(wrap(db),{cryptoApi});
  const relay=await createGuestRelay({...core,store});
  async function add(ttl){const id=randomToken(cryptoApi),pack=await sealDay(id,chart,cryptoApi);await relay.create("demo-owner",{id,pin:demoPin,envelope:pack.envelope,expiresAt:core.clock()+ttl});return id}
  const good=await add(10000);await add(1);advance(2);
  assert.equal(await store.purgeExpired(core.clock()),1);
  assert.equal((await relay.claim(good,demoPin)).ok,true);
 }finally{db.close()}
});
