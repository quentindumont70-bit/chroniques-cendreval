import {randomToken,sealDay,openDay,TOKEN} from "./guest-envelope.mjs";
const PIN=/^\d{4}$/;
const URL_PATH="/api/tournee-invite/";
const SCREEN="/passation/";
function checkOrigin(value){
  const u=new URL(value);
  if(u.origin!==value||u.protocol!=="https:")throw new TypeError("Origine HTTPS requise");
  return u.origin;
}
export function parseGuestLink(href,expectedOrigin){
  const u=new URL(href);
  if(u.origin!==checkOrigin(expectedOrigin)||u.pathname!==SCREEN||u.search)throw new TypeError("Lien de passation invalide");
  const parts=u.hash.slice(1).split(".");
  if(parts.length!==2||!parts.every(s=>TOKEN.test(s)))throw new TypeError("Lien de passation incomplet");
  return {id:parts[0],keyFragment:parts[1]};
}
export function createGuestClient({origin,relayOrigin=origin,fetcher=globalThis.fetch,cryptoApi=globalThis.crypto}){
  const safeOrigin=checkOrigin(origin), endpoint=checkOrigin(relayOrigin);
  async function post(op,body,token){
    const headers={"Content-Type":"application/json"};
    if(token)headers.Authorization="Bearer "+token;
    const r=await fetcher(new URL(URL_PATH+op,endpoint),{method:"POST",headers,
      body:JSON.stringify(body),cache:"no-store",credentials:"omit",redirect:"error",referrerPolicy:"no-referrer"});
    if(!r.ok)throw Error(r.status===503?"Relais indisponible. Réessaie sans recréer de lien.":"Accès indisponible ou code incorrect.");
    const result=await r.json();if(result?.ok!==true)throw Error("Réponse du relais invalide");
    return result;
  }
  return Object.freeze({
    async makeInvite(snapshot,{pin,expiresAt,ownerToken,guestOrigin=safeOrigin}){
      if(typeof pin!=="string"||!PIN.test(pin)||typeof ownerToken!=="string"||!ownerToken)throw new TypeError("Code ou session manquante");
      const targetOrigin=checkOrigin(guestOrigin);
      const id=randomToken(cryptoApi), sealed=await sealDay(id,snapshot,cryptoApi);
      await post("create",{id,pin,expiresAt,envelope:sealed.envelope},ownerToken);
      const link=new URL(SCREEN,targetOrigin);
      link.hash=id+"."+sealed.keyFragment;
      return {id,link:link.href};
    },
    async claim(id,pin){
      if(!TOKEN.test(id)||typeof pin!=="string"||!PIN.test(pin))throw new TypeError("Le code doit avoir quatre chiffres.");
      const {lease}=await post("claim",{id,pin});
      if(typeof lease!=="string"||!TOKEN.test(lease))throw Error("Session invitée invalide");
      return lease;
    },
    async read({id,keyFragment},lease){
      if(!TOKEN.test(id)||typeof keyFragment!=="string"||!TOKEN.test(keyFragment)||typeof lease!=="string"||!TOKEN.test(lease))
        throw new TypeError("Lien ou session manquante");
      const {envelope}=await post("read",{id},lease);
      return openDay(id,keyFragment,envelope,cryptoApi);
    },
    async revoke(id,ownerToken){await post("revoke",{id},ownerToken)}
  });
}
