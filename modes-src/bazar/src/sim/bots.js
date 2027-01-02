// Les pilotes : ce qu'ils voient, où ils vont, quand ils osent. Aucun ne lit une position qu'il ne pourrait pas voir.
import { HEROS } from '../data/heros.js';
import { alea, dist, vivant, voit, oeil, controle, blesse, pret, par } from './moteur.js';
import { chemin, surVoie, sol } from './monde.js';
const cl = (v, a, b) => (v < a ? a : v > b ? b : v), ang = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const NIV = [{ reac: 0.55, err: 0.1, tour: 4.6, tir: 0.62, cap: 0.35, pile: 0.25 }, { reac: 0.32, err: 0.055, tour: 7, tir: 0.82, cap: 0.65, pile: 0.55 }, { reac: 0.26, err: 0.043, tour: 8.4, tir: 0.9, cap: 0.85, pile: 0.7 }];
const portee = (u) => { const A = HEROS[u.t].arme; return A.type === 'melee' ? A.por * 0.8 : u.t === 'isendra' ? 22 : u.t === 'thraka' ? 15 : A.por * 0.72; };
const allies = (S, u, r) => S.u.filter((q) => q !== u && q.c === u.c && vivant(q) && dist(q, u) < r);
const ennemis = (S, p, c, r) => S.u.filter((q) => q.c !== c && vivant(q) && !q.e.invis && Math.hypot(q.x - p.x, q.z - p.z) < r);
/** But de déplacement selon le mode : { x, z, r (rayon où l'on est content), presse } */
function objectif(S, u, B) {
  if (S.mode === 'escorte') { const c = S.ch, i = u.rang * 1.047 + S.manche; if (u.c === S.att) { const av = surVoie(S.M, c.s + (u.role === 'tank' ? 4 : u.role === 'support' ? -1.5 : 1)); return { x: av.x + Math.cos(i) * 2.2, z: av.z + Math.sin(i) * 2.2, r: 1.6, presse: 1 }; } const p = u.role === 'tank' || S.reste < 18 || c.nb > 1 && u.rang % 2 ? 0 : u.role === 'support' ? 9 : 6, g = surVoie(S.M, c.s + p); return { x: g.x + Math.cos(i) * 2.4, z: g.z + Math.sin(i) * 2.4, r: p ? 3 : 2, presse: S.reste < 25 ? 1 : 0.6 }; }
  if (S.ban) { const n = S.ban[u.c], a = S.ban[1 - u.c]; if (u.porte) return { x: n.bx, z: n.bz, r: 0.6, presse: 1, fuit: 1 }; if (n.etat === 'sol' && (u.rang % 2 || dist(u, n) < 12)) return { x: n.x, z: n.z, r: 0.5, presse: 1 }; if (n.etat === 'porte' && u.rang % 2) return { x: n.x, z: n.z, r: 1.5, presse: 1 }; if (a.etat === 'porte') { const q = par(S, a.par); return { x: q.x + Math.cos(u.rang * 2) * 2.5, z: q.z + Math.sin(u.rang * 2) * 2.5, r: 2, presse: 0.7 }; } if (u.role === 'support' || u.rang === 5) { if (u.rang === 5) return { x: n.bx + 3 * (u.c ? -1 : 1), z: n.bz * 0.7, r: 4, presse: 0.2 }; const t = allies(S, u, 60).filter((q) => q.role !== 'support').sort((p, q) => dist(p, a) - dist(q, a))[0]; if (t) return { x: t.x, z: t.z, r: 4, presse: 0.5 }; } return { x: a.x, z: a.z, r: 0.4, presse: a.etat === 'sol' ? 1 : 0.75 }; }
  if (S.mode === 'duel') { const l = ennemis(S, u, u.c, 99).sort((a, b) => dist(a, u) - dist(b, u)); const v = l[0]; if (v) return { x: v.x, z: v.z, r: portee(u), presse: 0.4 }; return { x: 0, z: 0, r: 6, presse: 0.3 }; }
  if (u.role === 'support') { const t = allies(S, u, 60).filter((q) => q.role !== 'support').sort((a, b) => dist(a, u) - dist(b, u))[0]; if (t) return { x: t.x + (B.dec || 0), z: t.z + (u.c ? 3 : -3), r: 3, presse: 0.7 }; }
  const G = S.u.filter((q) => q.c === u.c && vivant(q) && q !== u); const mx = G.length ? G.reduce((s, q) => s + q.x, 0) / G.length : 0; const l = ennemis(S, u, u.c, 99); const ex = l.length ? l.reduce((s, q) => s + q.x, 0) / l.length : 0, ez = l.length ? l.reduce((s, q) => s + q.z, 0) / l.length : 0; void mx; return { x: ex + Math.cos(u.rang * 2.1) * 4 + (B.dec || 0), z: ez + Math.sin(u.rang * 2.1) * 4, r: 5, presse: 0.4 };
}
function choisir(S, u, B) {
  let b = null, bs = 1e9; const A = HEROS[u.t].arme, por = A.type === 'melee' ? 14 : A.por + 6, humainC = S.mode === 'duel'; for (const q of S.u) { if (q.c === u.c || !vivant(q) || q.e.protege) continue; const d = dist(q, u); if (d > por + 14 || !voit(S, u, q)) continue; let s = d + (q.pv / q.pvm) * 9 - (q.role === 'support' ? 3 : 0) + (q.role === 'tank' ? 4 : 0) - (q.porte ? 16 : 0) - (q.id === B.cible ? 3 : 0); for (const k of ['serment', 'jugement', 'encre', 'etourdi', 'faille']) if (q.e[k]) s -= 4; if (q.e.avance || q.e.inebranlable) s += 7; if (S.ch && dist(q, S.ch) < 5) s -= 3; if (d > por) s += 14; if (humainC && q.humain) s += 1; if (s < bs) { bs = s; b = q; } }
  let o = null; for (const m of S.o) { if (m.c === u.c || m.pv <= 0) continue; const d = dist(m, u); if (m.k === 'fanion' && d < m.attire) { return { o: m }; } if ((m.k === 'tourelle' || m.k === 'banniere') && d < por && (!b || bs > d + 8)) o = m; if (m.k === 'mur' && !b && d < 7) o ||= m; } return o ? { o } : b ? { u: b } : null;
}
/** Commande d'un pilote pour ce pas. */
export function decider(S, u, dt) {
  const N = NIV[u.niv ?? 1], B = (u.b ||= { t: alea(S) * 0.3, tr: 0, ch: null, i: 0, ex: 0, ey: 0, ph: alea(S) * 9, dec: (alea(S) - 0.5) * 8 }), c = { av: 0, cote: 0, yaw: u.yaw, pit: u.pit, cap: [0, 0, 0, 0] }; if (!vivant(u)) { B.ch = null; B.cible = 0; return c; } if (S.prep > 0) return c;
  const H = HEROS[u.t], A = H.arme, mel = A.type === 'melee'; B.t -= dt; B.tr -= dt; B.ph += dt;
  if (B.t <= 0) { B.t = 0.18 + alea(S) * 0.14; const v = choisir(S, u, B), id = v ? (v.o ? 'o' + v.o.id : v.u.id) : 0; if (id !== B.cible) { B.cible = id; B.vu = 0; } B.v = v; const e = N.err * (1 + (u.niv ? 0 : 0.5)); B.ex = (alea(S) - 0.5) * 2 * e; B.ey = (alea(S) - 0.5) * 1.3 * e; B.ose = alea(S) < N.cap; B.tir = alea(S) < N.tir; B.bl = blesse(S, u.c, null, 99); }
  const V = B.v?.o ? (B.v.o.pv > 0 ? B.v.o : null) : B.v?.u && vivant(B.v.u) && !B.v.u.e.invis ? B.v.u : null; if (V) B.vu = (B.vu || 0) + dt; const d = V ? dist(u, V) : 99, corps = V && B.v.u; const vue = V && B.vu > N.reac;
  // --- regard
  let but = null, soin = null; const O = objectif(S, u, B);
  if (u.role === 'support') { const q = S.u.filter((q) => q.c === u.c && q !== u && vivant(q) && q.pv < q.pvm * 0.82 && dist(q, u) < 19).sort((a, b) => a.pv / a.pvm - b.pv / b.pvm)[0]; if (q && voit(S, u, q) && (u.t !== 'nyxara' || q.pv < q.pvm * 0.6 && !pret(S, u, 0)) && (u.t !== 'solenne' || q.pv < q.pvm * 0.7)) soin = q; }
  const vise = soin || V; let ty = B.ch && B.ch[B.i] ? Math.atan2(B.ch[B.i][0] - u.x, B.ch[B.i][1] - u.z) : u.yaw, tp = 0;
  if (vise) { let x = vise.x, z = vise.z, y = vise.y + (vise.h || 1.4) * 0.62; const D = Math.max(0.5, dist(u, vise)), v = soin ? H.arme.v || 34 : A.type === 'proj' ? A.v : 0; if (v) { const t = D / v; x += (vise.vx || 0) * t * 0.85; z += (vise.vz || 0) * t * 0.85; if (A.grav && !soin) y += A.grav * t * t * 0.5 - 1.6 * t; } ty = Math.atan2(x - u.x, z - u.z) + B.ex * (soin ? 0.4 : 1); tp = Math.atan2(y - oeil(u), D) + B.ey * (soin ? 0.4 : 1); }
  const tour = N.tour * dt; const dy = ang(ty - u.yaw); c.yaw = u.yaw + cl(dy, -tour, tour) * Math.min(1, 0.35 + Math.abs(dy)); if (Math.abs(dy) < 0.12) c.yaw = u.yaw + dy * 0.5; c.pit = u.pit + cl(tp - u.pit, -tour, tour) * 0.6; const aligne = vise && Math.abs(ang(ty - c.yaw)) < (mel && !soin ? 0.45 : 0.09 + 0.5 / Math.max(2, dist(u, vise)));
  // --- jambes
  const mal = u.pv / u.pvm; const fr = mal < 0.42 && !O.fuit ? S.frit.filter((f) => f.t <= 0).sort((a, b) => dist(a, u) - dist(b, u))[0] : null; const fuite = fr && dist(fr, u) < 16; if (fuite) but = { x: fr.x, z: fr.z, r: 0.2 }; else if (V && corps && O.presse < 1 && d < (mel ? 13 : A.por + 2) && dist(u, O) < 16 && !(S.ban && d > 9 && O.presse > 0.7)) but = { x: V.x, z: V.z, r: portee(u), combat: 1 }; else but = O;
  const D = Math.hypot(but.x - u.x, but.z - u.z); if (B.tr <= 0 || !B.ch) { B.tr = 0.7 + alea(S) * 0.5; if (D > but.r) { B.ch = chemin(S.M, u.x, u.z, but.x, but.z); B.i = 0; } else B.ch = null; }
  let mx = 0, mz = 0; if (B.ch && D > but.r) { while (B.i < B.ch.length - 1 && Math.hypot(B.ch[B.i][0] - u.x, B.ch[B.i][1] - u.z) < 0.55) B.i++; const p = B.ch[B.i], l = Math.hypot(p[0] - u.x, p[1] - u.z); if (l > 0.15) { mx = (p[0] - u.x) / l; mz = (p[1] - u.z) / l; } B.bl2 = u.allure < 0.8 ? (B.bl2 || 0) + dt : 0; if (B.bl2 > 0.35) { c.saut = true; if (B.bl2 > 0.9) { B.ch = null; B.bl2 = 0; mx = Math.sin(B.ph * 7); mz = Math.cos(B.ph * 7); } } }
  if (V && corps && !u.porte && d < 24 && !fuite) { const s = Math.sin(B.ph * (1.5 + (u.id % 3) * 0.4)) > 0 ? 1 : -1, nx = (V.x - u.x) / (d || 1), nz = (V.z - u.z) / (d || 1), f = mel ? 0.25 : 0.85; mx += -nz * s * f; mz += nx * s * f; if (!mel && d < portee(u) * 0.45) { mx -= nx * 0.9; mz -= nz * 0.9; } if (u.niv && alea(S) < 0.006) c.saut = true; }
  for (const z of S.z) if (z.c !== u.c && (z.dps || z.k === 'charge' || z.k === 'seisme' || z.k === 'mine') && Math.hypot(u.x - z.x, u.z - z.z) < z.r + 0.8 && (u.niv || alea(S) < 0.4)) { const l = Math.hypot(u.x - z.x, u.z - z.z) || 1; mx = (u.x - z.x) / l * 1.4 + mx * 0.3; mz = (u.z - z.z) / l * 1.4 + mz * 0.3; }
  const l = Math.hypot(mx, mz); if (l > 0.05) { mx /= Math.max(1, l); mz /= Math.max(1, l); const s = Math.sin(c.yaw), k = Math.cos(c.yaw); c.av = mx * s + mz * k; c.cote = -mx * k + mz * s; }
  // --- mains
  if (soin) c.tir = aligne && !!A.soin; else if (vue && aligne) c.tir = d < (A.jet ? A.jet.por : A.por) + (mel ? 0.9 : 1) && B.tir; if (controle(u)) return c;
  capacites(S, u, c, B, N, { V, d, corps, vue, aligne, soin, mal, O, fuite, mel });
  if (u.objet && u.objCd <= 0 && B.ose && S.t > 12) { const n = V && corps ? ennemis(S, V, u.c, 5).length : 0; const k = u.objet; if ((k === 'encre' && vue && aligne && d < 24) || (k === 'sablier' && n > 1 && d < 14 && vue) || (k === 'cloche' && n > 2 && d < 16) || (k === 'fanion' && V && d < 12 && mal < 0.7) || (k === 'braise' && V && d < 14 && allies(S, u, 14).length) || (k === 'metronome' && V && d < 16 && allies(S, u, 10).length > 1)) c.objet = true; }
  return c;
}
const presser = (S, u, c, B, s) => { if (!pret(S, u, s) && !u.tenu[s]) { c.cap[s] = 1; return true; } return false; };
function capacites(S, u, c, B, N, X) {
  const { V, d, corps, vue, aligne, soin, mal, O, mel } = X, E = corps && vue, k = HEROS[u.t].cap, pr = (s) => presser(S, u, c, B, s), foule = (r, p = u) => ennemis(S, p, u.c, r).length;
  if (u.charge) { const f = u.t === 'aveline' ? k[0].charge + 0.03 + (B.pile ?? (B.pile = alea(S) < N.pile ? 0.08 : 0.5 * alea(S) - 0.35)) : k[0].charge; c.cap[0] = u.charge.t < f || (!aligne && u.charge.t < k[0].charge + (u.t === 'aveline' ? 0.2 : 1.2)) ? 1 : 0; c.tir = false; return; } B.pile = undefined;
  if (!B.ose && !(mal < 0.35)) return;
  switch (u.t) {
    case 'grunda': if (E && aligne && d < 7.5 && d > 1.5) pr(0); if (mal < 0.6 && E) pr(2); if (E && d > 6 && d < 18 && mal < 0.8 && B.v.u.role !== 'tank') pr(1); if (foule(9) >= 2) pr(3); break;
    case 'cassian': if (E && aligne && B.v.u.role === 'dps') pr(0); if (foule(12) >= 2 && allies(S, u, 7).length) pr(1); if (E && d > 4 && d < 14) pr(2); if (foule(9) >= 2 && mal < 0.65) pr(3); break;
    case 'kessit': if (E && aligne && d < 11 && Math.abs(V.y - u.y) < 0.6) pr(0); if (foule(6) >= 2) pr(1); if (mal < 0.6 && E) pr(2); if (E && d < 18 && foule(7, V) >= 2) pr(3); break;
    case 'vorga': if (E && aligne && d < 8.5 && d > 2.5) pr(0); if (E && d > 6 && d < 13 && mal > 0.45) pr(1); if (E && d < 4) pr(2); if (foule(10) >= 2) pr(3); break;
    case 'isendra': if (u.e.ancre && (!V || d < 9 || mal < 0.5)) pr(1); if (E && aligne && d > 7) pr(0); else if (E && d > 16 && !u.e.ancre && mal > 0.6 && !O.fuit) pr(1); if (mal < 0.35) pr(2); if (E && aligne && d < 34) pr(3); break;
    case 'renn': if (E && d < 4) { const dos = Math.cos(Math.atan2(V.x - u.x, V.z - u.z) - V.yaw) > 0.707; if (dos || V.pv < 45) pr(0); } if ((E && d > 6 && d < 15 && mal > 0.4) || (mal < 0.3 && V)) pr(1); if (mal < 0.4 && V && d < 9) pr(2); if (E && d < 12 && mal > 0.5) pr(3); break;
    case 'wrenna': if (E && aligne && d < 15) { const t = d / 15; c.pit = Math.min(0.5, c.pit + t * 0.12); pr(0); } if (E && d < 9 && !S.z.some((z) => z.k === 'mine' && z.par === u.id)) pr(1); if (E && foule(6, V) >= 2 && d < 24) pr(3); break;
    case 'thraka': if (E && aligne && d < 11) pr(0); if (E && d < 14 && d > 4 && mal < 0.9) pr(1); if (E && d < 12 && foule(12) >= 2 && aligne) pr(3); break;
    case 'aveline': if (E && aligne && d < 27 && d > 4) { if (V.pv > 80) pr(0); } if (E && aligne && u.cd[0] > 0) pr(1); if (E && allies(S, u, 11).length >= 2 && foule(20) >= 2) pr(3); break;
    case 'sylwen': if (soin && aligne) { pr(0); if (soin.pv < soin.pvm * 0.5) pr(2); } if ((B.bl && B.bl.pv < B.bl.pvm * 0.7 && dist(B.bl, u) < 5) || mal < 0.5) { c.pit = -0.9; pr(1); } if (S.u.filter((q) => q.c === u.c && vivant(q) && dist(q, u) < 14 && q.pv < q.pvm * 0.5).length >= 2 || mal < 0.25) pr(3); break;
    case 'nyxara': if (soin && aligne) pr(0); if (E && d < 17 && d > 5) pr(1); if (mal < 0.5) pr(2); if (S.u.filter((q) => q.c === u.c && vivant(q) && q.pv < q.pvm * 0.6).length >= 2 && foule(18) >= 2) pr(3); break;
    case 'solenne': if (soin && aligne) { pr(0); pr(1); } else if (mal < 0.5) pr(1); if (mal < 0.35 && V && d < 7) { c.av = -1; pr(2); } if (foule(16) >= 3 && B.bl && B.bl.pv < B.bl.pvm * 0.45) pr(3); break;
  } void mel; void sol;
}
