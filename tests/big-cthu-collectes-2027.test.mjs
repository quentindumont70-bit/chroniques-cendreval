import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
const read=p=>readFileSync(new URL('../big-cthu-beta/'+p,import.meta.url),'utf8');
const code=read('maison-collectes.js');
function render(iso){
 class Element{
  constructor(){this.children=[];this.textContent='';}
  append(...nodes){this.children.push(...nodes);}
  replaceChildren(){this.children=[];}
  get text(){return [this.textContent,...this.children.map(n=>n.text)].join(' ');}
 }
 const roots=[false,true].map(detail=>{
  const next=new Element(),list=detail?new Element():null;
  return {next,list,querySelector:s=>s==='[data-collectes-next]'?next:s==='[data-collectes-list]'?list:null};
 });
 class FakeDate extends Date{constructor(...a){super(...(a.length?a:[iso]));}}
 runInNewContext(code,{Date:FakeDate,document:{readyState:'complete',createElement:()=>new Element(),
 querySelectorAll:()=>roots,addEventListener(){}},window:{addEventListener(){}},setInterval(){}});
 return roots;
}
test('Paris: on the last 2026 collection day, the next recycling date is already in 2027',()=>{
 const nodes=render('2026-12-30T23:01:00Z');
 for(const {next} of nodes){assert.match(next.children[0].text,/31 décembre.*Collecte aujourd’hui/);assert.match(next.children[1].text,/11 janvier/);}
});
test('Both entry points show January 8 and 11, with the correct evening notice',()=>{
 for(const {next} of render('2027-01-07T17:00:00Z')){
  assert.match(next.children[0].text,/8 janvier.*À sortir ce soir/);
  assert.match(next.children[1].text,/11 janvier.*10 janvier/);
 }
 assert.match(read('index.html'),/maison-collectes\.js/);assert.match(read('maison.html'),/SAINT_DENIS_EN_BUGEY_CALENDRIER_COLLECTE_2027\.pdf/);
});
test('November 1 report and Pentecost are explicit dates, not extrapolated',()=>{
 assert.match(render('2027-11-01T10:00:00Z')[0].next.children[1].text,/2 novembre.*À sortir ce soir/);
 assert.match(render('2027-05-17T10:00:00Z')[0].next.children[1].text,/17 mai.*Collecte aujourd’hui/);
});
test('The listed 2027 dates total 52 household and 26 recycling collections',()=>{
 const d=render('2027-01-01T09:00:00Z')[1].list.children.map(n=>n.text);
 assert.equal(d.filter(s=>s.includes('Ordures ménagères')).length,52);
 assert.equal(d.filter(s=>s.includes('Tri sélectif')).length,26);
});
test('Once the last verified calendar runs out, no date is invented',()=>{
 const [index,home]=render('2028-01-01T10:00:00Z');
 assert.match(index.next.text,/date à confirmer/);
 assert.match(home.list.text,/Aucune date officielle/);
});

test('Manual cadence uses civil dates including DST and never applies to unconfigured bac',()=>{
 const mod={exports:{}};runInNewContext(code,{module:mod});const {manualSchedule,upcoming,dayParis}=mod.exports;
 const manual={ordures:{anchor:'2026-03-22',interval:7},tri:{anchor:'2026-03-23',interval:14}};
 const got=upcoming(manualSchedule(manual,'2026-03-29'),'2026-03-29');
 assert.equal(got.find(e=>e.kind==='ordures').date,'2026-03-29');
 assert.equal(got.find(e=>e.kind==='ordures').evening,'2026-03-28');
 assert.equal(got.find(e=>e.kind==='tri').date,'2026-04-06');
 assert.equal(dayParis(new Date('2026-03-28T23:10:00Z')),'2026-03-29');
 assert.ok(manualSchedule({ordures:null,tri:{anchor:'2026-12-29',interval:14}},'2026-12-24').every(x=>x.kind==='tri'));
});
test('Collectes: migration absent is an unconfigured historical example; modes keep manual settings',()=>{
 const mod={exports:{}};runInNewContext(code,{module:mod});const {decode,validPref,makeSchedule}=mod.exports;
 assert.equal(decode(null).mode,'unset');
 const manual={ordures:{anchor:'2026-12-25',interval:7},tri:null};
 for(const mode of ['manual','official','off'])assert.equal(JSON.stringify(decode(JSON.stringify({version:1,mode,manual})).manual),JSON.stringify(manual));
 for(const bad of [{version:1,mode:'manual',manual:{ordures:null,tri:null}},{version:1,mode:'manual',manual:{ordures:{anchor:'2026-02-29',interval:7},tri:null}},{version:1,mode:'off',manual,extra:'x'}])assert.equal(validPref(bad),false);
 assert.equal(makeSchedule().filter(x=>x.date==='2027-01-08'&&x.kind==='ordures').length,1);
});
