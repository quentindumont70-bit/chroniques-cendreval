import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read=(path)=>readFileSync(new URL('../public/binch/'+path,import.meta.url),'utf8');

test('only documented quests get canonical links, independent of filters or completion',()=>{
 const index=read('index.html');
 const logic=index.match(/function guideHref\(id\)\{[\s\S]*?(?=function item\(q,p,done,short,opened)/)[0];
 const calls=[];
 const h3={focus(){},scrollIntoView(){}};
 const box={querySelector:s=>s==='h3'?h3:null};
 const items=[{id:'bag-quest',guide:true,steps:['a']},{id:'bag-ratchet',steps:['a']},{id:'future',guide:true,steps:['b']}];
 const res=runInNewContext(logic+'\n;({guideHref,guideId,showGuide})',{
  QUESTS:items,$:s=>s==='binch-quest-guide'?box:null,
  profile:()=>({race:'Tauren'}),flags:()=>({'bag-quest':true}),
  item:(...args)=>{calls.push(args);return '<article><h3>Guide</h3></article>'}
 });
 assert.equal(res.guideHref('discovery:bag-quest'),'#guide-bag-quest');
 assert.equal(res.guideHref('future'),'#guide-future');
 assert.equal(res.guideHref('bag-ratchet'),'');
 assert.equal(res.guideId('#sac-tarides'),'');
 assert.equal(res.guideId('#guide-constructor'),'');
 assert.equal(res.showGuide('#guide-bag-quest'),h3);
 assert.deepEqual(calls[0],[items[0],{race:'Tauren'},{'bag-quest':true},false,true]);
 assert.equal(h3.id,'guide-bag-quest');
 assert.equal(box.hidden,false);
 assert.equal(res.showGuide('#page-discoveries'),null);
 assert.equal(box.hidden,true);
});
test('public entry keeps native hash history and loads every reminder variant',()=>{
 const index=read('index.html');
 assert.match(index,/guide\?'discoveries'/);
 assert.match(index,/addEventListener\('popstate',routeChanged\)/);
 assert.match(index,/addEventListener\('hashchange',routeChanged\)/);
 assert.match(index,/id="sac-tarides"/);
 assert.match(index,/remember-bag\.js\?v=004/);
 assert.match(index,/player-home\.js\?v=033/);
 assert.match(index,/ultimate-briefing\.js\?v=007/);
 assert.match(read('remember-bag.js'),/href=".*guideHref\(QUEST\)/);
 assert.match(read('player-home.js'),/id==='sleep'\?'bag-quest':id/);
 assert.match(read('ultimate-briefing.js'),/guideHref\(next\?\.id\)/);
});
