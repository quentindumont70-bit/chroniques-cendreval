import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
function run(source,index,assert){
 const m={exports:{}};new Function('module',source)(m);
 const fn=m.exports.birthdayNamesForDay;
 const day={year:2026,month:12,day:19};
 const rows=[{name:'Z Test',day:19,month:12,year:null},{name:'A Test',day:19,month:12,year:null},{name:'Demain',day:20,month:12,year:null}];
 assert(JSON.stringify(fn(JSON.stringify(rows),day))==='["A Test","Z Test"]');
 assert(fn(JSON.stringify(rows),{...day,day:18}).length===0);
 assert(fn(JSON.stringify([{name:'Bissextile',day:29,month:2,year:null}]),{year:2027,month:2,day:28})[0]==='Bissextile');
 assert(fn('malformé',day).length===0&&fn(null,day).length===0);
 assert(index.includes('id="cockpit-birthdays" href="./anniversaires.html" hidden'));
 const today=new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Paris',day:'numeric',month:'numeric'}).formatToParts(new Date());
 const date=Object.fromEntries(today.map(p=>[p.type,+p.value]));
 let raw=JSON.stringify([{name:'<b>Test</b>',day:date.day,month:date.month,year:null}]);
 const card={hidden:true}, label={textContent:''}, handlers={};
 const document={getElementById:id=>({'cockpit-birthdays':card,'cockpit-birthday-names':label})[id],addEventListener:(k,fn)=>handlers[k]=fn};
 new Function('document','window','localStorage','setInterval',source)(document,{addEventListener:(k,fn)=>handlers[k]=fn},{getItem:k=>{assert(k==='big-cthu-anniversaires-v1');return raw;}},()=>{});
 assert(!card.hidden&&label.textContent==='<b>Test</b>');
 raw='[]'; handlers.pageshow();assert(card.hidden&&label.textContent==='');
}
const read=f=>readFileSync(new URL('../big-cthu-beta/'+f,import.meta.url),'utf8');
test('Anniversaires du jour sur le cockpit sans modifier le carnet',()=>run(read('anniversaires.js'),read('index.html'),assert.ok));
