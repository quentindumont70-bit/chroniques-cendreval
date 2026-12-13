// Storage and transport are injected; do not activate without an explicitly paired source.
// The Windows exporter bounds the payload at 5 MiB. Keep a little room for the JSON wrapper.
const MAX_CAPTURE_BYTES=6*1024*1024;
const MAX_FUTURE_MS=5*60*1000;
const identity=v=>typeof v==='string'?v.normalize('NFC').trim().toLowerCase():'';
const same=(a,b)=>identity(a?.name)!==''&&identity(a?.realm)!==''&&identity(a.name)===identity(b?.name)&&identity(a.realm)===identity(b?.realm);

export function createMobileCapturePull({readPrivateCapture,bridge,pairedCharacter,readImported,now=Date.now,onStatus=()=>{}}){
 if(!identity(pairedCharacter?.name)||!identity(pairedCharacter?.realm))throw new Error('Choisis un personnage et son royaume lors du jumelage.');
 const status=(state,extra={})=>{const report={state,...extra};onStatus(report);return report;};
 let inFlight;
 const pull=async()=>{
  let raw;
  try{raw=await readPrivateCapture();}catch{return status('source-unreachable');}
  if(raw==null)return status('no-capture');
  if(typeof raw!=='string'||raw.length>MAX_CAPTURE_BYTES||new TextEncoder().encode(raw).length>MAX_CAPTURE_BYTES)return status('invalid-capture');
  let envelope=null,snap;
  try{
   const source=raw.trim();
   if(source.startsWith('{')){
    envelope=JSON.parse(source);
    if(envelope?.schema!=='labinch.capture.v1'||!Number.isSafeInteger(envelope.capturedUnix))return status('invalid-capture');
   }else if(!/^GF[3456]\|C:/.test(source)){
    return status('invalid-capture');
   }
   // The existing Windows kit writes both the lean GF text file and a JSON
   // envelope. Drive can synchronize the text earlier, or use it alone.
   snap=bridge.parsePayload(source);
  }catch{return status('invalid-capture');}
  if(!same(snap,pairedCharacter))return status('identity-mismatch');
  const stamp=snap.timestamp*1000;
  if(!Number.isSafeInteger(stamp)||stamp<=0||stamp>now()+MAX_FUTURE_MS||(envelope&&snap.timestamp!==envelope.capturedUnix))return status('invalid-capture');
  try{
   const current=await readImported();
   // An exact timestamp is already accepted. A different currently selected
   // character is not silently replaced by the paired device.
   if(current?.activeName&&identity(current.activeName)!=='aventurier'&&identity(current.activeName)!==identity(snap.name))return status('profile-mismatch');
   if(current?.activeRealm&&identity(current.activeRealm)!==identity(snap.realm))return status('profile-mismatch');
   if(same(current,snap)){
    const last=Date.parse(current.capturedAt);
    if(Number.isFinite(last)&&stamp<=last)return status(stamp===last?'up-to-date':'stale-capture',{capturedAt:last});
   }
   bridge.assertImportRealm?.(snap);
   bridge.assertImportFreshness?.(snap);
   if(bridge.isAlreadyImported?.(snap))return status('up-to-date',{capturedAt:stamp});
   const applied=await bridge.importCharacter(snap);
   if(applied!==true)return status('not-imported');
   return status('updated',{level:snap.level,capturedAt:stamp});
  }catch{return status('import-failed');}
 };
 return {
  refresh(){
   if(inFlight)return inFlight;
   inFlight=pull().finally(()=>{inFlight=undefined;});
   return inFlight;
  },
 };
}

// Bind once after pairing. Do not fetch while the device is asleep or the page
// hidden. Returning to the installed web app checks for the latest capture.
export function bindMobileCaptureResume(pull,{document,window}){
 let disposed=false;
 const refresh=()=>{if(!disposed&&document.visibilityState==='visible')void pull.refresh();};
 window.addEventListener('pageshow',refresh);
 document.addEventListener('visibilitychange',refresh);
 refresh();
 return ()=>{disposed=true;window.removeEventListener('pageshow',refresh);document.removeEventListener('visibilitychange',refresh);};
}
