import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';

const html=readFileSync(new URL('../big-cthu-beta/tournee-complete.html',import.meta.url),'utf8');
const source=html.slice(html.indexOf('function historyDate('),html.indexOf('function dossierBlock('));
const {historyDate,historyReferences}=runInNewContext(source+';({historyDate,historyReferences})',{esc:String});

test('Le dossier est une vue sans saisie, validation, stockage ni envoi',()=>{
 assert.match(source,/Trame vierge de synthèse/);
 assert.doesNotMatch(source,/<(?:form|input|select|textarea|a)\b|contenteditable|edSave|cfgSave|edGrab|\.setItem|st\.set|fetch\(|clipboard|\.share\(|claude|exportAll/i);
 assert.doesNotMatch(html,/historyEditor|historyOnly|historyText\(|historyRead\(/);
});

test('Le dernier séjour daté et les traitements sont lus sans modifier la fiche',()=>{
 const p={hosp:[{a:'2024-02-29',motif:'ancien'},{a:'2026-02-28',motif:'récent'},
  {a:'2026-02-29',motif:'invalide'}],trt:[{n:'Fictif',q:['A','B','C','D']}]};
 const original=structuredClone(p);
 const text=historyReferences(p);
 assert.equal(historyDate('2026-02-29'),'');
 assert.match(text,/28\/02\/2026\nrécent/);
 assert.doesNotMatch(text,/ancien|invalide/);
 assert.match(text,/Fictif · A \/ B \/ C \/ D/);
 assert.deepEqual(p,original);
});
