import test from 'node:test';
import assert from 'node:assert/strict';
import { CARTES, estLibre, altitude, enBrume } from '../src/sim/cartes.js';
import * as M from '../src/sim/moteur.js';
import * as P from '../src/sim/progression.js';
import { creerIA, penser } from '../src/sim/ia.js';
import { UNITES, HEROS, ADVERSAIRES } from '../src/data/roster.js';
import { R, KITS, multNiveau, niveauDepuisXp, TALENTS } from '../src/sim/regles.js';
const camp = (ids = ['gorlok', 'kevin', 'fizzwick', 'maribel', 'marrow'], h = 'sevan_leader') => ({ unites: ids.map((id) => ({ id, niv: 1, talents: [] })), heros: { id: h, niv: 1 } });
const partie = (o = {}) => M.creer({ carteId: 'sentiers', graine: 4, camps: [camp(), camp()], ...o });
const jouer = (S, n, c) => { const tout = []; for (let i = 0; i < n; i++) { M.pas(S, typeof c === 'function' ? c(i) : c); tout.push(...S.ev); } return tout; };
const poser = (S, c, id, x, z, plus = {}) => { const K = S.camps[c]; K.unites[0] = { id, niv: 1, talents: plus.talents || [] }; K.main[0] = 0; K.mana = 10; const u = M.deployer(S, c, 0, M.optionsOuvertes(S, c)[0].cle); assert.equal(typeof u, 'object', String(u)); u.x = x; u.z = z; Object.assign(u, plus); return u; };

test('données : 27 unités, 12 héros dont 6 branchés, 15 adversaires', () => { assert.equal(Object.keys(UNITES).length, 27); assert.equal(Object.keys(HEROS).length, 12); assert.equal(ADVERSAIRES.length, 15); for (const k of Object.keys(KITS)) assert.ok(HEROS[k]); });
test('les cinq cartes sont équitables et toutes différentes', () => {
  const formes = new Set();
  for (const c of CARTES) {
    for (const s of [0, 1]) for (const o of c.options[s].flat()) { for (const p of o.pts) if (Math.hypot(p[0], Math.abs(p[1]) - 20) > 1.6) assert.ok(estLibre(c, p[0], p[1]), c.id + ' sort du terrain'); assert.equal(o.pts.at(-1)[2], c.ix[s ? 'T0' : 'T1']); }
    const l = (s) => c.options[s][c.ix[s ? 'T1' : 'T0']].map((o) => o.L.toFixed(1)).sort(); assert.deepEqual(l(0), l(1), c.id);
    const t = (s) => c.noeuds.map((n, i) => n.type + c.vers[s][i].toFixed(1)).sort(); assert.deepEqual(t(0), t(1), c.id);
    formes.add(c.noeuds.map((n) => n.type).sort().join() + c.routes.length);
  }
  assert.equal(formes.size, 5);
});
test('crête et brume existent là où elles sont annoncées', () => { const h = CARTES.find((c) => c.id === 'hauteurs'), b = CARTES.find((c) => c.id === 'boucle'); assert.ok(altitude(h, 0, 5) > 1.5); assert.equal(altitude(h, -8, 0), 0); assert.ok(enBrume(b, -6, 0)); assert.ok(!enBrume(b, 10.5, 10)); });
test('même graine, même bataille ; reprise en plein combat identique au bit près', () => {
  const f = (coupe) => { let S = partie({ graine: 99 }), ia = [creerIA(0, 'Rush'), creerIA(1, 'Turtle')]; for (let i = 0; i < 3600; i++) { ia.forEach((a) => penser(S, a, 1 / 60)); M.pas(S); if (i === coupe) { const t = JSON.stringify(S); S = JSON.parse(t); ia = JSON.parse(JSON.stringify(ia)); } } return JSON.stringify(S); };
  const a = f(-1); assert.equal(a, f(-1)); assert.equal(a, f(1500));
});
test('la sérialisation arrondie reste jouable jusqu’au bout', () => { let S = partie(), ia = [creerIA(0), creerIA(1)]; for (let i = 0; i < 1200; i++) { ia.forEach((a) => penser(S, a, 1 / 60)); M.pas(S); } S = M.restaurer(M.serialiser(S)); while (!S.fini) { ia.forEach((a) => penser(S, a, 1 / 60)); M.pas(S); } assert.ok([0, 1, -1].includes(S.fini.gagnant)); });
test('déployer coûte, tourne la main, et refuse hors zone ou sans mana', () => {
  const S = partie(), K = S.camps[0], o = M.optionsOuvertes(S, 0); assert.equal(o.length, 3); K.mana = 10; const c = UNITES[K.unites[K.main[0]].id].cost, av = K.main[0]; M.deployer(S, 0, 0, o[0].cle); assert.equal(K.mana, 10 - c); assert.notEqual(K.main[0], av);
  assert.equal(M.deployer(S, 0, 0, '99:0'), 'zone'); K.mana = 0; assert.equal(M.deployer(S, 0, 0, o[0].cle), 'mana');
});
test('prendre un camp ouvre de nouveaux déploiements avancés', () => { const S = partie(), i = CARTES[0].ix.O; const u = poser(S, 0, 'gorlok', -10, 0); const e = jouer(S, 240); assert.equal(S.noeuds[i].p, 0); assert.ok(e.some((x) => x.k === 'capture')); assert.ok(M.optionsOuvertes(S, 0).some((o) => o.noeud === i)); assert.ok(u.pv > 0); });
test('une veine accélère le mana', () => { const A = partie(), B = partie(); B.noeuds[CARTES[0].ix.VO].p = 0; jouer(A, 300); jouer(B, 300); assert.ok(B.camps[0].mana > A.camps[0].mana + 0.5); });
test('la provocation de Gorlok détourne les coups', () => { const S = partie(); poser(S, 1, 'skarn', 0, 5); const g = poser(S, 0, 'gorlok', 1.6, 3.4), k = poser(S, 0, 'kevin', 0, 4); const e = jouer(S, 120); assert.ok(e.filter((x) => x.k === 'coup' && x.u === g.n).length > 0); assert.equal(e.filter((x) => x.k === 'arme' && x.sur === k.n).length, 0); });
test('le voile absorbe aussi le poison (bogue historique du 26/07)', () => { const S = partie(), u = poser(S, 0, 'gorlok', -10, 0); u.voile = 30; u.dot = 10; u.dotT = 2; const pv = u.pv; jouer(S, 90); assert.equal(u.pv, pv); assert.ok(u.voile < 30); });
test('parade : aucun dégât, étourdissement 2,2 s, riposte doublée ; la garde épuise', () => {
  const S = partie(), h = M.herosDe(S, 0); h.x = 0; h.z = -8; assert.ok(M.posseder(S, 0, h.n)); const e = poser(S, 1, 'skarn', 0, -6.4); let pv = h.pv, ok = false, armeA = -1;
  for (let i = 0; i < 300 && !ok; i++) { const cmd = { mx: 0, mz: 0 }; if (e.etat === 'arme' && e.te < 0.12 && armeA < 0) { cmd.pare = true; cmd.garde = true; armeA = i; } M.pas(S, { 0: cmd }); if (S.ev.some((x) => x.k === 'parade')) ok = true; }
  assert.ok(ok); assert.equal(h.pv, pv); assert.ok(e.stun > 2); const av = e.pv; h.dir = 0; const ev = jouer(S, 40, (i) => ({ 0: { mx: 0, mz: 0, frappe: i === 0 } })); assert.ok(ev.some((x) => x.k === 'riposte')); assert.ok(av - e.pv >= h.atk * 1.9);
});
test('esquive : le coup annoncé passe dans le vide', () => { const S = partie(), h = M.herosDe(S, 0); h.x = 0; h.z = -8; M.posseder(S, 0, h.n); const e = poser(S, 1, 'skarn', 0, -6.4); const pv = h.pv; let fait = false; const ev = jouer(S, 90, () => { const c = { mx: 0, mz: -1 }; if (!fait && e.etat === 'arme' && e.te < 0.15) { c.esquive = true; fait = true; } else if (!fait) { c.mz = 0; } return { 0: c }; }); assert.ok(fait); assert.ok(ev.some((x) => x.k === 'esquive' || (x.k === 'vide' && x.u === e.n))); assert.equal(h.pv, pv); });
test('possession : communs refusés, fenêtre de 30 s deux fois, repos du héros', () => {
  const S = partie(), k = poser(S, 0, 'kevin', 0, -10), g = poser(S, 0, 'gorlok', 2, -10), h = M.herosDe(S, 0); assert.equal(M.peutPosseder(S, 0, k), 'commun'); assert.ok(M.posseder(S, 0, g.n)); assert.equal(S.camps[0].fenetres, 1);
  M.posseder(S, 0, h.n); assert.ok(h.poss && !g.poss); M.posseder(S, 0, g.n); assert.equal(S.camps[0].fenetres, 1, 'bascule libre dans la fenêtre'); assert.equal(M.peutPosseder(S, 0, h), 'attente');
  g.pv = g.pvM = 1e6; jouer(S, 31 * 60, { 0: { mx: 0, mz: 0 } }); assert.ok(!g.poss); assert.equal(S.camps[0].fenetre, 0);
});
test('mobile : le héros suit sa ligne et frappe sans joystick', () => { const S = partie(), h = M.herosDe(S, 0); M.router(S, 0, M.optionsOuvertes(S, 0)[1].cle); M.posseder(S, 0, h.n); const z = h.z; jouer(S, 200, { 0: { mx: 0, mz: 0, auto: true } }); assert.ok(h.z > z + 5); const e = poser(S, 1, 'gorlok', h.x, h.z + 3), pv = e.pv; jouer(S, 150, { 0: { mx: 0, mz: 0, auto: true } }); assert.ok(e.pv < pv); });
test('toutes les capacités des six héros se déclenchent', () => { for (const id of Object.keys(KITS)) for (const t of ['q', 'e', 'r']) { const S = partie({ camps: [camp(undefined, id), camp()] }), h = M.herosDe(S, 0); h.x = 0; h.z = -8; h.dir = 0; h.cq = h.ce = h.cr = 0; h.pv *= 0.5; const a = poser(S, 0, 'gorlok', 1.5, -8.5), e = poser(S, 1, 'bulmog', 0, -6.2); a.pv *= 0.5; M.posseder(S, 0, h.n); const av = JSON.stringify([e.pv, e.stun, e.magie, h.reducT, h.prov, a.reducT, a.pv, S.camps[0].corde]); assert.ok(M.competence(S, h, t), id + t); jouer(S, 110, { 0: { mx: 0, mz: 0 } }); assert.ok(h['c' + t] > 0); assert.notEqual(av, JSON.stringify([e.pv, 0, 0, 0, 0, 0, a.pv, 0]) + ''); } });
test('pulsation du tambour : cadence pour qui le tient', () => { const S = partie({ carteId: 'tambour' }), i = CARTES[4].ix.C; S.noeuds[i].p = 0; const h = M.herosDe(S, 0); const e = jouer(S, 20 * 60 + 2); assert.ok(e.some((x) => x.k === 'pulsation' && x.camp === 0)); assert.ok(h.hate > 6); });
test('sursaut : le Totem repousse et rend du mana une seule fois par seuil', () => { const S = partie(), T = S.camps[1]; T.pv = T.pvMax * 0.66 + 1; M.herosDe(S, 1).x = -10; M.herosDe(S, 1).z = 0; const u = poser(S, 0, 'skarn', 0, 17.2); T.mana = 1; const e = jouer(S, 200); assert.equal(e.filter((x) => x.k === 'sursaut').length, 1); assert.ok(u.pv < u.pvM); });
test('victoire, défaite et décision au temps', () => { let S = partie(); S.camps[1].pv = 0; M.pas(S); assert.equal(S.fini.gagnant, 0); S = partie(); S.camps[0].pv = 0; M.pas(S); assert.equal(S.fini.gagnant, 1); S = partie(); S.camps[0].pv = 500; S.tick = R.finMax * 60; M.pas(S); assert.deepEqual([S.fini.gagnant, S.fini.par], [1, 'temps']); });
test('formules de progression validées le 25/07', () => { assert.equal(niveauDepuisXp(0), 1); assert.ok(Math.abs(multNiveau(2) - 1.024) < 0.001); assert.ok(Math.abs(multNiveau(200) - 1.161) < 0.002); });
test('progression : gains, butin choisi une fois, talents repensables, déblocage payé', () => {
  const p = P.neuf(), S = partie(); S.camps[1].pv = 0; M.pas(S); const e0 = p.eclats; const g = P.conclure(p, S, { carteId: 'sentiers', difficulte: 'normal' }, () => 0.9); assert.ok(g.premier && p.eclats > e0 && p.unites.gorlok.xp > 0); assert.equal(p.butin.length, 3); assert.ok(P.choisirButin(p, 1)); assert.equal(P.choisirButin(p, 1), null);
  assert.equal(P.talent(p, 'gorlok', 1, 'rancune'), false); p.unites.gorlok.xp = 500; assert.ok(P.talent(p, 'gorlok', 0, 'peau')); assert.ok(P.talent(p, 'gorlok', 0, 'rang')); assert.equal(P.equipeDe(p).unites[0].talents[0], 'rang');
  p.eclats = 70; assert.ok(P.debloquer(p, 'ossuar')); assert.equal(p.eclats, 0); assert.equal(P.debloquer(p, 'grumsh'), false); assert.ok(P.placer(p, 0, 'ossuar')); assert.equal(new Set(p.equipe).size, 5);
});
test('adversaire toujours au même niveau que toi', () => { const p = P.neuf(); for (const id of p.equipe) p.unites[id].xp = 400; const e = P.equipeAdverse(p, 'Orc', () => 0.3), n = P.equipeDe(p).unites[0].niv; assert.ok(e.unites.every((u) => u.niv === n)); assert.equal(new Set(e.unites.map((u) => u.id)).size, 5); assert.equal(e.unites.reduce((a, u) => a + u.talents.length, 0), 0); });
test('sauvegarde : aller-retour, secours si corrompue, import refusé si altéré', () => {
  const m = new Map(), st = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }, p = P.neuf(); p.eclats = 7; assert.ok(P.ecrire(st, p)); p.eclats = 9; P.ecrire(st, p); assert.equal(P.lire(st).eclats, 9); m.set(P.CLE, 'abc|{"v":1'); assert.equal(P.lire(st).eclats, 7);
  const t = P.exporter(p); assert.equal(P.importer(t).eclats, 9); assert.equal(P.importer(t.replace('"eclats":9', '"eclats":999')), null); assert.equal(P.lire({ getItem() { throw 1; } }).eclats, 60);
});
test('talents : chaque effet annoncé a un code', async () => { const { readFileSync } = await import('node:fs'); const src = readFileSync(new URL('../src/sim/moteur.js', import.meta.url), 'utf8'); for (const f of Object.values(TALENTS)) for (const t of f.flat()) assert.ok(src.includes(`'${t.id}'`), t.id); });
