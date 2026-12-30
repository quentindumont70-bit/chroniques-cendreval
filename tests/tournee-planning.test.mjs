import test from 'node:test';
import assert from 'node:assert/strict';
import '../big-cthu-beta/tournee-planning.js';
const K=globalThis.TOURNEE_PLANNING;
test('mois : lundi en tête, bon nombre de jours, passage d’année',()=>{const m=K.month('2027-02');assert.equal(m.lead,0);assert.equal(m.days.length,28);assert.equal(K.month('2027-01').lead,4);assert.equal(K.shift('2026-12',1),'2027-01');assert.equal(K.shift('2027-01',-1),'2026-12')});
test('placer, partager puis retirer un jour',()=>{let p=K.toggle({},'2027-01-04','b');p=K.toggle(p,'2027-01-04','a');assert.deepEqual(p['2027-01-04'],['a','b']);p=K.toggle(K.toggle(p,'2027-01-04','a'),'2027-01-04','b');assert.deepEqual(p,{})});
test('remplir une période, vider, refuser les dates fausses',()=>{const p=K.fill({},{from:'2027-01-01',to:'2027-01-31',days:[6,0],id:'a'});assert.equal(K.count(p,'2027-01','a'),10);assert.deepEqual(K.fill(p,{from:'2027-01-01',to:'2027-01-31',days:[0,1,2,3,4,5,6],id:''}),{});assert.throws(()=>K.fill({},{from:'2027-02-01',to:'2027-01-01',days:[1],id:'a'}));assert.throws(()=>K.fill({},{from:'2020-01-01',to:'2027-01-01',days:[1],id:'a'}))});
test('noms et couleurs reçus : tout ce qui est invalide est écarté',()=>{assert.deepEqual(K.people([{id:"x'y",n:'a'},{id:'i1',n:'Alix',c:'url(x)'},null]),[{id:'i1',n:'Alix',c:K.COLORS[7]}]);assert.equal(K.ink('#ffffff'),'#14202b')});
