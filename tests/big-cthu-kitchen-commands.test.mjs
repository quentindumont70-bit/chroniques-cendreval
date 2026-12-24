import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const env={};
vm.runInNewContext(readFileSync(new URL('../big-cthu-beta/kitchen-shared.js',import.meta.url),'utf8'),env);
const B=env.BCKitchen;
test('explicit shopping grammar rejects unknown merchants and mixed actions',()=>{
 assert.ok(B.parseCommand('Courses : Boucher | 500 g de bœuf').ok);
 assert.ok(B.parseCommand('Courses : La Vie Claire frais | 6 œufs').ok);
 assert.equal(B.parseCommand('Courses : inconnu | x').ok,false);
 assert.equal(B.parseCommand('Courses : Boucher | x\nMenu : 2026-12-06 | Dîner | BK-001').ok,false);
 assert.equal(B.parseCommand('Valider les courses').type,'validate');
});
test('menu commands target only specified slots and never persist sample meals',()=>{
 const first=B.commandPlan(B.parseCommand('Menu : 2026-12-06 | Dîner | BK-001'),null);
 assert.ok(first.ok&&first.initial);
 assert.equal(first.plan.date,'2026-11-30');
 assert.equal(first.plan.meals.flat().filter(Boolean).length,1);
 const original=JSON.stringify(first.plan);
 const second=B.commandPlan(B.parseCommand('Menu : 2026-12-06 | Déjeuner | BK-002'),first.plan);
 assert.ok(second.ok);
 assert.equal(second.plan.meals[6].join(','),',BK-002,BK-001');
 assert.equal(JSON.stringify(first.plan),original);
 assert.equal(B.commandPlan(B.parseCommand('Menu : 2026-12-07 | Dîner | BK-001'),first.plan).ok,false);
});
test('invalid dates, duplicate slots and unknown recipes are refused',()=>{
 assert.equal(B.parseCommand('Menu : 2026-02-31 | Dîner | BK-001').ok,false);
 assert.equal(B.commandPlan(B.parseCommand('Menu : 2026-12-06 | Dîner | BK-001\nMenu : 2026-12-06 | Dîner | BK-002'),null).ok,false);
 assert.equal(B.commandPlan(B.parseCommand('Menu : 2026-12-06 | Dîner | UNKNOWN'),null).ok,false);
});

test('Les catégories génériques et historiques restent des commandes explicites',()=>{
 for(const g of ["Sans préférence","Supermarché","Marché","Produits frais","Épicerie","Boucher","Fromager","La Vie Claire · frais","La Vie Claire · épicerie","Poissonnerie"])assert.equal(B.parseCommand('Courses : '+g+' | produit fictif').items[0].group,g);
});
