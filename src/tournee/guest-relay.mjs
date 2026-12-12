// Domain core only. Production HTTP must obtain ownerId from authenticated
// session (never body/URL), and implement store.atomic across all instances.
// No plaintext passation or AES key is accepted here.
import { b64, fromB64, checkEnvelope, randomToken, TOKEN } from "./guest-envelope.mjs";
const enc=new TextEncoder(), PIN=/^\d{4}$/;
const MAX_TTL=48*60*60*1000, MAX_ATTEMPTS=5;
const denial=()=>({ok:false,reason:"unavailable"});
const token=(s)=>typeof s==="string"&&TOKEN.test(s);
export async function createGuestRelay({store,authorizeOwner,pepper,clock=Date.now,cryptoApi=globalThis.crypto}){
  if(!store||typeof store.atomic!=="function"||typeof authorizeOwner!=="function"||!(pepper instanceof Uint8Array)||pepper.length!==32)
    throw new TypeError("Configuration du relais manquante");
  const key=await cryptoApi.subtle.importKey("raw",pepper,{name:"HMAC",hash:"SHA-256"},false,["sign","verify"]);
  const msg=(type,id,value)=>enc.encode(["tournee-guest-relay-v1",type,id,value].join(":"));
  const hash=async(type,id,value)=>b64(new Uint8Array(await cryptoApi.subtle.sign("HMAC",key,msg(type,id,value))));
  const match=async(digest,type,id,value)=>cryptoApi.subtle.verify("HMAC",key,fromB64(digest),msg(type,id,value));
  const current=(row)=>row&&row.expiresAt>clock();
  return Object.freeze({
    async create(caller,input){
      const ownerId=await authorizeOwner(caller);
      if(typeof ownerId!=="string"||!ownerId)return denial();
      if(!input||Object.keys(input).sort().join()!=="envelope,expiresAt,id,pin")throw new TypeError("Requête inattendue");
      const {id,pin,envelope,expiresAt}=input, now=clock();
      if(!token(id)||typeof pin!=="string"||!PIN.test(pin)||!Number.isSafeInteger(expiresAt)||expiresAt<=now||expiresAt>now+MAX_TTL)
        throw new TypeError("Invitation invalide");
      checkEnvelope(envelope);
      const pinHash=await hash("pin",id,pin);
      return store.atomic(id,row=>row
        ? {next:row,result:denial()}
        : {next:{ownerId,expiresAt,pinHash,attempts:0,leaseHash:null,envelope:{...envelope}},result:{ok:true}});
    },
    async claim(id,pin){
      if(!token(id)||typeof pin!=="string"||!PIN.test(pin))return denial();
      return store.atomic(id,async row=>{
        if(!current(row))return {next:null,result:denial()};
        if(row.leaseHash||row.attempts>=MAX_ATTEMPTS)return {next:row,result:denial()};
        if(!await match(row.pinHash,"pin",id,pin))return {next:{...row,attempts:row.attempts+1},result:denial()};
        const lease=randomToken(cryptoApi);
        const leaseHash=await hash("lease",id,lease);
        if(!current(row))return {next:null,result:denial()};
        return {next:{...row,pinHash:null,leaseHash},result:{ok:true,lease}};
      });
    },
    async read(id,lease){
      if(!token(id)||!token(lease))return denial();
      return store.atomic(id,async row=>{
        if(!current(row))return {next:null,result:denial()};
        if(!row.leaseHash||!await match(row.leaseHash,"lease",id,lease)||!current(row))return {next:row,result:denial()};
        return {next:row,result:{ok:true,envelope:{...row.envelope}}};
      });
    },
    async revoke(caller,id){
      if(!token(id))return denial();
      const ownerId=await authorizeOwner(caller);
      if(typeof ownerId!=="string"||!ownerId)return denial();
      return store.atomic(id,row=>row?.ownerId===ownerId
        ? {next:null,result:{ok:true}}
        : {next:row,result:denial()});
    }
  });
}
