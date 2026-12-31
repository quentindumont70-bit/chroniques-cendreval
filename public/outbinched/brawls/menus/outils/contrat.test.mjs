// node --test outils/contrat.test.mjs : les menus disent exactement ce que dit le moteur publié.
import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {chargerMoteur} from './moteur.mjs';import {donnees} from './extraire-donnees.mjs';import {profilFictif} from './profil-fictif.mjs';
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
