import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const read=n=>readFileSync(new URL('../big-cthu-beta/'+n,import.meta.url),'utf8');
const env={};
for(const n of ['kitchen-shared.js','spartiate-fuel.js'])vm.runInNewContext(read(n),env);
vm.runInNewContext(read('nutrition.html').match(/<script>\n([\s\S]*?)<\/script>/)[1],env);
const B=env.BCKitchen,J=env.BCJournal,F=env.BCFuel,S=env.BCKitchenShare,date='2026-12-06',now=new Date(date+'T12:00:00Z');
const pk='big-cthu-v2-pantry-v1',mk='big-cthu-kitchen-stock-movement-v1';
function report(data,scope,opts={}){
 return S.report({getItem:k=>data[k]??null,setItem(){throw Error('unexpected write')},removeItem(){throw Error('unexpected delete')}},{scope,date,...opts},B,F,now);
}
test('stock report selects only intended fields and refuses interrupted movements',()=>{
 const lot={id:'internal-id',name:'Comté',quantity:'200 g',place:'frigo',kind:'DDM',date:'2026-12-05',extra:'PRIVATE'};
 const data={[pk]:JSON.stringify([lot]),unrelated:'SECRET'};
 const r=report(data,'stock');
 assert.ok(r.ok);
 assert.match(r.text,/Comté \| 200 g/);
 assert.match(r.text,/date dépassée/);
 assert.doesNotMatch(r.text,/PRIVATE|SECRET|internal-id/);
 assert.equal(report({...data,[mk]:'{"state":"pending"}'},'stock').ok,false);
 assert.equal(report({...data,[pk]:'bad'},'stock').ok,false);
 assert.match(report({},'stock').text,/non enregistré/);
});
test('macro reports preserve unknown and partial totals, details opt-in',()=>{
 const entries=[J.foodEntry(B.searchFoods('36017')[0],200,{id:'a',date,meal:'Déjeuner'}),J.foodEntry(B.searchFoods('12110')[0],50,{id:'b',date,meal:'Déjeuner'})];
 const data={[J.KEY]:JSON.stringify(entries)};
 const r=report(data,'macros');
 assert.ok(r.ok);
 assert.match(r.text,/Glucides \(g\) : 0 g \(partiel\)/);
 assert.doesNotMatch(r.text,/Comté|Repères actuels/);
 const week=report(data,'macros',{week:true,details:true});
 assert.match(week.text,/Non renseigné \(pas zéro\)/);
 assert.match(week.text,/Comté/);
});
test('remaining shopping items and planned menu remain separate',()=>{
 const data={'big-cthu-kitchen-shopping-v1':JSON.stringify([{id:'a',name:'Poulet',group:'Boucher',done:false},{id:'b',name:'Beurre',group:'Fromager',done:true}]),[B.KEY]:JSON.stringify({date,portions:2,meals:Array.from({length:7},()=>['BK-001','',''])})};
 assert.match(report(data,'courses').text,/Poulet/);
 assert.doesNotMatch(report(data,'courses').text,/Beurre/);
 assert.match(report(data,'menu').text,/BK-001/);
 assert.match(report(data,'menu').text,/pas consommé/);
 assert.match(report({},'menu').text,/non enregistré/);
});

test('Partage courses conserve les nouveaux rayons et historiques, exclut les cochés',()=>{
 const rows=[{id:'a',name:'Poires fictives',group:'Sans préférence',done:false},{id:'b',name:'Légumes fictifs',group:'Marché',done:true},{id:'c',name:'Œufs fictifs',group:'La Vie Claire · frais',done:false}];
 const r=report({'big-cthu-kitchen-shopping-v1':JSON.stringify(rows)},'courses');
 assert.ok(r.ok);assert.match(r.text,/Sans préférence/);assert.match(r.text,/Poires fictives/);assert.match(r.text,/Œufs fictifs/);assert.doesNotMatch(r.text,/Légumes fictifs/);
});
