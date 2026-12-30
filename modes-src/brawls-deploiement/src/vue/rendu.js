// Mise en scène : caméras, interpolation, animations, effets, surcouche 2D (PV, chiffres). Ne modifie jamais la simulation.
import { carte, altitude } from '../sim/cartes.js';
import { UNITES, HEROS } from '../data/roster.js';
import { creerGL, Lot, M4, nor, sub, BOITE, CYL, CONE, BOULE, ANNEAU } from './gl.js';
import { Pile, rgb, dessinerFigurine, hauteurFigurine, couleurAccent, TONS } from './figurines.js';
import { batir, dessinerNoeuds, AMBIANCES } from './monde.js';
const lerp = (a, b, t) => a + (b - a) * t, ang = (a, b, t) => { let d = b - a; d = Math.atan2(Math.sin(d), Math.cos(d)); return a + d * t; };
const COUL = ['#3fb6ff', '#ff4b3a'], CAMPV = COUL.map(rgb), OR = rgb('#ffd45a');

export function creerRendu(cv, sur) {
  const G = creerGL(cv); if (!G) return null; const cx = sur.getContext('2d'), lot = new Lot(), m = new Pile(lot);
  const V = { t: 0, monde: null, C: null, anim: new Map(), avant: new Map(), fx: [], txt: [], morts: [], choc: [0, 0], secousse: 0, cam: null, tension: 0, melange: 0, yaw: 0, pitch: 0.34, qualite: 'auto', dt60: 16, options: null, fantome: null, tons: {}, marge: { h: 0.1, b: 0.2 } };
  let W = 1, Hh = 1, ratio = 1, iw = 1, ih = 1, vp = null, oeil = [0, 0, 0];
  const taille = () => { const r = cv.getBoundingClientRect(); ratio = Math.min(2, window.devicePixelRatio || 1); W = Math.max(1, r.width); Hh = Math.max(1, r.height); cv.width = sur.width = Math.round(W * ratio); cv.height = sur.height = Math.round(Hh * ratio); const court = Math.min(W, Hh), cible = V.qualite === 'haute' ? 720 : V.qualite === 'basse' ? 380 : 560, k = Math.min(ratio, cible / court); iw = Math.max(2, Math.round(W * k)); ih = Math.max(2, Math.round(Hh * k)); };
  taille(); if (typeof ResizeObserver !== 'undefined') new ResizeObserver(taille).observe(cv);
  const charger = (id) => { V.C = carte(id); V.monde = batir(V.C); G.terrain(V.monde.terrain); G.decor(V.monde.decor); V.anim.clear(); V.avant.clear(); V.fx = []; V.txt = []; V.morts = []; V.cam = null; V.melange = 0; };
  const sol = (x, z) => { let y = altitude(V.C, x, z); if (V.C.biome === 'jungle' && Math.hypot(x, z) < 2.55) y += 0.5; return y; };

  // ---- caméras ----
  function camTactique() {
    const paysage = W > Hh * 1.02, a = W / Hh, fov = 0.62, avant = paysage ? [1, 0, 0] : [0, 0, 1], pente = paysage ? 0.92 : 1.02, dir = [avant[0] * Math.cos(pente), -Math.sin(pente), avant[2] * Math.cos(pente)];
    const coins = []; for (const x of [-13.5, 13.5]) for (const z of [-23, 23]) coins.push([x, 0, z]); let c = [0, 0, 0], d = 40;
    const P = M4.persp(fov, a, 1, 160), ok = (D, off) => { const cible = [avant[0] * off, 0, avant[2] * off], e = [cible[0] - dir[0] * D, -dir[1] * D, cible[2] - dir[2] * D], v = M4.mul(P, M4.vue(e, cible)); let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const q of coins) { const p = M4.proj(v, ...q); x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); } return { x: Math.max(-x0, x1), y0, y1, e, cible }; };
    let r; for (d = 24; d < 150; d += 0.7) { let off = 0; for (let k = 0; k < 5; k++) { r = ok(d, off); const mil = (r.y0 + r.y1) / 2, voulu = (V.marge.b - V.marge.h); off += (mil - voulu) * d * 0.33; } r = ok(d, off); if (r.x < 1.0 && r.y1 < 1 - V.marge.h * 2 + 0.03 && r.y0 > -1 + V.marge.b * 2 - 0.03) break; }
    return { e: r.e, c: r.cible, fov, d };
  }
  function camPossession(u, a, mobile) {
    const y = sol(u.x, u.z), cy = Math.cos(V.pitch), f = [Math.sin(V.yaw) * cy, -Math.sin(V.pitch), Math.cos(V.yaw) * cy], D = mobile ? 6.4 : 6.1, dr = [-Math.cos(V.yaw), 0, Math.sin(V.yaw)], ep = mobile ? 0 : 0.55;
    const c = [a.x + dr[0] * ep, y + 1.75, a.z + dr[2] * ep], e = [c[0] - f[0] * D, Math.max(0.6, c[1] - f[1] * D), c[2] - f[2] * D]; 
    V.caches = V.C.noeuds.map((N, i) => { // Totem ou tour entre la caméra et le héros : on l'efface plutôt que de coller la caméra au dos
      const r = N.type === 'totem' ? 2.4 : N.type === 'tour' ? 1.5 : 0; if (!r) return false; const X = N.x + V.monde.place[i][0], Z = N.z + V.monde.place[i][1], dx = e[0] - c[0], dz = e[2] - c[2], q = Math.max(0, Math.min(1, ((X - c[0]) * dx + (Z - c[2]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(c[0] + dx * q - X, c[2] + dz * q - Z) < r;
    });
    e[1] = Math.max(e[1], V.monde.h(e[0], e[2]) + 0.7); return { e, c: [c[0] + f[0] * 4, c[1] + f[1] * 4, c[2] + f[2] * 4], fov: 0.98 };
  }
  // ---- évènements de simulation -> effets ----
  const etinc = (x, y, z, c, n, v = 4, e = 1, s = 0.14) => { for (let i = 0; i < n && V.fx.length < 420; i++) { const a = Math.random() * 6.28, b = Math.random(); V.fx.push({ k: 'p', x, y, z, vx: Math.sin(a) * v * b, vy: 1.5 + Math.random() * v * 0.8, vz: Math.cos(a) * v * b, t: 0, d: 0.35 + Math.random() * 0.35, c, e, s: s * (0.6 + Math.random() * 0.8) }); } };
  const onde = (x, z, r, c, d = 0.45, h = 0.12) => V.fx.push({ k: 'o', x, y: sol(x, z) + h, z, r, c, t: 0, d }), texte = (x, z, s, c, g = 1, y = 2.4) => { if (V.txt.length > 46) V.txt.shift(); V.txt.push({ x: x + (Math.random() - 0.5) * 0.5, z, y: sol(x, z) + y, s, c, g, t: 0 }); };
  const A = (n) => { let a = V.anim.get(n); if (!a) V.anim.set(n, a = { x: 0, z: 0, dir: 0, ph: Math.random() * 6, va: 0, arme: 0, coup: 9, gel: 0, nait: 0 }); return a; };
  function evenements(S) {
    for (const e of S.ev) {
      const a = e.u && V.anim.get(e.u);
      switch (e.k) {
        case 'deploie': { const q = A(e.u); q.nait = 0.001; q.x = e.x; q.z = e.z; onde(e.x, e.z, 1.7, CAMPV[e.camp]); etinc(e.x, sol(e.x, e.z) + 0.2, e.z, rgb('#d8c8a0'), 9, 3, 0, 0.18); break; }
        case 'coup': { const u = S.unites.find((o) => o.n === e.u), g = e.crit || e.fort; if (u) { etinc(e.x, sol(e.x, e.z) + 1, e.z, e.voile ? rgb('#c8a8ff') : e.crit ? OR : rgb('#ffe9c8'), e.crit ? 11 : 4, e.crit ? 6 : 3.4); if (!e.pur || e.d > 3) texte(e.x, e.z, String(e.d), e.voile ? '#cdb4ff' : e.crit ? '#ffd45a' : u.camp ? '#fff4e2' : '#ffa596', g ? 1.5 : 1); if (a) a.gel = Math.min(0.1, 0.02 + e.d * 0.0018); const b = V.anim.get(e.de); if (b && g) b.gel = 0.06; if (u.poss || S.unites.some((o) => o.n === e.de && o.poss)) V.secousse = Math.max(V.secousse, Math.min(0.5, 0.1 + e.d * 0.009)); } break; }
        case 'elan': case 'frappe': if (a) a.coup = 0; break; case 'tir': if (a) a.coup = 0; break; case 'vide': if (a && a.coup > 1) a.coup = 0; break;
        case 'soin': texte(e.x, e.z, '+' + e.d, '#8dffa0', 1); etinc(e.x, sol(e.x, e.z) + 0.6, e.z, rgb('#7dff9a'), 4, 1.6); break; case 'voile': onde(e.x, e.z, 1.1, rgb('#c8a8ff')); break;
        case 'mort': { const q = V.anim.get(e.u); if (q) { V.morts.push({ id: e.id, camp: e.camp, a: { ...q }, t: 0 }); V.anim.delete(e.u); V.avant.delete(e.u); } etinc(e.x, sol(e.x, e.z) + 0.8, e.z, CAMPV[e.camp], 10, 4); break; }
        case 'capture': onde(e.x, e.z, 4.5, CAMPV[e.camp], 0.8); etinc(e.x, sol(e.x, e.z) + 1, e.z, CAMPV[e.camp], 24, 7); texte(e.x, e.z, e.type === 'veine' ? 'VEINE' : e.type === 'tambour' ? 'TAMBOUR' : e.type === 'tour' ? 'TOUR' : 'CAMP', COUL[e.camp], 1.5, 3.6); break;
        case 'eclat': onde(e.x, e.z, e.r * 2, e.id === 'fizzwick' || e.id === 'cinderpocket' ? rgb('#ffa040') : couleurAccent(e.id), 0.4); etinc(e.x, sol(e.x, e.z) + 0.3, e.z, e.id === 'cinderpocket' || e.id === 'fizzwick' ? rgb('#ff8a30') : couleurAccent(e.id), e.nova ? 26 : 14, e.nova ? 8 : 5, 1, 0.2); if (e.nova) V.secousse = Math.max(V.secousse, 0.14); break;
        case 'parade': V.fx.push({ k: 'eclair', x: e.x, y: sol(e.x, e.z) + 1.2, z: e.z, t: 0, d: 0.28 }); etinc(e.x, sol(e.x, e.z) + 1.2, e.z, OR, 26, 8); texte(e.x, e.z, 'PARADE', '#ffd45a', 1.7, 2.9); V.secousse = 0.3; { const b = V.anim.get(e.u); if (b) b.gel = 0.13; } break;
        case 'riposte': texte(e.x, e.z, 'RIPOSTE', '#ffd45a', 1.6, 3.1); break; case 'esquive': texte(e.x, e.z, 'ESQUIVE', '#bfe9ff', 1.2, 2.8); break; case 'brise': V.secousse = 0.5; break; case 'garde': etinc(e.x, sol(e.x, e.z) + 1.1, e.z, rgb('#ffffff'), 5, 3); break;
        case 'capacite': if (a) { a.coup = 0; a.geste = 0.35; } onde(e.x, e.z, 3, couleurAccent(e.id), 0.4); break; case 'corde': V.fx.push({ k: 'corde', de: e.u, x: e.x, z: e.z, t: 0, d: 0.3 }); break;
        case 'totem': V.choc[e.camp] = 1; { const n = nor([Math.random() - 0.5, 0, Math.random() - 0.5]); etinc(e.x + n[0], 1.4, e.z + n[2], rgb('#c89a6a'), 3, 3, 0, 0.2); } break;
        case 'sursaut': onde(e.x, e.z, 18, CAMPV[e.camp], 0.9, 0.3); onde(e.x, e.z, 13, OR, 0.7, 0.4); etinc(e.x, 2, e.z, CAMPV[e.camp], 50, 14, 1, 0.24); V.secousse = 0.5; break;
        case 'pulsation': onde(e.x, e.z, 26, e.camp < 0 ? rgb('#e0d8c0') : CAMPV[e.camp], 1.1, 0.4); V.secousse = Math.max(V.secousse, 0.16); break; case 'possede': case 'heros': if (a || e.k === 'heros') { const u = S.unites.find((o) => o.n === e.u); if (u) onde(u.x, u.z, 3, OR, 0.6); } break;
        case 'fin': { const p = e.gagnant === 0 ? 1 : 0, T = V.C.noeuds[V.C.ix[p ? 'T1' : 'T0']]; if (e.par === 'totem') { for (let i = 0; i < 4; i++) onde(T.x, T.z, 6 + i * 5, CAMPV[p], 0.6 + i * 0.25, 0.3); etinc(T.x, 2, T.z, CAMPV[p], 90, 13, 1, 0.3); etinc(T.x, 2, T.z, rgb('#8a5f3c'), 50, 9, 0, 0.4); V.secousse = 0.9; } break; }
      }
    }
  }
  /** Après chaque pas : mémorise la position précédente pour interpoler. */
  function apresPas(S) { evenements(S); }
  function avantPas(S) { for (const u of S.unites) V.avant.set(u.n, [u.x, u.z, u.dir]); }

  function image(S, dt, alpha, vue) {
    V.t += dt; const t = V.t; V.dt60 = V.dt60 * 0.95 + dt * 1000 * 0.05; lot.vider(); m.flash = m.fantome = 0; const C = V.C; if (!C) return; V.choc = V.choc.map((x) => Math.max(0, x - dt * 5)); V.secousse = Math.max(0, V.secousse - dt * 1.6);
    const poss = S.unites.find((u) => u.poss && u.camp === 0); if (!poss) V.caches = null; const vus = new Set(); let pa = null;
    dessinerNoeuds(m, C, S, t, V);
    for (const u of S.unites) {
      vus.add(u.n); const a = A(u.n), p = V.avant.get(u.n) || [u.x, u.z, u.dir], x = lerp(p[0], u.x, alpha), z = lerp(p[1], u.z, alpha); a.gel = Math.max(0, a.gel - dt); const d = a.gel > 0 ? 0 : dt;
      const v = Math.hypot(x - a.x, z - a.z) / Math.max(dt, 1e-3); if (v < 30) { a.va = lerp(a.va, Math.min(1, v / 1.4), Math.min(1, dt * 9)); a.ph += Math.min(v, 9) * d * 3.6; } a.x = x; a.z = z; a.dir = ang(a.dir, ang(p[2], u.dir, alpha), Math.min(1, dt * 16)); if (u === poss) pa = a;
      if (a.nait) a.nait = Math.min(1, a.nait + dt * 3.2); a.coup += d * 3.1; a.geste = Math.max(0, (a.geste || 0) - d); a.arme = u.etat === 'arme' ? Math.min(1, a.arme + d * (u.te > 0.35 ? 3 : 6)) : u.etat === 'coup' && !u.parti ? Math.min(1, a.arme + d * 9) : Math.max(0, a.arme - d * 9);
      const y = sol(x, z), n = a.nait && a.nait < 1 ? a.nait : 1, chute = (1 - n) ** 2 * 5, e = lerp(1.42, 1, V.melange);
      m.push().t(x, y + chute, z).ry(a.dir).s(e * (n < 1 ? 0.9 + 0.1 * n : 1)); m.flash = u.touche > 0 ? u.touche * (u === poss ? 2 : 4.5) : 0;
      dessinerFigurine(m, u.id, { t, marche: a.ph, va: a.va, arme: a.arme, coup: a.coup < 1 ? a.coup : 0, garde: u.enGarde || u.pare > 0, sonne: u.stun > 0, roule: u.etat === 'esquive' ? 1 - u.te / 0.42 : 0, geste: a.geste > 0 }, { camp: u.camp, g: u.n, ton: u.camp === 0 ? V.tons[u.id] : null, plat: V.melange > 0.5 }); m.flash = 0; const h = hauteurFigurine(u.id);
      if (u.voile > 1) for (let i = 0; i < 5; i++) m.push().ry(t * 0.8 + i * 1.256).t(0, h * 0.5, 0.75).f(BOITE, 0.4, h * 0.6, 0.04, rgb('#c8a8ff'), 0.7).pop();
      if (u.stun > 0) for (let i = 0; i < 3; i++) m.push().t(0, h + 0.25, 0).ry(t * 5 + i * 2.09).t(0, 0, 0.42).f(BOITE, 0.13, 0.13, 0.13, OR, 1).pop(); if (u.marque > 0) m.push().t(0, h + 0.35, 0).ry(t * 2).f(BOITE, 0.26, 0.26, 0.05, rgb('#59c8ff'), 1).pop(); if (u.dotT > 0 && Math.random() < 0.12) etinc(x, y + 0.6, z, rgb('#8ae04a'), 1, 1); if (u.hate > 0) m.push().t(0, 0.16, 0).f(ANNEAU, 1.5 + Math.sin(t * 12) * 0.12, 1, 1.5 + Math.sin(t * 12) * 0.12, OR, 1).pop(); if (u.prov > 0) m.push().t(0, 0.2, 0).f(ANNEAU, 2.2, 1, 2.2, rgb('#ff7a3a'), 1).pop();
      if (u.etat === 'arme' && poss && u.cible === poss.n) { const f = 1 - Math.max(0, u.te) / 0.6; m.push().t(0, h + 0.55 + f * 0.1, 0).f(BOITE, 0.14, 0.4, 0.14, rgb('#ff3a2a'), 1).t(0, -0.34, 0).f(BOITE, 0.15, 0.13, 0.15, rgb('#ff3a2a'), 1).pop(); }
      m.pop(); if (u.poss) m.push().t(x, y + 0.13, z).ry(t * 0.7).f(ANNEAU, 2, 1, 2, OR, 1).pop();
    }
    for (const n of V.anim.keys()) if (!vus.has(n)) { V.anim.delete(n); V.avant.delete(n); }
    V.morts = V.morts.filter((q) => { q.t += dt * 1.5; if (q.t > 1) return false; m.push().t(q.a.x, sol(q.a.x, q.a.z) - Math.max(0, q.t - 0.6) * 1.6, q.a.z).ry(q.a.dir).s(lerp(1.42, 1, V.melange)); dessinerFigurine(m, q.id, { t, marche: 0, va: 0, chute: q.t }, { camp: q.camp, socle: false }); m.pop(); return true; });
    for (const q of S.tirs) { const c = q.id === 'totem' || q.id === 'tour' ? CAMPV[q.camp] : couleurAccent(q.id), gros = q.r ? 0.36 : 0.22, arc = q.r && !q.nova ? Math.min(2.2, Math.hypot(q.vx - q.x, q.vz - q.z) * 0.32) : 0, di = Math.atan2(q.vx - q.x, q.vz - q.z); m.push().t(q.x, sol(q.x, q.z) + q.y + arc, q.z).ry(di); if (['yuna', 'widesky', 'rooke', 'sevan'].includes(q.id)) m.f(BOITE, 0.09, 0.09, 0.85, OR, 0.8); else m.f(BOULE, gros, gros, gros * 1.5, c, 1).t(0, 0, -gros).f(BOULE, gros * 0.6, gros * 0.6, gros * 1.6, c, 0.8); m.pop(); }
    for (const q of S.zones) m.push().t(q.x, sol(q.x, q.z) + 0.12, q.z).ry(t).f(ANNEAU, q.r * 2, 1, q.r * 2, rgb('#9a6bff'), 1).f(ANNEAU, q.r * (1.2 + Math.sin(t * 9) * 0.2), 1, q.r * 1.2, rgb('#9a6bff'), 0.9).pop();
    V.fx = V.fx.filter((q) => { q.t += dt; const f = q.t / q.d; if (f >= 1) return false; if (q.k === 'p') { q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.vy -= 14 * dt; const y = sol(q.x, q.z); if (q.y < y + 0.05) { q.y = y + 0.05; q.vy *= -0.4; } const s = q.s * (1 - f); m.push().t(q.x, q.y, q.z).ry(q.t * 9).f(BOITE, s, s, s, q.c, q.e).pop(); } else if (q.k === 'o') { const r = q.r * (0.25 + 0.75 * (1 - (1 - f) ** 3)); for (let i = 0; i < 2; i++) m.push().t(q.x, q.y + i * 0.05, q.z).f(ANNEAU, r - i * 0.16, 1, r - i * 0.16, q.c.map((v) => v * (1 - f * 0.5)), 1).pop(); } else if (q.k === 'eclair') for (let i = 0; i < 5; i++) m.push().t(q.x, q.y, q.z).ry(i * 1.3).rz(i * 1.256 + 0.3).f(BOITE, 0.07 * (1 - f), 3.4 * (0.4 + f), 0.07 * (1 - f), OR, 1).pop(); else if (q.k === 'corde') { const b = V.anim.get(q.de); if (b) { const dx = q.x - b.x, dz = q.z - b.z, l = Math.hypot(dx, dz) || 1; m.push().t(b.x + dx / 2, sol(q.x, q.z) + 1.1, b.z + dz / 2).ry(Math.atan2(dx, dz)).f(BOITE, 0.07, 0.07, l, rgb('#e6c884'), 0.6).pop(); } } return true; });
    // zones de déploiement et chemin prévu
    if (V.options) { for (const o of V.options) { const on = V.vise && V.vise.cle === o.cle, q = o.pts[Math.min(o.debut + 1, o.pts.length - 1)], b = Math.sin(t * 5) * 0.12, c = on ? OR : CAMPV[0]; m.push().t(o.x, sol(o.x, o.z) + 0.16, o.z).f(ANNEAU, on ? 2.3 : 1.9 + b, 1, on ? 2.3 : 1.9 + b, c, 1).ry(Math.atan2(q[0] - o.x, q[1] - o.z)).t(0, 0.1, 1.25 + b).rx(Math.PI / 2).f(CONE, 0.8, 0.8, 0.12, c, 1).pop(); }
      if (V.vise) { const P = V.vise.pts; for (let i = V.vise.debut; i < P.length - 2; i += 1) { const f = (i * 0.12 - t * 1.6) % 1, k = f < 0 ? f + 1 : f; m.push().t(P[i][0], sol(P[i][0], P[i][1]) + 0.14, P[i][1]).ry(Math.atan2(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1])).f(BOITE, 0.34 + 0.2 * (1 - k), 0.06, 0.62, k < 0.35 ? rgb('#ffffff') : CAMPV[0], 1).pop(); } if (V.fantome) { m.fantome = 0.55; m.push().t(V.vise.x, sol(V.vise.x, V.vise.z) + 0.25 + b0(t), V.vise.z).ry(Math.atan2(V.vise.pts[V.vise.debut][0] - V.vise.x, V.vise.pts[V.vise.debut][1] - V.vise.z)).s(1.5); dessinerFigurine(m, V.fantome, { t, marche: t * 6, va: 0.6 }, { camp: 0, ton: V.tons[V.fantome] }); m.pop(); m.fantome = 0; } } }
    // caméra
    const cible = poss ? 1 : 0; V.melange += Math.sign(cible - V.melange) * Math.min(Math.abs(cible - V.melange), dt / 0.65); const k = V.melange ** 2 * (3 - 2 * V.melange), T = (V.camT && V.camCle === W + ':' + Hh + ':' + V.marge.b + ':' + V.marge.h) ? V.camT : (V.camCle = W + ':' + Hh + ':' + V.marge.b + ':' + V.marge.h, V.camT = camTactique());
    if (poss && pa) V.camP = camPossession(poss, pa, vue.mobile); const Pp = V.camP || T; let e = T.e.map((v, i) => lerp(v, Pp.e[i], k)), c = T.c.map((v, i) => lerp(v, Pp.c[i], k)), fov = lerp(T.fov, Pp.fov, k);
    if (vue.survol) { const a = t * 0.12; e = [Math.sin(a) * 27, 19, Math.cos(a) * 34]; c = [0, 0, 0]; fov = 0.72; }
    const s = V.secousse * (vue.secousse ?? 1) * (0.25 + k * 0.5); e = [e[0] + (Math.random() - 0.5) * s, e[1] + (Math.random() - 0.5) * s, e[2] + (Math.random() - 0.5) * s]; const near = lerp(8, 0.15, k > 0.02 || vue.survol ? 1 : 0), far = 170; oeil = e; vp = M4.mul(M4.persp(fov, W / Hh, near, far), M4.vue(e, c));
    V.tension = lerp(V.tension, vue.tension || 0, dt / 1.5); const dc = Math.hypot(...sub(e, c));
    G.rendre({ lot, vp, oeil: e, near, far, amb: V.monde.amb, w: iw, h: ih, ombre: { centre: k > 0.5 && poss ? [poss.x, 0, poss.z] : [0, 0, 0], demi: k > 0.5 ? 17 : 29 }, tension: V.tension, t, brumeDist: k > 0.3 ? [18, 62] : [dc * 0.95, dc * 2.4] });
    surcouche(S, poss, alpha, vue, dt);
  }
  const b0 = (t) => Math.sin(t * 4) * 0.08;
  const ecran = (x, y, z) => { const p = M4.proj(vp, x, y, z); return p[2] > 0.1 ? [(p[0] * 0.5 + 0.5) * W, (0.5 - p[1] * 0.5) * Hh, p[2]] : null; };
  function surcouche(S, poss, alpha, vue, dt) {
    cx.setTransform(ratio, 0, 0, ratio, 0, 0); cx.clearRect(0, 0, W, Hh); if (vue.survol) return; cx.textAlign = 'center'; cx.lineJoin = 'round'; const e = lerp(1.42, 1, V.melange);
    for (const u of S.unites) { const a = V.anim.get(u.n); if (!a || u === poss) continue; const p = ecran(a.x, sol(a.x, a.z) + (hauteurFigurine(u.id) + 0.3) * e, a.z); if (!p) continue; const w = u.heros ? 40 : 27, h = u.heros ? 6 : 4.5, x = Math.round(p[0] - w / 2), y = Math.round(p[1] - (u.heros ? 7 : 4)); if (V.melange > 0.5 && p[2] > 24) continue; cx.fillStyle = 'rgba(12,10,18,.85)'; cx.fillRect(x - 1.5, y - 1.5, w + 3, h + 3); const f = Math.max(0, u.pv / u.pvM); cx.fillStyle = u.camp ? '#ff5a48' : '#4fd0ff'; cx.fillRect(x, y, w * f, h); if (u.voile > 1) { cx.fillStyle = '#d3b8ff'; cx.fillRect(x, y, w * Math.min(1, u.voile / u.pvM), 2); } if (u.heros) { cx.fillStyle = '#ffd45a'; cx.beginPath(); cx.moveTo(p[0] - 5, y - 3); cx.lineTo(p[0], y - 9); cx.lineTo(p[0] + 5, y - 3); cx.fill(); } }
    S.camps.forEach((K, i) => { const T = V.C.noeuds[V.C.ix[i ? 'T1' : 'T0']], p = ecran(T.x, 5.6, T.z); if (!p) return; const w = 84, x = p[0] - w / 2, y = Math.max(vue.haut || 8, p[1]); cx.fillStyle = 'rgba(12,10,18,.88)'; cx.fillRect(x - 2, y - 2, w + 4, 13); cx.fillStyle = COUL[i]; cx.fillRect(x, y, w * K.pv / K.pvMax, 9); cx.fillStyle = 'rgba(12,10,18,.9)'; for (const s of [0.33, 0.66]) cx.fillRect(x + w * s, y, 1.5, 9); });
    V.txt = V.txt.filter((q) => { q.t += dt; if (q.t > 0.85) return false; const p = ecran(q.x, q.y + q.t * 1.5, q.z); if (p) { const g = (q.g > 1 ? 21 : 15) * (q.g > 1.45 ? 1.15 : 1) * (q.t < 0.1 ? 0.7 + q.t * 4 : 1.1 - q.t * 0.12); cx.globalAlpha = Math.min(1, (0.85 - q.t) * 4); cx.font = `${g}px "Jersey 20", system-ui, sans-serif`; cx.lineWidth = 4; cx.strokeStyle = 'rgba(16,10,20,.9)'; cx.strokeText(q.s, p[0], p[1]); cx.fillStyle = q.c; cx.fillText(q.s, p[0], p[1]); cx.globalAlpha = 1; } return true; });
  }
  /** Point du terrain sous le pointeur. */
  function pointer(px, py) { if (!vp) return null; const r = cv.getBoundingClientRect(), nx = (px - r.left) / W * 2 - 1, ny = 1 - (py - r.top) / Hh * 2; let lo = 0, best = null, bd = 1e9; const f = (x, z) => { const p = M4.proj(vp, x, 0.2, z); return Math.hypot((p[0] - nx) * W / Hh, p[1] - ny) + (p[2] < 0 ? 99 : 0); }; for (let x = -15; x <= 15; x += 1.5) for (let z = -24; z <= 24; z += 1.5) { const d = f(x, z); if (d < bd) { bd = d; best = [x, z]; } } for (let s = 0.8; s > 0.05; s *= 0.5) for (const [a, b] of [[s, 0], [-s, 0], [0, s], [0, -s]]) { const d = f(best[0] + a, best[1] + b); if (d < bd) { bd = d; best = [best[0] + a, best[1] + b]; } } return { x: best[0], z: best[1], d: bd }; }
  /** Portrait ou figurine en vitrine, dessinés par le même moteur puis copiés. */
  function vitrine(ctx, id, w, h, o = {}) {
    lot.vider(); m.flash = m.fantome = 0; const H0 = hauteurFigurine(id), t = o.t || 0.6; m.push().ry(o.dir ?? 0.5); dessinerFigurine(m, id, { t, marche: 0, va: 0, arme: o.arme || 0, coup: o.coup || 0 }, { camp: o.camp || 0, socle: o.buste ? false : true, ton: o.ton }); m.pop();
    const hy = o.buste ? H0 * 0.74 : H0 * 0.52, d = o.buste ? H0 * 1.65 + 0.6 : H0 * 2.75 + 0.5, e = [0, hy + d * 0.16, d], v = M4.mul(M4.persp(0.5, w / h, 0.1, 40), M4.vue(e, [0, hy, 0])), W0 = cv.width, H1 = cv.height; if (w > W0 || h > H1) { cv.width = Math.max(W0, w); cv.height = Math.max(H1, h); }
    const lw = cv.width, lh = cv.height, k = Math.min(1, (o.net || 150) / Math.min(w, h)); G.gl.viewport(0, 0, w, h);
    const f = rgb(o.fond || '#2b3350'); const sv = [cv.width, cv.height]; cv.width = w; cv.height = h;
    G.rendre({ lot, vp: v, oeil: e, near: 0.1, far: 40, amb: { ...AMBIANCES.foret, sol: [0.5, 0.8, 0.7], brume: f, ciel: [0.62, 0.68, 0.86] }, w: Math.round(w * k), h: Math.round(h * k), decor: false, ombre: { centre: [0, 0, 0], demi: 4 }, t, brumeDist: [90, 99] });
    ctx.imageSmoothingEnabled = false; ctx.drawImage(cv, 0, 0, w, h, 0, 0, w, h); cv.width = W0; cv.height = H1;
  }
  return { V, G, charger, avantPas, apresPas, image, pointer, vitrine, taille, ecran: (x, y, z) => vp && ecran(x, y, z), TONS };
}
