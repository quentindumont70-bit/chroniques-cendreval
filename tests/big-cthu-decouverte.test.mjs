import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const mod={exports:{}};new Function('module',readFileSync('public/big-cthu-decouverte/decouverte.js','utf8'))(mod);
const {KEY,empty,validDate,validState,decode,update,overview,upcoming}=mod.exports;
const item=(id,tool,title,date='',done=false)=>({id,tool,title,date,done});
const start=()=>update(empty(),{kind:'activate',active:['agenda','courses','maison']});
test('Découverte locale sans inscription, autre stockage, module ni exemple personnel',()=>{
 assert.equal(KEY,'big-cthu-decouverte-v1');assert.deepEqual(decode(null),empty());
 const html=readFileSync('public/big-cthu-decouverte/index.html','utf8'),js=readFileSync('public/big-cthu-decouverte/decouverte.js','utf8');
 assert.doesNotMatch(html+js,/quentin|bobinch|steph|saint-denis|tournee|topaze|chatgpt\.site|https:\/\//i);
 assert.doesNotMatch(js,/localStorage\.(clear|removeItem|key)|indexedDB|fetch\(|XMLHttpRequest|sendBeacon|serviceWorker/);
 for(const m of js.matchAll(/localStorage\.(?:getItem|setItem)\(([^,)]+)/g))assert.equal(m[1],'KEY');
 assert.match(html,/noindex,nofollow/);
 assert.match(html,/Pas de synchronisation entre appareils/);
});
test('Choix réversible : l’activation ne crée aucun exemple et la désactivation préserve les éléments',()=>{
 const state=update(start(),{kind:'add',item:item('a','courses','Pommes')});
 const hidden=update(state,{kind:'activate',active:['agenda']});
 assert.deepEqual(hidden.items,state.items);assert.equal(overview(hidden).length,1);assert.throws(()=>update(hidden,{kind:'toggle',id:'a'}));
 const restored=update(hidden,{kind:'activate',active:['courses']});assert.equal(overview(restored)[0].open[0].title,'Pommes');
 assert.throws(()=>update(empty(),{kind:'activate',active:[]}));assert.throws(()=>update(state,{kind:'activate',active:['agenda','agenda']}));
});
test('Agenda et Maison alimentent les dates du cockpit, Courses ne crée pas de date fictive',()=>{
 let s=start();
 s=update(s,{kind:'add',item:item('l','agenda','Bibliothèque','2026-12-27')});
 s=update(s,{kind:'add',item:item('b','maison','Balcon','2026-12-28')});
 s=update(s,{kind:'add',item:item('p','courses','Pommes')});
 assert.deepEqual(upcoming(s).map(x=>x.id),['l','b']);
 s=update(s,{kind:'toggle',id:'l'});assert.deepEqual(upcoming(s).map(x=>x.id),['b']);
 s=update(s,{kind:'edit',id:'b',title:'Nettoyer le balcon',date:'2026-12-29'});assert.equal(s.items[1].title,'Nettoyer le balcon');
 s=update(s,{kind:'remove',id:'p'});assert.equal(s.items.length,2);
});
test('Validations strictes : dates impossibles, doublons, champs étrangers et limite',()=>{
 assert.equal(validDate('2026-02-29'),false);assert.equal(validDate('2028-02-29'),true);assert.equal(validDate('2026-1-01'),false);
 const s=start();
 assert.throws(()=>update(s,{kind:'add',item:item('a','agenda','Sans date')}));
 assert.throws(()=>update(s,{kind:'add',item:item('a','courses','Pommes','2026-12-24')}));
 assert.throws(()=>update(s,{kind:'add',item:item('a','courses',' ')}));
 const one=update(s,{kind:'add',item:item('a','maison','Balcon')});
 assert.throws(()=>update(one,{kind:'add',item:item('a','courses','Pommes')}));
 assert.throws(()=>decode(JSON.stringify({...one,other:'sensitive'})));
 assert.throws(()=>decode(JSON.stringify({...one,items:[{...one.items[0],unexpected:'secret'}]})));
 assert.throws(()=>decode('{'));
 assert.throws(()=>decode(' '.repeat(250001)));
 assert.equal(validState({...one,items:Array.from({length:301},(_,i)=>item(String(i),'maison','Projet'))}),false);
});
test('Sauvegarde dédiée : aller-retour sans perte et refus des exports étrangers',()=>{
 let s=update(start(),{kind:'add',item:item('a','courses','Poire')});s=update(s,{kind:'toggle',id:'a'});
 assert.deepEqual(decode(JSON.stringify(s)),s);
 assert.throws(()=>decode(JSON.stringify({version:1,tasks:[],events:[],jobs:[]})));
 assert.throws(()=>decode(JSON.stringify({...s,active:[{id:'agenda'}]})));
});
