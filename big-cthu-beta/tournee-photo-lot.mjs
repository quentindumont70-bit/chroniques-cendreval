// Local multi-photo workflow. No storage or network here; writer injected by
// titular application. Never infer identity from filename, OCR or image.
export const MAX_FILES=24;
const MAX_INPUT_BYTES=20*1024*1024;
const MAX_JPEG_CHARS=400_000;
const JPEG=/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/;
const exact=p=>JSON.stringify([p?.id,p?.n,p?.a]);
function identity(patient){
 if(!patient||typeof patient.id!=='string'||!patient.id||patient.id.includes('\0')||typeof patient.n!=='string'||!patient.n.trim()||typeof patient.a!=='string'||!patient.a.trim())return null;
 return{id:patient.id,n:patient.n,a:patient.a};
}
export function localCandidates(patients){
 const map=new Map(),ambiguous=new Set(),seenIds=new Set();
 for(const p of patients||[]){
  if(typeof p?.id==="string"){if(seenIds.has(p.id))ambiguous.add(p.id);seenIds.add(p.id)}
  const x=identity(p);if(!x)continue;
  if(map.has(x.id)){ambiguous.add(x.id);continue}map.set(x.id,x);
 }
 // If two candidates have identical displayed name/address, the user
 // cannot reliably distinguish them from this selector: refuse both.
 const display=new Map();
 for(const [id,p] of map){
  const k=JSON.stringify([p.n.trim().toLocaleLowerCase('fr-FR'),p.a.trim().toLocaleLowerCase('fr-FR')]);
  if(display.has(k)){ambiguous.add(id);ambiguous.add(display.get(k))}else display.set(k,id);
 }
 return [...map.values()].filter(p=>!ambiguous.has(p.id));
}
export function resolveCandidate(patients,id,expected){
 const p=localCandidates(patients).find(x=>x.id===id);
 return p&&exact(p)===exact(expected)?p:null;
}
export async function decodeLocalLot(files,{decode,guard=()=>true}){
 const input=Array.from(files||[]);
 if(!input.length)return[];
 if(input.length>MAX_FILES)throw Error('Choisis au maximum '+MAX_FILES+' photos à la fois. Aucun fichier ignoré en silence.');
 const rows=[];
 for(let i=0;i<input.length;i++){
  const file=input[i],base={index:i+1,state:'error',url:null,target:null,verified:false};
  if(!guard()){rows.push({...base,message:'Sélection interrompue.'});continue}
  try{
   if(!file||!Number.isSafeInteger(file.size)||file.size<=0||file.size>MAX_INPUT_BYTES)throw Error('Fichier absent, vide ou trop volumineux (20 Mo maximum).');
   if(file.type&&!file.type.startsWith('image/'))throw Error('Ce fichier n’est pas une image.');
   const url=await decode(file);
   if(!guard())throw Error('Sélection interrompue.');
   if(typeof url!=='string'||url.length>MAX_JPEG_CHARS||!JPEG.test(url))throw Error('Image non convertible au format JPEG de la Tournée.');
   rows.push({...base,state:'ready',url,message:''});
  }catch(e){rows.push({...base,message:e?.message||'Image illisible.'})}
 }
 return rows;
}
export function associate(row,patient){
 if(!row||row.state!=='ready')return;
 row.target=identity(patient);row.verified=false;row.message='';
}
export function checkAssociation(row,checked){if(row?.state==='ready')row.verified=Boolean(checked&&row.target)}
function pending(row){return row.state==='ready'||row.state==='failed'}
export function canCommit(rows){const todo=rows.filter(pending);return todo.length>0&&todo.every(row=>row.target&&row.verified)}
// Same JPEG within same target and same running lot is not written twice.
export async function commitLocalLot(rows,{getPatients,guard,write,onProgress=()=>{}}){
 if(!canCommit(rows))throw Error('Chaque photo à enregistrer doit être associée à une fiche et confirmée.');
 // Snapshot all choices; no reassignment while writes are in flight.
 const plan=rows.filter(pending).map(row=>({row,expected:{...row.target},url:row.url}));
 const written=new Map(),uncertain=new Set();
 for(const row of rows.filter(r=>r.state==='saved')){const key=exact(row.target)+'\0'+row.url;written.set(key,row.savedId)}
 for(const row of rows.filter(r=>r.state==='uncertain'))uncertain.add(exact(row.target)+'\0'+row.url);
 for(const item of plan){
  const row=item.row,valid=()=>{try{return guard()&&!!resolveCandidate(getPatients(),item.expected.id,item.expected)&&row.verified&&exact(row.target)===exact(item.expected)&&row.url===item.url}catch(_){return false}};
  if(!valid()){row.state='failed';row.message='Fiche, clé ou contexte modifié. Rien n’a été ajouté pour cette photo.';row.verified=false;onProgress(row);continue}
  const key=exact(item.expected)+'\0'+item.url;
  if(uncertain.has(key)){row.state='uncertain';row.message='Image identique à une écriture incertaine : vérifie la fiche avant de répéter.';row.verified=false;onProgress(row);continue}
  if(written.has(key)){row.state='duplicate';row.message='Cette image identique est déjà enregistrée dans ce lot pour cette fiche.';row.savedId=written.get(key);onProgress(row);continue}
  try{
   const current=resolveCandidate(getPatients(),item.expected.id,item.expected);
   // The writer must also check this callback inside its IDB transaction.
   const savedId=await write({patient:current,url:item.url,isContextValid:valid});
   if(typeof savedId!=='string'||!savedId){const e=Error('Écriture photo incertaine');e.code='PHOTO_COMMIT_UNCERTAIN';throw e}
   // If context changes after writer confirms commit, do not mislabel a saved record.
   row.state='saved';row.savedId=savedId;row.message='Enregistrée sur cet appareil.';
   written.set(key,savedId);
  }catch(e){
   if(e?.code==='PHOTO_COMMIT_UNCERTAIN'||/écriture photo incertaine/i.test(String(e?.message||''))){
    row.state='uncertain';row.message='Écriture photo incertaine : vérifie la fiche avant de répéter. Aucun réessai automatique.';uncertain.add(key);
   }else{row.state='failed';row.message=e instanceof RangeError?'Limite de photos atteinte pour cette fiche. Aucune photo supprimée.':(guard()?'Enregistrement refusé ou impossible. Aucune suppression effectuée.':'Contexte modifié. Enregistrement non confirmé.')}
   row.verified=false;
  }
  onProgress(row);
 }
 return summarize(rows);
}
export function summarize(rows){
 return{total:rows.length,saved:rows.filter(r=>r.state==='saved').length,duplicate:rows.filter(r=>r.state==='duplicate').length,uncertain:rows.filter(r=>r.state==='uncertain').length,failed:rows.filter(r=>r.state==='error'||r.state==='failed').length,remaining:rows.filter(pending).length};
}
export function retryAssociation(row){if(row?.state==='failed'){row.state='ready';row.verified=false;row.message='Vérifie à nouveau la fiche avant de réessayer.'}}
export function discardAssociation(row){if(row&&(row.state==='ready'||row.state==='failed')){row.state='discarded';row.message='Exclue à ta demande; fichier source intact.';row.verified=false;row.url=null;row.target=null}}
export function releaseLot(rows){for(const row of rows){row.url=null;row.target=null;row.verified=false}}
