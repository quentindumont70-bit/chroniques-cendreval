// Signed proposal verification for Big Cthu Tournée. No network, private data, or keys are bundled.
const MAX_AGE=15*60*1000, SKEW=30000;
const b64=/^[A-Za-z0-9_-]+$/;
const keys=(obj,expected)=>obj&&typeof obj==="object"&&!Array.isArray(obj)&&Object.keys(obj).sort().join()===expected;
function decodeSignature(s){
 if(typeof s!=="string"||s.length!==86||!b64.test(s))throw Error("Signature invalide.");
 const bytes=Uint8Array.from(atob(s.replaceAll("-","+").replaceAll("_","/")+"=="),c=>c.charCodeAt(0));
 if(bytes.length!==64)throw Error("Signature invalide.");
 return bytes;
}
export function canonicalTourneeProposal(p){
 if(!keys(p,"aud,command,expiresAt,issuedAt,version")||p.version!==1||typeof p.aud!=="string"||p.aud.length<22||p.aud.length>64||!b64.test(p.aud)||
    !Number.isSafeInteger(p.issuedAt)||!Number.isSafeInteger(p.expiresAt)||p.issuedAt<0||p.expiresAt<=p.issuedAt||p.expiresAt-p.issuedAt>MAX_AGE)throw Error("Proposition invalide.");
 const c=p.command;
 const id=x=>typeof x==="string"&&x.length>=1&&x.length<=128&&b64.test(x);
 if(!keys(c,"days,from,id,op,target,version")||c.op!=="rythme-passages"||!id(c.id)||!id(c.target)||!Number.isSafeInteger(c.version)||c.version<0||
    typeof c.from!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(c.from)||
    !Array.isArray(c.days)||!c.days.length||c.days.length>7||new Set(c.days).size!==c.days.length||c.days.some(d=>!Number.isInteger(d)||d<0||d>6))throw Error("Commande invalide.");
 return new TextEncoder().encode(JSON.stringify(["bigcthu-tournee-v1",p.aud,p.issuedAt,p.expiresAt,c.id,c.op,c.target,c.from,c.days,c.version]));
}
export function createSignedTourneeInbox({subtle,publicKey,audience,resolveTarget,adapter,clock=Date.now}){
 if(publicKey?.type!=="public"||publicKey.algorithm?.name!=="ECDSA"||publicKey.algorithm.namedCurve!=="P-256"||!publicKey.usages.includes("verify"))throw Error("Clé d’autorité non reconnue.");
 let epoch=0, expires=null, busy=false;
 function timeValid(p){
  const n=clock();if(!Number.isSafeInteger(n)||p.issuedAt>n+SKEW||p.expiresAt<=n)throw Error("Proposition expirée ou datée du futur.");
 }
 async function receive(envelope){
  if(busy)throw Error("Validation en cours.");
  const ticket=++epoch;
  expires=null;adapter.cancel();
  if(!keys(envelope,"proposal,signature"))throw Error("Enveloppe invalide.");
  const {proposal:p,signature}=structuredClone(envelope);
  const bytes=canonicalTourneeProposal(p);
  if(p.aud!==audience)throw Error("Proposition destinée à une autre installation.");
  timeValid(p);
  if(!await subtle.verify({name:"ECDSA",hash:"SHA-256"},publicKey,decodeSignature(signature),bytes))throw Error("Signature invalide.");
  if(ticket!==epoch)throw Error("Proposition remplacée.");
  const local=await resolveTarget(p.command.target);
  if(ticket!==epoch)throw Error("Proposition remplacée.");
  timeValid(p);
  if(typeof local!=="string"||!local)throw Error("Référence locale inconnue.");
  const preview=await adapter.stage({...p.command,target:local});
  if(ticket!==epoch)throw Error("Proposition remplacée.");
  if(preview.status==="awaiting-confirmation")expires=p.expiresAt;
  return preview;
 }
 async function confirm(){
  if(busy)throw Error("Validation en cours.");
  if(expires===null||clock()>=expires){cancel();throw Error("Aucune proposition valide à confirmer.");}
  expires=null;epoch++;busy=true;
  try{return await adapter.confirm();}finally{busy=false;}
 }
 function cancel(){if(busy)return;epoch++;expires=null;adapter.cancel();}
 return {receive,confirm,cancel};
}
