import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
const js=readFileSync(new URL('../public/binch/player-home.js',import.meta.url),'utf8');
const feline='c-20-Forme de félin';
function app(race='Tauren',level=20,cls='Druide'){
 const map=new Map([['grimoire.hub.v3',JSON.stringify({onboarded:true,race,classe:cls,data:{pseudo:'Test',level}})]]);
 const writes=[],events=[],nodes={'binch-route-search':{value:'felin'},'binch-route-count':{},'binch-route-filters':{querySelectorAll:()=>[]}};
 let oldGuideOpen=false,focusCount=0;
 const toggles=()=>[...(nodes['binch-route-list'].innerHTML||'').matchAll(/data-done="([^"]+)"/g)].map(m=>({dataset:{done:m[1]},focus(){focusCount++}}));
 const list=nodes['binch-route-list']={set innerHTML(markup){this.markup=markup;this.buttons=null},get innerHTML(){return this.markup},querySelectorAll(selector){
  if(selector==='[data-done]')return this.buttons ??= toggles();
  if(selector==='[data-route-guide][open]')return oldGuideOpen?[{dataset:{routeGuide:feline}}]:[];
  return [];
 }};
 const scope={window:{addEventListener(){}},localStorage:{getItem:k=>map.get(k)||null,setItem:(k,v)=>{writes.push(k);map.set(k,v)}},document:{readyState:'loading',getElementById:id=>nodes[id]??null,addEventListener(){},querySelectorAll:()=>[],dispatchEvent:e=>events.push(e.type)},CustomEvent:class{constructor(type,options){this.type=type;this.detail=options?.detail}}};
 const code=js.replace(/\}\)\(\);\s*$/,'window.testRender=renderRoute;})();');
 vm.runInNewContext(code,scope);scope.window.testRender();
 return {list,writes,events,map,openGuide(){oldGuideOpen=true},get focusCount(){return focusCount}};
}
test('searching felin finds the accented name and opens a native read-only guide',()=>{
 const a=app();
 assert.match(a.list.innerHTML,/<div class="binch-route-main">.*Forme de félin/);
 assert.match(a.list.innerHTML,/<details class="binch-route-guide"[^>]*><summary>Voir le guide<\/summary>/);
 for(const step of ['Turak Runetotem','Dendrite Starblaze','Stormrage Barrow Den'])assert.ok(a.list.innerHTML.includes(step));
 assert.match(a.list.innerHTML,/aria-pressed="false"/);
 assert.deepEqual(a.writes,[]);
 assert.deepEqual(a.events,[]);
});
test('marking is explicit and reversible, keeps the guide open and restores focus',()=>{
 const a=app();a.openGuide();
 a.list.buttons.find(b=>b.dataset.done===feline).onclick();
 assert.deepEqual(a.writes,['binch.route.done.v1.test-tauren-druide']);
 assert.deepEqual(a.events,['binch:route-complete']);
 assert.match(a.list.innerHTML,/data-route-guide="[^"]+" open/);
 assert.match(a.list.innerHTML,/Remettre à faire/);
 assert.equal(a.focusCount,1);
 a.list.buttons.find(b=>b.dataset.done===feline).onclick();
 assert.equal(JSON.parse(a.map.get(a.writes[0]))[feline],false);
});
test('Tauren guide is not offered to other races and labels the level gate',()=>{
 assert.doesNotMatch(app('Elfe').list.innerHTML,/Voir le guide|Turak/);
 assert.doesNotMatch(app('Tauren',20,'Guerrier').list.innerHTML,/Voir le guide/);
 assert.match(app('Tauren',19).list.innerHTML,/Disponible au niveau 20/);
});
