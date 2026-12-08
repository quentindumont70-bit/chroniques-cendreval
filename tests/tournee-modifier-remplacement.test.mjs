import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
async function run(source, assert){
 const part=source.slice(source.indexOf('/* Édition de la période locale'),source.indexOf('function remPreviewDays(r)'));
 const today='2026-12-09';
 const A={a:'2026-12-14',z:'2026-12-20',qui:'Test',custom:true},B={a:'2027-01-11',z:'2027-01-17',qui:'Autre'};
 const data=[A,B], saved=[], nodes={}; let raw=JSON.stringify(data), fail=false,closed=0,renders=0;
 const name=id=>nodes[id]??(nodes[id]={value:'',textContent:'',disabled:false,isConnected:true});
 const document={getElementById:name}, CFG={ref:null}, TOUR_STORE={getItem:k=>{assert.equal(k,'tidel_remps');return raw}};
 const api=new Function('document','CFG','TOUR_STORE','initial','today','save','step',`
 let REMPS=initial,RSEL=0;const TODAY=today;
 function DT(s){const [a,b,c]=s.split('-');return new Date(+a,b-1,+c)}
 function iso(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
 function addD(s,n){const d=DT(s);d.setDate(d.getDate()+n);return iso(d)}
 const tqCommitVaultKey=save,render=()=>step('render'),closePk=()=>{remEditTarget=null;step('close')},useRem=i=>RSEL=i,toast=()=>{};
 `+part+`
 return {remEditPlan, remEditSave,get:()=>REMPS,begin:()=>remEditTarget={i:0,expected:JSON.stringify(REMPS[0]),raw:TOUR_STORE.getItem('tidel_remps')}};
 `)(document,CFG,TOUR_STORE,data,today,async(k,v,o)=>{assert.equal(k,'tidel_remps');assert.equal(o,raw);if(fail)throw Error('Échec simulé');saved.push(k);raw=v;}, what=>{if(what==='close')closed++;if(what==='render')renders++;});
 const exp=JSON.stringify(A), ev={preventDefault(){}};
 assert.equal(api.remEditPlan(data,0,exp,A.a,A.z,today),data);
 const cut=api.remEditPlan(data,0,exp,A.a,A.a,today);
 assert.deepEqual(cut[0],{...A,z:A.a});assert.equal(cut[1],B);assert.equal(A.z,'2026-12-20');
 assert.throws(()=>api.remEditPlan(data,0,exp,'2027-01-06','2027-01-11',today),/chevauchent/);
 assert.throws(()=>api.remEditPlan(data,0,exp,'2027-02-29','2027-03-03',today),/dates/);
 assert.throws(()=>api.remEditPlan(data,0,exp,'2026-12-08','2026-12-11',today),/passé/);
 assert.throws(()=>api.remEditPlan(data,0,'incorrect',A.a,A.a,today),/a changé/);
 api.begin(); name('rem-edit-a').value=A.a;name('rem-edit-z').value=A.a;
 CFG.ref={};await api.remEditSave(ev);assert.equal(saved.length,0);CFG.ref=null;
 const old=raw;fail=true;await api.remEditSave(ev);assert.equal(raw,old);assert.equal(api.get(),data);assert.match(name('rem-edit-feedback').textContent,/Échec/);
 fail=false;await api.remEditSave(ev);assert.equal(saved.length,1);assert.equal(api.get()[0].z,A.a);assert.equal(closed,1);assert.equal(renders,1);assert.equal(JSON.parse(raw)[1].z,B.z);
 api.begin();name('rem-edit-a').value='2026-12-28';name('rem-edit-z').value='2027-01-03';await api.remEditSave(ev);assert.equal(api.get()[0].z,'2027-01-03');assert.equal(saved.length,2);
}

test('Modifier seulement la période de remplacement sélectionnée',async()=>run(readFileSync(new URL('../big-cthu-beta/tournee-complete.html',import.meta.url),'utf8'),assert));
