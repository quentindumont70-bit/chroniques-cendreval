import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
const html=await readFile(new URL('../big-cthu-beta/tournee-complete.html',import.meta.url),'utf8');
const clip=(a,b)=>{const x=html.indexOf(a),y=html.indexOf(b,x+a.length);assert.ok(x>=0&&y>x);return html.slice(x,y);};
function fixture(){
 const patient={id:'fictif',n:'Patient fictif'};
 const old={id:'o1',pid:patient.id,pn:patient.n,type:'BSI',fin:'2026-12-14',note:'',prescribedOn:'2025-12-14'};
 const raw=JSON.stringify([old]),fields={opr:{value:'2026-12-01'},of:{value:'2027-12-01'},op:{value:patient.id},ot:{value:'BSI'},on:{value:''}};
 const writes=[],spoken=[];
 const sandbox={document:{getElementById:k=>fields[k],addEventListener(){}},st:{get:()=>15},tqRhythmToday:()=> '2026-12-07',window:{},secureBooted:true,secureKey:{},secureConflictDetected:false,CFG:{ref:null},localStorage:{getItem:()=> 'coffre'},SECURE_KEY:'key',secureLastWrittenRecord:'coffre',ORD:[old],P:[patient],TOUR_STORE:{getItem:()=>raw},tqCommitVaultKey:async (key,data,prev)=>{writes.push({key,data:JSON.parse(data),prev})},closePk(){},render(){},toast:m=>spoken.push(m),oSave(){throw Error('Legacy path unexpected')}};
 runInNewContext(clip('function oSeuil()','(async function()')+clip('async function oSubmit','function oRenew')+'this.api={oDateDay,oDays,oLimit,oState,oBsiStage,oBsiCounts,oSubmit};',sandbox);
 return {sandbox,api:sandbox.api,old,raw,fields,writes,spoken};
}
test('J−7, J−3 et J0 sans décalage calendaire ; renouvelée disparaît',()=>{
 const {api,old}=fixture();
 assert.equal(api.oBsiStage(old,'2026-12-06'),'');
 assert.equal(api.oBsiStage(old,'2026-12-07'),'Premier rappel à J−7');
 assert.equal(api.oBsiStage(old,'2026-12-11'),'Relance à J−3');
 assert.equal(api.oBsiStage(old,'2026-12-14'),'Jour J');
 assert.equal(api.oBsiStage(old,'2026-12-15'),'Échéance passée');
 assert.equal(api.oBsiStage({...old,done:true},'2026-12-15'),'');
 assert.equal(api.oDateDay('2026-02-29'),null);
 assert.equal(api.oLimit({...old,type:'Autre'}),15);
 assert.equal(api.oDays({fin:'2026-10-26'},'2026-10-25'),1);
});
test('Renouveler archive l’ancienne et conserve les deux dates séparées',async()=>{
 const {api,writes,raw}=fixture();
 await api.oSubmit('', 'o1');assert.equal(writes.length,1);
 const w=writes[0];assert.equal(w.key,'tidel_ordos');assert.equal(w.prev,raw);
 assert.equal(w.data[0].done,true);assert.equal(w.data[0].prescribedOn,'2025-12-14');
 assert.equal(w.data[1].prescribedOn,'2026-12-01');assert.equal(w.data[1].fin,'2027-12-01');
});
test('Date incohérente, coffre en conflit, puis échec de sauvegarde : rien ne change',async()=>{
 const f=fixture();f.fields.opr.value='2028-01-01';await f.api.oSubmit('o1','');assert.equal(f.writes.length,0);
 f.fields.opr.value='2026-12-01';f.sandbox.secureConflictDetected=true;await f.api.oSubmit('o1','');assert.equal(f.writes.length,0);
 f.sandbox.secureConflictDetected=false;f.sandbox.tqCommitVaultKey=async()=>{throw Error('Non enregistré')};await f.api.oSubmit('o1','');
 assert.equal(f.sandbox.ORD[0].prescribedOn,f.old.prescribedOn);assert.equal(f.spoken.at(-1),'Non enregistré');
 assert.match(html,/ORDREF[.]set\(\{items:ORD[.]map\(\(\{prescribedOn,[.][.][.]legacy\}\)=>legacy\)/);
});

test('Le sup ne reçoit que quatre nombres ; une absence de date n’est pas zéro',()=>{
 const {api,old}=fixture();
 const safe=x=>JSON.parse(JSON.stringify(x));
 assert.equal(api.oBsiCounts([{...old,fin:'date inconnue'}],'2026-12-07'),null);
 assert.equal(api.oBsiCounts([{...old,done:true}],'2026-12-07'),null);
 assert.deepEqual(safe(api.oBsiCounts([old,{...old,fin:'2026-12-08'},{...old,fin:'2026-12-07'},{...old,fin:'2026-12-06'},{...old,type:'Autre'},{...old,done:true}],'2026-12-07')),{j7:1,j3:1,jour:1,retard:1});
 assert.deepEqual(safe(api.oBsiCounts([{...old,fin:'2027-01-05'}],'2026-12-07')),{j7:0,j3:0,jour:0,retard:0});
 assert.match(html,/if\(!state[.]linked\|\|!state[.]enabled\|\|!oCanDate\(\)\)return/);
});
