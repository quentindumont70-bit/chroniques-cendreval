import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
async function run(source,assert){
 const s=source.slice(source.indexOf('async function tqCockpitHome('),source.indexOf('function goInfo()'));
 let saved, steps=[],release;
 const sync=()=>{steps.push('coffre');return saved;};
 const Location={assign:x=>{steps.push(x);}};
 const toast=v=>steps.push(v);
 const f=new Function('ensureVaultSaved','location','toast',s+'\nreturn tqCockpitHome;')(sync,Location,toast);
 const button={disabled:false};
 assert(source.includes('id="tq-header-home"'));
 assert(source.includes('@media(max-width:600px){.tq-header-access .cit{display:none}}'));
 saved=new Promise(r=>{release=r;});
 const wait=f(button);await f(button);
 assert(button.disabled&&steps.join()==='coffre');
 release();await wait;assert(!button.disabled&&steps.join()==='coffre,./index.html');
 steps=[];saved=Promise.reject(Error('conflit'));await f(button);
 assert(!button.disabled&&steps.length===2&&!steps.includes('./index.html')&&steps[1].includes('Sauvegarde non confirmée'));
}
test('Retour au cockpit seulement après confirmation du coffre',async()=>run(readFileSync(new URL('../big-cthu-beta/tournee-complete.html',import.meta.url),'utf8'),assert.ok));
