import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';

const base=new URL('../big-cthu-beta/',import.meta.url);
const read=name=>readFile(new URL(name,base),'utf8');
function fixture(js,{initial=null,failStorage=false}={}){
 const store=new Map(initial?[['big-cthu-cockpit-theme-v1',initial]]:[]);
 const listeners=new Map();
 let focusCount=0;
 const make=(extra={})=>({
  ...extra,attrs:{},
  addEventListener(type,cb){this.handlers??={};this.handlers[type]=cb},
  setAttribute(name,value){this.attrs[name]=value},
  contains(target){return target===this},
  focus(){focusCount++}
 });
 const choices=['premium','organic','medical','garden','tidecrypt'].map(name=>make({dataset:{cthuChoice:name}}));
 const toggle=make(),status=make({textContent:''}),label=make({textContent:''});
 const menu=make({hidden:true,querySelectorAll:()=>choices});
 const elements={cthuThemeToggle:toggle,cthuThemeMenu:menu,cthuThemeStatus:status,cthuThemeCurrent:label};
 const document={
  documentElement:{dataset:{}},
  readyState:'complete',
  getElementById:id=>elements[id],
  querySelectorAll:()=>choices,
  addEventListener:(name,cb)=>listeners.set(name,cb)
 };
 const localStorage={
  getItem:key=>{if(failStorage)throw Error('Storage unavailable');return store.get(key)||null},
  setItem(key,value){if(failStorage)throw Error('Storage unavailable');store.set(key,value)}
 };
 runInNewContext(js,{document,localStorage,Object},{timeout:1000});
 return {document,store,choices,toggle,menu,label,status,listeners,focus:()=>focusCount};
}

test('V113: trois thèmes disponibles, accessibles, sans changer les modules du cockpit',async()=>{
 const [home,css,js,sw]=await Promise.all(['index.html','cockpit-themes.css','cockpit-themes.js','sw.js'].map(read));
 assert.match(home,/id="cthuThemeToggle"/);
 assert.match(home,/aria-controls="cthuThemeMenu"/);
 for(const id of ['premium','organic','medical']){
  assert.match(home,new RegExp('data-cthu-choice="'+id+'"'));
  assert.match(css,new RegExp('data-cthu-theme="'+id+'"'));
 }
 assert.match(home,/\.\/cockpit-themes\.css/);
 assert.match(home,/\.\/cockpit-themes\.js/);
 assert.match(sw,/'\.\/cockpit-themes\.css'/);
 assert.match(sw,/'\.\/cockpit-themes\.js'/);
 assert.doesNotMatch(js,/fetch\(|XMLHttpRequest|indexedDB|Topaze|tidel_/i);
 assert.match(home,/id="openTourneeSecure"/);
 assert.match(home,/id="tentacleSearch"/);
});

test('V150: défaut Premium cinématographique, changement et choix conservé sur cet appareil',async()=>{
 const js=await read('cockpit-themes.js');
 const f=fixture(js);
 assert.equal(f.document.documentElement.dataset.cthuTheme,'premium');
 f.toggle.handlers.click();
 assert.equal(f.menu.hidden,false);
 assert.equal(f.toggle.attrs['aria-expanded'],'true');
 f.choices[0].handlers.click();
 assert.equal(f.document.documentElement.dataset.cthuTheme,'premium');
 assert.equal(f.store.get('big-cthu-cockpit-theme-v1'),'premium');
 assert.equal(f.menu.hidden,true);
 assert.equal(f.toggle.attrs['aria-expanded'],'false');
 assert.equal(f.choices[0].attrs['aria-pressed'],'true');
 assert.equal(f.choices[1].attrs['aria-pressed'],'false');
 assert.equal(f.focus(),1);
 const reopened=fixture(js,{initial:f.store.get('big-cthu-cockpit-theme-v1')});
 assert.equal(reopened.document.documentElement.dataset.cthuTheme,'premium');
 assert.equal(reopened.store.size,1);
});

test('V113: mode Medical et menu fermable via Escape ou clic extérieur',async()=>{
 const f=fixture(await read('cockpit-themes.js'),{initial:'medical'});
 assert.equal(f.document.documentElement.dataset.cthuTheme,'medical');
 f.toggle.handlers.click();
 f.listeners.get('keydown')({key:'Escape'});
 assert.equal(f.menu.hidden,true);
 f.toggle.handlers.click();
 f.listeners.get('click')({target:{}});
 assert.equal(f.menu.hidden,true);
});

test('V113: stockage bloqué ou valeur inattendue : aucune erreur et thème utilisable pour la session',async()=>{
 const js=await read('cockpit-themes.js');
 const f=fixture(js,{failStorage:true});
 assert.equal(f.document.documentElement.dataset.cthuTheme,'premium');
 f.choices[2].handlers.click();
 assert.equal(f.document.documentElement.dataset.cthuTheme,'medical');
 assert.match(f.status.textContent,/stockage indisponible/);
 assert.equal(fixture(js,{initial:'../../unsafe'}).document.documentElement.dataset.cthuTheme,'premium');
});

test('V113: préchargement sans scintillement et styles respectueux du mouvement réduit',async()=>{
 const [home,css,sw]=await Promise.all(['index.html','cockpit-themes.css','sw.js'].map(read));
 assert.ok(home.indexOf('<script src="./cockpit-themes.js"></script>')<home.indexOf('</head>'),'theme is loaded before first body paint');
 const js=await read('cockpit-themes.js');
 assert.match(js,/apply\(stored\(\),false\)/);
 assert.match(css,/@media\(prefers-reduced-motion:reduce\)/);
 assert.match(css,/#cthuThemeMenu\[hidden\]/);
 assert.match(css,/--cthu-accent/);
 assert.match(sw,/const CACHE='big-cthu-public-v2-v\d+'/);
});

test('Crypte des marées : menu, sélection persistante et autres décors inchangés', async()=>{
 const [home,skin,js,sw]=await Promise.all(['index.html','cockpit-skins.css','cockpit-themes.js','sw.js'].map(read));
 const asset=await readFile(new URL('skin-tidecrypt-horizon-v2.webp',base));
 assert.match(home,/data-cthu-choice="tidecrypt"/);
 assert.match(home,/class="skin-stage skin-tidecrypt" aria-labelledby="tidecrypt-title"/);
 for(const target of ['agenda','capture','musique','maison'])assert.match(home,new RegExp('href="./'+target+'.html"'));
 assert.match(skin,/tidecrypt[^\n]+skin-tidecrypt\{display:block\}/);
 assert.equal(asset.subarray(8,12).toString('ascii'),'WEBP');
 const fixed=skin.match(/html\[data-cthu-theme=tidecrypt\] body\[data-cthu-skin-live\] \.page::before\{([^}]+)\}/);
 assert.match(fixed?.[1]||'',/position:fixed/);
 assert.match(fixed?.[1]||'',/skin-tidecrypt-horizon-v2\.webp/);
 assert.doesNotMatch(skin.match(/\.tidecrypt-lighthouse \{([^}]+)\}/)?.[1]||'',/url\(/);
 assert.match(sw,/'\.\/skin-tidecrypt-horizon-v2\.webp','\.\/tidecrypt-player\.js'/);
 const f=fixture(js);
 f.toggle.handlers.click();
 f.choices[4].handlers.click();
 assert.equal(f.document.documentElement.dataset.cthuTheme,'tidecrypt');
 assert.equal(f.label.textContent,'La Crypte des marées');
 assert.equal(f.choices[4].attrs['aria-pressed'],'true');
 assert.equal(f.menu.hidden,true);
 const reopened=fixture(js,{initial:f.store.get('big-cthu-cockpit-theme-v1')});
 assert.equal(reopened.document.documentElement.dataset.cthuTheme,'tidecrypt');
 reopened.toggle.handlers.click();
 reopened.choices[1].handlers.click();
 assert.equal(reopened.document.documentElement.dataset.cthuTheme,'organic');
 assert.equal(reopened.choices[4].attrs['aria-pressed'],'false');
});

test('Radio du phare : deux WAV originaux, jamais de lecture automatique',async()=>{
 const [home,js]=await Promise.all(['index.html','tidecrypt-player.js'].map(read));
 assert.match(home,/<audio id="tidecrypt-audio" controls preload="none"/);
 assert.doesNotMatch(js,/\.play\s*\(/);
 const addListeners=base=>({...base,addEventListener(key,fn){this[key]=fn}});
 const radio=addListeners({open:false}),select=addListeners({value:'phare'});
 let paused=0,observe,files=[],closed=[];
 const audio={pause(){paused++},load(){},removeAttribute(){delete this.src}};
 const nodes={'tidecrypt-radio':radio,'tidecrypt-track':select,'tidecrypt-audio':audio};
 const root={dataset:{cthuTheme:'tidecrypt'}};
 runInNewContext(js,{Blob,document:{documentElement:root,getElementById:id=>nodes[id]},window:addListeners({}),
  URL:{createObjectURL(blob){files.push(blob);return 'blob:'+files.length},revokeObjectURL(url){closed.push(url)}},
  MutationObserver:class{constructor(fn){observe=fn}observe(){}}
 },{timeout:1000});
 assert.equal(files.length,0);
 radio.open=true; radio.toggle();
 assert.equal(audio.src,'blob:1');
 select.value='corail';select.change();
 assert.equal(audio.src,'blob:2');
 assert.equal(files[0].type,'audio/wav');
 assert.equal(Buffer.from(await files[0].arrayBuffer()).subarray(0,4).toString(),'RIFF');
 assert.notEqual(files[0].size,files[1].size);
 root.dataset.cthuTheme='garden'; observe();
 assert.equal(radio.open,false);
 assert.equal(audio.src,undefined);
 assert.equal(paused,2);
 assert.deepEqual(closed,['blob:1','blob:2']);
});
