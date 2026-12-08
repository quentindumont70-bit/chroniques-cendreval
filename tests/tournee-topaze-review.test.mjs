import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

function pickFn(h,name){
 const start=h.search(new RegExp('^function '+name+'\\(', 'm'));
 if(start<0)throw Error(name);
 const first=h.indexOf('\n',start);
 if(h.slice(start,first).trimEnd().endsWith('}'))return h.slice(start,first);
 const end=h.indexOf('\n}',first);
 if(end<0)throw Error(name);
 return h.slice(start,end+2);
}

function suite(h,test,assert){
 const names=['mkPer','absDone','absPut','absTogD','absRange','absList','absReviewRows','absTodo','absView','absTodoLabel','absLabel','absText','absBlock','absBanner','goAbs','reconRows','reconBlock','reconDownload','endBlock'];
 const context=()=>new Function(`
 const TODAY="2026-12-08",future="2026-12-09",recent="2026-12-07",old="2026-08-03",day=TODAY,PER=[recent,TODAY,future];
 const P=[{id:"revu",n:"Patient fictif revu"},{id:"mixte",n:"Cas fictif mixte"},{id:"abs",n:"Patient fictif ; \\"test\\""},{id:"manque",n:"Test passage non validé"}];
 let routine=false,AB="todo",ABW=null,ABM="2026-12",tab="tour",writes=0,display=0,focus=0,scroll=0,csv=null;
 const db=new Map([["abs_"+recent,["revu","abs"]],["abs_"+TODAY,["mixte"]],["abs_"+future,["abs"]],["abs_"+old,["abs"]],["done_"+TODAY,["mixte"]],["pb",[{k:"abs-"+recent+"-revu",done:true},{k:"abs-"+TODAY+"-mixte",done:true}]]]);
 const st={get:(k,d)=>db.has(k)?db.get(k):d,set:(k,v)=>{writes++;db.set(k,v)}};
 const DT=d=>new Date(d+"T12:00:00"),addD=(d,n)=>{let x=DT(d);x.setDate(x.getDate()+n);return x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0")};
 const short=d=>d,moLabel=x=>x,wk=d=>Array.from({length:7},(_,i)=>addD(d,i-2));
 const esc=v=>String(v).replaceAll("&","&amp;").replaceAll('"',"&quot;").replaceAll("<","&lt;").replaceAll(">","&gt;");
 const pbGet=()=>st.get("pb",[]),absSet=d=>st.get("abs_"+d,[]),doneSet=()=>["mixte"],ROUT=()=>routine,nowMin=()=>720,oDue=()=>[],endList=()=>[],IC={chk:""},seen=d=>st.get("done_"+d,[]);
 const list=d=>d===TODAY?[P[3],P[1]]:[];
 const render=()=>{display++},toast=()=>{},dlFile=(file,c,mime)=>{csv={file,c,mime}};
 const document={querySelectorAll:()=>[],getElementById:id=>id==="absr-title"?{focus:()=>{focus++}}:{scrollIntoView:()=>{scroll++}}},window={scrollTo(){}};
 const setTimeout=fn=>fn();
 ${names.map(n=>pickFn(h,n)).join('\n')}
 return code=>eval(code);
 `)();
 test("Le récapitulatif et le badge excluent déjà vérifié, futur et hors fenêtre; gardent le conflit",()=>{
  const run=context();
  assert.equal(run("absTodo()"),2);
  assert.equal(run("absView().R.length"),2);
  for(const entry of ["absBanner()","endBlock([P[1]])","reconBlock()"])assert.match(run(entry),/2 absences à vérifier avant facturation/);
  assert.match(run("absBlock()"),/À corriger dans Tournée/);
  assert.doesNotMatch(run("absBlock()"),/Patient fictif revu|2026-12-09|2026-08-03|Tout marquer/);
  assert.match(run("absBlock()"),/Patient fictif ; &quot;test&quot;/);
 });
 test("Contrôle manuel réversible, sans écriture sur un conflit ou une date future",()=>{
  const run=context();
  run("absTogD(TODAY,'mixte');absTogD(future,'abs');absTogD(recent,'introuvable')");
  assert.equal(run("writes"),0);
  run("absTogD(recent,'abs')");
  assert.equal(run("writes"),1);
  assert.equal(run("absTodo()"),1);
  assert.equal(run("absDone(recent,'abs')"),true);
  run("absTogD(recent,'abs')");
  assert.equal(run("absTodo()"),2);
  assert.equal(run("absSet(recent).includes('abs')"),true);
 });
 test("Semaine affiche une absence future sans la présenter comme à pointer",()=>{
  const ui=context()("AB='sem';absBlock()");
  assert.match(ui,/2026-12-09 · À venir/);
  assert.doesNotMatch(ui,/data-day="2026-12-09"/);
  assert.match(ui,/2 à vérifier/);
 });
 test("Le raccourci sélectionne À traiter et ouvre le panneau Transmissions",()=>{
  const run=context();
  run("AB='sem';goAbs()");
  assert.equal(run("tab"),"notes");
  assert.equal(run("AB"),"todo");
  assert.equal(run("display+focus+scroll"),3);
  assert.match(h,/\$\{end\?"":absBanner\(\)\}/);
 });
 test("Le mode routine n’affiche pas de passages non validés et conserve les absences",()=>{
  const run=context();
  assert.equal(run("reconRows().length"),3);
  assert.match(run("reconBlock()"),/1 passage non validé/);
  run("routine=true");
  assert.equal(run("reconRows().length"),2);
  assert.doesNotMatch(run("reconBlock()"),/passage non validé/);
 });
 test("Le CSV existant reste volontaire et conserve guillemets et séparateurs",()=>{
  const run=context();
  assert.equal(run("csv"),null);
  run("reconDownload()");
  assert.match(run("csv.c"),/"Patient fictif ; ""test"""/);
  assert.match(run("csv.c"),/^date;patient;action\n/);
  assert.equal(run("writes"),0);
 });
}

suite(readFileSync(new URL('../big-cthu-beta/tournee-complete.html',import.meta.url),'utf8'),test,assert);
