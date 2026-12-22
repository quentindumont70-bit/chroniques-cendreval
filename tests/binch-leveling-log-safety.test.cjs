const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../public/binch/leveling-log.js'),'utf8');
const sandbox={module:{exports:{}}};
vm.runInNewContext(source,sandbox);
const {parseSnapshot,commitSnapshot}=sandbox.module.exports;
const item={id:'a',when:'2026-12-22',level:20,minutes:60,zone:'Test',note:'Note',legacy:{keep:true}};
const data=[item,{...item,id:'b'}];
const makeStorage=raw=>({raw,getItem(){return this.raw},setItem(_,value){this.raw=value}});
test('valid legacy fields remain intact across the snapshot',()=>{
 const raw=JSON.stringify(data), storage=makeStorage(raw);
 const next=parseSnapshot(raw);
 next[0]={...next[0],minutes:90};
 commitSnapshot(storage,{key:'p',raw},next,'p');
 assert.deepEqual(JSON.parse(storage.raw),[{...item,minutes:90},data[1]]);
});
test('malformed, incomplete, duplicate, over-limit, and non-array storage fail closed',()=>{
 for(const raw of ['{','null','{}',JSON.stringify([{...item,id:''}]),JSON.stringify([item,item]),JSON.stringify([{...item,minutes:-1}]),JSON.stringify(Array.from({length:241},(_,i)=>({...item,id:String(i)})))])assert.throws(()=>parseSnapshot(raw));
 assert.equal(parseSnapshot(null).length,0);
});
test('raw change after confirmation and profile change never overwrite storage',()=>{
 const raw=JSON.stringify(data),changed=JSON.stringify([...data,{...item,id:'c'}]);
 const storage=makeStorage(changed);
 assert.throws(()=>commitSnapshot(storage,{key:'p',raw},[item],'p'));assert.equal(storage.raw,changed);
 assert.throws(()=>commitSnapshot(storage,{key:'p',raw:changed},[item],'q'));assert.equal(storage.raw,changed);
 assert.throws(()=>commitSnapshot(storage,{key:'p',raw:changed},[item,item],'p'));assert.equal(storage.raw,changed);
});
test('only the targeted cache tags change',()=>{
 const index=fs.readFileSync(path.join(__dirname,'../public/binch/index.html'),'utf8');
 assert.match(index,/leveling-log\.css\?v=003/);assert.match(index,/leveling-log\.js\?v=003/);
});
