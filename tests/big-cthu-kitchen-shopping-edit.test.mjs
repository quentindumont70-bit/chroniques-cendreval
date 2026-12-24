import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../big-cthu-beta/kitchen.html',import.meta.url),'utf8');
const read=name=>readFileSync(new URL('../big-cthu-beta/'+name,import.meta.url),'utf8');
const extract=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);assert.ok(i>=0&&j>i);return html.slice(i,j)};
const KEY='shopping-test',A={id:'a',name:'300 g comté',group:'Fromager',done:true},B={id:'b',name:'6 œufs',group:'La Vie Claire · frais',done:false},groups=['Fromager','Boucher','La Vie Claire · frais'];
function fixture(){
 const initial=[A,B],clone=x=>JSON.parse(JSON.stringify(x));
 let raw=JSON.stringify(initial),writes=0,fail=false,confirmValue=true,renders=0;
 const nodes=new Map(),$=id=>{if(!nodes.has(id))nodes.set(id,{value:'',textContent:'',hidden:true,disabled:false,classList:{remove(){}},focus(){this.focused=true},scrollIntoView(){}});return nodes.get(id)};
 const ctx={KEY,defaults:[],list:clone(initial),blocked:false,shopRaw:raw,shopEdit:null,$,norm:s=>s.toLowerCase(),valid:x=>typeof x.id==='string'&&typeof x.name==='string'&&x.name.trim()&&x.name.length<=120&&groups.includes(x.group)&&typeof x.done==='boolean',localStorage:{getItem:k=>{assert.equal(k,KEY);return raw},setItem(k,v){assert.equal(k,KEY);writes++;if(fail)throw Error('quota');raw=v}},render(){renders++},confirm:()=>confirmValue};
 vm.runInNewContext(extract('function shopRead(){','function render(){')+';globalThis.view={open:id=>shopEditOpen(list.find(x=>x.id===id)),save,get:()=>list,edit:()=>shopEdit}',ctx);
 const submit=()=> $('shopEditForm').onsubmit({preventDefault(){}});
 return {ctx,$,submit,raw:()=>JSON.parse(raw),writeRaw:v=>raw=JSON.stringify(v),corrupt:()=>raw='{broken',writes:()=>writes,renders:()=>renders,fail:v=>fail=v,confirm:v=>confirmValue=v,open:id=>ctx.view.open(id),reload:()=>$('shopReload').onclick(),cancel:()=>$('shopEditCancel').onclick()};
}
test('Correction atomique conserve identifiant, état coché, ordre et autres articles',()=>{
 const f=fixture();f.open('a');
 assert.equal(f.writes(),0);assert.equal(f.$('shopEditName').value,A.name);
 f.$('shopEditName').value='500 g comté';f.$('shopEditGroup').value='Boucher';f.submit();
 assert.deepEqual(f.raw(),[{...A,name:'500 g comté',group:'Boucher'},B]);
 assert.equal(f.writes(),1);assert.equal(f.renders(),1);assert.equal(f.$('shopEditForm').hidden,true);
 assert.match(f.$('status').textContent,/revalider/);
});
test('Annuler, correction identique ou formulaire invalide n’écrivent rien',()=>{
 const f=fixture();f.open('a');f.submit();assert.equal(f.writes(),0);
 f.open('a');f.$('shopEditName').value='';f.submit();assert.equal(f.writes(),0);
 f.$('shopEditName').value='test';f.cancel();assert.equal(f.writes(),0);assert.deepEqual(f.raw(),[A,B]);
});
test('Liste modifiée ailleurs : le brouillon reste intact, recharge explicite et reprise sûre',()=>{
 const f=fixture();f.open('a');f.$('shopEditName').value='500 g comté';
 f.writeRaw([A,{...B,done:true}]);f.submit();assert.equal(f.writes(),0);
 assert.equal(f.$('shopReload').hidden,false);assert.equal(f.$('shopEditName').value,'500 g comté');
 // Aucun autre enregistrement depuis un état ancien (ex. coche/suppression/menu).
 assert.equal(f.ctx.view.save([A]),false);assert.equal(f.writes(),0);
 f.reload();assert.equal(f.$('shopEditSave').disabled,false);f.submit();
 assert.deepEqual(f.raw(),[{...A,name:'500 g comté'},{...B,done:true}]);assert.equal(f.writes(),1)
});
test('L’article édité modifié ou retiré ailleurs ne peut pas être écrasé',()=>{
 for(const newRows of [[{...A,name:'400 g comté'},B],[B]]){
 const f=fixture();f.open('a');f.$('shopEditName').value='500 g comté';
 f.writeRaw(newRows);f.submit();f.reload();assert.equal(f.$('shopEditSave').disabled,true);
 f.submit();assert.equal(f.writes(),0);assert.deepEqual(f.raw(),newRows);
 assert.equal(f.$('shopEditName').value,'500 g comté');
 }
});
test('Stockage corrompu ou quota : aucune donnée remplacée et brouillon conservé',()=>{
 const f=fixture();f.open('a');f.$('shopEditName').value='500 g comté';f.fail(true);f.submit();
 assert.equal(f.writes(),1);assert.deepEqual(f.raw(),[A,B]);assert.equal(f.$('shopEditName').value,'500 g comté');
 f.corrupt();f.submit();f.reload();assert.equal(f.writes(),1);assert.match(f.$('status').textContent,/illisibles/);
});
test('Ligne identique : pas de fusion silencieuse',()=>{
 const f=fixture();f.open('a');f.$('shopEditName').value=B.name;f.$('shopEditGroup').value=B.group;
 f.confirm(false);f.submit();assert.equal(f.writes(),0);f.confirm(true);f.submit();assert.deepEqual(f.raw(),[{...A,name:B.name,group:B.group},B]);
});
test('Le point d’entrée conserve le filtre et les signatures et déploie le cache public synchronisé',()=>{
 assert.match(html,/edit\.setAttribute\('aria-label','Corriger '\+x\.name\)/);
 assert.match(html,/signature=\(\)=>JSON\.stringify\(list\.map\(x=>\[x\.id,x\.group,x\.name\]\)\)/);
 assert.match(html,/<form id="shopEditForm" class="shop-editor" hidden>/);
 assert.match(html,/id="shopReload" type="button" hidden/);
 assert.equal(read('sw.js').match(/const CACHE='([^']+)'/)[1],read('tournee-controle-iphone.html').match(/const CACHE_NAME='([^']+)'/)[1]);
});

const pantryHtml=read('garde-manger.html');
const bridgeCore=pantryHtml.slice(pantryHtml.indexOf("const SHOP_KEY="),pantryHtml.indexOf("/* End read-only bridge helpers. */"));
function bridgeFixture(rows){
 const values=new Map([['big-cthu-kitchen-shopping-v1',JSON.stringify(rows)]]),writes=[];
 const storage={getItem:k=>values.get(k)??null,setItem(k,v){writes.push([k,v]);throw Error('Bridge read only')}};
 const box={storage,norm:s=>String(s).trim().toLowerCase()};
 vm.runInNewContext(bridgeCore+'globalThis.api={readCheckedCourses,courseHash,courseDraft,courseStillCurrent,courseMatches};',box);
 return {api:box.api,storage,writes,values};
}
test('Rangement assisté : références locales seules, articles cochés stricts, aucune quantité ni date déduite',()=>{
 const A={id:'a',name:'500 g pommes fictives',group:'Marché',done:true},B={id:'b',name:'Riz fictif',group:'Épicerie',done:false},f=bridgeFixture([A,B]);
 assert.deepEqual(JSON.parse(JSON.stringify(f.api.readCheckedCourses(f.storage))),{ok:true,rows:[A]});
 assert.deepEqual(JSON.parse(JSON.stringify(f.api.courseDraft(A))),{name:A.name,quantity:'',place:'',kind:'inconnue',date:''});
 assert.deepEqual(JSON.parse(JSON.stringify(f.api.courseHash('#course=a'))),{open:true,id:'a'});
 assert.equal(f.api.courseHash('#food=a').open,false);assert.equal(f.api.courseHash('#course=%ZZ').id,'');
 assert.equal(f.api.courseStillCurrent(f.storage,{id:'a',expected:JSON.stringify(A)}),true);
 f.values.set('big-cthu-kitchen-shopping-v1',JSON.stringify([{...A,done:false},B]));assert.equal(f.api.courseStillCurrent(f.storage,{id:'a',expected:JSON.stringify(A)}),false);assert.deepEqual(f.writes,[]);
});
test('Rangement assisté : liste corrompue, doublons ID, groupe inconnu et noms proches sans fusion de lots',()=>{
 const A={id:'a',name:'Pommes',group:'Marché',done:true},f=bridgeFixture([A,A]);assert.equal(f.api.readCheckedCourses(f.storage).ok,false);
 f.values.set('big-cthu-kitchen-shopping-v1','broken');assert.equal(f.api.readCheckedCourses(f.storage).ok,false);
 f.values.set('big-cthu-kitchen-shopping-v1',JSON.stringify([{...A,group:'Inconnu'}]));assert.equal(f.api.readCheckedCourses(f.storage).ok,false);
 const lots=[{id:'p1',name:'Pommes',quantity:'200 g'},{id:'p2',name:'pommes',quantity:'300 g'},{id:'r',name:'Riz',quantity:'1 kg'}];
 assert.equal(f.api.courseMatches('Pommes',lots).length,2);assert.equal(f.api.courseMatches('',lots).length,0);assert.deepEqual(f.writes,[]);
 assert.match(html,/link\.href='\.\/garde-manger\.html#course='\+encodeURIComponent\(x\.id\)/);
});
