import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const env={};
vm.runInNewContext(readFileSync(new URL('../big-cthu-beta/kitchen-shared.js',import.meta.url),'utf8'),env);
const B=env.BCKitchen;
test('stock commands preserve explicit dates and quantities',()=>{
 const p=B.parseCommand('Stock : Comté | 200 g | frigo | DDM | 2026-12-20\nStock : Œufs | 6 œufs | frigo | inconnue | -');
 assert.ok(p.ok);
 assert.equal(p.type,'stock');
 assert.equal(p.items[0].date,'2026-12-20');
 assert.equal(p.items[1].date,'');
 assert.equal(p.items[1].quantity,'6 œufs');
});
test('stock commands reject invalid dates, unknown places, ambiguous amounts and mixed operations',()=>{
 for(const s of ['Stock : X | 0 g | frigo | inconnue | -','Stock : X | un peu | frigo | inconnue | -','Stock : X | 100 g | cave | inconnue | -','Stock : X | 100 g | frigo | DLC | -','Stock : X | 100 g | frigo | DLC | 2026-02-31','Stock : X | 100 g | frigo | inconnue | 2026-12-20','Stock : X | 100 g | frigo | inconnue | -\nCourses : Boucher | X'])assert.equal(B.parseCommand(s).ok,false);
 assert.ok(B.parseCommand('Courses : Boucher | 200 g de poulet').ok);
 assert.ok(B.parseCommand('Menu : 2026-12-06 | Dîner | BK-001').ok);
});
