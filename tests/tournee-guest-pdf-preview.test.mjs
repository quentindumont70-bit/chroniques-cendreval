import {createHash} from "node:crypto";
import test from "node:test";
import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
import * as link from "../big-cthu-beta/tournee-passation-link.js";
const day="2026-12-14", records=[{a:day,z:day,qui:"Julie"}], REMPS=records, RSEL=0, CFG={ref:null};
let secureBooted=true,secureKey={},secureConflictDetected=false,secureGen=0, dates=[day];
let remLinkDays=()=>dates; const photosOf=()=>[], EXTRA={}, tqEnsureLocalPhotos=async()=>false, tqWeeks=()=>{}, tourCommandReadRules=()=>{}, cyk=()=>"";
// Passation utilise maintenant sa propre lecture fraîche, saine et vide sur ces fixtures.
let remGuestReadLocalPhotos=async()=>({etat:"ok",map:new Map(),inscrites:0,lisibles:0,illisibles:0});
const P=[{id:"fic-a",n:"Patiente fictive",a:"Rue fictive",h:"7h",acces:"ACCÈS FICTIF",soins:"Soin",tel:["0600000000"],all:"Allergie fictive",cot:"SECRET-COTATION"},{id:"fic-b",n:"HORS PÉRIODE",a:"",h:"8h"}];
let calls=[];
let list=d=>(calls.push(d),[P[0]]);
const vault={tidel_Pl:JSON.stringify(P),"tidel_pn_fic-a":'"note fictive"',"tidel_pn_fic-b":'"SECRET"',"tidel_ard_fic-a":'[{"t":"SECRET-ARDOISE"}]',["tidel_fac_"+day]:'{"x":"SECRET-FAC"}',["tidel_hx_"+day]:'{"fic-a":"7h15"}',tidel_pb:'[{"t":"SECRET"}]',tidel_ordos:JSON.stringify([{pid:"fic-a",fin:day},{pid:"fic-b",fin:day,t:"SECRET"},{pid:"fic-a",done:true,t:"SECRET-FINIE"}])};
const TOUR_STORE={keys:()=>Object.keys(vault),getItem:k=>vault[k]??null};
const st={get:(k,d)=>{const v=vault["tidel_"+k];return v==null?d:JSON.parse(v)}};
const DT=iso=>new Date(iso+"T12:00Z");
const location={href:"https://exemple.test/big-cthu-beta/tournee-complete.html#ancien"};
let copied="";const navigator={clipboard:{writeText:async t=>{copied=t}}};
const toast=()=>{};
const remGuestNormalizePhoto=async file=>{if(file.type!=="image/jpeg")throw Error("format");return "data:image/jpeg;base64,/9j/AAAA"};
class N{
 constructor(tag){this.tag=tag;this.textContent="";this.nodes=[];this.style={};this.handlers={};this.isConnected=true;this.classList={add(){}};this.value=""}
 append(...nodes){this.nodes.push(...nodes)}
 prepend(...nodes){this.nodes.unshift(...nodes)}
 replaceChildren(...children){this.textContent="";this.nodes=children}
 setAttribute(){}
 focus(){}
 select(){}
 addEventListener(type,fn){this.handlers[type]=fn}
}
const pane=new N("section"),nodes={"rem-guest-content":pane,"rem-preview-title":new N("h3"),pki:new N("div"),pk:new N("div")};
const document={createElement:t=>new N(t),createTextNode:t=>t,getElementById:id=>nodes[id]};
const flatten=x=>[x,...(x.nodes||[]).flatMap(flatten)];
const importPassationLink=async()=>({...link,shrinkDataUrl:async u=>u});
let capturedDossier=null;
const importPassationFileUi=async()=>({mountPassationFileExport(_host,props){capturedDossier=props}});
const source=readFileSync(new URL("../big-cthu-beta/tournee-complete.html",import.meta.url),"utf8");
const start=source.indexOf("async function remGuestCompletePdfOpen(selection=null)");
const end=source.indexOf("function remStat(r)",start);
assert(start>=0&&end>start,"le vrai bouton utilise ce gestionnaire");
const remGuestActualOpen=eval("("+source.slice(start,end).trim()+")");
const TQ_SHARE_TX_KEY="tidel_share_transmissions_v1";
const txCode=source.slice(source.indexOf("function tqShareTxDay("),source.indexOf("async function tqShareTxCommit("));
const tx=eval("(()=>{"+txCode+";return {tqShareTxRead,tqShareTxScope,tqShareTxProject}})()");
const {tqShareTxRead,tqShareTxScope,tqShareTxProject}=tx;
let reviewProps=null;
const tqShareTxBusy=false;
const tqShareTxMount=async(_host,props)=>{reviewProps=props;return {dirty:()=>false}};
const remGuestPreviewOpen=selection=>remGuestActualOpen(selection??null,true);
test("révision obligatoire puis préparation explicite : paquet complet prêt, pas de nouveau t3",async()=>{
 capturedDossier=null;reviewProps=null;calls=[];await remGuestActualOpen();assert.deepEqual(calls,[day]);assert.ok(reviewProps);assert.equal(capturedDossier,null);
 calls=[];await remGuestPreviewOpen();assert.deepEqual(calls,[day]);
 const all=flatten(pane);assert.match(all.find(x=>x.tag==='p').textContent,/lecture seule : 1 patient/);
 assert(!all.some(x=>x.tag==='textarea'));assert(capturedDossier);const g=link.checkPassation(capturedDossier.packet);
 assert.deepEqual(JSON.parse(g.state.tidel_Pl).map(p=>p.id),['fic-a']);assert(!JSON.stringify(g).includes('SECRET'));
 assert.equal(capturedDossier.partial,false);
});
test("verrouillage, conflit ou période trop longue : aucun passage lu",async()=>{
 calls=[];dates=null;await remGuestPreviewOpen();assert.deepEqual(calls,[]);
 dates=[day];secureConflictDetected=true;await remGuestPreviewOpen();assert.deepEqual(calls,[]);
 secureConflictDetected=false;
});

test("la normalisation refuse SVG et gros fichiers avant décodage",async()=>{
 const part=source.slice(source.indexOf("async function remGuestNormalizePhoto"), source.indexOf("// Lien remplaçant : un appui")).trim();
 const norm=eval("("+part+")");
 await assert.rejects(norm({type:"image/svg+xml",size:500}),/JPEG ou WebP/);
 await assert.rejects(norm({type:"image/jpeg",size:4000001}),/4 Mo/);
});
test("photo réencodée localement et URL temporaire révoquée",async()=>{
 const part=source.slice(source.indexOf("async function remGuestNormalizePhoto"), source.indexOf("// Lien remplaçant : un appui")).trim();
 const revoked=[], draw=[];
 const urlApi={createObjectURL:()=>"blob:fixture",revokeObjectURL:u=>revoked.push(u)};
 class FakeImage{naturalWidth=2400;naturalHeight=1200;async decode(){}}
 const canvas={getContext:()=>({fillRect(){},drawImage:(...a)=>draw.push(a.slice(1))}),toDataURL:mime=>(assert.equal(mime,"image/jpeg"),"data:image/jpeg;base64,AAAA")};
 const norm=new Function("URL","Image","document","return ("+part+")")(urlApi,FakeImage,{createElement:t=>(assert.equal(t,"canvas"),canvas)});
 assert.equal(await norm({type:"image/png",size:500}),"data:image/jpeg;base64,AAAA");
 assert.deepEqual(draw,[[0,0,1200,600]]);assert.deepEqual(revoked,["blob:fixture"]);
});


test("passation : nouveau passage matinal, horaires datés, ex æquo stables et ancien lien en lecture seule",async()=>{
 const later="2026-12-15",oldP=P.slice(),oldList=list,oldVault={...vault},oldDates=dates;
 try{
  const late={id:"fic-tard",n:"Tardif fictif",a:"Adresse fictive 1",h:"10h",routeFirst:true,soins:"Fictif"};
  const firstTie={id:"fic-bbb",n:"Ex aequo B fictif",a:"Adresse fictive 2",h:"8h00",soins:"Fictif"};
  const secondTie={id:"fic-aaa",n:"Ex aequo A fictif",a:"Adresse fictive 3",h:"8:00",soins:"Fictif"};
  const unknown={id:"fic-sans",n:"Sans heure fictif",a:"Adresse fictive 4",h:"à déterminer",soins:"Fictif"};
  const invalid={id:"fic-inval",n:"Horaire illisible fictif",a:"Adresse fictive 5",h:"99h99",soins:"Fictif"};
  const morning={id:"fic-nouv",n:"Nouveau fictif",a:"Adresse fictive 6",h:"6h45, puis 9h-10h",soins:"Fictif"};
  const outside={id:"fic-hors",n:"Hors période fictif",a:"Adresse fictive 7",h:"5h",soins:"HORS_FICTIF"};
  P.splice(0,P.length,late,secondTie,firstTie,unknown,invalid,morning,outside);
  dates=[day,later];vault.tidel_Pl=JSON.stringify(P);
  vault["tidel_ord_"+day]=JSON.stringify([firstTie.id,secondTie.id,unknown.id,invalid.id,late.id]); // nouvelle fiche absente de l'ordre stocké
  vault["tidel_ord_"+later]=JSON.stringify([firstTie.id,secondTie.id,unknown.id,invalid.id,late.id]);
  vault["tidel_hx_"+day]=JSON.stringify({});vault["tidel_hx_"+later]=JSON.stringify({[late.id]:"6:30",[morning.id]:"11h15"});
  vault.tidel_ordos="[]";
  const code=source.slice(source.indexOf("function list(d){"),source.indexOf("function doneSet(){"));
  const hxGet=d=>st.get("hx_"+d,{}),dkey=d=>d,onDate=p=>p!==outside;
  const window={}; const actual=eval("("+code.trim()+")"); list=actual;
  const ids=x=>x.map(p=>p.id),local=[late.id,firstTie.id,secondTie.id,unknown.id,invalid.id,morning.id];
  const mon=[morning.id,firstTie.id,secondTie.id,late.id,unknown.id,invalid.id],tue=[late.id,firstTie.id,secondTie.id,morning.id,unknown.id,invalid.id];
  assert.deepEqual(ids(list(day)),local,"ordre manuel et pin titulaire inchangés");
  assert.deepEqual(ids(list(day,true)),mon);assert.deepEqual(ids(list(later,true)),tue);
  const before=JSON.stringify({P,vault});
  const remPreviewDays=()=>dates,absSet=()=>[];
  const preview=eval("("+source.slice(source.indexOf("function remPreviewRows(r){"),source.indexOf("function remPreviewMarkup(days){")).trim()+")")({});
  assert.deepEqual(preview[0].rows.map(x=>x.name),mon.map(id=>P.find(p=>p.id===id).n));
  assert.equal(preview[1].rows[0].time,"6:30");assert.equal(preview[1].rows[3].time,"11h15");
  pane.replaceChildren();capturedDossier=null;await remGuestPreviewOpen();assert.ok(capturedDossier);
  const packet=link.checkPassation(capturedDossier.packet);
  assert.deepEqual(packet.on[day],mon);assert.deepEqual(packet.on[later],tue);
  assert.deepEqual(JSON.parse(packet.state["tidel_ord_"+day]),mon);assert.deepEqual(JSON.parse(packet.state["tidel_ord_"+later]),tue);
  assert.deepEqual(JSON.parse(packet.state["tidel_hx_"+later]),{[late.id]:"6:30",[morning.id]:"11h15"});
  assert(!JSON.stringify(packet).includes("HORS_FICTIF"));assert.equal(JSON.stringify({P,vault}),before,"aucune écriture titulaire");
  assert.deepEqual(ids(list(day)),local);
  // Paquet signé ancien : liste on non chronologique et ancien ord_ différent ; signature intacte, aucun nouveau chiffrement nécessaire.
  const legacy={version:3,days:packet.days,exp:packet.exp,on:{...packet.on,[day]:local},photos:{},state:{...packet.state,["tidel_ord_"+day]:JSON.stringify([secondTie.id,firstTie.id,late.id])}};
  const frag=await link.sealPassation(legacy);const received=await link.openPassation(frag,{now:Date.parse("2026-12-13T10:00:00Z")});
  const signedBefore=JSON.stringify(received),guestRows=JSON.parse(received.state.tidel_Pl);
  // Evaluate the source guest list with the real opened state rather than a holder list.
  const guestList=new Function("P","window","hxGet","st","dkey","onDate","return ("+code.trim()+")")(guestRows,{TOURNEE_GUEST:{on:Object.fromEntries(Object.entries(received.on).map(([d,ids])=>[d,new Set(ids)]))}},d=>JSON.parse(received.state["tidel_hx_"+d]||"{}"),{get(){throw Error("ne pas relire l'ordre titulaire")}},d=>d,()=>{throw Error("calendrier signé uniquement")});
  assert.deepEqual(ids(guestList(day)),mon);assert.deepEqual(ids(guestList(later)),tue);assert.deepEqual(ids(guestList("2026-12-16")),[]);
  assert.equal(JSON.stringify(received),signedBefore);assert.deepEqual(received.on[day],local);assert.equal(JSON.stringify({P,vault}),before);
 }finally{P.splice(0,P.length,...oldP);list=oldList;dates=oldDates;for(const k of Object.keys(vault))delete vault[k];Object.assign(vault,oldVault)}
});

test("capture récente déjà enregistrée : vraie création inclut automatiquement les photos d’accès et les rattache à la fiche, dossier exact",async()=>{
 const savedRead=remGuestReadLocalPhotos,local1="data:image/jpeg;base64,/9j/AAAA",local2="data:image/jpeg;base64,/9j/AAAB",access="data:image/jpeg;base64,/9j/AAAC",medical="data:image/jpeg;base64,/9j/AAAD",outside="data:image/jpeg;base64,/9j/AAAE";
 const inspect=()=>({etat:"ok",map:new Map([["fic-a",[local1,local2]],["fic-b",[outside]]]),inscrites:2,lisibles:2,illisibles:0,nonProuvees:0});
 try{
  remGuestReadLocalPhotos=async (patients)=>{assert.deepEqual(patients.map(p=>p.id),["fic-a"]);return inspect()};
  EXTRA["fic-a"]=[{ok:true,c:"acces",u:access,at:1},{ok:true,c:"soin",u:medical,at:2},{ok:true,c:"doc",u:medical,at:3}];EXTRA["fic-b"]=[{ok:true,u:outside,at:2}];
  pane.replaceChildren();await remGuestPreviewOpen();
  assert(capturedDossier);
  const g=link.checkPassation(capturedDossier.packet);
  assert.deepEqual(g.photos,{"fic-a":[local1,local2,access]});assert.deepEqual(capturedDossier.packet.photos,g.photos);assert.equal(capturedDossier.partial,false);
  assert(!JSON.stringify(g).includes(medical));assert(!JSON.stringify(g).includes(outside));
  // Nouveau passage de l’inventaire : pas besoin de resélectionner la photo.
  const next="data:image/jpeg;base64,/9j/AAAF";
  remGuestReadLocalPhotos=async()=>({...inspect(),map:new Map([["fic-a",[local1,local2,next]]]),inscrites:3,lisibles:3});
  pane.replaceChildren();await remGuestPreviewOpen();assert(capturedDossier);
  assert.deepEqual(link.checkPassation(capturedDossier.packet).photos,{"fic-a":[local1,local2,next,access]});
  assert.deepEqual(capturedDossier.packet.photos,{"fic-a":[local1,local2,next,access]});
  assert.deepEqual(g.photos,{"fic-a":[local1,local2,access]},"ancien paquet demeure un instantané");
 }finally{remGuestReadLocalPhotos=savedRead;delete EXTRA["fic-a"];delete EXTRA["fic-b"]}
});
test("photo sans association et inventaire changeant : arrêt complet, aucun document partiel",async()=>{
 const saved=remGuestReadLocalPhotos,photo="data:image/jpeg;base64,/9j/AAAA";
 try{remGuestReadLocalPhotos=async()=>({etat:"illisible",map:new Map([["fic-a",[photo]]]),inscrites:2,lisibles:1,illisibles:0,nonProuvees:1});pane.replaceChildren();capturedDossier=null;await remGuestPreviewOpen();assert.equal(capturedDossier,null);assert.match(pane.textContent,/Inventaire incomplet/);
 let calls=0;remGuestReadLocalPhotos=async()=>({etat:"ok",map:new Map([["fic-a",calls++?[photo]:[]]]),inscrites:1,lisibles:1,illisibles:0,nonProuvees:0});pane.replaceChildren();capturedDossier=null;await remGuestPreviewOpen();assert.equal(capturedDossier,null);assert.match(pane.textContent,/photos ont changé/);
 }finally{remGuestReadLocalPhotos=saved}
});

test("legacy reader/generator source retained; PDF first, link kept",()=>{const a=source.indexOf("async function remGuestPreviewOpen()"),b=source.indexOf("function importPassationLink()",a);assert.equal(createHash("sha256").update(source.slice(a,b)).digest("hex"),"5317e0533fa311f67e2267c0336997d638a35a87655ed21bf0242f2e22b6a592");assert(source.includes('onclick="remGuestPreviewOpen()">🔗 Générer un lien remplaçant'));assert(source.includes('onclick="remGuestCompletePdfOpen()">📄 Générer le PDF remplaçant'));assert(source.includes('Période de 1 à 14 jours'));});

test("same-day and 2–3 day PDF subset, exact passage bounds, period unchanged; invalid and >14 refused",async()=>{
 const prev=remLinkDays,oldRecord=records[0],oldList=list;const iso=d=>d.toISOString().slice(0,10),addD=(d,n)=>iso(new Date(DT(d).valueOf()+n*86400000)),mkPer=(a,z)=>{const arr=[];for(let d=a;d<=z;d=addD(d,1))arr.push(d);return arr};
 const start=source.indexOf('function remLinkDays(r){'),end=source.indexOf('let remGuestPhotoBackend',start);remLinkDays=eval('('+source.slice(start,end).trim()+')');
 const from='2026-12-14',to='2026-12-20';records[0]={a:from,z:to,qui:'Julie'};list=d=>d==='2026-12-16'?[P[0],P[1]]:[P[0]];
 const before=JSON.stringify(records);try{
 assert.deepEqual(remLinkDays({a:from,z:from}),[from]);assert.equal(remLinkDays({a:from,z:'2026-12-27'}).length,14);assert.equal(remLinkDays({a:from,z:'2026-12-28'}),null);assert.equal(remLinkDays({a:'2026-12-32',z:'2026-12-32'}),null);
 for(const range of [{a:from,z:from},{a:from,z:'2026-12-15'},{a:from,z:'2026-12-16'}]){pane.replaceChildren();capturedDossier=null;await remGuestPreviewOpen(range);assert(capturedDossier);const p=link.checkPassation(capturedDossier.packet);assert.deepEqual(p.days,mkPer(range.a,range.z));assert.deepEqual(Object.keys(p.on),p.days);assert.equal(JSON.stringify(p).includes('HORS PÉRIODE'),range.z==='2026-12-16');assert.equal(JSON.stringify(records),before);}
 pane.replaceChildren();capturedDossier=null;await remGuestPreviewOpen({a:'2026-12-13',z:from});assert.equal(capturedDossier,null);assert.match(pane.textContent,/compris dans ce remplacement/);
 pane.replaceChildren();capturedDossier=null;await remGuestPreviewOpen({a:from,z:'2026-12-30'});assert.equal(capturedDossier,null);assert.equal(JSON.stringify(records),before);
 }finally{remLinkDays=prev;records[0]=oldRecord;list=oldList}
});

test('new photos accumulate in same encrypted vault; reopening and PDF export never overwrite source',async()=>{
 const {memoryBackend,PHOTO_DB}=await import('../big-cthu-beta/tournee-photo-store.js');const {makeVerifiedPhotoRecord,listVerifiedLocalPhotos}=await import('../big-cthu-beta/tournee-photo-identity.mjs');const {makePassationPdf}=await import('../big-cthu-beta/tournee-passation-pdf.mjs');
 assert.equal(PHOTO_DB,'bigcthu_tournee_photos_v1');const backend=memoryBackend(),key=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);const p={id:'fic-alpha',n:'ALPHA FICTIF',a:'Adresse fictive',h:'7h',soins:'Test'};const now=Date.parse('2026-12-30T06:00:00Z');
 const image=name=>'data:image/jpeg;base64,'+readFileSync(new URL('../fixtures/'+name,import.meta.url)).toString('base64');
 const add=async(id,url)=>backend.put(p.id+'\0'+id,await makeVerifiedPhotoRecord({cryptoKey:key,patient:p,id,at:now,url}));
 await add('a1',image('a1.jpg'));const old=await backend.get(p.id+'\0a1');await add('a2',image('a2.jpg'));assert.deepEqual(await backend.get(p.id+'\0a1'),old);
 // Reopened backend facade reads the same persisted records, as the same origin/db/key must do.
 const reopened={keys:backend.keys,get:backend.get};const found=await listVerifiedLocalPhotos(reopened,key,p);assert.equal(found.counts.total,2);assert.equal(found.counts.verified,2);const before=await Promise.all((await backend.keys('')).map(async id=>[id,await backend.get(id)]));
 const d='2026-12-30',packet={version:3,days:[d],exp:link.defaultExpiry(d),on:{[d]:[p.id]},state:{tidel_Pl:JSON.stringify([p])},photos:{[p.id]:found.photos.map(x=>x.url)}};const pdf=makePassationPdf(packet,{now});assert.equal(pdf.photos,2);assert.deepEqual(await Promise.all((await backend.keys('')).map(async id=>[id,await backend.get(id)])),before);
 const sw=readFileSync(new URL('../big-cthu-beta/sw.js',import.meta.url),'utf8');const ctl=readFileSync(new URL('../big-cthu-beta/tournee-controle-iphone.html',import.meta.url),'utf8');const swVersion=sw.match(/const CACHE='(big-cthu-public-v2-v\d+)'/);const ctlVersion=ctl.match(/const CACHE_NAME='(big-cthu-public-v2-v\d+)'/);assert.ok(swVersion&&ctlVersion);assert.equal(swVersion[1],ctlVersion[1]);assert.doesNotMatch(sw,/indexedDB|deleteDatabase|localStorage|Clear-Site-Data/);assert.match(sw,/k\.startsWith\('big-cthu-public-v2-'\)&&k!==CACHE/);
});
