import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

const read=name=>readFileSync(new URL('../big-cthu-beta/'+name,import.meta.url),'utf8');
const html=read('kitchen.html');
function extract(start,end){
 const a=html.indexOf(start),b=html.indexOf(end,a+start.length);
 assert.ok(a>=0&&b>a,'Source actuelle : '+start);
 return html.slice(a,b);
}
const code=extract('const norm=','const storeFor=')+extract('function recipeWords(','function openRecipeFinder(')+extract('function saveWeek(','function renderPreview(')+extract('/* V26 weekly recipe search','$(\'weekSave\').onclick');
const recipe=(id,title,category,minutes,ingredients,macros)=>[id,title,category,minutes,ingredients,'Cuire.',macros];
const chicken=recipe('A','Poulet rôti','Boucherie',25,[['poulet',200],['brocoli',100]],[420,45,20,7]);
const eggs=recipe('B','Œufs brouillés','Œufs',10,[['œufs',120],['beurre',10]],[240,17,18,1]);
const fish=recipe('C','Saumon rapide','Poissonnerie',15,[['saumon',180],['brocoli',150]],[360,32,20,8]);
const fixturePlan=()=>({date:'2026-12-21',portions:2,meals:[['B','A',''],['','C',''],['','',''],['','',''],['','',''],['','',''],['','','']]});
const clone=x=>JSON.parse(JSON.stringify(x));
function fixture({fail=false,blocked=false}={}){
 const nodes=new Map(),storage=new Map(),writes=[],flags={A:{tested:true},B:{fav:true},C:{fav:true,tested:true}};
 const el=(tag,text='',cls='')=>{
  let value='';
  const obj={tag,textContent:text,className:cls,children:[],dataset:{},disabled:false,
   append(...children){this.children.push(...children)},
   replaceChildren(...children){this.children=[...children];if(this.tag==='select')value=''},
   focus(){this.focused=true},setAttribute(){},
   querySelectorAll(){const list=[];const visit=x=>{if(x.tag==='select'&&x.dataset.weekDay!==undefined&&x.dataset.weekMeal!==undefined)list.push(x);for(const n of x.children)visit(n)};visit(this);return list}
  };
  Object.defineProperty(obj,'value',{get:()=>value,set:v=>{value=tag==='select'&&obj.children.length&&!obj.children.some(n=>n.value===v)?'':v}});
  return obj;
 };
 for(const id of ['weekDays','weekDate','weekPortions','weekSample','weekClear','weekSave','weekStatus','weekRecipeSearch','weekRecipeFilter','weekRecipeReset','weekRecipeCount','search'])nodes.set(id,el(id==='weekRecipeFilter'?'select':'div'));
 const $=id=>nodes.get(id),RECIPES=[chicken,eggs,fish],recipeMap=new Map(RECIPES.map(r=>[r[0],r])),plan=fixturePlan(),WEEKKEY='menu-fixture';
 $('weekRecipeFilter').value='all';$('search').value='Recherche du grimoire indépendante';
 storage.set(WEEKKEY,JSON.stringify(plan));
 const ctx={el,$,RECIPES,recipeMap,plan,WEEKKEY,weekBlocked:blocked,mealLabels:['Petit déjeuner','Déjeuner','Dîner'],recipeFlag:(id,key)=>!!flags[id]?.[key],storeFor:()=> 'Marché',
  validPlan:p=>p.meals.every(d=>d.every(id=>id===''||recipeMap.has(id))),localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>{writes.push(k);if(fail)throw Error('quota');storage.set(k,v)}},renderPreview(){},renderBatch(){},Date};
 vm.runInNewContext(code+'\nObject.assign(globalThis,{renderWeek,aggregate,weekRecipeOptions,applyWeekRecipeFilter});',ctx,{timeout:1000});
 const selects=()=>$('weekDays').querySelectorAll('select[data-week-day][data-week-meal]');
 ctx.renderWeek();
 return {ctx,$,writes,storage,selects,filter:(search,mode='all')=>{$('weekRecipeSearch').value=search;$('weekRecipeFilter').value=mode;$('weekRecipeSearch').oninput()},reset:()=>$('weekRecipeReset').onclick(),values:()=>selects().map(s=>s.value),options:s=>s.children.map(o=>o.value)};
}
test('Recherche du menu : accents, titres, catégories, ingrédients et filtres combinés',()=>{
 const f=fixture(),opts=(q,m)=>Array.from(f.ctx.weekRecipeOptions(q,m,f.ctx.RECIPES,f.ctx.recipeFlag),r=>r[0]);
 assert.deepEqual(opts('oeufs','all'),['B']);
 assert.deepEqual(opts('brocoli','all'),['A','C']);
 assert.deepEqual(opts('poissonnerie brocoli','all'),['C']);
 assert.deepEqual(opts('brocoli','fav'),['C']);
 assert.deepEqual(opts('','tested'),['A','C']);
 assert.deepEqual(opts('','quick'),['B','C']);
 assert.deepEqual(opts('introuvable','all'),[]);
 assert.equal(f.writes.length,0);
});
test('Les 21 repas restent sélectionnés même hors filtre ; aucune écriture ni modification des quantités',()=>{
 const f=fixture(),before=clone(f.ctx.plan),totals=clone(f.ctx.aggregate()),original=f.values();
 assert.equal(original.length,21);
 f.filter('saumon','fav');
 assert.deepEqual(f.values(),original);
 assert.deepEqual(f.options(f.selects()[0]),['','B','C']);
 assert.match(f.selects()[0].children[1].textContent,/prévue, hors filtre/);
 assert.deepEqual(f.options(f.selects()[2]),['','C']);
 assert.equal(f.$('search').value,'Recherche du grimoire indépendante');
 f.filter('impossible');assert.deepEqual(f.values(),original);
 assert.deepEqual(f.options(f.selects()[1]),['','A']);
 assert.match(f.$('weekRecipeCount').textContent,/Aucune recette/);
 assert.deepEqual(clone(f.ctx.plan),before);assert.deepEqual(clone(f.ctx.aggregate()),totals);
 assert.equal(f.writes.length,0);
});
test('Un vrai choix enregistre seulement ce repas et garde les filtres après le rendu ; reset lecture seule',()=>{
 const f=fixture(),before=clone(f.ctx.plan);
 f.filter('brocoli','fav');
 const select=f.selects()[1];assert.deepEqual(f.options(select),['','A','C']);
 select.value='C';select.onchange();
 const expected=clone(before);expected.meals[0][1]='C';
 assert.deepEqual(clone(f.ctx.plan),expected);
 assert.equal(f.writes.length,1);assert.equal(f.writes[0],'menu-fixture');
 assert.equal(f.$('weekRecipeSearch').value,'brocoli');assert.equal(f.$('weekRecipeFilter').value,'fav');
 assert.deepEqual(f.options(f.selects()[1]),['','C']);assert.equal(f.selects()[1].value,'C');
 f.reset();assert.equal(f.$('weekRecipeSearch').value,'');assert.equal(f.$('weekRecipeFilter').value,'all');
 assert.equal(f.$('weekRecipeSearch').focused,true);assert.equal(f.writes.length,1);
 assert.deepEqual(f.options(f.selects()[1]),['','A','B','C']);assert.equal(f.selects()[1].value,'C');
});
test('Menu protégé ou quota dépassé : jamais de repas modifié silencieusement',()=>{
 const blocked=fixture({blocked:true});const previous=clone(blocked.ctx.plan);
 blocked.filter('saumon');assert.ok(blocked.selects().every(s=>s.disabled));
 const b=blocked.selects()[1];b.value='C';b.onchange();assert.equal(b.value,'A');assert.equal(blocked.writes.length,0);assert.deepEqual(clone(blocked.ctx.plan),previous);
 const full=fixture({fail:true});full.filter('saumon');const s=full.selects()[1];s.value='C';s.onchange();
 assert.equal(s.value,'A');assert.deepEqual(clone(full.ctx.plan),previous);assert.equal(full.writes.length,1);
});
test('Contrôles tactiles et cache public : recherche indépendante et aucun changement au catalogue partagé',()=>{
 assert.match(html,/<input id="weekRecipeSearch" type="search"[^>]*aria-controls="weekDays"/);
 assert.match(html,/<select id="weekRecipeFilter" aria-controls="weekDays"/);
 assert.match(html,/id="weekRecipeReset">Tout afficher/);
 assert.match(html,/id="weekRecipeCount"[^>]*aria-live="polite"/);
 const worker=read('sw.js'),diagnostic=read('tournee-controle-iphone.html');
 assert.match(worker,/'\.\/kitchen.html'/);
 assert.equal(worker.match(/const CACHE='([^']+)'/)[1],diagnostic.match(/const CACHE_NAME='([^']+)'/)[1]);
 assert.match(html,/<script src="\.\/kitchen-shared.js"><\/script>/);
});

test('Kitchen: accès direct à une étape préserve le minuteur, les ingrédients et le stock',()=>{
 const steps=['Une.','Deux.','Trois.'],r=recipe('recette-synthetique','Fictive','Test',10,[['A',1],['B',2]],[1,1,1,1]);r[5]=steps.join(' ');
 const initial={id:r[0],session:'session-test',portions:2,step:0,checked:[true,false],stockDone:false,deadline:50000,remaining:22000,duration:60000};
 let raw=JSON.stringify(initial),writes=0,fail=false;
 const nodes={},el=(tag,text)=>({tag,textContent:text,attrs:{},children:[],append(...v){this.children.push(...v)},replaceChildren(){this.children=[]},setAttribute(k,v){this.attrs[k]=v},focus(){this.focused=true}}),$=id=>nodes[id]??=el(id);
 const ctx={RECIPES:[r],el,$,localStorage:{getItem:()=>raw,setItem(k,v){assert.equal(k,'big-cthu-kitchen-cook-v1');writes++;if(fail)throw Error('quota');raw=v}}};
 vm.runInNewContext(extract('const COOKKEY=','function startCooking(')+extract('function renderCookStepMap(','function left()')+'function renderCook(){renderCookStepMap(stepsFor(cookingRecipes.get(cooking.id)))};globalThis.view={renderCook,get:()=>cooking,replace:s=>cooking=s}',ctx);
 const map=$('cookStepMap'),items=$('cookStepList');map.open=true;ctx.view.renderCook();
 assert.equal(items.children[0].children[0].attrs['aria-current'],'step');items.children[0].children[0].onclick();assert.equal(writes,0);assert.equal(map.open,false);
 map.open=true;items.children[2].children[0].onclick();assert.equal(writes,1);assert.deepEqual(JSON.parse(raw),{...initial,step:2});assert.equal(items.children[2].children[0].attrs['aria-current'],'step');assert.equal($('cookStep').focused,true);assert.equal(map.open,false);
 map.open=true;fail=true;items.children[1].children[0].onclick();assert.equal(ctx.view.get().step,2);assert.equal(map.open,true);assert.equal(writes,2);
 fail=false;raw=JSON.stringify({...initial,session:'autre'});items.children[0].children[0].onclick();assert.equal(writes,2);assert.equal(map.open,true);assert.match($('cookStorage').textContent,/modifiée ailleurs/);
 ctx.view.replace({...initial,session:'autre'});items.children[2].children[0].onclick();assert.equal(writes,2);
});
