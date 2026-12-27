import test from "node:test";
import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
import * as link from "../big-cthu-beta/tournee-passation-link.js";
const day="2026-12-14", records=[{a:day,z:day,qui:"Julie"}], REMPS=records, RSEL=0, CFG={ref:null};
let secureBooted=true,secureKey={},secureConflictDetected=false,secureGen=0, dates=[day];
const remLinkDays=()=>dates, photosOf=()=>[], EXTRA={}, tqEnsureLocalPhotos=async()=>false, tqWeeks=()=>{}, tourCommandReadRules=()=>{}, cyk=()=>"";
// Passation utilise maintenant sa propre lecture fraîche, saine et vide sur ces fixtures.
const remGuestReadLocalPhotos=async()=>({etat:"ok",map:new Map(),inscrites:0,lisibles:0,illisibles:0});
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
const source=readFileSync(new URL("../big-cthu-beta/tournee-complete.html",import.meta.url),"utf8");
const start=source.indexOf("async function remGuestPreviewOpen()");
const end=source.indexOf("function importPassationLink()",start);
assert(start>=0&&end>start,"le vrai bouton utilise ce gestionnaire");
const remGuestPreviewOpen=eval("("+source.slice(start,end).trim()+")");
test("un appui : lien prêt avec fiches complètes, photo facultative qui recrée le lien",async()=>{
 await remGuestPreviewOpen();
 assert.deepEqual(calls,[day]);
 const all=()=>flatten(pane);
 const intro=all().find(x=>x.tag==="p");
 assert.match(intro.textContent,/^Julie verra ta Tournée du .* en lecture seule : 1 patient, fiches complètes/);
 assert(!all().some(x=>/HORS PÉRIODE/.test(x.textContent||"")));
 assert(!all().some(x=>x.tag==="button"&&x.textContent==="Créer le lien"),"pas d'étape en plus");
 const box=()=>all().find(x=>x.tag==="textarea");
 assert.match(box().value,/^https:\/\/exemple\.test\/big-cthu-beta\/tournee-complete\.html#t3\./);
 const open=v=>link.openPassation(v,{now:Date.parse("2026-12-13T10:00:00Z")});
 const g=await open(box().value);
 assert.deepEqual(Object.keys(g.state).sort(),["tidel_Pl","tidel_hx_"+day,"tidel_ord_"+day,"tidel_ordos","tidel_pn_fic-a","tidel_who"]);
 const fic=JSON.parse(g.state.tidel_Pl);
 assert.deepEqual(fic.map(p=>p.id),["fic-a"]);
 assert.deepEqual(fic[0].tel,["0600000000"]);assert.equal(fic[0].all,"Allergie fictive");assert.equal(fic[0].cot,undefined);
 assert.deepEqual(JSON.parse(g.state.tidel_ordos).map(o=>o.pid),["fic-a"]);
 assert.equal(JSON.parse(g.state.tidel_who),"Julie");
 assert(!JSON.stringify(g).includes("SECRET"));
 await all().find(x=>x.tag==="button"&&x.textContent==="Copier le lien").handlers.click();
 assert.equal(copied,box().value);
 const first=box().value;
 const picker=all().find(x=>x.tag==="input"&&x.type==="file");
 picker.files=[{type:"image/jpeg"}];await picker.handlers.change();
 for(let i=0;i<100&&(!box()||box().value===first);i++)await new Promise(r=>setTimeout(r,20));
 assert(all().some(x=>x.tag==="img"&&x.src.startsWith("data:image/jpeg")));
 assert.notEqual(box().value,first,"lien recréé avec la photo");
 assert.equal(Object.keys((await open(box().value)).photos).join(),"fic-a");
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
  pane.replaceChildren();await remGuestPreviewOpen();const box=flatten(pane).find(x=>x.tag==="textarea");assert.ok(box);
  const packet=await link.openPassation(box.value,{now:Date.parse("2026-12-13T10:00:00Z")});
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
