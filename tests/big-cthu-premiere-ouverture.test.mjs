import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html=fs.readFileSync(new URL('../big-cthu-beta/index.html',import.meta.url),'utf8');
const read=html.slice(html.indexOf('function readCockpitView(){'),html.indexOf('let cockpitView=readCockpitView();'));
function mode({raw=null,length=0,hash='',throws=false}={}){
 const state={location:{hash},localStorage:{getItem(){if(throws)throw Error('Storage disabled');return raw},get length(){return length}},cockpitViewKey:'view'};
 vm.runInNewContext(read+'; this.result=readCockpitView();',state);return JSON.parse(JSON.stringify(state.result));
}
test('first choice local regardless of origin contents, deep links local and explicit choices preserved',()=>{
 assert.deepEqual(mode(),{raw:null,mode:'local',known:true,intro:true});
 for(const length of [0,1,100,undefined]){
  assert.deepEqual(mode({length,hash:'#haut'}),{raw:null,mode:'local',known:true,intro:true});
  assert.deepEqual(mode({length,hash:'#priorities'}),{raw:null,mode:'local',known:true,intro:false});
 }
 for(const hash of ['','#haut','#catalogue']){
  assert.deepEqual(mode({raw:'"local"',hash}),{raw:'"local"',mode:'local',known:true,intro:false});
  assert.deepEqual(mode({raw:'"full"',hash}),{raw:'"full"',mode:'full',known:true,intro:false});
 }
 for(const raw of ['bad','null','"FULL"','{}','[]','"invalid"']){
  assert.deepEqual(mode({raw}),{raw,mode:'local',known:false,intro:false});
 }
 assert.deepEqual(mode({throws:true}),{raw:null,mode:'local',known:false,intro:false});
});
test('local fallback never enumerates or alters storage, including corrupted preference',()=>{
 const reads=[];let writes=0;
 const state={location:{hash:''},localStorage:{getItem(k){reads.push(k);return null},get length(){throw Error('Must not enumerate')},setItem(){writes++},removeItem(){writes++}},cockpitViewKey:'view'};
 vm.runInNewContext(read+'; this.result=readCockpitView();',state);
 assert.equal(state.result.mode,'local');assert.equal(state.result.intro,true);assert.deepEqual(reads,['view']);assert.equal(writes,0);
});
test('first choice remains explicit, opt-in and separate from account/security; local desktop navigation is local',()=>{
 assert.match(html,/<body[^>]*data-cockpit-view="local" data-cockpit-intro="true"/);
 assert.match(html,/id="cockpitViewFull" aria-pressed="false" disabled/);
 assert.match(html,/id="cockpitIntro" aria-labelledby/);
 assert.match(html,/cockpitLocalDock'\)\.hidden=!localMode\(\)\|\|intro/);
 assert.match(html,/body\[data-cockpit-view=local\] \.page:before[\s\S]*?display:none!important/);
 assert.match(html,/wasIntro&&!current\.intro/);
 assert.match(html,/body\[data-cockpit-intro=true\].*main\.container>:not\(#daySettings\)/);
 assert.match(html,/body\[data-cockpit-intro=true\] #daySettings>:not\(#cockpitViewChoice\)/);
 const nav=html.match(/<nav class="nav cthu-local-topnav cthu-shared-nav"[\s\S]*?<\/nav>/)[0];
 assert.match(nav,/href="#catalogue"/);
 assert.doesNotMatch(nav,/chatgpt\.site|tournee|idel-echeances/);
 const worker=fs.readFileSync(new URL('../big-cthu-beta/sw.js',import.meta.url),'utf8');
 const diag=fs.readFileSync(new URL('../big-cthu-beta/tournee-controle-iphone.html',import.meta.url),'utf8');
 assert.equal(worker.match(/const CACHE='([^']+)'/)[1],diag.match(/const CACHE_NAME='([^']+)'/)[1]);
});
