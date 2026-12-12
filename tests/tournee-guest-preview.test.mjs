import test from "node:test";
import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
import * as core from "../big-cthu-beta/tournee-guest-day.js";
const day="2026-12-14", records=[{a:day,z:day}], REMPS=records, RSEL=0, CFG={ref:null};
let secureBooted=true,secureKey={},secureConflictDetected=false,secureGen=0, dates=[day];
const remPreviewDays=()=>dates, tqWeeks=()=>{}, tourCommandReadRules=()=>{},hxGet=()=>({p:"7h15"}),absSet=()=>["abs"];
let calls=[];
const list=d=>(calls.push(d), [{id:"p",n:"Patient fictif",a:"Rue fictive",etage:"2",h:"7h",acces:"ACCÈS FICTIF",soins:"NEVER"},{id:"abs",n:"EXCLU"}]);
const DT=iso=>new Date(iso+"T12:00Z");
const toTxt=s=>s;
const remGuestNormalizePhoto=async file=>{if(file.type!=="image/jpeg")throw Error("format");return "data:image/jpeg;base64,AAAA"};
class N{
 constructor(tag){this.tag=tag;this.textContent="";this.nodes=[];this.style={};this.handlers={};this.isConnected=true;this.classList={add(){}}}
 append(...nodes){this.nodes.push(...nodes)}
 replaceChildren(...children){this.textContent="";this.nodes=children}
 setAttribute(){}
 focus(){}
 addEventListener(type,fn){this.handlers[type]=fn}
}
const pane=new N("section"),nodes={"rem-guest-content":pane,"rem-preview-title":new N("h3"),pki:new N("div"),pk:new N("div")};
const document={createElement:t=>new N(t),createTextNode:t=>t,getElementById:id=>nodes[id]};
const flatten=x=>[x,...(x.nodes||[]).flatMap(flatten)];
let lockDuringImport=false;
const importModule=async()=>{if(lockDuringImport)secureKey=null;return core};
const source=readFileSync(new URL("../big-cthu-beta/tournee-complete.html",import.meta.url),"utf8");
const start=source.indexOf("async function remGuestPreviewOpen()");
const end=source.indexOf("function remStat(r)",start);
assert(start>=0&&end>start,"le vrai bouton utilise ce gestionnaire");
const remGuestPreviewOpen=eval("("+source.slice(start,end).trim().replace('import("./tournee-guest-day.js")','importModule()')+")");
test("parcours modal : un jour exact, fiche repliable et compte indépendant",async()=>{
 await remGuestPreviewOpen();
 assert.deepEqual(calls,[day]);
 const all=flatten(pane);
 const line=all.find(x=>x.tag==="summary");assert.equal(line.textContent,"7h15 · Patient fictif");
 assert(!all.some(x=>/EXCLU|NEVER|retard/i.test(x.textContent||"")));
 assert(all.some(x=>x.tag==="summary"&&x.textContent==="Infos d’accès"));
 assert(all.some(x=>x.textContent==="ACCÈS FICTIF"));
 const picker=all.find(x=>x.tag==="input"&&x.type==="file");
 assert(!all.some(x=>x.tag==="img"));
 picker.files=[{type:"image/jpeg"}];await picker.handlers.change();
 assert(flatten(pane).some(x=>x.tag==="img"&&x.src.startsWith("data:image/jpeg"))); 
 flatten(pane).find(x=>x.textContent==="Retirer cette photo").handlers.click();
 assert(!flatten(pane).some(x=>x.tag==="img")); 
 const box=all.find(x=>x.tag==="input"&&x.type==="checkbox"), meter=pane.nodes[2];assert.match(meter.textContent,/^0 sur 1/);
 box.checked=true;box.handlers.change();assert.match(meter.textContent,/^1 sur 1/);
 box.checked=false;box.handlers.change();assert.match(meter.textContent,/^0 sur 1/);
});
test("choix sur plusieurs jours et verrouillage pendant l'ouverture ne lisent pas les passages",async()=>{
 calls=[];dates=[day,"2026-12-15"];await remGuestPreviewOpen();assert.deepEqual(calls,[]);
 dates=[day];lockDuringImport=true;await remGuestPreviewOpen();assert.deepEqual(calls,[]);
});

test("la normalisation refuse SVG et gros fichiers avant décodage",async()=>{
 const part=source.slice(source.indexOf("async function remGuestNormalizePhoto"), source.indexOf("async function remGuestPreviewOpen")).trim();
 const norm=eval("("+part+")");
 await assert.rejects(norm({type:"image/svg+xml",size:500}),/JPEG ou WebP/);
 await assert.rejects(norm({type:"image/jpeg",size:4000001}),/4 Mo/);
});
test("photo réencodée localement et URL temporaire révoquée",async()=>{
 const part=source.slice(source.indexOf("async function remGuestNormalizePhoto"), source.indexOf("async function remGuestPreviewOpen")).trim();
 const revoked=[], draw=[];
 const urlApi={createObjectURL:()=>"blob:fixture",revokeObjectURL:u=>revoked.push(u)};
 class FakeImage{naturalWidth=2400;naturalHeight=1200;async decode(){}}
 const canvas={getContext:()=>({fillRect(){},drawImage:(...a)=>draw.push(a.slice(1))}),toDataURL:mime=>(assert.equal(mime,"image/jpeg"),"data:image/jpeg;base64,AAAA")};
 const norm=new Function("URL","Image","document","return ("+part+")")(urlApi,FakeImage,{createElement:t=>(assert.equal(t,"canvas"),canvas)});
 assert.equal(await norm({type:"image/png",size:500}),"data:image/jpeg;base64,AAAA");
 assert.deepEqual(draw,[[0,0,1200,600]]);assert.deepEqual(revoked,["blob:fixture"]);
});
