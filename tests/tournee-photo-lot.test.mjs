import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {localCandidates,decodeLocalLot,associate,checkAssociation,canCommit,commitLocalLot,summarize,retryAssociation,discardAssociation,releaseLot} from '../big-cthu-beta/tournee-photo-lot.mjs';
const a={id:'fic-a',n:'Nom fictif A',a:'Adresse fictive A'},b={id:'fic-b',n:'Nom fictif B',a:'Adresse fictive B'};
const img='data:image/jpeg;base64,'+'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';
const img2='data:image/jpeg;base64,'+'/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAsICAoIBwsKCQoNDAsNERwSEQ8PESIZGhQcKSQrKigkJyctMkA3LTA9MCcnOEw5PUNFSElIKzZPVU5GVEBHSEX/2wBDAQwNDREPESESEiFFLicuRUVFRUVFRUVFRUVFRUVFRUVFRUVFRUVFRUVFRUVFRUVFRUVFRUVFRUVFRUVFRUVFRUX/wAARCABQAHgDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDOpce1A616OAMDitMyzL6jy+7zc1+ttreT7nPh8P7a+trHnGPajHtXo+B6UYHpXk/6yf8ATr/yb/gHT/Z/978P+CecY9qMe1ej4HpRt9v0o/1k/wCnX/k3/AD+z/734f8ABPOMe1GPavR8D0owPSj/AFk/6df+Tf8AAD+z/wC9+H/BPOMe1GPavR8D0owPSj/WT/p1/wCTf8AP7P8A734f8E84x7UY9q9HwPSjA9KP9ZP+nX/k3/AD+z/734f8E84x7UY9q9HwPSgAZ6Uf6yf9Ov8Ayb/gB/Z/978P+Ceb0VNd/wDH5P8A9dG/maK+qi+aKZ5rVnYiHWvRx0FecDrXo46CvleJP+XX/b36HpZf9r5fqFVtQ1CDTbVri4bCjgAdWPoKs15tr+ptqepyOGzDGSkQHTHr+NeDgsL9YqWey3PZpU+dli/8V6hduRC/2aPOQsfX8TWYL+8Ugi7nyDkfvD/jVeivp4UKcFaMUd6hFaJG/p3i2+tWVbo/aou+7h/wP+NdvaXcN9bJcW7h436H09j715TW34X1NrHU0id8QXB2MD0B7H8+K87G4CEoOdNWa/Ewq0U1eJ6DRRRXzhxBRRRQAUo60lKOtAHnl3/x+T/9dG/maKLv/j8n/wCujfzNFfqdP4F6HzMt2RDrXo46CvOB1r0cdBXy/En/AC6/7e/Q9LL/ALXy/UhvGKWVwykhliYgjscGvKR0r1wgMCGGQRgivLNRsn0+/mtnz8jfKSMbh2NcOUSXvx66Hv4Z7orUUUV7p1hSoxR1ZSQykEEdjSVoaHYtqGrQRAHYrb3OMgAc8/y/GoqSUIuUtkJuyuz0KfUI7eR0aORvLi852UDAXn1P+yelMOqRCCWYQztHGpfcFGGA6kc9v/1VJPYW9zJJJKmXki8ndxlV56eh+Y01dNhWGWHfKYpEZNhbhQ3XH/1818auSx5Go2PU45JxCsM3mZOVIX5cBSc8/wC2Omau1VXTrZbr7SU3SZJG7BwSFGR6fcH61aqZcunKNX6hSjrSUo61Azzy7/4/J/8Aro38zRRd/wDH5P8A9dG/maK/U6fwL0PmZbsiHWvRx0FecDrXo46Cvl+JP+XX/b36HpZf9r5fqFZGu6FHq8G5cJdIPkf19j7Vr0V8xTqSpSU4OzR6sZOLujyq7s7ixlMd1C0TA45HB+h6GoK9akijmXbKiuvXDAEVSGh6YpBFhBkHI+Svbhm8be/HXyOpYldUed2WnXWoyiO1hZyf4uij6mvQdG0aHR7bamHmf/WSY6+w9q0URI0CRoqKOiqMClrgxePniFypWRlUrOenQKKKK88xCiiigApR1pKUdaAPPLv/AI/J/wDro38zRRd/8fk//XRv5miv1On8C9D5mW7Ih1r0cA4Feb1N9ruP+fiX/vs15eZ5bLHclpW5b/jb/I6cNiFRvdXueh4NGDXnn2u4/wCfiX/vs0fa7j/n4l/77NeR/q5P/n4vu/4J1/2hH+U9DwaMGvPPtdx/z8S/99mj7Xcf8/Ev/fZo/wBXJ/8APxfd/wAEP7Qj/Keh4NGDXnn2u4/5+Jf++zR9ruP+fiX/AL7NH+rk/wDn4vu/4If2hH+U9DwaMGvPPtdx/wA/Ev8A32aPtdx/z8S/99mj/Vyf/Pxfd/wQ/tCP8p6Hg0YNeefa7j/n4l/77NH2u4/5+Jf++zR/q5P/AJ+L7v8Agh/aEf5T0PBoA5rzz7Xcf8/Ev/fZo+13H/PxL/32aP8AVyf/AD8X3f8ABD+0I/yhd/8AH5P/ANdG/maKiJJJJOSe5or6yK5YpHlt3dz/2Q==';
const files=[{size:1024,type:'image/jpeg',name:'Nom fictif A.jpg'}, {size:2048,type:'image/jpeg',name:'Nom fictif B.jpg'}];
const make=async(count=2)=>decodeLocalLot(Array.from({length:count},(_,i)=>({...files[i%2],i})),{decode:async f=>f.i%2?img2:img});
const assign=(row,p)=>{associate(row,p);checkAssociation(row,true)};
test('aucune identité déduite des noms de fichiers, confirmation individuelle obligatoire',async()=>{
 const rows=await make();assert.ok(rows.every(r=>!r.target&&!r.verified));assert.equal(canCommit(rows),false);
 associate(rows[0],a);checkAssociation(rows[0],true);associate(rows[1],b);
 await assert.rejects(commitLocalLot(rows,{getPatients:()=>[a,b],guard:()=>true,write:()=>{throw Error('NE DOIT PAS ECRIRE')}}),/Chaque photo/);
 checkAssociation(rows[1],true);assert.equal(canCommit(rows),true);
 associate(rows[0],b);assert.equal(rows[0].verified,false);
});
test('refuse doublons ID même si une fiche invalide, homonyme même adresse, fiche sans adresse',()=>{
 assert.deepEqual(localCandidates([a,{...a,n:''},b]).map(p=>p.id),['fic-b']);
 assert.deepEqual(localCandidates([a,{...a,id:'fic-c'},b]).map(p=>p.id),['fic-b']);
 assert.deepEqual(localCandidates([{...a,a:''},b]).map(p=>p.id),['fic-b']);
});
test('sélection multi fichiers, mauvais format/taille/décodage et limite : refus explicite, pas de troncature',async()=>{
 const rows=await decodeLocalLot([files[0],{size:1,type:'text/plain'},{size:0,type:'image/jpeg'},{size:21*1024*1024,type:'image/jpeg'},{size:1,type:'image/jpeg',bad:true}],{decode:async f=>{if(f.bad)throw Error('Image non lisible');return img}});
 assert.deepEqual(rows.map(r=>r.state),['ready','error','error','error','error']);assert.equal(summarize(rows).failed,4);
 await assert.rejects(decodeLocalLot(Array(25).fill(files[0]),{decode:async()=>img}),/maximum 24/);
});
test('même image même fiche dédoublonnée uniquement dans ce lot, autre fiche explicitement choisie demeure distincte',async()=>{
 const rows=await make(3);rows[1].url=img;rows[2].url=img;assign(rows[0],a);assign(rows[1],a);assign(rows[2],b);
 const writes=[];const report=await commitLocalLot(rows,{getPatients:()=>[a,b],guard:()=>true,write:async({patient,url,isContextValid})=>{assert.ok(isContextValid());writes.push({patient,url});return 'photo-'+writes.length}});
 assert.deepEqual(report,{total:3,saved:2,duplicate:1,uncertain:0,failed:0,remaining:0});assert.deepEqual(writes.map(r=>r.patient.id),['fic-a','fic-b']);
 assert.deepEqual(rows.map(r=>r.state),['saved','duplicate','saved']);
});
test('écriture partielle : limite/collision refusées et succès conservés ; aucune relance automatique',async()=>{
 const rows=await make(3);assign(rows[0],a);assign(rows[1],b);assign(rows[2],b);
 let calls=0;
 const report=await commitLocalLot(rows,{getPatients:()=>[a,b],guard:()=>true,write:async()=>{calls++;if(calls===2)throw new RangeError('full');if(calls===3)throw Error('collision');return 'ok'}});
 assert.equal(calls,3);assert.equal(report.saved,1);assert.equal(report.failed,2);
 assert.equal(rows[0].savedId,'ok');assert.equal(rows[1].verified,false);assert.equal(canCommit(rows),false);
 retryAssociation(rows[1]);checkAssociation(rows[1],true);discardAssociation(rows[2]);assert.equal(canCommit(rows),true);
 const retry=await commitLocalLot(rows,{getPatients:()=>[a,b],guard:()=>true,write:async()=>{calls++;return 'retry-ok'}});
 assert.equal(calls,4);assert.equal(retry.saved,2);assert.equal(rows[2].state,'discarded');
});
test('identité modifiée, clé/coffre/fermeture au milieu : contrôle avant et pendant writer, succès certain préservé',async()=>{
 const rows=await make(2);assign(rows[0],a);assign(rows[1],b);
 let current=[a,b],up=true,calls=0;
 const r=await commitLocalLot(rows,{getPatients:()=>current,guard:()=>up,write:async({isContextValid})=>{calls++;assert.ok(isContextValid());current=[a,{...b,a:'Adresse fictive changée'}];up=false;return 'ok-committed'}});
 assert.equal(calls,1);assert.equal(r.saved,1);assert.equal(r.failed,1);assert.match(rows[1].message,/contexte modifié/i);
 const other=await make(1);assign(other[0],a);up=true;current=[a,b];
 const fail=await commitLocalLot(other,{getPatients:()=>current,guard:()=>up,write:async({isContextValid})=>{up=false;assert.equal(isContextValid(),false);throw Error('abort transaction')}});
 assert.equal(fail.saved,0);assert.equal(fail.failed,1);
 releaseLot(other);assert.equal(other[0].url,null);assert.equal(other[0].target,null);
});

test('readback incertain après commit : aucun retry, image identique suivante non écrite, rapport explicite',async()=>{
 const rows=await make(2);rows[1].url=rows[0].url;assign(rows[0],a);assign(rows[1],a);
 let calls=0;const r=await commitLocalLot(rows,{getPatients:()=>[a,b],guard:()=>true,write:async()=>{calls++;const e=Error('Écriture photo incertaine : conserver et vérifier avant de répéter');e.code='PHOTO_COMMIT_UNCERTAIN';throw e}});
 assert.equal(calls,1);assert.equal(r.uncertain,2);assert.equal(r.failed,0);assert.equal(r.saved,0);assert.equal(canCommit(rows),false);retryAssociation(rows[0]);assert.equal(rows[0].state,'uncertain');assert.match(rows[0].message,/vérifie la fiche/);
});

import * as S from '../big-cthu-beta/tournee-photo-store.js';import * as W from '../big-cthu-beta/tournee-photo-identity.mjs';
import {spawnSync} from 'node:child_process';import {tmpdir} from 'node:os';import {join,resolve} from 'node:path';import {fileURLToPath} from 'node:url';
function fixtureIdb(){let dbs=new Map();const clone=structuredClone;global.IDBKeyRange={bound:(a,b)=>({a,b})};
function request(f,tx){let req={};tx.pending++;queueMicrotask(()=>{if(tx.aborted)return;try{req.result=f();req.onsuccess?.()}catch(e){req.error=e;req.onerror?.();if(!tx.aborted)tx.abort(e)}finally{tx.pending--;tx.finish()}});return req}
function dbObj(data){return{close(){},objectStoreNames:{contains:k=>data.has(k)},createObjectStore(k){data.set(k,new Map())},transaction(name,mode){let orig=data.get(name);if(!orig)throw Error('missing store');let map=new Map([...orig].map(([k,v])=>[k,clone(v)])),tx={pending:0,aborted:false,finished:false,finish(){if(this.pending||this.aborted||this.finished)return;queueMicrotask(()=>{if(this.pending||this.aborted||this.finished)return;this.finished=true;if(mode==='readwrite')data.set(name,map);this.oncomplete?.()})},abort(e){if(this.aborted)return;this.aborted=true;this.error=e||Error('Abort');queueMicrotask(()=>this.onabort?.())},objectStore(){function insert(k,v,add){if(mode!=='readwrite')throw Error('readonly');if(add&&map.has(k))throw Error('Constraint');map.set(k,clone(v));return k}return{get:k=>request(()=>clone(map.get(k)),tx),getAllKeys:range=>request(()=>[...map.keys()].sort().filter(k=>!range||k>=range.a&&k<=range.b),tx),getAll:()=>request(()=>[...map.keys()].sort().map(k=>clone(map.get(k))),tx),count:()=>request(()=>map.size,tx),add:(v,k)=>request(()=>insert(k,v,true),tx),put:(v,k)=>request(()=>insert(k,v,false),tx),delete:k=>request(()=>map.delete(k),tx)}}};tx.finish();return tx}}}
return{async databases(){return[...dbs.keys()].map(name=>({name}))},open(name){let r={};queueMicrotask(()=>{if(dbs.has(name)){r.result=dbObj(dbs.get(name));r.onsuccess?.();return}let data=new Map(),aborted=false;r.result=dbObj(data);r.transaction={abort(){aborted=true}};r.onupgradeneeded?.();if(aborted){r.error=Error('Abort upgrade');r.onerror?.();return}dbs.set(name,data);r.onsuccess?.()});return r}}}

test('lot + vrai écrivain provenance : deux écritures confirmées, ancienne photo intacte, aucun stockage réel',async()=>{
 global.indexedDB=fixtureIdb();const backend=S.indexedDbBackend(),key=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
 const old=await S.addLocalPhoto(backend,key,a.id,img);const oldRaw=await backend.get(a.id+'\0'+old);
 const rows=await decodeLocalLot(Array(3).fill({type:'image/jpeg',size:1024}),{decode:async()=>img});
 for(const [i,p] of [a,b,a].entries()){associate(rows[i],p);checkAssociation(rows[i],true)}
 let n=0;const report=await commitLocalLot(rows,{getPatients:()=>[a,b],guard:()=>true,write:async({patient,url,isContextValid})=>{n++;await backend.keys(patient.id+'\0');return W.addVerifiedLocalPhoto({cryptoKey:key,patient,url,isContextValid})}});
 assert.equal(report.saved,2);assert.equal(report.duplicate,1);assert.equal(n,2);
 const ar=await W.listVerifiedLocalPhotos(backend,key,a),br=await W.listVerifiedLocalPhotos(backend,key,b);
 assert.equal(ar.photos.length,1);assert.equal(ar.counts.unproven,1);assert.equal(br.photos.length,1);assert.equal(ar.photos[0].url,img);assert.deepEqual(await backend.get(a.id+'\0'+old),oldRaw);
 assert.equal(ar.photos[0].id,rows[0].savedId);
});
const readPublic=n=>fs.readFileSync(new URL('../big-cthu-beta/'+n,import.meta.url),'utf8');
test('vraie entrée titulaire : writer provenance obligatoire, garde transactionnelle et fermeture en cours bloquée; pas de réseau ni stockage des modules',()=>{
 const html=readPublic('tournee-complete.html'),start=html.indexOf('async function openTourPhotoLot(){'),end=html.indexOf('const LOCAL_PHOTO_UI=',start);assert.ok(start>=0&&end>start,'Bornes du gestionnaire groupé');const handler=html.slice(start,end);
 assert.match(html,/onclick="openTourPhotoLot\(\)"/);
 assert.match(handler,/import\("\.\/tournee-photo-identity\.mjs"\)/);assert.match(handler,/V\.addVerifiedLocalPhoto\(\{/);assert.match(handler,/isContextValid:\(\)=>guard\(\)&&isContextValid\(\)/);
 assert.match(handler,/await backend\.keys\(patient.id\+/);assert.doesNotMatch(handler,/M\.addLocalPhoto\(|fetch\(|sendBeacon|XMLHttpRequest/);
 assert.match(html,/if\(tourPhotoLotController\?\.isBusy\(\)\)/);
 for(const n of ['tournee-photo-lot.mjs','tournee-photo-lot-ui.mjs'])assert.doesNotMatch(readPublic(n),/localStorage|sessionStorage|indexedDB|fetch\s*\(|XMLHttpRequest|sendBeacon/);
});
test('staging Pages : neuf modules .mjs nominatifs réels copiés byte à byte, .mjs arbitraire refusé',()=>{
 const sw=readPublic('sw.js'),stage=fileURLToPath(new URL('../scripts/stage-big-cthu-beta.mjs',import.meta.url));
 const assets=[...sw.match(/const ASSETS=\[([\s\S]*?)\];/)[1].matchAll(/'\.\/([^']+)'/g)].map(m=>m[1]);
 const modules=['tournee-photo-identity.mjs','tournee-photo-future-backup.mjs', 'tournee-photo-backup-code.mjs','tournee-photo-lot.mjs','tournee-photo-lot-ui.mjs','tournee-passation-file-v1.mjs','tournee-passation-file-ui.mjs','tournee-passation-pdf.mjs','tournee-passation-zen-assets.mjs','tournee-passation-zen.mjs','tournee-passation-zen-scenes.mjs'];
 assert.ok(modules.every(m=>assets.includes(m)));assert.deepEqual(assets.filter(n=>n.endsWith('.mjs')).sort(),modules.sort());
 const tmp=fs.mkdtempSync(join(tmpdir(),'tournee-stage-fictif-'));
 try{
  const path=join(tmp,'big-cthu-beta');fs.mkdirSync(path);fs.mkdirSync(join(tmp,'pages-dist'));
  for(const name of assets)fs.writeFileSync(join(path,name),modules.includes(name)?readPublic(name):'fixture publique synthétique');
  fs.writeFileSync(join(path,'sw.js'),sw);fs.writeFileSync(join(path,'cockpit-navigation.json'),JSON.stringify({version:1,modules:['maison']}));
  const r=spawnSync(process.execPath,[stage],{cwd:tmp,encoding:'utf8'});assert.equal(r.status,0,r.stderr);
  for(const name of modules)assert.equal(fs.readFileSync(join(tmp,'pages-dist','big-cthu-beta',name),'utf8'),readPublic(name));
  const unknown='module-fictif-non-autorise.mjs';fs.writeFileSync(join(path,unknown),'fixture');
  fs.writeFileSync(join(path,'sw.js'),sw.replace("'./tournee-photo-lot-ui.mjs'","'./tournee-photo-lot-ui.mjs','./"+unknown+"'"));
  const rejected=spawnSync(process.execPath,[stage],{cwd:tmp,encoding:'utf8'});assert.notEqual(rejected.status,0);assert.match(rejected.stderr,/disallowed asset name/);
  assert.equal(fs.existsSync(join(tmp,'pages-dist','big-cthu-beta',unknown)),false);
 }finally{fs.rmSync(tmp,{recursive:true,force:true})}
});

import {runInNewContext} from 'node:vm';
test('entrée Patients : Nouveau patient reste premier, ajout groupé réservé au titulaire prêt sans conflit',()=>{
 const html=readPublic('tournee-complete.html'),code=html.slice(html.indexOf('function viewPat(){'),html.indexOf('function psortOf(){'));
 const ctx={q:'',flt:'all',FL:[['all','Tous']],esc:s=>s,patList:()=>'<div>Fictif</div>',render(){},tqLocalPhotosUsable:()=>true,secureConflictDetected:false};
 runInNewContext(code+'this.view=viewPat;',ctx,{timeout:1000});
 const valid=ctx.view();assert.ok(valid.indexOf('＋ Nouveau patient')<valid.indexOf('Ajouter plusieurs photos'));assert.ok(valid.indexOf('Ajouter plusieurs photos')<valid.indexOf('type="search"'));
 ctx.secureConflictDetected=true;assert.doesNotMatch(ctx.view(),/Ajouter plusieurs photos/);
 ctx.secureConflictDetected=false;ctx.tqLocalPhotosUsable=()=>false;assert.doesNotMatch(ctx.view(),/Ajouter plusieurs photos/);
 delete ctx.tqLocalPhotosUsable;assert.doesNotThrow(()=>ctx.view());assert.doesNotMatch(ctx.view(),/Ajouter plusieurs photos/);
});
import {mountPhotoLot} from '../big-cthu-beta/tournee-photo-lot-ui.mjs';
function lotUiFixture(){
 class N{
  constructor(tag){this.tag=tag;this.textContent='';this.nodes=[];this.style={};this.handlers={};this.value='';this.isConnected=true;this.hidden=false;this.disabled=false;this.files=[]}
  append(...items){this.nodes.push(...items)}replaceChildren(){this.nodes=[];this.textContent=''}setAttribute(k,v){this[k]=v}focus(){}
  addEventListener(name,fn){this.handlers[name]=fn}
  querySelectorAll(){return this.walk().filter(n=>['input','select','button'].includes(n.tag))}
  walk(){return[this,...this.nodes.flatMap(n=>n instanceof N?n.walk():[])]}
 }
 return {host:new N('host'),document:{createElement:t=>new N(t),createTextNode:t=>new N('text')},find:(host,tag,text)=>host.walk().find(n=>n.tag===tag&&(text===undefined||n.textContent===text))};
}
test('CTA protection : vrai module UI, seulement après écriture confirmée; aucun export, fermeture avant ouverture',async()=>{
 const original=global.document,f=lotUiFixture();global.document=f.document;
 try{
  let resolveWrite,calls=0,protectedCount=0,valid=true;
  const controller=mountPhotoLot(f.host,{getPatients:()=>[a,b],contextValid:()=>valid,decode:async()=>img,write:async()=>{calls++;return new Promise(r=>resolveWrite=r)},onClose:()=>{},afterCommit:async()=>{},onProtect:()=>{protectedCount++;assert.equal(f.host.nodes[0].nodes.length,0)}});
  let protect=f.find(f.host,'button','Protéger mes nouvelles photos');
  assert.equal(protect.hidden,true);assert.equal(protect.disabled,true);assert.equal(protect.style.display,'none');protect.onclick();assert.equal(protectedCount,0);
  const input=f.host.walk().find(n=>n.tag==='input'&&n.type==='file');input.files=[{size:1024,type:'image/jpeg'}];await input.handlers.change();
  const select=f.find(f.host,'select');select.value=a.id;select.handlers.change();
  const box=f.host.walk().find(n=>n.tag==='input'&&n.type==='checkbox');box.checked=true;box.handlers.change();
  const commit=f.host.walk().find(n=>n.tag==='button'&&n.textContent.startsWith('Enregistrer 1'));
  const pending=commit.onclick();assert.equal(calls,1);protect=f.find(f.host,'button','Protéger mes nouvelles photos');assert.equal(protect.disabled,true);assert.equal(protect.style.display,'none');protect.onclick();assert.equal(protectedCount,0);
  resolveWrite('saved');await pending;assert.equal(protectedCount,0);protect=f.find(f.host,'button','Protéger mes nouvelles photos');assert.equal(protect.hidden,false);assert.equal(protect.disabled,false);assert.equal(protect.style.display,'');
  valid=false;protect.onclick();assert.equal(protectedCount,0);valid=true;protect.onclick();assert.equal(protectedCount,1);protect.onclick();assert.equal(protectedCount,1);assert.equal(controller.isBusy(),false);
 }finally{global.document=original}
});
test('CTA protection : erreur/écriture incertaine seules ne donnent pas accès au raccourci',async()=>{
 const original=global.document,f=lotUiFixture();global.document=f.document;
 try{
  let count=0;mountPhotoLot(f.host,{getPatients:()=>[a,b],contextValid:()=>true,decode:async()=>img,write:async()=>{const e=Error('Écriture photo incertaine');e.code='PHOTO_COMMIT_UNCERTAIN';throw e},onClose:()=>{},afterCommit:async()=>{},onProtect:()=>count++});
  const input=f.host.walk().find(n=>n.tag==='input'&&n.type==='file');input.files=[{size:1024,type:'image/jpeg'}];await input.handlers.change();
  const select=f.find(f.host,'select');select.value=a.id;select.handlers.change();const box=f.host.walk().find(n=>n.tag==='input'&&n.type==='checkbox');box.checked=true;box.handlers.change();
  await f.host.walk().find(n=>n.tag==='button'&&n.textContent.startsWith('Enregistrer 1')).onclick();
  const protect=f.find(f.host,'button','Protéger mes nouvelles photos');assert.equal(protect.hidden,true);assert.equal(protect.disabled,true);assert.equal(protect.style.display,'none');protect.onclick();assert.equal(count,0);
 }finally{global.document=original}
});
test('raccord exact : ferme d’abord la modale puis ouvre récupération, sans export automatique',()=>{
 const html=readPublic('tournee-complete.html'),code=html.slice(html.indexOf('async function openTourPhotoLot(){'),html.indexOf('async function addLocalPhotos(pid,inp){'));
 const run=code.match(/onProtect:\(\)=>\{([^\n]+)\},/)[1];
 assert.ok(run.indexOf('container.remove()')<run.indexOf('closePk()'));assert.ok(run.indexOf('closePk()')<run.indexOf('openTourRecovery()'));assert.match(run,/secureKey===key&&secureGen===generation/);assert.doesNotMatch(run,/export|download|future-photo-export|fetch/);
});
