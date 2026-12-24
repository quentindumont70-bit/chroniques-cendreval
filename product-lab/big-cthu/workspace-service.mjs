/**
 * The trusted boundary of the local product lab.
 * A future SERVER adapter must verify the opaque session independently.
 * There is no fake sign-in, HTTP handler, cookie implementation or
 * browser-side secret here. Simulated sessions live exclusively in tests.
 */
import {createHash,randomUUID} from 'node:crypto';
import {exact,validTool,validTitle,validId,validItemDate,validActive,MAX_ITEMS,emptyWorkspace,readPortable,encodePortable,fail} from './schema.mjs';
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
 if(change.kind==='remove'||change.kind==='toggle')requireShape(change,['kind','id']);
 else if(change.kind==='edit')requireShape(change,['kind','id','title','date']);
 else fail('INVALID_REQUEST','Commande non reconnue.');
 if(!validId(change.id))fail('INVALID_REQUEST','Identifiant d’élément invalide.');
 // This search is only inside a single trusted tenant's workspace.
 // The response for another tenant's ID is identical to a missing ID.
 const current=state.items.find(item=>item.id===change.id&&state.active.includes(item.tool));
 if(!current)fail('NOT_FOUND','Élément indisponible.');
 if(change.kind==='remove')return {...state,items:state.items.filter(item=>item.id!==change.id)};
 if(change.kind==='toggle')return {...state,items:state.items.map(item=>item.id===change.id?{...item,done:!item.done}:item)};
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
