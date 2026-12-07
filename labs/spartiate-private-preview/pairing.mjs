
const TTL=5*60*1000;
const APPROVAL_TTL=5*60*1000;
const isHex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const isId=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(x);
const timestamp=x=>Number.isSafeInteger(x)&&x>=0;
// Pure server-side state machine. Identity and digests must come from trusted adapters.
// No HTTP endpoints, no data-sharing permissions, no access tokens.
function issue({owner,id,digest,now}){
 if(!isId(owner)||!isId(id)||!isHex(digest)||!timestamp(now)||!timestamp(now+TTL))throw Error('invalid issue');
 return {id,owner,digest,state:'issued',revision:0,expires:now+TTL,device:null,permissions:[]};
}
function transition(record,action,{now,owner,device,digest,revision,equal}={}){
 const fail=reason=>({ok:false,reason,record});
 if(!record||!timestamp(now)||!Number.isSafeInteger(revision)||revision!==record.revision)return fail('conflict');
 if(record.state==='revoked')return fail('revoked');
 if(action==='revoke'){
  if(owner!==record.owner)return fail('denied');
  return {ok:true,record:{...record,state:'revoked',digest:null,permissions:[],revision:revision+1}};
 }
 if(action==='claim'){
  if(record.state!=='issued'||now>=record.expires||!isId(device)||!isHex(digest)||typeof equal!=='function'||!equal(record.digest,digest))return fail('invalid or expired ticket');
  return {ok:true,record:{...record,state:'pending',digest:null,device,expires:now+APPROVAL_TTL,revision:revision+1}};
 }
 if(action==='approve'||action==='reject'){
  if(owner!==record.owner)return fail('denied');
  if(record.state!=='pending'||now>=record.expires||device!==record.device)return fail('invalid or expired request');
  return {ok:true,record:{...record,state:action==='approve'?'associated':'revoked',digest:null,permissions:[],revision:revision+1,expires:null}};
 }
 return fail('unknown action');
}
export {TTL,APPROVAL_TTL,issue,transition};
