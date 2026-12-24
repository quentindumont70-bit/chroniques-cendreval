import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInThisContext} from 'node:vm';
const {turnIns,turnInsText}=runInThisContext('(module=>{'+readFileSync(new URL('../public/binch/session-queue.js',import.meta.url),'utf8')+';return module.exports})')({});
const parts=['demo','test','Humain','Mage'],now=Date.parse('2026-12-24T05:30:00Z');
const last={name:'Demo',realm:'Test',queueProfile:['Humain','Mage'],capturedAt:'2026-12-24T04:00:00Z',zone:'Position non déduite',questLogAPI:'GetQuestLogTitle',
 questLog:[{id:1,title:'Prête hors route',complete:true},{id:2,title:'Prête prévue',complete:true},{id:3,title:'Contradiction non prête',complete:false},{id:4,title:'En cours',complete:false},{id:5,title:'Prête contradictoire',complete:true}],
 questIdList:['3','5','6']};
const plan={budget:30,steps:[{id:'q:2',minutes:10,zone:'elwynn'},{id:'q:3',minutes:5,zone:'unknown'}]};
const rows=[{id:'q:1',state:2},{id:'q:3',state:0}],zones=new Map([['elwynn','Forêt d’Elwynn']]);
const inspect=(capture=last,who=parts)=>turnIns(who,capture,plan,rows,zones,now);
test('Read-only remises use route order then journal order, isolate conflicting flags, include off-route ready quests',()=>{
 const before=JSON.stringify([last,plan,rows]),r=inspect();
 assert.equal(r.known,true);assert.equal(r.old,false);
 assert.deepEqual(r.ready.map(x=>x.id),['q:2','q:1']);
 assert.deepEqual(r.conflicts.map(x=>x.id),['q:3','q:5']);
 assert.equal(r.conflicts[0].ready,false);assert.equal(r.conflicts[1].ready,true);
 assert.equal(r.ready[0].zoneLabel,'Forêt d’Elwynn');assert.equal(r.ready[1].zoneLabel,'');
 assert.equal(r.conflicts[0].zoneLabel,'');assert.equal(r.ready[1].local,2);
 assert.equal(JSON.stringify([last,plan,rows]),before);
});
test('Unknown is distinct from an observed empty journal; reject different realm/class/race, legacy and future date',()=>{
 for(const bad of [{...last,queueProfile:null},{...last,queueProfile:['Orc','Mage']},{...last,realm:'Other'},
  {...last,capturedAt:'2080-01-01T10:00:00Z'},{...last,capturedAt:null},{...last,questLogAPI:'unavailable'},
  {...last,questLog:null},{...last,questLog:[last.questLog[0],last.questLog[0]]},{...last,questLog:[{...last.questLog[0],complete:'true'}]}]){
  const r=inspect(bad);assert.equal(r.known,false);assert.equal(r.ready.length,0);assert.equal(turnInsText(r,parts),'');
 }
 assert.equal(inspect(last,['demo','test','Humain','Guerrier']).known,false);
 const empty=inspect({...last,questLog:[]});assert.equal(empty.known,true);assert.equal(empty.ready.length,0);
});
test('Old capture is evidence, not live; unavailable flag list described without pretending contradiction check',()=>{
 const old=inspect({...last,capturedAt:'2026-12-22T05:30:00Z'});assert.equal(old.old,true);
 const partial=inspect({...last,questIdList:['3',null]});assert.equal(partial.flagsKnown,false);
 assert.equal(partial.ready.length,3);assert.equal(partial.conflicts.length,0);
 assert.match(turnInsText(old,parts),/ancien/);
 assert.match(turnInsText(partial,parts),/Indicateurs de validation non exploitables/);
});
test('Copy preserves full identity, labels planned zone explicitly and never declares a turn-in',()=>{
 const copy=turnInsText(inspect(),parts);
 assert.match(copy,/demo · test · Humain · Mage/);
 assert.match(copy,/Prête prévue · Zone choisie : Forêt d’Elwynn/);
 assert.match(copy,/Prête hors route · Zone à vérifier/);
 assert.match(copy,/\[\?\] #3 Contradiction non prête/);
 assert.doesNotMatch(copy,/Position non déduite|#6|\[x\]/);
});

const queueModule=runInThisContext('(module=>{'+readFileSync(new URL('../public/binch/session-queue.js',import.meta.url),'utf8')+';return module.exports})')({});
const journalModule=runInThisContext('(module=>{'+readFileSync(new URL('../public/binch/command-questlog.js',import.meta.url),'utf8')+';return module.exports})')({});
const profile={data:{pseudo:'Demo',realm:'Test'},race:'Humain',classe:'Mage'};
const queueRaw=JSON.stringify({version:1,rows,route:plan});
const stampOf=(p=profile,c=last,raw=queueRaw)=>JSON.stringify([p.data?.pseudo,p.data?.realm,p.race,p.classe,c,raw]);
const sourceMap=new Map(last.questLog.map(q=>['q:'+q.id,'Quête · '+q.title]));
const routeSources=queueModule.routeSources(last,[],sourceMap,rows,true,zones);
test('Journal vers Ma route : même quête et identité exactes, seules intentions de navigation',()=>{
 const report=journalModule.inspect(profile,last,queueRaw,now);
 assert.equal(journalModule.journalRouteAction(report.quests.find(x=>x.id===4),report),'prepare');
 assert.equal(journalModule.journalRouteAction(report.quests.find(x=>x.id===2),report),'existing');
 assert.equal(journalModule.journalRouteAction(report.quests.find(x=>x.id===3),report),'existing');
 for(const id of [1,5])assert.equal(journalModule.journalRouteAction(report.quests.find(x=>x.id===id),report),null);
 const intent={id:'q:4',kind:'prepare',identity:parts,stamp:stampOf()},before=JSON.stringify([profile,last,queueRaw,plan,rows]);
 assert.deepEqual(queueModule.journalPlanChoice(intent,parts,profile,last,queueRaw,plan,routeSources,rows,now),{id:'q:4',kind:'prepare',title:'En cours'});
 assert.equal(JSON.stringify([profile,last,queueRaw,plan,rows]),before);
 const existing={...intent,id:'q:2',kind:'existing'};assert.equal(queueModule.journalPlanChoice(existing,parts,profile,last,queueRaw,plan,routeSources,rows,now).kind,'existing');
 for(const id of ['q:2','q:3','q:5','q:999','p:4'])assert.equal(queueModule.journalPlanChoice({...intent,id},parts,profile,last,queueRaw,plan,routeSources,rows,now),null);
});
test('Journal vers Ma route : homonyme autre royaume, snapshot frais différent, journal ambigu ou file illisible refusés',()=>{
 const intent={id:'q:4',kind:'prepare',identity:parts,stamp:stampOf()};
 for(const [p,c,raw,who] of [[profile,{...last,zone:'Autre zone'},queueRaw,parts],[{...profile,data:{...profile.data,realm:'Autre'}},last,queueRaw,['demo','autre','Humain','Mage']],[profile,last,JSON.stringify({...JSON.parse(queueRaw),rows:[]}),parts],[profile,last,queueRaw,['demo','test','Humain','Guerrier']]]){
  assert.equal(queueModule.journalPlanChoice(intent,who,p,c,raw,plan,routeSources,rows,now),null)
 }
 for(const cap of [{...last,questLog:[...last.questLog,last.questLog[3]]},{...last,queueProfile:['Orc','Mage']},{...last,questLogAPI:'unavailable'}]){
  const forged={...intent,stamp:stampOf(profile,cap)};assert.equal(queueModule.journalPlanChoice(forged,parts,profile,cap,queueRaw,plan,routeSources,rows,now),null)
 }
 assert.equal(journalModule.journalRouteAction({},journalModule.inspect(profile,last,'broken',now)),null);
});
