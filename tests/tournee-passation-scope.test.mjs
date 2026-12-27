import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../big-cthu-beta/tournee-passation-link.js';
const day='2026-12-28',days=[day,'2026-12-29'],now=Date.parse('2026-12-27'),id='fic-a',other='HORS_FICTIF',selectedLater='fic-b';
const ids=[id,selectedLater],patients=ids.map(id=>({id,n:'Fiche fictive '+id,a:'Rue fictive',h:'7h',soins:'Acte inventé'}));
const journal={
 ['tidel_ord_'+day]:JSON.stringify([other,id,selectedLater]),
 ['tidel_done_'+day]:JSON.stringify([other,id]),
 ['tidel_abs_'+day]:JSON.stringify([other,selectedLater]),
 ['tidel_hx_'+day]:JSON.stringify({[other]:'SECRET_FICTIF', [id]:'7h45'}),
 ['tidel_dt_'+day]:JSON.stringify({[other]:'SECRET_FICTIF', [selectedLater]:'8h15'}),
 ['tidel_cs_'+day]:JSON.stringify({[other]:[{at:'SECRET_FICTIF',ta:'120'}],[id]:[{at:'7h',ta:'12/8'}]}),
 ['tidel_memo_'+day]:JSON.stringify([{p:other,t:'SECRET_FICTIF'},{p:null,t:'PERSO_FICTIF'},{p:id,t:'Note de test'}])
};
const source={...journal,['tidel_hx_2026-12-30']:'{}',['tidel_fac_'+day]:'"FACTURE_FICTIVE"',tidel_pb:'[]',tidel_notes_gen:'"PRIVATE_FICTIF"','tidel_pn_HORS_FICTIF':'"SECRET_FICTIF"', 'tidel_pn_fic-a':'"Note autorisée"'};
const packet=state=>({version:3,days,exp:L.defaultExpiry(days.at(-1)),on:{[day]:[id],[days[1]]:[selectedLater]},state:{tidel_Pl:JSON.stringify(patients),tidel_ordos:'[]',...state},photos:{}});
const enc=new TextEncoder(),dec=new TextDecoder();
async function rawPayload(fragment){
 const [,key,box]=fragment.split('.');
 const bytes=L.fromB64u(box),k=await crypto.subtle.importKey('raw',L.fromB64u(key),'AES-GCM',false,['decrypt']);
 const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12),additionalData:enc.encode('TOURNEE-PASSATION-PERIODE-v3')},k,bytes.slice(12));
 return JSON.parse(dec.decode(await new Response(new Blob([plain]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()));
}
async function rawLegacy(p){
 const key=crypto.getRandomValues(new Uint8Array(32)),iv=crypto.getRandomValues(new Uint8Array(12)),k=await crypto.subtle.importKey('raw',key,'AES-GCM',false,['encrypt']);
 const plain=await new Response(new Blob([JSON.stringify(p)]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer();
 const cipher=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode('TOURNEE-PASSATION-PERIODE-v3')},k,plain));
 const box=new Uint8Array(iv.length+cipher.length);box.set(iv);box.set(cipher,iv.length);
 return 't3.'+L.b64u(key)+'.'+L.b64u(box);
}
function assertScope(state){
 const string=JSON.stringify(state);assert.doesNotMatch(string,/HORS_FICTIF|SECRET_FICTIF|PERSO_FICTIF|FACTURE_FICTIVE|PRIVATE_FICTIF/);
 const j=(k)=>JSON.parse(state['tidel_'+k+'_'+day]);
 assert.deepEqual(j('ord'),[id,selectedLater]);assert.deepEqual(j('done'),[id]);assert.deepEqual(j('abs'),[selectedLater]);
 assert.deepEqual(j('hx'),{[id]:'7h45'});assert.deepEqual(j('dt'),{[selectedLater]:'8h15'});assert.deepEqual(j('cs'),{[id]:[{at:'7h',ta:'12/8'}]});
 assert.deepEqual(j('memo'),[{p:id,t:'Note de test'}]);
}
test('pickState minimise les 7 journaux, conserve absence/ordre d’une fiche autorisée un autre jour, ne mute rien',()=>{
 const before=JSON.stringify(source);assertScope(L.pickState(source,days,ids));assert.equal(JSON.stringify(source),before);
});
test('le cryptogramme nouvellement créé ne contient aucune donnée hors sélection même déchiffré sans lecteur officiel',async()=>{
 const p=packet(journal),before=JSON.stringify(p);
 const raw=await rawPayload(await L.sealPassation(p));assertScope(raw.state);assert.equal(JSON.stringify(p),before);
 const full=await L.openPassation(await L.sealPassation(p),{now});assertScope(full.state);
});
test('ancien t3 sain et journal mixte encore lisibles; à ouverture minimise sans réexposer les données hors fiches',async()=>{
 const legacy=await rawLegacy(packet(journal));
 assert.match(JSON.stringify((await rawPayload(legacy)).state),/HORS_FICTIF/); // preuve du défaut historique dans le chiffré, impossible à révoquer.
 assertScope((await L.openPassation(legacy,{now})).state);
 const healthy=await rawLegacy(packet(L.pickState(source,days,ids)));
 assertScope((await L.openPassation(healthy,{now})).state);
});
test('formes malformées de journaux refusées lecture/écriture au lieu de transporter opaque',async()=>{
 for(const [category,bad] of [['ord','{}'],['done','[{}]'],['abs','"x"'],['hx','[]'],['dt','{"fic-a":{}}'],['cs','{"fic-a":"x"}'],['memo','{}']]){
  const key='tidel_'+category+'_'+day,p=packet({[key]:bad});
  assert.throws(()=>L.pickState({[key]:bad},days,ids),/Journal du jour invalide/);
  await assert.rejects(L.sealPassation(p),/Journal du jour invalide/);
  await assert.rejects(L.openPassation(await rawLegacy(p),{now}),/Journal du jour invalide/);
 }
 assert.equal(L.pickState({['tidel_ord_'+day]:'null'},days,ids)['tidel_ord_'+day],'null');
});
test('IDs proches, tâches et périodes : autorise vrais rappels uniquement, refuse notes par préfixe et composants ambigus',async()=>{
 const selected={...patients[0],pil:'Préparation fictive',taches:[{k:'controle',txt:'Contrôle',f:'mensuel'},{k:'semaine',txt:'Semaine',f:'hebdo'}]},
 otherPatient={...patients[1],id:'fic-a_autre',taches:[{k:'semaine',txt:'Hors',f:'hebdo'}]},
 ambiguous={...patients[1],id:'fic-a_b',taches:[{k:'c',txt:'Ambigu',f:'hebdo'}]};
 const a={...selected,taches:[...selected.taches,{k:'b_c',f:'hebdo',txt:'Ambigu'}]};
 const dateRange=['2026-12-28','2027-01-03','2027-01-04'],valid=['tidel_tk_fic-a_pil_2026W53','tidel_tk_fic-a_semaine_2027W1','tidel_tk_fic-a_controle_2026M12','tidel_tk_fic-a_controle_2027M1'];
 const invalid=['tidel_tk_fic-a_controle_2026M11','tidel_tk_fic-a_pil_2026W52','tidel_tk_fic-a_inconnu_2026W53','tidel_tk_fic-a_autre_semaine_2026W53','tidel_tk_fic-a_b_c_2026W53'];
 const exact={'tidel_pn_fic-a':'"Note"', 'tidel_rdv_fic-a':'[{"d":"2027-02-01","t":"RDV futur utile"}]', 'tidel_nais_fic-a':'"2001-01-01"'};
 const near=Object.fromEntries(['pn','rdv','nais'].map(prefix=>['tidel_'+prefix+'_fic-a_autre','"HORS_FICTIF"']));
 const source={tidel_Pl:JSON.stringify([a,otherPatient,ambiguous]),...Object.fromEntries([...valid,...invalid].map(k=>[k,'true'])),...exact,...near};
 const state=L.pickState(source,dateRange,[id]);
 assert.deepEqual(Object.keys(state).sort(),[...valid,...Object.keys(exact)].sort());assert.equal(state['tidel_rdv_fic-a'],exact['tidel_rdv_fic-a']);
 const p={version:3,days:dateRange,exp:L.defaultExpiry(dateRange.at(-1)),on:Object.fromEntries(dateRange.map(d=>[d,[id]])),state:{tidel_Pl:JSON.stringify([a]),...state,...Object.fromEntries(invalid.map(k=>[k,'true']))},photos:{}};
 const raw=await rawPayload(await L.sealPassation(p));
 assert.deepEqual(Object.keys(raw.state).filter(k=>k.startsWith('tidel_tk_')).sort(),valid.sort());
 const legacy=await L.openPassation(await rawLegacy(p),{now});assert.equal(legacy.state['tidel_rdv_fic-a'],exact['tidel_rdv_fic-a']);assert.deepEqual(Object.keys(legacy.state).filter(k=>k.startsWith('tidel_tk_')).sort(),valid.sort());
 await assert.rejects(L.sealPassation({...p,state:{...p.state,...near}}),/hors période/);
});
test('fiche sans passage et soins datés hors de la période : refus à la création et à la lecture historique',async()=>{
 const p=packet(journal);p.on={[day]:[id],[days[1]]:[id]};
 await assert.rejects(L.sealPassation(p),/Fiche sans passage/);await assert.rejects(L.openPassation(await rawLegacy(p),{now}),/Fiche sans passage/);
 const q=packet(journal);const rows=JSON.parse(q.state.tidel_Pl);rows[0].sj={'2027-01-01':'HORS_FICTIF'};q.state.tidel_Pl=JSON.stringify(rows);
 await assert.rejects(L.sealPassation(q),/Soins hors période/);await assert.rejects(L.openPassation(await rawLegacy(q),{now}),/Soins hors période/);
});
