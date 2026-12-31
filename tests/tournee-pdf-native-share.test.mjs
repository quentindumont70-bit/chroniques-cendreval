import test from 'node:test';
import assert from 'node:assert/strict';
import {File as NodeFile} from 'node:buffer';
import {makePassationPdf} from '../big-cthu-beta/tournee-passation-pdf.mjs';
import {mountPassationFileExport} from '../big-cthu-beta/tournee-passation-file-ui.mjs';
const delay=ms=>new Promise(r=>setTimeout(r,ms));
class El extends EventTarget{constructor(tag){super();this.tagName=tag;this.children=[];this.style={};this.isConnected=true;this.disabled=false;this.textContent=''}append(n){this.children.push(n)}setAttribute(){}replaceChildren(){this.children=[]}remove(){this.isConnected=false}click(){this.clicked=true}}
const date=new Date(),start=Date.UTC(date.getUTCFullYear(),date.getUTCMonth(),date.getUTCDate());
const days=Array.from({length:14},(_,i)=>new Date(start+i*864e5).toISOString().slice(0,10));
const patients=Array.from({length:21},(_,i)=>({id:'fictif-'+i,n:'PATIENT FICTIF '+i,a:'Adresse fictive',h:'8h15',soins:'Soins fictifs'}));
const tiny=Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAgACADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwD6I1e8/s/Sr292eZ9mgebZnG7apOM9uleZf8Lf/wCoH/5N/wD2FeheLf8AkVNa/wCvKb/0W1fM1BhWnKLVj1f/AIW//wBQP/yb/wDsK9C8K6x/b2g2upeR9n8/d+7379u1yvXA9M9K+Zq+g/hX/wAiFpf/AG1/9GvSFSnKTszW8W/8iprX/XlN/wCi2r5mr6e8RW8t54f1O2t13zzWssca5AyxQgDJ46mvDf8AhXnij/oF/wDkxF/8VQFeLbVkZnhzXP7F+2f6HBc/aIvL/ej7v+KnuvfA54r2r4V/8iFpf/bX/wBGvXlH/CvPFH/QL/8AJiL/AOKr2LwBp11pPhKwstQi8q5i8zem4NjMjEcgkdCKSik2+4Uua9nsj//Z','base64');
const photos=Object.fromEntries(patients.map((p,i)=>[p.id,['data:image/jpeg;base64,'+Buffer.concat([tiny.subarray(0,2),Buffer.from([255,254,0,3,i+1]),tiny.subarray(2)]).toString('base64')]]));
const packet={version:3,days,exp:start+15*864e5,on:Object.fromEntries(days.map(d=>[d,patients.map(p=>p.id)])),state:{tidel_Pl:JSON.stringify(patients)},photos};
function env({valid=()=>true,fresh=async()=>true,ready=()=>true,can=true,reject=false}={}){
 const doc=new EventTarget();doc.createElement=t=>new El(t);doc.body=new El('body');doc.visibilityState='visible';
 const win=new EventTarget();
 const activation={isActive:true},calls=[];
 const nav={userActivation:activation,canShare:({files})=>can&&files.every(f=>f.type==='application/pdf'&&f.size>0),share(data){assert(activation.isActive,'activation consumed before call');calls.push(data);return reject?Promise.reject(new Error('target failure')):Promise.resolve()}};
 const desc=Object.getOwnPropertyDescriptor(globalThis,'navigator');const saved={document:globalThis.document,window:globalThis.window,File:globalThis.File};
 Object.assign(globalThis,{document:doc,window:win,File:NodeFile});Object.defineProperty(globalThis,'navigator',{value:nav,configurable:true});
 const host=new El('section');
 mountPassationFileExport(host,{packet,valid,validateFresh:async()=>{activation.isActive=false;await delay(2);return fresh()},validateReady:ready});
 const btn=()=>host.children.find(n=>n.tagName==='button'&&/(Préparer le partage|Partager maintenant)/.test(n.textContent));
 const state=()=>host.children.find(n=>n.tagName==='p'&&/(PDF prêt|Vérification|PDF vérifié|Source modifiée|Partage non confirmé|Le système|Enregistrement demandé)/.test(n.textContent))?.textContent;
 const close=()=>{win.dispatchEvent(new Event('pagehide'));Object.assign(globalThis,saved);if(desc)Object.defineProperty(globalThis,'navigator',desc);else delete globalThis.navigator};
 return {doc,win,host,nav,calls,activation,btn,state,close};
}
test('56+ page file is validated then shared synchronously from second gesture',async()=>{
 const expected=makePassationPdf(packet,{zen:true});assert(expected.pages>=56);assert.equal(expected.photos,21);
 const e=env();try{e.btn().onclick();assert.equal(e.calls.length,0);await delay(10);assert.equal(e.activation.isActive,false);assert.equal(e.btn().textContent,'Partager maintenant le PDF');
  e.activation.isActive=true;e.btn().onclick();assert.equal(e.calls.length,1);const files=e.calls[0].files;assert.equal(files.length,1);assert.equal(files[0].type,'application/pdf');assert.equal(files[0].name,expected.filename);assert.deepEqual(new Uint8Array(await files[0].arrayBuffer()),expected.bytes);await delay(1);assert.match(e.state(),/accepté le partage/);
 }finally{e.close()}
});
test('stale sync source, expired lease, and hidden/photo change fail closed',async()=>{
 let ready=true;const e=env({ready:()=>ready});try{e.btn().onclick();await delay(10);ready=false;e.activation.isActive=true;e.btn().onclick();assert.equal(e.calls.length,0);assert.match(e.state(),/expirée|modifiée/);
  ready=true;e.btn().onclick();await delay(10);e.doc.dispatchEvent(new Event('tournee-photo-copy-changed'));assert.equal(e.btn().textContent,'Préparer le partage sécurisé du PDF');assert.equal(e.calls.length,0);
  e.btn().onclick();await delay(10);const clock=Date.now;try{Date.now=()=>clock()+16000;e.activation.isActive=true;e.btn().onclick();assert.equal(e.calls.length,0);assert.match(e.state(),/expirée|modifiée/)}finally{Date.now=clock}
  e.btn().onclick();await delay(10);e.doc.visibilityState='hidden';e.doc.dispatchEvent(new Event('visibilitychange'));assert.equal(e.calls.length,0);assert.equal(e.btn().textContent,'Préparer le partage sécurisé du PDF');
 }finally{e.close()}
});
test('unavailable target, rejected share and invalid freshness retain save fallback',async()=>{
 const e=env({reject:true});try{e.btn().onclick();await delay(10);e.activation.isActive=true;e.btn().onclick();await delay(1);assert.match(e.state(),/Partage non confirmé/);assert(e.host.children.some(n=>n.textContent==='Enregistrer le PDF dans Fichiers'))}finally{e.close()}
 const f=env({fresh:async()=>false});try{f.btn().onclick();await delay(10);assert.equal(f.calls.length,0);assert.equal(f.btn().textContent,'Préparer le partage sécurisé du PDF');assert.match(f.state(),/modifiée/)}finally{f.close()}
 const g=env({can:false});try{assert.equal(g.btn(),undefined);assert(g.host.children.some(n=>n.textContent==='Enregistrer le PDF dans Fichiers'))}finally{g.close()}
});

test('photo event during async verification and changed decoration disarm, save stays fresh',async()=>{
 const e=env({fresh:async()=>{await delay(15);return true}});try{e.btn().onclick();e.doc.dispatchEvent(new Event('tournee-photo-copy-changed'));await delay(25);assert.equal(e.calls.length,0);assert.notEqual(e.btn().textContent,'Partager maintenant le PDF');
  e.btn().onclick();await delay(25);assert.equal(e.btn().textContent,'Partager maintenant le PDF');const checkbox=e.host.children.find(x=>x.tagName==='label').children[0];checkbox.checked=false;checkbox.onchange();assert.notEqual(e.btn().textContent,'Partager maintenant le PDF');
 }finally{e.close()}
});
