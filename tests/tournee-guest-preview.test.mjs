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
const list=d=>(calls.push(d),[P[0]]);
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
 assert.deepEqual(Object.keys(g.state).sort(),["tidel_Pl","tidel_hx_"+day,"tidel_ordos","tidel_pn_fic-a","tidel_who"]);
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
