import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const mod={exports:{}};new Function('module',readFileSync('public/big-cthu-decouverte/decouverte.js','utf8'))(mod);
const {KEY,empty,validDate,validState,decode,update,overview,upcoming,localDate,nextDate,dailyDigest}=mod.exports;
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

test('Cockpit matinal : aujourd’hui, retard, courses, demain et sans date sans mélange ni mutation',()=>{
 const s={version:1,active:['agenda','courses','maison'],items:[
  item('a','agenda','Bibliothèque','2026-03-29'),item('b','agenda','Rendez-vous','2026-03-30'),
  item('c','maison','Balcon','2026-03-28'),item('d','courses','Pommes'),item('e','maison','Ranger'),
  item('f','agenda','Déjà terminé','2026-03-28',true),item('g','maison','Une autre tâche','2026-03-27')
 ]};
 const raw=JSON.stringify(s),groups=dailyDigest(s,'2026-03-29');
 assert.deepEqual(groups.today.map(x=>x.id),['a']);
 assert.deepEqual(groups.late.map(x=>x.id),['g','c']);
 assert.deepEqual(groups.future.map(x=>x.id),['b']);
 assert.deepEqual(groups.courses.map(x=>x.id),['d']);
 assert.deepEqual(groups.undated.map(x=>x.id),['e']);
 assert.equal(JSON.stringify(s),raw);
 const masked=update(s,{kind:'activate',active:['agenda']});
 assert.deepEqual(dailyDigest(masked,'2026-03-29').late,[]);
 assert.deepEqual(dailyDigest(masked,'2026-03-29').courses,[]);
 assert.equal(masked.items.length,s.items.length);
 const rollover=dailyDigest(s,'2026-03-30');
 assert.deepEqual(rollover.today.map(x=>x.id),['b']);
 assert.deepEqual(rollover.late.map(x=>x.id),['g','c','a']);
 assert.equal(nextDate('2026-03-29'),'2026-03-30');
 assert.equal(nextDate('2026-10-25'),'2026-10-26');
 assert.equal(nextDate('2028-02-29'),'2028-03-01');
 assert.throws(()=>dailyDigest(s,'2026-02-30'));
});
test('Civil dates follow device time zone at spring/fall DST, not UTC midnight',()=>{
 const source=readFileSync('public/big-cthu-decouverte/decouverte.js','utf8');
 const times=['2026-03-29T22:30:00Z','2026-10-25T23:30:00Z','2026-12-31T23:10:00Z'];
 const code='const m={exports:{}};new Function("module",'+JSON.stringify(source)+')(m);console.log(JSON.stringify('+JSON.stringify(times)+'.map(t=>m.exports.localDate(new Date(t)))))';
 const inZone=TZ=>JSON.parse(execFileSync(process.execPath,['-e',code],{env:{...process.env,TZ},encoding:'utf8'}));
 assert.deepEqual(inZone('Europe/Paris'),['2026-03-30','2026-10-26','2027-01-01']);
 assert.deepEqual(inZone('UTC'),['2026-03-29','2026-10-25','2026-12-31']);
 assert.deepEqual(inZone('America/New_York'),['2026-03-29','2026-10-25','2026-12-31']);
 assert.equal(localDate(new Date(2026,0,1,0,1)),'2026-01-01');
});
test('V1 export stays exact; markup is a text title, not a modified storage schema',()=>{
 const v1={version:1,active:['courses'],items:[item('x','courses','<img src=x onerror=alert(1)>')]};
 assert.deepEqual(decode(JSON.stringify(v1)),v1);
 assert.equal(dailyDigest(v1,'2026-03-29').courses[0].title,v1.items[0].title);
 const next=update(v1,{kind:'toggle',id:'x'});assert.equal(next.items[0].done,true);
 assert.deepEqual(Object.keys(next),Object.keys(v1));
 assert.equal(dailyDigest(next,'2026-03-29').courses.length,0);
 assert.equal(update(next,{kind:'toggle',id:'x'}).items[0].done,false);
});
