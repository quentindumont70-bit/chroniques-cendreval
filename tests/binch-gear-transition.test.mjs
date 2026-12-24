import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const js=readFileSync(new URL('../public/binch/gear-transition-core.js',import.meta.url),'utf8');
const sandbox={module:{exports:{}}};
vm.runInNewContext(readFileSync(new URL('../public/binch/play-identity.js',import.meta.url),'utf8'),sandbox);
sandbox.BinchPlayIdentity=sandbox.module.exports;
vm.runInNewContext(js,sandbox);
const core=sandbox.module.exports;
const item=(slot,id,name='Objet '+id)=>({slot,id,name});
const profile={race:'Humain',classe:'Mage',data:{pseudo:'Tauren',realm:'Royaume'}};
const snapshot=(data={})=>({name:'tauren',realm:'royaume',capturedAt:'2025-12-22T11:00:00Z',queueProfile:['Humain','Mage'],equipment:[item(11,100),item(12,101)],inventory:[{id:200,count:1,bag:0,slot:1}],...data});
test('les noms identiques de deux royaumes distincts ne valident pas un import',()=>{assert.equal(core.getCapture(profile,snapshot({realm:'Autre'})).ok,false);assert.equal(core.getCapture({data:{pseudo:'Tauren'}},snapshot()).ok,false);assert.equal(core.getCapture(profile,snapshot()).ok,true)});
test('date et identités absentes ou ambiguës arrêtent la lecture',()=>{assert.equal(core.getCapture(profile,snapshot({capturedAt:'invalide'})).ok,false);assert.equal(core.getCapture(profile,snapshot({equipment:[item(11,100),item(11,101)]})).ok,false)});
test('sac ambigu : aucune pièce de sac confirmée',()=>{assert.equal(core.getCapture(profile,snapshot({inventory:[{id:200,count:1,bag:0,slot:1},{id:200,count:1,bag:0,slot:1}]})).bag,null);assert.equal(core.getCapture(profile,snapshot({inventory:[{id:200,count:1}]})).bag,null)});
test('differences distinctes des emplacements non renseignés',()=>{const r=core.compare([item(11,100),item(12,101),item(16,123)],[item(11,100),item(12,200),item(17,300)],core.getCapture(profile,snapshot()));assert.equal(r.counts.same,1);assert.equal(r.counts.change,1);assert.equal(r.counts['unknown-source'],1);assert.equal(r.counts['not-targeted'],1);assert.equal(r.rows[1].availability,'bag');assert.equal(r.rows[3].availability,'not-confirmed')});
test('la cible déjà portée est distinguée de la pièce uniquement dans les sacs',()=>{const r=core.compare([item(11,100),item(12,101)],[item(11,100),item(12,200)],core.getCapture(profile,snapshot()));assert.equal(r.rows[0].availability,'equipped');assert.equal(r.rows[1].availability,'bag')});
test('un seul anneau observé ne suffit pas pour deux emplacements cibles',()=>{const r=core.compare([item(11,100),item(12,101)],[item(11,200),item(12,200)],core.getCapture(profile,snapshot()));assert.ok(r.rows.every(x=>x.availability==='not-confirmed'))});
test('un objet porté ailleurs est observable sans supposer un transfert automatique',()=>{const r=core.compare([item(11,100),item(12,101)],[item(11,101),item(12,100)],core.getCapture(profile,snapshot()));assert.ok(r.rows.every(x=>x.availability==='worn-or-bag'))});
test('sans import validé, aucune présence affirmée; comparaison des listes possible',()=>{const r=core.compare([item(1,111)],[item(1,222)],{ok:false});assert.equal(r.rows[0].state,'change');assert.equal(r.rows[0].availability,'unknown')});
test('les sets sources restent intacts et les entrées invalides rejetées',()=>{const data=[{id:'one',name:'A',items:[item(1,100)]},{id:'invalid',name:'Non',items:[item(1,101),item(1,102)]}];const before=JSON.stringify(data);assert.equal(core.validSets(data).length,1);assert.equal(JSON.stringify(data),before)});
test('le module UI est en lecture seule, sans appels externes ni écriture de stockage',()=>{const ui=readFileSync(new URL('../public/binch/gear-transition.js',import.meta.url),'utf8');const index=readFileSync(new URL('../public/binch/index.html',import.meta.url),'utf8');assert.doesNotMatch(ui,/localStorage\.(setItem|removeItem)|fetch\(|XMLHttpRequest|navigator\.clipboard\.writeText/);assert.match(index,/gear-transition-core\.js\?v=003.*gear-transition\.js\?v=003/);assert.match(ui,/document.addEventListener\(evt,render\)/)});

const hub='grimoire.hub.v3',bridge='grimoire.bridge.last';
function local(){
 const m=new Map([[hub,JSON.stringify(profile)],[bridge,JSON.stringify(snapshot())]]);
 return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};
}
test('race, classe, royaume et date de jeu indispensables même après import récent',()=>{
 for(const queueProfile of [null,[],['Humain','Prêtre'],['Elfe','Mage'],['Humain','Mage','?']])
  assert.equal(core.getCapture(profile,snapshot({queueProfile})).ok,false);
 for(const capturedAt of [null,'2025','2025-02-30T12:00Z','2099-01-01T10:00Z'])
  assert.equal(core.getCapture(profile,snapshot({capturedAt,updated:new Date().toISOString()})).ok,false);
 assert.equal(core.getCapture(profile,snapshot({updated:'illisible'})).date,snapshot().capturedAt);
});
test('retour sur une archive nominative sans mutation ni récupération par nom seul',()=>{
 const s=local(),key='grimoire.bridge.parked.v1.["tauren","royaume"]',before=s.getItem(bridge);
 s.setItem(key,before);
 s.setItem(bridge,JSON.stringify(snapshot({realm:'Autre'})));
 assert.equal(core.observed(profile,s).parked,true);
 assert.equal(s.getItem(key),before);
 assert.equal(core.observed({...profile,classe:'Prêtre'},s).ok,false);
 s.setItem(key,JSON.stringify(snapshot({realm:'Autre'})));
 assert.equal(core.observed(profile,s).ok,false);
});
test('deux écritures sur la même version, une seule validation et relecture',async()=>{
 const s=local(),base=core.locker(s,profile),sets=[{id:'one',name:'A',items:[item(1,111)]}];
 let chain=Promise.resolve();
 const locks={request:(key,fn)=>{assert.equal(key,base.key);return chain=chain.then(fn)}};
 const result=await Promise.allSettled([1,2].map(()=>core.saveLocker(s,base,sets,locks)));
 assert.deepEqual(result.map(x=>x.status),['fulfilled','rejected']);
 assert.equal(core.locker(s,profile).sets.length,1);
 for(const other of [{...profile,classe:'Prêtre'},{...profile,race:'Elfe'},{...profile,data:{...profile.data,realm:'Autre'}}])
  assert.equal(core.locker(s,other).sets.length,0);
 s.setItem(base.key,'broken');
 await assert.rejects(core.saveLocker(s,core.locker(s,profile),[]));
 assert.equal(s.getItem(base.key),'broken');
});
test('profil ou relevé modifié pendant une attente de verrou',async()=>{
 for(const [key,value] of [[hub,{...profile,classe:'Prêtre'}],[bridge,snapshot({equipment:[item(1,9)]})]]){
  const s=local(),expected={...core.locker(s,profile),capture:s.getItem(bridge)};
  await assert.rejects(core.saveLocker(s,expected,[],{request:(_,commit)=>{s.setItem(key,JSON.stringify(value));commit()}}),/modifié/);
  assert.equal(s.getItem(expected.key),null);
 }
});


test('Une valeur booléenne ne peut pas fabriquer un objet ou une quantité observée',()=>{
 assert.equal(core.itemList([{slot:true,id:111,name:'faux'}]),null);assert.equal(core.itemList([{slot:1,id:true,name:'faux'}]),null);
 assert.equal(core.getCapture(profile,snapshot({inventory:[{id:200,count:true,bag:0,slot:1}]})).bag,null);
 assert.equal(core.getCapture(profile,snapshot({inventory:[{id:200,count:1,bag:false,slot:1}]})).bag,null);
 assert.equal(core.itemList([{slot:'1',id:'111',name:'ancien'}])[0].id,111);
});
test('Une écriture silencieusement non effectuée n’est jamais confirmée',async()=>{
 const s=local(),base=core.locker(s,profile),sets=[{id:'one',name:'A',items:[item(1,111)]}];
 const bad={getItem:s.getItem,setItem(){}};await assert.rejects(core.saveLocker(bad,base,sets),/non confirmée/);assert.equal(s.getItem(base.key),null);
});
