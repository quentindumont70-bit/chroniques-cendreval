import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../big-cthu-beta/tournee-partage-core.js';
// Patients entièrement fictifs.
const S=v=>JSON.stringify(v),pat=(id,x={})=>({id,n:'Fictif '+id,a:'1 rue du Test',h:'8h',soins:'Pansement',acces:'',...x});
class Phone{
 constructor(me,state){this.me=me;this.state=state;this.meta=C.newMeta(me);this.t=1000+me;this.journal=[]}
 get(k){return JSON.parse(this.state['tidel_'+k]??'null')}
 set(k,v){this.state['tidel_'+k]=S(v)}
 patient(id,f){this.set('Pl',this.get('Pl').map(p=>p.id===id?{...p,...f}:p))}
 track(t){C.track(this.meta,this.state,{now:t??(this.t+=10)})}
 pack(){return structuredClone({rows:C.delta(this.meta,this.state),known:this.meta.seq})}
 take({rows,known}){this.track();const r=C.merge(this.meta,this.state,rows,known);this.meta=r.meta;this.state=r.state;C.confirm(this.meta,known);this.journal.push(...r.journal);
  // Rien ne doit réapparaître comme une modification locale après une fusion.
  assert.equal(C.track(structuredClone(this.meta),this.state),0,'fusion stable')}
}
// Échange direct : chacun envoie en même temps, puis on recommence jusqu'au calme.
function sync(a,b){for(let i=0;i<6;i++){a.track();b.track();const x=a.pack(),y=b.pack();b.take(x);a.take(y);if(!C.pending(a.meta)&&!C.pending(b.meta)&&i)return}assert.fail('ne converge pas')}
const canon=p=>S([...C.atomize(p.state)].filter(([k])=>!/\u0001#/.test(k)).sort(([x],[y])=>x<y?-1:1));
const same=(a,b)=>assert.equal(canon(a),canon(b));
function pair(state){const a=new Phone(0,state),b=new Phone(1,{tidel_Pl:'[]'});sync(a,b);same(a,b);return [a,b]}
const base=()=>({tidel_Pl:S([pat('p1',{acces:'A12'}),pat('p2'),pat('p3')]),tidel_theme:'"neon"','tidel_done_2026-12-30':S(['p1']),tidel_pn_p1:S('ligne 1'),tidel_ordos:S([{id:'o1',pid:'p1'}]),'tidel_ord_2026-12-30':S(['p2','p1'])});

test('premier partage : tout arrive, sauf les réglages du téléphone',()=>{
 const [a,b]=pair(base());
 assert.deepEqual(b.get('Pl'),a.get('Pl'));assert.equal(b.state.tidel_theme,undefined);assert.equal(b.state.tidel_partage_v1,undefined);
 assert.deepEqual(b.get('ord_2026-12-30'),['p2','p1']);
});
test('nouveau patient chez l’une, code changé chez l’autre : les deux se retrouvent partout',()=>{
 const [a,b]=pair(base());
 b.set('Pl',[...b.get('Pl'),pat('p9',{acces:'B77'})]);a.patient('p1',{acces:'C99'});b.patient('p1',{h:'9h30'});
 sync(a,b);same(a,b);
 assert.equal(b.get('Pl').find(p=>p.id==='p1').acces,'C99');assert.equal(a.get('Pl').find(p=>p.id==='p1').h,'9h30');assert.ok(a.get('Pl').some(p=>p.id==='p9'));
 assert.equal(a.journal.filter(x=>x.conflict).length,0);
});
test('même champ modifié des deux côtés : la plus récente gagne, l’autre est au journal',()=>{
 const [a,b]=pair(base());
 a.patient('p1',{acces:'VIEUX'});a.track(5000);b.patient('p1',{acces:'NEUF'});b.track(6000);sync(a,b);same(a,b);
 assert.equal(a.get('Pl')[0].acces,'NEUF');
 for(const x of [a,b])assert.ok(x.journal.some(j=>j.conflict&&(j.other==='"VIEUX"')),'valeur perdante conservée');
});
test('suppression simple transmise ; suppression contre modification : la fiche entière reste',()=>{
 const [a,b]=pair(base());
 a.set('Pl',a.get('Pl').filter(p=>p.id!=='p2'));sync(a,b);same(a,b);assert.ok(!b.get('Pl').some(p=>p.id==='p2'));
 a.set('Pl',a.get('Pl').filter(p=>p.id!=='p1'));b.patient('p1',{acces:'Z1'});sync(a,b);same(a,b);
 const p=a.get('Pl').find(p=>p.id==='p1');assert.equal(p.n,'Fictif p1');assert.equal(p.acces,'Z1');assert.equal(p.a,'1 rue du Test');
});
test('transmissions : les lignes des deux côtés sont gardées',()=>{
 const [a,b]=pair(base());
 a.set('pn_p1','ligne 1\nQ : RAS');b.set('pn_p1','ligne 1\nL : tension');sync(a,b);same(a,b);
 for(const l of ['ligne 1','Q : RAS','L : tension'])assert.ok(a.get('pn_p1').split('\n').includes(l));
});
test('fichier : aller simple, rejeu et désordre sans dégât',()=>{
 const [a,b]=pair(base());
 a.patient('p1',{acces:'1'});a.track();const f1=a.pack();a.patient('p1',{acces:'2'});a.track();const f2=a.pack();
 b.take(f2);b.take(f1);b.take(f2);assert.equal(b.get('Pl')[0].acces,'2');
 b.set('done_2026-12-30',['p1','p3']);b.track();a.take(b.pack());same(a,b);assert.equal(C.pending(a.meta),0);
});
test('photos : jamais supprimées parce que le stockage a disparu',()=>{
 const m=C.newMeta(0),st={tidel_Pl:'[]'};C.track(m,st,{photos:['p1\u0001x','p1\u0001y'],now:5});
 C.track(m,st,{photos:[],deletedPhotos:['p1\u0001y'],now:9});
 assert.ok(m.want['ph\u0001p1\u0001x']);assert.equal(m.atoms['ph\u0001p1\u0001y'][3],null);
 const g=C.newMeta(1),r=C.merge(g,{tidel_Pl:'[]'},[['ph\u0001p1\u0001z',7,0,1,'1']],[7,0]);
 assert.equal(r.meta.atoms['ph\u0001p1\u0001z'],undefined);C.photoStored(r.meta,'ph\u0001p1\u0001z');assert.ok(r.meta.atoms['ph\u0001p1\u0001z']);
});
test('contenu hostile : balises neutralisées, rubriques et identifiants inconnus refusés',()=>{
 const row=(p,v)=>[[p.join('\u0001'),1,0,1,v]];
 const [clean]=C.checkAtoms(row(['Pl','p','p1','n'],S('<img src=x onerror=alert(1)>Bob<br>')));
 assert.ok(!/<img/.test(clean[4])&&/<br>/.test(clean[4]));
 for(const p of [['theme','w',''],['partage_v1','w',''],['Pl','p',"x');alert(1)//",'n'],['pn_p1','zz',''],['Pl','o','__proto__']])assert.throws(()=>C.checkAtoms(row(p,'"x"')));
 assert.throws(()=>C.checkAtoms(row(['ordos','lid','o1'],S({id:"a'b"}))));
});
test('rythmes datés et semaines : deux ajouts simultanés restent valides',()=>{
 const rule=id=>({id,target:'p1',from:'2027-01-01',days:[1]}),week=pid=>({pid,week:'2026-12-28',mode:'ch',days:[1]});
 const [a,b]=pair({...base(),tidel_roster_command_rules_v1:S({version:1,rules:[rule('r0')]}),tidel_cyc_week_override_v1:S([week('p1')])});
 a.set('roster_command_rules_v1',{version:3,rules:[rule('r0'),rule('r1'),rule('r2')]});b.set('roster_command_rules_v1',{version:2,rules:[rule('r0'),rule('r3')]});
 a.set('cyc_week_override_v1',[week('p1'),week('p2')]);b.set('cyc_week_override_v1',[week('p1'),week('p3')]);sync(a,b);same(a,b);
 const r=a.get('roster_command_rules_v1');assert.equal(r.version,4);assert.equal(r.rules.length,4);assert.equal(a.get('cyc_week_override_v1').length,3);
});
test('remettre une valeur du journal',()=>{const s=C.withAtom(base(),['Pl','p','p1','acces'].join('\u0001'),S('OLD'));assert.equal(JSON.parse(s.tidel_Pl)[0].acces,'OLD');assert.equal(JSON.parse(s.tidel_Pl).length,3)});
test('effacement massif repérable avant envoi',()=>{const [a]=pair(base());a.set('Pl',[]);a.track();assert.deepEqual(C.patientDeletions(a.meta),{gone:3,live:0})});
test('hasard : 400 scénarios, toujours identiques des deux côtés',()=>{
 let seed=7;const R=n=>(seed=(seed*1103515245+12345)&0x7fffffff)%n;
 for(let run=0;run<400;run++){
  const [a,b]=pair(base());let n=0;
  for(let step=0;step<8;step++){
   for(const x of [a,b])for(let i=R(4);i--;){const P=x.get('Pl'),id=P.length?P[R(P.length)].id:null;
    switch(R(9)){
     case 0:x.set('Pl',[...P,pat('n'+run+'_'+x.me+'_'+n++)]);break;
     case 1:if(id)x.patient(id,{acces:'c'+R(99)});break;
     case 2:if(id)x.set('Pl',P.filter(p=>p.id!==id));break;
     case 3:x.set('done_2026-12-30',(x.get('done_2026-12-30')||[]).length&&R(2)?[]:P.map(p=>p.id));break;
     case 4:x.set('pn_p1',(x.get('pn_p1')||'')+'\n'+x.me+R(9));break;
     case 5:x.set('planning_v1',{...(x.get('planning_v1')||{}),['2027-01-0'+(1+R(5))]:['i'+R(2)]});break;
     case 6:x.set('ordos',R(3)?[...(x.get('ordos')||[]),{id:'o'+x.me+n++,pid:'p1'}]:[]);break;
     case 7:x.set('Pl',P.slice().reverse());break;
     case 8:delete x.state.tidel_planning_v1;
    }if(R(2))x.track()}
   const how=R(4);if(how===0)sync(a,b);else if(how===1){a.track();b.take(a.pack())}else if(how===2){b.track();a.take(b.pack())}
  }
  sync(a,b);same(a,b);assert.deepEqual(new Set(a.get('Pl').map(p=>p.id)),new Set(b.get('Pl').map(p=>p.id)));
  assert.ok(a.get('Pl').every(p=>p.n.startsWith('Fictif')),'aucune fiche partielle');
 }
});
