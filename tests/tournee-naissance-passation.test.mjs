import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync,writeFileSync} from 'node:fs';
import * as S from '../big-cthu-beta/tournee-passation-scope-v4.js';
import * as L from '../big-cthu-beta/tournee-passation-link.js';
import {makePassationPdf} from '../big-cthu-beta/tournee-passation-pdf.mjs';
import {makePassationFile,openPassationFile} from '../big-cthu-beta/tournee-passation-file-v1.mjs';
const DAY='2026-12-30',NEXT='2026-12-31',now=Date.parse(DAY+'T10:00:00Z'),exp=Date.parse(NEXT+'T12:00:00Z');
const mk=(id,nais)=>({id,n:'FICTIF '+id,a:'Adresse fictive',h:'07h00',soins:'Test fictif',...(nais?{nais}:{})});
const A=mk('fic-a','1901-01-01'),B=mk('fic-b','1902-02-02'),C=mk('fic-c','1903-03-03'),X=mk('fic-x','1904-04-04');
function fixture(){
 const source={tidel_Pl:JSON.stringify([A,B,C,X]),'tidel_nais_fic-a':JSON.stringify('1911-11-11'),'tidel_nais_fic-c':'""','tidel_nais_fic-x':'"1914-04-04"','tidel_hx_2026-12-31':JSON.stringify({'fic-x':'06h30'})};
 const state=S.pickState(source,[DAY],[A.id,B.id,C.id]);state.tidel_Pl=JSON.stringify([A,B,C].map(p=>S.pickPatient(p,{[DAY]:p.soins})));
 return {source,packet:{version:3,days:[DAY],exp,on:{[DAY]:[A.id,B.id,C.id]},state,photos:{}}};
}
function view(g){
 const patients=JSON.parse(g.state.tidel_Pl);
 assert.deepEqual(patients.map(p=>[p.id,p.nais]),[[A.id,'1911-11-11'],[B.id,'1902-02-02'],[C.id,undefined]]);
 assert.ok(!Object.keys(g.state).some(k=>k.startsWith('tidel_nais_')));
 const serial=JSON.stringify(g);
 for(const absent of ['1901-01-01','01/01/1901','1903-03-03','03/03/1903','1904-04-04','04/04/1904','1914-04-04','04/04/1914','fic-x','06h30'])assert.ok(!serial.includes(absent),absent);
}
test('Période sélectionnée : date saisie exacte, ancien champ remplacé, effacement explicite, aucun patient/jour hors scope',()=>{
 const {source,packet}=fixture(),before=JSON.stringify({source,packet});
 const safe=S.checkPassation(packet);view(safe);view(L.checkPassation(packet));
 assert.equal(JSON.stringify({source,packet}),before);
 assert.throws(()=>S.checkPassation({...packet,state:{...packet.state,'tidel_nais_fic-x':'"1914-04-04"'}}),/hors période/);
});
test('Deux modules de compatibilité scellent et ouvrent une seule date sans doublon',async()=>{
 const {packet}=fixture();
 for(const module of [S,L]){
  const sealed=await module.sealPassation(packet);view(await module.openPassation(sealed,{now}));
  // Recipient can decrypt raw ciphertext; check minimization occurred BEFORE sealing,
  // not merely during openPassation's canonical readback.
  const [,secret,box64]=sealed.split('.'),box=module.fromB64u(box64),key=await crypto.subtle.importKey('raw',module.fromB64u(secret),'AES-GCM',false,['decrypt']);
  const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:box.subarray(0,12),additionalData:new TextEncoder().encode('TOURNEE-PASSATION-PERIODE-v3')},key,box.subarray(12));
  const decoded=await new Response(new Blob([plain]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
  view(JSON.parse(decoded));
 }
 const encrypted=await makePassationFile(packet,{now});
 view(await openPassationFile(encrypted.bytes,encrypted.code,{now}));
});
test('PDF réellement généré : une date exacte par fiche, pas de date ancienne ou hors période',()=>{
 const {packet}=fixture(),pdf=makePassationPdf(packet,{now});
 const text=[...Buffer.from(pdf.bytes).toString('latin1').matchAll(/<([a-f0-9]+)> Tj/g)].map(m=>Buffer.from(m[1],'hex').toString('latin1')).join('\n');
 assert.equal((text.match(/Naissance : 11\/11\/1911/g)||[]).length,1);assert.equal((text.match(/Naissance : 02\/02\/1902/g)||[]).length,1);
 for(const x of ['1901-01-01','01/01/1901','1903-03-03','03/03/1903','1904-04-04','04/04/1904','1914-04-04','04/04/1914','fic-x','06h30'])assert.ok(!text.includes(x),x);
 assert.equal(pdf.patients,3);assert.equal(pdf.photos,0);
 if(process.env.DOB_PDF_OUT)writeFileSync(process.env.DOB_PDF_OUT,pdf.bytes);
});
test('Fiche invité/titulaire : valeur exacte, sans âge dérivé, effacement explicite et date invalide',()=>{
 const {packet}=fixture(),g=S.checkPassation(packet);
 const html=readFileSync(new URL('../big-cthu-beta/tournee-complete.html',import.meta.url),'utf8');
 const a=html.indexOf('function naisOf(p){'),b=html.indexOf('function bdayHits(',a);
 const ctx={st:{get:(k,d)=>Object.hasOwn(g.state,'tidel_'+k)?JSON.parse(g.state['tidel_'+k]):d}};
 vm.runInNewContext(html.slice(a,b)+';globalThis.view=naisOf',ctx);
 const pats=JSON.parse(g.state.tidel_Pl);
 assert.equal(ctx.view(pats[0]),'1911-11-11');assert.equal(ctx.view(pats[1]),'1902-02-02');assert.equal(ctx.view(pats[2]),'');
 ctx.st.get=()=>'';assert.equal(ctx.view(A),'');ctx.st.get=()=> '1911-02-30';assert.equal(ctx.view(A),'');
 const invalid={...packet,state:{...packet.state,'tidel_nais_fic-a':'"1911-02-30"'}};
 assert.equal(JSON.parse(S.checkPassation(invalid).state.tidel_Pl)[0].nais,undefined);
 assert.match(html,/el\.readOnly=true;el\.disabled=true;el\.removeAttribute\('oninput'\);el\.removeAttribute\('onchange'\)/);
 assert.match(html,/\(\/naissance\/i\.test\(l\)&&!b\.querySelector\('input'\)\?\.value\)/);
});
