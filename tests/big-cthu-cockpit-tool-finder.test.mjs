import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';

const read=()=>readFile(new URL('../big-cthu-beta/index.html',import.meta.url),'utf8');

async function fixture(){
 const html=await read();
 const first=html.indexOf('const wowCompanion=');
 const last=html.indexOf('const $=s=>document.querySelector(s);',first);
 const start=html.indexOf('function renderProfile(){',last);
 const end=html.indexOf('function renderTasks(){',start);
 assert.ok(first>0&&last>first&&start>last&&end>start);
 const nodes=new Map();
 function node(tag='div'){
  return {tag,textContent:'',value:'',attrs:{},children:[],className:'',dataset:{},
   append(...items){this.children.push(...items)},
   replaceChildren(...items){this.children=[...items]},
   setAttribute(key,value){this.attrs[key]=value},
   addEventListener(){},
  };
 }
 for(const id of ['#profileWarning','#profile','#welcome','#tentacleSearch','#tiles','#tentacleCount','#cthuCatalogToggle'])nodes.set(id,node());
 const document={body:{dataset:{}},querySelector:id=>nodes.get(id),createElement:node,getElementById:()=>null};
 const context={document,location:{href:''},Set,Object,Array,profile:'bobinch',$:id=>nodes.get(id)};
 const privateList=html.match(/const privateToolIds=new Set\(\[[^\n]+?\]\);/)[0];
 const familyStart=html.indexOf('const tentacleFamilies=['),familyEnd=html.indexOf('function validTentacles(',familyStart);
 const families=html.slice(familyStart,familyEnd);

 runInNewContext(html.slice(first,last)+privateList+families+html.slice(start,end)+'\nthis.setLocal=()=>{document.body.dataset.cockpitView="local"};this.family=id=>{catalogFamily=id;catalogExpanded=true;renderProfile()};this.show=renderProfile;this.toggleCatalog=()=>{catalogExpanded=!catalogExpanded};this.setProfile=p=>{profile=p};',context,{timeout:1500});
 return {context,nodes,html,show:()=>context.show(),search:value=>{nodes.get('#tentacleSearch').value=value;context.show()},toggle:()=>{context.toggleCatalog();context.show()},setProfile:p=>{context.setProfile(p);context.show()}};
}


test('Le catalogue est fermé par défaut, complet en un geste, refermable',async()=>{
 const f=await fixture();f.show();
 const grid=f.nodes.get('#tiles');
 assert.equal(grid.hidden,true);
 f.toggle();
 assert.equal(grid.hidden,false);
 assert.ok(grid.children.some(e=>e.children[1].textContent==='Sanctuaire RPG'));
 f.toggle();
 assert.equal(grid.hidden,true);
});

test('Recherche avec les mots du quotidien, accents, ponctuation et plusieurs termes',async()=>{
 const f=await fixture();
 const grid=f.nodes.get('#tiles');
 for(const [query,title] of [['Topaze facturation','To-do privée'],['B.S.I','Tournée'],['renouvellement BSI','Tournée'],['courses recettes','Bobinch Kitchen'],['poubélles','Maison · Collectes'],['vinyles','Discobinch'],['réponse','Suivi en direct']]){
  f.search(query);
  assert.equal(grid.hidden,false);
  assert.ok(grid.children.some(e=>e.children[1]?.textContent===title),query);
  assert.equal(f.nodes.get('#cthuCatalogToggle').hidden,true);
 }
 f.search('Topaze facturation');
 assert.equal(grid.children[0].href,'https://big-cthu-todo.quentin-dumont70.chatgpt.site');
 f.search('zzzzzz');
 assert.match(grid.children[0].textContent,/Aucun outil trouvé/);
 f.search('');
 assert.equal(grid.hidden,true);
});

test('Infos du jour et recherche avant le décor, raccourcis et collectes préservés',async()=>{
 const html=await read();
 const start=html.indexOf('id="cthu-start-title"');
 const search=html.indexOf('id="catalogue"');
 const waste=html.indexOf('id="compactCollectes"');
 const hero=html.indexOf('id="intro"');
 assert.ok(waste>0&&waste<start&&start<search&&search<hero);assert.match(html,/data-cthu-collectes hidden aria-hidden="true"/);
 assert.match(html,/<details[^>]+id="cthu-explore"/);
 assert.match(html,/<section[^>]+id="tiles" hidden/);
 assert.match(html,/<button[^>]+id="refreshUpdate"/);
 assert.match(html,/id="openTourneeSecure"/);
 assert.match(html,/id="favoriteLinks"/);
 assert.match(html,/class="cthu-mobile-dock"/);
 const render=html.slice(html.indexOf('function renderProfile(){'),html.indexOf('function renderTasks(){'));
 assert.doesNotMatch(render,/fetch\(|XMLHttpRequest|localStorage\.setItem|indexedDB/);
});

test('Catalogue local : familles réelles, recherche globale et accès privés toujours exclus',async()=>{
 const f=await fixture();f.context.setLocal();f.context.family('nutrition');
 const grid=f.nodes.get('#tiles');
 assert.deepEqual(grid.children.map(e=>e.children[1].textContent),['Bobinch Kitchen']);
 f.search('vinyles');assert.equal(grid.children[0].children[1].textContent,'Discobinch');
 f.search('remplacement');assert.match(grid.children[0].textContent,/Aucun outil trouvé/);
 f.search('');f.context.family('other');assert.deepEqual(grid.children.map(e=>e.children[1].textContent),['Capture']);
});
