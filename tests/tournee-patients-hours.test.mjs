import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const read=n=>readFileSync(new URL('../big-cthu-beta/'+n,import.meta.url),'utf8'),html=read('tournee-complete.html');
const extract=(start,end)=>{let a=html.indexOf(start),b=html.indexOf(end,a);assert.ok(a>=0&&b>a);return html.slice(a,b)};
const d='2026-12-30',tomorrow='2026-12-31';
const fixture=()=>[
 {id:'a',n:'Zèbre FICTIF',h:'08h00',a:'69002',soins:'Test A',j:[d]},
 {id:'b',n:'Églantine FICTIVE',h:'09h30',a:'69005',soins:'Test B',j:[d,tomorrow]},
 {id:'tie',n:'Anémone FICTIVE',h:'08h00',a:'69005',soins:'Test C',j:[d]},
 {id:'unk',n:'Mimosa FICTIF',h:'—',a:'69002',soins:'Test D',j:[d]},
 {id:'abs',n:'Rose FICTIVE',h:'07h00',a:'69002',soins:'Test E',j:[d]},
 {id:'off',n:'D’Azur FICTIF',h:'06h00',a:'69002',soins:'Test F',j:[tomorrow]},
 {id:'susp',n:'Tulipe FICTIF',h:'07h00',a:'69002',soins:'Test G',j:[d],susp:[{a:d,z:d}]},
 {id:'new',n:'O’Pavot FICTIF',h:'11h00',a:'69002',soins:'Test H',j:[d],only:[d]},
];
function setup(){
 const P=fixture(),original=JSON.stringify(P),ord=['tie','a','unk','b','abs'],hours={new:'06h45 / 18h00',b:'7h15'};
 const data={'ord_2026-12-30':ord,'hx_2026-12-30':hours,'hx_2026-12-31':{off:'10h00'},'abs_2026-12-30':['abs']};
 let writes=0,renders=0;
 const ctx={P,day:d,TODAY:d,window:{},EDIT:true,q:'',flt:'all',st:{get:(k,f)=>data[k]??f,set(){writes++;throw Error('lecture seule')}},dkey:d=>d,
 onDate:(p,s)=>!ctx.suspOf(p,s)&&(p.only||p.j).includes(s),suspOf:(p,s)=>p.susp?.find(x=>x.a<=s&&s<=x.z),hxGet:s=>data['hx_'+s]||{},absSet:s=>data['abs_'+s]||[],dateFor:s=>new Date(s+'T12:00:00Z'),naisOf:()=>null,
 photosOf:()=>[],initials:()=>'-',picts:()=>'',esc:s=>String(s).replace(/[&<>"]/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[x])),rdvGet:()=>[],perDays:p=>p.j,PER:[d,tomorrow],render:()=>renders++};
 vm.runInNewContext(extract('function list(d){','function doneSet(){')+extract('let tqPatientSortMode=','function viewNotes(){')+extract('function sFold(v){','/* complétude des fiches */')+';globalThis.view={psortOf,psortSet,patList,list,tqPatientGroups,tqPatientDayProjection,tqPatientHourMinutes,sTerms,match}',ctx);
 return {ctx,V:ctx.view,data,original,writes:()=>writes,renders:()=>renders};
}
const ids=markup=>[...markup.matchAll(/data-tq-patient-id="([^"]+)"/g)].map(x=>x[1]);
test('Régression exacte : nouvel horaire 06h45 en bas de P apparaît premier, exception 07h15, égalités stables et groupes distincts',()=>{
 const H=setup();assert.equal(H.ctx.P.at(-1).id,'new');assert.equal(H.V.psortOf(),'hour');
 const markup=H.V.patList();
 assert.deepEqual(ids(markup),['new','b','tie','a','unk','abs','susp','off']);
 assert.match(markup,/06h45 \/ 18h00/);assert.match(markup,/7h15/);assert.match(markup,/Horaire à préciser · 1/);assert.match(markup,/Absents ou suspendus · 2/);assert.match(markup,/Hors tournée ce jour · 1/);
 assert.equal(JSON.stringify(H.ctx.P),H.original);assert.deepEqual(H.data['ord_2026-12-30'],['tie','a','unk','b','abs']);assert.equal(H.writes(),0);
});
test('Tri alphabétique, recherche accent/apostrophe, filtres et retour heure ne modifient aucune donnée',()=>{
 const H=setup();H.V.psortSet('az');assert.deepEqual(ids(H.V.patList()),['tie','off','b','unk','new','abs','susp','a']);
 H.ctx.q='o pavot';H.ctx.flt='l5';assert.deepEqual(ids(H.V.patList()),['new']);assert.match(H.V.patList(),/filtre temporairement ignoré/);
 H.ctx.q='eglantine';assert.deepEqual(ids(H.V.patList()),['b']);H.ctx.q='';H.ctx.flt='all';
 H.V.psortSet('manual');assert.deepEqual(ids(H.V.patList()),H.ctx.P.map(p=>p.id));assert.match(H.V.patList(),/aria-label="Monter"/);
 H.V.psortSet('hour');assert.doesNotMatch(H.V.patList(),/aria-label="Monter"/);assert.equal(ids(H.V.patList())[0],'new');assert.equal(H.writes(),0);assert.equal(JSON.stringify(H.ctx.P),H.original);
});
test('Jour différent : affiche sa propre heure et ses statuts, date visible, sans réécriture du programme',()=>{
 const H=setup();H.ctx.day=tomorrow;const markup=H.V.patList();
 assert.deepEqual(ids(markup).slice(0,2),['b','off']);assert.match(markup,/10h00/);assert.doesNotMatch(markup,/7h15/);assert.match(markup,/Aujourd’hui/);
 assert.equal(H.writes(),0);
});
test('Première heure d’une plage et formats 06h45, 6h, 06:45; inconnu/invalides traités sans invention',()=>{
 const H=setup();for(const [v,n] of [['06h45 / 18h00',405],['6h',360],['06:45–07:00',405],['24h00',Infinity],['06h99',Infinity],['—',Infinity],['fin',Infinity]])assert.equal(H.V.tqPatientHourMinutes(v),n);
});
test('V393 recharge le shell seul, contrôle diagnostic aligné et onglet Patients revient au mode horaire',()=>{
 const cache=read('sw.js').match(/const CACHE='(big-cthu-public-v2-v(\d+))'/);assert.ok(cache&&Number(cache[2])>=393);assert.equal(read('tournee-controle-iphone.html').match(/const CACHE_NAME='([^']+)'/)?.[1],cache[1]);
 assert.match(html,/if\(b\.dataset\.t==="pat"&&tab!=="pat"\)tqPatientSortMode="hour"/);
 assert.doesNotMatch(extract('function psortOf(){','function viewNotes(){'),/\bst\.set\(|localStorage|cfgSave\(/);
});
