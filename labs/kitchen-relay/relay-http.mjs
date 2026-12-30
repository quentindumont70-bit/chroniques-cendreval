/* LOCAL LAB ONLY. Not an internet-facing server or MCP endpoint. */
import {createServer} from 'node:http';
import {randomUUID,timingSafeEqual} from 'node:crypto';
import {createRelay} from './relay-core.mjs';
import {createRouter} from './relay-router.mjs';
export function createLabServer({deviceToken,assistantToken,clock=()=>Date.now()}){
 const tokenOK=t=>typeof t==='string'&&/^[A-Za-z0-9_-]{43,128}$/.test(t);
 if(!tokenOK(deviceToken)||!tokenOK(assistantToken)||deviceToken===assistantToken)throw Error('Two distinct random tokens required');
 const equal=(a,b)=>a.length===b.length&&timingSafeEqual(Buffer.from(a),Buffer.from(b));
 const authenticate=header=>{
  const m=typeof header==='string'&&/^Bearer ([A-Za-z0-9_-]{43,128})$/.exec(header);
  if(!m)return null;
  if(equal(m[1],deviceToken))return 'device';
  if(equal(m[1],assistantToken))return 'assistant';
  return null;
 };
 const dispatch=createRouter({relay:createRelay({clock,makeId:randomUUID}),authenticate,clock});
 return createServer(async(req,res)=>{
  const reply=(status,body)=>{if(res.destroyed||res.headersSent)return;res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(body))};
  // Refuse browser-originated requests: this lab is a local HTTP client test, not a PWA bridge.
  if(req.headers.origin||!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress))return reply(403,{status:'forbidden'});
  if(req.method!=='POST')return reply(405,{status:'method-not-allowed'});
  if(!authenticate(req.headers.authorization))return reply(401,{status:'unauthorized'});
  if(req.headers['content-type']!=='application/json')return reply(415,{status:'unsupported-media-type'});
  let size=0,chunks=[];
  try{
   for await(const chunk of req){size+=chunk.length;if(size>4096){reply(413,{status:'too-large'});req.destroy();return}chunks.push(chunk)}
   const body=JSON.parse(Buffer.concat(chunks).toString('utf8'));
   const result=dispatch({method:req.method,path:req.url,authorization:req.headers.authorization,body});
   reply(result.status,result.result);
  }catch{reply(400,{status:'invalid'})}
 });
}
