import test from 'node:test';import assert from 'node:assert/strict';
import {makeCode,readerKey,workedDays,makeUpdate,openUpdate} from '../prototypes/tournee-consultation/consultation-core.mjs';
const D='2030-01-07',at=Date.parse(D+'T08:00:00Z'),JPG='data:image/jpeg;base64,/9j/AAAA';
const packet=(x={})=>({version:3,days:[D],exp:Date.parse('2030-01-08T11:00:00Z'),on:{[D]:['f1']},photos:{f1:[JPG]},state:{tidel_Pl:JSON.stringify([{id:'f1',n:'CANARI',a:'1 rue Fictive',h:'8h',soins:'Soin fictif'}])},...x});
const planning={n:'Camille',c:'#e0457b',days:[D]};
test('même code pour tous les envois, contenu illisible sans lui',async()=>{
 const code=makeCode(),k=await readerKey(code),a=await makeUpdate(k,{packet:packet(),planning,at}),b=await makeUpdate(k,{packet:packet(),planning,at:at+1});
 assert.ok(!/CANARI|Camille/.test(a));const phone=await readerKey(code.toLowerCase().replaceAll('-',' '));
 assert.equal((await openUpdate(phone,a,{now:at})).planning.n,'Camille');assert.equal((await openUpdate(phone,b,{now:at,newerThan:at})).packet.photos.f1.length,1);
 await assert.rejects(openUpdate(await readerKey(makeCode()),a,{now:at}),/ne correspond pas/);
 await assert.rejects(openUpdate(phone,a.replace(/.{6}"}$/,'AAAAAA"}'),{now:at}),/abîmé|ne correspond/);
});
test('ancien fichier, période finie et patient hors période refusés',async()=>{
 const k=await readerKey(makeCode()),a=await makeUpdate(k,{packet:packet(),planning,at});
 await assert.rejects(openUpdate(k,a,{now:at,newerThan:at+1}),/plus ancien/);await assert.rejects(openUpdate(k,a,{now:at+3*864e5}),/terminée/);
 await assert.rejects(makeUpdate(k,{packet:packet({on:{[D]:[]}}),planning,at}),/Fiche sans passage/);
 await assert.rejects(openUpdate(k,'{}'),/pas une mise à jour/);await assert.rejects(readerKey('AAAA'),/incomplet/);
});
test('jours travaillés : seulement ceux de la personne, 14 jours au plus',()=>{
 const plan={'2030-01-06':['b'],[D]:['b'],'2030-01-08':['a'],'2030-01-10':['a','b'],'2030-01-20':['b'],'2030-01-21':['b']};
 assert.deepEqual(workedDays(plan,'b',D),[D,'2030-01-10','2030-01-20']);
});
