import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../big-cthu-beta/kitchen.html',import.meta.url),'utf8');
const read=n=>readFileSync(new URL('../big-cthu-beta/'+n,import.meta.url),'utf8');
const env={};vm.runInNewContext(read('kitchen-shared.js'),env);
const base=[...env.BCKitchen.recipes];
const extract=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);assert.ok(i>=0&&j>i);return html.slice(i,j)};
const meta=JSON.parse(html.match(/FEST_META=(\{[^\n]*?\}),FEST_PHOTOS=/)[1]);
function pick(recipes,category='',filter='',search='',festMode=''){
 const ctx={RECIPES:recipes,FEST_CATEGORY:'Apéro & fêtes',FEST_META:meta,category,filter,festMode,sort:'',ranks:new Map(),BCKitchen:env.BCKitchen,recipeFlag:(id,key)=>id==='BK-151'&&key==='fav',validRecipePhoto:()=>false,meta:{flags:{}},rating:()=>0};
 vm.runInNewContext(extract('const norm=','const storeFor=')+extract('function festMatches(','function updateFestChips(')+extract('function recipeWords(','function setRecipeShelf(')+'const words=recipeWords('+JSON.stringify(search)+');'+extract('const view=RECIPES.filter(','updateRecipeShelf(view,category,filter,words)')+';globalThis.selected=view.map(r=>r[0])',ctx);
 return Array.from(ctx.selected);
}
test('Nouveautés dynamique, plus récentes en premier, y compris création personnelle',()=>{
 assert.deepEqual(pick(base,'','latest'),Array.from({length:10},(_,i)=>'BK-'+(160-i)));
 const personal=['BK-P-fixture001','Recette fictive','Apéro & fêtes',5,[['tomate',20]],'Préparer.',[15,1,1,1]];
 const withPersonal=[...base,personal];const ids=pick(withPersonal,'','latest');
 assert.equal(ids.length,10);assert.equal(ids[0],personal[0]);assert.equal(ids.at(-1),'BK-152');
 assert.deepEqual(pick(withPersonal,'Apéro & fêtes'),Array.from({length:10},(_,i)=>'BK-'+(151+i)));
});
test('Recherche et critères de fête se combinent; accents, ingrédients et favoris',()=>{
 assert.deepEqual(pick(base,'Apéro & fêtes','','aubergine feta','Froid'),['BK-151']);
 assert.deepEqual(pick(base,'Apéro & fêtes','','oeufs truffe'),['BK-159']);
 assert.deepEqual(pick(base,'Apéro & fêtes','','aubergine','Chaud'),[]);
 assert.deepEqual(pick(base,'','fav'),['BK-151']);
 assert.equal(pick(base,'Apéro & fêtes','','','Froid').length,5);
 assert.equal(pick(base,'Apéro & fêtes','','','Chaud').length,4);
 assert.equal(pick(base,'Apéro & fêtes','','','Sucré').length,1);
});
test('Recherche, collections, filtres et état sont placés avant les cartes; ancien stockage favoris conservé',()=>{
 const g=extract('<section id="grimoire" hidden>','<section id="batch" hidden>');
 for(const id of ['search','shelfGrid','festChips','recipeCount'])assert.ok(g.indexOf('id="'+id+'"')<g.indexOf('id="recipes"'));
 assert.match(html,/const META='big-cthu-kitchen-meta-v2'/);
 assert.match(html,/heart.onclick=e=>\{e.preventDefault\(\);e.stopPropagation\(\);if\(toggleFlag\(r\[0\],'fav'\)\)/);
 assert.match(html,/syncDetailFavorite\(\)/);
 assert.match(html,/\['reveillon','favoris','nouveautes'\]/);
});
