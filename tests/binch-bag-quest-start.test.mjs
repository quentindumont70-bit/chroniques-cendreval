import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read=(path)=>readFileSync(new URL('../public/binch/'+path,import.meta.url),'utf8');

test('mounts the Horde quest title and interactable before the collapsed route guide',()=>{
 const nodes=new Map();
 const panel={classList:{toggle(){}},addEventListener(){}};
 const node={};
 const document={readyState:'complete',addEventListener(){},createElement:()=>panel,
   getElementById:(id)=>id==='binch-remember-bag' ? nodes.get(id) : id==='page-hub' ? {
    prepend(p){nodes.set(p.id,p);}
   } : ['binch-front','app'].includes(id) ? null : node};
 runInNewContext(read('remember-bag.js'),{document,window:{addEventListener(){}},localStorage:{getItem(){return null;}}});
 assert.equal(nodes.get('binch-remember-bag'),panel);
 const heading=panel.innerHTML.match(/<p id="binch-remember-quest-start">[\s\S]*?<\/p>/)[0];
 assert.match(heading,/and-that-note-you-found-q79007/);
 assert.match(heading,/… et cette note que vous avez trouvée/);
 assert.match(heading,/Restes brûlés[\s\S]*46,35 \/ 73,89/);
 assert.ok(panel.innerHTML.indexOf(heading)<panel.innerHTML.indexOf('<details'));
});
test('map and guide use identical waypoints and say where the 12-slot bag is earned',()=>{
 const manual=read('remember-bag.js'),map=read('remember-bag-maps.js');
 const waypoints=s=>s.match(/\/way #\d+ \d+\.\d+ \d+\.\d+/g);
 assert.deepEqual(waypoints(manual),waypoints(map));
 assert.deepEqual(waypoints(map),['/way #1413 46.35 73.89','/way #1436 37.41 50.70','/way #1442 40.8 52.6']);
 assert.match(map,/Litière de poche : rends Tort-tue et récupère le sac/);
});
