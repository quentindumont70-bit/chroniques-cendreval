/**
 * Private service-lab schema. Compatible with the static Découverte V1/V2/V3
 * JSON export; no account or credential fields in a portable workspace.
 * This module is NOT a public API, a browser auth adapter or a migration job.
 */
export const TOOLS=Object.freeze(['agenda','courses','maison']);
export const MAX_ITEMS=300;
export const MAX_FOLLOWUPS=50;
export const MAX_BACKUP_BYTES=400_000;
export const plain=value=>value!==null&&typeof value==='object'&&
  (Object.getPrototypeOf(value)===Object.prototype||Object.getPrototypeOf(value)===null);
export const exact=(value,keys)=>plain(value)&&Reflect.ownKeys(value).length===keys.length&&
  keys.every(key=>Object.hasOwn(value,key));
export const validTool=tool=>TOOLS.includes(tool);
export const validId=id=>typeof id==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(id);
export const validTitle=title=>typeof title==='string'&&title.trim()===title&&title.length>=1&&title.length<=160;
export function validDate(value){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
 const d=new Date(value+'T00:00:00Z');
 return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===value&&value>='1900-01-01'&&value<='2200-12-31';
}
export const validItemDate=(tool,date)=>tool==='courses'?date==='':tool==='agenda'?validDate(date):date===''||validDate(date);
export function validItem(x){
 return exact(x,['id','tool','title','date','done'])&&validId(x.id)&&validTool(x.tool)&&validTitle(x.title)&&
   typeof x.done==='boolean'&&validItemDate(x.tool,x.date);
}
export function validActive(active){
 return Array.isArray(active)&&active.length<=TOOLS.length&&[...active].every(validTool)&&new Set(active).size===active.length;
}
export const validReplyLabel=v=>validTitle(v)&&v.length<=100;
export const validReply=r=>exact(r,['id','label','receivedAt','remindedAt'])&&validId(r.id)&&validReplyLabel(r.label)&&
 (r.receivedAt===''||validDate(r.receivedAt))&&(r.remindedAt===''||validDate(r.remindedAt));
export const validFollowup=f=>exact(f,['taskId','action','replies'])&&validId(f.taskId)&&exact(f.action,['title','done'])&&
 validTitle(f.action.title)&&typeof f.action.done==='boolean'&&Array.isArray(f.replies)&&f.replies.length>=1&&f.replies.length<=2&&
 [...f.replies].every(validReply)&&new Set(f.replies.map(r=>r.id)).size===f.replies.length&&
 new Set(f.replies.map(r=>r.label.toLocaleLowerCase('fr'))).size===f.replies.length;
export const followupReady=f=>!!f&&f.action.done&&f.replies.every(r=>!!r.receivedAt);
export function validWorkspace(s){
 if(!plain(s)||!(s.version===1?exact(s,['version','active','items']):s.version===2&&exact(s,['version','active','items','followups'])))return false;
 if(!validActive(s.active)||!Array.isArray(s.items)||s.items.length>MAX_ITEMS||![...s.items].every(validItem)||new Set(s.items.map(x=>x.id)).size!==s.items.length)return false;
 if(s.version===1)return true;
 return Array.isArray(s.followups)&&s.followups.length<=MAX_FOLLOWUPS&&[...s.followups].every(f=>{
  if(!validFollowup(f))return false;
  const item=s.items.find(x=>x.id===f.taskId);
  return item?.tool==='maison'&&(!item.done||followupReady(f));
 })&&new Set(s.followups.map(f=>f.taskId)).size===s.followups.length;
}
export function emptyWorkspace(){return {version:1,active:[],items:[]};}
export class WorkspaceError extends Error{
 constructor(code,message){super(message);this.name='WorkspaceError';this.code=code;}
}
export function fail(code,message){throw new WorkspaceError(code,message);}
export function readPortable(backup){
 if(typeof backup!=='string'||Buffer.byteLength(backup,'utf8')>MAX_BACKUP_BYTES)
  fail('INVALID_BACKUP','Sauvegarde invalide ou trop volumineuse.');
 let value;
 try{value=JSON.parse(backup);}catch{fail('INVALID_BACKUP','Sauvegarde JSON invalide.');}
 if(!validWorkspace(value))fail('INVALID_BACKUP','Format de sauvegarde non reconnu.');
 return value;
}
export function encodePortable(s){
 if(!validWorkspace(s))fail('CORRUPT_WORKSPACE','Espace local illisible.');
 const text=JSON.stringify(s);
 if(Buffer.byteLength(text,'utf8')>MAX_BACKUP_BYTES)fail('CAPACITY','Espace trop volumineux.');
 return text;
}
