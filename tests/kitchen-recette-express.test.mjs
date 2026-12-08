import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const h=readFileSync(new URL('../big-cthu-beta/kitchen.html',import.meta.url),'utf8');
const readFn=name=>{
 const a=h.indexOf('function '+name+'('),line=h.indexOf('\n',a);
 assert.ok(a>=0);
 return h.slice(a,h.slice(a,line).trimEnd().endsWith('}')?line:h.indexOf('\n}',line)+2);
};
const norm=h.match(/const norm=s=>[^;]+;/)[0];
const code=[norm,...['recipeText','recipeWords','recipeRank','openRecipeFinder'].map(readFn)].join('\n');
function setup(){
 const calls=[];
 const fields=Object.fromEntries(['category','recipeFilter','recipeSort','search','recipeSearchPanel','recipeCount'].map(k=>[k,{value:'old',focus:()=>calls.push('focus:'+k),scrollIntoView:()=>calls.push('scroll:'+k)}]));
 const c=vm.createContext({$:k=>fields[k],go:v=>calls.push('go:'+v),renderRecipes:()=>calls.push('render')});
 vm.runInContext(code,c);
 return {run:source=>vm.runInContext(source,c),calls,fields};
}
test('Recherche avec et sans accents, mots séparés en ordre libre et ingrédients',()=>{
 const {run}=setup();
 assert.equal(run("recipeRank(['x','Poulet au citron','Plat',20, [['avocat',50]]],recipeWords('Avocat, POULÉT'))"),1);
 assert.equal(run("recipeRank(['x','Œufs au comté','Plat',20,[]],recipeWords('oeufs comte'))"),2);
 assert.equal(run("recipeRank(['x','Œufs au comté','Plat',20,[]],recipeWords('oeufs saumon'))"),-1);
});
test('Un titre exact remonte devant un résultat par ingrédients',()=>{
 const {run}=setup();
 assert.equal(run("recipeRank(['x','Poulet avocat','Plat',20,[]],recipeWords('Poulet avocat'))"),3);
 assert.equal(run("recipeRank(['x','Salade','Plat',20, [['poulet',50],['avocat',20]]],recipeWords('Poulet avocat'))"),0);
});
test('Rechercher depuis l’accueil remet les filtres à zéro et cible le champ',()=>{
 const {run,calls,fields}=setup();
 run("openRecipeFinder('search')");
 assert.deepEqual(['category','recipeFilter','recipeSort','search'].map(k=>fields[k].value),['','','','']);
 assert.deepEqual(calls,['go:grimoire','render','scroll:recipeSearchPanel','focus:search']);
});
test('Favoris : filtre voulu et annonce du résultat, sans édition des données',()=>{
 const {run,calls,fields}=setup();
 run("openRecipeFinder('fav')");
 assert.equal(fields.recipeFilter.value,'fav');
 assert.equal(fields.category.value,'');
 assert.equal(calls.at(-1),'focus:recipeCount');
});
test('Un seul bouton Reprendre et un seul champ du grimoire ; chapitres accessibles',()=>{
 assert.equal((h.match(/id="resumeCook"/g)||[]).length,1);
 assert.equal((h.match(/id="search"/g)||[]).length,1);
 assert.match(h,/<details class="panel edition kitchen-chapters"><summary>Explorer les chapitres/);
});
