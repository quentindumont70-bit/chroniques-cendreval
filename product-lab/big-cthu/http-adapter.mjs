/**
 * Local HTTP boundary for the product lab, deliberately not a listener.
 * No authentication provider, no login, no real credentials, no public
 * route or preview connection. A test owns the loopback HTTP server.
 */
import {TextDecoder} from 'node:util';
import {plain,WorkspaceError,MAX_BACKUP_BYTES} from './schema.mjs';

export const SESSION_COOKIE='__Host-big-cthu-session';
// JSON.stringify escapes a portable JSON string by at most 2x; leave
// room for the command envelope. The inner portable limit is independent.
export const MAX_BODY_BYTES=MAX_BACKUP_BYTES*2+4096;
const WORKSPACE='/api/me/workspace',EXPORT=WORKSPACE+'/export';
const MUTATIONS=new Set(['create','mutate','import','delete']);
const STATUS={
 AUTH_REQUIRED:401,INVALID_REQUEST:400,INVALID_BACKUP:400,REPLACE_REQUIRED:409,
 CONFIRM_REQUIRED:400,NOT_FOUND:404,ALREADY_EXISTS:409,CONFLICT:409,CAPACITY:422,
 CORRUPT_WORKSPACE:503,STORE_UNAVAILABLE:503
};
const MESSAGES={
 AUTH_REQUIRED:'Session non authentifiée.',
 INVALID_REQUEST:'Commande invalide ou champs non autorisés.',
 INVALID_BACKUP:'Sauvegarde invalide.',
 REPLACE_REQUIRED:'Confirme le remplacement de cet espace uniquement.',
 CONFIRM_REQUIRED:'Confirmation de suppression requise.',
 NOT_FOUND:'Élément ou espace indisponible.',
 ALREADY_EXISTS:'Un espace existe déjà.',
 CONFLICT:'L’espace a changé. Recharge avant de réessayer.',
 CAPACITY:'Limite de l’espace atteinte.',
 CORRUPT_WORKSPACE:'Espace indisponible ; aucune modification confirmée.',
 STORE_UNAVAILABLE:'Service local indisponible.',
 FORBIDDEN_ORIGIN:'Origine non autorisée.',
 INVALID_HOST:'Hôte non autorisé.',
 PAYLOAD_TOO_LARGE:'Requête trop volumineuse.',
 UNSUPPORTED_MEDIA:'JSON UTF-8 requis.',
 METHOD_NOT_ALLOWED:'Méthode non autorisée.',
 INTERNAL_ERROR:'Service indisponible.'
};
class HttpError extends Error{
 constructor(status,code){super(code);this.status=status;this.code=code;}
}
const reject=(status,code)=>{throw new HttpError(status,code);};
function header(req,name){
 const values=[];
 for(let i=0;i<req.rawHeaders.length;i+=2)if(req.rawHeaders[i].toLowerCase()===name)values.push(req.rawHeaders[i+1]);
 if(values.length>1)reject(400,'INVALID_REQUEST');
 return values[0];
}
function canonicalLoopbackOrigin(value){
 let u;
 try{u=new URL(value);}catch{throw new TypeError('Canonical loopback origin required.');}
 if(value!==u.origin||!['http:','https:'].includes(u.protocol)||!['127.0.0.1','localhost','[::1]'].includes(u.hostname)||!u.port)
  throw new TypeError('This lab supports only an explicit HTTP(S) loopback origin.');
 return u;
}
function requestOrigin(req,origin){
 const host=header(req,'host');
 if(typeof host!=='string'||host.toLowerCase()!==origin.host.toLowerCase())reject(403,'INVALID_HOST');
 const claimed=header(req,'origin'),site=header(req,'sec-fetch-site');
 // No trust in X-Forwarded-Host, X-Forwarded-For or other proxy headers.
 // Same-site is NOT necessarily same-origin (different port/subdomain).
 if(claimed!==undefined&&claimed!==origin.origin)reject(403,'FORBIDDEN_ORIGIN');
 if(site!==undefined&&!['same-origin','none'].includes(site))reject(403,'FORBIDDEN_ORIGIN');
 // Origin is mandatory for every write, including a non-browser client.
 if(req.method==='POST'&&claimed!==origin.origin)reject(403,'FORBIDDEN_ORIGIN');
}
function sessionCookie(req){
 if(header(req,'authorization')!==undefined)reject(401,'AUTH_REQUIRED');
 const value=header(req,'cookie');
 if(typeof value!=='string'||value.length>8192)reject(401,'AUTH_REQUIRED');
 const found=[];
 for(const rawPart of value.split(';')){
  const part=rawPart.trim(),index=part.indexOf('=');
  if(index<0){if(part===SESSION_COOKIE)reject(401,'AUTH_REQUIRED');continue;}
  if(part.slice(0,index).trim()===SESSION_COOKIE)found.push(part.slice(index+1));
 }
 // Never accept another identity header, query argument or client body.
 // Cookie parsing is intentionally strict and does not decode aliases.
 if(found.length!==1||!/^[A-Za-z0-9._~-]{16,1024}$/.test(found[0]))reject(401,'AUTH_REQUIRED');
 return found[0];
}
function jsonBody(req){
 const type=header(req,'content-type'),encoding=header(req,'content-encoding');
 if(typeof type!=='string'||!/^application\/json(?:\s*;\s*charset\s*=\s*utf-8)?$/i.test(type)||
    (encoding!==undefined&&encoding.toLowerCase()!=='identity'))reject(415,'UNSUPPORTED_MEDIA');
 const length=header(req,'content-length');
 if(length!==undefined){
  if(!/^\d+$/.test(length)||!Number.isSafeInteger(Number(length)))reject(400,'INVALID_REQUEST');
  if(Number(length)>MAX_BODY_BYTES)reject(413,'PAYLOAD_TOO_LARGE');
 }
 return new Promise((resolve,rejectPromise)=>{
  let bytes=0,chunks=[],settled=false;
  const fail=(status,code)=>{
   if(settled)return;settled=true;chunks=[];rejectPromise(new HttpError(status,code));
  };
  req.on('data',chunk=>{
   if(settled)return;
   const data=Buffer.isBuffer(chunk)?chunk:Buffer.from(chunk);
   bytes+=data.length;
   if(bytes>MAX_BODY_BYTES){fail(413,'PAYLOAD_TOO_LARGE');return;}
   chunks.push(data);
  });
  req.on('aborted',()=>fail(400,'INVALID_REQUEST'));
  req.on('error',()=>fail(400,'INVALID_REQUEST'));
  req.on('end',()=>{
   if(settled)return;
   try{
    if(length!==undefined&&Number(length)!==bytes)throw Error();
    const text=new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks));
    const parsed=JSON.parse(text);
    if(!plain(parsed))throw Error();
    settled=true;chunks=[];resolve(parsed);
   }catch{fail(400,'INVALID_REQUEST');}
  });
 });
}
function headers(res){
 res.setHeader('Content-Type','application/json; charset=utf-8');
 res.setHeader('Cache-Control','no-store, private');
 res.setHeader('Pragma','no-cache');
 res.setHeader('Vary','Cookie, Origin, Sec-Fetch-Site');
 res.setHeader('X-Content-Type-Options','nosniff');
 res.setHeader('Referrer-Policy','no-referrer');
 res.setHeader('Content-Security-Policy',"default-src 'none'; frame-ancestors 'none'");
 res.setHeader('X-Frame-Options','DENY');
 res.setHeader('Cross-Origin-Resource-Policy','same-origin');
 // Intentionally no ACAO, wildcard, or CORS preflight.
}
function finish(res,status,payload){
 if(res.destroyed||res.writableEnded||res.headersSent)return;
 headers(res);res.statusCode=status;
 const body=JSON.stringify(payload);res.setHeader('Content-Length',Buffer.byteLength(body));res.end(body);
}
function report(res,err){
 let status=500,code='INTERNAL_ERROR';
 if(err instanceof HttpError){status=err.status;code=err.code;}
 else if(err instanceof WorkspaceError&&Object.hasOwn(STATUS,err.code)){status=STATUS[err.code];code=err.code;}
 // Return only our bounded public strings, never an exception message,
 // SQL error, stack, session token, provider identity or request body.
 finish(res,status,{error:{code,message:MESSAGES[code]||MESSAGES.INTERNAL_ERROR}});
}
export function createWorkspaceHttpHandler({service,origin}={}){
 if(!service||typeof service.run!=='function')throw new TypeError('Trusted workspace service required.');
 const permitted=canonicalLoopbackOrigin(origin);
 return async function workspaceHttp(req,res){
  try{
   requestOrigin(req,permitted);
   if(req.url!==WORKSPACE&&req.url!==EXPORT){
    if(typeof req.url==='string'&&(req.url.startsWith(WORKSPACE+'?')||req.url.startsWith(EXPORT+'?')))
     reject(400,'INVALID_REQUEST');
    reject(404,'NOT_FOUND');
   }
   if((req.url===WORKSPACE&&!['GET','POST'].includes(req.method))||(req.url===EXPORT&&req.method!=='GET')){
    res.setHeader('Allow',req.url===EXPORT?'GET':'GET, POST');reject(405,'METHOD_NOT_ALLOWED');
   }
   const session=sessionCookie(req);
   let request;
   if(req.method==='GET'){
    const length=header(req,'content-length');
    if((length!==undefined&&length!=='0')||header(req,'transfer-encoding')!==undefined)
     reject(400,'INVALID_REQUEST');
    request={op:req.url===EXPORT?'export':'read'};
   }else{
    request=await jsonBody(req);
    if(!MUTATIONS.has(request.op))reject(400,'INVALID_REQUEST');
   }
   const result=await service.run(session,request);
   finish(res,request.op==='create'?201:200,result);
  }catch(err){
   // Early rejections must not leave the incoming stream paused.
   // The listener must also set its request/header timeouts and rate limits.
   if(!req.complete&&!req.destroyed)req.resume();
   report(res,err);
  }
 };
}
