import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Script} from 'node:vm';
import {attachRelayTest,parseInvitation} from '../big-cthu-beta/tournee-relay-test-ui.js';
import {canonicalRhythm} from '../big-cthu-beta/tournee-inbox.js';
const algo={name:'ECDSA',namedCurve:'P-256'};
const token=Buffer.alloc(24,7).toString('base64url');
const code=Buffer.alloc(24,9).toString('base64url');
function container(){
 const fields=Object.fromEntries(['invitation','pair-form','retrieve','remove','result','pair'].map(f=>[f,{value:'',textContent:'',disabled:false,hidden:false}]));
 return {fields,isConnected:true,querySelector(q){return fields[q.split('"')[1]]}};
}
test('association locale séparée, relève signée puis réouverture et effacement',async()=>{
 const keys=await crypto.subtle.generateKey(algo,true,['sign','verify']);
 const pub=await crypto.subtle.exportKey('jwk',keys.publicKey);
 let saved,calls=[];
 const store=async(_mode,op)=>op({get:()=>saved,put:x=>{saved=x},delete:()=>{saved=undefined}});
 const client={
  async pair(d,c,jwk){assert.equal(d,token);assert.equal(c,code);assert(!Object.hasOwn(jwk,'d'));calls.push('pair');return {associated:true}},
  async pull(d,k){assert.equal(d,token);assert(!k.extractable);calls.push('pull');
   const iat=Date.now(),e={type:'big-cthu-tournee-rhythm-v1',id:code,aud:d,iat,exp:iat+30000,day:5,from:'2098-12-07'};
   e.sig=Buffer.from(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},keys.privateKey,canonicalRhythm(e))).toString('base64url');
   return e;
  }
 };
 const a=container(),f=a.fields;
 await attachRelayTest(a,{store,client,key:pub});
 assert.deepEqual(calls,[]);assert(f.retrieve.hidden);
 f.invitation.value=token+'.'+code;
 await f['pair-form'].onsubmit();
 assert.equal(f.invitation.value,'');assert(!f.retrieve.hidden);
 assert.deepEqual(Object.keys(saved).sort(),['id','key','ready']);
 assert.deepEqual(calls,['pair']);
 const b=container();
 await attachRelayTest(b,{store,client,key:pub});
 assert(!b.fields.retrieve.hidden);
 await b.fields.retrieve.onclick();
 assert.match(b.fields.result.textContent,/Consigne fictive reçue : vendredi/);
 assert.match(b.fields.result.textContent,/Aucun passage modifié/);
 assert.deepEqual(calls,['pair','pull']);
 await b.fields.remove.onclick();assert.equal(saved,undefined);
 assert(b.fields.retrieve.hidden);
});
test('la page de test ne peut ni ouvrir ni modifier une fiche',async()=>{
 const html=await readFile(new URL('../big-cthu-beta/tournee-complete.html',import.meta.url),'utf8');
 const js=html.split('<script type="text/plain" id="tour-source-js">')[1].split('</script>')[0];
 assert.doesNotThrow(()=>new Script(js));
 const ui=await readFile(new URL('../big-cthu-beta/tournee-relay-test-ui.js',import.meta.url),'utf8');
 assert.doesNotMatch(ui,/TOUR_STORE|secureState|tqCommit|tidel_|tqPreviewLocalRhythm|localStorage|sendBeacon/);
 assert.match(html,/Recevoir une consigne \(test\)/);
 assert.equal(parseInvitation(token+'.'+code+';'),null);
});
