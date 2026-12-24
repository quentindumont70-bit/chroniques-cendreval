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
test('first choice only for exactly blank origin with no deep link or persisted preference',()=>{
 assert.deepEqual(mode(),{raw:null,mode:'full',known:true,intro:true});
 assert.equal(mode({length:1}).intro,false);assert.equal(mode({length:undefined,hash:'#priorities'}).intro,false);
 assert.equal(mode({hash:'#haut'}).intro,true);
 assert.equal(mode({raw:'"local"'}).mode,'local');assert.equal(mode({raw:'"local"'}).intro,false);
 assert.equal(mode({raw:'"full"'}).intro,false);assert.equal(mode({raw:'bad'}).known,false);assert.equal(mode({throws:true}).intro,false);
});
test('first choice remains explicit, opt-in and separate from account/security; local desktop navigation is local',()=>{
 assert.match(html,/id="cockpitIntro" hidden/);
 assert.match(html,/wasIntro&&!current\.intro/);
 assert.match(html,/body\[data-cockpit-intro=true\].*main\.container>:not\(#cockpitViewChoice\)/);
 const nav=html.match(/<nav class="nav cthu-local-topnav cthu-shared-nav"[\s\S]*?<\/nav>/)[0];
 assert.match(nav,/href="#catalogue"/);
 assert.doesNotMatch(nav,/chatgpt\.site|tournee|idel-echeances/);
 const worker=fs.readFileSync(new URL('../big-cthu-beta/sw.js',import.meta.url),'utf8');
 const diag=fs.readFileSync(new URL('../big-cthu-beta/tournee-controle-iphone.html',import.meta.url),'utf8');
 assert.equal(worker.match(/const CACHE='([^']+)'/)[1],diag.match(/const CACHE_NAME='([^']+)'/)[1]);
});
