import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read=f=>readFileSync(new URL('../public/binch/'+f,import.meta.url),'utf8');
const window={};
runInNewContext(read('quest-bag-progress.js'),{window});
const {evaluate,points}=window.BinchBagProgress;
const toon={race:'Tauren',name:'Test'};
const ways=(id,mode)=>Array.from(points({id},mode),point=>point[1]);

test('same quest takes Horde to a distinct zone after acceptance',()=>{
 assert.deepEqual(ways(79007,'route'),['/way #1413 46.35 73.89']);
 assert.deepEqual(ways(79007,'active'),['/way #1436 37.41 50.70','/way #1436 37.43 50.85']);
 const log={name:'Test',questLogAPI:'C_QuestLog',questLog:[{id:79007}],questIdList:[]};
 assert.equal(evaluate(toon,log,'recent').active.id,79007);
 assert.equal(evaluate(toon,log,'old').active,null);
 assert.equal(evaluate(toon,{name:'Test',questLog:[],questIdList:[]},'recent').next,null);
});
test('route access marker stays before the quest object, not a shortcut through terrain',()=>{
 assert.deepEqual(ways(79192,'active'),['/way #1442 50.90 52.30','/way #1442 40.76 52.57']);
 assert.deepEqual(ways(79975,'active'),['/way #1424 87.40 49.70','/way #1417 22.48 24.19']);
 assert.deepEqual(ways(79976,'route'),['/way #1417 22.47 24.20']);
 assert.deepEqual(ways(12345,'route'),[]);
});
test('the public guide renders the live copy button, activates it only within the guide, and preserves Cabestan',async()=>{
 const html=read('index.html');
 assert.match(html,/src="\.\/quest-bag-progress\.js\?v=002"/);
 assert.match(html,/id="sac-tarides"/);
 const render=html.match(/function bagPoints\(step,mode,copy=false\)\{[\s\S]*?(?=function showGuide\(hash\))/)[0];
 const sent=[],prompts=[];
 const button={dataset:{binchBagCopyWay:'/way #1436 37.41 50.70'}};
 let inside=true;
 const ui=runInNewContext(render+'\n;({bagProgress,copyBagWaypoint})',{
  window:{...window,BinchCapture:{state:()=>({kind:'recent'}),label:()=>'Capture récente'},prompt:(m,v)=>prompts.push(v)},
  esc:s=>s, navigator:{clipboard:{writeText:async v=>{sent.push(v)}}},
  $:s=>s==='binch-quest-guide'?{contains:b=>inside&&b===button}:null,
  localStorage:{getItem:()=>JSON.stringify({name:'Test',questLogAPI:'C_QuestLog',questLog:[{id:79007}]})}
 });
 const view=ui.bagProgress(toon,{});
 assert.match(view,/data-binch-bag-copy-way="\/way #1436 37\.41 50\.70"/);
 assert.doesNotMatch(view,/data-binch-bag-copy-way="\/way #1413/);
 assert.match(view,/focus=o415107/);
 const event={target:{closest:()=>button}};
 inside=false;await ui.copyBagWaypoint(event);assert.deepEqual(sent,[]);
 inside=true;await ui.copyBagWaypoint(event);assert.deepEqual(sent,['/way #1436 37.41 50.70']);
 assert.deepEqual(prompts,[]);assert.equal(button.textContent,'Copié ✓');
});
