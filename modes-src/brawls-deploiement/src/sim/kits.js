// Capacités des douze héros. Deux temps : preparer() choisit et engage la cible, effet() se résout au contact du geste [doc §192 à 198].
// Une capacité refusée (aucune cible, PV pleins, hors portée) ne coûte pas sa recharge [doc].
import { estLibre } from './cartes.js';
import { KITS, R } from './regles.js';
const H = Math.hypot;

export function creerKits({ ev, alea, unite, vivant, blesser, soigner, ralentir, etourdir, enraciner, endormir, ensevelir, eclat, proches, viser, boostAtk, deplacer, porteeDe }) {
  /** Dégâts exprimés dans l'échelle des fiches historiques, puis suivis par l'attaque réelle du héros. */
  const D = (S, u, doc) => doc / KITS[u.id].atk * R.capacite * u.atk * boostAtk(S, u);
  const amis = (S, u, r, soi = true) => [...(soi ? [u] : []), ...proches(S, u, r, true)], part = (o) => o.pv / o.pvM;
  const blesses = (S, u, r, soi = true) => amis(S, u, r, soi).filter((o) => o.pv < o.pvM - 1).sort((a, b) => part(a) - part(b));
  const cible = (S, u, r) => { const o = viser(S, u, r); return o && { c: o.n, x: o.x, z: o.z }; };
  const zone = (S, u, k, x, z, r, t, plus) => { S.zones.push({ k, camp: u.camp, de: u.n, x, z, r, t, T: t, ...plus }); };
  const tir = (S, u, o, d, v, plus) => { S.tirs.push({ n: S.suivant++, de: u.n, camp: u.camp, x: u.x, z: u.z, y: 1.3, vers: o.c || 0, vx: o.x, vz: o.z, d, v, r: 0, id: u.id, cap: 1, ...plus }); };
  const pres = (u, o, r) => o && H(o.x - u.x, o.z - u.z) <= r, soi = () => ({}), si = (v) => (v ? {} : null);
  /** Soin d'un héros : Elowen +12 % sur les Elfes, Communion de Grum (un allié de plus, à 60 %) [doc]. */
  function soin(S, u, o, v, discret) {
    soigner(S, u, o, v * (u.id === 'elowen_leader' && o.race === 'Elfe' ? 1.12 : 1), discret);
    if (u.id === 'grum_mythic') { const b = S.unites.filter((x) => x.camp === u.camp && x !== o && x.pv < x.pvM - 1 && x.role !== 'convoi').sort((a, b) => part(a) - part(b))[0]; if (b) { soigner(S, u, b, v * 0.6, discret); if (!discret) ev(S, 'communion', { u: b.n, de: o.n }); } }
  }
  function atterrir(C, u, dx, dz, max, min = 1.5) { for (let l = max; l >= min; l -= 0.3) if (estLibre(C, u.x + dx * l, u.z + dz * l)) return { x: u.x + dx * l, z: u.z + dz * l }; return null; }

  const K = {
    sevan_leader: {
      q: [(S, C, u) => cible(S, u, 7), (S, C, u, x) => { const o = unite(S, x.c); if (!pres(u, o, 9)) return; const d = H(o.x - u.x, o.z - u.z) || 1, l = Math.max(0, d - 1.4); ev(S, 'corde', { u: u.n, x: o.x, z: o.z }); deplacer(o, (u.x - o.x) / d, (u.z - o.z) / d, l, 0.22); etourdir(S, o, 0.8); blesser(S, u, o, D(S, u, 15), { cap: 1 }); }],
      e: [(S, C, u) => cible(S, u, 6.5), (S, C, u, x) => { const o = unite(S, x.c); if (!vivant(o)) return; o.force = u.n; o.forceT = 3; o.cible = u.n; if (o.etat === 'arme') { o.etat = 'marche'; o.te = 0; } ev(S, 'provoque', { u: o.n, de: u.n, x: o.x, z: o.z }); }],
      r: [(S, C, u) => { const o = proches(S, u, 7, true).filter((o) => o.role !== 'convoi').sort((a, b) => part(a) - part(b))[0]; return o && (u.poss || part(o) < 0.6) ? { c: o.n } : null; }, (S, C, u, x) => { const c = S.camps[u.camp]; c.corde = 8; c.lien = x.c; ev(S, 'lien', { u: u.n, vers: x.c }); }],
    },
    grimjaw_leader: {
      q: [(S, C, u) => cible(S, u, 3.4), (S, C, u, x) => { const o = unite(S, x.c); if (!vivant(o) || !pres(u, o, 3.4)) return ev(S, 'vide', { u: u.n }); blesser(S, u, o, D(S, u, 22), { crit: 1, cap: 1 }); }],
      e: [(S, C, u) => si(proches(S, u, 5).length), (S, C, u) => { ev(S, 'cri', { u: u.n, x: u.x, z: u.z, r: 5 }); for (const o of proches(S, u, 5)) { etourdir(S, o, 1.5); o.peur = 1.5; } }],
      r: [(S, C, u) => cible(S, u, 3.8), (S, C, u, x) => { const o = unite(S, x.c), n = u.recus.filter((t) => S.t - t < 10).length; ev(S, 'seisme', { x: u.x + Math.sin(u.dir) * 1.8, z: u.z + Math.cos(u.dir) * 1.8, r: 2 + n * 0.12, n }); if (!vivant(o) || !pres(u, o, 4.2)) return ev(S, 'vide', { u: u.n }); blesser(S, u, o, D(S, u, 20 + 10 * n), { crit: 1, cap: 1 }); u.recus = []; }],
    },
    sanchez_leader: {
      q: [(S, C, u) => si(blesses(S, u, 5).length), (S, C, u) => { ev(S, 'pulse', { x: u.x, z: u.z, r: 5, soin: 1 }); for (const o of blesses(S, u, 5)) soin(S, u, o, 12 * R.capacite * u.atk / 24); }],
      e: [(S, C, u) => cible(S, u, 7.5), (S, C, u, x) => zone(S, u, 'rythme', x.x, x.z, 3.2, 2.5, { l: 0.4 })],
      r: [(S, C, u) => si(proches(S, u, 5.5).length), (S, C, u) => zone(S, u, 'silence', u.x, u.z, 5.5, 1.5, { l: 0.5, d: D(S, u, 44) })],
    },
    halgrim_leader: {
      q: [(S, C, u) => cible(S, u, 6) || (u.poss ? {} : null), (S, C, u, x) => { const o = unite(S, x.c), dx = o ? o.x - u.x : Math.sin(u.dir), dz = o ? o.z - u.z : Math.cos(u.dir), d = H(dx, dz) || 1; u.dir = Math.atan2(dx, dz); u.charge = { k: 'bouclier', x: dx / d, z: dz / d, l: o ? d + 0.4 : 4, v: 13 }; }],
      e: [(S, C, u) => { const o = proches(S, u, 7, true).sort((a, b) => part(a) - part(b))[0]; return o ? { c: o.n } : null; }, (S, C, u, x) => { const o = unite(S, x.c); if (!vivant(o)) return; o.reduc = 0.35; o.reducT = 5; o.acier = 5; ev(S, 'renforce', { u: o.n, x: o.x, z: o.z }); }],
      r: [(S, C, u) => si(u.poss || proches(S, u, 5).length), (S, C, u) => { u.reduc = 0.5; u.reducT = 5; u.brise = 5; ev(S, 'renforce', { u: u.n, x: u.x, z: u.z, or: 1 }); }],
    },
    grindlewick_leader: {
      q: [(S, C, u) => cible(S, u, 8), (S, C, u, x) => tir(S, u, { x: x.x, z: x.z }, D(S, u, 18), 11, { r: 2.3, plein: 1, bombe: 1 })],
      e: [(S, C, u) => si(u.poss || proches(S, u, 7).length), (S, C, u) => { let x = u.x + Math.sin(u.dir) * 1.4, z = u.z + Math.cos(u.dir) * 1.4; if (!estLibre(C, x, z)) { x = u.x; z = u.z; } zone(S, u, 'piege', x, z, 2.3, 12, { arme: 0.8, d: D(S, u, 26) }); }],
      r: [(S, C, u) => (proches(S, u, 6).length ? { n: Math.floor(alea(S) * 3) } : null), (S, C, u, x) => {
        ev(S, 'invention', { u: u.n, x: u.x, z: u.z, n: x.n });
        if (x.n === 0) eclat(S, u, u.x, u.z, 5, D(S, u, 40), null, { cap: 1 }); else if (x.n === 1) S.camps[u.camp].surcharge = 6; else for (const o of proches(S, u, 6)) etourdir(S, o, 2);
      }],
    },
    elowen_leader: {
      q: [(S, C, u) => { const o = blesses(S, u, 8)[0]; return o ? { c: o.n } : null; }, (S, C, u, x) => { const o = unite(S, x.c); if (vivant(o)) soin(S, u, o, 25 * R.capacite * u.atk / 10); }],
      e: [(S, C, u) => cible(S, u, 8), (S, C, u, x) => { const o = unite(S, x.c); if (vivant(o)) enraciner(S, o, 1.8); }],
      r: [(S, C, u) => si(blesses(S, u, 6).length || u.poss), (S, C, u) => zone(S, u, 'racines', u.x, u.z, 2, 9, { max: 5.6, soin: 13 * u.atk / 10 })],
    },
    kestrel_leader: {
      q: [(S, C, u) => cible(S, u, 10), (S, C, u, x) => { const o = unite(S, x.c); if (o) tir(S, u, { c: o.n, x: o.x, z: o.z }, D(S, u, 16), 30, { trait: 1 }); }],
      e: [(S, C, u) => si(u.poss), (S, C, u) => { u.charge = { k: 'elan', x: Math.sin(u.dir), z: Math.cos(u.dir), l: 4.6, v: 19 }; u.cd = 0; }],
      r: [(S, C, u) => cible(S, u, 9) || (u.poss ? {} : null), (S, C, u, x) => { const o = unite(S, x.c); if (o) u.dir = Math.atan2(o.x - u.x, o.z - u.z); u.charge = { k: 'horizon', x: Math.sin(u.dir), z: Math.cos(u.dir), l: 17, v: 14, d: D(S, u, 24), vus: [], suit: 1 }; }],
    },
    isolde_leader: {
      q: [(S, C, u) => { const o = viser(S, u, 9.5); if (!o) return null; const v = o.vx !== undefined && o.poss ? H(o.vx, o.vz) : o.enMarche ? o.vit : 0, td = 0.24 + H(o.x - u.x, o.z - u.z) / 26, px = o.x + Math.sin(o.dir) * v * td, pz = o.z + Math.cos(o.dir) * v * td; return { x: px, z: pz, prevu: v > 0.4 ? 1 : 0 }; }, (S, C, u, x) => tir(S, u, { x: x.x, z: x.z }, D(S, u, x.prevu ? 21 : 14), 26, { r: 1.5, plein: 1, prevu: x.prevu, nova: true })], // [doc] 21 si prédit, 14 sinon
      e: [(S, C, u) => cible(S, u, 9), (S, C, u, x) => { const o = unite(S, x.c); if (!vivant(o)) return; ralentir(o, 0.2, 3); o.magie = 6; o.sceau = 6; ev(S, 'sceau', { u: o.n, x: o.x, z: o.z }); }],
      r: [(S, C, u) => si(proches(S, u, 8).length), (S, C, u) => { ev(S, 'pulse', { x: u.x, z: u.z, r: 8, id: u.id }); for (const o of proches(S, u, 8)) { o.magie = 7; o.sceau = 7; ralentir(o, 0.15, 2); ev(S, 'sceau', { u: o.n, x: o.x, z: o.z }); } }],
    },
    ruumba_leader: {
      q: [(S, C, u) => { const L = proches(S, u, 4); return L.length ? { L: L.map((o) => o.n) } : null; }, (S, C, u, x) => { ev(S, 'seisme', { x: u.x, z: u.z, r: 4 }); for (const n of x.L) { const o = unite(S, n); if (vivant(o)) blesser(S, u, o, D(S, u, 18), { cap: 1 }); } }], // [doc] le groupe engagé au départ garde le résultat
      e: [(S, C, u) => si(proches(S, u, 8, true).length && (u.poss || proches(S, u, 6).length)), (S, C, u) => { u.battement = 6; ev(S, 'pulse', { x: u.x, z: u.z, r: 6, id: u.id }); }],
      r: [(S, C, u) => si(proches(S, u, 5).length), (S, C, u) => zone(S, u, 'tempo', u.x, u.z, 5, 8, { d: D(S, u, 5) })],
    },
    grum_mythic: {
      q: [(S, C, u) => cible(S, u, 7) || (blesses(S, u, 3).length ? { x: u.x, z: u.z } : null), (S, C, u, x) => zone(S, u, 'mafe', x.x, x.z, 3.3, 6, { l: 0.4, soin: 7 * u.atk / 12 })],
      e: [(S, C, u) => si(proches(S, u, 4.6).length), (S, C, u) => { ev(S, 'souffle', { u: u.n, x: u.x, z: u.z, dir: u.dir, r: 5.2 }); for (const o of proches(S, u, 5.2)) { const d = H(o.x - u.x, o.z - u.z) || 1; if (((o.x - u.x) * Math.sin(u.dir) + (o.z - u.z) * Math.cos(u.dir)) / d > 0.45) endormir(S, o, 4); } }],
      r: [(S, C, u) => si(blesses(S, u, 5).length > 1 || (u.poss && blesses(S, u, 5).length)), (S, C, u) => { zone(S, u, 'seve', u.x, u.z, 5, 6, { soin: 24 * u.atk / 12 }); u.plante = 6; }],
    },
    sevan_mythic: {
      q: [(S, C, u) => { const o = viser(S, u, 8); return o || u.poss ? { dir: o ? Math.atan2(o.x - u.x, o.z - u.z) : u.dir } : null; }, (S, C, u, x) => zone(S, u, 'eboulis', u.x, u.z, 1.15, 0.8, { vx: Math.sin(x.dir) * 11, vz: Math.cos(x.dir) * 11, d: D(S, u, 15), fin: D(S, u, 9), vus: [] })],
      e: [(S, C, u) => { // Don Mythique : le seul saut du jeu. En possession, une fois par possession [doc, Idées #10].
        if (u.poss && u.sautPris) return null; const o = viser(S, u, 7.5, 0.4); if (!o && !u.poss) return null; const d = o ? H(o.x - u.x, o.z - u.z) : 6; if (o && d < 2.4 && !u.poss) return null;
        return atterrir(C, u, o ? (o.x - u.x) / d : Math.sin(u.dir), o ? (o.z - u.z) / d : Math.cos(u.dir), Math.max(2, d));
      }, (S, C, u, x) => { const T = [0.62, 0.8, 1.04][Math.floor(alea(S) * 3)]; u.sautPris = true; u.dir = Math.atan2(x.x - u.x, x.z - u.z); u.saut = { x0: u.x, z0: u.z, x1: x.x, z1: x.z, t: 0, T, d: D(S, u, 34) }; ev(S, 'envol', { u: u.n, x: u.x, z: u.z }); }],
      r: [(S, C, u) => { const o = viser(S, u, 8); return o || u.poss ? { dir: o ? Math.atan2(o.x - u.x, o.z - u.z) : u.dir } : null; }, (S, C, u, x) => zone(S, u, 'avalanche', u.x - Math.sin(x.dir), u.z - Math.cos(x.dir), 3.2, 1.25, { vx: Math.sin(x.dir) * 10, vz: Math.cos(x.dir) * 10, d: D(S, u, 26), vus: [] })],
    },
    flo_mythic: {
      q: [(S, C, u) => cible(S, u, 8), (S, C, u, x) => tir(S, u, { x: x.x, z: x.z }, D(S, u, 13), 13, { r: 1.9, plein: 1, chope: 1 })],
      e: [(S, C, u) => si((u.ivre || 0) < 5 && (u.poss || proches(S, u, 5).length)), (S, C, u) => { u.ivre = Math.min(R.ivresseMax, (u.ivre || 0) + 3); u.ivreT = 9; soin(S, u, u, 14 * R.capacite * u.atk / 20); ev(S, 'rasade', { u: u.n, x: u.x, z: u.z }); }],
      r: [(S, C, u) => si(proches(S, u, 3.4).length), (S, C, u) => { u.danse = 2.1; u.danseA = 0; }],
    },
  };
  return {
    preparer: (S, C, u, t) => (KITS[u.id] ? K[u.id][t][0](S, C, u) : null), effet: (S, C, u, t, x) => K[u.id][t][1](S, C, u, x || {}), soinHeros: soin, D,
  };
}
