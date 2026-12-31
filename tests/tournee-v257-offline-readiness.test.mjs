import { assertPublicCacheParity, publicWorkerCache } from './helpers/tournee-public-cache.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';

const read=name=>readFile(new URL('../big-cthu-beta/'+name,import.meta.url),'utf8');
async function fixture({activeWorker=false,cachePresent=true,complete=true,controlled=true,offline=false,denied=false,staleCachePresent=false,missingAsset=null}={}){
 const html=await read('tournee-controle-iphone.html');
 const cacheName=activeWorker?publicWorkerCache(await read('sw.js')):html.match(/\bconst CACHE_NAME\s*=\s*['"](big-cthu-public-v2-v\d+)['"]/)?.[1];
 assert.ok(cacheName,'le nom du cache doit être explicite');
 const script=html.match(/<script id="diagnostic-script">([\s\S]*?)<\/script>/)?.[1];
 assert.ok(script,'test du script réel du contrôle');
 const nodes=new Map(),callbacks=new Map();
 const get=id=>{
  if(!nodes.has(id))nodes.set(id,{textContent:'',dataset:{},addEventListener:(name,callback)=>callbacks.set(id+':'+name,callback)});
  return nodes.get(id);
 };
 const paths=['tournee-complete.html','tournee-demarrage.html','tournee-controle-iphone.html','tournee-passation-scope-v4.js','tournee-passation-file-v1.mjs','tournee-passation-file-ui.mjs','tournee-passation-pdf.mjs','tournee-passation-zen-assets.mjs','tournee-passation-zen.mjs','tournee-passation-zen-scenes.mjs','tournee-photo-diagnostic.js','tournee-photo-diagnostic-ui.js','tournee-photo-diagnostic-v2.js','tournee-photo-diagnostic-ui-v2.js','tournee-photo-identity.mjs','tournee-photo-future-backup.mjs','tournee-photo-future-ui.js','tournee-photo-lot.mjs','tournee-photo-lot-ui.mjs'];
 const opened=[];
 const staleName='big-cthu-public-v2-v'+(Number(cacheName.match(/v(\d+)$/)[1])-1);
 const caches={
  keys:async()=>{if(denied)throw Error('not allowed');return [...(staleCachePresent?[staleName]:[]),...(cachePresent?[cacheName]:[])]},
  open:async name=>{opened.push(name); return {match:async url=>{
   const found=paths.find(path=>url.endsWith(path));
   return found&&found!==missingAsset&&(!(!complete&&found==='tournee-demarrage.html'))?{ok:true}:undefined;
  }}}
 };
 const window={},ctx={
  window,document:{getElementById:get},caches,navigator:{serviceWorker:{controller:controlled?{}:null},onLine:!offline},
  URL,location:{href:'https://example.test/chroniques-cendreval/big-cthu-beta/tournee-controle-iphone.html'},
  matchMedia:()=>({matches:false})
 };
 runInNewContext(script,ctx,{timeout:1000});
 const state=await window.tourneeOfflineCheck();
 return {state,get,html,callbacks,opened,cacheName};
}
test('V257 : cache complet et service actif = pages publiques prêtes pour essai réel',async()=>{
 const f=await fixture({offline:true});
 assert.equal(f.state.ready,true);
 assert.equal(f.state.reason,'public-shell');
 assert.equal(f.get('result').dataset.state,'ready');
 assert.match(f.get('network').textContent,/hors ligne/);
 assert.match(f.get('result').textContent,/essai réel/);
 assert.ok(f.callbacks.has('check-now:click'));
});
test('V257 : cache absent, partiel ou SW sans contrôleur = jamais prêt',async()=>{
 for(const [options,reason] of [
  [{cachePresent:false},'missing-cache'],
  [{complete:false},'incomplete-cache'],
  [{controlled:false},'not-controlled']
 ]){
  const f=await fixture(options);
  assert.equal(f.state.ready,false);
  assert.equal(f.state.reason,reason);
  assert.equal(f.get('result').dataset.state,'attention');
 }
});
test('V257 : accès CacheStorage refusé donne un état prudent sans erreur trompeuse',async()=>{
 const f=await fixture({denied:true});
 assert.equal(f.state.ready,false);
 assert.equal(f.state.reason,'unavailable');
 assert.equal(f.get('result').dataset.state,'error');
 assert.match(f.get('result').textContent,/ne signifie pas que tes dossiers ont disparu/);
});
test('V257 : aucun accès aux données de santé, aucun réseau et intégration guide + cache',async()=>{
 const [html,guide,sw,packageJson]=await Promise.all([
  read('tournee-controle-iphone.html'),read('tournee-demarrage.html'),read('sw.js'),
  readFile(new URL('../package.json',import.meta.url),'utf8')
 ]);
 assert.doesNotMatch(html,/localStorage|sessionStorage|indexedDB|document\.cookie|XMLHttpRequest|fetch\s*\(|sendBeacon/);
 assert.doesNotMatch(html,/tidel_Pl|tidel_absences_journal_v1|Topaze\.fr/);
 assert.match(html,/CacheStorage/);
 assert.match(guide,/tournee-controle-iphone\.html/);
 assert.match(sw,/'\.\/tournee-controle-iphone\.html'/);
 for(const name of ['tournee-passation-scope-v4.js','tournee-passation-file-v1.mjs','tournee-passation-file-ui.mjs','tournee-passation-pdf.mjs','tournee-passation-zen-assets.mjs','tournee-passation-zen.mjs','tournee-passation-zen-scenes.mjs','tournee-photo-diagnostic.js','tournee-photo-diagnostic-ui.js','tournee-photo-diagnostic-v2.js','tournee-photo-diagnostic-ui-v2.js','tournee-photo-identity.mjs','tournee-photo-future-backup.mjs','tournee-photo-future-ui.js','tournee-photo-lot.mjs','tournee-photo-lot-ui.mjs'])assert.ok(sw.includes("'./"+name+"'"),'Ressource nouvelle dans cache : '+name);
 assertPublicCacheParity(sw,html);
 const actual=await fixture({activeWorker:true});
 assert.equal(actual.state.ready,true);
 assert.match(packageJson,/tests\/tournee-v257-offline-readiness\.test\.mjs/);
});

test('Ressource diagnostic ou passation absente : jamais prêt',async()=>{
 for(const name of ['tournee-passation-scope-v4.js','tournee-passation-file-v1.mjs','tournee-passation-file-ui.mjs','tournee-passation-pdf.mjs','tournee-passation-zen-assets.mjs','tournee-passation-zen.mjs','tournee-passation-zen-scenes.mjs','tournee-photo-diagnostic.js','tournee-photo-diagnostic-ui.js','tournee-photo-diagnostic-v2.js','tournee-photo-diagnostic-ui-v2.js','tournee-photo-identity.mjs','tournee-photo-future-backup.mjs','tournee-photo-future-ui.js','tournee-photo-lot.mjs','tournee-photo-lot-ui.mjs']){const f=await fixture({activeWorker:true,missingAsset:name});assert.equal(f.state.ready,false,name);assert.equal(f.state.reason,'incomplete-cache',name)}
});

test('Cache précédent seul : jamais prêt ; le contrôle n’ouvre que le cache actif du worker',async()=>{
 const missing=await fixture({activeWorker:true,cachePresent:false,staleCachePresent:true});
 assert.equal(missing.state.ready,false);
 assert.equal(missing.state.reason,'missing-cache');
 assert.deepEqual(missing.opened,[]);
 const partial=await fixture({activeWorker:true,complete:false,staleCachePresent:true});
 assert.equal(partial.state.ready,false);
 assert.equal(partial.state.reason,'incomplete-cache');
 assert.ok(partial.opened.length>0);
 assert.ok(partial.opened.every(name=>name===partial.cacheName));
 const full=await fixture({activeWorker:true,staleCachePresent:true});
 assert.equal(full.state.ready,true);
 assert.ok(full.opened.length>0);
 assert.ok(full.opened.every(name=>name===full.cacheName));
});
