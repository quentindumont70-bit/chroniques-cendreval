import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
const page=readFileSync(new URL('../public/binch/index.html',import.meta.url),'utf8');
const script=[...page.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]).find(x=>x.includes('/* journey-live.js */'));
const day=86400000;
function setup(handler, records={}){
 const nodes=Object.fromEntries(['journey-live','journey-level','journey-progress','journey-title','journey-categories','journey-grid','journey-feed-status','journey-retry'].map(id=>[id,{style:{}}]));
 const events={},requests=[];
 const values={'grimoire.hub.v3':JSON.stringify({race:'Tauren',classe:'Druide',data:{level:20}}),...records};
 const env={AbortController,document:{readyState:'loading',getElementById:id=>nodes[id],addEventListener:(k,fn)=>events[k]=fn},
 window:{GRIMOIRE_ZONES:[{name:'Les Tarides',faction:'Horde',levels:[10,25]}],GRIMOIRE_DUNGEONS:[{name:'Cavernes des Lamentations',levels:[17,27]}],addEventListener(){}},
 fetch:async(url,options)=>{const route=new URL(url).pathname.split('/').at(-1);requests.push(route);return handler(route,options)},
 localStorage:{getItem:k=>values[k]??null,setItem:(k,v)=>values[k]=v},setTimeout:(fn,ms)=>setTimeout(fn,Math.min(ms,40)),clearTimeout};
 vm.runInNewContext(script,env);return {nodes,events,values,requests,start:events.DOMContentLoaded};
}
const response=data=>({ok:true,json:async()=>({data})});
const remoteZone={name:'Zone distante',faction:'horde',minLevel:18,maxLevel:25};
test('one broken source keeps the three others, with a retry and without reporting missing rares as zero',async()=>{
 const a=setup(async path=>{if(path==='rares')throw Error('offline');return response(path==='zones'?[remoteZone]:[])});
 await a.start();
 assert.match(a.nodes['journey-grid'].innerHTML,/Zone distante/);
 assert.match(a.nodes['journey-categories'].innerHTML,/Rares proches —/);
 assert.match(a.nodes['journey-feed-status'].textContent,/1 source/);
 assert.equal(a.nodes['journey-retry'].hidden,false);
});
test('offline start immediately shows local route; expired or malformed feeds do not erase it',async()=>{
 const a=setup(async path=>path==='class-quests'?response({unexpected:true}):{ok:false},
 {'grimoire.api./zones':JSON.stringify({time:Date.now()-8*day,data:[remoteZone]})});
 const done=a.start();
 assert.match(a.nodes['journey-grid'].innerHTML,/Les Tarides/);
 await done;
 assert.match(a.nodes['journey-grid'].innerHTML,/Cavernes des Lamentations/);
 assert.doesNotMatch(a.nodes['journey-grid'].innerHTML,/Zone distante/);
 assert.match(a.nodes['journey-feed-status'].textContent,/4 source/);
});
test('a stale cache is labelled, manual retry fetches an expired feed but not valid ones',async()=>{
 let offline=true;
 const a=setup(async path=>{if(path==='zones'&&offline)throw Error('offline');return response(path==='zones'?[remoteZone]:[])},
 {'grimoire.api./zones':JSON.stringify({time:Date.now()-2*day,data:[{...remoteZone,name:'Version précédente'}]})});
 await a.start();
 assert.match(a.nodes['journey-grid'].innerHTML,/Version précédente/);
 assert.match(a.nodes['journey-feed-status'].textContent,/cache ancien/);
 offline=false;await a.start();
 assert.match(a.nodes['journey-grid'].innerHTML,/Zone distante/);
 assert.equal(a.nodes['journey-retry'].hidden,true);
 assert.equal(a.requests.filter(x=>x==='zones').length,2);
 assert.equal(a.requests.filter(x=>x==='dungeons').length,1);
});
test('slow remote feed is aborted; changing profile during load retains the latest level',async()=>{
 let wasAborted=false;
 const a=setup(async(path,{signal})=>path==='zones'?new Promise((_,reject)=>signal.addEventListener('abort',()=>{wasAborted=true;reject(Error('aborted'))})):response([]));
 const done=a.start();
 a.values['grimoire.hub.v3']=JSON.stringify({race:'Tauren',classe:'Druide',data:{level:24}});
 a.events['grimoire:sync']();
 await done;
 assert.ok(wasAborted);
 assert.equal(a.nodes['journey-level'].textContent,'Niveau 24');
 assert.equal(a.requests.length,4);
});
