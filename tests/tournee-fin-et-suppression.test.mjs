import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const html=readFileSync(new URL("../big-cthu-beta/tournee-complete.html", import.meta.url),"utf8");

const cut=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i+1);assert.ok(i>=0&&j>i,"Fonctions Tournée trouvées");return html.slice(i,j).trim();};
const deletion=cut("async function edDel(b){","async function mvP(");
function fixture({accepted=false,result=true}={}){
 const log={writes:0,closes:0,errors:0};
 const confirm=()=>accepted,save=async()=>{log.writes++;if(result instanceof Error)throw result;return result;};
 const f=new Function("confirm","cfgSave","closeF","toast","let P=[{id:'a'},{id:'b'}]; const DR={id:'a'};"+deletion+";return {remove:edDel,ids:()=>P.map(p=>p.id)};");
 return {...f(confirm,save,()=>log.closes++,()=>log.errors++),log,button:{disabled:false}};
}
test("L'annulation ne retire aucune fiche et ne sauvegarde rien",async()=>{
 const x=fixture();await x.remove(x.button);assert.deepEqual(x.ids(),["a","b"]);assert.equal(x.log.writes,0);
});
test("Un refus de sauvegarde ou une exception préserve les fiches",async()=>{
 for(const error of [false,new Error("fixture")]){
  const x=fixture({accepted:true,result:error});await x.remove(x.button);
  assert.deepEqual(x.ids(),["a","b"]);assert.equal(x.log.writes,1);assert.equal(x.log.closes,0);assert.equal(x.button.disabled,false);
 }
});
test("Une confirmation retire seulement la fiche choisie, sans double sauvegarde",async()=>{
 const x=fixture({accepted:true});await Promise.all([x.remove(x.button),x.remove(x.button)]);
 assert.deepEqual(x.ids(),["b"]);assert.deepEqual(x.log,{writes:1,closes:1,errors:0});
});
test("La fin de prise en charge garde la fiche et borne les passages, même exceptionnels",()=>{
 const source=html.split("\n").find(x=>x.startsWith("function onDate("));
 const onDate=new Function("tourCommandDays","suspOf","tqOverride","DT","ALL",source+";return onDate;")(()=>null,()=>null,()=>null,s=>new Date(s+"T12:00:00Z"),[0,1,2,3,4,5,6]);
 const fixtures=[{id:"a",fin:"2026-12-01",add:["2026-12-02"]}];
 assert.equal(onDate(fixtures[0],"2026-12-01"),true);assert.equal(onDate(fixtures[0],"2026-12-02"),false);
 assert.equal(onDate(fixtures[0],"2027-01-03"),false);assert.equal(fixtures[0].id,"a");
});
