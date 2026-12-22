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

test('Spartiate : comparer seulement les bonnes séries à conditions identiques',async()=>{
 const html=await read('spartiate.html'),code=html.match(/<script id="sp-route-code">([\s\S]*?)<\/script>/)[1];
 const same={name:'Roue fictive',variant:'Au sol',load:'À vide',tempo:'Lent',unit:'reps',propre:true,note:''};
 const rows=[{...same,date:'2026-01-03',series:[4,6]},{...same,date:'2026-01-12',series:[7,9]},{...same,date:'2026-01-12',series:[8]},{...same,date:'2026-01-13',series:[91],propre:false},{...same,date:'2026-01-14',series:[92],tempo:'Rapide'},{...same,date:'2026-01-15',series:[93],unit:'sec'}];
 const nodes={},node=tag=>({tag,children:[],value:'',append(...x){this.children.push(...x)},replaceChildren(){this.children=[]},setAttribute(){},get childElementCount(){return this.children.length}});
 const $=id=>nodes[id]??=node(id);$('sp-route-form').elements={date:node('date')};let writes=0;
 runInNewContext(code,{document:{getElementById:$,createElement:node},window:{addEventListener(){}},localStorage:{getItem:k=>k==='big-cthu-spartiate-carnet-v1'?JSON.stringify(rows):null,setItem(){writes++}}});
 const best=$('sp-route-pb').children.find(x=>x.textContent.includes('9 reps'));
 assert.ok(best);const details=best.children[0],serialized=JSON.stringify(details);
 assert.equal(details.tag,'details');assert.match(serialized,/2026-01-12/);assert.match(serialized,/2026-01-03/);
 assert.doesNotMatch(serialized,/91|92|93/);assert.match(serialized,/\+3 reps depuis la dernière date comparable \(2026-01-03\)/);assert.equal(writes,0);
});
