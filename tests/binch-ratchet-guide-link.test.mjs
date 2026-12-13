import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read=f=>readFileSync(new URL('../public/binch/'+f,import.meta.url),'utf8');

test('Cabestan record reuses the 8-slot anchor, never the sleeping bag guide',()=>{
 const html=read('index.html');
 const bag=JSON.parse(html.match(/\{"id":"bag-ratchet"[^}]+\}/)[0]);
 assert.equal(bag.guideAnchor,'sac-tarides');
 assert.equal(bag.level,9);
 assert.match(bag.title,/Foire à la ferraille.*8 places/);
 const source=html.match(/function guideHref\(id\)\{[\s\S]*?(?=function showGuide\(hash\))/)[0];
 const api=runInNewContext(source+'\n;({guideHref,guideId})',{
  QUESTS:[bag,{id:'bag-quest',guide:true,steps:['real route']}],
  document:{getElementById:key=>key==='sac-tarides'?{}:null}
 });
 assert.equal(api.guideHref('discovery:bag-ratchet'),'#sac-tarides');
 assert.equal(api.guideHref('bag-quest'),'#guide-bag-quest');
 assert.equal(api.guideHref('unknown'),'');
 assert.equal(api.guideId('#sac-tarides'),'');
 assert.match(html,/<aside id="sac-tarides"[^>]+>.*Foire à la ferraille/);
 assert.match(html,/player-home\.js\?v=033/);
});
test('timeline uses the canonical record and the same manual completion flag',()=>{
 const file=read('player-home.js'), source=file.match(/function cabestanReminder\(p\)\{[\s\S]*?(?=function pins\(p=profile\(\)\))/)[0];
 let obtained=false;
 const route=runInNewContext(source+'\n;route',{
  milestones:{},
  window:{BinchDiscoveries:{guideReminder:id=>{assert.equal(id,'bag-ratchet');return {id:'discovery:'+id,title:'Foire à la ferraille',description:'Cabestan',category:'Sac gratuit',level:9,done:obtained};}}}
 });
 assert.equal(route({level:8}).find(x=>x.id==='discovery:bag-ratchet').s,'future');
 assert.equal(route({level:21}).find(x=>x.id==='discovery:bag-ratchet').s,'now');
 obtained=true;
 assert.equal(route({level:21}).find(x=>x.id==='discovery:bag-ratchet').done,true);
 assert.match(file,/if\(bag\)done\[bag.id\]=bag.done/);
});
