import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const js=readFileSync(new URL('../public/binch/command-session.js',import.meta.url),'utf8');
const KEY='binch.command.progress.v1';
function open(raw){
 const data=new Map([['grimoire.hub.v3',JSON.stringify({data:{pseudo:'TaurenTest'}})]]);
 if(raw!==undefined)data.set(KEY,raw);
 const handlers={},nodes={'binch-command-progress-summary':{},'binch-command-progress-count':{},'page-command':{querySelector(){return {after(el){nodes[el.id]=el}}}}};
 let writes=0;
 const set=(day,xp,name='TaurenTest',realm='Fictif')=>data.set('grimoire.bridge.last',JSON.stringify({name,realm,level:21,xp,inventory:[],updated:day.includes('-')?day+'T12:00:00Z':'2026-11-'+day+'T12:00:00Z'}));
 set('09',900);
 runInNewContext(js,{localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>{writes++;data.set(k,v)}},document:{getElementById:id=>nodes[id],createElement:()=>({}),readyState:'complete',addEventListener:(k,fn)=>handlers[k]=fn},window:{addEventListener(){}}});
 return {set,updated:()=>handlers['grimoire:sync'](),text:()=>nodes['binch-command-progress-summary'].textContent,count:()=>nodes['binch-command-progress-count'].textContent,data,writes:()=>writes};
}
test('comparaison au vrai point antérieur après import désordonné et dédoublonnage',()=>{
 const f=open();f.set('03',300);f.updated();assert.match(f.text(),/Import ancien : aucune sauvegarde antérieure/);
 f.set('06',600);f.updated();assert.match(f.text(),/Import ancien · \+300 XP/);
 f.set('09',900);f.updated();assert.match(f.text(),/^\+300 XP/);assert.equal(f.writes(),3);assert.match(f.count(),/^3 sauvegarde/);
});
test('historique illisible préservé à l’octet près',()=>{
 const f=open('{broken');f.updated();assert.equal(f.data.get(KEY),'{broken');assert.equal(f.writes(),0);assert.match(f.text(),/conservé sans modification/);
});
test('limite réelle de 60 relevés datés et isolation des royaumes et personnages',()=>{
 const f=open();
 const date=i=>new Date(Date.UTC(2026,0,i+1)).toISOString().slice(0,10);
 for(let i=64;i>=0;i--){f.set(date(i),i);f.updated()}
 const first=JSON.parse(f.data.get(KEY))['taurentest-fictif'];
 assert.equal(first.length,60);
 assert.deepEqual(first.slice(0,2).map(x=>x.xp),[6,7]);
 assert.match(f.text(),/Import ancien : aucune sauvegarde antérieure/);
 f.set('08',800,'TaurenTest','Ailleurs');f.updated();
 assert.doesNotMatch(f.text(),/ XP /);
 const realm=JSON.parse(f.data.get(KEY))['taurentest-ailleurs'];
 assert.equal(realm.length,1);
 f.set('10',1000,'DruideTest','Fictif');f.updated();
 assert.match(f.text(),/Aucune sauvegarde/);
 assert.equal(JSON.parse(f.data.get(KEY))['druidetest-fictif'],undefined);
 f.data.set('grimoire.hub.v3',JSON.stringify({data:{pseudo:'DruideTest'}}));
 f.updated();
 const db=JSON.parse(f.data.get(KEY));
 assert.equal(db['druidetest-fictif'].length,1);
 assert.deepEqual(db['taurentest-fictif'],first);
});
test('un relevé malformé dans l’historique bloque toute mutation',()=>{
 const raw=JSON.stringify({'taurentest-fictif':[{ts:123,level:10,updated:'invalide',copper:1}],other:[]});
 const f=open(raw);f.set('10',500);f.updated();
 assert.equal(f.writes(),0);
 assert.equal(f.data.get(KEY),raw);
 assert.match(f.text(),/conservé sans modification/);
});
