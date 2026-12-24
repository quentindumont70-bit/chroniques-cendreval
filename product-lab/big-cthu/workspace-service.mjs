/**
 * The trusted boundary of the local product lab.
 * A future SERVER adapter must verify the opaque session independently.
 * There is no fake sign-in, HTTP handler, cookie implementation or
 * browser-side secret here. Simulated sessions live exclusively in tests.
 */
import {createHash,randomUUID} from 'node:crypto';
import {exact,validTool,validTitle,validId,validItemDate,validActive,validDate,validReplyLabel,validFollowup,followupReady,MAX_ITEMS,MAX_FOLLOWUPS,emptyWorkspace,readPortable,encodePortable,fail} from './schema.mjs';
import {validRevision} from './sqlite-store.mjs';

const limits={issuer:256,subject:256};
const claimText=(value,limit)=>typeof value==='string'&&value.length>0&&value.length<=limit&&
 value.trim()===value&&!/[\u0000-\u001f\u007f]/.test(value);
function tenantFromVerifiedClaims(claims){
 if(!exact(claims,['issuer','subject'])||!claimText(claims.issuer,limits.issuer)||!claimText(claims.subject,limits.subject))
  fail('AUTH_REQUIRED','Session non authentifiée.');
 // The provider must supply a stable, opaque subject (not an email).
 // Hashing is pseudonymisation only, not encryption or real authorization.
 return createHash('sha256').update(JSON.stringify([claims.issuer,claims.subject])).digest('hex');
}
async function authenticate(session,verifySession){
 if(typeof session!=='string'||session.length<16||session.length>1024||/[\u0000-\u001f\u007f]/.test(session))
  fail('AUTH_REQUIRED','Session non authentifiée.');
 let claims;
 try{claims=await verifySession(session);}catch{fail('AUTH_REQUIRED','Session non authentifiée.');}
 return tenantFromVerifiedClaims(claims);
}
const requireShape=(value,keys)=>{
 if(!exact(value,keys))fail('INVALID_REQUEST','Commande non reconnue ou champs non autorisés.');
};
const requireRev=request=>{
 if(!validRevision(request.expectedRevision))fail('INVALID_REQUEST','Révision invalide.');
};
const requireExists=before=>{
 if(!before.exists)fail('NOT_FOUND','Aucun espace ouvert. Crée ou importe un espace.');
};
function applyMutation(state,change){
 if(change===null||typeof change!=='object')fail('INVALID_REQUEST','Commande non reconnue.');
 if(change.kind==='activate'){
  requireShape(change,['kind','active']);
  if(!validActive(change.active)||change.active.length===0)fail('INVALID_REQUEST','Choisis au moins un outil.');
  // Hiding a tentacle does NOT delete any items.
  return {...state,active:[...change.active]};
 }
 if(change.kind==='add'){
  // New identifiers are GENERATED HERE, not provided by a client.
  // Only portable import may bring old item identifiers.
  requireShape(change,['kind','tool','title','date']);
  if(!validTool(change.tool)||!state.active.includes(change.tool)||!validTitle(change.title)||!validItemDate(change.tool,change.date))
   fail('INVALID_REQUEST','Outil, titre ou date invalide.');
  if(state.items.length>=MAX_ITEMS)fail('CAPACITY','Limite de l’espace atteinte.');
  let id;
  do{id=randomUUID();}while(state.items.some(item=>item.id===id));
  return {...state,items:[...state.items,{id,tool:change.tool,title:change.title,date:change.date,done:false}]};
 }
 if(change.kind==='remove')requireShape(change,Object.hasOwn(change,'confirmation')?['kind','id','confirmation']:['kind','id']);
 else if(change.kind==='toggle')requireShape(change,['kind','id']);
 else if(change.kind==='edit')requireShape(change,['kind','id','title','date']);
 else if(change.kind==='track')requireShape(change,['kind','id','actionTitle','replyLabels']);
 else if(change.kind==='untrack')requireShape(change,['kind','id','confirmation']);
 else if(change.kind==='follow-action')requireShape(change,['kind','id','done']);
 else if(change.kind==='follow-reopen')requireShape(change,['kind','id','replyId']);
 else if(['follow-remind','follow-receive'].includes(change.kind))requireShape(change,['kind','id','replyId','date']);
 else fail('INVALID_REQUEST','Commande non reconnue.');
 if(!validId(change.id))fail('INVALID_REQUEST','Identifiant d’élément invalide.');
 // This search is only inside a single trusted tenant's workspace.
 // The response for another tenant's ID is identical to a missing ID.
 const current=state.items.find(item=>item.id===change.id&&state.active.includes(item.tool));
 if(!current)fail('NOT_FOUND','Élément indisponible.');
 const f=state.version===2?state.followups.find(x=>x.taskId===current.id):null;
 if(change.kind==='track'){
  if(current.tool!=='maison'||current.done||f||(state.followups||[]).length>=MAX_FOLLOWUPS||!validTitle(change.actionTitle)||
   !Array.isArray(change.replyLabels)||change.replyLabels.length<1||change.replyLabels.length>2||![...change.replyLabels].every(validReplyLabel))
   fail('INVALID_REQUEST','Action ou réponses à suivre invalides.');
  const followup={taskId:current.id,action:{title:change.actionTitle,done:false},replies:change.replyLabels.map(label=>({id:randomUUID(),label,receivedAt:'',remindedAt:''}))};
  if(!validFollowup(followup))fail('INVALID_REQUEST','Les réponses doivent être distinctes.');
  return {...state,version:2,followups:[...(state.followups||[]),followup]};
 }
 if(change.kind==='untrack'){
  if(!f)fail('NOT_FOUND','Suivi indisponible.');
  if(change.confirmation!=='UNTRACK_FOLLOWUP')fail('CONFIRM_REQUIRED','Confirme le retrait du suivi.');
  return {...state,followups:state.followups.filter(x=>x.taskId!==current.id)};
 }
 if(['follow-action','follow-remind','follow-receive','follow-reopen'].includes(change.kind)){
  if(!f)fail('NOT_FOUND','Suivi indisponible.');
  if(current.done)fail('INVALID_REQUEST','Rouvre la démarche avant de la modifier.');
  let updated;
  if(change.kind==='follow-action'){
   if(typeof change.done!=='boolean')fail('INVALID_REQUEST','État de l’action invalide.');
   updated={...f,action:{...f.action,done:change.done}};
  }else{
   if(!validId(change.replyId))fail('INVALID_REQUEST','Identifiant de réponse invalide.');
   const reply=f.replies.find(r=>r.id===change.replyId);
   if(!reply)fail('NOT_FOUND','Réponse indisponible.');
   if(change.kind==='follow-reopen'){
    if(!reply.receivedAt)fail('INVALID_REQUEST','Réponse déjà en attente.');
    updated={...f,replies:f.replies.map(r=>r.id===reply.id?{...r,receivedAt:''}:r)};
   }else{
    if(reply.receivedAt||!validDate(change.date))fail('INVALID_REQUEST','Réponse déjà reçue ou date invalide.');
    const field=change.kind==='follow-remind'?'remindedAt':'receivedAt';
    updated={...f,replies:f.replies.map(r=>r.id===reply.id?{...r,[field]:change.date}:r)};
   }
  }
  return {...state,followups:state.followups.map(x=>x.taskId===current.id?updated:x)};
 }
 if(change.kind==='remove'){
  if(f&&change.confirmation!=='REMOVE_TRACKED_TASK')fail('CONFIRM_REQUIRED','Confirme le retrait de la démarche et de son suivi.');
  if(!f&&Object.hasOwn(change,'confirmation'))fail('INVALID_REQUEST','Confirmation inattendue.');
  const next={...state,items:state.items.filter(item=>item.id!==change.id)};
  if(state.version===2)next.followups=state.followups.filter(x=>x.taskId!==current.id);
  return next;
 }
 if(change.kind==='toggle'){
  if(!current.done&&f&&!followupReady(f))fail('INVALID_REQUEST','Termine l’action et reçois les réponses avant de clôturer.');
  return {...state,items:state.items.map(item=>item.id===change.id?{...item,done:!item.done}:item)};
 }
 if(!validTitle(change.title)||!validItemDate(current.tool,change.date))fail('INVALID_REQUEST','Titre ou date invalide.');
 return {...state,items:state.items.map(item=>item.id===change.id?{...item,title:change.title,date:change.date}:item)};
}

export function createWorkspaceService({store,verifySession}={}){
 if(!store||typeof store.read!=='function'||typeof store.transact!=='function'||typeof verifySession!=='function')
  throw new TypeError('A trusted server-side store and session verifier are mandatory.');
 return Object.freeze({
  async run(sessionHandle,request){
   // Authenticate before interpreting any command. The only possible
   // tenant comes from this trusted verifier and never from request data.
   const tenant=await authenticate(sessionHandle,verifySession);
   if(request===null||typeof request!=='object')fail('INVALID_REQUEST','Commande non reconnue.');
   switch(request.op){
    case 'read':{
     requireShape(request,['op']);return store.read(tenant);
    }
    case 'export':{
     requireShape(request,['op']);const current=store.read(tenant);requireExists(current);
     return {revision:current.revision,backup:encodePortable(current.state)};
    }
    case 'create':{
     requireShape(request,['op','expectedRevision']);requireRev(request);
     return store.transact(tenant,request.expectedRevision,before=>{
      if(before.exists)fail('ALREADY_EXISTS','Un espace est déjà ouvert.');
      return emptyWorkspace();
     });
    }
    case 'mutate':{
     requireShape(request,['op','expectedRevision','change']);requireRev(request);
     return store.transact(tenant,request.expectedRevision,before=>{
      requireExists(before);return applyMutation(before.state,request.change);
     });
    }
    case 'import':{
     requireShape(request,['op','expectedRevision','backup','replaceExisting']);requireRev(request);
     if(typeof request.replaceExisting!=='boolean')fail('INVALID_REQUEST','Choisis explicitement le mode de restauration.');
     const next=readPortable(request.backup);
     return store.transact(tenant,request.expectedRevision,before=>{
      if(before.exists&&(before.state.active.length||before.state.items.length)&&!request.replaceExisting)
       fail('REPLACE_REQUIRED','Confirme le remplacement de cet espace uniquement.');
      return next;
     });
    }
    case 'delete':{
     requireShape(request,['op','expectedRevision','confirmation']);requireRev(request);
     if(request.confirmation!=='DELETE_WORKSPACE')fail('CONFIRM_REQUIRED','Confirmation de suppression requise.');
     return store.transact(tenant,request.expectedRevision,before=>{requireExists(before);return null;});
    }
    default:fail('INVALID_REQUEST','Commande non reconnue.');
   }
  }
 });
}
