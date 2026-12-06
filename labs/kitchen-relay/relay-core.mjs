/* Kitchen relay laboratory: in-memory, fictitious records only. No browser storage access.
   Real data, network exposure and persistent storage require a separate release review. */
const scopes=['stock','macros','courses','menu'];
const kinds=['courses','menu','stock','journal','validate'];
const cap=20000, ttl=15*60*1000;
const clean=(s,n)=>typeof s==='string'&&s.trim().length>0&&s.length<=n&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(s);
export function createRelay({clock=()=>Date.now(),makeId}={}){
 if(typeof makeId!=='function')throw Error('Secure ID generator required');
 let revision=0, reports=new Map(), proposal=null;
 const validTime=n=>Number.isSafeInteger(n)&&n>=0;
 const reply=(status,data={})=>({status,revision,...data});
 function purge(){const now=clock();for(const [scope,r] of reports)if(r.expiresAt<=now){reports.delete(scope);revision++}if(proposal?.state==='pending'&&proposal.expiresAt<=now){proposal={...proposal,state:'expired',finishedAt:now};revision++}}
 function get(role,scope){
  if(role!=='assistant'&&role!=='device')return reply('forbidden');
  purge();if(!scopes.includes(scope))return reply('invalid');
  const r=reports.get(scope);return r?reply('ok',{report:{...r}}):reply('missing');
 }
 function publish(role,body){
  if(role!=='device')return reply('forbidden');
  purge();if(!body||body.expectedRevision!==revision)return reply('stale');
  if(!scopes.includes(body.scope)||!clean(body.text,cap)||!validTime(body.capturedAt)||body.capturedAt>clock()||clock()-body.capturedAt>ttl||!body.text.startsWith('DEMO FICTIVE KITCHEN\n'))return reply('invalid');
  const r={scope:body.scope,text:body.text,capturedAt:body.capturedAt,expiresAt:clock()+ttl};reports.set(body.scope,r);revision++;return reply('ok',{report:{...r}});
 }
 function propose(role,body){
  if(role!=='assistant')return reply('forbidden');
  purge();if(!body||body.expectedRevision!==revision)return reply('stale');
  if(proposal?.state==='pending')return reply('busy');
  if(!kinds.includes(body.kind)||!clean(body.command,5000)||!body.command.startsWith('DEMO FICTIVE KITCHEN\n'))return reply('invalid');
  const id=makeId();if(!clean(id,100))return reply('invalid');
  proposal={id,kind:body.kind,command:body.command,state:'pending',createdAt:clock(),expiresAt:clock()+ttl};revision++;return reply('ok',{proposal:{...proposal}});
 }
 function readProposal(role){
  if(role!=='assistant'&&role!=='device')return reply('forbidden');purge();return reply('ok',{proposal:proposal?{...proposal}:null});
 }
 function acknowledge(role,body){
  if(role!=='device')return reply('forbidden');
  purge();if(!body||body.expectedRevision!==revision)return reply('stale');
  if(!proposal||proposal.state!=='pending'||body.id!==proposal.id||!['accepted','refused'].includes(body.decision))return reply('invalid');
  // Acknowledgment records a fictitious decision only; no Kitchen writes occur.
  proposal={...proposal,state:body.decision,finishedAt:clock()};revision++;return reply('ok',{proposal:{...proposal}});
 }
 function revoke(role,body){
  if(role!=='device')return reply('forbidden');purge();if(!body||body.expectedRevision!==revision)return reply('stale');reports.clear();proposal=null;revision++;return reply('ok');
 }
 return {get,publish,propose,readProposal,acknowledge,revoke};
}
