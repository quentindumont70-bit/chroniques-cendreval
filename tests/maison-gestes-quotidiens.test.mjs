import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../big-cthu-beta/maison.html',import.meta.url),'utf8');
const script=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]).find(x=>x.includes('function openJob'));
const key='big-cthu-v2-maison-v1';
function setup(){
 const values={filter:'open',priority:'normale'};
 const fields=new Map();
 let data=[{id:'one',name:'Étagère du sous-sol',room:'Cave',status:'doing',priority:'haute',amount:120,due:'2026-12-10',notes:'Bois',extra:'à conserver'},
 {id:'two',name:'Travaux archivés',status:'done',priority:'haute',amount:0}];
 let writes=0,events=0,confirmResult=true,refuse=false;
 function elem(tag,id){
  return {tag,value:values[id]||'',textContent:'',hidden:false,children:[],listeners:{},append(...a){this.children.push(...a)},replaceChildren(){this.children=[]},setAttribute(){},addEventListener(k,f){this.listeners[k]=f},
    scrollIntoView(){},focus(){this.focused=true},reset(){for(const k of ['name','room','due','notes','amount','priority'])get(k).value=values[k]||''},
    fire(k){this.listeners[k]?.({preventDefault(){},target:this})}};
 }
 function get(id){if(!fields.has(id))fields.set(id,elem('',id));return fields.get(id)}
 vm.runInNewContext(script,{document:{getElementById:get,createElement:t=>elem(t),querySelector:()=>null},window:{location:{hash:''},dispatchEvent(e){if(e.type==='cthu:maison-change')events++}},
  localStorage:{getItem:k=>k===key?JSON.stringify(data):null,setItem(k,v){assert.equal(k,key);if(refuse)throw Error('quota');data=JSON.parse(v);writes++}},URLSearchParams,Event,alert(){},confirm:()=>confirmResult,crypto:{randomUUID:()=> 'fresh'}});
 function jobAction(label,n=0){get('jobs').children[n].children.at(-1).children.find(x=>x.textContent===label).fire('click')}
 return {get,jobAction,data:()=>data,writes:()=>writes,events:()=>events,confirmValue:v=>{confirmResult=v},refuse:()=>{refuse=true}};
}
test('Maison : collectes et gestes directs sans ouvrir la sauvegarde',()=>{
 assert.match(html,/href="#collectes">Collectes/);
 assert.match(html,/href="#maisonPulse">Échéances/);
 assert.match(html,/href="#travaux">Mes travaux/);
 assert.ok(html.indexOf('id="travaux"')<html.indexOf('id="chantier"'));
 assert.match(html,/<details class="maison-extra-links maison-backups">/);
});
test('Modifier la date et le budget conserve le chantier et actualise les échéances',()=>{
 const a=setup();a.jobAction('Modifier');
 assert.equal(a.get('name').value,'Étagère du sous-sol');
 assert.equal(a.get('maisonAddOptions').open,true);
 a.get('due').value='2026-12-20';a.get('amount').value='141.50';a.get('form').fire('submit');
 assert.deepEqual(a.data()[0],{id:'one',name:'Étagère du sous-sol',room:'Cave',status:'doing',priority:'haute',amount:141.5,due:'2026-12-20',notes:'Bois',extra:'à conserver'});
 assert.equal(a.data().length,2);assert.equal(a.events(),1);assert.equal(a.writes(),1);
});
test('Annuler ou refuser une sauvegarde ne perd ni le chantier ni la saisie',()=>{
 const a=setup();a.jobAction('Modifier');a.get('name').value='Nouvelle saisie';a.get('form').fire('input');
 a.confirmValue(false);a.get('newJob').fire('click');assert.equal(a.get('name').value,'Nouvelle saisie');
 a.refuse();a.get('form').fire('submit');assert.equal(a.get('name').value,'Nouvelle saisie');assert.equal(a.writes(),0);
 a.confirmValue(true);a.get('cancelJob').fire('click');assert.equal(a.get('name').value,'');assert.equal(a.writes(),0);
});
test('Recherche sans accents et archives restent disponibles',()=>{
 const a=setup();a.get('search').value='etagere';a.get('search').fire('input');
 assert.equal(a.get('jobs').children[0].tag,'article');
 a.get('search').value='';a.get('filter').value='done';a.get('filter').fire('change');
 assert.equal(a.get('jobs').children[0].children[0].children[1].textContent,'Terminé');
});
test('Un nouvel intitulé suffit, sans interaction avec les autres tentacules',()=>{
 const a=setup();a.get('name').value='Peindre le salon';a.get('form').fire('submit');
 assert.equal(a.data()[0].status,'todo');assert.equal(a.data()[0].name,'Peindre le salon');assert.equal(a.data().length,3);assert.equal(a.events(),1);
});
