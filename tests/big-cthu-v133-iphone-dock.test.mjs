import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const read=name=>readFile(new URL('../big-cthu-beta/'+name,import.meta.url),'utf8');

test('V133: six raccourcis vers des espaces locaux ou privés adaptés aux vrais gestes quotidiens',async()=>{
 const html=await read('index.html');
 const start=html.indexOf('<nav class="cthu-mobile-dock"');
 const end=html.indexOf('</nav>',start);
 assert.ok(start>0&&end>start);
 const dock=html.slice(start,end);
 assert.equal((dock.match(/<a href=/g)||[]).length,6);
 for(const href of ['./tournee-complete.html','./maison.html','./discobinch.html','./capture.html'])assert.ok(dock.includes('href="'+href+'"'),href);
 assert.match(dock,/aria-label="Accès rapides iPhone"/);
 assert.match(html,/id="activePulse"/);
});

test('V133: barre masquée sur ordinateur, cibles tactiles sur une grille mobile de quatre colonnes',async()=>{
 const css=await read('cockpit-themes.css');
 assert.match(css,/\.cthu-mobile-dock\{display:none\}/);
 assert.match(css,/@media\(max-width:700px\)/);
 assert.match(css,/grid-template-columns:repeat\(4,minmax\(0,1fr\)\)/);
 assert.match(css,/min-height:52px/);
 assert.match(css,/safe-area-inset-bottom/);
 assert.match(css,/\.cthu-mobile-dock a:focus-visible/);
});

test('V133: To-do locale, uniquement Suivi sort du dock, anciennes listes privées séparées et aucun élément métier ne fuit',async()=>{
 const [html,tour,sw]=await Promise.all(['index.html','tournee-complete.html','sw.js'].map(read));
 const dock=html.slice(html.indexOf('<nav class="cthu-mobile-dock"'),html.indexOf('</nav>',html.indexOf('<nav class="cthu-mobile-dock"')));
 const links=[...dock.matchAll(/<a\b[^>]*>/g)].map(([tag])=>({tag,href:tag.match(/\shref="([^"]+)"/)?.[1]}));
 assert.equal(links.length,6);
 assert.ok(links.some(({href})=>href==='#priorities'));
 const outside=links.filter(({href})=>!href?.startsWith('./')&&!href?.startsWith('#'));
 assert.deepEqual(outside.map(({href})=>href).sort(),[
  'https://big-cthu-suivi.quentin-dumont70.chatgpt.site/',
 ]);
 const privateList=html.match(/<details class="todo-secondary">[\s\S]*?<\/details>/)?.[0];assert.match(privateList,/href="https:\/\/big-cthu-todo\.quentin-dumont70\.chatgpt\.site" rel="noreferrer"/);assert.match(privateList,/cthu-full-only/);
 for(const {tag,href} of outside){
  assert.match(tag,/\brel="noreferrer"/);
  const target=new URL(href);
  assert.equal(target.pathname,'/');
  assert.equal(target.search+target.hash+target.username+target.password,'');
 }
 assert.doesNotMatch(dock,/javascript:|\bon\w+\s*=|data:|localStorage|indexedDB/i);
 assert.doesNotMatch(tour,/cthu-mobile-dock/);
 assert.match(sw,/big-cthu-public-v2-v\d+/);
});
