// node --test outils/contrat.test.mjs : les menus disent exactement ce que dit le moteur publié.
import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';import {createHash} from 'node:crypto';import {empreintes} from './modeles.mjs';
import {chargerMoteur,chargerCombat} from './moteur.mjs';import {donnees} from './extraire-donnees.mjs';import {profilFictif} from './profil-fictif.mjs';
import * as P from '../profil.js';import {UNITES,CHEF} from '../donnees.js';import {HISTOIRES} from '../histoires.js';import {MISSIONS} from '../campagne.js';
const M=chargerMoteur(),net=x=>JSON.parse(JSON.stringify(x));
const boite=(o={})=>({getItem:k=>o[k]??null});
test('donnees.js est à jour avec play.html',()=>assert.equal(readFileSync(new URL('../donnees.js',import.meta.url),'utf8'),donnees()));
test('la compagnie de départ est celle du moteur',()=>{const m=net(M.create()),n=net(P.compagnieNeuve());for(const k of Object.keys(n))assert.deepEqual(n[k],m[k],k)});
test('niveaux, seuils, rangs et puissance identiques',()=>{for(const x of[0,1,2,3,7,20,99,100,379,580,4199,4200,90000]){assert.equal(P.niveau(x),M.level(x));assert.equal(P.rang({xp:x}),M.rank({xp:x}))}for(const n of[1,2,5,10,50,200]){assert.equal(P.seuil(n),M.threshold(n));assert.equal(P.ratio(n),M.ratio(n))}});
test('statistiques effectives identiques, avec chaque emblème',()=>{
 for(const e of[null,...Object.keys(M.seals)]){const p=profilFictif().p;p.forge=Object.keys(M.seals);p.equipped={};for(const u of UNITES){p.training[u.id]??=7;if(e)p.equipped[u.id]=e}
  for(const u of UNITES){const a=P.stats(p,u.id),b=M.profile(p,u.id);for(const k of['level','hp','atk','spd','atkSpd','heal','critChance','range','cost'])assert.equal(a[k],b[k],u.id+' '+k+' '+e);assert.equal(a.thorns,b.thorns)}
  const c=M.chief(p),d=P.stats(p,CHEF.id);assert.equal(c.hp,d.hp);assert.equal(c.atk,d.atk)}});
test('contrats du jour et primes identiques sur un an',()=>{const p=profilFictif().p;for(let i=0;i<365;i++){const j=new Date(Date.UTC(2027,0,1+i)).toISOString().slice(0,10);assert.deepEqual(P.contrats(p,j).map(q=>q.id),net(M.daily(j)).map(q=>q.id))}
 const m=net(M.passes(p));assert.deepEqual(P.primes(p).map(t=>[t.id,t.amount,t.currency,t.ouverte]),m.map(t=>[t.id,t.amount,t.currency,t.open]))});
test('mêmes sauvegardes acceptées, refusées et secourues que le moteur',()=>{
 const f=profilFictif(),K=P.CLE,mut=g=>{const o=structuredClone(f);g(o);return JSON.stringify(o)},ok=JSON.stringify(f);
 const cas={neuf:{},ok:{[K]:ok},secours:{[K]:'{',[K+'.bak']:ok},bakSeul:{[K+'.bak']:ok},vide:{[K]:''},casse:{[K]:'{'},nul:{[K]:'null'},
  schema:{[K]:mut(o=>o.p.schema=2)},or:{[K]:mut(o=>o.p.gold=-1)},demi:{[K]:mut(o=>o.p.shards=10.5)},tiers:{[K]:mut(o=>o.p.shards=10.3)},inconnu:{[K]:mut(o=>o.p.training.intrus=3)},sept:{[K]:mut(o=>o.p.army.ids.pop())},double:{[K]:mut(o=>o.p.army.ids[1]=o.p.army.ids[0])},chef:{[K]:mut(o=>o.p.army.leader='autre')},presets:{[K]:mut(o=>o.p.presets.pop())},embleme:{[K]:mut(o=>o.p.equipped.gorlok='em_swift')},objet:{[K]:mut(o=>o.p.market.potion=1)},rev:{[K]:mut(o=>delete o.rev)},sequence:{[K]:mut(o=>delete o.p.sequence)},runSeul:{[K]:mut(o=>o.p.run={mission:'m2'})}};
 const lance=structuredClone(f);lance.p=net(M.launch(f.p,'m2','2026-12-31'));lance.s={mission:'m2',runId:lance.p.run.id,time:12.4,deck:Array(8).fill('kevin'),troops:[]};
 cas.bataille={[K]:JSON.stringify(lance)};cas.autreMission={[K]:JSON.stringify({...lance,s:{...lance.s,mission:'m1'}})};cas.ancienneBataille={[K]:JSON.stringify({...lance,s:{time:3,deck:lance.s.deck,troops:[]}})};
 for(const[nom,o]of Object.entries(cas)){const e=chargerMoteur(boite(o)).readSave(),l=P.lireProfil(boite(o));assert.equal(l.etat==='illisible',!!e.corrupt,nom+' : '+l.etat);if(l.p&&l.etat!=='neuf')assert.deepEqual(net(l.p),net(e.p),nom)}
 const l=P.lireProfil(boite(cas.bataille));assert.deepEqual(l.bataille,{mission:2,temps:12});assert.equal(P.suite(l).type,'reprise')});
test('le stockage bloqué ne fait pas planter',()=>assert.equal(P.lireProfil({getItem(){throw Error('refusé')}}).etat,'illisible'));
test('les textes de capacité reposent sur les règles actuelles du moteur',()=>{for(const r of['if(def.critChance&&random(s)<def.critChance){dmg*=2','u.hp-=5*dt','if(def.dot)v.venom=3;if(def.slow)v.slow=2','impact(s,u,a,dmg*.65,fx)','u.slow?.65:1','guardHP:def.shield||0','accountXP:p.wins[r.mission]?8:25'])assert.ok(M.html.includes(r),r);for(const u of UNITES){if(u.dot)assert.equal(u.dot,5);if(u.slow)assert.equal(u.slow,.35)}});
test('quatre missions jouables, cinq annoncées sans chiffre',()=>{assert.equal(MISSIONS.length,9);assert.deepEqual(MISSIONS.filter(m=>m.jouable).map(m=>'m'+m.n),Object.keys(M.missions));for(const m of MISSIONS)if(m.jouable)assert.equal(m.titre.replace(/’/g,"'"),M.missions['m'+m.n].name)});
test('aucune écriture, aucun réseau, aucun nom hors roster public',()=>{const d=new URL('../',import.meta.url);let t=readFileSync(new URL('../../index.html',import.meta.url),'utf8');for(const f of readdirSync(d))if(/\.(js|css)$/.test(f))t+=readFileSync(new URL(f,d),'utf8');
 for(const r of[/setItem|removeItem|\.clear\(|indexedDB|document\.cookie/,/fetch\(|XMLHttp|WebSocket|sendBeacon/,/https?:\/\/(?!www\.w3\.org)/])assert.doesNotMatch(t,r);
 for(const id of['sanchez','grimjaw','halgrim','grindlewick','elowen','kestrel','isolde','ruumba','_mythic','_leader'])assert.ok(!t.toLowerCase().replaceAll('sevan_leader','').includes(id),id)});
test('chaque figurine a sa capacité, son histoire et sa réplique',()=>{assert.deepEqual(Object.keys(HISTOIRES).sort(),[...UNITES.map(u=>u.id),CHEF.id].sort());for(const h of Object.values(HISTOIRES))assert.ok(h.length===3&&h.every(x=>x.length>4));assert.doesNotMatch(JSON.stringify(HISTOIRES),/Sévan|Maurice/)});
test('les succès viennent de la sauvegarde',()=>{const a=P.succes(P.compagnieNeuve());assert.equal(a.length,8);assert.equal(a.filter(x=>x.acquis).length,0);const f=profilFictif().p;assert.deepEqual(P.succes(f).filter(x=>x.acquis).map(x=>x.nom),['Premier Souffle','Un Pied dans l’Arène','Le Bazar t’Accueille','Vétéran']);for(const u of UNITES)f.training[u.id]??=0;f.xp=1e6;assert.deepEqual(P.succes(f).filter(x=>!x.acquis).map(x=>x.nom),['Légende de la Campagne'])});
test('les portraits montrent les figurines sculptées actuelles',()=>{
 const d=new URL('../portraits/',import.meta.url),P=JSON.parse(readFileSync(new URL('PROVENANCE.json',d),'utf8')),v=empreintes(),f=readdirSync(d).filter(x=>x.endsWith('.webp')).sort();
 const conseil='modèle modifié : relancer outils/portraits.mjs';
 assert.deepEqual(P.modeles,v,conseil);assert.equal(readFileSync(new URL('liste.js',d),'utf8').match(/=(\{.*\});/)[1],JSON.stringify(v),conseil);
 assert.deepEqual(Object.keys(v).sort(),['bramm','cinderpocket','fenwick','fizzwick','gorlok','kevin','maribel','marrow','ossuar','sevan_leader','willow']);
 assert.deepEqual(f,Object.keys(v).flatMap(x=>[x+'-buste.webp',x+'.webp']).sort());let total=0;
 for(const x of f){const b=readFileSync(new URL(x,d));total+=b.length;assert.equal(createHash('sha256').update(b).digest('hex'),P.images[x].sha256,x)}assert.ok(total<400000,'poids '+total)});
test('la liste des portraits reste facultative : ni import, ni export nouveau attendu par app.js',()=>{
 const lire=f=>readFileSync(new URL('../../'+f,import.meta.url),'utf8');
 for(const f of['menus/app.js','menus/figurines.js'])assert.doesNotMatch(lire(f),/import[^;\n]*portraits\//,f);
 const i=lire('index.html');assert.ok(i.indexOf('menus/portraits/liste.js')>0&&i.indexOf('menus/portraits/liste.js')<i.indexOf('menus/app.js'));
 assert.match(i,/<script defer src="\.\/menus\/portraits\/liste\.js">/);assert.doesNotMatch(lire('menus/app.js'),/import \{[^}]*\bbuste\b/)});
// Plans du Sentier : joués sur le vrai moteur, au pas du jeu, sans contrôle de Ranulf.
import vm from 'node:vm';
import {PLANS,VOIES,adapter,etatPlan,situation,corriger,usage} from '../plans.js';
const C=chargerCombat();
function bataille(etapes,profil=C.create()){
 const p=C.launch(profil,'m1','2027-01-01'),s=C.begin(p.run),reste=etapes.map(e=>({...e}));
 for(let i=0;i<7200&&!s.end;i++){
  for(const e of reste)if(!e.fait&&s.time+1e-9>=e.t&&(s.active||!e.t)){const k=e.id===CHEF.id?4:s.deck.indexOf(e.id);if((k===4)===(e.id===CHEF.id)&&k>=0&&k<5)e.fait=C.deploy(s,p.run,k,e.voie)}
  if(!s.active)break;C.tick(s,p.run,1/60)
 }
 return{s,poses:reste.filter(e=>e.fait).length,p:s.end?C.closeRun(p,s):null}
}
test('les deux plans du guide gagnent sur le moteur, puis au rejeu, aux gains habituels',()=>{
 assert.deepEqual(VOIES,net(C.sentier.names));
 for(const plan of PLANS){const e=adapter(plan,P.compagnieNeuve().army.ids);assert.ok(etatPlan(e).pret,plan.id);
  const a=bataille(e);assert.equal(a.s.end,'won');assert.equal(a.poses,plan.etapes.length);assert.equal(a.s.hp[0],260);assert.ok(Math.abs(a.s.time-plan.secondes)<1,plan.id+' '+a.s.time);
  assert.deepEqual([a.p.latest.xp,a.p.latest.shards,a.p.latest.fresh.length],[25,80,2]);
  const b=bataille(e,a.p);assert.equal(b.s.end,'won');assert.deepEqual([b.p.latest.xp,b.p.latest.shards,b.p.latest.fresh.length],[8,0,0]);assert.ok(Object.values(b.p.latest.training).every(x=>x===1))}
 const deux=adapter(PLANS[1],P.compagnieNeuve().army.ids).slice(0,2);assert.equal(bataille(deux).s.end,'lost');assert.equal(bataille(deux.slice(0,1)).s.end,'lost')});
test('un plan s’adapte à une autre armée sans rien imposer',()=>{
 const p=profilFictif().p,ids=p.army.ids;for(const plan of PLANS){const e=adapter(plan,ids),t=e.find(x=>x.voulue==='fizzwick');assert.equal(t.id,'yuna');assert.equal(bataille(e,p).s.end,'won');assert.ok(e.every(x=>!x.id||x.id===CHEF.id||ids.includes(x.id)));assert.equal(new Set(e.map(x=>x.id)).size,e.length)}
 const sans=adapter(PLANS[0],['skarn','kevin','willow','marrow','korrin','lysander','tumba','fenwick']);assert.equal(etatPlan(sans).vides,4);assert.ok(sans.some(x=>x.chef));
 for(const u of UNITES)assert.ok(usage(u.id).length>20)});
const melanger=(l,g)=>{const r=[...l];for(let i=r.length-1;i;i--){g=g*16807%2147483647;const k=g%(i+1);[r[i],r[k]]=[r[k],r[i]]}return r};
const avec=ids=>{const p=net(C.create());p.army.ids=ids;return p};
test('« prêt » veut dire chronométré : ordre initial, échange, restauration, ordre différent',()=>{
 const d=P.compagnieNeuve().army.ids,x=[...d];[x[2],x[7]]=[x[7],x[2]];
 for(const plan of PLANS){
  assert.equal(situation(adapter(plan,d)),'pret');assert.deepEqual(corriger(plan,d).gestes,[]);
  // Gorlok en réserve, Cinderpocket en main : aucun temps promis, un seul échange rétablit l'ordre initial.
  const e=etatPlan(adapter(plan,x));assert.deepEqual([e.pret,e.loinMain,e.autres,e.vides],[false,1,0,0]);assert.equal(situation(adapter(plan,x)),'arevoir');
  const c=corriger(plan,x);assert.equal(c.gestes.length,1);assert.deepEqual([c.gestes[0].id,c.gestes[0].place,c.gestes[0].contre],['gorlok',2,'cinderpocket']);assert.deepEqual(c.ids,d);assert.equal(x[2],'cinderpocket');
  let prets=0;for(let g=1;g<=60;g++){
   const ids=melanger(d,g*7919),s=situation(adapter(plan,ids)),r=corriger(plan,ids);
   assert.ok(r.pret&&r.gestes.length<=4);assert.equal(s==='pret',!r.gestes.length);assert.deepEqual([...r.ids].sort(),[...d].sort());
   if(g%6&&s!=='pret')continue;if(s==='pret')prets++;
   const b=bataille(adapter(plan,r.ids),avec(r.ids));assert.equal(b.s.end,'won');assert.ok(Math.abs(b.s.time-plan.secondes)<1,plan.id+' '+r.ids)}
  assert.ok(prets>0,plan.id)}
});
test('figurine absente : jamais « prêt », intégrer si elle est possédée, ne rien inventer sinon',()=>{
 const d=P.compagnieNeuve().army.ids;
 for(const plan of PLANS){
  const sans=d.map(id=>id==='fizzwick'?'lysander':id);assert.notEqual(situation(adapter(plan,sans)),'pret');
  const c=corriger(plan,sans,[...sans,'fizzwick']);assert.ok(c.pret);assert.equal(c.gestes[0].type,'integrer');assert.equal(c.gestes[0].id,'fizzwick');assert.ok(!plan.etapes.some(e=>e[1]===c.gestes[0].contre));
  const n=corriger(plan,sans);assert.ok(!n.pret);assert.ok(n.gestes.every(g=>sans.includes(g.id)))}
});
test('le retour de défaite ne cite que l’état réel de la bataille',()=>{
 const f={};vm.runInNewContext(readFileSync(new URL('../../m1/interface.js',import.meta.url),'utf8'),{window:f});
 const court=id=>id===CHEF.id?'Ranulf':id,dire=poses=>{const p=C.launch(C.create(),'m1','2027-01-01'),s=C.begin(p.run);for(const [i,k] of poses)assert.ok(C.deploy(s,p.run,i,k));while(!s.end)C.tick(s,p.run,1/60);assert.equal(s.end,'lost');return{s,t:f.M1_UI.echec(s,p.run,VOIES,C.waveTime,court)}};
 const a=dire([[4,1]]);assert.match(a.t,/Voies percées : Crête et Racines\./);assert.match(a.t,/Aucune de tes figurines/);assert.match(a.t,/10 mana, de quoi poser une de ces cartes : kevin, bramm, gorlok, fizzwick/);assert.doesNotMatch(a.t,/Ranulf/);assert.match(a.t,/Crête à 13\ss et 46\ss ; Racines à 23\ss et 46\ss/);assert.match(a.t,/aucun dégât/);
 const b=dire([[0,1]]);assert.match(b.t,/Ranulf, jamais posé/);assert.match(b.t,new RegExp(Math.round(260-b.s.hp[1])+' PV retirés sur 260'))
});
test('les signes de combat ne montrent que des faits du moteur, et le rendu ne les écrit jamais',()=>{
 const lire=f=>readFileSync(new URL('../../'+f,import.meta.url),'utf8'),jeu=lire('play.html'),moteur=jeu.slice(jeu.indexOf('const data='),jeu.indexOf('const make=(w,h)=>')),vue=lire('m1/sentier.js'),habits=lire('m1/interface.js');
 const signes=new Set([...vue.matchAll(/signe\((?:[^()]*\? )?'([a-z]+)'/g)].map(m=>m[1]));for(const n of signes)assert.match(habits,new RegExp('\\b'+n+": \\['"),n);
 for(const fait of['hit','heal','wind','GARDE','PARADE','DÉFI','seal','base'])assert.ok(moteur.includes("fx('"+fait+"'"),fait);
 assert.doesNotMatch(vue,/\b(?:u|v|o|s|run|E\.s)\.(?:hp|guardHP|taunt|wind|pos|target|stamina|mana|captured|guardianSeal)(?:\[\w+\])?\s*(?:=(?!=)|[-+*/]=|\+\+|--)/);
 assert.doesNotMatch(vue+habits,/setItem|removeItem/)});
test('le signe de provocation suit le vrai choix du moteur, comparé à la même bataille sans provocation',()=>{
 const f={};vm.runInNewContext(readFileSync(new URL('../../m1/interface.js',import.meta.url),'utf8'),{window:f});const M1=f.M1_UI;
 // Même situation rejouée par le moteur : avec les provocations, puis sans. Le signe doit valoir « la cible a changé ».
 const jouer=(poses,defi,avec)=>{const p=C.launch(C.create(),'m1','2027-01-01'),s=C.begin(p.run),run=structuredClone(p.run);s.mana=10;
  for(const [id,,k=1] of poses){s.mana=10;assert.ok(C.deploy(s,run,id===CHEF.id?4:s.deck.indexOf(id),k))}
  while(!s.troops.some(u=>u.red))C.tick(s,run,1/60);const r=s.troops.find(u=>u.red);r.pos=250;r.cd=r.wind=0;
  for(const [id,d] of poses){const u=s.troops.find(t=>t.id===id);u.pos=250-d;u.cd=5;u.spd=0;if(defi===id)u.taunt=avec?4:0}
  if(!avec)for(const a of Object.values(run.active))a.taunt=false;
  let vu=null;C.tick(s,run,1/60,{axis:0},(t,u)=>{if(t==='wind'&&u===r)vu={cible:s.troops.find(v=>v.uid===u.target)?.id,signe:M1.detourne(s,run,u)?.id??null}});return vu};
 const cas=[[[['kevin',10],['gorlok',25]],null,'gorlok'],[[['gorlok',10],['kevin',25]],null,null],[[['gorlok',20]],null,null],[[['kevin',10],['gorlok',45]],null,null],[[['kevin',10],['gorlok',25,0]],null,null],[[['gorlok',10],[CHEF.id,25]],CHEF.id,CHEF.id],[[[CHEF.id,10],['kevin',25]],CHEF.id,null],[[['kevin',20],['gorlok',20]],null,'gorlok'],[[['gorlok',20],['kevin',20]],null,null]];
 for(const [poses,defi,attendu] of cas){const a=jouer(poses,defi,true),b=jouer(poses,defi,false);assert.equal(a.signe,attendu,JSON.stringify(poses));assert.equal(a.signe!==null,a.cible!==b.cible,JSON.stringify(poses));if(a.signe)assert.equal(a.signe,a.cible)}
});
test('le mélange émissif du relief n’est pas avalé par un commentaire',()=>{const t=readFileSync(new URL('../../m1/moteur3d.js',import.meta.url),'utf8').replace(/\/\/.*$/gm,'');assert.match(t,/L=mix\(L,c\*1\.35,clamp\(e,0\.,1\.\)\);/)});
test('les Totems sculptés ne s’installent que si le moteur et les sculptures savent les dessiner',()=>{
 const lire=f=>readFileSync(new URL('../../m1/'+f,import.meta.url),'utf8');
 const charge=retouche=>{const window={},c=vm.createContext({window});for(const f of['moteur3d.js','sculptures.js','totems.js']){vm.runInContext(lire(f),c);retouche?.(f,window)}return!!window.M1_TOTEM};
 assert.equal(charge(),true);
 assert.equal(charge((f,w)=>{if(f==='moteur3d.js')delete w.M1_3D.totems}),false,'moteur plus ancien');
 assert.equal(charge((f,w)=>{if(f==='sculptures.js')delete w.M1_SCULPT.Argile}),false,'sculptures plus anciennes');
});
test('un Totem brisé retombe sur le sol, puis ne bouge plus avant le bilan, au même endroit en effets légers',()=>{
 const window={},c=vm.createContext({window});for(const f of['moteur3d.js','sculptures.js','totems.js'])vm.runInContext(readFileSync(new URL('../../m1/'+f,import.meta.url),'utf8'),c);
 const T=window.M1_TOTEM,sol=()=>.12,N=126;
 for(const camp of[0,1]){const V=T.tailler(camp),R=T.preparer(camp,false,sol),L=T.preparer(camp,true,sol),os=new Set();for(let v=10;v<V.modele.v.length;v+=14)os.add(V.modele.v[v]);
  assert.ok(Math.max(...os)<18);assert.ok(V.modele.v.length/14<65536);assert.equal(Object.keys(R).length,17,'chaque morceau a son trajet');
  for(const k in R){const A=R[k].K,B=L[k].K;for(let t=0;t<7;t++){assert.ok(Math.abs(A[(N-1)*7+t]-B[(N-1)*7+t])<.02,`repos commun ${camp}/${k}`);assert.ok(Math.abs(A[(N-1)*7+t]-A[(N-7)*7+t])<.02,`immobile ${camp}/${k}`)}
   for(let i=1;i<N;i++)for(let t=0;t<3;t++)for(const K of[A,B])assert.ok(Math.abs(K[i*7+t]-K[i*7-7+t])<.3,`sans saut ${camp}/${k}`);
   const[x,y,z,w]=A.subarray((N-1)*7+3,(N-1)*7+7),bas=Math.min(...V.pieces[k].pts.map(p=>A[(N-1)*7+1]+2*(x*y+z*w)*p[0]+(1-2*(x*x+z*z))*p[1]+2*(y*z-x*w)*p[2]));assert.ok(bas>.1&&bas<.55,`posé ${camp}/${k} ${bas}`)}}
});
test('une pièce perdue tombe au palier, gît au pied du Totem, et la fin la reprend exactement là',()=>{
 const window={},c=vm.createContext({window});for(const f of['moteur3d.js','sculptures.js','totems.js'])vm.runInContext(readFileSync(new URL('../../m1/'+f,import.meta.url),'utf8'),c);
 const T=window.M1_TOTEM,sol=()=>.12;
 // Faux lot : on ne garde que les os envoyés au moteur.
 const dessin=(camp,f,t,o={})=>{const os=new Float32Array(216),lot={f:[{}],nf:1,figurine:()=>os},p=[];let M=[1,0,0,0,0,1,0,0,0,0,1,0];const m={lot,get m(){return M},push(){p.push(M);return m},pop(){M=p.pop();return m},t(x,y,z){M=M.map((v,i)=>i%4===3?v+M[i-3]*x+M[i-2]*y+M[i-1]*z:v);return m},s(k){M=M.map((v,i)=>i%4===3?v:v*k);return m},tourne(a,b,r){const C=Math.cos(r),S=Math.sin(r),n=[...M];for(let i=0;i<12;i+=4){n[i+a]=M[i+a]*C+M[i+b]*S;n[i+b]=M[i+b]*C-M[i+a]*S}M=n;return m},rx(r){return m.tourne(1,2,r)},ry(r){return m.tourne(2,0,r)},rz(r){return m.tourne(0,1,r)}};T.totem(m,camp,f,t,0,0,o);return os};
 const point=(os,k,q)=>[0,1,2].map(r=>{const i=k*12+r*4;return os[i]*q[0]+os[i+1]*q[1]+os[i+2]*q[2]+os[i+3]}),loin=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
 for(const camp of[0,1]){const V=T.tailler(camp);assert.equal(V.lots.flat().length,camp?6:4);
  const haut=dessin(camp,1,10);assert.equal(haut[8*12],0,'rien à terre quand le Totem est entier');
  // pièces visibles au stade critique : présentes dans le volume, et à portée du socle
  const os=new Set(),W=T.volume(camp,2,true).v;for(let v=10;v<W.length;v+=14)os.add(W[v]);for(let i=0;i<4;i++)assert.ok(os.has(8+i),`pièce ${camp}/${i}`);
  for(const leger of[false,true]){dessin(camp,1,20,{leger});dessin(camp,.5,21,{leger});dessin(camp,.5,22,{leger});const debut=dessin(camp,.2,23,{leger}),fin=dessin(camp,.2,24,{leger}),ruine=dessin(camp,0,24.01,{leger,fin:0,sol});
   V.lots.forEach((L,i)=>{for(const k of L){const P=V.pieces[k].c,a=point(fin,8+i,P),b=point(ruine,k,P);assert.ok(loin(a,b)<.01,`sans saut ${camp}/${k} ${loin(a,b)}`);assert.ok(Math.hypot(a[0],a[2])<2.4,`près du socle ${camp}/${k}`);if(!i)assert.ok(loin(point(debut,8,P),a)<1e-4,`déjà à terre ${camp}/${k}`);if(i&&!leger)assert.ok(loin(point(debut,8+i,P),a)>1,`tombe de haut ${camp}/${k}`);if(leger)assert.ok(loin(point(debut,8+i,P),a)<1e-4,`posée d’emblée ${camp}/${k}`)}})}
  // coup fatal depuis le palier intermédiaire : les pièces encore en place partent d’en haut, sans surgir au sol
  dessin(camp,1,30);dessin(camp,.5,31);dessin(camp,.5,32);const avant=dessin(camp,.5,33),coup=dessin(camp,0,33.01,{fin:0,sol}),k=V.lots[1][0];assert.ok(point(coup,k,V.pieces[k].c)[1]>2,'part de sa place d’origine');assert.ok(loin(point(avant,8,V.pieces[V.lots[0][0]].c),point(coup,V.lots[0][0],V.pieces[V.lots[0][0]].c))<.01)}
});

test('les poses du duel tombent sur les instants du moteur et se raccordent sans saut',()=>{
 const lire=f=>readFileSync(new URL('../../'+f,import.meta.url),'utf8'),jeu=lire('play.html'),vue=lire('m1/sentier.js'),window={},c=vm.createContext({window});
 for(const f of['m1/moteur3d.js','m1/sculptures.js','m1/figurines.js'])vm.runInContext(lire(f),c);
 const D=window.M1_FIG.duel,ecart=(a,b)=>Math.max(...a.map((v,i)=>Math.abs(v-b[i])));
 // Les durées lues dans le moteur : si l'une change, les poses sont à recaler.
 for(const r of['u.parry=.24',"u.id==='brute'?.88:.57",'u.stun=1.5','left:.14','v.riposte=1.5','u.riposte>0?2.5:1'])assert.ok(jeu.includes(r),r);
 for(const [id,total]of[['raider',.57],['brute',.88]]){
  assert.ok(ecart(D.armer(id,total,total),D.zero)<1e-9,id+' part du repos');
  const haut=D.armer(id,.24,total),contact=D.armer(id,0,total);
  // Bras droit (canal 3) : il monte sans revenir jusqu'à l'ouverture de la parade, puis ne fait que tomber.
  let avant=0;for(let r=total;r>=.24;r-=.01){const d=D.armer(id,r,total)[3];assert.ok(d<=avant+1e-9,id+' monte');avant=d}
  avant=haut[3];for(let r=.24;r>=0;r-=.01){const d=D.armer(id,r,total)[3];assert.ok(d>=avant-1e-9,id+' tombe');avant=d}
  assert.ok(contact[3]-haut[3]>1,id+' : élan et contact bien distincts');
  assert.ok(ecart(contact,D.apres(id,0))<1e-9,id+' : la suite part du contact');assert.ok(ecart(D.apres(id,D.finApres(id)),D.zero)<1e-9);assert.ok(D.finApres(id)<1);
 }
 const P=D.piste;assert.equal(D.duree('brise'),1.5);assert.ok(ecart(P('brise',1.5),D.zero)<1e-9);assert.ok(ecart(P('riposte',0),P('prete',0))<1e-9);assert.ok(ecart(P('parade',D.duree('parade')),P('prete',0))<1e-9);
 for(const t of[0,D.duree('choc')])assert.ok(ecart(P('choc',t),P('garde',0))<1e-9);assert.ok(ecart(P('coup',D.duree('coup')),D.zero)<1e-9);
 // Garde tenue, garde qui encaisse, parade et coup reçu : quatre silhouettes différentes.
 const S=[P('garde',0),P('choc',.06),P('parade',.12),P('coup',.06)];for(let i=0;i<4;i++)for(let j=0;j<i;j++)assert.ok(ecart(S[i],S[j])>.25,i+'/'+j);
 // À l'instant du contact de la riposte (0,14 s), l'épée est tendue devant.
 const e=P('riposte',.14);assert.ok(Math.abs(e[3]-.35+e[8])<.5);
 for(const n of['garde','prete','choc','parade','riposte','coup','brise'])for(let t=0;t<2;t+=.05)assert.ok(P(n,t).every(Number.isFinite),n);
 // Fichiers mélangés en cache : sans ces poses, la vue garde les gestes d'origine.
 assert.match(vue,/const DUEL = window\.M1_FIG\.duel;/);assert.match(vue,/if \(!DUEL \|\|/);assert.match(vue,/enDuel = \(s\) => DUEL && s\.control/);
});
test('M1 • la cinquième carte suit le déploiement, le verrou et la chute du chef',()=>{
 const source=M.html.slice(M.html.indexOf('function guideChef('),M.html.indexOf('function afficherGuideChef('));
 const guide=vm.runInNewContext(source+';guideChef');
 const p=C.launch(C.create(),'m1','2027-01-01'),s=C.begin(p.run);
 const lire=sel=>guide(s,s.troops.find(u=>u.hero&&u.hp>0),sel,'Ranulf').join(' ');
 assert.equal(lire(null),'Déployer Ranulf');
 assert.equal(lire(0),'Déployer Ranulf');
 assert.equal(lire(4),'Choisis sa voie');
 assert.ok(C.deploy(s,p.run,4,1));
 assert.equal(lire(null),'Posséder Ranulf');
 s.lock=5;assert.equal(lire(null),'Retour dans 5 s');
 s.lock=0.01;assert.equal(lire(null),'Retour dans 1 s');
 s.lock=0;assert.equal(lire(null),'Posséder Ranulf');
 s.troops.find(u=>u.hero).hp=0;
 assert.equal(lire(null),'Ranulf Tombé')
});

test('M1 • l’aide suit les seuils du moteur sans lancer de pouvoir',()=>{
 const extrait=(a,b)=>M.html.slice(M.html.indexOf(a),M.html.indexOf(b,M.html.indexOf(a)));
 const {technique,etatPouvoir,pontAccessible}=vm.runInNewContext(
  extrait('const data=','const make=(w,h)=>')+extrait('function etatPouvoir(','function manuelRanulf(')
  +';({technique,etatPouvoir,pontAccessible})',{structuredClone,Date});
 function combat(){
  const p=C.launch(C.create(),'m1','2027-01-01'),s=C.begin(p.run);
  C.deploy(s,p.run,4,1);s.control=true;
  return [s,s.troops.find(u=>u.hero)]
 }
 for(const [k,d,duree,allie] of [['q',126,6,false],['e',92,9,false],['r',100,22,true]]){
  const [s,h]=combat(),v={...h,hero:false,uid:99,red:!allie,pos:h.pos+d,k:0};
  s.troops.push(v);
  assert.equal(etatPouvoir(s,h,k),'Hors portée');
  v.k=h.k;v.pos+=1;
  assert.equal(etatPouvoir(s,h,k),'Hors portée');
  assert.equal(technique(s,k),false);
  v.pos-=1;
  const avant=JSON.stringify(s);
  assert.equal(etatPouvoir(s,h,k),allie?'Allié':'Ennemi');
  assert.equal(JSON.stringify(s),avant);
  assert.equal(technique(s,k),true);
  assert.equal(etatPouvoir(s,h,k),duree+' s');
  assert.equal(technique(s,k),false)
 }
 const [s,h]=combat(),[voie,pos]=C.sentier.gates[0][1];
 h.k=voie;h.pos=pos+39;
 assert.equal(pontAccessible(C.sentier,h),false);
 assert.equal(technique(s,'gate'),false);
 h.pos--;
 assert.equal(pontAccessible(C.sentier,h),true);
 assert.equal(technique(s,'gate'),true);
 h.stamina=23;assert.equal(etatPouvoir(s,h,'dodge'),'Épuisé');
 assert.equal(technique(s,'dodge'),false);
 h.stamina=24;assert.equal(technique(s,'dodge'),true);
 assert.equal(etatPouvoir(s,h,'dodge'),'Esquive')
});
test('M1 : devant Ranulf possédé, le Totem se retire d’une coupe nette, jamais en éclats',()=>{
 const ligne=readFileSync(new URL('../../m1/moteur3d.js',import.meta.url),'utf8').split('\n').find(l=>/uEfface\.z/.test(l));
 assert.ok(ligne,'effacement du Totem absent du shader');
 const regle=ligne.slice(0,ligne.indexOf('if(uEtat.y'));
 assert.doesNotMatch(regle,/h2\(|gl_FragCoord/,'un tirage par morceau morcelle la silhouette');
 // entier à 0, tout le corps au-dessus du socle à 1 : les états stables restent ceux d'avant
 const [,haut]=regle.match(/r>0\.&&vW\.y>mix\(([\d.]+),uEfface\.z,r\)/);
 assert.ok(+haut>=7.5,'la coupe doit partir au-dessus du cristal')
});

test('M1 • la défaite conserve les déploiements, la retraite les annule',()=>{
 const p=C.launch(C.create(),'m1','2027-01-01'),s=C.begin(p.run);
 assert.ok(C.deploy(s,p.run,4,0));assert.ok(C.deploy(s,p.run,0,0));
 const retraite=C.closeRun(p,s,true);
 assert.deepEqual(net(retraite.training),net(p.training));
 assert.deepEqual([retraite.latest.xp,retraite.latest.shards,net(retraite.latest.training)],[0,0,{}]);
 const poses=[{t:0,id:CHEF.id,voie:0},{t:0,id:'kevin',voie:0}];
 const a=bataille(poses),b=bataille(poses,a.p);
 for(const {p,s} of [a,b]){
  assert.equal(s.end,'lost');
  assert.deepEqual([p.latest.xp,p.latest.shards,net(p.latest.training)],[0,0,{kevin:1,[CHEF.id]:1}]);
 }
 for(const id of [CHEF.id,'kevin']){
  assert.equal(M.level(a.p.training[id]),1);
  assert.equal(b.p.training[id],2);assert.equal(M.level(b.p.training[id]),2)
 }
 const double=bataille(['kevin','bramm','gorlok','fizzwick','maribel','kevin'].map((id,i)=>({id,t:i*3,voie:0})));
 assert.equal(double.poses,6);assert.equal(double.p.latest.training.kevin,2);
 assert.equal(double.p.latest.training[CHEF.id],undefined)
});

test('M1 • les étoiles du combat ne réattribuent jamais les primes déjà obtenues',()=>{
 const w={};vm.runInNewContext(readFileSync(new URL('../../m1/interface.js',import.meta.url),'utf8'),{window:w});
 const jouer=vm.runInNewContext(M.html.slice(M.html.indexOf('function rejouerSentier('),M.html.indexOf('function finish(abandon'))+';rejouerSentier',{button:(_,t)=>t});
 const lent=[{id:CHEF.id,t:0,voie:0},{id:'fizzwick',t:23,voie:2},{id:'gorlok',t:23,voie:0},{id:'bramm',t:29,voie:1}];
 const rapide=adapter(PLANS[0],P.compagnieNeuve().army.ids);
 let p=C.create();
 for(const [plan,xp,eclats,attendu] of [
  [lent.slice(0,1),0,0,['30','25','25']],
  [lent,25,30,['+30','25','25']],
  [rapide,8,50,['acquis','+25','+25']],
  [rapide,8,0,['acquis','acquis','acquis']],
  [lent.slice(0,1),0,0,['acquis','acquis','acquis']]
 ]){
  p=bataille(plan,p).p;
  const a=p.latest,avant=JSON.stringify(p);
  assert.deepEqual([a.xp,a.shards],[xp,eclats]);
  const html=w.M1_UI.bilan(a.won,a.seconds,a.health/260,M.missions.m1,a,{victoire:!!p.wins.m1,faits:p.feats,mult:1});
  const primes=[...html.matchAll(/<em[^>]*>(.*?)<\/em>/g)].map(m=>m[1].replaceAll(' ',' '));
  assert.deepEqual(primes,attendu.map(x=>x==='acquis'?'déjà acquis':x.startsWith('+')?x+' ◆':x+' ◆ à gagner'));
  assert.ok(jouer(p).includes('Victoire · +'+(p.wins.m1?8:25)+' XP de campagne'));
  assert.equal(JSON.stringify(p),avant)
 }
});

// Soutiens : le combat de main, avec l'ancien montant transmis, sert de témoin.
const SOIN="fx('heal',ally,s.mission==='m1'?ally.hp-avant:def.heal,u)";
const TEMOIN=(()=>{const h=M.html;assert.ok(h.includes(SOIN));return vm.runInNewContext(h.slice(h.indexOf('const data='),h.indexOf('const make=(w,h)=>')).replace(SOIN,"fx('heal',ally,def.heal,u)")+';({create,launch,begin,deploy,tick,closeRun})',{structuredClone,Date})})();
function suivre(X,poses,mission='m1',p0=X.create()){
 const p=X.launch(p0,mission,'2027-01-02'),s=X.begin(p.run),faits=[],etats=[],reste=[...poses];
 for(let i=0;i<60*130&&!s.end;i++){
  while(reste.length&&reste[0][0]<=s.time){const [,id,k]=reste[0],ix=id===CHEF.id?4:s.deck.indexOf(id);if(ix<0||ix>4||!X.deploy(s,p.run,ix,k))break;reste.shift()}
  const pv=new Map(s.troops.map(u=>[u.uid,u.hp])); // PV relus à chaque événement : l'écart au moment du soin est le soin reçu
  X.tick(s,p.run,1/60,{},(type,u,n,v)=>{
   if(type==='heal')faits.push({n,recu:u.hp-pv.get(u.uid),max:p.run.active[v.id].heal,par:v.uid,allies:u.red===v.red&&u.k===v.k&&u!==v});
   for(const x of s.troops)pv.set(x.uid,x.hp)
  });
  if(i%30===0)etats.push(JSON.stringify(s))
 }
 etats.push(JSON.stringify(s));return{p:X.closeRun(p,s,!s.end),s,faits,etats}
}
const GROUPE=[[0,'kevin',1],[1.65,'gorlok',1],[4.52,'maribel',1],[5.77,'fizzwick',1],[10.07,'marrow',0],[11.65,'kevin',0],[11.67,CHEF.id,1],[15.23,'bramm',0],[18.2,'maribel',1],[21.98,'willow',1],[26.23,'gorlok',1],[33.73,'kevin',2],[35.42,'fizzwick',1],[39.08,'maribel',2],[41.68,'willow',1],[45.62,'gorlok',1],[47.12,'bramm',1],[50.88,'marrow',1],[52.7,'kevin',1],[57.68,'fizzwick',1],[59.32,'maribel',1]];
test('M1 • le soin annoncé est celui reçu, et la bataille reste identique à l’octet près',()=>{
 const perdu=[[0,'gorlok',1],[0,'maribel',1],[2,CHEF.id,1],[8,'willow',1],[13,'bramm',1]];
 for(const [poses,fin] of [[GROUPE,'won'],[perdu,'lost']]){
  let pa,pb;
  for(let manche=0;manche<2;manche++){ // première partie, puis rejeu
   const a=suivre(C,poses,'m1',pa),b=suivre(TEMOIN,poses,'m1',pb);pa=a.p;pb=b.p;
   assert.equal(a.s.end,fin);assert.deepEqual(a.etats,b.etats);assert.equal(JSON.stringify(net(pa)),JSON.stringify(net(pb)));
   assert.equal(a.faits.length,b.faits.length);assert.ok(a.faits.length);
   for(const f of a.faits){assert.ok(f.allies&&f.n>0&&f.n<=f.max);assert.ok(Math.abs(f.n-f.recu)<1e-9)}
   assert.ok(a.faits.some(f=>f.n<f.max-1),'un soin plafonné');assert.ok(b.faits.every(f=>f.n===f.max))
  }
 }
 const g=suivre(C,GROUPE).faits;assert.ok(g.some(f=>Math.abs(f.n-f.max)<1e-9),'un soin entier');assert.equal(new Set(g.map(f=>f.par)).size,3);
 assert.equal(suivre(C,[[0,'kevin',1],[0,CHEF.id,0]]).faits.length,0,'sans soigneur, aucun soin annoncé')
});
test('M2 à M4 • le soin annoncé ne change pas',()=>{for(const m of ['m2','m3','m4']){const f=suivre(C,[[0,'gorlok',1],[0,'maribel',1],[4,'kevin',1],[9,'bramm',1]],m).faits;assert.ok(f.length,m);assert.ok(f.every(x=>x.n===x.max),m)}});
test('M1, vue 2D • croix et chiffre suivent l’allié dessiné, jamais l’ennemi au contact',()=>{
 const textes=[],signes=[],faux=()=>new Proxy({},{get:(o,k)=>k in o?o[k]:k==='fillText'?(t,x,y)=>textes.push([t,x,y]):/^(create|getImageData)/.test(k)?()=>({addColorStop(){},data:[]}):k==='measureText'?()=>({width:9}):()=>{},set:(o,k,v)=>(o[k]=v,true)});
 const toile=()=>{const g=faux();return{width:400,height:510,clientWidth:400,clientHeight:510,getContext:()=>g}};
 const w={M1_UI:{signe:(g,nom,x,y)=>signes.push([nom,x,y]),leger:()=>true,detourne:()=>null}};
 const X=vm.runInNewContext(M.html.slice(M.html.indexOf('const data='),M.html.indexOf('const $=q=>'))+';({create,launch,begin,deploy,scene,sentier})',{structuredClone,Date,window:w,M1_UI:w.M1_UI,document:{createElement:toile},Image:class{},matchMedia:()=>({matches:false}),devicePixelRatio:1,innerWidth:400});
 const p=X.launch(X.create(),'m1','2027-01-02'),s=X.begin(p.run),v=X.scene(toile(),s);
 const u=(uid,id,pos,red=false)=>({uid,id,k:2,pos,red,hp:40,max:80,guardHP:0,reach:30,cd:1,wind:0,swing:0,flash:0,stun:0,walk:0});
 const D=X.sentier.distances[2],allie=u(1,'kevin',D-40),ennemi=u(2,'raider',D-22,true),soigneur=u(3,'maribel',D-130);s.troops=[allie,ennemi,soigneur];
 const dessiner=()=>{textes.length=signes.length=0;v.draw(s,p.run,1,1/60,null,-1)};
 dessiner();assert.equal(signes.filter(x=>x[0]==='soin').length,0,'rien sans événement');
 v.fxAdd('heal',allie,4,soigneur);dessiner();
 const [brut]=X.sentier.point(2,allie.pos),croix=signes.filter(x=>x[0]==='soin');assert.equal(croix.length,1);assert.equal(textes.filter(t=>t[0]==='+4').length,1);
 const dx=Math.abs(croix[0][1]-brut);assert.ok(dx>35,'la figurine est dessinée à l’écart, la croix aussi : '+dx);
 v.fxAdd('heal',allie,3,soigneur);dessiner();assert.equal(textes.filter(t=>t[0]==='+7').length,1,'deux soins du même instant s’additionnent');assert.ok(!textes.some(t=>t[0]==='+4'))
});

test('M1 • un buste allié par modèle, sprite immédiat et repli sans nouvelle requête',()=>{
 const images=[],cartes=[],liste=JSON.parse(readFileSync(new URL('../portraits/PROVENANCE.json',import.meta.url),'utf8')).modeles;
 const contexte={
  location:{protocol:'file:'},window:{BRAWLS_PORTRAITS:liste},document:{querySelectorAll:()=>cartes,addEventListener(){}},
  Image:class{constructor(){images.push(this)}},units:M.units,imgs:{},sprite:id=>({toDataURL:()=>'pixel-'+id}),
  view:{trois:true,img:id=>'relief-'+id}
 };
 const code=M.html.slice(M.html.indexOf('const pic=id=>'),M.html.indexOf('const vrai=(id,buste)'));
 const image=vm.runInNewContext(code+';busteM1',contexte);
 for(const id of [CHEF.id,...UNITES.map(u=>u.id)]){
  if(!Object.hasOwn(liste,id)){
   assert.match(image(id),/src="relief-/);
   contexte.view.trois=false;assert.match(image(id),/src="pixel-/);contexte.view.trois=true;
   continue
  }
  assert.ok(image(id).includes('pixel-'+id));
  const i=images.at(-1);assert.equal(i.src,'menus/portraits/'+id+'-buste.webp?v='+liste[id]);
  assert.ok(image(id).includes('pixel-'+id));
  Object.assign(i,{naturalWidth:168,naturalHeight:180});i.onload();
  assert.ok(image(id).includes(i.src))
 }
 assert.equal(images.length,11);
 const absent=vm.runInNewContext(code+';busteM1',{...contexte,window:{}});
 assert.match(absent('kevin'),/relief-kevin/);
 const erreur=vm.runInNewContext(code+';busteM1',{...contexte});
 erreur('kevin');cartes.push({dataset:{buste:'bramm'},src:'bramm'});images.at(-1).onerror();
 assert.equal(cartes[0].src,'bramm');assert.equal(cartes[0].outerHTML,undefined);
 for(let i=0;i<3;i++)assert.match(erreur('kevin'),/relief-kevin/);
 assert.equal(images.length,12)
});

test('M1 • seuls les alliés utilisent la miniature de collection, y compris sur la fiche',()=>{
 const el={dataset:{},classList:{toggle(){}}},w={};
 vm.runInNewContext(readFileSync(new URL('../../m1/interface.js',import.meta.url),'utf8'),{window:w,document:{querySelector:()=>el}});
 const v={vu:{uid:7},buste:id=>'buste-'+id,img:id=>'relief-'+id,portrait:(id,camp)=>({url:'camp-'+camp+'-'+id})};
 const u={id:'kevin',uid:7,hp:1,max:2},run={leader:CHEF.id,active:M.units};
 const fiche=()=>w.M1_UI.fiche({troops:[u]},null,run,{},{},id=>id,v);
 fiche();assert.match(el.innerHTML,/buste-kevin/);
 Object.assign(u,{red:true,id:'raider'});fiche();
 assert.match(el.innerHTML,/camp-1-raider/);assert.doesNotMatch(el.innerHTML,/buste-/);
 const carte=()=>w.M1_UI.carte('kevin',0,M.units.kevin,v,{nom:'Kevin'});
 assert.match(carte(),/buste-kevin/);
 delete v.buste;assert.match(carte(),/relief-kevin/)
});

test('M1 · une seule pose automatique, annulable avant le seuil sans toucher à la sélection',()=>{
 const extrait=(a,b)=>M.html.slice(M.html.indexOf('function '+a+'('),M.html.indexOf('function '+b+'('));
 const code=extrait('etatFile','afficherFile')+extrait('drop','ability')+';({drop,queued,agirFile,etatFile})';
 for(const trois of [true,false])for(const annuler of [true,false]){
  const p=C.launch(C.create(),'m1','2027-01-01'),s=C.begin(p.run),view={trois};
  let ecritures=0,message='';
  const ctx={p,s,view,mode:'fight',paused:false,sel:2,deploy:C.deploy,fieldFor:()=>C.sentier,
   short:id=>id,hud(){},event(){},sound(){},persist(){ecritures++},say:t=>{message=t}};
  const {drop,queued,agirFile,etatFile}=vm.runInNewContext(code,ctx);
  for(const id of ['gorlok','bramm'])assert.ok(C.deploy(s,p.run,s.deck.indexOf(id),1));
  ctx.sel=s.deck.indexOf('maribel');drop(1);
  if(!trois){
   queued();assert.ok(!view.attente);assert.equal(view.proposition.id,'maribel');
   agirFile(view.proposition);
  }
  const ancienne=view.attente;
  assert.equal(ancienne.id,'maribel');
  ctx.sel=s.deck.indexOf('fizzwick');drop(0);
  assert.match(message,/maribel.*fizzwick/);
  agirFile(ancienne);
  const ordre=view.attente;
  assert.deepEqual(net(etatFile(s,p.run,view)),{ordre:{id:'fizzwick',k:0},cout:2,manque:2,enFile:true});
  ctx.sel=s.deck.indexOf('willow');
  ctx.paused=true;agirFile(ordre);ctx.paused=false;
  const pas=()=>{C.tick(s,p.run,1/60);queued()};
  while(s.mana+0.61/60<2&&!s.end)pas();
  assert.equal(etatFile(s,p.run,view).manque,1);
  const avant=JSON.stringify({p,s}),mana=s.mana,selection=ctx.sel;
  if(annuler)agirFile(ordre);
  assert.equal(JSON.stringify({p,s}),avant);assert.equal(ecritures,0);
  pas();
  assert.ok(!view.attente);assert.equal(ctx.sel,selection);
  assert.equal(ecritures,annuler?0:1);
  assert.ok(Math.abs(s.mana-mana-0.61/60+(annuler?0:2))<1e-9);
  assert.deepEqual(net(s.played),{gorlok:1,bramm:1,...(annuler?{}:{fizzwick:1})});
  message='';agirFile(ordre);assert.equal(message,'');
  while(!s.end)C.tick(s,p.run,1/60);
  const profil=C.closeRun(p,s);
  assert.equal(profil.training.fizzwick||0,annuler?0:1);
  assert.ok(!profil.training.maribel);
 }
});
test('M1, vue 2D • état des voies, coût et manque viennent du moteur, sans rien y écrire ni toucher au relief ou à M2–M4',()=>{
 const noeud=()=>({dataset:{},style:{setProperty(k,v){this[k]=v}},attrs:{},toggleAttribute(k,v){this.attrs[k]=v},textes:{b:{},small:{},span:{},em:{}},querySelector(q){return this.textes[q]},classList:{on:new Set(),toggle(k,v){v?this.on.add(k):this.on.delete(k)},contains(k){return this.on.has(k)},add(k){this.on.add(k)},remove(k){this.on.delete(k)}}});
 const rangee={children:[0,1,2].map(noeud),firstElementChild:{localName:'div'}},jauge=noeud(),carte=noeud(),titre={textContent:'Soin'},w={};
 carte.dataset.index='0';carte.querySelector=()=>titre;
 const document={querySelector:q=>q==='#lignesM1'?rangee:q==='.deck [data-index].sel'&&carte.classList.contains('sel')?carte:null,querySelectorAll:()=>[carte],getElementById:()=>({parentElement:jauge})};
 vm.runInNewContext(readFileSync(new URL('../../m1/interface.js',import.meta.url),'utf8'),{window:w,document});
 const p=C.launch(C.create(),'m1','2027-01-01'),s=C.begin(p.run),B=C.sentier,dit=k=>rangee.children[k].textes.small.textContent;
 const lire=(sel=null)=>{const avant=JSON.stringify({p,s});w.M1_UI.maj(s,p.run,M.missions.m1,[],{attente:null});w.M1_UI.front(s,sel,B,p.run,C.waveTime);assert.equal(JSON.stringify({p,s}),avant)};
 assert.ok(C.deploy(s,p.run,0,1));let nue=0,prise=0,arrivee=0;
 for(let i=0;i<3600&&!s.end;i++){C.tick(s,p.run,1/60);if(i%15||s.end)continue;lire();
  for(const k of [0,1,2]){const rouges=s.troops.filter(u=>u.k===k&&u.hp>0&&u.red).length,amis=s.troops.filter(u=>u.k===k&&u.hp>0&&!u.red).length,t=dit(k);
   assert.equal(t==='Sans défense',!!rouges&&!amis);if(t==='Sans défense')nue++;
   if(/^(Prise|Ennemi) /.test(t)){assert.equal(t,B.postStatus(s.posts[k]));prise++}
   const m=/ · (\d+) s$/.exec(t);if(m){const v=p.run.waves.slice(s.wave).find(x=>x.lane===k);assert.equal(+m[1],Math.ceil(C.waveTime(v,s)-s.time));arrivee++}}}
 assert.ok(nue&&prise&&arrivee,[nue,prise,arrivee].join());
 // Coût et manque de la carte choisie.
 const q=C.launch(C.create(),'m1','2027-01-01'),r=C.begin(q.run),i=r.deck.slice(0,4).findIndex(id=>q.run.active[id].cost===3);carte.dataset.index=String(i);carte.classList.add('sel');
 for(const [mana,texte,court] of [[5,'−3 mana',false],[1.2,'Manque 2',true]]){r.mana=mana;w.M1_UI.maj(r,q.run,M.missions.m1,[],{attente:null});assert.equal(titre.textContent,texte);assert.equal(jauge.classList.contains('m1short'),court);assert.equal(jauge.style['--price'],'30%')}
 // La page n'habille que le M1 sans relief, et accepte un interface.js en cache sans cette rangée.
 assert.match(M.html,/if\(mission==='m1'&&!view\.trois\)\$\('#fight'\)\.classList\.add\('plat'\)/);assert.match(M.html,/if\(M1_UI\.front\)\{M1_UI\.front\(/);
 const css=M.html.slice(M.html.indexOf('/* M1 sans relief'),M.html.indexOf('</style>\n<div id="app">'));assert.ok(css.length>1000);
 for(const regle of css.replace(/\/\*[\s\S]*?\*\//g,'').matchAll(/([^{}]+)\{/g))if(!regle[1].trim().startsWith('@'))for(const x of regle[1].split(/,(?![^(]*\))/))assert.match(x.trim(),/^#fight\.plat /,x)
});

test('M1 · la pause 2D lit la figurine active et les seuils stricts, sans modifier la partie',()=>{
 const p=C.launch(C.create(),'m1','2027-01-01'),s=C.begin(p.run),view={trois:false};
 const element=()=>({dataset:{},classList:{toggle(){},remove(){}},querySelectorAll:()=>[]});
 const fiche=element(),buts=element(),w={};
 const document={querySelector:q=>q==='.m1fiche'?fiche:q==='.m1buts'?buts:null,querySelectorAll:()=>[],getElementById:()=>null};
 vm.runInNewContext(readFileSync(new URL('../../m1/interface.js',import.meta.url),'utf8'),{window:w,document});
 const ctx={s,p,view,missions:M.missions,window:w,M1_UI:w.M1_UI,sel:s.deck.indexOf('gorlok'),seals:{},short:id=>id,busteM1:id=>'portrait-'+id};
 const code=M.html.slice(M.html.indexOf('function pauseTactique('),M.html.indexOf('function fermerPause('));
 const {pauseTactique,lireTactique}=vm.runInNewContext(code+';({pauseTactique,lireTactique})',ctx);
 assert.ok(pauseTactique());
 p.feats=['m1.fast'];
 for(const [vie,temps,manques] of [[209,39.99,0],[208,39.99,1],[209,40,1],[208,40,2]]){
  s.hp[0]=vie;s.time=temps;
  const avant=JSON.stringify({s,p,view});
  lireTactique(document);
  assert.equal(JSON.stringify({s,p,view}),avant);
  assert.match(fiche.innerHTML,/portrait-gorlok/);
  assert.ok(fiche.innerHTML.includes('<dd>'+p.run.active.gorlok.hp+'</dd>'));
  assert.equal((buts.innerHTML.match(/class="rate"/g)||[]).length,manques);
  assert.match(buts.innerHTML,/Moins de 40 s ✓/);
 }
 ctx.sel=4;lireTactique(document);assert.ok(fiche.innerHTML.includes('portrait-'+p.run.leader));
 view.trois=true;assert.ok(!pauseTactique());
 view.trois=false;s.control=true;assert.ok(!pauseTactique());
 s.control=false;s.mission='m2';assert.ok(!pauseTactique());
});

test('M1 · la pause distingue la file temporaire de la possession sauvegardée',()=>{
 const p=C.launch(C.create(),'m1','2027-01-01'),s=C.begin(p.run);
 const extrait=(a,b)=>M.html.slice(M.html.indexOf('function '+a+'('),M.html.indexOf('function '+b+'('));
 const moteur=M.html.slice(M.html.indexOf('const data='),M.html.indexOf('const make=(w,h)=>'));
 const message=vm.runInNewContext(moteur+extrait('controleRepris','home')+extrait('messageReprise','pause')+';messageReprise',{structuredClone,Date,short:id=>id});
 const vue={attente:{id:'bramm',k:1}},normal='Bataille enregistrée';
 const avant=JSON.stringify({p,s,vue});
 assert.equal(message(true,s,{}),normal);
 assert.equal(message(true,s,{proposition:vue.attente}),normal);
 assert.match(message(true,s,vue),/bramm → Chaussée.*File non enregistrée.*Continuer.*rechargement/);
 assert.match(message(false,s,vue),/pas garantie.*File non enregistrée/);
 assert.equal(JSON.stringify({p,s,vue}),avant);
 assert.ok(C.deploy(s,p.run,4,2));s.control=true;
 assert.match(message(true,s,{}),/Ranulf · Racines/);
 assert.equal(message(false,s,{}),'La reprise n’est pas garantie');
 s.control=false;assert.equal(message(true,s,{}),normal);
 s.mission='m2';assert.equal(message(true,s,vue),normal);
});

test('M1 · le bilan ouvre la bonne fiche au prix du moteur, sans achat implicite',()=>{
 const w={};
 vm.runInNewContext(readFileSync(new URL('../../m1/interface.js',import.meta.url),'utf8'),{window:w});
 const p=M.create(),jeu=readFileSync(new URL('../../play.html',import.meta.url),'utf8');
 const choix=jeu.match(/^ recrue:(.+),$/m)[1];
 const prochaine=()=>vm.runInNewContext(choix,{p,units:M.units,owns:(p,k)=>Object.hasOwn(p.training,k),
  short:k=>k.toUpperCase(),price:k=>M.units[k].unlockCost});
 const lire=(recrue,eclats,lien=true)=>w.M1_UI.releve({recrue,eclats,lien,rang:{},lignes:[]},{});
 const r=prochaine(),avant=JSON.stringify(p);
 assert.equal(r.id,'ossuar');assert.equal(r.cost,70);
 assert.match(lire(r,70),/href="\.\/#collection\/ossuar" aria-label="Voir la fiche de OSSUAR · 70 éclats"/);
 assert.match(lire(r,55),/encore 15 ◆/);
 assert.doesNotMatch(lire(r,69)+lire(r,80,false)+lire(undefined,80),/<a /);
 assert.match(lire({nom:r.nom,cost:r.cost},80),/href="\.\/#collection"/);
 assert.equal(JSON.stringify(p),avant);
 p.shards=80;
 const achete=M.transact(p,{type:'recruit',id:r.id});
 assert.equal(achete.shards,10);assert.deepEqual(net(achete.army),net(p.army));
 p.training=achete.training;
 assert.match(lire(prochaine(),80),/href="\.\/#collection\/fenwick"/);
});
// Bruitages du M1 : recettes de son.js et choix du son, sur un contexte audio qui compte les sources.
function sonCompte(){
 let sources=0,t=1;const param=()=>new Proxy({value:0},{get:(o,k)=>k in o?o[k]:()=>{},set:(o,k,v)=>(o[k]=v,true)});
 const noeud=()=>({gain:param(),frequency:param(),Q:param(),connect(){},start(){sources++},stop(){}});
 class A{constructor(){this.state='running';this.sampleRate=100;this.destination={}}get currentTime(){return t}createDynamicsCompressor(){return noeud()}createGain(){return noeud()}createOscillator(){return noeud()}createBufferSource(){return noeud()}createBiquadFilter(){return noeud()}createBuffer(){return{getChannelData:()=>new Float32Array(100)}}resume(){}}
 const w={AudioContext:A};vm.runInNewContext(readFileSync(new URL('../../m1/son.js',import.meta.url),'utf8'),{window:w,setInterval(){},Math});
 const son=w.M1_SON();return{son,jouer(n,d){t+=1;const a=sources;son.jouer(n,d);return sources-a}}
}
test('M1 : chaque bruitage demandé existe, et aucun ne part son coupé ou contexte fermé',()=>{
 const lu=readFileSync(new URL('../../m1/sentier.js',import.meta.url),'utf8'),carte=vm.runInNewContext('('+lu.match(/const SONS = (\{.*?\});/)[1]+')');
 const noms=new Set([...Object.values(carte),'recu','riposte','eclat','fort','tir','coup','ruine','debris']),a=sonCompte();
 for(const n of noms)assert.equal(a.jouer(n,1),0,n+' avant ouverture');a.son.ouvrir();
 for(const n of noms){assert.ok(a.jouer(n,0)>0,n);assert.ok(a.jouer(n,1)>0,n)}
 a.son.volume({son:0});for(const n of noms)assert.equal(a.jouer(n,1),0,n+' à zéro')});
test('M1 sans WebGL : coup encaissé, gardé, riposte et coup dans le vide, lus sur le moteur',()=>{
 const h=C&&readFileSync(new URL('../../play.html',import.meta.url),'utf8'),code=h.slice(h.indexOf('const notesM1='),h.indexOf('function sound(type){'));
 const echange=regler=>{const p=C.launch(C.create(),'m1','2027-01-01'),s=C.begin(p.run),{faitSonore,notesM1}=vm.runInNewContext(code+';({faitSonore,notesM1})',{s}),sons=[];
  assert.ok(C.deploy(s,p.run,4,1));const u=s.troops.find(x=>x.hero);s.control=true;
  for(let i=0;i<7200&&!s.end&&!sons.length;i++){u.hp=u.max;regler(u);C.tick(s,p.run,1/60,{},(t,a,n,b)=>{const q=faitSonore(t,a,b);if(t==='GARDE'||t==='PARADE'||t==='hit'&&a.hero)sons.push(q)})}
  return sons.map(x=>x+(notesM1[x]===null?' muet':''))};
 assert.deepEqual(echange(()=>{}),['recu']);
 assert.deepEqual(echange(u=>{u.block=true;u.stamina=100}),['GARDE','garde muet']);
 assert.deepEqual(echange(u=>{u.parry=.2;u.stamina=100}),['PARADE']);
 const s={mission:'m1',control:true},{faitSonore,notesM1}=vm.runInNewContext(code+';({faitSonore,notesM1})',{s}),R={hero:true,atk:10,intent:{dmg:25}},e={red:true};
 faitSonore('swing',R);assert.equal(faitSonore('miss',R),'miss');assert.equal(notesM1.miss,null);assert.equal(faitSonore('hit',e,R),'hit');
 faitSonore('swing',R);assert.equal(faitSonore('hit',e,R),'riposte');assert.equal(faitSonore('hit',e,R),'hit');
 s.mission='m3';assert.equal(faitSonore('hit',R,e),'hit')});
test('M1 : chaque tireur a sa forme de projectile, et un tir de zone n’en lance qu’un',()=>{
 const vue=readFileSync(new URL('../../m1/sentier.js',import.meta.url),'utf8'),table=n=>vm.runInNewContext('('+vue.match(new RegExp('const '+n+' = (\\{[^}]*\\})'))[1]+')');
 const D=table('DISTANCE'),T=table('TIR'),H=table('VOL');
 assert.deepEqual(Object.keys(T).sort(),Object.keys(D).sort());
 for(const [id,f] of Object.entries(T)){assert.ok(H[f]>0,id);assert.equal(vue.split("n === '"+f+"'").length-1>=2,true,f+' : vol et impact dessinés')}
 assert.equal(new Set(['fizzwick','cinderpocket','marrow','willow','maribel'].map(id=>T[id])).size,5,'les cinq tireurs de départ se distinguent');
 assert.match(vue,/if \(meme\) meme\.arrivee\.push\(porte\)/);
 // Le rayon de l'anneau de zone est celui du moteur.
 assert.match(M.html,/nearby\(s,v,38,true\)/);assert.match(vue,/p\.pos > 60 \? -38 : 38/)});
