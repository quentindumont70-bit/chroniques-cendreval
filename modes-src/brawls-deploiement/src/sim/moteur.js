// Moteur de bataille déterministe : pas fixe, hasard semé, état en JSON pur (sauvegardable en pleine partie).
// Ni DOM, ni horloge, ni Math.random. L'IA et le joueur passent par les mêmes commandes.
import { UNITES, HEROS } from '../data/roster.js';
import { carte, estLibre, enBrume, altitude, ligneLibre, chemin, troncon } from './cartes.js';
import { DT, ECHELLE, R, KITS, GESTES, TALENTS, CALAGE, famille, multNiveau } from './regles.js';

const H = Math.hypot, borne = (v, a, b) => (v < a ? a : v > b ? b : v);
export function alea(S) { // mulberry32, état dans S.graine
  S.graine = (S.graine + 0x6D2B79F5) | 0; let t = S.graine;
  t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const ev = (S, k, o) => { S.ev.push({ k, ...o }); };

/** camp = { unites:[{id,niv,talents:[a,b]}], heros:{id,niv}, regen? } */
export function creer({ carteId, graine, camps }) {
  const C = carte(carteId);
  const S = {
    v: 1, carteId: C.id, graine: graine | 0, tick: 0, t: 0, fini: null, suivant: 1, ev: [], unites: [], tirs: [], zones: [], pulse: 20,
    noeuds: C.noeuds.map((n) => ({ p: n.type === 'totem' ? (n.id === 'T0' ? 0 : 1) : -1, c: 0, qui: -1, cd: 0 })),
    camps: camps.map((k, i) => ({
      unites: k.unites, heros: k.heros, regen: k.regen || 1, mana: R.manaDepart, pv: R.totemPv, pvMax: R.totemPv, cd: 0,
      main: [], pile: [], retourHeros: 0, posseder: 0, fenetres: R.fenetres, fenetre: 0, crep: 0, corde: 0,
      stats: { deployees: 0, perdues: 0, eliminations: 0, degats: 0, soins: 0, captures: 0, parades: 0, totem: 0, parUnite: {} }, camp: i,
    })),
  };
  for (const K of S.camps) { K.pile = melange(S, K.unites.map((_, i) => i)); while (K.main.length < Math.min(R.main, K.unites.length)) K.main.push(K.pile.shift()); invoquerHeros(S, K.camp); }
  return S;
}
function melange(S, a) { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(alea(S) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

const a2 = (u, id) => u.tal && u.tal.includes(id);
function base(S, camp, x, z) {
  return { n: S.suivant++, camp, x, z, dir: camp ? Math.PI : 0, pts: [], pi: 0, lat: 0, etat: 'marche', te: 0, cd: 0.4, cible: 0, stun: 0, len: 0, lenF: 0, dot: 0, dotT: 0, dotPar: 0, voile: 0, marque: 0, magie: 0, usure: 0, usureT: 0, dur: 0, fixe: 0, coups: 0, hate: 0, reduc: 0, reducT: 0, prov: 0, ignore: 0, ignoreT: 0, avance: 0, ne: S.t };
}
function creerUnite(S, camp, slot, opt, x, z) {
  const K = S.camps[camp], d = UNITES[slot.id], m = multNiveau(slot.niv), h = HEROS[K.heros.id], tal = slot.talents || [];
  const has = (t) => tal.includes(t), u = base(S, camp, x, z);
  const k = CALAGE.unites[slot.id] || {};
  let pv = d.hp * m * (d.role === 'tank' ? CALAGE.tankPv : 1) * (k.pv || 1), atk = d.atk * m * (k.atk || 1), soin = (d.heal || 0) * m * CALAGE.soin;
  if (h.race === d.race) { if (K.heros.id === 'sevan_leader') pv *= 1.08; if (K.heros.id === 'halgrim_leader') pv *= 1.1; }
  if (has('peau')) pv *= 1.18; if (has('coeur')) pv *= 1.25; if (has('lourde')) atk *= 1.12; if (has('mains')) soin *= 1.15;
  Object.assign(u, { id: slot.id, role: d.role, pv, pvM: pv, atk, soin, crit: d.critChance || 0, cad: d.atkSpd * (has('cadence') ? 1.13 : 1), portee: Math.max(1.75, d.range * ECHELLE) * (has('allonge') ? 1.15 : 1), vit: d.spd * ECHELLE * 1.12 * (has('semelles') ? 1.22 : has('allonge') ? 1.1 : 1), tal, rare: d.rarity !== 'common', dist: d.range > 45 });
  if (has('rang')) u.voile = pv * 0.22;
  u.pts = opt.pts; u.pi = opt.debut; u.lat = (alea(S) - 0.5) * 1.5;
  return u;
}
export function invoquerHeros(S, camp) {
  const K = S.camps[camp], C = carte(S.carteId), k = KITS[K.heros.id], m = multNiveau(K.heros.niv), T = C.noeuds[C.ix[camp ? 'T1' : 'T0']], s = camp ? -1 : 1;
  const u = base(S, camp, T.x + 1.6, T.z + s * 1.6), d = HEROS[K.heros.id];
  Object.assign(u, { id: K.heros.id, heros: true, role: 'heros', pv: k.pv * 1.55 * m, pvM: k.pv * 1.55 * m, atk: k.atk * m, soin: 0, crit: 0, cad: 1.15, portee: d.id === 'isolde_leader' || d.id === 'sanchez_leader' ? 5 : 1.9, vit: 26 * ECHELLE * 1.12 * k.vit, tal: [], rare: true, dist: d.id === 'isolde_leader' || d.id === 'sanchez_leader', cq: 3, ce: 6, cr: 25, end: R.endurance, garde: true, recus: [] });
  S.unites.push(u); K.retourHeros = 0; ev(S, 'heros', { u: u.n, x: u.x, z: u.z }); return u;
}
export const herosDe = (S, camp) => S.unites.find((u) => u.heros && u.camp === camp);
export const unite = (S, n) => S.unites.find((u) => u.n === n);
export function optionsOuvertes(S, camp) { const C = carte(S.carteId); return C.noeuds.flatMap((n, i) => (S.noeuds[i].p === camp && n.type !== 'veine' && n.type !== 'tambour' ? C.options[camp][i] : [])); }

// ---------- commandes ----------
export function deployer(S, camp, emplacement, cle) {
  const K = S.camps[camp], idx = K.main[emplacement]; if (S.fini || idx === undefined) return 'vide';
  const slot = K.unites[idx], d = UNITES[slot.id], opt = optionsOuvertes(S, camp).find((o) => o.cle === cle);
  if (!opt) return 'zone'; if (K.mana < d.cost) return 'mana';
  if (S.unites.filter((u) => u.camp === camp && !u.heros).length >= R.plafond) return 'plafond';
  K.mana -= d.cost; K.pile.push(idx); K.main[emplacement] = K.pile.shift();
  const u = creerUnite(S, camp, slot, opt, opt.x + (alea(S) - 0.5), opt.z + (alea(S) - 0.5)); S.unites.push(u);
  K.stats.deployees++; stat(K, slot.id).deployees++;
  ev(S, 'deploie', { u: u.n, id: u.id, camp, x: u.x, z: u.z }); return u;
}
function stat(K, id) { return (K.stats.parUnite[id] ||= { deployees: 0, degats: 0, soins: 0, eliminations: 0 }); }
/** Envoie le héros sur une route : il rejoint le noeud de départ puis la suit. */
export function router(S, camp, cle) {
  const u = herosDe(S, camp), C = carte(S.carteId), opt = optionsOuvertes(S, camp).find((o) => o.cle === cle); if (!u || !opt) return false;
  let best = null; C.routes.forEach((r) => r.pts.forEach((p, i) => { const d = H(p[0] - u.x, p[1] - u.z); if (!best || d < best.d) best = { d, r, i }; }));
  const vers = opt.noeud, N = C.noeuds[vers];
  if (H(N.x - u.x, N.z - u.z) < N.r + 1) { u.pts = opt.pts; u.pi = opt.debut; }
  else {
    const essais = [best.r.a, best.r.b].map((n) => {
      const t = troncon(C, best.r, n === best.r.a ? best.r.b : best.r.a), i0 = n === best.r.a ? t.length - best.i : best.i;
      const suite = n === vers ? [] : chemin(C, n, vers); return suite && { pts: [...t.slice(borne(i0, 0, t.length - 1)), ...suite] };
    }).filter(Boolean).sort((a, b) => a.pts.length - b.pts.length);
    u.pts = [...essais[0].pts, ...opt.pts]; u.pi = 0;
  }
  u.garde = false; ev(S, 'route', { u: u.n, camp }); return true;
}
export function peutPosseder(S, camp, u) {
  const K = S.camps[camp]; if (!u || u.camp !== camp || S.fini) return 'non';
  if (u.heros) return K.posseder > 0 ? 'attente' : 'oui';
  if (!u.rare) return 'commun'; if (K.fenetre > 0) return 'oui'; return K.fenetres > 0 ? 'oui' : 'epuise';
}
export function posseder(S, camp, n) {
  const u = unite(S, n), K = S.camps[camp]; if (peutPosseder(S, camp, u) !== 'oui') return false;
  relacher(S, camp, true);
  if (!u.heros && K.fenetre <= 0) { K.fenetre = R.fenetre; K.fenetres--; }
  u.poss = true; u.end = R.endurance; u.pare = 0; u.esq = 0; u.enGarde = false; u.etat = 'libre'; u.te = 0; u.combo = 0; if (!u.heros) u.cq = u.cq || 0;
  u.recus = u.recus || []; ev(S, 'possede', { u: n }); return true;
}
export function relacher(S, camp, bascule) {
  const u = S.unites.find((x) => x.poss && x.camp === camp); if (!u) return;
  u.poss = false; u.enGarde = false; u.etat = 'marche'; u.te = 0;
  if (u.heros) S.camps[camp].posseder = KITS[u.id].repos;
  if (u.pts.length) { let b = 1e9; u.pts.forEach((p, i) => { const d = H(p[0] - u.x, p[1] - u.z); if (d <= b) { b = d; u.pi = Math.min(i + 1, u.pts.length - 1); } }); }
  if (!bascule) ev(S, 'relache', { u: u.n });
}

// ---------- combat ----------
const vivant = (u) => u && u.pv > 0;
const insensible = (u) => u.id === 'sevan' || (u.id === 'ossuar' && u.pv < u.pvM * 0.4) || (u.id === 'halgrim_leader' && u.reducT > 0 && u.reduc >= 0.6);
function ralentir(u, f, d) { if (!insensible(u)) { u.lenF = Math.max(u.len > 0 ? u.lenF : 0, f); u.len = Math.max(u.len, d); u.magie = Math.max(u.magie, d); } }
function etourdir(S, u, d) { if (insensible(u)) return; u.stun = Math.max(u.stun, d); if (!u.poss) { u.etat = 'marche'; u.te = 0; } ev(S, 'etourdi', { u: u.n, d }); }
function boostAtk(S, a) {
  const K = S.camps[a.camp]; let f = 1, aura = 0;
  for (const o of S.unites) if (o.camp === a.camp && o !== a && (o.id === 'fenwick' || o.id === 'rooke') && H(o.x - a.x, o.z - a.z) < 4.5 * (a2(o, 'voix') ? 1.3 : 1)) aura = Math.max(aura, (o.id === 'fenwick' ? 0.15 : 0.12) * (a2(o, 'crescendo') ? 1.3 : 1));
  f += aura;
  if (K.heros.id === 'grimjaw_leader') f *= 1 + 0.2 * borne((1 - K.pv / K.pvMax) / 0.8, 0, 1); // [doc] +20 % au plus, à 20 % de PV de Totem
  return f;
}
const cadence = (S, u) => u.cad * (u.hate > 0 ? 1.25 : 1) * (S.camps[u.camp].crep > 0 ? 1.1 : 1);
export function blesser(S, a, c, brut, o = {}) {
  if (!vivant(c)) return 0; let d = brut;
  if (c.poss && !o.pur) {
    if (c.esq > 0) { ev(S, 'esquive', { u: c.n, x: c.x, z: c.z }); return 0; }
    if (c.pare > 0) {
      ev(S, 'parade', { u: c.n, x: c.x, z: c.z }); S.camps[c.camp].stats.parades++; c.end = Math.min(R.endurance, c.end + 30); c.pare = 0.12;
      if (a && vivant(a)) { if (o.tir) { const V = { n: S.suivant++, de: c.n, camp: c.camp, x: c.x, z: c.z, y: 1.2, vers: a.n, d: brut * 1.2, v: 17, r: 0, id: a.id, renvoi: 1 }; S.tirs.push(V); } else { a.stun = Math.max(a.stun, R.etourdi); a.ouvert = R.etourdi; a.etat = 'marche'; a.te = 0; ev(S, 'etourdi', { u: a.n, d: R.etourdi }); } }
      return 0;
    }
    if (c.enGarde) { c.end -= d * 0.9; d *= 0.22; ev(S, 'garde', { u: c.n, x: c.x, z: c.z }); if (c.end <= 0) { c.end = 0; c.enGarde = false; c.stun = 1; ev(S, 'brise', { u: c.n }); } }
  }
  if (c.marque > 0) d *= 1.2; d *= 1 + 0.03 * (c.usureT > 0 ? c.usure : 0);
  if (c.id === 'grumsh') { d *= 1 - Math.min(0.3, c.dur * 0.02); c.dur++; }
  if (c.id === 'thornbark') d *= 1 - Math.min(0.35, c.fixe * 0.07);
  if (a2(c, 'serre') && c.pv < c.pvM / 2) d *= 0.8;
  if (c.reducT > 0) d *= 1 - c.reduc;
  if (a && a2(a, 'finisseur') && c.pv < c.pvM * 0.35) d *= 1.3;
  if (a && a.id === 'isolde_leader' && c.magie > 0) d *= 1.25;
  const abs = Math.min(c.voile, d); c.voile -= abs; const reel = Math.min(c.pv, d - abs); c.pv -= d - abs; c.touche = 0.16;
  if (c.recus) { c.recus.push(+S.t.toFixed(2)); if (c.recus.length > 12) c.recus.shift(); }
  ev(S, 'coup', { u: c.n, de: a ? a.n : 0, x: c.x, z: c.z, d: Math.round(d), crit: !!o.crit, fort: d > 34, voile: abs > 0, pur: !!o.pur });
  if (a) {
    const K = S.camps[a.camp]; K.stats.degats += reel; if (!a.heros) stat(K, a.id).degats += reel;
    if (a.id === 'marrow') soigner(S, a, a, reel * 0.25, true);
    if (!o.tir && a2(c, 'rancune') && !o.renvoi) blesser(S, c, a, brut * 0.18, { renvoi: 1, pur: 1 });
  }
  if (c.pv <= 0) mourir(S, c, a);
  return reel;
}
function mourir(S, c, a) {
  c.pv = 0; const K = S.camps[c.camp];
  if (K.corde > 0 && !c.heros) { const h = herosDe(S, c.camp); if (h && h !== c && H(h.x - c.x, h.z - c.z) < 14) { K.corde = 0; c.pv = c.pvM * 0.3; c.x = h.x + 0.7; c.z = h.z; c.dot = c.dotT = 0; ev(S, 'corde', { u: c.n, x: c.x, z: c.z }); return; } }
  if (!c.heros) K.stats.perdues++;
  if (a2(c, 'dernier')) for (const o of S.unites) if (o.camp === c.camp && o !== c && H(o.x - c.x, o.z - c.z) < 4.5) soigner(S, c, o, o.pvM * 0.18);
  if (c.poss) relacher(S, c.camp);
  if (c.heros) { K.retourHeros = R.retourHeros; }
  if (a) { const A = S.camps[a.camp]; A.stats.eliminations++; if (!a.heros) stat(A, a.id).eliminations++; if (a2(a, 'souffle')) soigner(S, a, a, a.pvM * 0.25, true); }
  ev(S, 'mort', { u: c.n, id: c.id, camp: c.camp, x: c.x, z: c.z, de: a ? a.n : 0, deId: a ? a.id : '' });
}
function soigner(S, a, c, v, discret) {
  if (!vivant(c)) return; const r = Math.min(v, c.pvM - c.pv); c.pv += r;
  if (a2(a, 'deborde') && v > r) c.voile = Math.min(c.pvM * 0.4, c.voile + (v - r) * 0.4);
  if (a2(a, 'purge')) { c.dotT = 0; c.len = 0; }
  const K = S.camps[a.camp]; K.stats.soins += r; if (!a.heros) stat(K, a.id).soins += r;
  if (!discret && r > 0.5) ev(S, 'soin', { u: c.n, de: a.n, x: c.x, z: c.z, d: Math.round(r) });
}
function frapperTotem(S, a, d) {
  const K = S.camps[1 - a.camp], A = S.camps[a.camp]; if (a2(a, 'casse')) d *= 1.4; if (S.t > R.finNormale) d *= 1.5;
  d *= R.totemArmure; const avant = K.pv; K.pv = Math.max(0, K.pv - d); A.stats.totem += avant - K.pv; if (!a.heros) stat(A, a.id).degats += avant - K.pv;
  const C = carte(S.carteId), T = C.noeuds[C.ix[a.camp ? 'T0' : 'T1']]; ev(S, 'totem', { camp: 1 - a.camp, x: T.x, z: T.z, d: Math.max(1, Math.round(d)) });
  for (const q of R.sursaut) if (K.pv > 0 && avant > K.pvMax * q && K.pv <= K.pvMax * q) {
    K.mana = Math.min(R.manaMax, K.mana + R.sursautMana); ev(S, 'sursaut', { camp: K.camp, x: T.x, z: T.z });
    for (const o of [...S.unites]) if (o.camp !== K.camp && o.pv > 0 && H(o.x - T.x, o.z - T.z) < 9) { blesser(S, null, o, R.sursautDegats, { tir: 1, pur: 1 }); etourdir(S, o, 1.6); }
  }
  if (avant > K.pvMax / 2 && K.pv <= K.pvMax / 2 && K.heros.id === 'sanchez_leader') { K.crep = 8; ev(S, 'crepuscule', { camp: K.camp }); }
}
/** Effets à l'impact d'une attaque ordinaire (mêlée ou tir). */
function impact(S, a, c, d, o = {}) {
  let f = 1, crit = false;
  if (a.crit && alea(S) < a.crit) { f = 2; crit = true; }
  if (c.ouvert > 0 && a.poss) { f *= R.riposte; c.ouvert = 0; crit = true; ev(S, 'riposte', { u: c.n, x: c.x, z: c.z }); }
  blesser(S, a, c, d * f, { ...o, crit });
  if (a.id === 'bramm') { c.usure = Math.min(5, (c.usureT > 0 ? c.usure : 0) + 1); c.usureT = 5; }
  if (a.id === 'korrin') { c.marque = 4; c.magie = 4; }
  if (a.id === 'willow') { c.dotT = R.dot; c.dot = UNITES.willow.dot * (a.atk / UNITES.willow.atk); c.dotPar = a.n; c.magie = Math.max(c.magie, 3); }
  if (a.id === 'tumba') ralentir(c, 0.35 * (a2(a, 'crescendo') ? 1.3 : 1), R.ralenti);
  if (a.id === 'fizzwick') { const j = alea(S); if (j < 0.33) ralentir(c, 0.3, 1.2); else if (j < 0.6) blesser(S, a, c, d * 0.35, { tir: 1, pur: 1 }); }
}
function eclat(S, a, x, z, r, d, sauf) { for (const o of [...S.unites]) if (o.camp !== a.camp && o !== sauf && vivant(o) && H(o.x - x, o.z - z) < r) blesser(S, a, o, d, { tir: 1 }); }
function attaquer(S, u, c, C) { // fin de l'armement : le coup part
  let d = u.atk * boostAtk(S, u), r = 0; u.coups++;
  if (u.id === 'cinderpocket') { d *= 1 + 0.5 * borne((S.t - (u.dernier || 0) - 0.7) / 3, 0, 1); u.dernier = S.t; }
  if (UNITES[u.id]?.splash) r = 2.1; let nova = false; if (u.id === 'lysander' && u.coups % 4 === 0) { nova = true; r = 3.2; d *= 1.8; }
  if (u.dist && altitude(C, u.x, u.z) > 1.2 && altitude(C, c.x, c.z) < 0.6) d *= 1.15;
  if (u.dist) { S.tirs.push({ n: S.suivant++, de: u.n, camp: u.camp, x: u.x, z: u.z, y: 1.3, vers: c.n, vx: c.x, vz: c.z, d, v: UNITES[u.id]?.splash ? 10 : 15, r, id: u.id, nova }); ev(S, 'tir', { u: u.n, id: u.id, x: u.x, z: u.z }); }
  else if (H(c.x - u.x, c.z - u.z) <= u.portee + 0.75) { impact(S, u, c, d); if (r) eclat(S, u, c.x, c.z, r, d * 0.5, c); } else ev(S, 'vide', { u: u.n });
}
function porteeDe(C, u) { let p = u.portee; if (u.dist) { if (enBrume(C, u.x, u.z)) p = Math.max(2.4, p * 0.65); else if (altitude(C, u.x, u.z) > 1.2) p *= 1.25; } return p; }
function chercher(S, C, u, p) {
  const melee = !u.dist, vue = melee ? 4.4 : p; let best = null, bs = 1e9;
  for (const o of S.unites) {
    if (o.camp === u.camp || o.pv <= 0 || (u.ignoreT > 0 && u.ignore === o.n)) continue;
    const d = H(o.x - u.x, o.z - u.z); if (d > vue + 0.4) continue;
    let s = d; if (o.id === 'gorlok' && d < 4.6) s -= 6; if (o.prov > 0 && d < 5.5) s -= 9; if (o.n === u.cible) s -= 0.8;
    if (s < bs && (!melee || d < 1.9 || ligneLibre(C, u.x, u.z, o.x, o.z))) { bs = s; best = o; }
  }
  return best;
}
function bouger(S, C, u, dx, dz, v) {
  const X = u.x + dx * v * DT, Z = u.z + dz * v * DT;
  if (estLibre(C, X, Z)) { u.x = X; u.z = Z; } else if (estLibre(C, X, u.z)) u.x = X; else if (estLibre(C, u.x, Z)) u.z = Z; else if (!estLibre(C, u.x, u.z)) { u.x = X; u.z = Z; }
}
const tourner = (u, x, z, k = 0.2) => { let d = Math.atan2(x - u.x, z - u.z) - u.dir; d = Math.atan2(Math.sin(d), Math.cos(d)); u.dir += d * k; };
function vitesse(S, u) {
  let v = u.vit * (u.len > 0 ? 1 - u.lenF : 1) * (u.hate > 0 ? 1.12 : 1);
  if (S.tick % 15 === u.n % 15) u.pas = S.unites.some((o) => o.camp === u.camp && o !== u && a2(o, 'marche') && H(o.x - u.x, o.z - u.z) < 4.5);
  return u.pas ? v * 1.12 : v;
}
function soutien(S, u) { // soigneurs et Véranne : renvoie true si le geste part
  if (u.soin) {
    const r = Math.max(4, u.portee), L = S.unites.filter((o) => o.camp === u.camp && o.pv < o.pvM - 2 && H(o.x - u.x, o.z - u.z) < r).sort((a, b) => a.pv / a.pvM - b.pv / b.pvM);
    if (!L.length) return false; const f = HEROS[S.camps[u.camp].heros.id].race === 'Elfe' && UNITES[u.id].race === 'Elfe' ? 1.12 : 1;
    soigner(S, u, L[0], u.soin * f); if (a2(u, 'deux') && L[1]) soigner(S, u, L[1], u.soin * f * 0.45); tourner(u, L[0].x + 0.01, L[0].z, 0.6); return true;
  }
  return false;
}
function auto(S, C, u) {
  const p = porteeDe(C, u);
  if (u.etat === 'arme') { // coup annoncé : la cible peut réagir
    const c = unite(S, u.cible); if (!vivant(c)) { u.etat = 'marche'; u.te = 0; return; }
    tourner(u, c.x, c.z, 0.12); u.te -= DT; if (u.te <= 0) { u.etat = 'marche'; u.cd = 1 / cadence(S, u); u.gel = 0.22; attaquer(S, u, c, C); } return;
  }
  if (u.gel > 0) { u.gel -= DT; return; }
  if (u.heros) sortsAuto(S, C, u);
  if (u.id === 'veranne' && S.t > (u.voileA || 0)) { const o = S.unites.filter((o) => o.camp === u.camp && o.voile < 1 && H(o.x - u.x, o.z - u.z) < u.portee * (a2(u, 'voix') ? 1.3 : 1)).sort((a, b) => a.pv - b.pv)[0]; if (o) { o.voile = 25 * multNiveau(S.camps[u.camp].unites.find((s) => s.id === 'veranne').niv) * (a2(u, 'crescendo') ? 1.3 : 1); u.voileA = S.t + 3.4; ev(S, 'voile', { u: o.n, de: u.n, x: o.x, z: o.z }); } }
  if (u.cd <= 0 && soutien(S, u)) { u.cd = 1 / cadence(S, u); u.gel = 0.2; return; }
  let c = unite(S, u.cible); if (!vivant(c) || S.tick % 10 === u.n % 10) { c = chercher(S, C, u, p); u.cible = c ? c.n : 0; }
  if (c) {
    const d = H(c.x - u.x, c.z - u.z);
    if (d <= p) { u.fixe += DT; tourner(u, c.x, c.z); if (u.cd <= 0) { u.etat = 'arme'; u.te = c.poss ? (u.dist ? 0.5 : u.atk > 17 ? 0.72 : 0.58) : 0.26; ev(S, 'arme', { u: u.n, sur: c.n, d: u.te, poss: !!c.poss }); } return; }
    if (!u.dist) { u.fixe = 0; u.avance = d < (u.dMin || 99) - 0.05 ? 0 : u.avance + DT; u.dMin = Math.min(d, u.dMin || 99); if (u.avance > 1.2) { u.ignore = c.n; u.ignoreT = 3; u.cible = 0; u.avance = 0; u.dMin = 99; return; } tourner(u, c.x, c.z); bouger(S, C, u, (c.x - u.x) / d, (c.z - u.z) / d, vitesse(S, u)); return; }
  }
  u.dMin = 99; u.avance = 0;
  const T = C.noeuds[C.ix[u.camp ? 'T0' : 'T1']], dT = H(T.x - u.x, T.z - u.z);
  if (dT <= p + 1.7) { u.fixe += DT; tourner(u, T.x, T.z); if (u.cd <= 0) { u.cd = 1 / cadence(S, u); u.gel = 0.25; frapperTotem(S, u, u.atk * boostAtk(S, u)); ev(S, 'frappe', { u: u.n }); } return; }
  marcher(S, C, u, 1);
}
function marcher(S, C, u, f) {
  if (u.garde || !u.pts.length) { u.fixe += DT; return false; }
  for (let i = 0; i < C.noeuds.length; i++) { const N = C.noeuds[i], q = S.noeuds[i]; if (N.type !== 'totem' && q.p !== u.camp && H(N.x - u.x, N.z - u.z) < N.r * 0.62 && !u.ignoreNoeud) { u.fixe += DT; return false; } } // tient le noeud le temps de le prendre
  if ((u.role === 'healer' || u.role === 'support') && !u.poss) { // reste un pas derrière la ligne
    const dv = devant(S, u); if (dv && H(dv.x - u.x, dv.z - u.z) < 2.6 && u.vit > dv.vit * 0.8) { u.fixe += DT; return false; }
  }
  let g = u.pts[u.pi]; if (!g) { u.pi = u.pts.length - 1; g = u.pts[u.pi]; }
  const s = u.pts[Math.min(u.pi + 1, u.pts.length - 1)], lx = s[1] - g[1], lz = g[0] - s[0], l = H(lx, lz) || 1, gx = g[0] + lx / l * u.lat * 0.7, gz = g[1] + lz / l * u.lat * 0.7;
  const d = H(gx - u.x, gz - u.z); if (d < (g[2] >= 0 && C.noeuds[g[2]].type === 'totem' ? 3 : 0.8) && u.pi < u.pts.length - 1) u.pi++;
  if (d > 0.15) { tourner(u, gx, gz, 0.14); bouger(S, C, u, (gx - u.x) / d, (gz - u.z) / d, vitesse(S, u) * f); } u.fixe = 0; return true;
}
function devant(S, u) { let b = null; for (const o of S.unites) if (o.camp === u.camp && o !== u && o.role !== 'healer' && o.role !== 'support' && !(o.garde) && H(o.x - u.x, o.z - u.z) < 5 && (o.z - u.z) * (u.camp ? -1 : 1) > -0.4) if (!b || H(o.x - u.x, o.z - u.z) < H(b.x - u.x, b.z - u.z)) b = o; return b; }

// ---------- héros : capacités ----------
const proches = (S, u, r, amis) => S.unites.filter((o) => (o.camp === u.camp) === !!amis && o !== u && vivant(o) && H(o.x - u.x, o.z - u.z) < r);
function viser(S, u, r, cone = 0.2) { // cible devant, sinon la plus proche
  let b = null, bs = 1e9; for (const o of proches(S, u, r)) { const d = H(o.x - u.x, o.z - u.z), c = ((o.x - u.x) * Math.sin(u.dir) + (o.z - u.z) * Math.cos(u.dir)) / (d || 1), s = d - (c > cone ? 6 : 0); if (s < bs) { bs = s; b = o; } } return b;
}
function bond(S, C, u, dist, dx = Math.sin(u.dir), dz = Math.cos(u.dir)) { for (let i = 0; i < dist / 0.3; i++) { if (!estLibre(C, u.x + dx * 0.3, u.z + dz * 0.3)) break; u.x += dx * 0.3; u.z += dz * 0.3; } }
export function competence(S, u, t) {
  const C = carte(S.carteId), K = S.camps[u.camp], cle = 'c' + t; if (u[cle] > 0 || u.stun > 0 || !vivant(u)) return false;
  const A = u.atk * boostAtk(S, u), fin = (d) => { u[cle] = d; u.gesteT = 0.4; ev(S, 'capacite', { u: u.n, t, id: u.id, x: u.x, z: u.z, dir: u.dir }); return true; };
  if (!u.heros) {
    if (t !== 'q') return false; const f = famille(u.role), cd = GESTES[f][2];
    if (f === 'tank') { u.prov = 4; u.reduc = 0.35; u.reducT = 4; return fin(cd); }
    if (f === 'dps') { const c = viser(S, u, u.dist ? porteeDe(C, u) + 1.5 : 3.2); if (!c) return false; tourner(u, c.x, c.z, 1); if (u.dist) S.tirs.push({ n: S.suivant++, de: u.n, camp: u.camp, x: u.x, z: u.z, y: 1.3, vers: c.n, vx: c.x, vz: c.z, d: A * 2.6, v: 18, r: 1.6, id: u.id, nova: true }); else impact(S, u, c, A * 2.6); return fin(cd); }
    if (f === 'healer') { const c = [u, ...proches(S, u, 8, true)].sort((a, b) => a.pv / a.pvM - b.pv / b.pvM)[0]; soigner(S, u, c, u.soin * 4); return fin(cd); }
    for (const o of [u, ...proches(S, u, 5.5, true)]) o.hate = Math.max(o.hate, 5); return fin(cd);
  }
  const cd = KITS[u.id][t][2], c = (r) => { const o = viser(S, u, r); if (o) tourner(u, o.x, o.z, 1); return o; };
  switch (u.id + t) {
    case 'sevan_leaderq': { const o = c(8); if (!o) return false; const d = H(o.x - u.x, o.z - u.z), X = u.x + (o.x - u.x) / d * 1.5, Z = u.z + (o.z - u.z) / d * 1.5; ev(S, 'corde', { u: u.n, x: o.x, z: o.z }); o.x = X; o.z = Z; etourdir(S, o, 0.7); blesser(S, u, o, A * 0.9, { tir: 1 }); return fin(cd); }
    case 'sevan_leadere': if (!proches(S, u, 5.5).length) return false; u.prov = 4; return fin(cd);
    case 'sevan_leaderr': K.corde = 8; return fin(cd);
    case 'grimjaw_leaderq': { const o = c(2.8); if (!o) return false; impact(S, u, o, A * 2.6); return fin(cd); }
    case 'grimjaw_leadere': { const L = proches(S, u, 4); if (!L.length) return false; L.forEach((o) => etourdir(S, o, 1.1)); return fin(cd); }
    case 'grimjaw_leaderr': { const o = c(3); if (!o) return false; const n = u.recus.filter((x) => S.t - x < 10).length; blesser(S, u, o, A * (2 + 0.5 * n), { crit: 1, tir: 1 }); eclat(S, u, o.x, o.z, 2.6, A * (1 + 0.25 * n), o); return fin(cd); }
    case 'sanchez_leaderq': { const L = [u, ...proches(S, u, 5, true)].filter((o) => o.pv < o.pvM); if (!L.length) return false; L.forEach((o) => soigner(S, u, o, 24 * u.atk / 24)); return fin(cd); }
    case 'sanchez_leadere': { const o = c(8); if (!o) return false; S.zones.push({ k: 'rythme', camp: u.camp, de: u.n, x: o.x, z: o.z, r: 3, t: 3 }); return fin(cd); }
    case 'sanchez_leaderr': if (!proches(S, u, 5.5).length) return false; S.zones.push({ k: 'silence', camp: u.camp, de: u.n, x: u.x, z: u.z, r: 5.5, t: 1.5, d: A * 2.6 }); return fin(cd);
    case 'halgrim_leaderq': { const o = c(5); if (!o && !u.poss) return false; const x0 = u.x, z0 = u.z; bond(S, C, u, o ? Math.max(0, H(o.x - x0, o.z - z0) - 1.2) : 3.5); for (const e of proches(S, u, 2.1)) { blesser(S, u, e, A * 1.4, { tir: 1 }); etourdir(S, e, 0.9); const d = H(e.x - u.x, e.z - u.z) || 1; if (estLibre(C, e.x + (e.x - u.x) / d * 1.4, e.z + (e.z - u.z) / d * 1.4)) { e.x += (e.x - u.x) / d * 1.4; e.z += (e.z - u.z) / d * 1.4; } } return fin(cd); }
    case 'halgrim_leadere': { const o = proches(S, u, 7, true).sort((a, b) => a.pv / a.pvM - b.pv / b.pvM)[0]; if (!o) return false; o.reduc = 0.4; o.reducT = 6; ev(S, 'voile', { u: o.n, x: o.x, z: o.z }); return fin(cd); }
    case 'halgrim_leaderr': u.reduc = 0.6; u.reducT = 6; return fin(cd);
    case 'kestrel_leaderq': { const o = c(10); if (!o) return false; S.tirs.push({ n: S.suivant++, de: u.n, camp: u.camp, x: u.x, z: u.z, y: 1.3, vers: o.n, vx: o.x, vz: o.z, d: A * 2.3, v: 24, r: 0, id: 'yuna' }); return fin(cd); }
    case 'kestrel_leadere': if (!u.poss) return false; bond(S, C, u, 4.5); u.esq = 0.25; return fin(cd);
    case 'kestrel_leaderr': { const o = c(9); if (!o && !u.poss) return false; const vus = new Set(); for (let i = 0; i < 40; i++) { bond(S, C, u, 0.3); for (const e of proches(S, u, 1.7)) if (!vus.has(e.n)) { vus.add(e.n); blesser(S, u, e, A * 2.4, { tir: 1, crit: 1 }); } } u.esq = 0.3; return fin(cd); }
    case 'isolde_leaderq': { const o = c(10); if (!o) return false; const d = H(o.x - u.x, o.z - u.z), td = d / 16, v = o.etat === 'marche' && !o.poss ? o.vit * 0.6 : 0; S.tirs.push({ n: S.suivant++, de: u.n, camp: u.camp, x: u.x, z: u.z, y: 1.3, vers: 0, vx: o.x + Math.sin(o.dir) * v * td, vz: o.z + Math.cos(o.dir) * v * td, d: A * 2.1, v: 16, r: 1.7, id: 'lysander', nova: true }); return fin(cd); }
    case 'isolde_leadere': { const o = c(9); if (!o) return false; o.magie = 6; ralentir(o, 0.2, 3); blesser(S, u, o, A * 0.6, { tir: 1 }); return fin(cd); }
    case 'isolde_leaderr': { const L = proches(S, u, 8); if (!L.length) return false; L.forEach((o) => { o.magie = 7; blesser(S, u, o, A * 0.7, { tir: 1 }); }); return fin(cd); }
  }
  return false;
}
function sortsAuto(S, C, u) { // en vue tactique, les héros gèrent leurs sorts seuls [doc]
  if (S.tick % 20 !== u.n % 20) return; const n = proches(S, u, 5).length;
  if (n && competence(S, u, 'q')) return; if (u.id === 'sanchez_leader' && competence(S, u, 'q')) return;
  if (n > 1 && competence(S, u, 'e')) return; if (n > 2 || (n && u.pv < u.pvM * 0.4)) competence(S, u, 'r');
}

// ---------- possession ----------
/** cmd = { mx, mz (repère monde), dir, frappe, garde, pare, esquive, q, e, r, auto } */
function manuel(S, C, u, cmd) {
  u.pare = Math.max(0, u.pare - DT); u.esq = Math.max(0, u.esq - DT); u.comboT = Math.max(0, (u.comboT || 0) - DT);
  if (!u.enGarde && u.etat === 'libre') u.end = Math.min(R.endurance, u.end + R.enduranceRegen * DT);
  if (u.etat === 'esquive') { u.te -= DT; bouger(S, C, u, u.ex, u.ez, 8.2 * (u.te / R.dureeEsquive * 0.9 + 0.35)); if (u.te <= 0) u.etat = 'libre'; return; }
  if (u.etat === 'coup') {
    u.te -= DT; if (cmd.frappe) u.file = 1;
    if (!u.parti && u.te <= u.tImp) { u.parti = true; frappePossedee(S, C, u); }
    if (u.te > 0) { if (cmd.esquive && u.parti) u.te = 0; else return; } u.etat = 'libre';
  }
  if (cmd.pare && u.end > 4) { u.pare = R.parade; ev(S, 'leveGarde', { u: u.n }); }
  u.enGarde = !!cmd.garde && u.end > 0;
  if (cmd.esquive && u.end >= R.coutEsquive * 0.6) {
    const m = H(cmd.mx, cmd.mz); u.ex = m > 0.1 ? cmd.mx / m : -Math.sin(u.dir); u.ez = m > 0.1 ? cmd.mz / m : -Math.cos(u.dir);
    u.end = Math.max(0, u.end - R.coutEsquive); u.esq = R.invulnerable; u.etat = 'esquive'; u.te = R.dureeEsquive; u.enGarde = false; ev(S, 'roulade', { u: u.n, x: u.x, z: u.z }); return;
  }
  for (const t of ['q', 'e', 'r']) if (cmd[t]) competence(S, u, t);
  if (cmd.auto) { // mobile : la ligne se suit seule, le joueur garde parade, esquive et capacités
    const c = viser(S, u, u.dist ? porteeDe(C, u) : 4.2, -1), d = c ? H(c.x - u.x, c.z - u.z) : 99, p = u.dist ? porteeDe(C, u) - 0.3 : 1.9;
    if (c) { tourner(u, c.x, c.z, 0.25); if (d > p) bouger(S, C, u, (c.x - u.x) / d, (c.z - u.z) / d, vitesse(S, u) * 1.25 * (u.enGarde ? 0.4 : 1)); else if (!u.enGarde && u.cd <= 0) { lancerCoup(S, u); u.cd = 0.62; } return; }
    const T = C.noeuds[C.ix[u.camp ? 'T0' : 'T1']]; if (H(T.x - u.x, T.z - u.z) < u.portee + 1.7) { tourner(u, T.x, T.z, 0.3); if (u.cd <= 0 && !u.enGarde) { lancerCoup(S, u); u.cd = 0.62; } return; }
    if (!u.enGarde) marcher(S, C, u, 1.35); return;
  }
  const m = H(cmd.mx, cmd.mz); if (m > 0.05) { bouger(S, C, u, cmd.mx / m, cmd.mz / m, vitesse(S, u) * (u.enGarde ? 0.9 : 1.95) * Math.min(1, m)); }
  if (cmd.dir !== undefined) { let d = cmd.dir - u.dir; d = Math.atan2(Math.sin(d), Math.cos(d)); u.dir += d * 0.3; }
  if ((cmd.frappe || u.file) && !u.enGarde) { u.file = 0; lancerCoup(S, u); }
}
function lancerCoup(S, u) {
  if (u.end < 3) return; u.end = Math.max(0, u.end - R.coutFrappe); u.combo = u.comboT > 0 ? (u.combo + 1) % 3 : 0; u.comboT = 0.9;
  const dur = [0.4, 0.38, 0.56][u.combo] / Math.min(1.15, Math.max(0.85, u.vit / 1.85)); u.etat = 'coup'; u.te = dur; u.tImp = dur * 0.52; u.parti = false; const c = viser(S, u, u.portee + 1.2); if (c) tourner(u, c.x, c.z, 0.7); ev(S, 'elan', { u: u.n, n: u.combo });
}
function frappePossedee(S, C, u) {
  const d = u.atk * boostAtk(S, u) * [1, 1.1, 1.7][u.combo] * (u.heros ? 1 : 0.8);
  if (u.dist) { const c = viser(S, u, porteeDe(C, u) + 1); if (c) { S.tirs.push({ n: S.suivant++, de: u.n, camp: u.camp, x: u.x, z: u.z, y: 1.3, vers: c.n, vx: c.x, vz: c.z, d, v: 18, r: 0, id: u.id === 'sanchez_leader' ? 'marrow' : u.id === 'isolde_leader' ? 'lysander' : u.id }); ev(S, 'tir', { u: u.n, id: u.id, x: u.x, z: u.z }); return; } }
  let t = 0; for (const o of proches(S, u, 2.35)) { const q = H(o.x - u.x, o.z - u.z), c = ((o.x - u.x) * Math.sin(u.dir) + (o.z - u.z) * Math.cos(u.dir)) / (q || 1); if (c > 0.25 || q < 0.8) { impact(S, u, o, d * (t ? 0.6 : 1)); t++; } }
  const T = C.noeuds[C.ix[u.camp ? 'T0' : 'T1']]; if (!t && H(T.x - u.x, T.z - u.z) < Math.max(3.7, u.dist ? u.portee + 1.7 : 0)) { frapperTotem(S, u, d); t++; } if (!t) ev(S, 'vide', { u: u.n });
}

// ---------- pas de simulation ----------
export function pas(S, cmds = {}) {
  S.ev = []; if (S.fini) return S; const C = carte(S.carteId); S.tick++; S.t = S.tick * DT; const surt = S.t > R.finNormale;
  if (surt && S.t - DT <= R.finNormale) ev(S, 'surtension', {});
  for (const K of S.camps) {
    const veines = S.noeuds.reduce((a, q, i) => a + (C.noeuds[i].type === 'veine' && q.p === K.camp ? 1 : 0), 0);
    K.mana = Math.min(R.manaMax, K.mana + (R.manaRegen * K.regen + R.manaVeine * veines) * (surt ? 1.7 : 1) * DT);
    K.posseder = Math.max(0, K.posseder - DT); K.crep = Math.max(0, K.crep - DT); K.corde = Math.max(0, K.corde - DT);
    if (K.fenetre > 0) { K.fenetre -= DT; if (K.fenetre <= 0) { K.fenetre = 0; const u = S.unites.find((x) => x.poss && x.camp === K.camp); if (u && !u.heros) relacher(S, K.camp); } }
    if (K.retourHeros > 0) { K.retourHeros -= DT; if (K.retourHeros <= 0) invoquerHeros(S, K.camp); }
    K.cd -= DT; const T = C.noeuds[C.ix[K.camp ? 'T1' : 'T0']];
    if (K.cd <= 0) { const c = procheDe(S, 1 - K.camp, T.x, T.z, R.totemPortee); if (c) { K.cd = 1; S.tirs.push({ n: S.suivant++, de: 0, camp: K.camp, x: T.x, z: T.z, y: 3.6, vers: c.n, vx: c.x, vz: c.z, d: R.totemAtk, v: 16, r: 0, id: 'totem' }); ev(S, 'tirTotem', { x: T.x, z: T.z }); } }
  }
  for (const u of [...S.unites]) {
    if (u.pv <= 0) continue;
    u.cd -= DT; for (const k of ['len', 'marque', 'magie', 'usureT', 'hate', 'reducT', 'prov', 'ignoreT', 'touche', 'ouvert', 'gesteT', 'cq', 'ce', 'cr']) if (u[k] > 0) u[k] = Math.max(0, u[k] - DT);
    if (u.dotT > 0) { u.dotT -= DT; u.dotA = (u.dotA || 0) + DT; if (u.dotA >= 0.5) { u.dotA -= 0.5; const a = unite(S, u.dotPar); blesser(S, a || null, u, u.dot * 0.5, { pur: 1, tir: 1 }); if (u.pv <= 0) continue; } }
    if (u.stun > 0) { u.stun -= DT; continue; }
    if (u.poss) manuel(S, C, u, cmds[u.camp] || {}); else auto(S, C, u);
  }
  for (const q of S.tirs) {
    const c = unite(S, q.vers); if (vivant(c) && !(c.poss && c.camp !== q.camp)) { q.vx = c.x; q.vz = c.z; } // face à un joueur, le tir ne corrige pas : on peut s'en écarter
    const d = H(q.vx - q.x, q.vz - q.z), m = q.v * DT; if (d > m) { q.x += (q.vx - q.x) / d * m; q.z += (q.vz - q.z) / d * m; q.y += (1.1 - q.y) * Math.min(1, m / d); continue; }
    q.mort = true; const a = unite(S, q.de) || (q.de ? { n: q.de, id: q.id, camp: q.camp, tal: [], atk: q.d, x: q.x, z: q.z, pv: 0, fantome: 1 } : null), t = vivant(c) && H(c.x - q.vx, c.z - q.vz) < 1.1 ? c : null;
    if (t) { if (q.id === 'totem' || q.id === 'tour' || q.renvoi || !a) blesser(S, a, t, q.d, { tir: 1 }); else impact(S, a, t, q.d, { tir: 1 }); }
    if (q.r && a) { ev(S, 'eclat', { x: q.vx, z: q.vz, r: q.r, id: q.id, nova: q.nova }); eclat(S, a, q.vx, q.vz, q.r, q.d * (q.nova ? 0.8 : 0.5), t); }
  }
  S.tirs = S.tirs.filter((q) => !q.mort);
  for (const q of S.zones) { q.t -= DT; for (const o of S.unites) if (o.camp !== q.camp && H(o.x - q.x, o.z - q.z) < q.r) ralentir(o, q.k === 'silence' ? 0.6 : 0.45, 0.3); if (q.t <= 0 && q.k === 'silence') { ev(S, 'eclat', { x: q.x, z: q.z, r: q.r, id: 'marrow', nova: true }); const a = unite(S, q.de); if (a) eclat(S, a, q.x, q.z, q.r, q.d); } }
  S.zones = S.zones.filter((q) => q.t > 0);
  capturer(S, C); ecarter(S, C);
  S.unites = S.unites.filter((u) => u.pv > 0);
  terminer(S); return S;
}
function procheDe(S, camp, x, z, r) { let b = null, bd = r; for (const o of S.unites) if (o.camp === camp && o.pv > 0) { const d = H(o.x - x, o.z - z); if (d < bd) { bd = d; b = o; } } return b; }
function capturer(S, C) {
  C.noeuds.forEach((N, i) => {
    const q = S.noeuds[i]; if (N.type === 'totem') return;
    const f = [0, 0]; for (const u of S.unites) if (u.pv > 0 && H(u.x - N.x, u.z - N.z) < N.r) f[u.camp] += a2(u, 'ancrage') ? 2 : 1;
    const qui = f[0] && !f[1] ? 0 : f[1] && !f[0] ? 1 : -1;
    if (qui >= 0 && qui !== q.p) { if (q.qui !== qui) { q.qui = qui; q.c = 0; } q.c += DT / R.capture * (1 + 0.35 * Math.min(3, f[qui] - 1)); if (q.c >= 1) { q.p = qui; q.c = 0; S.camps[qui].stats.captures++; ev(S, 'capture', { i, camp: qui, x: N.x, z: N.z, type: N.type }); } }
    else if (qui < 0 && !(f[0] && f[1]) || qui === q.p) q.c = Math.max(0, q.c - DT / R.capture);
    if (N.type === 'tour' && q.p >= 0) { q.cd -= DT; if (q.cd <= 0) { const c = procheDe(S, 1 - q.p, N.x, N.z, R.tourPortee); if (c) { q.cd = 1 / R.tourCadence; S.tirs.push({ n: S.suivant++, de: 0, camp: q.p, x: N.x, z: N.z, y: 3.4, vers: c.n, vx: c.x, vz: c.z, d: R.tourAtk, v: 15, r: 0, id: 'tour' }); } } }
    if (N.type === 'tambour') { S.pulse -= DT; if (S.pulse <= 0) { S.pulse = 20; if (q.p >= 0) for (const u of S.unites) if (u.camp === q.p) u.hate = Math.max(u.hate, 7); ev(S, 'pulsation', { x: N.x, z: N.z, camp: q.p }); } }
  });
}
function ecarter(S, C) {
  const U = S.unites; for (let i = 0; i < U.length; i++) for (let j = i + 1; j < U.length; j++) {
    const a = U[i], b = U[j]; let dx = b.x - a.x, dz = b.z - a.z; const m = 0.95; if (Math.abs(dx) > m || Math.abs(dz) > m) continue; const d = H(dx, dz); if (d >= m) continue;
    if (d < 0.01) { dx = 0.01 * ((i % 2) * 2 - 1); dz = 0.01; } const p = (m - d) * 0.12, l = d || 0.014, ax = a.x - dx / l * p, az = a.z - dz / l * p, bx = b.x + dx / l * p, bz = b.z + dz / l * p;
    if (estLibre(C, ax, az)) { a.x = ax; a.z = az; } if (estLibre(C, bx, bz)) { b.x = bx; b.z = bz; }
  }
}
function terminer(S) {
  const [a, b] = S.camps; let g = null, par = 'totem';
  if (a.pv <= 0 || b.pv <= 0) g = a.pv <= 0 && b.pv <= 0 ? -1 : a.pv <= 0 ? 1 : 0;
  else if (S.t >= R.finMax) { par = 'temps'; g = Math.abs(a.pv - b.pv) < 1 ? -1 : a.pv > b.pv ? 0 : 1; }
  if (g !== null) { S.fini = { gagnant: g, par, t: S.t }; ev(S, 'fin', S.fini); }
}
/** Intensité partagée par la musique et la lumière [doc] Modernisation_Gameplay.md. */
export function intensite(S) { if (S.fini) return 'CALME'; const c = S.camps; if (c[0].pv < c[0].pvMax * 0.3 || c[1].pv < c[1].pvMax * 0.3 || S.t > R.finNormale) return 'CLIMAX'; return S.unites.length > 5 ? 'TENDU' : 'CALME'; }
export const serialiser = (S) => JSON.stringify({ ...S, ev: [] }, (k, v) => (typeof v === 'number' && !Number.isInteger(v) && k !== 't' ? +v.toFixed(5) : v));
export const restaurer = (txt) => { const S = JSON.parse(txt); if (S.v !== 1 || !Array.isArray(S.unites)) throw new Error('sauvegarde de bataille illisible'); return S; };
export { TALENTS };
