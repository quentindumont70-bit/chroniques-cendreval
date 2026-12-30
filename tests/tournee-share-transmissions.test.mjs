import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync,writeFileSync} from 'node:fs';
import {webcrypto} from 'node:crypto';
import {checkPassation,pickState,pickPatient} from '../big-cthu-beta/tournee-passation-scope-v4.js';
import {makePassationPdf} from '../big-cthu-beta/tournee-passation-pdf.mjs';
import {makePassationFile,openPassationFile} from '../big-cthu-beta/tournee-passation-file-v1.mjs';
const html=readFileSync(new URL('../big-cthu-beta/tournee-complete.html',import.meta.url),'utf8');
const clip=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);assert.ok(i>=0&&j>i);return html.slice(i,j)};
const d1='2026-12-30',d2='2026-12-31',outside='2027-01-03',now=Date.parse(d1+'T11:00:00Z'),at=new Date(now).toISOString();
const mk=(id,nais)=>({id,n:'PATIENT FICTIF '+id,a:'Adresse fictive '+id,h:'07h00',soins:'Test fictif',nais});
const A=mk('fic-a','1901-01-01'),B=mk('fic-b','1902-02-02'),C=mk('fic-c','1903-03-03');
const key='tidel_share_transmissions_v1';
const on={[d1]:[A.id,B.id],[d2]:[B.id,C.id]};
function setup({failFirst=false,external=false,readbackFail=false}={}){
 let records={},durable={},writes=0,flushes=0;
 const ctx={crypto:webcrypto,TextEncoder,SECURE_KEY:'COFFRE_FICTIF',secureLastWrittenRecord:'raw-saved',tqBusy:false,
  localStorage:{getItem:k=>external?'raw-modified':'raw-saved'},
  TOUR_STORE:{getItem:k=>readbackFail&&writes>0?'unexpected':records[k]??null,setItem:(k,v)=>{writes++;records[k]=v},removeItem:k=>{writes++;delete records[k]}},
  ensureVaultSaved:async()=>{flushes++;if(failFirst&&flushes===1)throw Error('quota fictif');durable=JSON.parse(JSON.stringify(records))}};
 vm.runInNewContext(clip('async function tqCommitVaultKey(','async function tqSaveWeeks(')+clip('const TQ_SHARE_TX_KEY=','async function tqShareTxMount(')+';globalThis.view={tqShareTxRead,tqShareTxBinding,tqShareTxScope,tqShareTxProject,tqShareTxCommit}',ctx);
 return {V:ctx.view,ctx,states:()=>structuredClone({writes,flushes,records,durable}),seed:(k,v)=>{records[k]=v;durable[k]=v}};
}
async function fixture(V){
 const tag=async p=>({id:p.id,binding:await V.tqShareTxBinding(p)});
 const make=async(id,day,ps,text)=>({id,day,at,tags:await Promise.all(ps.map(tag)),text});
 return [
  await make('row-one',d1,[A],'TRANS_FICTIF_A_30'),
  await make('row-two',d1,[A,B],'TRANS_FICTIF_AB_30'),
  await make('row-three',d2,[B,C],'TRANS_FICTIF_BC_31'),
  await make('row-outside',outside,[A],'HORS_DATE_FICTIF'),
  await make('row-mixed',d1,[A,C],'HORS_TAG_FICTIF'),
  await make('row-old',d1,[{...B,a:'Ancienne adresse fictive'}],'HORS_IDENTITE_FICTIF'),
 ];
}
test('Scope strict : date cible, tag autorisé le jour même, identité inchangée, texte multitag tout-ou-rien',async()=>{
 const {V}=setup(),rows=await fixture(V),before=JSON.stringify(rows),scope=await V.tqShareTxScope(V.tqShareTxRead(before),[d1],on,[A,B,C]);
 assert.deepEqual(Array.from(scope.included,x=>x.id),['row-one','row-two']);
 assert.deepEqual(Array.from(scope.excluded,x=>x.id),['row-mixed','row-old']);
 const local={tidel_Pl:JSON.stringify([A,B,C]),[key]:before,'tidel_pn_fic-a':'"NOTE_LOCALE_FICTIVE"','tidel_notes_gen':'"GENERAL_PERSONNEL_FICTIF"','tidel_nais_fic-a':'"1911-11-11"'};
 const picked=pickState(local,[d1],[A.id,B.id]);picked.tidel_Pl=JSON.stringify([A,B].map(p=>pickPatient(p,{[d1]:p.soins})));
 const snapshot=JSON.stringify(picked),next=V.tqShareTxProject(picked,scope.included);
 assert.equal(JSON.stringify(picked),snapshot);assert.equal(JSON.stringify(rows),before);
 assert.match(JSON.parse(next['tidel_pn_fic-a']),/NOTE_LOCALE_FICTIVE\n\nTransmission à partager du 2026-12-30 : TRANS_FICTIF_A_30/);
 assert.equal(JSON.parse(next['tidel_pn_fic-b']),'Transmission à partager du 2026-12-30 : TRANS_FICTIF_AB_30');
 for(const item of ['HORS_DATE_FICTIF','HORS_TAG_FICTIF','HORS_IDENTITE_FICTIF','TRANS_FICTIF_BC_31','GENERAL_PERSONNEL_FICTIF',key])assert.ok(!JSON.stringify(next).includes(item),item);
 assert.equal(local['tidel_pn_fic-a'],'"NOTE_LOCALE_FICTIVE"');assert.equal(local[key],before);
 const full=await V.tqShareTxScope(rows,[d1,d2],on,[A,B,C]);assert.equal(full.included.length,3);assert.equal(full.excluded.length,2);
});
test('Enregistrer, éditer, supprimer dans le coffre existant : CAS, contrôle chiffré existant appelé, readback et rollback',async()=>{
 const H=setup(),[row]=await fixture(H.V);
 await H.V.tqShareTxCommit(null,[row],()=>true);let first=H.states();assert.equal(first.writes,1);assert.equal(first.flushes,1);assert.equal(first.records[key],first.durable[key]);
 const updated={...row,text:'EDIT_FICTIF'};await H.V.tqShareTxCommit(first.records[key],[updated],()=>true);let second=H.states();assert.equal(JSON.parse(second.durable[key])[0].text,'EDIT_FICTIF');
 await H.V.tqShareTxCommit(second.records[key],[],()=>true);assert.equal(H.states().durable[key],'[]');
 await assert.rejects(H.V.tqShareTxCommit(first.records[key],[row],()=>true),/changé/);assert.equal(H.states().writes,3);
 const stale=setup({external:true});await assert.rejects(stale.V.tqShareTxCommit(null,[row],()=>true),/changé/);assert.equal(stale.states().writes,0);
 const failure=setup({failFirst:true});failure.seed(key,'[]');await assert.rejects(failure.V.tqShareTxCommit('[]',[row],()=>true),/rétablies/);assert.equal(failure.states().durable[key],'[]');assert.equal(failure.states().records[key],'[]');
 const uncertain=setup({readbackFail:true});await assert.rejects(uncertain.V.tqShareTxCommit(null,[row],()=>true),/non confirmé/);
});
test('Entrées invalides refusées : date impossible, aucun tag, doublons, texte trop long; zéro écriture',async()=>{
 const H=setup(),[row]=await fixture(H.V);
 for(const bad of [{...row,day:'2026-02-30'},{...row,tags:[]},{...row,tags:[row.tags[0],row.tags[0]]},{...row,text:'a'.repeat(1001)},{...row,tags:[{id:A.id,binding:'wrong'}]}])assert.throws(()=>H.V.tqShareTxRead(JSON.stringify([bad])),/illisible/);
 assert.throws(()=>H.V.tqShareTxRead(JSON.stringify([row,row])),/illisible/);
 await assert.rejects(H.V.tqShareTxCommit(null,[row],()=>false),/changé/);assert.equal(H.states().writes,0);
});
test('Vrai PDF et dossier chiffré : texte daté exact sur fiches autorisées, photo et naissance indépendantes',async()=>{
 const H=setup(),rows=await fixture(H.V),scope=await H.V.tqShareTxScope(rows,[d1],on,[A,B,C]);
 const state=H.V.tqShareTxProject({tidel_Pl:JSON.stringify([A,B]),'tidel_nais_fic-a':'"1911-11-11"'},scope.included);
 // 16×12 synthetic RGB gradient, valid JPEG; embedded so CI needs no untracked fixture.
 const photoBytes=Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAcFBQYFBAcGBgYIBwcICxILCwoKCxYPEA0SGhYbGhkWGRgcICgiHB4mHhgZIzAkJiorLS4tGyIyNTEsNSgsLSz/2wBDAQcICAsJCxULCxUsHRkdLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCz/wAARCAAMABADAREAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDz/SfBX3f3X6VjTrnLlucbancaT4K+7+6/Su+nXP0fLc421O40nSrT5f3dfMU5s/mjLcTU01O40nSrT5f3dd9ObP0fLcTU01P/2Q==','base64');
 const photo='data:image/jpeg;base64,'+photoBytes.toString('base64');
 const packet={version:3,days:[d1],exp:Date.parse(d2+'T12:00:00Z'),on:{[d1]:[A.id,B.id]},state,photos:{[A.id]:[photo]}};
 const p=makePassationPdf(packet,{now}),txt=[...Buffer.from(p.bytes).toString('latin1').matchAll(/<([a-f0-9]+)> Tj/g)].map(m=>Buffer.from(m[1],'hex').toString('latin1')).join('\n');
 assert.equal((txt.match(/TRANS_FICTIF_A_30/g)||[]).length,1);assert.equal((txt.match(/TRANS_FICTIF_AB_30/g)||[]).length,2);assert.match(txt,/Naissance : 11\/11\/1911/);assert.doesNotMatch(txt,/HORS_|TRANS_FICTIF_BC_31|1901-01-01|01\/01\/1901/);
 assert.equal(p.photos,1);assert.deepEqual(Buffer.from(p.photoDigests[0].bytes),photoBytes);assert.notEqual(Buffer.from(p.bytes).indexOf(photoBytes),-1,'exact JPEG stream embedded in PDF');
 const encrypted=await makePassationFile(packet,{now}),opened=await openPassationFile(encrypted.bytes,encrypted.code,{now});
 assert.equal(opened.state['tidel_pn_fic-a'],checkPassation(packet).state['tidel_pn_fic-a']);assert.deepEqual(opened.photos[A.id],[photo]);assert.ok(!JSON.stringify(opened).includes(key));
 if(process.env.TX_PDF_OUT)writeFileSync(process.env.TX_PDF_OUT,p.bytes);
});
test('Le parcours réel exige l’étape de revue, bloque une saisie inachevée, vérifie l’état source avant remise du fichier',()=>{
 assert.match(html,/if\(!reviewed\|\|!patients\.length\)\{[\s\S]*?tqShareTxMount\(txPane,[\s\S]*?afterPrepare:\(\)=>\{if\(!exclusionsPending\(\)\)void remGuestCompletePdfOpen\(selection,true,exclusionIntent\)\}\}\);[\s\S]*?return;/);
 assert.match(html,/prepare\.disabled=blocked\|\|saving\|\|tqShareTxBusy\|\|dirty/);
 assert.match(html,/JSON\.stringify\(freshSource\)===JSON\.stringify\(source\)/);
 assert.match(html,/state=tqShareTxProject\(state,txScope\.included\)/);
 assert.match(html,/onclick="tqShareTxOpen\(\)"/);
 assert.doesNotMatch(clip('const TQ_SHARE_TX_KEY=','async function remGuestCompletePdfOpen'),/fetch\(|sendBeacon|XMLHttpRequest/);
});
