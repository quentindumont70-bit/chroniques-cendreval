import test from 'node:test';import assert from 'node:assert/strict';
import {makeCode,readerKey,workedDays,makeUpdate,openUpdate,photoRefs,asLink,asFile,readBox,keepText,keepPhoto,readPhoto,MAX_LINK,pairLink,readPair,readCode} from '../big-cthu-beta/tournee-lecture-core.js';
const D='2030-01-07',at=Date.parse(D+'T08:00:00Z'),JPG='data:image/jpeg;base64,/9j/AAAA';
const packet=(x={})=>({version:3,days:[D],exp:Date.parse('2030-01-08T11:00:00Z'),on:{[D]:["f1"]},photos:{},state:{tidel_Pl:JSON.stringify([{id:'f1',n:'CANARI',a:'1 rue Fictive',h:'8h',soins:'Soin fictif'}])},...x});
const planning={n:'Camille',c:'#e0457b',days:[D]};
const url='https://exemple.test/tournee-lecture.html',bare=x=>({...packet(),...x});
test('lien : un seul code pour tous les envois, illisible sans lui, reconnu dans un message entier, coupure détectée',async()=>{
 const code=makeCode(),k=await readerKey(code),{refs,all}=await photoRefs({f1:[JPG,JPG]});assert.equal(refs.f1.length,1);
 const link=asLink(await makeUpdate(k,{packet:bare(),planning,refs,carry:all,at}),url);assert.ok(!/CANARI|Camille/.test(link)&&link.startsWith(url+'#m1.'));
 const phone=await readerKey(code.toLowerCase().replaceAll('-',' ')),u=await openUpdate(phone,readBox('Tournée mise à jour. Touche le lien :\n'+link+'\nBonne journée'),{now:at});
 assert.equal(u.planning.n,'Camille');assert.deepEqual(Object.values(u.carry),[JPG]);assert.throws(()=>readBox(link.slice(0,-9)),/coupé en route/);assert.throws(()=>readBox('bonjour'),/pas une mise à jour/);
 await assert.rejects(openUpdate(await readerKey(makeCode()),readBox(link),{now:at}),/ne correspond pas/);
 assert.deepEqual((await openUpdate(phone,readBox(asFile(await makeUpdate(k,{packet:bare(),planning,refs,carry:all,at}))),{now:at})).refs,refs);
 const kept=await openUpdate(phone,await keepText(phone,u),{now:at});assert.deepEqual(kept.refs,refs);assert.deepEqual(kept.carry,{});assert.equal(await readPhoto(phone,await keepPhoto(phone,JPG)),JPG);
});
test('envoi plus ancien, période finie, patient ou photo hors périmètre refusés',async()=>{
 const k=await readerKey(makeCode()),a=await makeUpdate(k,{packet:bare(),planning,at});
 await assert.rejects(openUpdate(k,a,{now:at,newerThan:at+1}),/plus ancien/);await assert.rejects(openUpdate(k,a,{now:at+3*864e5}),/terminée/);
 await assert.rejects(makeUpdate(k,{packet:bare({on:{[D]:[]}}),planning,at}),/Fiche sans passage/);
 const {refs,all}=await photoRefs({autre:[JPG]});await assert.rejects(makeUpdate(k,{packet:bare(),planning,refs,at}).then(b=>openUpdate(k,b,{now:at})),/Photos illisibles/);
 await assert.rejects(makeUpdate(k,{packet:bare(),planning,carry:all,at}).then(b=>openUpdate(k,b,{now:at})),/Photo illisible/);await assert.rejects(readerKey('AAAA'),/incomplet/);
});
test('30 fiches bien remplies tiennent dans un lien',async()=>{
 const mots='pansement injection surveillance glycémie digicode portail gauche interphone escalier traitement matin soir allergie médecin pharmacie clé boîte chien étage'.split(' '),txt=(n,g)=>Array.from({length:n},(_,i)=>mots[(i*7+g*13+i*i*g)%mots.length]).join(' ');
 const L=Array.from({length:30},(_,i)=>({id:'f'+i,n:'FICTIF '+i,a:i+' rue Imaginaire',h:(7+i%9)+'h'+(10+i),soins:txt(25,i),acces:txt(20,i+3),atcd:txt(40,i+5),hab:txt(20,i+9),tel:['06000000'+(10+i)]}));
 const link=asLink(await makeUpdate(await readerKey(makeCode()),{packet:bare({on:{[D]:L.map(p=>p.id)},state:{tidel_Pl:JSON.stringify(L)}}),planning,at}),url);console.log('longueur du lien, 30 fiches :',link.length);assert.ok(link.length<MAX_LINK);
});
test('jours travaillés : seulement ceux de la personne, 14 jours au plus',()=>{
 const plan={'2030-01-06':['b'],[D]:['b'],'2030-01-08':['a'],'2030-01-10':['a','b'],'2030-01-20':['b'],'2030-01-21':['b']};
 assert.deepEqual(workedDays(plan,'b',D),[D,'2030-01-10','2030-01-20']);
});
test('le code de lecture ne part jamais dans la Tournée à deux',async()=>{const C=await import('../big-cthu-beta/tournee-partage-core.js');assert.equal(C.isShared('tidel_lecture_v1'),false);assert.equal(C.isShared('tidel_pn_p1'),true)});
test('code court de 12 signes, lien de liaison, anciens codes de 20 signes acceptés',async()=>{
 const code=makeCode();assert.match(code,/^[0-9A-Z]{4}(-[0-9A-Z]{4}){2}$/);const l=pairLink(code,url);assert.equal(readPair(new URL(l).hash),readCode(code));assert.equal(readPair(new URL(l).hash.slice(0,-1)),null);
 const c=readCode(code),bad=c.slice(0,5)+(c[5]==='A'?'B':'A')+c.slice(6);assert.equal(readCode(bad),null);
 const {makeCode:long}=await import('../big-cthu-beta/tournee-partage-lien.js'),old=long(),k=await readerKey(old);assert.equal((await openUpdate(await readerKey(old.toLowerCase()),await makeUpdate(k,{packet:bare(),planning,at}),{now:at})).planning.n,'Camille');
});
