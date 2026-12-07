import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const read=n=>readFileSync(new URL('../big-cthu-beta/'+n,import.meta.url),'utf8');
const env={};
for(const n of ['kitchen-shared.js','spartiate-fuel.js'])vm.runInNewContext(read(n),env);
vm.runInNewContext(read('nutrition.html').match(/<script>\n([\s\S]*?)<\/script>/)[1],env);
const html=read('kitchen.html');
vm.runInNewContext(html.slice(html.indexOf('/* V26 —'),html.indexOf('/* End V26 photo helpers */'))+'\nObject.assign(globalThis,{validRecipePhoto,photoUpdate,recipePalette,photoCount})',env);
const {validRecipePhoto,photoUpdate,recipePalette,photoCount,BCKitchen:B,BCFuel:F,BCKitchenBackup:K}=env;
// Syntactic fixture only; this deliberately does not test browser JPEG decoding.
const sample='data:image/jpeg;base64,/9j/AAAA',id='BK-001',key='big-cthu-kitchen-meta-v2';
test('local JPEG metadata is bounded, preserves favorites and supports removal',()=>{
 assert.ok(validRecipePhoto(sample));
 for(const invalid of ['https://example.test/a.jpg','data:image/svg+xml;base64,AAAA',sample+'A'.repeat(65000)])assert.equal(validRecipePhoto(invalid),false);
 const old={[id]:{fav:true,rating:5,note:'Bon'}},next=photoUpdate(old,id,sample);
 assert.equal(next[id].fav,true);assert.equal(next[id].rating,5);assert.equal(next[id].note,'Bon');assert.equal(old[id].photo,undefined);
 assert.equal(photoUpdate(next,id,null)[id].photo,undefined);
 const full=Object.fromEntries(B.recipes.slice(0,24).map(r=>[r[0],{photo:sample}]));
 assert.equal(photoCount(full),24);assert.equal(photoUpdate(full,'BK-025',sample),null);assert.ok(photoUpdate(full,id,sample));
 assert.ok(new Set(B.recipes.map(r=>JSON.stringify(recipePalette(r)))).size>100);
});
test('existing backup supports local images but rejects external links and over-cap images',()=>{
 const storage={getItem:k=>k===key?JSON.stringify({ready:null,flags:{[id]:{fav:true,photo:sample}}}):null};
 const file=K.backupFile(storage);assert.ok(K.validateBackup(file,B,F).ok);
 file.data[key]=JSON.stringify({ready:null,flags:{[id]:{photo:'https://example.test/a.jpg'}}});assert.equal(K.validateBackup(file,B,F).ok,false);
 file.data[key]=JSON.stringify({ready:null,flags:Object.fromEntries(B.recipes.slice(0,25).map(r=>[r[0],{photo:sample}]))});assert.equal(K.validateBackup(file,B,F).ok,false);
});
