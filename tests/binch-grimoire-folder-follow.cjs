const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const code=fs.readFileSync(__dirname+'/../public/binch/sync-easy.js','utf8');
const page=fs.readFileSync(__dirname+'/../public/binch/index.html','utf8');
assert.match(page,/<section id="binch-direct-import"[^>]*>[\s\S]*?<div id="binch-easy-sync-slot"><\/div>[\s\S]*?id="binch-direct-file"/);
const flush=()=>new Promise(setImmediate);
const slots={};
function ctx({folder=false,file=false,replacement=null,perm='granted',remembered,autoSaved=false,grantOnRequest=false,legacy=false,ready='interactive'}={}){
 const watches=new Map(), imports=[], timers=new Map(), listeners={}, nodes={}, data=new Map([['grimoire.hub.v3',JSON.stringify({data:{pseudo:'Fixture'}})],['grimoire.bridge.last',JSON.stringify({name:'Fixture',realm:'Realm'})]]);
 let i=0, read=0, requests=0, lookups=[], last=0;
 if(autoSaved)data.set('binch.sync.auto.v1','1');
 const err=name=>Object.assign(Error(name),{name});
 const fake=(name,n,p='Fixture',realm='Realm')=>({name,size:1024,lastModified:n,text:async()=>{read++;return JSON.stringify({name:p,realm,level:n})}});
 const nextFile=()=>({kind:'file',getFile:async()=>{if(!replacement)throw err('NotFoundError');return replacement},queryPermission:async()=>perm,requestPermission:async()=>{requests++;if(grantOnRequest)perm='granted';return perm}});
 const dir={kind:'directory',queryPermission:async()=>perm,requestPermission:async()=>{requests++;if(grantOnRequest)perm='granted';return perm},getFileHandle:async name=>{lookups.push(name);if(!replacement||replacement.name!==name)throw err('NotFoundError');return {getFile:async()=>replacement}}};
 function node(id){return nodes[id]??={id,dataset:{},listeners:{},addEventListener(e,cb){this.listeners[e]=cb},prepend(box){for(const x of box.innerHTML.matchAll(/id="([^"]+)"/g))node(x[1]);node(box.id).parent=id;box.parentNode=this;this.child=box}}}
 node(legacy?'grimoire-bridge':'binch-easy-sync-slot');
 const doc={readyState:ready,visibilityState:'visible',getElementById:id=>nodes[id],createElement:()=>({}),addEventListener:(e,fn)=>listeners[e]=fn};
 const window={indexedDB:{},BinchSync:{parsePayload:JSON.parse,importCharacter:s=>{if(s.level<last)throw Error('capture ancienne');last=s.level;imports.push(s.level);return true}},addEventListener:(e,fn)=>listeners[e]=fn};
 if(file)window.showOpenFilePicker=async options=>{slots.options=options;return [nextFile()]};
 if(folder)window.showDirectoryPicker=async options=>{assert.equal(options.mode,'read');return dir};
 if(remembered==='dir')remembered=dir;
 const indexedDB={open:()=>{const q={result:{close(){},transaction(){const t={objectStore(){return {get(){const v={result:remembered};queueMicrotask(()=>v.onsuccess());return v},put(h){remembered=h;queueMicrotask(()=>t.oncomplete())}}}};return t}}};queueMicrotask(()=>q.onsuccess());return q}};
 vm.runInNewContext(code,{MutationObserver:class {constructor(cb){this.cb=cb}observe(n,opts){assert.equal(opts.childList,true);watches.set(n,this.cb)}},document:doc,window,indexedDB,localStorage:{getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)},setTimeout:(fn,delay)=>{assert.equal(delay,30000);timers.set(++i,fn);return i},clearTimeout:id=>timers.delete(id)});
 return {fake,doc,nodes,listeners,timers,imports,lookups,
 movePanelToLegacy:()=>{const slot=nodes['binch-easy-sync-slot'],box=nodes['binch-easy-sync-slot'].child??node('binch-sync-import-slot').child,legacy=node('binch-sync-import-slot');box.parentNode=legacy;slot.child=null;legacy.child=box;watches.get(slot)?.();return box;},read:()=>read,requests:()=>requests,setFile:f=>replacement=f,
 click:async id=>{await nodes[id].listeners.click();await flush()},
 toggle:async flag=>{await nodes['binch-easy-auto'].listeners.change({target:{checked:flag}});await flush()},
 visible:async flag=>{doc.visibilityState=flag?'visible':'hidden';listeners.visibilitychange();await flush()},
 tick:async()=>{const [id,fn]=[...timers.entries()].at(-1);timers.delete(id);await fn();await flush()}};
}
(async()=>{
 const A=ctx({folder:true,file:true});await flush();
 assert.equal(A.doc.readyState,'interactive');assert(!A.nodes['grimoire-bridge']);
 assert.equal(A.nodes['binch-easy-sync'].parent,'binch-easy-sync-slot');
 const anchored=A.nodes['binch-easy-sync-slot'].child;
 assert.equal(A.movePanelToLegacy(),anchored);
 assert.equal(anchored.parentNode,A.nodes['binch-easy-sync-slot'],'repair later relocation without replacing panel');
 assert(A.nodes['binch-easy-folder']);assert(A.nodes['binch-easy-auto'].disabled);assert.equal(A.requests(),0);assert.equal(A.read(),0);
 A.movePanelToLegacy();A.movePanelToLegacy();A.movePanelToLegacy();
 assert.equal(anchored.parentNode.id,'binch-sync-import-slot','bound repeated adversarial moves');
 A.listeners.focus();await flush();
 assert.equal(anchored.parentNode,A.nodes['binch-easy-sync-slot'],'focus retries placement without polling');
 const legacy=ctx({folder:true,legacy:true,ready:'complete'});await flush();assert.equal(legacy.nodes['binch-easy-sync'].parent,'grimoire-bridge');
 A.setFile(A.fake('GrimoireSync-derniere-capture.json',21));
 await A.click('binch-easy-folder');assert.deepEqual(A.imports,[21]);
 await A.toggle(true);assert.deepEqual(A.imports,[21]);assert.equal(A.read(),1);
 await A.visible(false);assert.equal(A.timers.size,0);
 A.setFile(A.fake('GrimoireSync-derniere-capture.json',22));
 await A.visible(true);assert.deepEqual(A.imports,[21,22]);
 A.setFile(null);await A.tick();assert.match(A.nodes['binch-easy-status'].textContent,/Aucune capture/);assert.equal(A.nodes['binch-easy-auto'].checked,true);
 A.setFile(A.fake('GrimoireSync-derniere-capture.json',23));
 await A.tick();assert.deepEqual(A.imports,[21,22,23]);
 A.setFile(A.fake('GrimoireSync-derniere-capture.json',24,'NotFixture'));await A.tick();assert.deepEqual(A.imports,[21,22,23]);assert.match(A.nodes['binch-easy-status'].textContent,/personnage/);
 A.setFile(A.fake('GrimoireSync-derniere-capture.json',25,'Fixture','AnotherRealm'));await A.tick();assert.deepEqual(A.imports,[21,22,23]);
 A.setFile(A.fake('GrimoireSync-derniere-capture.json',20));await A.tick();assert.match(A.nodes['binch-easy-status'].textContent,/ancienne/);assert.deepEqual(A.imports,[21,22,23]);
 A.listeners.pagehide();assert.equal(A.timers.size,0);A.setFile(A.fake('GrimoireSync-derniere-capture.json',26));A.listeners.pageshow({persisted:true});await flush();assert.deepEqual(A.imports,[21,22,23,26]);
 assert.deepEqual([...new Set(A.lookups)],['GrimoireSync.lua','GrimoireSync-derniere-capture.json']);
 A.setFile(A.fake('GrimoireSync-derniere-capture.json',27));A.listeners.focus();await flush();assert.deepEqual(A.imports,[21,22,23,26,27]);
 await A.toggle(false);assert.equal(A.timers.size,0);
 const B=ctx({folder:true});await flush();B.setFile(B.fake('GrimoireSync.lua',21));await B.click('binch-easy-folder');assert.deepEqual(B.imports,[21]);assert(!B.nodes['binch-easy-action']);
 const C=ctx({file:true});await flush();C.setFile(C.fake('GrimoireSync-derniere-capture.json',21));await C.click('binch-easy-action');assert.deepEqual(C.imports,[21]);assert(slots.options.types[0].accept['application/json'].includes('.json'));assert(!C.nodes['binch-easy-folder']);
 const D=ctx();await flush();assert(!D.nodes['binch-easy-folder']);assert(!D.nodes['binch-easy-action']);assert(D.nodes['binch-easy-status']);
 const E=ctx({folder:true,perm:'denied'});await flush();E.setFile(E.fake('GrimoireSync.lua',21));await E.click('binch-easy-folder');assert.equal(E.requests(),1);assert.equal(E.read(),0);assert.match(E.nodes['binch-easy-status'].textContent,/non autorisé/);
 const F=ctx({folder:true,perm:'prompt',remembered:'dir',autoSaved:true,grantOnRequest:true});await flush();
 F.setFile(F.fake('GrimoireSync.lua',21));assert.equal(F.timers.size,0);
 await F.click('binch-easy-refresh');assert.equal(F.requests(),1);assert.deepEqual(F.imports,[21]);assert.equal(F.timers.size,1);
 F.setFile(F.fake('GrimoireSync.lua',22));await F.tick();assert.deepEqual(F.imports,[21,22]);
 console.log('OK: dossier privé, Lua et JSON, remplacement, absence temporaire, déduplication, changement de personnage/royaume et recul, pause/reprise et navigation cache, refus de droit, repli manuel.');
})().catch(e=>{console.error(e);process.exitCode=1});
