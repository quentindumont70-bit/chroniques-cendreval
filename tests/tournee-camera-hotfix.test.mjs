import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {fileToJpegDataUrl,MAX_PHOTO_CHARS} from '../big-cthu-beta/tournee-photo-store.js';
const source=readFileSync(new URL('../big-cthu-beta/tournee-complete.html',import.meta.url),'utf8');
const jpeg='data:image/jpeg;base64,/9j/2Q==';
function emulateDecode({bad=false,oversize=false}={}){
 let draws=0,revoked=0;const originals={Image:globalThis.Image,document:globalThis.document,URL:globalThis.URL};
 class Image {set src(v){queueMicrotask(()=>{if(bad){this.onerror?.();return}this.naturalWidth=4000;this.naturalHeight=3000;this.onload?.()})}decode(){throw Error('Safari decode not available')}}
 const canvas={width:0,height:0,getContext(){return {fillRect(){},drawImage(){draws++}}},toDataURL(){return oversize&&draws===1?'data:image/jpeg;base64,'+'A'.repeat(MAX_PHOTO_CHARS):jpeg}};
 Object.assign(globalThis,{Image,document:{createElement:()=>canvas},URL:{createObjectURL:()=> 'blob:test',revokeObjectURL:()=>revoked++}});
 return {draws:()=>draws,revoked:()=>revoked,restore:()=>{for(const [k,v] of Object.entries(originals)){if(v===undefined)delete globalThis[k];else globalThis[k]=v}}};
}
test('Safari onload sans decode : photo normale et photo détaillée sont converties sous plafond',async()=>{
 for(const oversize of [false,true]){const F=emulateDecode({oversize});try{assert.equal(await fileToJpegDataUrl({size:10000}),jpeg);assert.equal(F.draws(),oversize?2:1);assert.equal(F.revoked(),1)}finally{F.restore()}}
});
test('Format non décodable et fichier vide : échecs explicites, URL libérée',async()=>{
 const F=emulateDecode({bad:true});try{await assert.rejects(fileToJpegDataUrl({size:10}),e=>e.code==='PHOTO_FORMAT');await assert.rejects(fileToJpegDataUrl({size:0}),e=>e.code==='PHOTO_EMPTY');assert.equal(F.revoked(),1)}finally{F.restore()}
});
function harness({decodeFail=false,commitFail=false,readFail=false,readMissing=false}={}){
 const patient={id:'synthetic-01',n:'FICTIF A',a:'ADRESSE FICTIVE'},other={id:'synthetic-02',n:'FICTIF B',a:'ADRESSE FICTIVE B'};
 let saves=0,attached=[],renders=0,context,records=[];
 const status={dataset:{pid:patient.id},textContent:''},sheet={classList:{contains:x=>x==='on'}};
 const document={body:{append(input){attached.push(input)}},getElementById(id){return id==='tq-local-photo-status'?status:id==='sheet'?sheet:null},createElement(){return {style:{},setAttribute(){},click(){this.clicked=true},remove(){attached=attached.filter(x=>x!==this)},files:[]}}};
 const modules={M:{indexedDbBackend:()=>({keys:async()=>[]}),fileToJpegDataUrl:async()=>{if(decodeFail)throw Object.assign(Error('no decode'),{code:'PHOTO_FORMAT'});return jpeg}},I:{addVerifiedLocalPhoto:async({patient,isContextValid})=>{assert.equal(patient.id,'synthetic-01');assert.ok(isContextValid());if(commitFail)throw Object.assign(Error('uncertain'),{code:'PHOTO_COMMIT_UNCERTAIN'});saves++;records.push({url:jpeg,id:'fictif',at:10});return 'fictif'},listVerifiedLocalPhotos:async()=>{if(readFail)throw Error('readback');return{photos:readMissing?[]:records,counts:{total:records.length,verified:records.length}}}}};
 const ctx={P:[patient,other],secureKey:{},secureGen:1,secureConflictDetected:false,tqLocalPhotosUsable:()=>true,tqPhotoBackend:null,LOCALPH_STATE:null,LOCALPH:{},LOCALPH_STATUS:{},PH:{},curF:patient.id,document,fiche:()=>renders++,modules};
 const block=source.slice(source.indexOf('const LOCAL_PHOTO_UI='),source.indexOf('async function localPhotoDel(')).replace(/import\("\.\/tournee-photo-store\.js"\)/g,'Promise.resolve(modules.M)').replace(/import\('\.\/tournee-photo-identity\.mjs'\)/g,'Promise.resolve(modules.I)');
 vm.runInNewContext(block+';globalThis.testView={chooseLocalPhotos,addLocalPhotos,localPhotoContext,localPhotoContextValid,LOCAL_PHOTO_UI,getPicker:()=>localPhotoPicker}',ctx);
 return {ctx,v:ctx.testView,patient,status,saves:()=>saves,attached:()=>attached,renders:()=>renders};
}
test('Stable picker survives simulated sheet rerender, no input event visibly pending, success -> verified readback',async()=>{
 const H=harness();H.v.chooseLocalPhotos(H.patient.id,true);
 assert.match(H.status.textContent,/aucune image reçue/);
 const p=H.v.getPicker();assert.equal(H.attached()[0],p.input);assert.ok(p.input.clicked);
 // Sheet replacement is independent of the body-mounted file input.
 H.ctx.fiche(H.patient.id,true);p.input.files=[{size:1024}];await H.v.addLocalPhotos(H.patient.id,p.input,p.context,p);
 assert.equal(H.saves(),1);assert.equal(H.attached().length,0);assert.match(H.status.textContent,/enregistrée\(s\) et vérifiée/);assert.equal(H.ctx.PH[H.patient.id][0],jpeg);
});
test('Cancel, no change, and context changed: no writes, status remains on original fiche',async()=>{
 const H=harness();H.v.chooseLocalPhotos(H.patient.id,false);let p=H.v.getPicker();p.input.oncancel();assert.match(H.status.textContent,/annulée/);
 H.v.chooseLocalPhotos(H.patient.id,true);p=H.v.getPicker();await H.v.addLocalPhotos(H.patient.id,p.input,p.context,p);assert.match(H.status.textContent,/Aucune image reçue/);
 H.v.chooseLocalPhotos(H.patient.id,true);p=H.v.getPicker();H.ctx.secureGen++;p.input.files=[{size:100}];await H.v.addLocalPhotos(H.patient.id,p.input,p.context,p);assert.match(H.status.textContent,/modifié/);assert.equal(H.saves(),0);
});
test('Unreadable format, uncertain commit, and verified commit but refresh failed are distinct',async()=>{
 for(const [opts,pattern,saves] of [[{decodeFail:true},/illisible/,0],[{commitFail:true},/incertaine/,0],[{readFail:true},/aperçu non rafraîchi/,1],[{readMissing:true},/aperçu non rafraîchi/,1]]) {
  const H=harness(opts);H.v.chooseLocalPhotos(H.patient.id,true);const p=H.v.getPicker();p.input.files=[{size:100}];await H.v.addLocalPhotos(H.patient.id,p.input,p.context,p);assert.equal(H.saves(),saves);assert.match(H.status.textContent,pattern);
 }
});
test('The native photo UI uses separate camera/gallery and persistent aria-live status',()=>{
 assert.match(source,/onclick="chooseLocalPhotos\(this\.dataset\.pid,true\)"/);
 assert.match(source,/onclick="chooseLocalPhotos\(this\.dataset\.pid,false\)"/);
 assert.match(source,/id="tq-local-photo-status"[^>]+aria-live="polite"/);
 assert.match(source,/document\.body\.append\(input\)/);
 assert.match(source,/I\.addVerifiedLocalPhoto\(\{/);
});

test('Cache shell bump preserves local data and refreshes the same existing decoder',()=>{
 const w=readFileSync(new URL('../big-cthu-beta/sw.js',import.meta.url),'utf8'),d=readFileSync(new URL('../big-cthu-beta/tournee-controle-iphone.html',import.meta.url),'utf8');
 const cache=w.match(/const CACHE='(big-cthu-public-v2-v(\d+))'/);assert.ok(cache&&Number(cache[2])>=392);assert.equal(d.match(/const CACHE_NAME='([^']+)'/)?.[1],cache[1]);assert.match(w,/['"]\.\/tournee-photo-store\.js['"]/);assert.doesNotMatch(w,/indexedDB\.deleteDatabase|localStorage\.clear/);
});
