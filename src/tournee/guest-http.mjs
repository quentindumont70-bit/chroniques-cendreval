// Fetch adapter. No backing store or owner-auth provider is wired here.
// Keep all credential material out of URLs, logs, caches and error bodies.
import {MAX_CIPHER} from "./guest-envelope.mjs";
const JSON_TYPE=/^application\/json(?:\s*;|$)/i;
const response=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{
  "Content-Type":"application/json; charset=utf-8", "Cache-Control":"no-store, private",
  "Referrer-Policy":"no-referrer","X-Content-Type-Options":"nosniff"
}});
async function readJson(request,limit){
  if(!JSON_TYPE.test(request.headers.get("content-type")||"")||!request.body)throw new TypeError();
  const length=request.headers.get("content-length");
  if(length&&(!/^\d+$/.test(length)||Number(length)>limit))throw new TypeError();
  const reader=request.body.getReader(), chunks=[];
  let size=0;
  try{
    while(true){
      const {done,value}=await reader.read();
      if(done)break;
      size+=value.length;
      if(size>limit){await reader.cancel();throw new TypeError()}
      chunks.push(value);
    }
  }finally{reader.releaseLock()}
  const bytes=new Uint8Array(size);
  let at=0;
  for(const a of chunks){bytes.set(a,at);at+=a.length}
  const out=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes));
  if(!out||Array.isArray(out)||typeof out!=="object")throw new TypeError();
  return out;
}
export function inviteFetch({relay,guestOrigin,ownerOrigin}){
  if(new URL(guestOrigin).origin!==guestOrigin||new URL(ownerOrigin).origin!==ownerOrigin)throw new TypeError("Origine invalide");
  return async request=>{
    const url=new URL(request.url);
    const operation=/^\/api\/tournee-invite\/(create|claim|read|revoke)$/.exec(url.pathname)?.[1];
    if(!operation||url.search||request.method!=="POST")return response({ok:false},404);
    const owner=operation==="create"||operation==="revoke";
    const expected=owner?ownerOrigin:guestOrigin;
    if(url.origin!==expected||request.headers.get("origin")!==expected)return response({ok:false},403);
    try{
      const data=await readJson(request,operation==="create"?MAX_CIPHER+1024:256);
      const keys=Object.keys(data).sort().join();
      const bearer=request.headers.get("authorization")?.match(/^Bearer ([A-Za-z0-9._~-]{16,8192})$/)?.[1]??null;
      let result;
      if(operation==="create"){if(!bearer)return response({ok:false},403);result=await relay.create(bearer,data)}
      if(operation==="revoke"&&keys==="id"){if(!bearer)return response({ok:false},403);result=await relay.revoke(bearer,data.id)}
      if(operation==="claim"&&keys==="id,pin")result=await relay.claim(data.id,data.pin);
      if(operation==="read"&&keys==="id"&&bearer)result=await relay.read(data.id,bearer);
      return result?.ok?response(result):response({ok:false,reason:"unavailable"},403);
    }catch(error){return response({ok:false},error instanceof TypeError||error instanceof SyntaxError?400:503)}
  };
}
