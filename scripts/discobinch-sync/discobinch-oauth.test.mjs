import test from 'node:test';
import assert from 'node:assert/strict';
import {createDiscobinchGoogleSetup,DISCObinchScope} from './discobinch-oauth.mjs';
function fixture(){
 let o,selection;const f={calls:0};
 const oauth2={initTokenClient:v=>{o=v;return {requestAccessToken(){}}},hasGrantedAllScopes:(r,s)=>r.scope===s};
 class DocsView{setMode(){}setMimeTypes(x){f.mime=x}}
 class PickerBuilder{
  setOrigin(){return this}setAppId(){return this}setDeveloperKey(){return this}setOAuthToken(){return this}
  addView(){return this}setCallback(cb){selection=cb;return this}build(){return {setVisible(){}}}
 }
 const google={accounts:{oauth2},picker:{DocsView,PickerBuilder,ViewId:{DOCS:'docs'},DocsViewMode:{LIST:'list'},Response:{ACTION:'action',DOCUMENTS:'docs'},Action:{CANCEL:'cancel',PICKED:'picked'},Document:{ID:'id'}}};
 const fileId='fixture-file-id-2026';
 const config={google,clientId:'fixture.apps.googleusercontent.com',projectNumber:'123456789',pickerKey:'AIza012345678901234567890123',fileId,origin:'https://quentindumont70-bit.github.io',fetcher:async()=>{f.calls++;return {ok:true,text:async()=>JSON.stringify({schema:'discobinch-outbox-v1',commands:[]})}}};
 return {config,f,fileId,request:()=>o,token:(result={access_token:'fixture-token-not-real-0000',scope:DISCObinchScope})=>o.callback(result),pick:result=>selection(result)};
}
test('consentement borné à drive.file et boîte de lecture sans écriture',async()=>{
 const x=fixture();const p=createDiscobinchGoogleSetup(x.config).authorize();
 assert.equal(x.request().scope,DISCObinchScope);assert.equal(x.request().include_granted_scopes,false);
 x.token();assert.equal(x.f.mime,'application/json');
 x.pick({action:'picked',docs:[{id:x.fileId}]});x.pick({action:'picked',docs:[{id:x.fileId}]});
 assert.deepEqual(await p,[]);assert.equal(x.f.calls,1);
});
test('un autre fichier ou un refus n’est jamais lu',async()=>{
 const x=fixture();const a=createDiscobinchGoogleSetup(x.config);
 const p=a.authorize();x.token();x.pick({action:'picked',docs:[{id:'other-private-file'}]});await assert.rejects(p,/pas la file/);
 const q=a.authorize();x.token({error:'access_denied'});await assert.rejects(q,/non accordée/);
 const j=a.authorize();x.token();x.pick({action:'cancel'});await assert.rejects(j,/annulée/);
 assert.equal(x.f.calls,0);
});
