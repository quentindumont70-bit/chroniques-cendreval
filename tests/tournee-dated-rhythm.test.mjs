import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const h=readFileSync(new URL('../big-cthu-beta/tournee-complete.html',import.meta.url),'utf8');
const fn=(name)=>{
 const start=h.search(new RegExp('^(?:async )?function '+name+'\\(', 'm'));
 assert.notEqual(start,-1,name);
 const first=h.indexOf('\n',start);
 if(h.slice(start,first).trimEnd().endsWith('}'))return h.slice(start,first);
 const end=h.indexOf('\n}',first);
 assert.ok(end>first,name);
 return h.slice(start,end+2);
};
const names=['createTourneeCommandCore','onDate','tourRhythmDate','tourRhythmCheck','tqCheckLiveRhythm','tqRhythmContext','tqPersistRhythm','tqDatedRhythmBlock','tqDatedRhythmPreview'];
const scope=()=>{
 const c=vm.createContext({});
 vm.runInContext(`
 const JN=['Dimanche','Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi'],ALL=[0,1,2,3,4,5,6];
 const p={id:'fictif',n:'Test fictif',deb:'2026-11-17',add:['2026-12-09'],rm:['2026-12-11']},P=[p];
 let curF=p.id,secureBooted=true,secureKey=true,secureConflictDetected=false,secureGen=1,writes=0,raw=null;
 const CFG={},window={},SECURE_KEY='key',secureLastWrittenRecord='coffre-fictif',
 localStorage={getItem:()=>secureLastWrittenRecord},TOUR_COMMAND_KEY='rhythm',TOUR_STORE={getItem:()=>raw},
 crypto={randomUUID:()=>('fictif-'+writes)};
 const DT=d=>new Date(d+'T12:00:00Z'),tqOverride=()=>null,suspOf=()=>false,
 addD=(d,i)=>new Date(DT(d).getTime()+i*86400000).toISOString().slice(0,10),esc=s=>s,
 tqRhythmToday=()=>'2026-12-07',tqWeeks=()=>[],render=()=>{},fiche=()=>{},toast=()=>{},
 tourCommandReadRules=()=>raw?JSON.parse(raw):tourCommandCore.initial(),
 tourCommandDays=(p,d)=>tourCommandCore.recurring(tourCommandReadRules(),p.id,d);
 async function tqCommitVaultKey(key,next,old){if(old!==raw)throw Error('Conflit');writes++;raw=next;}
 ${names.map(fn).join('\n')}
 const tourCommandCore=createTourneeCommandCore();
 function fakeForm(days,date){
  const out={},save={},cancel={},elements=Object.assign([save,cancel].map(x=>Object.assign(x,{matches:()=>true})),{rhythmFrom:{value:date}});
  const map={'[data-rhythm-status]':out,'[data-rhythm-confirm]':save,'[data-rhythm-cancel]':cancel};
  const form={elements,dataset:{},isConnected:true,querySelector:s=>map[s],querySelectorAll:()=>days.map(value=>({value}))};
  const event={preventDefault(){},currentTarget:form};
  return {out,save,cancel,event,form};
 }
 `,c);
 return code=>vm.runInContext(code,c);
};
test('Fiche : deux jours et date d’effet, aperçu sans écriture puis application',async()=>{
 const run=scope();
 assert.match(run('tqDatedRhythmBlock(p)'),/Changer le rythme à partir/);
 assert.equal(run('(tqDatedRhythmBlock(p).match(/type="checkbox"/g)||[]).length'),7);
 assert.equal(run('tqDatedRhythmBlock({...p,cyc:true})'), '');
 run("const f=fakeForm([1,5],'2026-12-07');tqDatedRhythmPreview(f.event)");
 assert.equal(run('writes'),0);
 assert.match(run('f.out.textContent'),/lundi, vendredi.*09\/12\/2026.*exceptionnels/);
 await run('f.save.onclick()');
 assert.equal(run('writes'),1);
 assert.equal(run("onDate(p,'2026-12-03')"),true);
 assert.equal(run("onDate(p,'2026-12-08')"),false);
 assert.equal(run("onDate(p,'2026-12-09')"),true);
 assert.equal(run("onDate(p,'2026-12-11')"),false);
 assert.equal(run("onDate(p,'2027-01-08')"),true);
 assert.equal(run('p.j'),undefined);
});
test('Annulation, changement de saisie, départ rétroactif ou session périmée : rien n’est écrit',async()=>{
 const run=scope();
 run("const f=fakeForm([1,5],'2026-12-07');tqDatedRhythmPreview(f.event);f.cancel.onclick()");
 assert.equal(run('f.save.hidden'),true);
 run("tqDatedRhythmPreview(f.event);f.form.oninput()");
 assert.equal(run('f.save.onclick'),null);
 run("f.form.elements.rhythmFrom.value='2026-12-06';tqDatedRhythmPreview(f.event)");
 assert.match(run('f.out.textContent'),/rétroactive/);
 run("f.form.elements.rhythmFrom.value='2026-12-07';tqDatedRhythmPreview(f.event);secureGen++");
 await run('f.save.onclick()');
 assert.match(run('f.out.textContent'),/tournée a changé/);
 assert.equal(run('writes'),0);
});
test('La commande distante reste limitée à un jour et refuse un coffre non disponible',()=>{
 const run=scope();
 assert.equal(run("String(tqRhythmContext({day:5,days:[1,5],from:'2026-12-07',live:{id:'consigne-test',day:5,from:'2026-12-07',exp:Date.now()+10000}},p.id).next.rules[0].days)"),'5');
 assert.throws(()=>run("secureKey=false;tqRhythmContext({days:[1,5],from:'2026-12-07'},p.id)"),/Ouvre le coffre local/);
});
