/**
 * TEST FIXTURE ONLY. Two opaque fictional identities and sessions.
 * Listen on ephemeral loopback ports; no auth route and no real credentials.
 * The CLI exposes the fixture to the separate Chromium test via stdout/stdin.
 * Never copy this file into public, deploy it or use its sessions for login.
 */
import {createServer} from 'node:http';
import {createServer as createTlsServer} from 'node:https';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {createInterface} from 'node:readline';
import {openWorkspaceStore} from '../../product-lab/big-cthu/sqlite-store.mjs';
import {createWorkspaceService} from '../../product-lab/big-cthu/workspace-service.mjs';
import {createWorkspaceHttpHandler,SESSION_COOKIE} from '../../product-lab/big-cthu/http-adapter.mjs';

export const A='fixture-http-alpha-opaque-A1',A2='fixture-http-alpha-opaque-A2',B='fixture-http-bravo-opaque-B1';
const alpha={issuer:'fictional.invalid/issuer',subject:'opaque-alpha'};
const bravo={issuer:'fictional.invalid/issuer',subject:'opaque-bravo'};
const fixturePage='<!doctype html><html lang="fr"><meta charset="utf-8"><title>Banc HTTP fictif</title><h1>Banc HTTP fictif — aucune connexion réelle</h1><p>Recette locale de développement uniquement.</p></html>';
const start=async (server,scheme='http')=>{await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});return scheme+'://127.0.0.1:'+server.address().port;};
const close=server=>new Promise(resolve=>{server.close(resolve);server.closeAllConnections();});
export async function startHttpFixture({overrideService,tls}={}){
 const store=openWorkspaceStore(),sessions=new Map([[A,alpha],[A2,alpha],[B,bravo]]);
 const service=overrideService||createWorkspaceService({store,verifySession:async handle=>sessions.get(handle)||null});
 let handler;
 const scheme=tls?'https':'http';
 const server=(options,fn)=>tls?createTlsServer({...options,...tls},fn):createServer(options,fn);
 const local=server({requestTimeout:7000,headersTimeout:5000,keepAliveTimeout:1000,maxHeaderSize:16000},(req,res)=>{
  if(req.url==='/bench'&&req.method==='GET'){
   res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(fixturePage);return;
  }
  void handler(req,res);
 });
 let base,other,otherBase;
 try{
  base=await start(local,scheme);handler=createWorkspaceHttpHandler({service,origin:base});
  other=server({},(req,res)=>{res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(fixturePage);});
  otherBase=await start(other,scheme);
 }catch(e){if(local.listening)await close(local);if(other?.listening)await close(other);store.close();throw e;}
 let ended=false;
 return {base,otherBase,cookieName:SESSION_COOKIE,sessions,
  revoke(handle){sessions.delete(handle);},
  async close(){if(ended)return;ended=true;await Promise.all([close(local),close(other)]);store.close();}
 };
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const tls=process.argv[2]==='--tls'?{key:readFileSync(process.argv[3]),cert:readFileSync(process.argv[4])}:undefined;
 const fixture=await startHttpFixture({tls});
 // Only synthetic handles; not credentials for any external app.
 process.stdout.write(JSON.stringify({base:fixture.base,otherBase:fixture.otherBase,cookieName:SESSION_COOKIE,A,A2,B})+'\n');
 const input=createInterface({input:process.stdin,terminal:false});
 input.on('line',line=>{
  if(line==='revoke-alpha'){fixture.revoke(A);process.stdout.write('{"revoked":true}\n');}
  else if(line==='stop'){input.close();}
 });
 input.on('close',async()=>{await fixture.close();});
 process.on('SIGTERM',async()=>{input.close();await fixture.close();});
}
