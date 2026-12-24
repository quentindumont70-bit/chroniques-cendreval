import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {inflateSync} from 'node:zlib';

const base=new URL('../big-cthu-beta/',import.meta.url);
const read=name=>readFile(new URL(name,base),'utf8');
const pages=['budget.html','voyages.html','cantine.html','repas.html','agenda.html','maison.html','passions.html','sauvegardes.html','capture.html','garde-manger.html'];

test('iPhone: manifeste autonome garde une identité stable et la même portée',async()=>{
 const manifest=JSON.parse(await read('manifest.webmanifest'));
 assert.equal(manifest.id,'./');
 assert.equal(manifest.start_url,'./index.html');
 assert.equal(manifest.scope,'./');
 assert.equal(manifest.display,'standalone');
 assert.equal(manifest.lang,'fr');
 assert.ok((await read('icon.svg')).includes('<svg'));
 assert.ok(manifest.icons.some(i=>i.src==='./apple-touch-icon.png'&&i.sizes==='180x180'&&i.type==='image/png'));
 const png=await readFile(new URL('apple-touch-icon.png',base));
 assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
 assert.equal(png.readUInt32BE(16),180);
 assert.equal(png.readUInt32BE(20),180);
 const length=png.readUInt32BE(33);
 assert.equal(png.subarray(37,41).toString(),'IDAT');
 assert.equal(inflateSync(png.subarray(41,41+length)).length,180*(1+180*4));
});

test('iPhone: guide accessible depuis le cockpit avec précautions de migration',async()=>{
 const [home,guide]=await Promise.all([read('index.html'),read('installation-iphone.html')]);
 assert.match(home,/href="\.\/installation-iphone\.html"/);
 assert.match(home,/rel="manifest"/);
 assert.match(home,/apple-mobile-web-app-capable/);
 assert.match(home,/rel="apple-touch-icon"/);
 assert.match(home,/controllerchange/);
 assert.match(guide,/Ouvrir comme app web/);
 assert.match(guide,/rel="apple-touch-icon"/);
 assert.match(guide,/stockages (?:séparés|locaux|distincts)/);
 assert.match(guide,/anciens raccourcis/);
 assert.match(guide,/sauvegardes\.html/);
 assert.match(guide,/Copier l'adresse principale/);
 assert.match(guide,/id="testStorage"/);
 assert.match(guide,/localStorage\.removeItem\(key\)/);
 assert.match(guide,/display-mode: standalone/);
 assert.match(guide,/Une seule icône|une seule icône/);
 assert.doesNotMatch(guide,/api\.openai\.com|api\.anthropic\.com|generativelanguage\.googleapis\.com/);
});

test('iPhone: les principales tentacules portent le même manifeste et activent le cache',async()=>{
 for(const page of pages){
  const source=await read(page);
  assert.match(source,/rel="manifest" href="\.\/manifest\.webmanifest"/,page);
  assert.match(source,/apple-mobile-web-app-capable/,page);
  assert.match(source,/src="\.\/mobile-boot\.js" defer/,page);
 }
 const boot=await read('mobile-boot.js');
 assert.match(boot,/worker\.register\('\.\/sw\.js'(?:,\{updateViaCache:'none'\})?\)/);
});

test('iPhone: le service worker contient les ressources publiques requises',async()=>{
 const sw=await read('sw.js');
 assert.match(sw,/const CACHE='big-cthu-public-v2-v\d+'/);
 assert.match(sw,/ignoreSearch:true/);
 const assets=sw.match(/const ASSETS=\[([\s\S]*?)\];/)[1];
 const names=[...assets.matchAll(/'\.\/([^']+)'/g)].map(x=>x[1]);
 assert.equal(names.length,new Set(names).size);
 for(const name of ['index.html','installation-iphone.html','mobile-boot.js','sauvegardes.html','voyages.html','cantine.html','spartiate-suivi.html','manifest.webmanifest','icon.svg','apple-touch-icon.png']){
  assert.ok(names.includes(name),name+' missing');
  if(name.endsWith('.png'))await readFile(new URL(name,base));else await read(name);
 }
 const guide=await read('installation-iphone.html');
 const localLinks=[...guide.matchAll(/href="\.\/([^"#?]+)"/g)].map(x=>x[1]);
 for(const file of localLinks)assert.ok(names.includes(file),'Guide link not cached: '+file);
});

test('iPhone: navigation avec un paramètre conserve le mode hors-ligne',async()=>{
 const source=await read('sw.js');
 const listeners={};
 const hit={status:200,label:'cached page'};
 const caches={
  async open(){return {async addAll(){}}},async keys(){return []},async match(request,opts){
   const url=typeof request==='string'?request:request.url;
   if(url.includes('/voyages.html')&&opts?.ignoreSearch)return hit;
   return null;
  }
 };
 const scope='https://example.invalid/chroniques-cendreval/big-cthu-beta/';
 const self={location:{origin:'https://example.invalid'},registration:{scope},clients:{claim:async()=>{}},
  skipWaiting(){},addEventListener(type,fn){listeners[type]=fn}};
 runInNewContext(source,{self,caches,fetch:()=>Promise.reject(new Error('offline')),URL,Promise});
 let response;
 const event={request:{url:scope+'voyages.html?utm_source=iphone',method:'GET',mode:'navigate'},
  respondWith(value){response=value}};
 listeners.fetch(event);
 assert.equal(await response,hit);
});

test('iPhone: aucune ressource distante requise pour le shell public',async()=>{
 const sw=await read('sw.js');
 assert.doesNotMatch(sw,/api\.openai|api\.anthropic|fetch\(['"]https:\/\//);
 assert.match(sw,/r\.method!=='GET'/);
 assert.match(sw,/origin!==self\.location\.origin/);
});

test('Tournée IDEL: une seule entrée officielle chiffrée et accès legacy uniquement pour exporter',async()=>{
 const [home,legacy,secure,sw]=await Promise.all([read('index.html'),read('tournee.html'),read('tournee-complete.html'),read('sw.js')]);
 assert.match(home,/b\.href='\.\/tournee-complete\.html'/);
 assert.match(home,/id="openTourneeSecure"/);
 assert.doesNotMatch(home,/id="openTourneeCurrent"/);
 assert.match(home,/id="tourneeLegacyExport"/);
 assert.match(home,/href="\.\/tournee\.html" id="tourneeLegacyExport"/);
 assert.match(home,/\['tour','Tournée \(chiffrée\)','tournee-complete\.html'\]/);
 assert.match(home,/id==='tourfull'\?'tour':id/);
 assert.doesNotMatch(home,/claude\.ai\/artifact/);
 assert.match(legacy,/<main id="app"><\/main>/);
 assert.match(legacy,/function importAll\(inp\)/);
 assert.match(secure,/tour-security-gate/);
 assert.match(secure,/AES-GCM/);
 assert.match(sw,/big-cthu-public-v2-v\d+/);
 assert.match(sw,/'\.\/tournee\.html'/);
 assert.match(sw,/'\.\/tournee-complete\.html'/);
});


test('iPhone V76: guide affiche une seule Tournée officielle et conserve l export historique',async()=>{
 const guide=await read('installation-iphone.html');
 assert.match(guide,/Tournée officielle : une seule version chiffrée/);
 assert.match(guide,/href="\.\/tournee-complete\.html"/);
 assert.match(guide,/ouvrir uniquement l'ancienne Tournée pour exporter/);
 assert.match(guide,/Ne supprime jamais l'ancien stockage/);
 const directLinks=guide.slice(guide.indexOf('const entries=['),guide.indexOf('];',guide.indexOf('const entries=[')));
 assert.match(directLinks,/\['Tournée complète chiffrée','tournee-complete\.html'\]/);
 assert.doesNotMatch(directLinks,/Tournée actuelle|tournee\.html/);
});

test('iPhone V76: état hors ligne informatif sans prétendre synchroniser',async()=>{
 const guide=await read('installation-iphone.html');
 assert.match(guide,/id="offlineState"/);
 assert.match(guide,/navigator\.onLine===false/);
 assert.match(guide,/addEventListener\('offline',renderNetwork\)/);
 assert.match(guide,/addEventListener\('online',renderNetwork\)/);
 assert.match(guide,/seules les pages déjà mises en cache/);
 assert.doesNotMatch(guide,/synchronisation automatique des patients/);
});


test('Discobinch: importer un lot présente les doublons, préserve les fiches et refuse un aperçu périmé',async()=>{
 const source=await read('discobinch.html');
 const slice=(a,b)=>{const i=source.indexOf(a);assert.ok(i>=0,a);const j=source.indexOf(b,i);assert.ok(j>i,b);return source.slice(i,j)};
 assert.match(source,/<details id="importReplace"><summary>Restaurer une sauvegarde complète/);
 const fileHandlers={},elements={};
 const el=(tag,text)=>({tag,text});
 const $=id=>elements[id]??={disabled:false,children:[],replaceChildren(){this.children=[]},append(x){this.children.push(x)},addEventListener(ev,cb){fileHandlers[id+ev]=cb}};
 const photo={id:'a',art:'Artiste',alb:'Existant',fmt:'Vinyle',fav:true,cover:'https://example.invalid/a.jpg'};
 const fresh={id:'b',art:'Artiste',alb:'Nouveau',fmt:'Vinyle'};
 const input={d:[{...photo,fav:false,cover:''},fresh,fresh],wish:[]};
 let current=JSON.stringify({d:[photo],wish:[{id:'w',art:'Souhait',alb:'À garder'}]}),writes=0,confirmations=0;
 const localStorage={getItem:()=>current,setItem:(_key,value)=>{writes++;current=value;}};
 const app=runInNewContext(`
 let staged,collection,wishlist;const KEY='fixture';const render=()=>{};const privateSleeves=new Map(),sleeveReady=Promise.resolve();
 ${slice('const len=','const isWish=')}${slice('const isWish=','function store(')}
 ${slice('const key=','function el(')}${slice('function parseFile(', "\x24('merge').addEventListener")}
 discoPhotosReady=true;({importNow});
 `,{$,el,JSON,URL,localStorage,confirm:()=>{confirmations++;return true}});
 const choose=data=>fileHandlers.importfilechange({target:{files:[{size:200,text:async()=>JSON.stringify(data)}]}});
 await choose(input);
 assert.match($('importpreview').textContent,/1 disque.*2 doublon/);
 assert.equal($('importlist').children.length,3);
 assert.equal(writes,0);
 current=JSON.stringify({...JSON.parse(current),marker:'nouvel onglet'});
 app.importNow('merge');
 assert.equal(writes,0);assert.equal(confirmations,0);
 assert.match($('importpreview').textContent,/collection a changé/);
 app.importNow('merge');
 assert.equal(writes,1);assert.equal(confirmations,1);
 assert.deepEqual(JSON.parse(current).d[0],photo);
 assert.equal(JSON.parse(current).d.length,2);
 assert.equal(JSON.parse(current).wish.length,1);
 assert.equal(JSON.parse(current).marker,'nouvel onglet');
 await choose(input);assert.equal($('merge').disabled,true);
 let resolve;
 const older=fileHandlers.importfilechange({target:{files:[{size:1,text:()=>new Promise(r=>{resolve=r})}]}});
 await choose({d:[],wish:[]});resolve(JSON.stringify(input));await older;
 assert.match($('importpreview').textContent,/^0 disque.*0 doublon/);
 assert.equal(writes,1);
 await choose({d:[{...fresh,cover:'https://example.invalid/new-cover.jpg'}],wish:[]});
 assert.match($('importpreview').textContent,/^0 disque.*1 pochette/);
 assert.equal($('merge').disabled,false);
 assert.equal(writes,1);
 app.importNow('merge');
 assert.equal(writes,2);
 assert.equal(JSON.parse(current).d[1].cover,'https://example.invalid/new-cover.jpg');
 assert.equal(JSON.parse(current).d.length,2);
});


test('Discobinch : compléter seulement la pochette d’une fiche identifiable vide',async()=>{
 const src=await read('discobinch.html');
 const start=src.indexOf('function classifyDiscoCover('),end=src.indexOf('function previewDiscoImport(',start);
 assert.ok(start>=0&&end>start);
 const plan=runInNewContext(src.slice(start,end)+';planDiscoImport',{URL,key:x=>JSON.stringify([x.art,x.alb,x.fmt])});
 const photo='https://example.invalid/cover.jpg';
 const album=(id,fields={})=>({id,art:'Artiste',alb:id,fmt:'Vinyle',fav:true,...fields});
 const bare=album('sans-edition'),known=album('identifie',{barcode:'123456789012'}),wrong=album('autre-edition',{barcode:'222222222222'}),locked=album('photo-locale'),already=album('en-ligne',{cover:'https://example.invalid/existing.jpg'}),unconfirmed=album('a-verifier',{edition:'Réédition'}),duplicate=album('multiple'),invalid=album('url-refusee');
 const old={d:[bare,known,wrong,locked,already,unconfirmed,duplicate,invalid],wish:[]};
 const packet={d:old.d.map(x=>({...x,id:'entrant-'+x.id,cover:photo,fav:false})),wish:[]};
 packet.d[2].barcode='333333333333';delete packet.d[5].edition;packet.d.push({...packet.d[6],cover:'https://example.invalid/other.jpg'});
 packet.d[7].cover='https://user:pass@example.invalid/x.jpg';
 const result=plan(old,packet,new Set([JSON.stringify([locked.art,locked.alb,locked.fmt])]));
 assert.equal(result.coverAdded,2);assert.equal(result.added,0);assert.equal(result.duplicates,7);
 assert.deepEqual(result.d.slice(0,2).map(x=>[x.cover,x.id,x.fav]),[[photo,bare.id,true],[photo,known.id,true]]);
 assert.deepEqual(result.d.slice(2),old.d.slice(2));
 for(const item of ['Édition différente : ignorée','Photo personnelle conservée','Pochette existante conservée','Édition à vérifier : ignorée','Éditions multiples : ignorées','Lien de pochette refusé'])
  assert.ok(result.entries.some(x=>x.status===item),item);
 assert.equal(plan(old,packet,new Set(),false).coverAdded,0);
 assert.match(src,/const privatePhoto=x.wish\?null:sleevePreview\(x\);if\(privatePhoto\)card.append\(privatePhoto\);if\(!x.wish&&x.cover&&!privatePhoto\)/);
});
