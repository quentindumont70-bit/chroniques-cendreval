import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const read=n=>readFileSync(new URL('../big-cthu-beta/'+n,import.meta.url),'utf8');
const env={};
vm.runInNewContext(read('kitchen-shared.js'),env);
vm.runInNewContext(read('spartiate-fuel.js'),env);
vm.runInNewContext(read('nutrition.html').match(/<script>\n([\s\S]*?)<\/script>/)[1],env);
const K=env.BCKitchenBackup,B=env.BCKitchen,F=env.BCFuel;
const [personal,shopping,,pantry,,,]=K.keys;
function store(data={},fail=()=>false){
 const m=new Map(Object.entries(data));
 return {getItem:k=>m.get(k)??null,setItem:(k,v)=>{if(fail(k,v))throw Error('write');m.set(k,v)},removeItem:k=>m.delete(k)};
}
test('portable backup is restricted to twelve Kitchen keys and preserves raw values',()=>{
 const source=store({[shopping]:'[{"id":"s1","name":"Oeufs","group":"La Vie Claire · frais","done":true}]',unrelated:'private'});
 const file=K.backupFile(source),target=store({unrelated:'keep'});
 assert.equal(K.keys.length,12);
 assert.ok(K.validateBackup(file,B,F).ok);
 assert.equal(K.restoreBackup(target,file,K.snapshot(target),B,F).status,'ok');
 assert.equal(target.getItem(shopping),source.getItem(shopping));
 assert.equal(target.getItem('unrelated'),'keep');
 assert.equal(K.restoreBackup(target,K.backupFile(store()),K.snapshot(target),B,F).status,'ok');
 assert.equal(target.getItem(shopping),null);
});
test('foreign keys, corrupt payload and stale preview are rejected',()=>{
 const source=store(),file=K.backupFile(source);
 assert.equal(K.validateBackup({...file,data:{...file.data,unrelated:'[]'}},B,F).ok,false);
 assert.equal(K.validateBackup({...file,data:{...file.data,[personal]:'broken'}},B,F).ok,false);
 const expected=K.snapshot(source);
 source.setItem(shopping,'[]');
 assert.equal(K.restoreBackup(source,file,expected,B,F).status,'stale');
 assert.equal(source.getItem(shopping),'[]');
});
test('interrupted write rolls back previously applied keys',()=>{
 const source=store({[shopping]:'[]',[pantry]:'[]'}),file=K.backupFile(source);
 let failed=false;
 const target=store({},(k)=>{if(k===pantry&&!failed){failed=true;return true}return false});
 const before=K.snapshot(target);
 assert.equal(K.restoreBackup(target,file,before,B,F).status,'rolled-back');
 assert.equal(JSON.stringify(K.snapshot(target)),JSON.stringify(before));
});

test('Nouveaux groupes et anciens commerces survivent au backup/restauration sans migration',()=>{
 const rows=[{id:'a',name:'Poires fictives',group:'Sans préférence',done:false},{id:'b',name:'Légumes fictifs',group:'Marché',done:true},{id:'c',name:'Œufs fictifs',group:'La Vie Claire · frais',done:true}];
 const raw=JSON.stringify(rows),source=store({[shopping]:raw}),file=K.backupFile(source),target=store();
 assert.ok(K.validateBackup(file,B,F).ok);assert.equal(K.restoreBackup(target,file,K.snapshot(target),B,F).status,'ok');assert.equal(target.getItem(shopping),raw);
});
