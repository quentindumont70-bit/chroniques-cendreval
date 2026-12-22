import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
const read=name=>readFile(new URL('../big-cthu-beta/'+name,import.meta.url),'utf8');

test('Spartiate : retrouver une ancienne série sans écrire dans le carnet',async()=>{
 const page=await read('spartiate.html');const code=page.match(/<script id="sp-route-code">([\s\S]*?)<\/script>/)[1];
 const key='big-cthu-spartiate-carnet-v1',days=Array.from({length:35},(_,i)=>new Date(Date.UTC(2026,0,i+1)).toISOString().slice(0,10));
 const rows=days.map((date,i)=>({date,name:i===0?'Épaulé':'Roue',variant:'Classique',load:'À vide',tempo:'Lent',unit:'reps',series:[i+1],propre:true,note:i===1?'repere unique':''}));const source=JSON.stringify(rows),nodes={};let writes=0;
 const el=()=>({children:[],value:'',append(...x){this.children.push(...x)},replaceChildren(){this.children=[]},setAttribute(){},focus(){this.focused=true},get childElementCount(){return this.children.length}});
 const $=id=>nodes[id]??=el(),doc={getElementById:$,createElement:el};$('sp-route-form').elements={date:el()};
 runInNewContext(code,{document:doc,window:{addEventListener(){}},localStorage:{getItem:k=>k===key?source:null,setItem(){writes++}}});
 const importRaw=$('sp-route-block');importRaw.value=JSON.stringify({version:1,entrees:[{...rows[0],date:'2001-01-01'}]});$('sp-route-load').onclick();const staged=$('sp-route-preview').children[0],rawBefore=importRaw.value;assert.equal($('sp-route-confirm').hidden,false);
 assert.equal($('sp-route-history').children.length,30);$('sp-route-more').onclick();assert.equal($('sp-route-history').children.length,35);assert.equal($('sp-route-more').hidden,true);
 $('sp-route-find').value='epaule lent';$('sp-route-find').oninput();assert.equal($('sp-route-history').children.length,1);assert.match($('sp-route-pb').children[0].textContent,/Épaulé/);
 $('sp-route-find').value='repere unique';$('sp-route-find').oninput();assert.equal($('sp-route-history').children.length,1);assert.match($('sp-route-pb').children[0].textContent,/35 reps/);
 $('sp-route-find').value='absent';$('sp-route-find').oninput();assert.match($('sp-route-history').children[0].textContent,/Aucun/);
 $('sp-route-clear').onclick();assert.equal($('sp-route-history').children.length,30);assert.equal($('sp-route-find').focused,true);assert.equal(writes,0);
 assert.equal(importRaw.value,rawBefore);assert.equal($('sp-route-preview').children[0],staged);assert.equal($('sp-route-confirm').hidden,false);
});
