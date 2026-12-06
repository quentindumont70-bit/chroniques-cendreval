import {createClient,makeDevice} from './tournee-relay-client.js';
import {receiveRhythm} from './tournee-inbox.js';
const ENDPOINT='https://relais-test-tournee.quentin-dumont70.chatgpt.site/';
const PUBLIC_KEY={"kty":"EC","crv":"P-256","x":"pO9SI5W9ypXX39uVpKbP6nnm5y4M9Y5LJ41xmjMWnIw","y":"RM6WfJhdEOqmAXVxtb8tYftdJy9dAA7SIMiUzsIGOzg"};
const DIALECT=['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'];
// Only this separate test namespace is used: no read/write of the real app.
const DATABASE='bc-tournee-relais-reception-fictive-v1';

export function parseInvitation(value){
 const match=/^([A-Za-z0-9_-]{32})\.([A-Za-z0-9_-]{32})$/.exec(value.trim());
 return match?{device:match[1],code:match[2]}:null;
}
function storage(){
 const opened=new Promise((resolve,reject)=>{
  const req=indexedDB.open(DATABASE,1);
  req.onupgradeneeded=()=>req.result.createObjectStore('installation');
  req.onblocked=()=>reject(Error('Stockage de test occupé.'));
  req.onerror=()=>reject(Error('Stockage de test indisponible.'));
  req.onsuccess=()=>{req.result.onversionchange=()=>req.result.close();resolve(req.result)};
 });
 return (mode,action)=>opened.then(db=>new Promise((resolve,reject)=>{
  const tx=db.transaction('installation',mode);
  const req=action(tx.objectStore('installation'));
  tx.oncomplete=()=>resolve(req.result);
  tx.onerror=tx.onabort=()=>reject(Error('Stockage de test indisponible.'));
 }));
}
export function attachRelayTest(section,{client=createClient(ENDPOINT),store=storage(),key=PUBLIC_KEY,cryptoSubtle=crypto.subtle}={}){
 const by=id=>section.querySelector('[data-relay="'+id+'"]');
 const invitation=by('invitation'),pairForm=by('pair-form'),retrieve=by('retrieve'),remove=by('remove'),out=by('result');
 const button=by('pair');
 let identity=null,busy=false;
 const load=()=>store('readonly',s=>s.get('device'));
 const save=id=>store('readwrite',s=>s.put(id,'device'));
 const clear=()=>store('readwrite',s=>s.delete('device'));
 function ui(message){
  if(!section.isConnected)return;
  pairForm.hidden=!!identity;
  retrieve.hidden=remove.hidden=!identity;
  button.disabled=invitation.disabled=retrieve.disabled=remove.disabled=busy;
  if(message!==undefined)out.textContent=message;
 }
 function action(run){
  return async event=>{
   event?.preventDefault();
   if(busy||!section.isConnected)return;
   busy=true;ui('En cours…');
   let message;
   try{message=await run()}catch(_){message='Liaison de test indisponible ou autorisation expirée. Aucun passage modifié.'}
   finally{busy=false;ui(message)}
  };
 }
 pairForm.onsubmit=action(async()=>{
  const parsed=parseInvitation(invitation.value);
  invitation.value='';
  if(!parsed)return 'Autorisation invalide. Aucun passage modifié.';
  // Persist the key before consuming the single-use invitation. The code itself
  // is never written to disk. A half-finished enrollment must not enable pull.
  const {privateKey,jwk}=await makeDevice();
  const candidate={id:parsed.device,key:privateKey,ready:false};
  await save(candidate);
  const reply=await client.pair(parsed.device,parsed.code,jwk);
  if(reply.associated!==true)throw Error('Association refusée.');
  const ready={...candidate,ready:true};
  await save(ready);
  identity=ready;
  return 'iPhone associé pour le test. Aucun passage modifié.';
 });
 retrieve.onclick=action(async()=>{
  if(!identity)return 'Associe cet appareil au relais de test.';
  const publicKey=await cryptoSubtle.importKey('jwk',key,{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
  const pick=await receiveRhythm(()=>client.pull(identity.id,identity.key),{deviceId:identity.id,publicKey,subtle:cryptoSubtle});
  if(!pick)return 'Aucune consigne de test en attente.';
  return 'Consigne fictive reçue : '+DIALECT[pick.day]+' seulement, à compter du '+pick.from.split('-').reverse().join('/')+'. Aucun passage modifié.';
 });
 remove.onclick=action(async()=>{
  await clear();identity=null;
  return 'Association de test retirée de cet iPhone.';
 });
 busy=true;ui('Chargement du relais de test…');
 return load().then(found=>{
  if(found?.ready===true&&found.key?.type==='private'&&found.key.extractable===false)identity=found;
  busy=false;ui(identity?'Appareil associé au relais de test.':'Une autorisation unique est nécessaire pour associer cet iPhone.');
 }).catch(()=>{busy=false;ui('Stockage de test indisponible sur cet appareil. Aucun passage modifié.');});
}
