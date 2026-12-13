import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read=(path)=>readFileSync(new URL('../public/binch/'+path,import.meta.url),'utf8');

test('public entry loads the stable layout once, keeping the native-touch fix and bag link',()=>{
 const index=read('index.html');
 assert.deepEqual([...index.matchAll(/src="[^"]*nav-scroll\.js[^"]*"/g)].map(r=>r[0]),['src="./nav-scroll.js?v=022"']);
 assert.match(index,/href="\.\/nav-scroll\.css\?v=021"/);
 assert.match(index,/scroll-recovery\.js\?v=006/);
 assert.match(index,/id="sac-tarides"/);
});

function start(matches){
 const touches=[],change=[],panel={dataset:{},classList:{toggle:(name,value)=>touches.push([name,value])}};
 const mq={matches,addEventListener:(type,fn)=>change.push([type,fn])};
 const document={readyState:'complete',querySelector:key=>key==='#app nav.nav'?panel:null};
 const window={matchMedia:q=>{assert.equal(q,'(min-width: 751px)');return mq}};
 runInNewContext(read('nav-scroll.js'),{document,window});
 return {touches,change,panel,mq};
}

test('desktop starts compact without a scroll observer or a JS wheel listener',()=>{
 const {touches,change,panel}=start(true);
 assert.deepEqual(touches,[['binch-nav-condensed',true]]);
 assert.deepEqual(change.map(e=>e[0]),['change']);
 assert.equal(panel.dataset.scrollMode,'compact');
});

test('phone starts uncondensed; only viewport-width transitions switch geometry',()=>{
 const {touches,change,panel,mq}=start(false);
 assert.deepEqual(touches,[['binch-nav-condensed',false]]);
 assert.equal(panel.dataset.scrollMode,'full');
 mq.matches=true;
 change[0][1]();
 mq.matches=false;
 change[0][1]();
 assert.deepEqual(touches.map(x=>x[1]),[false,true,false]);
 assert.equal(panel.dataset.scrollMode,'full');
});
