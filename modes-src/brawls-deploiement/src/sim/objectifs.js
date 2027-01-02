// Objectifs au-delà du Totem : Veillée, Escorte, Chevalier Déchu, Tambour de guerre. Types et intentions [doc] missions m2, m4, m6, m8 ; chiffres [calage].
import { OBJECTIFS, FIGURANTS } from './styles.js';
import { DT, multNiveau } from './regles.js';
import { estLibre } from './cartes.js';
const H = Math.hypot;
export function creerObjectifs({ ev, alea, base, unite, vivant, blesser, etourdir, proches, tourner, bouger, creerUnite, lineaire }) {
  const pts = (P) => { const L = []; let q = P[0]; L.push(q); for (const p of P) if (H(p[0] - q[0], p[1] - q[1]) > 0.01) { L.push(p); q = p; } return L; };
  function poserFigurant(S, id, camp, x, z, o) { const u = base(S, camp, x, z); Object.assign(u, { id, role: 'convoi', atk: 0, soin: 0, crit: 0, cad: 1, portee: 1.9, vit: 1, tal: [], rare: false, dist: false, race: FIGURANTS[id].race, garde: true, figurant: true, ...o }); u.pvM = u.pv; S.unites.push(u); return u; }
  function installer(S, C, k) {
    const O = OBJECTIFS[k]; S.obj = { k, reste: O.duree || 0 }; if (k === 'assaut' || k === 'tenir') return; S.camps[1].regen *= O.regen; S.obj.scelle = true; // hors d'atteinte [doc : totem non attaquable en Défense et Escorte]
    const m = multNiveau(S.camps[0].heros.niv), dur = S.script || { pv: 1, atk: 1 };
    if (k === 'convoi') { const L = ['L0', 'V', 'L1'].map((n) => C.ix[n]), o = C.options[0][C.ix.T0].find((o) => o.pts.some((p) => p[2] === L[0])), u = poserFigurant(S, 'convoi', 0, o.x, o.z, { pv: O.pv * m }); u.pts = pts(o.pts.map((p) => [...p])); u.pi = o.debut; Object.assign(S.obj, { n: u.n, carrefours: L, passes: 0, tenu: 0 }); }
    if (k === 'dechu') { const N = C.noeuds[C.ix.H], u = poserFigurant(S, 'dechu', 1, N.x, N.z, { pv: O.pv * (S.script ? 0.72 : multNiveau(S.camps[1].heros.niv)) * Math.sqrt(dur.pv), boss: true, role: 'boss', atk: 27 * (S.script ? 0.85 : m) * Math.sqrt(dur.atk), vit: 1.7, portee: 2.6, dir: Math.PI, pause: 2, phase: 0 }); S.obj.n = u.n; }
    if (k === 'tambour') { S.obj.souffle = O.souffle; S.pulse = O.periode; }
    if (k === 'veillee') S.obj.poussee = 0;
  }
  function vague(S, C, nb, mot) {
    const K = S.camps[1], O = C.options[1][C.ix.T1]; for (let i = 0; i < nb; i++) { const slot = K.unites[Math.floor(alea(S) * K.unites.length)], o = O[i % O.length], u = creerUnite(S, 1, slot, o, o.x + alea(S) - 0.5, o.z + alea(S) - 0.5); u.pv = u.pvM *= 0.72; u.vague = 1; S.unites.push(u); ev(S, 'deploie', { u: u.n, id: u.id, camp: 1, x: u.x, z: u.z }); } ev(S, 'vague', { mot });
  }
  // ----- le convoi -----
  function convoi(S, C, u) {
    const o = S.obj, cible = o.carrefours[o.passes], N = C.noeuds[cible]; u.enMarche = false; if (cible === undefined) return;
    const pres = S.unites.some((a) => a.camp === 0 && a !== u && a.pv > 0 && H(a.x - u.x, a.z - u.z) < 5.5), genant = S.unites.some((a) => a.camp === 1 && a.pv > 0 && H(a.x - u.x, a.z - u.z) < 3);
    if (H(N.x - u.x, N.z - u.z) < 1.2) { if (S.noeuds[cible].p === 0 && !genant) { o.tenu += DT / OBJECTIFS.convoi.tenue; if (o.tenu >= 1) { o.tenu = 0; o.passes++; ev(S, 'carrefour', { x: N.x, z: N.z, n: o.passes }); if (o.passes < 3) { u.pv = Math.min(u.pvM, u.pv + u.pvM * 0.12); } } } else o.tenu = Math.max(0, o.tenu - DT * 0.5); o.bloque = genant ? 'ennemi' : 'carrefour'; return; }
    o.bloque = genant ? 'ennemi' : pres ? '' : 'seul'; if (o.bloque) return; const g = u.pts[u.pi], d = H(g[0] - u.x, g[1] - u.z); if (d < 0.35 && u.pi < u.pts.length - 1) u.pi++; tourner(u, g[0], g[1], 0.08); bouger(S, C, u, (g[0] - u.x) / (d || 1), (g[1] - u.z) / (d || 1), OBJECTIFS.convoi.vit); u.enMarche = true;
  }
  // ----- le Chevalier Déchu : trois gestes à lire, trois phases -----
  const dansForme = (q, o) => { const dx = o.x - q.x, dz = o.z - q.z, d = H(dx, dz), s = Math.sin(q.dir), c = Math.cos(q.dir), av = dx * s + dz * c, lat = Math.abs(dx * c - dz * s); return q.f === 'cercle' ? d < q.r : q.f === 'cone' ? d < q.r && (av / (d || 1) > q.a || d < 0.9) : av > -0.6 && av < q.r && lat < q.l; };
  function dechu(S, C, u) {
    const N = C.noeuds[C.ix.H]; u.pause -= DT;
    const ph = u.pv < u.pvM * 0.33 ? 2 : u.pv < u.pvM * 0.66 ? 1 : 0; if (ph > u.phase) { u.phase = ph; ev(S, 'phase', { u: u.n, x: u.x, z: u.z, n: ph }); u.etat = 'marche'; const O = C.options[1][C.ix.H]; for (let i = 0; i < 2 + ph; i++) { const o = O[i % O.length], s = poserFigurant(S, 'spectre', 1, u.x + Math.sin(i * 2.1) * 1.6, u.z + Math.cos(i * 2.1) * 1.6, { pv: 58 * (S.script?.pv || 1), atk: 11 * (S.script?.atk || 1), cad: 1, vit: 2.5, role: 'dps_magical', garde: false }); if (!estLibre(C, s.x, s.z)) { s.x = u.x; s.z = u.z; } s.pts = o.pts; s.pi = o.debut; } u.pause = 1.4; }
    if (u.etat === 'arme') { // la zone est posée au sol dès le départ : ce qui est dessiné est exactement ce qui frappe
      u.te -= DT; if (u.te > 0) return; const q = u.coupB; u.etat = 'marche'; u.pause = [1.5, 1.15, 0.85][u.phase]; if (q.k === 'charge') { let l = 0; while (l < q.r - 1 && estLibre(C, u.x + Math.sin(q.dir) * 0.3, u.z + Math.cos(q.dir) * 0.3)) { u.x += Math.sin(q.dir) * 0.3; u.z += Math.cos(q.dir) * 0.3; l += 0.3; } }
      ev(S, 'frappeBoss', { u: u.n, f: q.f, x: q.x, z: q.z, dir: q.dir, r: q.r, l: q.l, rouge: q.rouge }); for (const o of [...S.unites]) if (o.camp === 0 && vivant(o) && dansForme(q, o)) blesser(S, u, o, u.atk * q.d * (o.poss || o.heros ? 1 : 0.85), { imparable: q.rouge, lourd: q.rouge, boss: 1 });
      if (q.suite && !(u.stun > 0)) armer(S, u, { ...q, suite: 0, te: 0.45, dir: q.dir + 0.5, x: u.x, z: u.z }); return;
    }
    if (u.pause > 0 && u.pause < 90) { const c = plusProche(S, u, 7); if (c) tourner(u, c.x, c.z, 0.05); return; }
    const c = plusProche(S, u, 8.5); if (!c || H(u.x - N.x, u.z - N.z) > 6.5) { const d = H(N.x - u.x, N.z - u.z); if (d > 0.6) { tourner(u, N.x, N.z, 0.1); bouger(S, C, u, (N.x - u.x) / d, (N.z - u.z) / d, u.vit); u.enMarche = true; } else { u.enMarche = false; if (u.pv < u.pvM && !c) u.pv = Math.min(u.pvM * [1, 0.66, 0.33][u.phase], u.pv + u.pvM * 0.008 * DT); } if (!c) return; }
    const d = H(c.x - u.x, c.z - u.z), foule = proches(S, u, 3.6).length, dir = Math.atan2(c.x - u.x, c.z - u.z), a = alea(S); u.enMarche = false;
    const G = {
      fauche: { k: 'fauche', f: 'cone', r: 3.9, a: 0.1, d: 1.05, te: 0.78, dir, suite: u.phase > 0 && a < 0.55 ? 1 : 0 },
      estoc: { k: 'estoc', f: 'ligne', r: 5, l: 0.75, d: 1.2, te: 0.6, dir },
      ecrase: { k: 'ecrase', f: 'cercle', r: 4.1, d: 1.35, te: 1.25, rouge: true, dir },
      charge: { k: 'charge', f: 'ligne', r: Math.min(8.5, d + 2.4), l: 1.25, d: 1.5, te: 1.05, rouge: true, dir },
    };
    if (d > 4.4 && a > 0.75 && d < 5) { u.pause = 0.25; return; }
    const choix = (d > 4.4 ? [['charge', 1]] : d > 3.2 ? [['charge', 0.4], ['estoc', 0.6]] : [['fauche', 0.42], ['estoc', 0.33], ['ecrase', foule >= 3 ? 0.7 : 0.25]]).filter(([k]) => d > 4.4 || k !== u.dernierG), somme = choix.reduce((t, [, p]) => t + p, 0); // jamais deux fois le même geste de près : il faut lire, pas réciter
    let x = alea(S) * somme, k = choix[0][0]; for (const [n, p] of choix) { x -= p; k = n; if (x <= 0) break; } u.dernierG = k; armer(S, u, G[k]);
  }
  function armer(S, u, q) { u.etat = 'arme'; u.te = q.te * [1, 0.94, 0.88][u.phase]; u.dir = q.dir; u.coupB = { x: u.x, z: u.z, ...q, T: u.te }; const p = S.unites.find((o) => o.poss && o.camp === 0); u.men = q.rouge ? 'lourd' : 'vif'; ev(S, 'arme', { u: u.n, d: u.te, boss: 1, rouge: q.rouge, g: q.k, poss: !!p && dansForme(u.coupB, p) }); }
  const plusProche = (S, u, r) => { let b = null, s = r; for (const o of S.unites) if (o.camp !== u.camp && vivant(o)) { const d = H(o.x - u.x, o.z - u.z) - (o.poss ? 0.8 : 0); if (d < s) { s = d; b = o; } } return b; };

  // ----- à chaque pas -----
  function pas(S, C) {
    const o = S.obj; if (!o || o.k === 'assaut' || o.k === 'tenir') return; o.reste = Math.max(0, o.reste - DT); const O = OBJECTIFS[o.k];
    if (o.k === 'veillee' && O.poussees[o.poussee] !== undefined && S.t >= O.poussees[o.poussee]) { o.poussee++; vague(S, C, 1 + o.poussee, `Poussée ${o.poussee} sur 3`); }
    if (o.k === 'dechu' && o.scelle && !vivant(unite(S, o.n))) { o.scelle = false; S.camps[1].pv = S.camps[1].pvMax * (S.script ? 1 : 0.4); ev(S, 'descelle', { camp: 1 }); }
  }
  /** Pulsation du tambour de guerre. Renvoie la période suivante. */
  function pulsation(S, C, tenant) { const o = S.obj; if (o.k !== 'tambour') return 0; const n = tenant === 0 ? 2 : 1; o.souffle = Math.max(0, o.souffle - n); ev(S, 'souffleTambour', { n, reste: o.souffle }); if (tenant !== 0 && o.souffle > 0) vague(S, C, 3, 'Le tambour appelle'); return OBJECTIFS.tambour.periode; }
  function verdict(S) {
    const o = S.obj, [a, b] = S.camps; if (!o || o.k === 'assaut') return null; if (a.pv <= 0) return { g: 1, par: 'totem' };
    if (o.k === 'veillee' || o.k === 'tenir') return o.reste <= 0 ? { g: 0, par: 'veillee' } : 0; if (o.k === 'tambour') return o.souffle <= 0 ? { g: 0, par: 'tambour' } : 0;
    if (o.k === 'convoi') return o.passes >= 3 ? { g: 0, par: 'convoi' } : !vivant(unite(S, o.n)) ? { g: 1, par: 'convoi' } : o.reste <= 0 ? { g: 1, par: 'temps' } : 0;
    return b.pv <= 0 ? { g: 0, par: 'totem' } : o.reste <= 0 ? { g: 1, par: 'temps' } : 0;
  }
  /** Les alliés ne s'acharnent pas sur un Totem hors d'atteinte : ils tiennent la ligne utile. */
  function retenu(S, C, u) {
    const o = S.obj; if (!o?.scelle || u.camp !== 0 || u.role === 'convoi') return false; if (o.k === 'veillee' || o.k === 'tenir') return u.z > 3.6; if (o.k === 'dechu') return u.z > 9.5; if (o.k === 'tambour') return u.z > 9.5;
    const c = unite(S, o.n); if (!c) return false; const d = H(c.x - u.x, c.z - u.z); return (d < 8 && u.z > c.z + 2.6) || u.z > 13;
  }
  /** Intérêt d'une route pour l'IA, dans les deux camps. */
  function attrait(S, C, camp, o) { const b = S.obj; if (!b || b.k === 'assaut' || b.k === 'veillee' || b.k === 'tenir') return 0; const p = b.k === 'tambour' ? { x: 0, z: 0 } : unite(S, b.n); if (!p) return 0; return o.pts.some((q, i) => i >= o.debut && H(q[0] - p.x, q[1] - p.z) < 2.6) ? (b.k === 'convoi' ? 3 : 2) : 0; }
  return { installer, convoi, dechu, pas, pulsation, verdict, retenu, attrait };
}
