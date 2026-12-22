import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

const read=file=>readFileSync(new URL('../big-cthu-beta/'+file,import.meta.url),'utf8');
const html=read('entretiens.html');
const script=html.match(/<script>\n([\s\S]*?)<\/script>/)[1];
const KEY='big-cthu-v2-maintenance-v1';
const initial={id:'fixture',title:'Nettoyer la gouttière',category:'Maison',every:'1',next:'2026-12-31',history:['2026-11-30']};
const clone=x=>JSON.parse(JSON.stringify(x));
const preventDefault=()=>{};
class FixedDate extends Date{constructor(...a){super(...(a.length?a:['2026-12-22T12:00:00Z']))}}

function fixture({raw=JSON.stringify([initial]),fail=false}={}){
 const byId=new Map(),storage=new Map([[KEY,raw]]),writes=[],listeners={},bodyClasses=new Set();let prints=0;
 function node(tag){return {tag,children:[],dataset:{},textContent:'',value:'',className:'',disabled:false,handlers:{},append(...a){this.children.push(...a)},replaceChildren(...a){this.children=a},setAttribute(){},addEventListener(e,fn){this.handlers[e]=fn},reset(){}}}
 const $=id=>{if(!byId.has(id))byId.set(id,node(id));return byId.get(id)};
 $('filter').value='all';
 const context={document:{createElement:node,getElementById:$,body:{classList:{add(x){bodyClasses.add(x)},remove(x){bodyClasses.delete(x)}}}},localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>{writes.push(k);if(fail)throw Error('quota');storage.set(k,v)}},window:{addEventListener(e,fn){listeners[e]=fn},print(){prints++}},Date:FixedDate,confirm:()=>true,crypto:{randomUUID:()=> 'fresh'}};
 vm.runInNewContext(script,context,{timeout:1000});
 const elements=(root,tag)=>[...(root.tag===tag?[root]:[]),...root.children.flatMap(n=>elements(n,tag))];
 const forms=()=>elements($('list'),'form');
 const inputs=form=>elements(form,'input');
 return {$,storage,writes,forms,inputs,listeners,bodyClasses,prints:()=>prints,data:()=>JSON.parse(storage.get(KEY)),mark(date){const form=forms()[0],input=inputs(form)[0];input.value=date;input.handlers.input();form.handlers.submit({preventDefault})},preview(){return elements(forms()[0],'p')[0].textContent}};
}
test('A dated service updates due date using its actual month and preserves old history',()=>{
 const f=fixture();f.mark('2026-12-15');assert.equal(f.data()[0].next,'2027-01-15');assert.deepEqual(f.data()[0].history,['2026-11-30','2026-12-15']);assert.equal(f.writes.length,1);
});
test('Earlier service adds to history without moving the next date backward',()=>{
 const f=fixture();f.mark('2026-10-31');assert.equal(f.data()[0].next,initial.next);assert.deepEqual(f.data()[0].history,['2026-11-30','2026-10-31']);assert.equal(f.writes.length,1);
});
test('Duplicate, future, and impossible dates do not save',()=>{
 const f=fixture();for(const date of ['2026-11-30','2026-12-23','2026-02-30']){f.mark(date);assert.match(f.preview(),/réelle|déjà enregistrée/)}assert.equal(f.writes.length,0);assert.deepEqual(f.data(),[initial]);
});
test('Changing frequency and next date explicitly preserves history',()=>{
 const f=fixture();const form=f.forms()[1],a=f.inputs(form);a[2].value='3';a[3].value='2027-01-10';form.handlers.submit({preventDefault});assert.equal(f.data()[0].every,3);assert.equal(f.data()[0].next,'2027-01-10');assert.deepEqual(f.data()[0].history,initial.history);
});
test('A month-end with a leap year is clamped, including legacy string recurrence',()=>{
 const row={...initial,next:'2024-01-31',history:[]};const f=fixture({raw:JSON.stringify([row])});f.mark('2024-01-31');assert.equal(f.data()[0].next,'2024-02-29');
});
test('A stale or corrupted store is not overwritten; a quota error leaves prior record',()=>{
 const a=fixture();const changed=JSON.stringify([{...initial,title:'Autre fiche'}]);a.storage.set(KEY,changed);a.mark('2026-12-15');assert.equal(a.storage.get(KEY),changed);assert.equal(a.writes.length,0);
 const b=fixture({raw:'{illisible'});assert.equal(b.$('addMaintenance').disabled,true);assert.equal(b.storage.get(KEY),'{illisible');assert.equal(b.writes.length,0);
 const c=fixture({fail:true});c.mark('2026-12-15');assert.deepEqual(c.data(),[initial]);assert.match(c.$('maintenanceStatus').textContent,/non confirmé/);
});
test('An older asynchronous file preview does not overwrite the latest selected file',async()=>{
 const f=fixture();let done;const slow={size:12,text:()=>new Promise(r=>{done=r})};const fresh={size:12,text:async()=>JSON.stringify({rec:[{id:'p',t:'Vérifier le filtre',cat:'Cuisine',every:6,next:'2027-01-01'}]})};
 const first=f.$('file').handlers.change({target:{files:[slow]}});await f.$('file').handlers.change({target:{files:[fresh]}});done(JSON.stringify({rec:[{id:'stale',t:'Ancien fichier',next:'2027-01-01'}]}));await first;await f.$('import').handlers.click();assert.equal(f.data().length,2);assert.equal(f.data()[1].title,'Vérifier le filtre');assert.equal(f.writes.length,1);
});
test('Public cache and diagnostic are aligned',()=>{
 assert.equal(read('sw.js').match(/const CACHE='([^']+)'/)[1],read('tournee-controle-iphone.html').match(/const CACHE_NAME='([^']+)'/)[1]);
 assert.match(html,/id="maintenanceStatus" role="status"/);
});

test('Print uses current valid records across filters, protects local data and resets print view',()=>{
 const rows=[{...initial,id:'late',title:'Retard fictif',next:'2026-12-20'},{...initial,id:'today',title:'Jour J',next:'2026-12-22'},{...initial,id:'end',title:'J+30',next:'2027-01-21'},{...initial,id:'outside',title:'J+31',next:'2027-01-22'}];
 const f=fixture({raw:JSON.stringify(rows)});f.$('filter').value='overdue';f.$('filter').handlers.change();
 f.$('maintenancePrintButton').handlers.click();assert.equal(f.prints(),1);assert.equal(f.bodyClasses.has('maintenance-printing'),true);
 const rendered=JSON.stringify(f.$('maintenancePrint'));
 assert.match(rendered,/Retard fictif/);assert.match(rendered,/Jour J/);assert.match(rendered,/J\+30/);assert.doesNotMatch(rendered,/J\+31/);assert.doesNotMatch(rendered,/30\/11\/2026/);
 f.listeners.afterprint();assert.equal(f.bodyClasses.has('maintenance-printing'),false);assert.equal(f.$('maintenancePrint').children.length,0);
 f.storage.set(KEY,'[]');f.$('maintenancePrintButton').handlers.click();assert.equal(f.prints(),1);assert.match(f.$('maintenanceStatus').textContent,/Aucun/);
 f.storage.set(KEY,'invalid');f.$('maintenancePrintButton').handlers.click();assert.equal(f.prints(),1);assert.match(f.$('maintenanceStatus').textContent,/Impossible/);assert.equal(f.writes.length,0);
 const b=fixture({raw:'invalid'});b.$('maintenancePrintButton').handlers.click();assert.equal(b.prints(),0);assert.match(b.$('maintenanceStatus').textContent,/protégée/);assert.equal(b.writes.length,0);
});
