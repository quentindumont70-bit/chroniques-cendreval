import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as link from '../big-cthu-beta/tournee-passation-link.js';
import * as store from '../big-cthu-beta/tournee-photo-store.js';
import * as identity from '../big-cthu-beta/tournee-photo-identity.mjs';
const DAY=new Date(Date.now()+86400000).toISOString().slice(0,10),END=new Date(Date.parse(DAY)+6*86400000).toISOString().slice(0,10),dates=Array.from({length:7},(_,i)=>new Date(Date.parse(DAY)+i*86400000).toISOString().slice(0,10));
const record={a:DAY,z:END,qui:'Fictif'},P=[{id:'fic-a',n:'Personne fictive',a:'Adresse fictive',h:'7h',soins:'Soin fictif',acces:'Accès fictif'},{id:'fic-hors',n:'Hors période fictif',a:'',h:'8h',soins:''}];
const real='data:image/jpeg;base64,'+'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';
const reduced='data:image/jpeg;base64,'+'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';
const key=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']),otherKey=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
const addVerified=async(backend,p,id,url)=>backend.put(p.id+'\u0000'+id,await identity.makeVerifiedPhotoRecord({cryptoKey:key,patient:p,id,at:1,url}));
const backendSetup=async({corrupt=false,empty=false,legacy=false}={})=>{
 const actual=store.memoryBackend();if(!empty)await addVerified(actual,P[0],'verified-a',real);
 if(corrupt){await addVerified(actual,P[0],'corrupt',real);const bad=await actual.get('fic-a\u0000corrupt');bad.cipher='bad';await actual.put('fic-a\u0000corrupt',bad)}
 if(legacy)await store.addLocalPhoto(actual,key,'fic-a',real);
 await addVerified(actual,P[1],'verified-hors',reduced);
 const counts={keys:[],get:[],writes:0};
 const backend={keys:async p=>{counts.keys.push(p);return actual.keys(p)},get:async k=>{counts.get.push(k);return actual.get(k)},put:async()=>{counts.writes++;throw Error('readonly')},delete:async()=>{counts.writes++;throw Error('readonly')}};
 return {backend,counts,actual};
};
// Source de production testée directement. Les deux JPEG synthétiques sont incorporés à ce test.
const full=fs.readFileSync(new URL('../big-cthu-beta/tournee-complete.html',import.meta.url),'utf8');
const reader=full.slice(full.indexOf('let remGuestPhotoBackend='),full.indexOf('async function remGuestPreviewOpen()')).replace('await import("./tournee-photo-identity.mjs")','actualIdentity');assert.ok(reader.includes('actualIdentity'));
const after=full.slice(full.indexOf('async function remGuestPreviewOpen()'),full.indexOf('function importPassationLink()'));
assert.ok(reader.includes('remGuestReadLocalPhotos'));assert.ok(after.includes('remGuestPreviewOpen'));

function fixture(version,{backend,photoKey=key,unavailable=false,timeout=false,shrinkFail=false,remote=false,multi=false,partialShrink=false}={}){
 let opened=0,localLoads=0,copy=0;
 class N{constructor(tag){this.tag=tag;this.textContent='';this.nodes=[];this.style={};this.handlers={};this.value='';this.isConnected=true;this.classList={add:()=>{if(tag==='pk')opened++},remove(){}}}append(...x){this.nodes.push(...x)}prepend(...x){this.nodes.unshift(...x)}replaceChildren(...x){this.nodes=x;this.textContent=''}setAttribute(k,v){this[k]=v}focus(){}select(){}addEventListener(n,f){this.handlers[n]=f}}
 const pane=new N('pane'),host=new N('host'),nodes={'pki':host,'pk':new N('pk'),'rem-preview-title':new N('h3'),'rem-guest-content':pane};
 Object.defineProperty(host,'innerHTML',{set(){pane.replaceChildren()}});
 const flatten=x=>[x,...(x.nodes||[]).flatMap(flatten)];
 const vault={tidel_Pl:JSON.stringify(P),tidel_ordos:'[]'};
 const ctx={actualIdentity:identity,document:{createElement:t=>new N(t),createTextNode:t=>t,getElementById:id=>nodes[id]},REMPS:[record],RSEL:0,CFG:{ref:null},secureBooted:true,secureKey:photoKey,secureConflictDetected:false,secureGen:1,remLinkDays:()=>dates,
 tqWeeks:()=>{},tourCommandReadRules:()=>{},list:()=>multi?P:[P[0]],P,DT:d=>new Date(d+'T12:00Z'),photosOf:()=>[],EXTRA:remote?{'fic-a':[{ok:false,u:real,c:'soin'}]}:{},tqEnsureLocalPhotos:()=>{localLoads++;return Promise.resolve(false)},tqLocalPhotosUsable:()=>!unavailable,
 importPassationLink:async()=>({...link,shrinkDataUrl:async u=>shrinkFail||partialShrink&&u===reduced?'data:,':reduced}),TOUR_STORE:{keys:()=>Object.keys(vault),getItem:k=>vault[k]},cyk:()=>'',st:{get:()=>[]},location:{href:'https://example.test/tournee-complete.html'},navigator:{clipboard:{writeText:async()=>{copy++}}},window:{open(){}},toast(){},remGuestNormalizePhoto:async()=>real,setTimeout:(fn,ms)=>setTimeout(fn,timeout?2:ms),clearTimeout};
 if(version==='after'){
  vm.runInNewContext(reader+'\n'+after,ctx);
  ctx.importPassationPhotoStore=async()=>({...store,indexedDbBackend:()=>backend});
 }else throw Error('Fixture inconnue');
 return {ctx,pane,click:()=>vm.runInNewContext('remGuestPreviewOpen()',ctx),opened:()=>opened,loads:()=>localLoads,all:()=>flatten(pane),find:t=>flatten(pane).find(n=>n.textContent===t),box:()=>flatten(pane).find(n=>n.tag==='textarea'),status:()=>flatten(pane).find(n=>n.role==='status')?.textContent};
}
const ouvrir=async f=>link.openPassation(f.box().value,{now:Date.now()});
const waitBox=async f=>{for(let i=0;i<100&&!f.box();i++)await new Promise(r=>setTimeout(r,5));assert.ok(f.box())};
test('VERT : fresh snapshot of selected patient only, real JPEG encrypted/decoded, pending + other patient excluded',async()=>{
 const b=await backendSetup(),f=fixture('after',{...b,remote:true});await f.click();
 assert.ok(f.box());assert.equal(f.loads(),0);const packet=await ouvrir(f);assert.deepEqual(Object.keys(packet.photos),['fic-a']);assert.deepEqual(packet.photos['fic-a'],[reduced]);assert.equal(JSON.parse(packet.state.tidel_Pl).length,1);
 assert.match(f.status(),/1 photo\(s\) locale\(s\) inscrite\(s\) : 1 nouvelle\(s\) vérifiée\(s\), 0 sans association prouvée.*0 illisible\(s\)/);
 assert.ok(b.counts.keys.every(k=>k==='fic-a\u0000'));assert.ok(b.counts.get.every(k=>k.startsWith('fic-a\u0000')));assert.equal(b.counts.writes,0);
 // Guest rendering follows exact real source helpers; no patient system is opened.
 const g=full.slice(full.indexOf('function tourneeGuestApply(){'),full.indexOf('function updateTourNetworkStatus(){'));
 const block=full.slice(full.indexOf('function photosBlock(p){'),full.indexOf('const AI_PROMPT='));
 const photoOf=full.slice(full.indexOf('function photosOf(p){'),full.indexOf('const LOCALPH='));
 const PH={},fake={window:{TOURNEE_GUEST:{days:packet.days,exp:packet.exp,photos:packet.photos,on:Object.fromEntries(Object.entries(packet.on).map(([d,x])=>[d,new Set(x)]))}},PH,P:JSON.parse(packet.state.tidel_Pl),onDate:()=>false,sx:()=>'',fiche(){},render(){},TODAY:DAY,day:DAY,PER:[],EDIT:false,tab:'tour',st:{set(){}},document:{body:{classList:{remove(){}},prepend(){}},getElementById:()=>({classList:{remove(){}},replaceChildren(){}}),createElement:()=>({setAttribute(){}}),addEventListener(){}},DT:d=>new Date(d+'T12:00Z'),Date:class extends Date{static now(){return Date.now()}},GUEST_EXPIRED:'Expired',tourneeGuestStop(){},EXTRA:{},xList:()=>[],pcat:()=>[null,'',''],pendingBlock:()=>'',localPhotoManage:()=>'',photoAdd:()=>'',aiBtn:()=>'',OWNER:false,esc:x=>x};
 vm.runInNewContext(g+'\n'+photoOf+'\n'+block+'\ntourneeGuestApply();',fake);
 assert.deepEqual(PH['fic-a'],[reduced]);assert.equal(PH['fic-hors'],undefined);
 const html=vm.runInNewContext('photosBlock(P[0])',fake);assert.ok(html.includes('src="'+reduced+'"'));assert.doesNotMatch(html,/Pas encore de photo d'accès/);
});
test('VERT : unreadable differs from zero, refuses quiet generation; explicit partial yields only readable JPEG',async()=>{
 const b=await backendSetup({corrupt:true}),f=fixture('after',b);await f.click();assert.equal(f.box(),undefined);assert.match(f.status(),/2 photo\(s\) locale\(s\) inscrite\(s\) : 1 nouvelle\(s\) vérifiée\(s\), 0 sans association prouvée.*1 illisible\(s\)/);
 f.find('Créer avec les 1 photos vérifiées/validées').handlers.click();await waitBox(f);const packet=await ouvrir(f);assert.equal(packet.photos['fic-a'].length,1);assert.equal(b.counts.writes,0);
 const wrong=fixture('after',{...b,photoKey:otherKey});await wrong.click();assert.equal(wrong.box(),undefined);assert.match(wrong.status(),/2 photo\(s\) locale\(s\) inscrite\(s\) : 0 nouvelle\(s\) vérifiée\(s\), 0 sans association prouvée.*2 illisible\(s\)/);
 assert.equal(wrong.find('Créer avec les 0 photos vérifiées/validées'),undefined);
 wrong.find('Créer sans photos automatiques').handlers.click();await waitBox(wrong);assert.deepEqual(Object.keys((await ouvrir(wrong)).photos),[]);
});
test('VERT : zero genuine, unavailable, shrunk-to-zero distinct; no false ready link',async()=>{
 const b=await backendSetup({empty:true}),f=fixture('after',b);await f.click();assert.ok(f.box());assert.match(f.status(),/0 photo locale inscrite/);
 const g=fixture('after',{...b,unavailable:true});await g.click();assert.equal(g.box(),undefined);assert.match(g.status(),/inaccessible ou inventaire incomplet/);
 const h=fixture('after',{...(await backendSetup()),shrinkFail:true});await h.click();assert.equal(h.box(),undefined);assert.match(h.status(),/Aucune des photos proposées/);
});
test('VERT : timeout bounded, no auto-link without explicit choice, late read cannot create link',async()=>{
 const b=await backendSetup();let resolve;const hanging={...b.backend,keys:()=>new Promise(r=>resolve=r)};
 const f=fixture('after',{...b,backend:hanging,timeout:true});await f.click();assert.equal(f.box(),undefined);assert.match(f.status(),/ne répond pas/);
 resolve(['fic-a\u0000synthetique']);await new Promise(r=>setImmediate(r));assert.equal(f.box(),undefined);
 f.find('Créer sans photos automatiques').handlers.click();await waitBox(f);assert.deepEqual(Object.keys((await ouvrir(f)).photos),[]);
});

test('VERT : deux fiches, réduction partielle explicite et compte par fiche vérifié dans paquet réel',async()=>{
 const b=await backendSetup(),f=fixture('after',{...b,multi:true,partialShrink:true});await f.click();
 assert.equal(f.box(),undefined);assert.match(f.status(),/1 photo\(s\) sur 2 proposées/);
 assert.ok(f.all().some(n=>n.textContent==='Personne fictive : 1/1 photo(s)'));
 assert.ok(f.all().some(n=>n.textContent==='Hors période fictif : 0/1 photo(s)'));
 f.find('Accepter ce lien partiel').handlers.click();await waitBox(f);const packet=await ouvrir(f);assert.deepEqual(Object.keys(packet.photos),['fic-a']);assert.equal(b.counts.writes,0);
});
test('VERT : backend transitoirement indisponible n’est pas mémorisé comme faux zéro, Réessayer relit et retrouve le JPEG',async()=>{
 const b=await backendSetup(),f=fixture('after',b);let opens=0;
 f.ctx.importPassationPhotoStore=async()=>({...store,indexedDbBackend:()=>{opens++;return opens===1?{...b.backend,keys:async()=>{throw Error('panne fictive')}}:b.backend}});
 await f.click();assert.equal(f.box(),undefined);assert.match(f.status(),/inaccessible ou inventaire incomplet/);
 f.find('Réessayer').handlers.click();await waitBox(f);assert.equal(opens,2);assert.deepEqual((await ouvrir(f)).photos['fic-a'],[reduced]);assert.equal(b.counts.writes,0);
});
test('VERT : inventaire changé entre lecture des clés et photos ne génère jamais de lien',async()=>{
 const b=await backendSetup();let calls=0;const changed={...b.backend,keys:async p=>{const keys=await b.backend.keys(p);calls++;return calls===4?[...keys,p+'mutant-fictif']:keys}};
 const f=fixture('after',{...b,backend:changed});await f.click();assert.equal(f.box(),undefined);assert.match(f.status(),/a changé/);assert.equal(b.counts.writes,0);
});
test('VERT : douze JPEG locales distinctes + une choisie manuellement : 12/13 annoncé, lien caché avant choix',async()=>{
 const b=await backendSetup({empty:true});
 const raw=Buffer.from(real.split(',')[1],'base64');
 for(let i=0;i<12;i++){
  const variant='data:image/jpeg;base64,'+Buffer.concat([raw.subarray(0,2),Buffer.from([0xff,0xfe,0,3,i]),raw.subarray(2)]).toString('base64');
  await addVerified(b.actual,P[0],'variant-'+i,variant);
 }
 const f=fixture('after',b);await f.click();assert.ok(f.box());assert.match(f.status(),/12 photos/);
 const picker=f.all().find(n=>n.tag==='input'&&n.type==='file');picker.files=[{}];await picker.handlers.change();
 for(let i=0;i<100&&!f.find('Accepter ce lien partiel');i++)await new Promise(r=>setTimeout(r,5));
 assert.equal(f.box(),undefined);assert.match(f.status(),/12 photo\(s\) sur 13 proposées/);
 assert.ok(f.all().some(n=>n.textContent==='Personne fictive : 12/13 photo(s)'));
 f.find('Accepter ce lien partiel').handlers.click();await waitBox(f);assert.equal((await ouvrir(f)).photos['fic-a'].length,12);
 assert.equal(b.counts.writes,0);
});

test('photo historique lisible sans provenance : exclue du t3 automatique, confirmée seulement avec vérifiée ou choix sans photos, ancien record conservé',async()=>{
 const b=await backendSetup({legacy:true}),f=fixture('after',b);const before=await b.actual.keys('fic-a\u0000');await f.click();
 assert.equal(f.box(),undefined);assert.ok(f.all().some(n=>/sans association prouvée.*conservée/i.test(n.textContent)));assert.match(f.status(),/2 photo\(s\) locale\(s\) inscrite\(s\) : 1 nouvelle\(s\) vérifiée\(s\), 1 sans association prouvée.*0 illisible\(s\)/);
 const choose=f.find('Créer avec les 1 photos vérifiées/validées');assert.ok(choose);choose.handlers.click();await waitBox(f);
 assert.deepEqual((await ouvrir(f)).photos['fic-a'],[reduced]);assert.deepEqual(await b.actual.keys('fic-a\u0000'),before);assert.equal(b.counts.writes,0);
});
