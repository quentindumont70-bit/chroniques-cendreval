/* A relay identity is distinct from the clinical vault. The backend URL and
   verification key must be pinned in release code; never read them from a link. */
const enc=new TextEncoder();
const algo={name:'ECDSA',namedCurve:'P-256'};
const web64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
export async function makeDevice(){
 const keys=await crypto.subtle.generateKey(algo,false,['sign','verify']);
 const {kty,crv,x,y}=await crypto.subtle.exportKey('jwk',keys.publicKey);
 return {privateKey:keys.privateKey,jwk:{kty,crv,x,y}};
}
function scopedClient(base,transport,scope){
 const url=new URL(base);
 if(url.protocol!=='https:'||url.search||url.hash||url.username||url.password||url.pathname!=='/')throw Error('Adresse du relais invalide.');
 const call=async(path,payload)=>{
  const response=await transport(new URL(path,url),{method:'POST',credentials:'omit',cache:'no-store',redirect:'error',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
  if(!response.ok)throw Error('Liaison indisponible ou appareil à reconnecter.');
  return response.json();
 };
 return {
  pair:(device,code,jwk)=>call('/pair',{device,code,jwk}),
  async pull(device,key){
   const nonce=web64(crypto.getRandomValues(new Uint8Array(24))),ts=Date.now();
   const sig=web64(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},key,enc.encode(JSON.stringify([scope,device,nonce,ts]))));
   const result=await call('/pull',{device,nonce,ts,sig});
   if(!Object.hasOwn(result,'proposal'))throw Error('Réponse de liaison invalide.');
   return result.proposal;
  }
 };
}

export function createClient(base,transport=fetch){
 return scopedClient(base,transport,'big-cthu-tournee-pull-v1');
}
export function createLiveClient(base,transport=fetch){
 return scopedClient(base,transport,'big-cthu-tournee-live-pull-v1');
}
