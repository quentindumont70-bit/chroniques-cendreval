import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {webcrypto} from 'node:crypto';
const html=readFileSync(new URL('../big-cthu-beta/tournee-complete.html',import.meta.url),'utf8');
const ui=readFileSync(new URL('../big-cthu-beta/tournee-photo-future-ui.js',import.meta.url),'utf8');
const getSection=(a,b)=>{const x=html.indexOf(a),y=html.indexOf(b,x+a.length);assert(x>=0&&y>x);return html.slice(x,y)};
const ids=['tour-recovery-photos','future-photo-confirmed','future-photo-confirmed-detail','tour-photo-backup-heading','tour-photo-diagnostic','future-photo-pass','future-photo-export','future-photo-file','future-photo-verify','future-photo-preview','future-photo-apply','future-photo-status','tour-recovery-close','tour-recovery-direct','tour-recovery-launch','tour-security-gate','tour-photo-quick','tour-photo-backup-card','tour-saved-status','tour-storage-surface','future-photo-auto-save','future-photo-setup','future-photo-setup-heading','future-photo-recovery-code','future-photo-copy-code','future-photo-copy-result','future-photo-code-kept','future-photo-code-activate','future-photo-code-cancel','future-photo-reuse-code'];
for(const id of ids)assert.equal([...html.matchAll(new RegExp('id="'+id+'"','g'))].length,1,id+' unique');
assert.match(html,/body\.tournee-guest #tour-save-strip,/);assert.match(html,/id="tour-photo-quick" hidden/);assert.match(html,/id="tour-photo-backup-card" hidden/);assert.match(html,/if\(photoQuick\)photoQuick.hidden=false/);
assert(html.indexOf('id="tour-photo-backup-card"')<html.indexOf('id="tour-saved-status"'));
assert.match(html,/id="tour-recovery-photos">📷 Sauvegarder mes photos/);
assert.match(html,/getElementById\('tour-recovery-photos'\)\.addEventListener\('click',openTourPhotoRecovery\)/);
class Element{constructor(id){this.id=id;this.textContent='';this.value='';this.listeners={};this.files=[];this.hidden=true;this.disabled=false;this.focused=false;this.scrollTop=9;this.scrolled=false;}addEventListener(n,f){const previous=this.listeners[n];this.listeners[n]=previous?async(...args)=>{await previous(...args);return f(...args)}:f;}focus(){this.focused=true;}scrollIntoView(){this.scrolled=true;}remove(){}click(){return this.listeners.click?.()}}
function fixture(){
 const els=new Map(ids.map(id=>[id,new Element(id)])),events={},e=id=>els.get(id);
 const generated='TQ1-FICTIF-ONLY-TEST';let availableCode=null,activated=0,broken=false,copyCalls=0;
 let result={matches:true,fileVerifiedCount:2,currentVerifiedCount:2,excluded:{legacy:1}},throwVerify=false, exports=0,verifies=0,restores=0,applied=0,removed=0,allowDelete=false,opened=0,clicked=0,revoke=0;
 const document={getElementById:e,addEventListener:(n,f)=>events[n]=f,dispatchEvent:event=>events[event.type]?.(),body:{appendChild(){}},createElement:()=>({click(){clicked++},remove(){}})};
 const module={exportFuturePhotoBundle:async(o,secret)=>{assert(['purely-fictitious-test-pass',generated].includes(secret));exports++;return {text:'{}',photoCount:2,excluded:{legacy:1}}},verifyFuturePhotoCopy:async(text,secret,o)=>{verifies++;assert(['purely-fictitious-test-pass',generated].includes(secret));if(throwVerify)throw Error('wrong');return result},previewFuturePhotoRestore:async()=>{restores++;return {add:1,identical:0}},restoreFuturePhotoBundle:async()=>{applied++;return {added:1,identical:0}}};
 const codeModule={indexedDbPhotoCodeStore:()=>({get:async()=>availableCode||undefined}),readPhotoRecoveryCode:async()=>{if(broken)throw Error('wrong');return availableCode},generatePhotoRecoveryCode:()=>generated,validPhotoRecoveryCode:s=>s===generated,activatePhotoRecoveryCode:async(store,key,code,confirmed,valid)=>{assert(confirmed&&valid());if(availableCode)throw Error('already');availableCode=code;activated++}};
 const key={},ctx=vm.createContext({document,window:{},navigator:{clipboard:{writeText:async code=>{assert.equal(code,generated);copyCalls++}}},fixtureCodeModule:codeModule,Date,Number,Object,JSON,Blob,Event,crypto:webcrypto,TextEncoder,Uint8Array,secureBooted:true,secureKey:key,secureConflictDetected:false,secureSavedGen:1,secureGen:1,secureState:{tidel_Pl:'[]'},CFG:{ref:false},report(){opened++},confirm:()=>allowDelete,tqPhotoBackend:{},tqEnsureLocalPhotos:async()=>{},toast(){},fiche(){},P:[{id:'FICTIF',n:'TEST'}],curF:'FICTIF',LOCALPH:{FICTIF:[{id:'FICTIF',url:'test-url'}]},PH:{},localPhotoWriting:false,
 localPhotoContext:()=>({key}),localPhotoContextValid:()=>true,localPhotoRender(){},localStorage:{getItem:()=> 'snapshot'},SECURE_KEY:'test',secureLastWrittenRecord:'snapshot',button:{isConnected:true,dataset:{pid:'FICTIF',id:'FICTIF'},closest:()=>({querySelector:()=>({getAttribute:()=> 'test-url'})})},
 fixturePhotoStore:{removeVerifiedLocalPhoto:async(_db,_key,_patient,_photo,valid)=>{assert(valid());removed++}},URL:{createObjectURL:()=> 'blob:fictif',revokeObjectURL(){revoke++}},setTimeout:()=>{},fixtureModule:module});
 vm.runInContext(getSection('function tourPatientCountFrom(','function tourBackupEquivalent'),ctx);
 vm.runInContext(getSection('async function localPhotoDel(','async function tqReviewLegacyPhotos').replace('import("./tournee-photo-store.js")','Promise.resolve(fixturePhotoStore)'),ctx);
 const closeLine=html.match(/document\.getElementById\('tour-recovery-close'\)\.addEventListener\('click',\(\)=>\{[^\n]*\}\);/)[0];vm.runInContext(closeLine,ctx);
 vm.runInContext(ui.replaceAll("import('./tournee-photo-future-backup.mjs')","Promise.resolve(fixtureModule)").replaceAll("import('./tournee-photo-backup-code.mjs')","Promise.resolve(fixtureCodeModule)"),ctx);
 const press=async id=>{e('future-photo-pass').value='purely-fictitious-test-pass';await e(id).listeners.click();await new Promise(r=>setImmediate(r));assert.equal(e('future-photo-pass').value,'')};
 const click=async id=>{await e(id).listeners.click();await new Promise(r=>setImmediate(r))};
 return {ctx,e,events,press,click,breakCode:()=>broken=true,stats:()=>({exports,verifies,restores,applied,removed,opened,clicked,revoke,activated,copyCalls}),allowDelete:()=>allowDelete=true,mismatch:()=>result={matches:false,fileVerifiedCount:1,currentVerifiedCount:2,excluded:{}},match:()=>result={matches:true,fileVerifiedCount:2,currentVerifiedCount:2,excluded:{legacy:1}},fail:()=>throwVerify=true};
}
test('visible shortcut opens existing photo card, close returns to previous screen, guest refused, locked/conflict falls back to safe recovery',async()=>{
 const f=fixture();vm.runInContext('openTourPhotoRecovery()',f.ctx);await new Promise(r=>setImmediate(r));assert.equal(f.stats().opened,1);assert.equal(f.e('future-photo-setup').hidden,false);assert.equal(f.e('tour-photo-backup-heading').focused,true);assert.equal(f.e('tour-photo-backup-heading').scrolled,true);assert.equal(f.e('tour-security-gate').scrollTop,0);f.ctx.previousScreen='fictitious-patient-list';assert.equal(f.e('tour-security-gate').hidden,false);await f.e('tour-recovery-close').listeners.click();assert.equal(f.e('tour-security-gate').hidden,true);assert.equal(f.ctx.previousScreen,'fictitious-patient-list');assert.equal(f.ctx.secureState.tidel_Pl,'[]');
 f.ctx.CFG.ref=true;vm.runInContext('openTourPhotoRecovery()',f.ctx);assert.equal(f.stats().opened,1);
 f.ctx.CFG.ref=false;f.ctx.secureConflictDetected=true;f.e('tour-photo-backup-heading').focused=false;vm.runInContext('openTourPhotoRecovery()',f.ctx);assert.equal(f.stats().opened,2);assert.equal(f.e('tour-photo-backup-heading').focused,false);assert.equal(f.e('tour-photo-backup-card').hidden,true);assert.equal(f.e('tour-security-gate').hidden,false);assert.match(f.e('tour-saved-status').textContent,/Aucune fiche/);f.ctx.secureConflictDetected=false;f.ctx.secureBooted=false;f.ctx.secureKey=null;delete f.ctx.CFG;vm.runInContext('openTourRecovery()',f.ctx);assert.equal(f.e('tour-photo-backup-card').hidden,true);assert.equal(f.e('tour-security-gate').hidden,false);
});
test('download never claims a confirmed copy; verify only on exact successful match; no data write, changed snapshot labelled',async()=>{
 const f=fixture();const initial=f.e('future-photo-confirmed').textContent;await f.press('future-photo-export');assert.equal(f.stats().clicked,1);assert.match(f.e('future-photo-status').textContent,/téléchargement seul ne confirme pas/);assert.match(f.e('future-photo-confirmed').textContent,/Fichier généré : 2 photo\(s\), 1 non incluse\(s\) · enregistrement à confirmer/);assert(!f.e('future-photo-confirmed').textContent.includes('Dernière'));
 f.e('future-photo-file').files=[{size:5,text:async()=> '{}'}];f.mismatch();await f.press('future-photo-verify');assert.match(f.e('future-photo-status').textContent,/Copie différente/);assert(!f.e('future-photo-confirmed').textContent.includes('Dernière'));
 f.match();await f.press('future-photo-verify');assert.match(f.e('future-photo-confirmed').textContent,/Dernière copie photo contrôlée : .*2 photo\(s\) vérifiée\(s\), 1 non incluse\(s\)/);const verified=f.e('future-photo-confirmed').textContent;assert.equal(verified,f.e('future-photo-confirmed-detail').textContent);assert.match(verified,/à cet instant/);
 f.events['tournee-photo-copy-changed']();assert.match(f.e('future-photo-confirmed').textContent,/à revérifier/);assert(!f.e('future-photo-confirmed').textContent.includes('à cet instant'));
 f.fail();const stale=f.e('future-photo-confirmed').textContent;await f.press('future-photo-verify');assert.equal(f.e('future-photo-confirmed').textContent,stale);assert.match(f.e('future-photo-status').textContent,/Opération non confirmée/);assert.equal(f.stats().restores,0);assert.equal(f.ctx.secureState.tidel_Pl,'[]');
 const reloaded=fixture();assert(!reloaded.e('future-photo-confirmed').textContent.includes('Dernière'));
});

test('confirmed history survives and is explicitly stale after verification error, approved delete or effective restore',async()=>{
 const fresh=async()=>{const f=fixture();f.e('future-photo-file').files=[{size:5,text:async()=> '{}'}];await f.press('future-photo-verify');assert.match(f.e('future-photo-confirmed').textContent,/à cet instant/);return f};
 const err=await fresh(),before=err.e('future-photo-confirmed').textContent;err.fail();await err.press('future-photo-verify');assert.match(err.e('future-photo-status').textContent,/Opération non confirmée/);assert.equal(err.e('future-photo-confirmed').textContent,before.replace('à cet instant, à revérifier après modification.','à revérifier.'));
 const del=await fresh();await vm.runInContext("localPhotoDel('FICTIF','FICTIF',button)",del.ctx);assert.equal(del.stats().removed,0);assert.match(del.e('future-photo-confirmed').textContent,/à cet instant/);del.allowDelete();await vm.runInContext("localPhotoDel('FICTIF','FICTIF',button)",del.ctx);assert.equal(del.stats().removed,1);assert(!del.e('future-photo-confirmed').textContent.includes('à cet instant'));assert.match(del.e('future-photo-confirmed').textContent,/à revérifier/);
 const rest=await fresh();await rest.press('future-photo-preview');assert.equal(rest.stats().applied,0);assert.match(rest.e('future-photo-confirmed').textContent,/à cet instant/);await rest.press('future-photo-apply');assert.equal(rest.stats().applied,1);assert(!rest.e('future-photo-confirmed').textContent.includes('à cet instant'));assert.match(rest.e('future-photo-confirmed').textContent,/à revérifier/);
});

test('one-time setup only, copied by explicit action, no secret persisted in DOM, normal save without manual input, generated bytes verified before download',async()=>{
 const f=fixture();await f.click('future-photo-auto-save');assert.equal(f.e('future-photo-setup').hidden,false);assert.equal(f.stats().activated,0);assert.equal(f.stats().clicked,0);const code=f.e('future-photo-recovery-code').textContent;assert.match(code,/TQ1-FICTIF/);
 await f.click('future-photo-code-activate');assert.equal(f.stats().activated,0);await f.click('future-photo-copy-code');assert.equal(f.stats().copyCalls,1);f.e('future-photo-code-kept').checked=true;await f.click('future-photo-code-activate');
 assert.equal(f.stats().activated,1);assert.equal(f.e('future-photo-recovery-code').textContent,'');assert.equal(f.e('future-photo-setup').hidden,true);assert.equal(f.stats().clicked,1);assert.equal(f.stats().verifies,1);assert.match(f.e('future-photo-status').textContent,/Fichier généré et contrôlé.*1 ancienne/);assert(!f.e('future-photo-confirmed').textContent.includes('Dernière'));assert.match(f.e('future-photo-confirmed').textContent,/enregistrement à confirmer/);const generatedStatus=f.e('future-photo-confirmed').textContent;await f.click('tour-recovery-close');assert.equal(f.e('future-photo-confirmed').textContent,generatedStatus);
 await f.click('future-photo-auto-save');assert.equal(f.stats().activated,1);assert.equal(f.stats().clicked,2);assert.equal(f.stats().verifies,2);assert.equal(f.e('future-photo-pass').value,'');f.events['tournee-photo-copy-changed']();assert.match(f.e('future-photo-confirmed').textContent,/historique, à refaire/);
 f.mismatch();await f.click('future-photo-auto-save');assert.equal(f.stats().clicked,2,'no download on inconsistent inventory');f.breakCode();await f.click('future-photo-auto-save');assert.equal(f.stats().activated,1);assert.equal(f.e('future-photo-setup').hidden,true);assert.match(f.e('future-photo-status').textContent,/Aucun nouveau code créé/);
 const abandoned=fixture();await abandoned.click('future-photo-auto-save');await abandoned.click('tour-recovery-close');assert.equal(abandoned.e('future-photo-recovery-code').textContent,'');assert.equal(abandoned.stats().activated,0);
});
test('existing recovery code can be reused only on empty device after verifying matching file and explicit independent-code confirmation',async()=>{
 const f=fixture();f.e('future-photo-file').files=[{size:5,text:async()=> '{}'}];
 f.e('future-photo-pass').value='TQ1-FICTIF-ONLY-TEST';await f.click('future-photo-reuse-code');assert.equal(f.stats().activated,0,'cancelled confirmation');
 f.allowDelete();f.mismatch();f.e('future-photo-pass').value='TQ1-FICTIF-ONLY-TEST';await f.click('future-photo-reuse-code');assert.equal(f.stats().activated,0,'must verify exact copy');
 f.match();f.e('future-photo-pass').value='TQ1-FICTIF-ONLY-TEST';await f.click('future-photo-reuse-code');assert.equal(f.stats().activated,1);assert.match(f.e('future-photo-status').textContent,/Code existant activé/);assert.equal(f.e('future-photo-pass').value,'');
 f.e('future-photo-pass').value='TQ1-FICTIF-ONLY-TEST';await f.click('future-photo-reuse-code');assert.equal(f.stats().activated,1);assert.match(f.e('future-photo-status').textContent,/aucun remplacement/);
 await f.click('future-photo-auto-save');assert.equal(f.stats().clicked,1);assert.equal(f.stats().activated,1);
});

test('generated status persists after close, external identical file readback is distinct, new mutation makes both historical',async()=>{
 const f=fixture();await f.press('future-photo-export');
 assert.match(f.e('future-photo-confirmed').textContent,/Fichier généré.*enregistrement à confirmer/);
 await f.click('tour-recovery-close');assert.match(f.e('future-photo-confirmed').textContent,/enregistrement à confirmer/);
 f.e('future-photo-file').files=[{size:5,text:async()=> '{}'}];await f.press('future-photo-verify');
 assert.match(f.e('future-photo-confirmed').textContent,/fichier relu/);assert.match(f.e('future-photo-confirmed').textContent,/Dernière copie photo contrôlée/);
 f.events['tournee-photo-copy-changed']();assert.match(f.e('future-photo-confirmed').textContent,/historique, à refaire/);assert.match(f.e('future-photo-confirmed').textContent,/à revérifier/);
});

test('single top-button gesture triggers setup/one export, duplicate while pane open ignored and guest/locked/conflict cannot export',async()=>{
 const f=fixture();const tap=async()=>{vm.runInContext('openTourPhotoRecovery()',f.ctx);await new Promise(r=>setTimeout(r,25))};
 await tap();assert.equal(f.e('future-photo-setup').hidden,false);assert.equal(f.stats().clicked,0);await tap();assert.equal(f.stats().opened,1);assert.equal(f.stats().activated,0);
 f.e('future-photo-code-kept').checked=true;await f.click('future-photo-code-activate');assert.equal(f.stats().clicked,1);assert.equal(f.stats().activated,1);
 await f.click('tour-recovery-close');await tap();assert.equal(f.stats().clicked,2,'one top click after setup => one export');await tap();assert.equal(f.stats().clicked,2,'open panel duplicate ignored');
 await f.click('tour-recovery-close');f.ctx.CFG.ref=true;await tap();assert.equal(f.stats().clicked,2);f.ctx.CFG.ref=false;f.ctx.secureConflictDetected=true;await tap();assert.equal(f.stats().clicked,2);
 await f.click('tour-recovery-close');f.ctx.secureConflictDetected=false;f.ctx.secureBooted=false;f.ctx.secureKey=null;await tap();assert.equal(f.stats().clicked,2);assert.equal(f.e('tour-photo-backup-card').hidden,true);
});
test('closing during asynchronous single-tap setup clears pending code without exporting',async()=>{
 const f=fixture();vm.runInContext('openTourPhotoRecovery()',f.ctx);await f.click('tour-recovery-close');await new Promise(r=>setImmediate(r));
 assert.equal(f.e('future-photo-setup').hidden,true);assert.equal(f.e('future-photo-recovery-code').textContent,'');assert.equal(f.stats().clicked,0);assert.equal(f.stats().activated,0);
});
