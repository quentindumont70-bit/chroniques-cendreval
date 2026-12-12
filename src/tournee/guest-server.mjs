// Reference deployment for a dedicated HTTPS origin. Listen on loopback only.
// The outer TLS proxy must not log Authorization, request bodies, or fragments.
import {createServer} from "node:http";
import {timingSafeEqual,webcrypto} from "node:crypto";
import {readFile} from "node:fs/promises";
import {Readable} from "node:stream";
import {createGuestRelay} from "./guest-relay.mjs";
import {createGuestSqlStore} from "./guest-store-d1.mjs";
import {inviteFetch} from "./guest-http.mjs";
import {fromB64,TOKEN} from "./guest-envelope.mjs";
const NO_STORE={"Cache-Control":"no-store, private","Referrer-Policy":"no-referrer","X-Content-Type-Options":"nosniff","X-Frame-Options":"DENY"};
const assets=Object.freeze({
  "/passation/":["guest.html","text/html; charset=utf-8"],
  "/passation/guest-screen.mjs":["guest-screen.mjs","text/javascript; charset=utf-8"],
  "/passation/guest-client.mjs":["guest-client.mjs","text/javascript; charset=utf-8"],
  "/passation/guest-envelope.mjs":["guest-envelope.mjs","text/javascript; charset=utf-8"]
});
export const wrapSqlite=db=>({prepare:sql=>({bind:(...args)=>({
  first:async()=>db.prepare(sql).get(...args)??null,
  run:async()=>({success:true,meta:{changes:Number(db.prepare(sql).run(...args).changes)}})
})})});
export async function makePassationServer({origin,ownerOrigin=origin,rawOwnerToken,rawPepper,db,clock=Date.now}){
 const publicURL=new URL(origin);
 if(publicURL.origin!==origin||publicURL.protocol!=="https:"||!TOKEN.test(rawOwnerToken||"")||!TOKEN.test(rawPepper||""))
    throw TypeError("Origine HTTPS et deux secrets distincts requis.");
 const owner=Buffer.from(fromB64(rawOwnerToken)),pepper=fromB64(rawPepper);
 if(owner.length!==32||pepper.length!==32||timingSafeEqual(owner,pepper))throw TypeError("Secrets du relais invalides.");
 const store=createGuestSqlStore(wrapSqlite(db),{cryptoApi:webcrypto});
 const relay=await createGuestRelay({store,clock,pepper,cryptoApi:webcrypto,authorizeOwner(token){
   if(typeof token!=="string"||!TOKEN.test(token))return null;
   try{const b=Buffer.from(fromB64(token));return b.length===32&&timingSafeEqual(owner,b)?"titulaire":null}catch(_){return null}
 }});
 const api=inviteFetch({relay,guestOrigin:origin,ownerOrigin,relayOrigin:origin});
 const staticResponses=new Map(await Promise.all(Object.entries(assets).map(async([url,[file,type]])=>
   [url,{body:await readFile(new URL(file,import.meta.url)),type}])));
 const server=createServer(async (req,res)=>{
   try{
    if(typeof req.url!=="string"||!req.url.startsWith("/")||req.url.startsWith("//"))throw TypeError();
    const url=new URL(req.url,origin);
    if(url.origin!==origin)throw TypeError();
    if(req.method==="GET"&&!url.search&&staticResponses.has(url.pathname)){
      const a=staticResponses.get(url.pathname);res.writeHead(200,{...NO_STORE,"Content-Type":a.type});res.end(a.body);return;
    }
    const request=new Request(url,{method:req.method,headers:req.headers,
      ...(req.method==="POST"?{body:Readable.toWeb(req),duplex:"half"}:{})});
    const result=await api(request);
    res.writeHead(result.status,{...Object.fromEntries(result.headers),...NO_STORE});
    res.end(Buffer.from(await result.arrayBuffer()));
   }catch(_){if(!res.headersSent)res.writeHead(400,NO_STORE);res.end()}
 });
 server.requestTimeout=15000;
 server.headersTimeout=10000;
 const timer=setInterval(()=>{void store.purgeExpired(clock()).catch(()=>{})},60_000);timer.unref();
 server.once("close",()=>clearInterval(timer));
 return server;
}
