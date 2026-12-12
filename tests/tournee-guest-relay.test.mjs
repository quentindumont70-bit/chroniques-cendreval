import test from "node:test";
import assert from "node:assert/strict";
import {webcrypto as c} from "node:crypto";
import {sealDay,openDay,randomToken} from "../src/tournee/guest-envelope.mjs";
import {createGuestRelay} from "../src/tournee/guest-relay.mjs";
import {inviteFetch} from "../src/tournee/guest-http.mjs";
import {createGuestClient,parseGuestLink} from "../src/tournee/guest-client.mjs";
const PIN="4138";
const monday={date:"2026-12-14",version:1,stops:[{key:"1",name:"Personne fictive",access:"Entrée fictive"}]};
async function prepare() {
  let now=Date.parse("2026-12-13T16:00:00Z");
  const rows=new Map(), pending=new Map();
  const store={async atomic(id,update){
    const task=(pending.get(id)||Promise.resolve()).then(async()=>{
      const {next,result}=await update(rows.get(id)||null);
      if(next)rows.set(id,next);else rows.delete(id);
      return result;
    });
    pending.set(id,task.catch(()=>{}));return task;
  }};
  const relay=await createGuestRelay({store,authorizeOwner:caller=>({signed_owner:"one",other_owner:"two",test_owner_signed_12345:"one"})[caller]??null,
    pepper:c.getRandomValues(new Uint8Array(32)),clock:()=>now,cryptoApi:c});
  const id=randomToken(c), sealed=await sealDay(id,monday,c);
  return {relay,id,sealed,rows,input:{id,pin:PIN,envelope:sealed.envelope,expiresAt:now+24*60*60*1000},advance(ms){now+=ms}};
}
test("invitation sans compte invité, chiffrement et réouverture depuis la même session",async()=>{
 const {relay,id,input,sealed,rows}=await prepare();
 assert.equal((await relay.create(null,input)).ok,false);
 assert.equal((await relay.create("signed_owner",input)).ok,true);
 const stored=JSON.stringify(rows.get(id));assert(!stored.includes("Personne fictive"));assert(!stored.includes(sealed.keyFragment));
 assert.notEqual(rows.get(id).pinHash,PIN);assert.equal((await relay.read(id,randomToken(c))).ok,false);
 const {lease}=await relay.claim(id,PIN);
 assert.equal((await relay.claim(id,PIN)).ok,false);
 for(let i=0;i<2;i++){
  const result=await relay.read(id,lease);
  assert.deepEqual(await openDay(id,sealed.keyFragment,result.envelope,c),monday);
 }
 assert.equal(rows.get(id).pinHash,null);
});
test("deux ouvertures simultanées : une seule session reçoit la clé d’accès au relais",async()=>{
 const {relay,id,input}=await prepare();await relay.create("signed_owner",input);
 const a=await Promise.all([relay.claim(id,PIN),relay.claim(id,PIN)]);
 assert.equal(a.filter(x=>x.ok).length,1);
});
test("cinq mauvais codes bloquent la création d'une session",async()=>{
 const {relay,id,input}=await prepare();await relay.create("signed_owner",input);
 await Promise.all(Array.from({length:5},()=>relay.claim(id,"0101")));
 assert.equal((await relay.claim(id,PIN)).ok,false);
});
test("seul le titulaire révoque ; révocation retire l’enveloppe",async()=>{
 const {relay,id,input,rows}=await prepare();await relay.create("signed_owner",input);
 const {lease}=await relay.claim(id,PIN);
 assert.equal((await relay.revoke("other_owner",id)).ok,false);
 assert.equal((await relay.read(id,lease)).ok,true);
 assert.equal((await relay.revoke("signed_owner",id)).ok,true);
 assert.equal((await relay.read(id,lease)).ok,false);
 assert.equal(rows.has(id),false);
});
test("l’expiration s’applique après première ouverture",async()=>{
 const {relay,id,input,advance}=await prepare();await relay.create("signed_owner",input);
 const {lease}=await relay.claim(id,PIN);
 advance(24*60*60*1000);assert.equal((await relay.read(id,lease)).ok,false);
});
test("jour unique et champs attendus : pas de registre complet ni de soins",async()=>{
 await assert.rejects(sealDay(randomToken(c),{...monday,vault:[]},c),/Passation invalide/);
 await assert.rejects(sealDay(randomToken(c),{...monday,stops:[{...monday.stops[0],soins:"fictif"}]},c),/Fiche invitée invalide/);
});
test("la mauvaise clé, une autre invitation ou un texte modifié ne déchiffrent pas",async()=>{
 const {id,sealed}=await prepare();
 await assert.rejects(openDay(id,randomToken(c),sealed.envelope,c));
 await assert.rejects(openDay(randomToken(c),sealed.keyFragment,sealed.envelope,c));
 const cipher=sealed.envelope.cipher.replace(/^./,s=>s==="A"?"B":"A");
 await assert.rejects(openDay(id,sealed.keyFragment,{...sealed.envelope,cipher},c));
});

test("entrée HTTP sans compte Julie, aucun jeton dans le lien serveur et aucune mise en cache",async()=>{
 const {relay,id,input,sealed}=await prepare();
 const owner="https://owner.example",guest="https://guest.example",auth="test_owner_signed_12345";
 const call=inviteFetch({relay,guestOrigin:guest,ownerOrigin:owner});
 const post=(op,body,origin,token)=>call(new Request((op==="revoke"||op==="create"?owner:guest)+"/api/tournee-invite/"+op,{method:"POST",
   headers:{"content-type":"application/json",origin,...(token?{authorization:"Bearer "+token}:{})},body:JSON.stringify(body)}));
 assert.equal((await post("create",input,owner,auth)).status,200);
 assert.equal((await post("claim",{id,pin:PIN},"https://other.example")).status,403);
 assert.equal((await post("read",{id},guest)).status,403);
 const {lease}=await (await post("claim",{id,pin:PIN},guest)).json();
 const opened=await post("read",{id},guest,lease);
 assert.match(opened.headers.get("Cache-Control"),/no-store/);
 assert.deepEqual(await openDay(id,sealed.keyFragment,(await opened.json()).envelope,c),monday);
 assert.equal((await post("revoke",{id},owner,auth)).status,200);
 assert.equal((await post("read",{id},guest,lease)).status,403);
});

test("deux clients : lien créé côté titulaire, ouverture côté invité et retrait, sans transmettre la clé",async()=>{
 const {relay}=await prepare();
 const owner="https://owner.example", guest="https://guest.example",auth="test_owner_signed_12345";
 const adapter=inviteFetch({relay,guestOrigin:guest,ownerOrigin:owner});
 const requests=[];
 const Browser=origin=>createGuestClient({origin,cryptoApi:c,fetcher:(url,opts)=>{
   requests.push({url:url.href,options:opts});
   return adapter(new Request(url,{...opts,headers:{...opts.headers,origin}}));
 }});
 const A=Browser(owner), B=Browser(guest);
 const {id,link}=await A.makeInvite(monday,{pin:PIN,expiresAt:Date.parse("2026-12-14T16:00:00Z"),ownerToken:auth,guestOrigin:guest});
 assert.equal(new URL(link).search,"");
 const parsed=parseGuestLink(link,guest);
 assert.equal(parsed.id,id);
 assert.throws(()=>parseGuestLink(link,"https://other.example"));
 const lease=await B.claim(id,PIN);
 assert.deepEqual(await B.read(parsed,lease),monday);
 assert.deepEqual(await B.read(parsed,lease),monday);
 assert(!JSON.stringify(requests).includes(parsed.keyFragment));
 assert(requests.every(x=>!new URL(x.url).hash&&!new URL(x.url).search));
 await A.revoke(id,auth);
 await assert.rejects(B.read(parsed,lease),/indisponible/);
});
