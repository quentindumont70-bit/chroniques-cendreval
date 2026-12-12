import test from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {readFileSync} from "node:fs";
import {webcrypto as c} from "node:crypto";
import {once} from "node:events";
import {makePassationServer} from "../src/tournee/guest-server.mjs";
import {randomToken} from "../src/tournee/guest-envelope.mjs";
import {createGuestClient,parseGuestLink} from "../src/tournee/guest-client.mjs";
const sql=readFileSync(new URL("../drizzle/0000_tournee_guest_invites.sql",import.meta.url),"utf8").replace("--> statement-breakpoint","");
test("serveur réel sur boucle locale : écran HTML, lien, code, fiche et coupure",async()=>{
 const origin="https://passation.example", db=new DatabaseSync(":memory:");db.exec(sql);
 const owner=randomToken(c), pin="4731";
 const app=await makePassationServer({origin,rawOwnerToken:owner,rawPepper:randomToken(c),db});
 app.listen(0,"127.0.0.1");await once(app,"listening");
 const local="http://127.0.0.1:"+app.address().port;
 try{
  const http=(url,options)=>fetch(local+url.pathname,{...options,headers:{...options?.headers,Origin:origin}});
  const a=createGuestClient({origin,cryptoApi:c,fetcher:http}), b=createGuestClient({origin,cryptoApi:c,fetcher:http});
  const html=await fetch(local+"/passation/");
  assert.match(await html.text(),/Code à quatre chiffres/);
  assert.match(html.headers.get("Cache-Control"),/no-store/);
  assert.equal((await fetch(local+"/passation/guest-server.mjs")).status,404);
  const day={version:1,date:"2026-12-14",stops:[{key:"1",name:"Exemple fictif"}]};
  const {id,link}=await a.makeInvite(day,{pin,expiresAt:Date.now()+60_000,ownerToken:owner});
  const parsed=parseGuestLink(link,origin);
  const lease=await b.claim(id,pin);
  assert.deepEqual(await b.read(parsed,lease),day);
  await a.revoke(id,owner);
  await assert.rejects(b.read(parsed,lease));
 }finally{app.closeAllConnections();await new Promise(r=>app.close(r));db.close()}
});
