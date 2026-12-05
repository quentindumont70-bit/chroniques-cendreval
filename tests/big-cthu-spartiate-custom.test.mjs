import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const page=readFileSync(new URL('../big-cthu-beta/spartiate.html',import.meta.url),'utf8'),vault=readFileSync(new URL('../big-cthu-beta/spartiate-suivi.html',import.meta.url),'utf8');const env={};vm.runInNewContext(page.match(/<script id="sp-custom-core">([\s\S]*?)<\/script>/)[1],env);const C=env.BCSpCustom;

const t={id:'a',name:'Test',archived:false,rows:[{key:'dip',sets:3,target:8},{key:'plank',sets:2,target:45},{key:'merguez',sets:3,target:4}]};
const checks=[C.MOVES.length===30,C.valid([t]),!C.valid([{...t,rows:[]}]),!C.valid([{...t,rows:[...t.rows,t.rows[0]]}]),!C.validRow({key:'merguez',sets:2,target:21}),C.validRow({key:'ell',sets:1,target:1800}),C.unit('plank')==='secondes',C.unit('merguez')==='cycles',C.checkKey(t,1)==='custom:a:1',C.history([t],{'2026-12-05':{'custom:a:0':true,'custom:a:1':false,0:true}})[0].done===1,C.history([{...t,archived:true}],{'2026-12-05':{'custom:a:0':true}}).length===1,!C.valid([t,t])];
let raw=null;const storage={getItem:()=>raw,setItem:(k,v)=>{raw=v}};checks.push(C.write(storage,a=>[...a,t]).length===1,C.read(storage)[0].id==='a');try{C.write(storage,a=>[...a,t]);checks.push(false)}catch{checks.push(C.read(storage).length===1)}

test('custom templates, archive history and safe writes',()=>checks.forEach((v,i)=>assert.equal(v,true,'check '+i)));
test('existing combat and force integration, vault custom schema',()=>{assert.match(page,/originDate=spSessionDate\(\)/);assert.match(page,/spLibraryData\(\)\[k\]\[0\]/);const v={};vm.runInNewContext(vault.match(/<script id="sp-vault-core">([\s\S]*?)<\/script>/)[1],v);assert.equal(v.BCSpVault.localOK(C.KEY,JSON.stringify([t])),true);assert.equal(v.BCSpVault.localOK(C.KEY,JSON.stringify([t,t])),false)});
