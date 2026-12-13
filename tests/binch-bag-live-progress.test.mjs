import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source=readFileSync(new URL('../public/binch/quest-bag-progress.js',import.meta.url),'utf8');
const window={};runInNewContext(source,{window});
const {evaluate}=window.BinchBagProgress;
const toon={race:'Tauren',name:'Druide Démo',realm:'Un Royaume',level:60};
const capture=(extra)=>({name:toon.name,realm:toon.realm,questLogAPI:'C_QuestLog',...extra});

test('missing flags and high level never mark progress',()=>{
 const status=evaluate(toon,capture({questLog:[],questIdList:[]}), 'recent');
 assert.equal(status.steps[0].state,'unknown');
 assert.equal(status.next,null);
 assert.equal(status.final,false);
 assert.equal(status.intermediate,false);
});
test('active objectives complete and actual turn-in stay distinct',()=>{
 const status=evaluate(toon,capture({questLog:[{id:79192,complete:true}],questIdList:['79007']}),'recent');
 assert.equal(status.active.id,79192);
 assert.equal(status.active.objectivesReady,true);
 assert.equal(status.steps[0].state,'turned-in');
 assert.equal(status.intermediate,false);
});
test('positive bag flags distinguish the interim reward and chain completion',()=>{
 const status=evaluate(toon,capture({questIdList:['79192']}),'stale');
 assert.equal(status.intermediate,true);
 assert.equal(status.next.id,79980);
 assert.equal(status.final,false);
 assert.equal(status.steps[0].state,'unknown');
 const complete=evaluate(toon,capture({questIdList:['79976']}),'old');
 assert.equal(complete.final,true);
 assert.equal(complete.next,null);
 assert.equal(complete.intermediate,false);
});
test('stale or unavailable active log and other realm never claim current progress',()=>{
 for(const [input,state] of [[capture({questLog:[{id:79192}]}),'stale'],[capture({questLogAPI:'unavailable',questLog:[{id:79192}]}),'recent'],[capture({realm:'Autre',questLog:[{id:79192}],questIdList:['79976']}),'recent'],[capture({name:'Autre',questLog:[{id:79192}],questIdList:['79976']}),'recent']]){
  const status=evaluate(toon,input,state);
  assert.equal(status.active,null);
  assert.equal(status.final,false);
 }
 assert.equal(evaluate({...toon,race:'Humain'},capture({questIdList:['79008']}),'recent').supported,false);
});

test('actual guide entry feeds progress only to the sleeping-bag card',()=>{
 const html=readFileSync(new URL('../public/binch/index.html',import.meta.url),'utf8');
 assert.match(html,/src="\.\/quest-bag-progress\.js\?v=002"/);
 assert.match(html,/opened&&q.id==='bag-quest'&&window.BinchBagProgress/);
 assert.match(html,/id="sac-tarides"/);
 const render=html.match(/function bagPoints\(step,mode,copy=false\)\{[\s\S]*?(?=function showGuide\(hash\))/)[0];
 const active=capture({questLog:[{id:79192,complete:true}],questIdList:['79007']});
 const content=runInNewContext(render+'\n;bagProgress(toon,{})',{
  window:{...window,BinchCapture:{state:()=>({kind:'recent'}),label:()=>'Capture récente'}},toon,esc:s=>s,
  localStorage:{getItem:k=>{assert.equal(k,'grimoire.bridge.last');return JSON.stringify(active)}}
 });
 assert.match(content,/Objectifs remplis au relevé, à rendre/);
 assert.match(content,/Vieille boîte à outils \(Tort-tue\)/);
 assert.match(content,/Sac de couchage douillet :/);
 assert.doesNotMatch(content,/Chaîne rendue dans le relevé/);
});
