// Moteur de bataille déterministe : pas fixe, hasard semé, état en JSON pur (sauvegardable en pleine partie).
// Ni DOM, ni horloge, ni Math.random. L'IA et le joueur passent par les mêmes commandes.
import { UNITES, HEROS } from '../data/roster.js';
import { carte, estLibre, enBrume, altitude, ligneLibre, chemin, troncon } from './cartes.js';
import { DT, ECHELLE, R, KITS, GESTES, TALENTS, CALAGE, famille, multNiveau } from './regles.js';
import { MENACES, SENS, OBJECTIFS, styleDe, tenueDe } from './styles.js';
import { creerKits } from './kits.js';
import { creerPossession, bifurcation as bif, bifurquer as bifq } from './possession.js';
import { creerObjectifs } from './objectifs.js';
import { creerScenario, CAL } from './campagne.js';
import { BAZAR, EMBLEMES } from '../data/campagne.js';

const H = Math.hypot, borne = (v, a, b) => (v < a ? a : v > b ? b : v);
export function alea(S) { // mulberry32, état dans S.graine
  S.graine = (S.graine + 0x6D2B79F5) | 0; let t = S.graine;
  t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const ev = (S, k, o) => { S.ev.push({ k, ...o }); };

/** camp = { unites:[{id,niv,talents:[a,b]}], heros:{id,niv}, regen? } */
export function creer({ carteId, graine, camps, objectif = 'assaut', script = null }) {
  const C = carte(carteId);
  const S = {
    v: 1, carteId: C.id, graine: graine | 0, tick: 0, t: 0, fini: null, suivant: 1, ev: [], unites: [], tirs: [], zones: [], pulse: 20,
    noeuds: C.noeuds.map((n) => ({ p: n.type === 'totem' ? (n.id === 'T0' ? 0 : 1) : -1, c: 0, qui: -1, cd: 0 })),
    camps: camps.map((k, i) => ({
      unites: k.unites, heros: k.heros, regen: k.regen || (script && !i ? CAL.regen / R.manaRegen : 1), manaMax: R.manaMax + (k.manaPlus || 0), objets: Object.fromEntries(Object.entries(k.objets || {}).filter(([id, n]) => BAZAR[id] && n > 0 && !script?.sansObjets).map(([id, n]) => [id, { n, cd: 0 }])), mana: R.manaDepart, pv: R.totemPv, pvMax: R.totemPv, cd: 0,
      main: [], pile: [], retourHeros: 0, posseder: 0, fenetres: R.fenetres, fenetre: 0, crep: 0, corde: 0,
      stats: { deployees: 0, perdues: 0, eliminations: 0, degats: 0, soins: 0, captures: 0, parades: 0, crits: 0, totem: 0, parUnite: {} }, camp: i,
    })),
  };
  if (script) S.script = JSON.parse(JSON.stringify(script));
  for (const K of S.camps) { if (S.script && K.camp) { K.regen = 0; continue; } K.pile = melange(S, K.unites.map((_, i) => i)); while (K.main.length < Math.min(R.main, K.unites.length)) K.main.push(K.pile.shift()); invoquerHeros(S, K.camp); }
  O.installer(S, C, OBJECTIFS[objectif] ? objectif : 'assaut'); if (S.script) Sc.installer(S, C); return S;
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
  const em = EMBLEMES[slot.emb]; if (em?.stat === 'hpPct') pv *= 1 + em.val; if (em?.stat === 'atkPct') atk *= 1 + em.val; // [doc] après le niveau, avant le passif racial
  if (h.race === d.race) { if (K.heros.id === 'sevan_leader') pv *= 1.08; if (K.heros.id === 'halgrim_leader') pv *= 1.1; if (K.heros.id === 'ruumba_leader') atk *= 1.08; if (K.heros.id === 'elowen_leader') soin *= 1.12; } // passifs raciaux [doc]
  if (has('peau')) pv *= 1.18; if (has('coeur')) pv *= 1.25; if (has('lourde')) atk *= 1.12; if (has('mains')) soin *= 1.15;
  if (S.script && !camp) { pv *= S.script.pvAmi; atk *= S.script.atkAmi; } // modificateur de rotation, toujours en dernier [doc]
  Object.assign(u, { id: slot.id, race: d.race, role: d.role, pv, pvM: pv, atk, soin, crit: (d.critChance || 0) + (em?.stat === 'critAdd' ? em.val : 0), cad: d.atkSpd * (has('cadence') ? 1.13 : 1) / (em?.stat === 'atkSpdPct' ? 1 - em.val : 1), portee: Math.max(1.75, d.range * ECHELLE) * (has('allonge') ? 1.15 : 1), vit: d.spd * ECHELLE * 1.12 * (has('semelles') ? 1.22 : has('allonge') ? 1.1 : 1) * (em?.stat === 'spdPct' ? 1 + em.val : 1), tal, epine: em?.stat === 'thorns' ? em.val : 0, rare: d.rarity !== 'common', dist: d.range > 45 });
  if (has('rang')) u.voile = pv * 0.22;
  u.pts = opt.pts; u.pi = opt.debut; u.lat = (alea(S) - 0.5) * 1.5;
  return u;
}
export function invoquerHeros(S, camp) {
  const K = S.camps[camp], C = carte(S.carteId), k = KITS[K.heros.id], m = multNiveau(K.heros.niv), T = C.noeuds[C.ix[camp ? 'T1' : 'T0']], s = camp ? -1 : 1;
  const u = base(S, camp, T.x + 1.6, T.z + s * 1.6), d = HEROS[K.heros.id];
  const loin = ['isolde_leader', 'sanchez_leader', 'elowen_leader', 'grindlewick_leader'].includes(d.id);
  Object.assign(u, { id: K.heros.id, race: d.race, heros: true, role: 'heros', pv: k.pv * 1.55 * m, pvM: k.pv * 1.55 * m, atk: k.atk * m, soin: (k.soin || 0) * CALAGE.soin * m, crit: 0, cad: 1.15, portee: loin ? 5 : 1.9, vit: 26 * ECHELLE * 1.12 * k.vit, tal: [], rare: true, dist: loin, cq: 3, ce: 6, cr: 25, end: R.endurance, garde: true, recus: [] });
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
  u.poss = true; u.end = R.endurance; u.pare = 0; u.esq = 0; u.enGarde = false; u.etat = 'libre'; u.te = 0; u.combo = 0; u.vx = u.vz = 0; u.sautPris = false; u.voie = undefined; u.horizon = 0; u.respire = 0.85; if (!u.heros) u.cq = u.cq || 0; // [doc] 0,85 s de prise en main avant le premier coup adverse
  u.recus = u.recus || []; ev(S, 'possede', { u: n }); return true;
}
export function relacher(S, camp, bascule) {
  const u = S.unites.find((x) => x.poss && x.camp === camp); if (!u) return;
  u.poss = false; u.enGarde = false; u.esq = u.pare = 0; if (u.etat !== 'geste') { u.etat = 'marche'; u.te = 0; }
  if (u.heros) S.camps[camp].posseder = KITS[u.id].repos;
  if (u.pts.length) { let b = 1e9; u.pts.forEach((p, i) => { const d = H(p[0] - u.x, p[1] - u.z); if (d <= b) { b = d; u.pi = Math.min(i + 1, u.pts.length - 1); } }); }
  if (!bascule) ev(S, 'relache', { u: u.n });
}

// ---------- combat ----------
const vivant = (u) => u && u.pv > 0;
/** Route la plus proche d'un point : la « lane » des consommables, sur des cartes où les voies se croisent. */
export function voieDe(C, x, z) { let b = 0, bd = 1e9; C.routes.forEach((r, i) => { for (const p of r.pts) { const d = H(p[0] - x, p[1] - z); if (d < bd) { bd = d; b = i; } } }); return b; }
const surVoie = (C, u, r) => C.routes[r].pts.some((p) => H(p[0] - u.x, p[1] - u.z) < 2.6);
/** Consommables du Bazar : achat unique, effet en combat, recharge. Effets et valeurs [doc] Economie_pack ; recharges [calage]. */
export const RECHARGE = { heal_potion: 32, rage_totem: 38, frost_vial: 34 };
export function visesObjet(S, camp, id, x, z) {
  const C = carte(S.carteId), r = voieDe(C, x, z), n = S.camps[camp].objets[id]?.n || 1, v = BAZAR[id].niveaux[n - 1];
  if (id === 'heal_potion') return S.unites.filter((u) => u.camp === camp && vivant(u) && H(u.x - x, u.z - z) < v.radius * ECHELLE && u.pv < u.pvM - 1);
  return S.unites.filter((u) => (u.camp === camp) === (id === 'rage_totem') && vivant(u) && u.role !== 'convoi' && surVoie(C, u, r));
}
export function utiliser(S, camp, id, x, z) {
  const q = S.camps[camp].objets?.[id]; if (S.fini || !q) return 'vide'; if (q.cd > 0) return 'attente'; const L = visesObjet(S, camp, id, x, z); if (!L.length) return 'personne';
  const v = BAZAR[id].niveaux[q.n - 1], r = voieDe(carte(S.carteId), x, z); q.cd = RECHARGE[id];
  for (const u of L) { if (id === 'heal_potion') { const g = Math.min(u.pvM * v.healPct, u.pvM - u.pv); u.pv += g; S.camps[camp].stats.soins += g; ev(S, 'soin', { u: u.n, de: 0, x: u.x, z: u.z, d: Math.round(g) }); } else if (id === 'rage_totem') { u.rage = v.dur; u.rageF = v.atkPct; } else ralentir(u, v.slowPct, v.dur); }
  ev(S, 'objet', { id, camp, x, z, r, rayon: (v.radius || 0) * ECHELLE, n: L.length }); return true;
}
const insensible = (u) => (u.id === 'ossuar' && u.pv < u.pvM * 0.4) || u.brise > 0 || u.danse > 0 || !!u.saut || u.role === 'convoi';
const surPied = (u) => insensible(u) || u.id === 'sevan' || u.id === 'sevan_mythic'; // « ne peut jamais être ralenti » [doc]
function ralentir(u, f, d) { if (surPied(u)) return; if (u.boss) f *= 0.4; u.lenF = Math.max(u.len > 0 ? u.lenF : 0, f); u.len = Math.max(u.len, d); u.magie = Math.max(u.magie, d); }
function rompre(u) { if (!u.poss || u.etat === 'coup' || u.etat === 'geste' || u.etat === 'riposte') { u.etat = u.poss ? 'libre' : 'marche'; u.te = 0; } u.enGarde = false; u.charge = null; }
function etourdir(S, u, d) { if (insensible(u) || !vivant(u)) return; if (u.boss) d *= 0.35; u.stun = Math.max(u.stun, d); rompre(u); ev(S, 'etourdi', { u: u.n, d }); }
function enraciner(S, u, d) { if (insensible(u)) return; u.rac = Math.max(u.rac || 0, u.boss ? d * 0.4 : d); u.magie = Math.max(u.magie, d); ev(S, 'enracine', { u: u.n, x: u.x, z: u.z }); }
function endormir(S, u, d) { if (insensible(u) || u.boss) return; u.dodo = d; rompre(u); ev(S, 'endort', { u: u.n, x: u.x, z: u.z }); }
function ensevelir(S, u, d) { if (insensible(u)) return; u.neige = d; etourdir(S, u, d); }
/** Déplacement imposé (traction, recul) : glisse sur quelques pas, s'arrête aux murs. */
function deplacer(o, dx, dz, l, t) { if (o.role === 'convoi') return; const f = o.boss ? 0.15 : 1; if (l * f > 0.05) o.dep = { x: dx * l * f / t, z: dz * l * f / t, t }; }
function boostAtk(S, a) {
  const K = S.camps[a.camp]; let f = 1, aura = 0;
  for (const o of S.unites) if (o.camp === a.camp && o !== a && (o.id === 'fenwick' || o.id === 'rooke') && H(o.x - a.x, o.z - a.z) < 4.5 * (a2(o, 'voix') ? 1.3 : 1)) aura = Math.max(aura, (o.id === 'fenwick' ? 0.15 : 0.12) * (a2(o, 'crescendo') ? 1.3 : 1));
  f += aura; if (a.rage > 0) f += a.rageF; if (K.surcharge > 0) f += 0.15; if (a.ivre > 0) f += a.ivre * R.ivresseDegats; // surcharge de Grindlewick [doc], Ébriété de Flo
  if (S.unites.some((o) => o.battement > 0 && o.camp === a.camp && o !== a && H(o.x - a.x, o.z - a.z) < 6)) f += 0.12; // Battement Continu [doc]
  if (K.heros.id === 'grimjaw_leader') f *= 1 + 0.2 * borne((1 - K.pv / K.pvMax) / 0.8, 0, 1); // [doc] +20 % au plus, à 20 % de PV de Totem
  return f;
}
const cadence = (S, u) => u.cad * (u.hate > 0 ? 1.25 : 1) * (S.camps[u.camp].crep > 0 ? 1.1 : 1);
export function blesser(S, a, c, brut, o = {}) {
  if (!vivant(c) || c.saut) return 0; let d = brut; if (a && a.trempe > 0) d *= 0.75;
  if (c.ivre > 0 && a && !o.pur && !o.cap && alea(S) < c.ivre * R.ivresseEsquive) { ev(S, 'titube', { u: c.n, x: c.x, z: c.z }); return 0; } // il titube au bon moment [doc]
  if (c.poss && !o.pur) {
    if (c.esq > 0) { ev(S, 'esquive', { u: c.n, x: c.x, z: c.z }); if (o.piquet && a) { a.ouvert = R.etourdi; etourdir(S, a, R.etourdi); } return 0; }
    const face = !a || c.autoM || o.tir || ((a.x - c.x) * Math.sin(c.dir) + (a.z - c.z) * Math.cos(c.dir)) / (H(a.x - c.x, a.z - c.z) || 1) > -0.25; // la garde ne couvre pas le dos
    if (c.pare > 0 && !o.imparable && face) {
      ev(S, 'parade', { u: c.n, x: c.x, z: c.z }); S.camps[c.camp].stats.parades++; c.end = Math.min(R.endurance, c.end + 30); c.pare = 0.12; c.appuis = SENS.appuis; c.vx = c.vz = 0; c.respire = 1.1;
      if (a && vivant(a)) { if (o.tir) { S.tirs.push({ n: S.suivant++, de: c.n, camp: c.camp, x: c.x, z: c.z, y: 1.2, vers: a.n, vx: a.x, vz: a.z, d: brut * 1.2, v: 17, r: 0, id: a.id, renvoi: 1 }); } else { const t = a.boss ? 1.7 : R.etourdi; a.stun = Math.max(a.stun, t); a.ouvert = t; a.etat = 'marche'; a.te = 0; a.cd = Math.max(a.cd, t + 0.35); ev(S, 'etourdi', { u: a.n, d: t }); } }
      return 0;
    }
    if (c.enGarde && face) {
      const cout = Math.min(SENS.impactGarde[1], Math.max(SENS.impactGarde[0], d * 1.1)) * (o.imparable ? 1.6 : 1); c.end -= cout; c.souffle = SENS.souffle;
      if (c.end > 0) { ev(S, 'garde', { u: c.n, x: c.x, z: c.z, d: Math.round(cout) }); if (a && !o.tir) { c.vx = (c.x - a.x) * 1.2; c.vz = (c.z - a.z) * 1.2; } if (!o.imparable) return 0; d *= 0.45; } // [doc] un coup bloqué coûte de l'endurance, pas de vie
      else { c.end = 0; c.enGarde = false; c.souffle = 0.9; c.stun = 0.8; ev(S, 'brise', { u: c.n }); }
    }
    if (c.etat === 'coup' && !c.parti && !(c.immB > 0) && !insensible(c)) { c.etat = 'bronche'; c.te = SENS.bronche; c.immB = SENS.immunite; c.comboT = 0; ev(S, 'bronche', { u: c.n }); } // pris de vitesse : le coup est perdu, l'endurance aussi [doc]
  }
  if (c.dodo > 0 && !o.pur) { c.dodo = 0; ev(S, 'reveil', { u: c.n }); }
  if (c.marque > 0) d *= 1.2; d *= 1 + 0.03 * (c.usureT > 0 ? c.usure : 0);
  if (c.id === 'grumsh') { d *= 1 - Math.min(0.3, c.dur * 0.02); c.dur++; }
  if (c.id === 'thornbark') d *= 1 - Math.min(0.35, c.fixe * 0.07);
  if (a2(c, 'serre') && c.pv < c.pvM / 2) d *= 0.8;
  if (c.reducT > 0) d *= 1 - c.reduc;
  if (a && a2(a, 'finisseur') && c.pv < c.pvM * 0.35) d *= 1.3;
  if (a && a.id === 'isolde_leader' && c.magie > 0) d *= 1.25;
  const da = a ? H(c.x - a.x, c.z - a.z) || 1 : 1; const abs = Math.min(c.voile, d); c.voile -= abs; const reel = Math.min(c.pv, d - abs); c.pv -= d - abs; c.touche = 0.16;
  if (c.recus) { c.recus.push(+S.t.toFixed(2)); if (c.recus.length > 12) c.recus.shift(); }
  ev(S, 'coup', { u: c.n, de: a ? a.n : 0, x: c.x, z: c.z, d: Math.round(d), crit: !!o.crit, fort: d > 34, voile: abs > 0, pur: !!o.pur, dx: a ? (c.x - a.x) / da : 0, dz: a ? (c.z - a.z) / da : 0, eb: o.k || 0 });
  if (K0(S, c) && c.pv < c.pvM * 0.1) sauver(S, c);
  if (a) {
    const K = S.camps[a.camp]; K.stats.degats += reel; if (!a.heros && !a.figurant) stat(K, a.id).degats += reel;
    if (a.id === 'marrow') soigner(S, a, a, reel * 0.25, true);
    if (!o.tir && a2(c, 'rancune') && !o.renvoi) blesser(S, c, a, brut * 0.18, { renvoi: 1, pur: 1 });
    if (c.epine && !o.renvoi && vivant(a)) blesser(S, c, a, reel * c.epine, { renvoi: 1, pur: 1 });
  }
  if (c.pv <= 0) mourir(S, c, a);
  return reel;
}
/** Corde Tendue : un seul lien, un seul sauvetage, et Ranulf se place entre l'allié et la menace [doc]. */
const K0 = (S, c) => S.camps[c.camp].corde > 0 && S.camps[c.camp].lien === c.n && herosDe(S, c.camp)?.id === 'sevan_leader';
function sauver(S, c) {
  const K = S.camps[c.camp], h = herosDe(S, c.camp), C = carte(S.carteId); K.corde = 0; K.lien = 0; c.pv = c.pvM * 0.3; c.dot = c.dotT = 0; const m = procheDe(S, 1 - c.camp, h.x, h.z, 12), d = m ? H(m.x - h.x, m.z - h.z) || 1 : 1, x = h.x - (m ? (m.x - h.x) / d : 0) * 1.3, z = h.z - (m ? (m.z - h.z) / d : -1) * 1.3;
  ev(S, 'corde', { u: h.n, x: c.x, z: c.z, sauve: 1 }); if (estLibre(C, x, z)) { c.x = x; c.z = z; } else { c.x = h.x; c.z = h.z; } if (m) h.dir = Math.atan2(m.x - h.x, m.z - h.z); ev(S, 'sauve', { u: c.n, x: c.x, z: c.z });
}
function mourir(S, c, a) {
  c.pv = 0; const K = S.camps[c.camp];
  if (!c.heros && !c.figurant) K.stats.perdues++;
  if (a2(c, 'dernier')) for (const o of S.unites) if (o.camp === c.camp && o !== c && H(o.x - c.x, o.z - c.z) < 4.5) soigner(S, c, o, o.pvM * 0.18);
  if (c.poss) relacher(S, c.camp);
  if (c.heros) { K.retourHeros = R.retourHeros; }
  if (a) { const A = S.camps[a.camp]; A.stats.eliminations++; if (!a.heros && !a.figurant) stat(A, a.id).eliminations++; if (a2(a, 'souffle')) soigner(S, a, a, a.pvM * 0.25, true);
    if (A.heros.id === 'grindlewick_leader' && !c.chaine && alea(S) < R.chaine) { const o = procheDe(S, c.camp, c.x, c.z, 3); if (o) { o.chaine = 1; ev(S, 'eclat', { x: o.x, z: o.z, r: 1.5, id: 'cinderpocket' }); blesser(S, a, o, R.chaineDegats, { tir: 1, cap: 1 }); o.chaine = 0; } } } // Réaction en Chaîne [doc]
  ev(S, 'mort', { u: c.n, id: c.id, camp: c.camp, x: c.x, z: c.z, de: a ? a.n : 0, deId: a ? a.id : '' });
}
function soigner(S, a, c, v, discret) {
  if (!vivant(c)) return; const r = Math.min(v, c.pvM - c.pv); c.pv += r;
  if (a2(a, 'deborde') && v > r) c.voile = Math.min(c.pvM * 0.4, c.voile + (v - r) * 0.4);
  if (a2(a, 'purge')) { c.dotT = 0; c.len = 0; }
  const K = S.camps[a.camp]; K.stats.soins += r; if (!a.heros && !a.figurant) stat(K, a.id).soins += r;
  if (!discret && r > 0.5) ev(S, 'soin', { u: c.n, de: a.n, x: c.x, z: c.z, d: Math.round(r) });
}
function frapperTotem(S, a, d) {
  const K = S.camps[1 - a.camp], A = S.camps[a.camp]; if (K.camp === 1 && S.obj?.scelle) { if (S.tick % 20 === 0 || a.poss) ev(S, 'scelle', {}); return; } if (a2(a, 'casse')) d *= 1.4; if (S.t > R.finNormale) d *= 1.5;
  if (!(S.script && K.camp)) d *= R.totemArmure; const avant = K.pv; K.pv = Math.max(0, K.pv - d); A.stats.totem += avant - K.pv; if (!a.heros && !a.figurant) stat(A, a.id).degats += avant - K.pv;
  const C = carte(S.carteId), T = C.noeuds[C.ix[a.camp ? 'T0' : 'T1']]; ev(S, 'totem', { camp: 1 - a.camp, x: T.x, z: T.z, d: Math.max(1, Math.round(d)) });
  for (const q of R.sursaut) if (!(S.script && K.camp) && K.pv > 0 && avant > K.pvMax * q && K.pv <= K.pvMax * q) {
    K.mana = Math.min(K.manaMax, K.mana + R.sursautMana); ev(S, 'sursaut', { camp: K.camp, x: T.x, z: T.z });
    for (const o of [...S.unites]) if (o.camp !== K.camp && o.pv > 0 && H(o.x - T.x, o.z - T.z) < 9) { blesser(S, null, o, R.sursautDegats, { tir: 1, pur: 1 }); etourdir(S, o, 1.6); }
  }
  if (avant > K.pvMax / 2 && K.pv <= K.pvMax / 2 && K.heros.id === 'sanchez_leader') { K.crep = 8; ev(S, 'crepuscule', { camp: K.camp }); }
}
/** Effets à l'impact d'une attaque ordinaire (mêlée ou tir). */
function impact(S, a, c, d, o = {}) {
  let f = 1, crit = false;
  if (a.crit && alea(S) < a.crit) { f = 2; crit = true; S.camps[a.camp].stats.crits++; }
  if (c.ouvert > 0 && (a.poss && (o.riposte || o.main))) { f *= R.riposte; c.ouvert = 0; crit = true; ev(S, 'riposte', { u: c.n, x: c.x, z: c.z }); }
  const pv = c.pv; blesser(S, a, c, d * f, { ...o, crit }); const touche = c.pv < pv;
  if (a.poss && touche && vivant(c)) { // un coup de joueur ébranle : assez fort, il casse l'armement adverse
    c.choc = (c.choc || 0) + (o.k || 1); if (c.choc >= tenueDe(c)) { c.choc = 0; if (c.etat === 'arme' && !insensible(c)) { c.etat = 'marche'; c.te = 0; c.cd = Math.max(c.cd, 0.5); ev(S, 'interrompu', { u: c.n, x: c.x, z: c.z }); } c.stun = Math.max(c.stun, insensible(c) ? 0 : c.boss ? 0.5 : 0.32); if ((o.k || 0) >= 2 && !c.boss) deplacer(c, o.dx || 0, o.dz || 0, 0.9, 0.14); }
  }
  if (a.id === 'flo_mythic' && touche) { a.ivre = Math.min(R.ivresseMax, (a.ivre || 0) + 1); a.ivreT = 8; }
  if (a.id === 'bramm') { c.usure = Math.min(5, (c.usureT > 0 ? c.usure : 0) + 1); c.usureT = 5; }
  if (a.id === 'korrin') { c.marque = 4; c.magie = 4; }
  if (a.id === 'willow') { c.dotT = R.dot; c.dot = UNITES.willow.dot * (a.atk / UNITES.willow.atk); c.dotPar = a.n; c.magie = Math.max(c.magie, 3); }
  if (a.id === 'tumba') ralentir(c, 0.35 * (a2(a, 'crescendo') ? 1.3 : 1), R.ralenti);
  if (a.id === 'fizzwick') { const j = alea(S); if (j < 0.33) ralentir(c, 0.3, 1.2); else if (j < 0.6) blesser(S, a, c, d * 0.35, { tir: 1, pur: 1 }); }
}
function eclat(S, a, x, z, r, d, sauf, plus) { for (const o of [...S.unites]) if (o.camp !== a.camp && o !== sauf && vivant(o) && H(o.x - x, o.z - z) < r) blesser(S, a, o, d, { tir: 1, ...plus }); }
function attaquer(S, u, c, C) { // fin de l'armement : le coup part
  let d = u.atk * boostAtk(S, u), r = 0; u.coups++;
  if (u.id === 'cinderpocket') { d *= 1 + 0.5 * borne((S.t - (u.dernier || 0) - 0.7) / 3, 0, 1); u.dernier = S.t; }
  if (UNITES[u.id]?.splash) r = 2.1; let nova = false; if (u.id === 'lysander' && u.coups % 4 === 0) { nova = true; r = 3.2; d *= 1.8; }
  if (u.dist && altitude(C, u.x, u.z) > 1.2 && altitude(C, c.x, c.z) < 0.6) d *= 1.15;
  const M = c.poss && MENACES[u.men]; if (M) d *= M.d;
  if (u.dist) { S.tirs.push({ imp: M && M.rouge ? 1 : 0, n: S.suivant++, de: u.n, camp: u.camp, x: u.x, z: u.z, y: 1.3, vers: c.n, vx: c.x, vz: c.z, d, v: UNITES[u.id]?.splash ? 10 : 15, r, id: u.id, nova }); ev(S, 'tir', { u: u.n, id: u.id, x: u.x, z: u.z }); }
  else if (H(c.x - u.x, c.z - u.z) <= u.portee + (M ? 0.5 : 0.75) && (!M || ((c.x - u.x) * Math.sin(u.dir) + (c.z - u.z) * Math.cos(u.dir)) / (H(c.x - u.x, c.z - u.z) || 1) > 0.35)) { impact(S, u, c, d, M ? { imparable: M.rouge, lourd: M.rouge } : {}); if (r) eclat(S, u, c.x, c.z, r, d * 0.5, c); } else ev(S, 'vide', { u: u.n });
}
function porteeDe(C, u) { let p = u.portee; if (u.dist) { if (enBrume(C, u.x, u.z)) p = Math.max(2.4, p * 0.65); else if (altitude(C, u.x, u.z) > 1.2) p *= 1.25; } return p; }
function chercher(S, C, u, p) {
  const melee = !u.dist, vue = melee ? 4.4 : p; let best = null, bs = 1e9;
  if (u.forceT > 0) { const o = unite(S, u.force); if (vivant(o) && H(o.x - u.x, o.z - u.z) < 9) return o; }
  for (const o of S.unites) {
    if (o.camp === u.camp || o.pv <= 0 || o.saut || (u.ignoreT > 0 && u.ignore === o.n)) continue;
    const d = H(o.x - u.x, o.z - u.z); if (d > vue + 0.4) continue;
    let s = d; if (o.id === 'gorlok' && d < 4.6) s -= 6; if (o.prov > 0 && d < 5.5) s -= 9; if (o.n === u.cible) s -= 0.8;
    if (s < bs && (!melee || d < 1.9 || ligneLibre(C, u.x, u.z, o.x, o.z))) { bs = s; best = o; }
  }
  return best;
}
function bouger(S, C, u, dx, dz, v) {
  if (u.rac > 0 || u.plante > 0) return;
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
    if (!L.length) return false; const f = 1;
    if (u.heros) KH.soinHeros(S, u, L[0], u.soin); else soigner(S, u, L[0], u.soin); if (a2(u, 'deux') && L[1]) soigner(S, u, L[1], u.soin * f * 0.45); tourner(u, L[0].x + 0.01, L[0].z, 0.6); return true;
  }
  return false;
}
function auto(S, C, u) {
  if (u.id === 'convoi') return O.convoi(S, C, u); if (u.boss) return O.dechu(S, C, u); if (u.etat === 'geste') return suivreGeste(S, C, u);
  const p = porteeDe(C, u), x0 = u.x, z0 = u.z; u.enMarche = false; autoLibre(S, C, u, p); if (H(u.x - x0, u.z - z0) > 0.004) u.enMarche = true;
}
function autoLibre(S, C, u, p) {
  if (u.etat === 'arme') { // coup annoncé : la cible peut réagir
    const c = unite(S, u.cible); if (!vivant(c)) { u.etat = 'marche'; u.te = 0; return; }
    if (!c.poss || u.te > 0.2) tourner(u, c.x, c.z, 0.14); u.te -= DT; if (u.te > 0) return; // face à un joueur, la direction est engagée : on peut sortir de l'axe
    u.etat = 'marche'; u.cd = 1 / cadence(S, u); u.gel = 0.22; attaquer(S, u, c, C); const M = c.poss && MENACES[u.men]; if (c.poss) c.respire = Math.max(c.respire || 0, u.dist ? 0.2 : SENS.respire);
    if (M && M.suite && !u.suivi && vivant(c) && !(u.stun > 0)) { u.suivi = 1; u.etat = 'arme'; u.te = u.teT = M.suite; u.gel = 0; ev(S, 'arme', { u: u.n, sur: c.n, d: u.te, poss: true, men: 'double', suite: 1 }); } else u.suivi = 0; return;
  }
  if (u.gel > 0) { u.gel -= DT; return; }
  if (u.heros) sortsAuto(S, C, u);
  if (u.id === 'veranne' && S.t > (u.voileA || 0)) { const o = S.unites.filter((o) => o.camp === u.camp && o.voile < 1 && H(o.x - u.x, o.z - u.z) < u.portee * (a2(u, 'voix') ? 1.3 : 1)).sort((a, b) => a.pv - b.pv)[0]; if (o) { o.voile = 25 * multNiveau(S.camps[u.camp].unites.find((s) => s.id === 'veranne').niv) * (a2(u, 'crescendo') ? 1.3 : 1); u.voileA = S.t + 3.4; ev(S, 'voile', { u: o.n, de: u.n, x: o.x, z: o.z }); } }
  if (u.cd <= 0 && soutien(S, u)) { u.cd = 1 / cadence(S, u); u.gel = 0.2; return; }
  let c = unite(S, u.cible); if (!vivant(c) || S.tick % 10 === u.n % 10) { c = chercher(S, C, u, p); u.cible = c ? c.n : 0; }
  if (c) {
    const d = H(c.x - u.x, c.z - u.z);
    if (d <= p) { u.fixe += DT; tourner(u, c.x, c.z); if (u.cd <= 0) {
      if (c.poss) { // un seul geste de mêlée à la fois autour du joueur, puis un répit : le combat reste une conversation [doc]
        if (c.respire > 0 || (!u.dist && S.unites.some((o) => o !== u && !o.dist && !o.boss && o.etat === 'arme' && o.cible === c.n && o.camp === u.camp))) return;
        const a = alea(S); u.men = u.dist ? (u.role === 'dps_magical' || (u.heros && u.id !== 'grindlewick_leader') ? 'sort' : 'fleche') : u.role === 'tank' || u.atk > 24 ? (a < 0.45 ? 'lourd' : 'vif') : a < 0.38 ? 'double' : a < 0.55 && u.heros ? 'lourd' : 'vif';
      } else u.men = ''; u.etat = 'arme'; u.te = u.teT = c.poss ? MENACES[u.men].t : 0.26; ev(S, 'arme', { u: u.n, sur: c.n, d: u.te, poss: !!c.poss, men: u.men, rouge: !!MENACES[u.men]?.rouge });
    } return; }
    if (!u.dist) { u.fixe = 0; u.avance = d < (u.dMin || 99) - 0.05 ? 0 : u.avance + DT; u.dMin = Math.min(d, u.dMin || 99); if (u.avance > 1.2) { u.ignore = c.n; u.ignoreT = 3; u.cible = 0; u.avance = 0; u.dMin = 99; return; } tourner(u, c.x, c.z); bouger(S, C, u, (c.x - u.x) / d, (c.z - u.z) / d, vitesse(S, u)); return; }
  }
  u.dMin = 99; u.avance = 0;
  const T = C.noeuds[C.ix[u.camp ? 'T0' : 'T1']], dT = H(T.x - u.x, T.z - u.z);
  if (dT <= p + 1.7 && !(u.camp === 0 && S.obj?.scelle)) { u.fixe += DT; tourner(u, T.x, T.z); if (u.cd <= 0) { u.cd = 1 / cadence(S, u); u.gel = 0.25; frapperTotem(S, u, u.atk * boostAtk(S, u)); ev(S, 'frappe', { u: u.n }); } return; }
  if (O.retenu(S, C, u)) { u.fixe += DT; return; }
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
/** Direction de la ligne pour un héros guidé au pouce. */
function capMarche(S, C, u) {
  if (!u.pts.length) { const O = optionsOuvertes(S, u.camp).filter((o) => C.noeuds[o.noeud].type === 'totem'); if (!O.length) return null; router(S, u.camp, O[O.length >> 1].cle); }
  for (let i = 0; i < C.noeuds.length; i++) { const N = C.noeuds[i]; if (N.type !== 'totem' && S.noeuds[i].p !== u.camp && H(N.x - u.x, N.z - u.z) < N.r * 0.62) return null; } if (O.retenu(S, C, u)) return null;
  const g = u.pts[u.pi] || u.pts[u.pts.length - 1], d = H(g[0] - u.x, g[1] - u.z) || 1; if (d < (g[2] >= 0 && C.noeuds[g[2]].type === 'totem' ? 3 : 0.8)) { if (u.pi >= u.pts.length - 1) return null; u.pi++; } return [(g[0] - u.x) / d, (g[1] - u.z) / d];
}
function devant(S, u) { let b = null; for (const o of S.unites) if (o.camp === u.camp && o !== u && o.role !== 'healer' && o.role !== 'support' && !(o.garde) && H(o.x - u.x, o.z - u.z) < 5 && (o.z - u.z) * (u.camp ? -1 : 1) > -0.4) if (!b || H(o.x - u.x, o.z - u.z) < H(b.x - u.x, b.z - u.z)) b = o; return b; }

// ---------- héros : capacités ----------
const proches = (S, u, r, amis) => S.unites.filter((o) => (o.camp === u.camp) === !!amis && o !== u && vivant(o) && H(o.x - u.x, o.z - u.z) < r);
/** Cible verrouillée d'abord, sinon devant, sinon la plus proche (sauf en mode strict). */
function viser(S, u, r, cone = 0.2, strict = false) {
  if (u.vise) { const v = unite(S, u.vise); if (vivant(v) && v.camp !== u.camp && H(v.x - u.x, v.z - u.z) < r) return v; }
  let b = null, bs = 1e9; for (const o of proches(S, u, r)) { if (o.saut) continue; const d = H(o.x - u.x, o.z - u.z), c = ((o.x - u.x) * Math.sin(u.dir) + (o.z - u.z) * Math.cos(u.dir)) / (d || 1); if (strict && c < cone && d > 0.9) continue; const s = d - (c > cone ? 6 : 0) - (o.dodo > 0 ? -5 : 0); if (s < bs) { bs = s; b = o; } } return b;
}
/** Engage une capacité : la cible est fixée à l'appui, l'effet part au contact du geste, la recharge court dès l'engagement [doc]. */
export function competence(S, u, t) {
  const C = carte(S.carteId), cle = 'c' + t; if (u[cle] > 0 || u.stun > 0 || u.dodo > 0 || u.charge || u.saut || u.danse > 0 || u.etat === 'geste' || !vivant(u)) return false; let x, k;
  if (u.heros) { k = KITS[u.id][t]; x = KH.preparer(S, C, u, t); if (!x) return false; } else {
    if (t !== 'q') return false; const f = famille(u.role), g = GESTES[f]; k = [g[0], g[1], g[2], f === 'dps' ? (u.dist ? 'lance' : 'ecrase') : f === 'tank' ? 'garde' : 'leve', 0.5, 0.26]; x = {};
    if (f === 'dps') { const c = viser(S, u, u.dist ? porteeDe(C, u) + 1.5 : 3.2); if (!c) return false; x = { c: c.n, x: c.x, z: c.z }; } if (f === 'healer') { const c = [u, ...proches(S, u, 8, true)].filter((o) => o.pv < o.pvM - 1).sort((a, b) => a.pv / a.pvM - b.pv / b.pvM)[0]; if (!c) return false; x = { c: c.n }; }
  }
  if (x.x !== undefined && H(x.x - u.x, x.z - u.z) > 0.2) tourner(u, x.x, x.z, 1); else if (x.dir !== undefined) u.dir = x.dir; else if (x.c) { const o = unite(S, x.c); if (o && o !== u) tourner(u, o.x, o.z, 1); }
  u[cle] = k[2]; u.etat = 'geste'; u.gst = { t, x }; u.te = k[4]; u.tImp = k[4] - k[5]; u.parti = false; u.gesteT = k[4]; ev(S, 'capacite', { u: u.n, t, id: u.id, x: u.x, z: u.z, dir: u.dir, g: k[3], d: k[4], i: k[5] / k[4], nom: k[0] }); return true;
}
function suivreGeste(S, C, u) {
  u.te -= DT; if (!u.parti && u.te <= u.tImp) { u.parti = true; const { t, x } = u.gst; ev(S, 'effet', { u: u.n, t, id: u.id, x: u.x, z: u.z }); if (u.heros) KH.effet(S, C, u, t, x); else gesteRare(S, C, u, x); }
  if (u.te <= 0 && u.etat === 'geste') { u.etat = u.poss ? 'libre' : 'marche'; u.te = 0; u.gst = null; }
}
function gesteRare(S, C, u, x) {
  const f = famille(u.role), A = u.atk * boostAtk(S, u), c = unite(S, x.c);
  if (f === 'tank') { u.prov = 4; u.reduc = 0.35; u.reducT = 4; } else if (f === 'healer') { if (vivant(c)) soigner(S, u, c, u.soin * 4); } else if (f === 'support') { for (const o of [u, ...proches(S, u, 5.5, true)]) o.hate = Math.max(o.hate, 5); }
  else if (u.dist) S.tirs.push({ n: S.suivant++, de: u.n, camp: u.camp, x: u.x, z: u.z, y: 1.3, vers: x.c, vx: x.x, vz: x.z, d: A * 2.6, v: 18, r: 1.6, id: u.id, nova: true }); else if (vivant(c) && H(c.x - u.x, c.z - u.z) < 3.4) impact(S, u, c, A * 2.6, { k: 3 }); else ev(S, 'vide', { u: u.n });
}
/** Corps lancé (charge, élan, horizon), saut, danse, déplacement imposé. Renvoie true si l'unité est occupée. */
function corps(S, C, u) {
  if (u.dep) { const q = u.dep; q.t -= DT; const X = u.x + q.x * DT, Z = u.z + q.z * DT; if (estLibre(C, X, Z)) { u.x = X; u.z = Z; } if (q.t <= 0) u.dep = null; }
  if (u.saut) {
    const q = u.saut; q.t += DT; const f = Math.min(1, q.t / q.T); u.x = q.x0 + (q.x1 - q.x0) * f; u.z = q.z0 + (q.z1 - q.z0) * f; if (f < 1) return true; u.saut = null; ev(S, 'pique', { u: u.n, x: u.x, z: u.z, r: 2.6 });
    for (const o of proches(S, u, 2.6)) { blesser(S, u, o, q.d * (H(o.x - u.x, o.z - u.z) < 1.3 ? 1 : 0.65), { cap: 1, imparable: 1, crit: 1, piquet: 1 }); if (vivant(o) && !o.poss) etourdir(S, o, 0.6); } u.etat = u.poss ? 'libre' : 'marche'; return true;
  }
  if (u.charge) {
    const q = u.charge, l = Math.min(q.l, q.v * DT); u.esq = q.k === 'bouclier' ? 0 : 1; const X = u.x + q.x * l, Z = u.z + q.z * l; if (estLibre(C, X, Z)) { u.x = X; u.z = Z; } else if (q.suit && virage(C, u, q)) { /* suit la courbe */ } else q.l = 0; q.l -= l;
    if (q.k === 'horizon') { for (const e of proches(S, u, 1.7)) if (!q.vus.includes(e.n)) { q.vus.push(e.n); blesser(S, u, e, q.d, { cap: 1, crit: 1 }); } }
    if (q.k === 'bouclier') { const e = proches(S, u, 1.45)[0]; if (e) { for (const o of proches(S, u, 2)) { const d = H(o.x - u.x, o.z - u.z) || 1; etourdir(S, o, 1); deplacer(o, (o.x - u.x) / d, (o.z - u.z) / d, 3, 0.24); ev(S, 'choc', { u: o.n, x: o.x, z: o.z }); } q.l = 0; } } // [doc] recul de 3, aucun dégât
    if (q.l <= 0) { u.charge = null; u.esq = 0; } return true;
  }
  if (u.danse > 0) { // Poing de l'Ivrogne : directions imprévisibles, presque impossible à interrompre [doc]
    u.danse -= DT; u.danseA -= DT; if (u.danseA <= 0) { u.danseA = 0.26; const c = viser(S, u, 4), a = c && alea(S) < 0.55 ? Math.atan2(c.x - u.x, c.z - u.z) + (alea(S) - 0.5) : alea(S) * 6.283; u.dir = a; bouger(S, C, u, Math.sin(a), Math.cos(a), 18); ev(S, 'elan', { u: u.n, g: 'poing', t: 0.26, i: 0.3 }); for (const o of proches(S, u, 2.7)) { const d = H(o.x - u.x, o.z - u.z) || 1; if (((o.x - u.x) * Math.sin(a) + (o.z - u.z) * Math.cos(a)) / d > -0.1) impact(S, u, o, KH.D(S, u, 8), { k: 1.5, cap: 1 }); } } return true;
  }
  return false;
}
function virage(C, u, q) { for (const a of [0.35, -0.35, 0.7, -0.7, 1.05, -1.05]) { const x = q.x * Math.cos(a) + q.z * Math.sin(a), z = q.z * Math.cos(a) - q.x * Math.sin(a); if (estLibre(C, u.x + x * 0.5, u.z + z * 0.5)) { q.x = x; q.z = z; u.dir = Math.atan2(x, z); return true; } } return false; }
function sortsAuto(S, C, u) { // en vue tactique, les héros gèrent leurs sorts seuls [doc]
  if (S.tick % 20 !== u.n % 20) return; const n = proches(S, u, 5.5).length, soigneur = u.soin > 0; if (!n && !soigneur && u.id !== 'sanchez_leader') return;
  if ((n > 2 || (n && u.pv < u.pvM * 0.45) || soigneur || (n && u.id === 'sevan_leader')) && competence(S, u, 'r')) return;
  if ((n || soigneur) && competence(S, u, 'e')) return; competence(S, u, 'q');
}
export const bifurcation = (S, u) => bif(S, carte(S.carteId), u);
export const bifurquer = (S, u, cle) => bifq(S, carte(S.carteId), u, cle);
export const attrait = (S, camp, o) => O.attrait(S, carte(S.carteId), camp, o);
const totemDe = (C, camp) => C.noeuds[C.ix[camp ? 'T1' : 'T0']];
const OUTILS = { ev, alea, base, unite, vivant, blesser, soigner, ralentir, etourdir, enraciner, endormir, ensevelir, eclat, proches, viser, boostAtk, deplacer, porteeDe, impact, frapperTotem, bouger, vitesse, competence, suivreGeste, capMarche, totemDe, tourner, creerUnite };
const KH = creerKits(OUTILS), Sc = creerScenario(OUTILS), O = creerObjectifs(OUTILS), manuel = creerPossession(OUTILS);

// ---------- pas de simulation ----------
export function pas(S, cmds = {}) {
  S.ev = []; if (S.fini) return S; const C = carte(S.carteId); S.tick++; S.t = S.tick * DT; const surt = S.t > R.finNormale && (S.obj?.k || 'assaut') === 'assaut';
  if (surt && S.t - DT <= R.finNormale) ev(S, 'surtension', {});
  for (const K of S.camps) {
    const veines = S.noeuds.reduce((a, q, i) => a + (C.noeuds[i].type === 'veine' && q.p === K.camp ? 1 : 0), 0);
    K.mana = Math.min(K.manaMax, K.mana + (R.manaRegen * K.regen + R.manaVeine * veines) * (surt ? 1.7 : 1) * DT);
    for (const k in K.objets) if (K.objets[k].cd > 0) K.objets[k].cd = Math.max(0, K.objets[k].cd - DT);
    K.posseder = Math.max(0, K.posseder - DT); K.crep = Math.max(0, K.crep - DT); K.corde = Math.max(0, K.corde - DT); if (K.surcharge > 0) K.surcharge -= DT;
    if (K.fenetre > 0) { K.fenetre -= DT; if (K.fenetre <= 0) { K.fenetre = 0; const u = S.unites.find((x) => x.poss && x.camp === K.camp); if (u && !u.heros) relacher(S, K.camp); } }
    if (K.retourHeros > 0) { K.retourHeros -= DT; if (K.retourHeros <= 0) invoquerHeros(S, K.camp); }
    K.cd -= DT; const T = C.noeuds[C.ix[K.camp ? 'T1' : 'T0']];
    if (K.cd <= 0) { const c = (S.obj?.scelle && K.camp === 1 && S.obj.k !== 'dechu') ? null : procheDe(S, 1 - K.camp, T.x, T.z, R.totemPortee); if (c) { K.cd = 1; S.tirs.push({ n: S.suivant++, de: 0, camp: K.camp, x: T.x, z: T.z, y: 3.6, vers: c.n, vx: c.x, vz: c.z, d: R.totemAtk, v: 16, r: 0, id: 'totem' }); ev(S, 'tirTotem', { x: T.x, z: T.z }); } }
  }
  for (const u of [...S.unites]) {
    if (u.pv <= 0) continue;
    u.cd -= DT; for (const k of ['len', 'marque', 'magie', 'usureT', 'hate', 'reducT', 'prov', 'ignoreT', 'touche', 'ouvert', 'gesteT', 'cq', 'ce', 'cr', 'rac', 'neige', 'peur', 'forceT', 'trempe', 'battement', 'brise', 'plante', 'acier', 'sceau', 'ivreT', 'dodo', 'rage']) if (u[k] > 0) u[k] = Math.max(0, u[k] - DT);
    if (u.dotT > 0) { u.dotT -= DT; u.dotA = (u.dotA || 0) + DT; if (u.dotA >= 0.5) { u.dotA -= 0.5; const a = unite(S, u.dotPar); blesser(S, a || null, u, u.dot * 0.5, { pur: 1, tir: 1 }); if (u.pv <= 0) continue; } }
    if (u.choc > 0) u.choc = Math.max(0, u.choc - DT * 0.8); if (u.ivre > 0 && !(u.ivreT > 0)) { u.ivre--; u.ivreT = 1.5; }
    if (corps(S, C, u)) continue; if (u.stun > 0) { u.stun -= DT; if (u.poss) { u.vx = u.vz = 0; u.enGarde = false; } continue; } if (u.dodo > 0) continue;
    if (u.poss) manuel(S, C, u, cmds[u.camp] || {}); else auto(S, C, u);
  }
  for (const q of S.tirs) {
    const c = unite(S, q.vers); if (vivant(c) && !(c.poss && c.camp !== q.camp)) { q.vx = c.x; q.vz = c.z; } // face à un joueur, le tir ne corrige pas : on peut s'en écarter
    const d = H(q.vx - q.x, q.vz - q.z), m = q.v * DT; if (d > m) { q.x += (q.vx - q.x) / d * m; q.z += (q.vz - q.z) / d * m; q.y += (1.1 - q.y) * Math.min(1, m / d); continue; }
    q.mort = true; const a = unite(S, q.de) || (q.de ? { n: q.de, id: q.id, camp: q.camp, tal: [], atk: q.d, x: q.x, z: q.z, pv: 0, fantome: 1 } : null), t = vivant(c) && H(c.x - q.vx, c.z - q.vz) < 1.1 ? c : null;
    if (t) { if (q.id === 'totem' || q.id === 'tour' || q.renvoi || !a) blesser(S, a, t, q.d, { tir: 1 }); else if (q.cap) blesser(S, a, t, q.d, { tir: 1, cap: 1 }); else impact(S, a, t, q.d, { tir: 1, imparable: q.imp, k: q.k, main: q.main, dx: Math.sin(a.dir || 0), dz: Math.cos(a.dir || 0) }); }
    if (q.prevu && t !== undefined) ev(S, 'prevu', { x: q.vx, z: q.vz }); if (q.chope && a) for (const o of S.unites) if (o.camp !== q.camp && H(o.x - q.vx, o.z - q.vz) < q.r) { o.trempe = 4; ralentir(o, 0.3, 4); }
    if (q.r && a) { ev(S, 'eclat', { x: q.vx, z: q.vz, r: q.r, id: q.id, nova: q.nova }); eclat(S, a, q.vx, q.vz, q.r, q.d * (q.plein ? 1 : q.nova ? 0.8 : 0.5), t, q.cap ? { cap: 1 } : q.imp ? { imparable: 1 } : null); }
  }
  S.tirs = S.tirs.filter((q) => !q.mort);
  for (const q of S.zones) zoneVit(S, C, q);
  S.zones = S.zones.filter((q) => q.t > 0);
  O.pas(S, C); Sc.pas(S, C); capturer(S, C); ecarter(S, C);
  S.unites = S.unites.filter((u) => u.pv > 0);
  terminer(S); return S;
}
/** Zones au sol : chacune a sa règle propre. */
function zoneVit(S, C, q) {
  q.t -= DT; const a = unite(S, q.de), dans = (o, r = q.r) => vivant(o) && !o.saut && H(o.x - q.x, o.z - q.z) < r, bat = Math.floor((q.t + DT) * 2) !== Math.floor(q.t * 2);
  if (q.l) for (const o of S.unites) if (o.camp !== q.camp && dans(o)) ralentir(o, q.l, 0.3);
  if (q.soin && bat && a) for (const o of S.unites) if (o.camp === q.camp && dans(o)) KH.soinHeros(S, a, o, q.soin * 0.5, true);
  if (q.k === 'silence' && q.t <= 0 && a) { ev(S, 'eclat', { x: q.x, z: q.z, r: q.r, id: 'marrow', nova: true }); eclat(S, a, q.x, q.z, q.r, q.d, null, { cap: 1 }); }
  if (q.k === 'racines' && q.r < q.max && S.unites.some((o) => o.camp === q.camp && o !== a && dans(o))) q.r = Math.min(q.max, q.r + DT * 0.62); // elle ne pousse que si on y reste [doc]
  if (q.k === 'piege') { if (q.arme > 0) { q.arme -= DT; if (q.arme <= 0) ev(S, 'piegeArme', { x: q.x, z: q.z }); } else if (q.t > 0 && S.unites.some((o) => o.camp !== q.camp && dans(o, q.r * 0.62))) { q.t = 0; ev(S, 'eclat', { x: q.x, z: q.z, r: q.r, id: 'cinderpocket', nova: true }); eclat(S, a || { camp: q.camp, n: 0, tal: [], fantome: 1, heros: true, id: 'grindlewick_leader', x: q.x, z: q.z }, q.x, q.z, q.r, q.d, null, { cap: 1 }); } }
  if (q.k === 'tempo') { const f = 1 - q.t / q.T; q.l = 0.15 + 0.4 * f; const p = 0.8 - 0.42 * f; q.b = (q.b || 0) + DT; if (q.b >= p) { q.b = 0; ev(S, 'battement', { x: q.x, z: q.z, r: q.r, f }); if (a) for (const o of [...S.unites]) if (o.camp !== q.camp && dans(o)) blesser(S, a, o, q.d * (0.5 + 1.5 * f), { cap: 1, tir: 1 }); } }
  if (q.vx !== undefined) { const X = q.x + q.vx * DT, Z = q.z + q.vz * DT; if (Math.abs(X) > 16 || Math.abs(Z) > 25) q.t = 0; q.x = X; q.z = Z; if (a) for (const o of [...S.unites]) if (o.camp !== q.camp && !q.vus.includes(o.n) && dans(o)) { q.vus.push(o.n); blesser(S, a, o, q.d, { cap: 1, tir: 1 }); if (q.k === 'avalanche' && vivant(o) && !(o.poss && o.esq > 0)) ensevelir(S, o, 1.8); } if (q.fin && q.t <= 0 && a) { ev(S, 'seisme', { x: q.x, z: q.z, r: 2 }); eclat(S, a, q.x, q.z, 2, q.fin, null, { cap: 1 }); } }
}
function procheDe(S, camp, x, z, r) { let b = null, bd = r; for (const o of S.unites) if (o.camp === camp && o.pv > 0) { const d = H(o.x - x, o.z - z); if (d < bd) { bd = d; b = o; } } return b; }
function capturer(S, C) {
  C.noeuds.forEach((N, i) => {
    const q = S.noeuds[i]; if (N.type === 'totem') return;
    const f = [0, 0]; for (const u of S.unites) if (u.pv > 0 && u.role !== 'convoi' && H(u.x - N.x, u.z - N.z) < N.r) f[u.camp] += a2(u, 'ancrage') ? 2 : 1;
    const qui = f[0] && !f[1] ? 0 : f[1] && !f[0] ? 1 : -1;
    if (qui >= 0 && qui !== q.p) { if (q.qui !== qui) { q.qui = qui; q.c = 0; } q.c += DT / R.capture * (1 + 0.35 * Math.min(3, f[qui] - 1)); if (q.c >= 1) { q.p = qui; q.c = 0; S.camps[qui].stats.captures++; ev(S, 'capture', { i, camp: qui, x: N.x, z: N.z, type: N.type }); } }
    else if (qui < 0 && !(f[0] && f[1]) || qui === q.p) q.c = Math.max(0, q.c - DT / R.capture);
    if (N.type === 'tour' && q.p >= 0) { q.cd -= DT; if (q.cd <= 0) { const c = procheDe(S, 1 - q.p, N.x, N.z, R.tourPortee); if (c) { q.cd = 1 / R.tourCadence; S.tirs.push({ n: S.suivant++, de: 0, camp: q.p, x: N.x, z: N.z, y: 3.4, vers: c.n, vx: c.x, vz: c.z, d: R.tourAtk, v: 15, r: 0, id: 'tour' }); } } }
    if (N.type === 'tambour') { S.pulse -= DT; if (S.pulse <= 0) { S.pulse = O.pulsation(S, C, q.p) || 20; if (q.p >= 0) for (const u of S.unites) if (u.camp === q.p) u.hate = Math.max(u.hate, 7); ev(S, 'pulsation', { x: N.x, z: N.z, camp: q.p }); } }
  });
}
function ecarter(S, C) {
  const U = S.unites; for (let i = 0; i < U.length; i++) for (let j = i + 1; j < U.length; j++) {
    const a = U[i], b = U[j]; let dx = b.x - a.x, dz = b.z - a.z; const m = 0.95; if (Math.abs(dx) > m || Math.abs(dz) > m) continue; const d = H(dx, dz); if (d >= m) continue;
    if (d < 0.01) { dx = 0.01 * ((i % 2) * 2 - 1); dz = 0.01; } if (a.saut || b.saut) continue; const p = (m - d) * 0.12, l = d || 0.014, ax = a.x - dx / l * p, az = a.z - dz / l * p, bx = b.x + dx / l * p, bz = b.z + dz / l * p;
    if (a.role !== 'convoi' && !a.boss && estLibre(C, ax, az)) { a.x = ax; a.z = az; } if (b.role !== 'convoi' && !b.boss && estLibre(C, bx, bz)) { b.x = bx; b.z = bz; }
  }
}
function terminer(S) {
  const [a, b] = S.camps, v = O.verdict(S); let g = null, par = 'totem'; if (v) { g = v.g; par = v.par; } else if (v === 0) return;
  else if (a.pv <= 0 || b.pv <= 0) g = a.pv <= 0 && b.pv <= 0 ? -1 : a.pv <= 0 ? 1 : 0;
  else if (S.script && S.t >= CAL.limite) { par = 'temps'; g = 1; }
  else if (S.t >= R.finMax) { par = 'temps'; g = Math.abs(a.pv - b.pv) < 1 ? -1 : a.pv > b.pv ? 0 : 1; }
  if (g !== null) { S.fini = { gagnant: g, par, t: S.t }; ev(S, 'fin', S.fini); }
}
/** Intensité partagée par la musique et la lumière [doc] Modernisation_Gameplay.md. */
export function intensite(S) { if (S.fini) return 'CALME'; const c = S.camps; if (c[0].pv < c[0].pvMax * 0.3 || c[1].pv < c[1].pvMax * 0.3 || (S.obj && S.obj.k !== 'assaut' ? (S.obj.k === 'veillee' && S.obj.reste < 30) || (S.obj.k === 'tenir' && S.obj.reste < 15) || (S.obj.k === 'dechu' && S.unites.some((u) => u.boss && u.phase > 0)) || S.obj.passes === 2 || S.obj.souffle <= 3 : S.t > R.finNormale)) return 'CLIMAX'; return S.unites.length > 5 ? 'TENDU' : 'CALME'; }
export const serialiser = (S) => JSON.stringify({ ...S, ev: [] }, (k, v) => (typeof v === 'number' && !Number.isInteger(v) && k !== 't' ? +v.toFixed(5) : v));
export const restaurer = (txt) => { const S = JSON.parse(txt); if (S.v !== 1 || !Array.isArray(S.unites)) throw new Error('sauvegarde de bataille illisible'); S.obj ||= { k: 'assaut', reste: 0 }; for (const K of S.camps) { K.manaMax ||= R.manaMax; K.objets ||= {}; } return S; };
export { TALENTS };
