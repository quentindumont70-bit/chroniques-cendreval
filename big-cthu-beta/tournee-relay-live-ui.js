import {createLiveClient,makeDevice} from './tournee-relay-client.js';
// The iPhone signing identity is not clinical data and never uses the test store.
const DATABASE='bc-tournee-relais-reception-reelle-v1';

export function parseInvitation(value){
 const match=/^([A-Za-z0-9_-]{32})\.([A-Za-z0-9_-]{32})$/.exec(value.trim());
 return match?{device:match[1],code:match[2]}:null;
}
function storage(){
 const opened=new Promise((resolve,reject)=>{
  const req=indexedDB.open(DATABASE,1);
  req.onupgradeneeded=()=>req.result.createObjectStore('installation');
  req.onblocked=()=>reject(Error('Stockage occupé.'));
  req.onerror=()=>reject(Error('Stockage indisponible.'));
  req.onsuccess=()=>{req.result.onversionchange=()=>req.result.close();resolve(req.result)};
 });
 return (mode,action)=>opened.then(db=>new Promise((resolve,reject)=>{
  const tx=db.transaction('installation',mode);
  const req=action(tx.objectStore('installation'));
  tx.oncomplete=()=>resolve(req.result);
  tx.onerror=tx.onabort=()=>reject(Error('Stockage indisponible.'));
 }));
}
export function attachRelayLive(section,{endpoint,key,preview,client=createLiveClient(endpoint),store=storage(),cryptoSubtle=crypto.subtle}){
 if(typeof preview!=='function')throw Error('Aperçu local indisponible.');
 const by=id=>section.querySelector('[data-relay="'+id+'"]');
 const invitation=by('invitation'),pairForm=by('pair-form'),retrieve=by('retrieve'),remove=by('remove'),out=by('result');
 const button=by('pair');
 const actions=by('actions');
 let identity=null,busy=false;
 const load=()=>store('readonly',s=>s.get('device'));
 const save=id=>store('readwrite',s=>s.put(id,'device'));
 const clear=()=>store('readwrite',s=>s.delete('device'));
 function ui(message){
  if(!section.isConnected)return;
  pairForm.hidden=!!identity;
  retrieve.hidden=remove.hidden=!identity;
  retrieve.style.display=remove.style.display=identity?'':'none';
  button.disabled=invitation.disabled=retrieve.disabled=remove.disabled=busy;
  if(message!==undefined)out.textContent=message;
 }
 function action(run){
  return async event=>{
   event?.preventDefault();
   if(busy||!section.isConnected)return;
   busy=true;actions.replaceChildren();ui('En cours…');
   let message;
   try{message=await run()}catch(_){message='Liaison indisponible ou autorisation expirée. Aucun passage modifié.'}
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
  return 'iPhone associé à Tournée. Aucun passage modifié.';
 });
 retrieve.onclick=action(async()=>{
  if(!identity)return 'Associe cet iPhone à Tournée.';
  const device=identity;
  const publicKey=await cryptoSubtle.importKey('jwk',key,{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
  await preview(()=>client.pull(device.id,device.key),{deviceId:device.id,publicKey,subtle:cryptoSubtle},out,actions);
  // Preserve the local preview or empty inbox message.
 });
 remove.onclick=action(async()=>{
  if(await store('readonly',s=>s.get('bsi-sharing'))){
   await store('readwrite',s=>s.delete('bsi-sharing'));
   const date=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
   try{await client.bsiSummary(identity.id,identity.key,date,null);}catch{out.textContent='Partage arrêté sur l’iPhone. Le dernier relevé expire en fin de journée.';}
  }
  await clear();identity=null;
  return 'Association retirée de cet iPhone.';
 });
 busy=true;ui('Chargement du canal privé…');
 return load().then(found=>{
  if(found?.ready===true&&found.key?.type==='private'&&found.key.extractable===false)identity=found;
  busy=false;ui(identity?'Appareil associé au canal privé.':'Une autorisation unique est nécessaire pour associer cet iPhone.');
 }).catch(()=>{busy=false;ui('Stockage indisponible sur cet appareil. Aucun passage modifié.');});
}

// Only a boolean, a device key, and aggregate numbers ever reach this module.
let bsiStore=null,bsiQueue=Promise.resolve(),bsiLast=null;
function bsiTask(run){const next=bsiQueue.then(run);bsiQueue=next.catch(()=>{});return next;}
function bsiGet(){return bsiStore??=storage();}
export function bsiSharingStatus(){
 return bsiTask(async()=>{
  const io=bsiGet();
  const linked=await io('readonly',s=>s.get('device'));
  return {linked:linked?.ready===true&&linked.key?.type==='private'&&linked.key.extractable===false,enabled:(await io('readonly',s=>s.get('bsi-sharing')))===true};
 });
}
export function shareBsiSummary(endpoint,date,counts,change=null){
 return bsiTask(async()=>{
  const io=bsiGet(),device=await io('readonly',s=>s.get('device'));
  if(device?.ready!==true||device.key?.type!=='private'||device.key.extractable!==false)throw Error('Associe cet iPhone dans Assistant Tournée avant de partager.');
  const enabled=(await io('readonly',s=>s.get('bsi-sharing')))===true;
  if(change===false){
   await io('readwrite',s=>s.delete('bsi-sharing'));
   bsiLast=null;
   try{await createLiveClient(endpoint).bsiSummary(device.id,device.key,date,null);}
   catch{throw Error('Partage arrêté sur l’iPhone. Le dernier relevé expire en fin de journée.');}
   return 'Partage arrêté et relevé retiré.';
  }
  if(change===true)await io('readwrite',s=>s.put(true,'bsi-sharing'));
  else if(!enabled)return 'Partage désactivé.';
  const signature=JSON.stringify([device.id,date,counts]);
  if(signature!==bsiLast){await createLiveClient(endpoint).bsiSummary(device.id,device.key,date,counts);bsiLast=signature;}
  return counts===null?'Aucune échéance BSI vérifiée à partager.':'Compteurs du jour disponibles dans le sup.';
 });
}
