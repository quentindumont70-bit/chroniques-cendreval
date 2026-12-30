import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {randomBytes} from 'node:crypto';
import * as scope from '../big-cthu-beta/tournee-passation-scope-v4.js';
import * as dossier from '../big-cthu-beta/tournee-passation-file-v1.mjs';
import {memoryBackend,addLocalPhoto} from '../big-cthu-beta/tournee-photo-store.js';
import {makeVerifiedPhotoRecord,listVerifiedLocalPhotos} from '../big-cthu-beta/tournee-photo-identity.mjs';

const day='2026-12-30',now=Date.parse(day+'T08:00:00Z');
const A={id:'fic-a',n:'ALPHA FICTIF',a:'ADRESSE FICTIVE A',h:'7h',soins:'Fictif alpha'},B={id:'fic-b',n:'BETA FICTIF',a:'ADRESSE FICTIVE B',h:'8h',soins:'Fictif beta'},X={id:'fic-x',n:'HORS PERIODE FICTIF',a:'ADRESSE FICTIVE X',h:'5h'};
const key=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
// Synthetically constructed bounded JPEG-shaped records; no real photo, key or patient data.
// Test crypto transport, not image decoding. The image fixtures for Chrome use actual JPEGs.
function image(tag,bytes=120000){const body=randomBytes(bytes);body[0]=255;body[1]=216;body[2]=tag;body[body.length-2]=255;body[body.length-1]=217;return 'data:image/jpeg;base64,'+body.toString('base64')}
const images=[image(1),image(2),image(3),image(4),image(5),image(6)], outsider=image(7),legacy=image(8);
const source={tidel_Pl:JSON.stringify([A,B,X]),"tidel_pn_fic-a":JSON.stringify('fiction'),"tidel_pn_fic-x":'"EXCLUDED_OTHER"',tidel_fac_2026_12_30:'"EXCLUDED_BILLING"',"tidel_ard_fic-a":'"EXCLUDED_MONEY"',tidel_pb:'"EXCLUDED_PRIVATE"'};
const state=scope.pickState(source,[day],[A.id,B.id]);
state.tidel_Pl=JSON.stringify([scope.pickPatient(A),scope.pickPatient(B)]);
function packet(photos){return {version:3,days:[day],exp:scope.defaultExpiry(day),on:{[day]:[A.id,B.id]},state,photos};}
async function record(backend,p,id,url,k=key){const at=now;await backend.put(p.id+'\0'+id,await makeVerifiedPhotoRecord({cryptoKey:k,patient:p,id,at,url}));}

test('encrypted local records survive reading with a fresh backend facade; identity correct and legacy/cross-patient excluded',async()=>{
 const b=memoryBackend();
 await record(b,A,'a1',images[0]);await record(b,A,'a2',images[1]);await record(b,B,'b1',images[3]);await record(b,X,'x1',outsider);
 await addLocalPhoto(b,key,A.id,legacy,{now:()=>now});
 // Same storage after reload, only current facade visible.
 const fresh={keys:b.keys,get:b.get};const pa=await listVerifiedLocalPhotos(fresh,key,A),pb=await listVerifiedLocalPhotos(fresh,key,B);
 assert.deepEqual(pa.photos.map(x=>x.url),images.slice(0,2));assert.equal(pa.counts.unproven,1);
 assert.deepEqual(pb.photos.map(x=>x.url),[images[3]]);
 assert.equal((await listVerifiedLocalPhotos(fresh,key,{...A,a:'WRONG IDENTITY'})).photos.length,0);
 const wrongKey=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
 assert.equal((await listVerifiedLocalPhotos(fresh,wrongKey,A)).photos.length,0);
 const raw=await b.get('fic-a\0a1');assert(!JSON.stringify(raw).includes(images[0]));assert(!JSON.stringify(raw).includes(A.n));
 const first=await dossier.makePassationFile(packet({[A.id]:pa.photos.map(x=>x.url),[B.id]:pb.photos.map(x=>x.url)}),{now});
 const opened=await dossier.openPassationFile(first.bytes,first.code,{now});
 assert.deepEqual(Object.keys(opened.photos).sort(),[A.id,B.id]);assert(!JSON.stringify(opened).includes(outsider));assert(!JSON.stringify(opened).includes(legacy));
 assert(!JSON.stringify(opened).includes('EXCLUDED_'));
 // Fresh capture then regenerate; source unchanged, old snapshot is immutable.
 await record(b,A,'a3',images[2]);const next=await listVerifiedLocalPhotos(fresh,key,A);
 const second=await dossier.makePassationFile(packet({[A.id]:next.photos.map(x=>x.url),[B.id]:pb.photos.map(x=>x.url)}),{now});
 assert.equal((await dossier.openPassationFile(second.bytes,second.code,{now})).photos[A.id].length,3);
 assert.equal((await dossier.openPassationFile(first.bytes,first.code,{now})).photos[A.id].length,2);
 assert.notEqual(first.code,second.code);
 assert.equal((await listVerifiedLocalPhotos(fresh,key,A)).counts.total,4);
});
test('t3 budget cannot carry six large synthetic photos; dossier preserves all six exactly with no URL or plaintext key',async()=>{
 const p=packet({[A.id]:images.slice(0,3),[B.id]:images.slice(3)});
 await assert.rejects(scope.buildPassationLink(p,{base:'https://example.test/tournee-complete.html',shrinkPhoto:async u=>u,maxLength:scope.MAX_LINK_LENGTH}),/Lien trop long/);
 const file=await dossier.makePassationFile(p,{now});
 assert.equal(file.photos,6);assert.equal(file.patients,2);assert.equal(file.code.length,43);assert(file.bytes.length>scope.MAX_LINK_LENGTH);
 const content=Buffer.from(file.bytes);assert(!content.includes(Buffer.from(file.code)));assert(!content.includes(Buffer.from(A.n)));assert(!content.includes(Buffer.from(images[0])));
 const result=await dossier.openPassationFile(file.bytes,file.code,{now});assert.deepEqual(result.photos,p.photos);assert.deepEqual(result.on,p.on);
 assert(!JSON.stringify(result).includes('EXCLUDED_'));
});
test('wrong code, modified ciphertext, truncated/oversize file, expiry, out-of-scope photo all reject',async()=>{
 const p=packet({[A.id]:[images[0]]}),f=await dossier.makePassationFile(p,{now});
 const code2=(f.code[0]==='A'?'B':'A')+f.code.slice(1);
 await assert.rejects(dossier.openPassationFile(f.bytes,code2,{now}),/Code incorrect/);
 let changed=f.bytes.slice();changed[changed.length-1]^=1;await assert.rejects(dossier.openPassationFile(changed,f.code,{now}),/modifié/);
 await assert.rejects(dossier.openPassationFile(f.bytes.slice(0,8),f.code,{now}),/invalide/);
 await assert.rejects(dossier.openPassationFile(new Uint8Array(dossier.MAX_FILE_BYTES+1),f.code,{now}),/volumineux/);
 await assert.rejects(dossier.openPassationFile(f.bytes,f.code,{now:p.exp+1}),{expired:true});
 await assert.rejects(dossier.makePassationFile({...p,photos:{[X.id]:[outsider]}},{now}),/Photo invalide/);
 await assert.rejects(dossier.makePassationFile(p,{now:p.exp+1}),/expirée/);
});
test('legacy t3 link unaffected, periods and photo identity preserved',async()=>{
 const p=packet({[A.id]:['data:image/jpeg;base64,/9j/2Q==']});
 const old=await scope.buildPassationLink(p,{base:'https://example.test/tournee-complete.html',shrinkPhoto:async u=>u});
 const g=await scope.openPassation(old.link,{now});
 assert.equal(g.photos[A.id].length,1);assert.deepEqual(g.on,p.on);assert(!JSON.stringify(g).includes('EXCLUDED_'));
});
test('source binds file controls to holder selection, limits remote photos to access, local file guest bypasses autoOpen',async()=>{
 const code=await readFile(new URL('../big-cthu-beta/tournee-complete.html',import.meta.url),'utf8');
 assert.match(code,/filter\(x=>x&&x.ok&&\(!x.c\|\|x.c==="acces"\)/);
 assert.match(code,/ui\.mountPassationFileExport\(filePane,\{packet,valid:current,partial:false/);
 assert.match(code,/if\(typeof location!=='undefined'&&typeof URLSearchParams==='function'&&new URLSearchParams\(location.search\).get\('passation-fichier'\)==='1'\)tourneeGuestOpenFile\(\);\s*else if\(guestFragment\)tourneeGuestBoot\(guestFragment\);\s*else autoOpenTournee/);
 const ui=await readFile(new URL('../big-cthu-beta/tournee-passation-file-ui.mjs',import.meta.url),'utf8');
 assert(!/fetch\(|localStorage|sessionStorage|indexedDB/.test(ui));
 const sw=await readFile(new URL('../big-cthu-beta/sw.js',import.meta.url),'utf8');
 assert(sw.includes('./tournee-passation-file-ui.mjs'));assert(sw.includes('./tournee-passation-file-v1.mjs'));
});

// The real boot dispatcher must work in the lifecycle VM and the browser.
test('boot dispatcher: file query takes priority, legacy fragment and ordinary owner preserved',async()=>{
 const {runInNewContext}=await import('node:vm');
 const source=await readFile(new URL('../big-cthu-beta/tournee-complete.html',import.meta.url),'utf8');
 const start=source.lastIndexOf('const guestFragment=typeof tourneeGuestFragment');
 const end=source.lastIndexOf('</script>');
 assert(start>=0&&end>start);const code=source.slice(start,end);
 function dispatch(extra={}){const calls=[];runInNewContext(code,{URLSearchParams,tourneeGuestOpenFile:()=>calls.push('file'),tourneeGuestBoot:()=>calls.push('legacy'),autoOpenTournee:async()=>{calls.push('owner');return false},...extra});return calls;}
 assert.deepEqual(dispatch({location:{search:'?passation-fichier=1'},tourneeGuestFragment:()=> 'old'}),['file']);
 assert.deepEqual(dispatch({location:{search:'?passation-fichier=0'},tourneeGuestFragment:()=> 'old'}),['legacy']);
 assert.deepEqual(dispatch({location:{search:''}}),['owner']);
 assert.deepEqual(dispatch(),['owner']);
});
