import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const script=fs.readFileSync(new URL('../big-cthu-beta/active-pulse.js',import.meta.url),'utf8');
const K={tasks:'big-cthu-v2-demo-tasks',agenda:'big-cthu-v2-agenda-v1',captures:'big-cthu-v2-inbox-v1',maison:'big-cthu-v2-maison-v1',music:'big-cthu-v2-passions-v1',pantry:'big-cthu-v2-pantry-v1',games:'big-cthu-v2-next-session-v1'};
function fixture(scope,view='local',overrides={}){
 const today=new Date(),date=[today.getFullYear(),String(today.getMonth()+1).padStart(2,'0'),String(today.getDate()).padStart(2,'0')].join('-');
 const records={[K.tasks]:[{id:'t',text:'Fictive',done:false}],[K.agenda]:[{id:'a',title:'RDV fictif',date}], [K.captures]:[{id:'c',title:'Capture fictive',status:'new'}], [K.maison]:[{id:'m',name:'Maison fictive',status:'doing',due:date}],[K.music]:[{id:'x',title:'Studio fictif',mode:'musique',status:'active'}],[K.pantry]:[{name:'Stock fictif',kind:'DLC',date}],[K.games]:[{game:'Jeu fictif',text:'Session fictive',done:false}]};
 Object.assign(records,overrides);const queried=[];let writes=0;
 const els=new Map();const node=()=>({children:[],textContent:'',hidden:false,append(...x){this.children.push(...x)},replaceChildren(...x){this.children=x},setAttribute(){}});for(const id of ['activePulseList','dailyNow','dailyNowList','dailyNowStatus','dailyNowAll','activePulseCategory','activePulsePinPick','activePulsePinButton'])els.set(id,node());
 const document={body:{dataset:{cockpitView:view,localPulseScope:scope}},getElementById:id=>els.get(id),createElement:node,readyState:'loading',addEventListener(){}};
 const box={document,window:{addEventListener(){},BigCthuActionFavorites:{read:()=>({ids:['Maison:m','Musique:x','Priorités:t'],blocked:false})}},localStorage:{getItem(k){queried.push(k);return JSON.stringify(records[k]??null)},setItem(){writes++}},Date};
 vm.runInNewContext(script.slice(0,script.lastIndexOf('})();'))+'globalThis.collectScoped=(kind="all",term="")=>collect(false,8,kind,term,[],scopedKinds());globalThis.render=render;})();',box);
 return{box,els,queried,writes:()=>writes,collect:(...args)=>JSON.parse(JSON.stringify(box.collectScoped(...args)))}
}
test('local scope only reads selected families and transverse actions; top digest independent of detailed filter',()=>{
 const f=fixture('["agenda"]'),d=f.collect('all','introuvable');
 assert.deepEqual(d.items,[]);assert.deepEqual(d.summaryItems.map(x=>x.kind),['Agenda','Priorités']);assert.equal(d.total,3);
 assert.deepEqual(new Set(f.queried),new Set([K.agenda,K.tasks,K.captures]));
 assert.equal(f.writes(),0);
 f.box.render();const pick=f.els.get('activePulsePinPick');assert.ok(pick.children.every(x=>!String(x.value).startsWith('Maison:')&&!String(x.value).startsWith('Musique:')));
 assert.equal(f.els.get('dailyNowList').children.length,2);
});
test('unreadable family selection fails closed to transverse scope, no stored preference rewritten',()=>{
 for(const bad of ['broken','null','["maison","maison"]','["musique"]']){
  const f=fixture(bad),d=f.collect();assert.deepEqual(d.items.map(x=>x.kind),['Priorités','Captures']);
  assert.deepEqual(new Set(f.queried),new Set([K.tasks,K.captures]));f.box.render();assert.match(f.els.get('dailyNowStatus').textContent,/illisible/);assert.equal(f.writes(),0);
 }
});
test('full view keeps all old sources and hides local digest; scope can be toggled without changing records',()=>{
 const f=fixture('["agenda"]');f.box.render();assert.equal(f.els.get('dailyNow').hidden,false);
 f.box.document.body.dataset.cockpitView='full';f.queried.length=0;f.box.render();
 assert.equal(f.els.get('dailyNow').hidden,true);assert.deepEqual(new Set(f.queried),new Set(Object.values(K)));assert.equal(f.writes(),0);
});

test('inactive families cannot populate empty local summary, detailed list, counters or pin chooser',()=>{
 const f=fixture('[]','local',{[K.tasks]:[],[K.captures]:[]}),d=f.collect();assert.equal(d.total,0);assert.deepEqual(d.summaryItems,[]);
 f.box.render();assert.equal(f.els.get('dailyNowList').children.length,0);assert.match(f.els.get('dailyNowStatus').textContent,/Aucune action/);
 assert.deepEqual(new Set(f.queried),new Set([K.tasks,K.captures]));assert.ok(f.els.get('activePulsePinPick').children.every(x=>!String(x.value).startsWith('Maison:')&&!String(x.value).startsWith('Musique:')));
});
