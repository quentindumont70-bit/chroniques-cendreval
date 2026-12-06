import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const read=n=>readFileSync(new URL('../big-cthu-beta/'+n,import.meta.url),'utf8');
const env={};
vm.runInNewContext(read('kitchen-shared.js'),env);
vm.runInNewContext(read('nutrition.html').match(/<script>\n([\s\S]*?)<\/script>/)[1],env);
const B=env.BCKitchen,J=env.BCJournal,date='2026-12-06';
const line='Journal : '+date+' | Déjeuner | Ciqual | 36017 | 200 g';
test('journal command scales explicit quantities and keeps unknown nutrient values',()=>{
 const p=J.journalCommand(line+'\nJournal : '+date+' | Dîner | Ciqual | 12110 | 50 g',B,date);
 assert.ok(p.ok);
 assert.equal(JSON.stringify(p.entries[0].macros),'[220,46.8,3,0]');
 assert.equal(p.entries[1].macros[3],null);
 assert.ok(p.entries.every(J.valid));
 assert.ok(J.journalCommand('Journal : '+date+' | Dîner | Recette | BK-001 | 0,5 portion',B,date).ok);
});
test('journal command rejects ambiguous references, future dates, incorrect units and repeated lines',()=>{
 for(const s of [line.replace('36017','poulet'),line.replace(date,'2026-12-07'),line.replace(date,'2026-02-31'),line.replace('200 g','2 pièces'),line+'\n'+line,line+'\nCourses : Boucher | Poulet'])assert.equal(J.journalCommand(s,B,date).ok,false);
});
test('duplicate signature ignores entry ID but preserves date, meal, reference and quantity',()=>{
 const e=J.journalCommand(line,B,date).entries[0];
 assert.equal(J.journalEntrySignature(e),J.journalEntrySignature({...e,id:'different'}));
 assert.notEqual(J.journalEntrySignature(e),J.journalEntrySignature({...e,date:'2026-12-05'}));
 assert.notEqual(J.journalEntrySignature(e),J.journalEntrySignature(J.journalCommand(line.replace('200 g','100 g'),B,date).entries[0]));
});
