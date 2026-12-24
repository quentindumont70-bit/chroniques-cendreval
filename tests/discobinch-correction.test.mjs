import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../big-cthu-beta/discobinch.html',import.meta.url),'utf8');
const cut=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);assert.ok(i>=0&&j>i);return html.slice(i,j)};
const core=cut('const len=','function store()')+cut('const key=','function el(')+cut('function currentImportData','function classifyDiscoCover')+cut('const EDIT_FIELDS=','function closeRecordEdit');
const r={id:'a',art:'Artiste',alb:'Album',fmt:'Vinyle',an:'2026',gen:'D&B',coul:'#242434',fav:true,at:'2026-01-02',label:'Label',catalog:'CAT1',barcode:'1234567890123',edition:'Originale',cover:'',legacy:{x:1}};
const other={...r,id:'b',art:'Autre',alb:'Disque',fav:false};
const data={d:[r,other],wish:[{id:'w',art:'Envie',alb:'Rêve'}],otherData:'intact'};
const fields=Object.fromEntries(['art','alb','fmt','an','gen','coul','label','catalog','edition','barcode','cover'].map(k=>[k,r[k]]));
function ctx(){const c=vm.createContext({URL,Set,data,r,other,fields});vm.runInContext(core,c);return c}
const run=(c,code)=>vm.runInContext(code,c);
const normal=x=>JSON.parse(JSON.stringify(x));
test('Correction de métadonnées préserve ID, favoris, date, photo liée, champs historiques et liste d’envies',()=>{
 const c=ctx();const next=normal(run(c,"planDiscoEdit(data,r,{...fields,edition:'Réédition',an:'2024'},fields,new Set([key(r)]))"));
 assert.deepEqual(next,{...data,d:[{...r,edition:'Réédition',an:'2024'},other]});assert.equal(data.d[0].edition,'Originale');
});
test('Une absence de photo autorise correction du nom, mais pas un doublon',()=>{
 const c=ctx();assert.equal(run(c,"planDiscoEdit(data,r,{...fields,art:'Björk'},fields,new Set()).d[0].art"),'Björk');
 assert.throws(()=>run(c,"planDiscoEdit(data,r,{...fields,art:'Autre',alb:'Disque'},fields,new Set())"),/doublon/);
});
test('En cas de photo personnelle ou stockage photo indisponible, identité protégée',()=>{
 const c=ctx();for(const photo of ['new Set([key(r)])','new Set([key({...r,alb:"Correct"})])','null'])
 assert.throws(()=>run(c,"planDiscoEdit(data,r,{...fields,alb:'Correct'},fields,"+photo+")"),/photo/);
 assert.equal(run(c,"planDiscoEdit(data,r,{...fields,gen:'Rock'},fields,null).d[0].gen"),'Rock');
});
test('Conflit de même fiche ou disparition : aucune écriture; modification indépendante préservée',()=>{
 const c=ctx();assert.throws(()=>run(c,"planDiscoEdit({...data,d:[{...r,an:'2025'},other]},r,{...fields,edition:'Autre'},fields,new Set())"),/changé/);
 assert.throws(()=>run(c,"planDiscoEdit({...data,d:[other]},r,fields,fields,new Set())"),/disparu/);
 assert.equal(run(c,"planDiscoEdit({...data,d:[r,{...other,gen:'Jazz'}]},r,{...fields,edition:'Autre'},fields,new Set()).d[1].gen"),'Jazz');
});
test('Champs nouveaux validés, valeurs anciennes conservées si non modifiées',()=>{
 const c=ctx();for(const patch of ["an:'1899'","cover:'http://example.test/x'","cover:'https://u:p@example.test/x'","art:''","coul:'notcolor'"])
 assert.throws(()=>run(c,"safeEditedRecord(r,{...fields,"+patch+"},fields)"));
 assert.equal(run(c,"safeEditedRecord({...r,coul:'ancien'},fields,fields).coul"),'ancien');
 assert.equal(run(c,"planDiscoEdit(data,r,fields,fields,new Set())===data"),true);
});
test('Lecture de collection refuse identifiants ambigus et ne supprime pas les informations supplémentaires',()=>{
 const c=ctx();assert.throws(()=>run(c,"editRead(JSON.stringify({...data,d:[r,{...other,id:r.id}]}))"),/ambiguë/);
 assert.deepEqual(normal(run(c,"editRead(JSON.stringify(data))")),data);
});
test('Édition séparée de la saisie et garde-fou de stockage',()=>{
 for(const id of ['discoEditForm','discoEditSave','discoEditCancel','discoEditStatus'])assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1);
 assert.match(html,/navigator\.locks\.request\(KEY,apply\)/);
 assert.match(html,/localStorage\.getItem\(KEY\)!==raw/);
 assert.match(html,/window\.addEventListener\('storage'/);
 assert.match(html,/if\(store\(\)\)\{\$\('form'\)\.reset\(\)/);
});
