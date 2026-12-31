// Moteur du match : 30 pas par seconde, aucun affichage, hasard à graine. Un camp par équipe (ou par combattant en « chacun pour soi »).
import { HEROS, ORDRE, OBJETS, MODES } from '../data/heros.js';
import { creerMonde, sol, degager, rayon, surVoie, HAUT, RAYON } from './monde.js';
import { KITS, MOBILES } from './kits.js';
import { decider } from './bots.js';
export const DT = 1 / 30, VIT = 5.6, GRAV = 19, SAUT = 6.9;
const cl = (v, a, b) => (v < a ? a : v > b ? b : v);
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const vivant = (u) => u.mort <= 0;
export const enn = (a, b) => a.c !== b.c;
export const oeil = (u) => u.y + u.h * 0.9;
export const direction = (yaw, pit) => { const c = Math.cos(pit); return [Math.sin(yaw) * c, Math.sin(pit), Math.cos(yaw) * c]; };
export const capa = (u, s) => HEROS[u.t].cap[s];
export const par = (S, id) => S.u.find((u) => u.id === id);
export const alea = (S) => { S.g = (S.g + 0x6d2b79f5) | 0; let t = Math.imul(S.g ^ (S.g >>> 15), 1 | S.g); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const COMPO = ['tank', 'dps', 'support', 'dps', 'support', 'tank'];
/** o : { mode, graine, heros (joueur), objet, niveau 0..2 (adversaires), niveauAllie, auto (que des pilotes) } */
export function creer(o = {}) {
  const mode = o.mode || 'melee', R = MODES[mode], S = { mode, R, M: creerMonde(R.carte), t: 0, n: 1, g: (o.graine ?? 1) | 0, u: [], p: [], z: [], o: [], ev: [], score: [0, 0], fin: null, reste: R.duree, prep: 4, mort1: false, special: o.special || null };
  const duel = mode === 'duel', pris = [[], []];
  const choisir = (c, role) => { const l = ORDRE.filter((h) => HEROS[h].role === role && !pris[c].includes(h)), h = (l.length ? l : ORDRE.filter((h) => !pris[c].includes(h)))[Math.floor(alea(S) * (l.length || 1))]; pris[c].push(h); return h; };
  if (o.heros) pris[0].push(o.heros);
  if (duel) { const l = ORDRE.filter((h) => HEROS[h].role !== 'support' && h !== o.heros); for (let i = 0; i < 6; i++) { const t = i === 0 && o.heros ? o.heros : l.splice(Math.floor(alea(S) * l.length), 1)[0]; naitreUnite(S, t, i, i, i === 0 ? 1 : o.niveau ?? 1); } S.score = [0, 0, 0, 0, 0, 0]; }
  else for (const c of [0, 1]) { const roles = [...COMPO]; if (c === 0 && o.heros) roles.splice(roles.indexOf(HEROS[o.heros].role), 1); for (let i = 0; i < 6; i++) { const t = c === 0 && i === 0 && o.heros ? o.heros : choisir(c, roles[c === 0 && o.heros ? i - 1 : i]); naitreUnite(S, t, c, i, c === 0 ? o.niveauAllie ?? 1 : o.niveau ?? 1); } }
  S.joueur = o.auto ? 0 : S.u[0].id; if (!o.auto) { S.u[0].humain = true; S.u[0].objet = o.objet || null; }
  const objs = Object.keys(OBJETS); for (const u of S.u) if (!u.humain) u.objet = objs[Math.floor(alea(S) * objs.length)];
  S.frit = S.M.C.fritures.map(([x, z]) => ({ x, z, t: 0 }));
  if (mode === 'bannieres') S.ban = S.M.C.bannieres.map(([x, z], c) => ({ c, bx: x, bz: z, x, z, y: 0, etat: 'base', par: 0, t: 0 }));
  if (mode === 'escorte') { S.manche = 0; S.att = 0; S.bilans = []; S.ch = { s: 0, borne: 0, x: 0, z: 0, yaw: 0, arr: 0, nb: 0, dispute: false }; placerCh(S); }
  for (const u of S.u) placer(S, u); return S;
}
function naitreUnite(S, t, c, rang, niv) { const u = { id: S.n++, c, rang, niv, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, kx: 0, kz: 0, yaw: 0, pit: 0, mort: 0, k: 0, d: 0, a: 0, deg: 0, soins: 0, obj: 0, serie: 0, objCd: 0, humain: false }; changer(S, u, t, true); S.u.push(u); return u; }
/** Prend un autre combattant (au choix, ou en attendant de revenir). */
export function changer(S, u, t, neuf) { const H = HEROS[t], r = neuf ? 0.45 : u.cd ? cl(u.cd[3] / HEROS[u.t].cap[3].cd, 0, 1) : 1; u.t = t; u.role = H.role; u.pvm = H.pv; u.pv = H.pv; u.r = RAYON * H.ech; u.h = HAUT * H.ech; u.cd = [0, 0, 0, H.cap[3].cd * (neuf ? r : Math.max(r, 0.3))]; u.ch = H.cap[0].charges || 0; u.at = 0; u.e = {}; u.dash = null; u.charge = null; u.tenu = [0, 0, 0, 0]; u.coups = new Map(); }
function placer(S, u) {
  const C = S.M.C; let x, z; if (S.mode === 'duel') { let b = C.seuls[0], bs = -1; for (const p of C.seuls) { let m = 99; for (const q of S.u) if (q !== u && vivant(q)) m = Math.min(m, Math.hypot(q.x - p[0], q.z - p[1])); m += alea(S) * 3; if (m > bs) { bs = m; b = p; } } if (!S.t) b = C.seuls[(u.rang * 2 + 1) % C.seuls.length]; [x, z] = b; }
  else if (S.ch) { const l = u.c === S.att ? C.attaque : C.defense, p = l[S.ch.borne], a = u.rang * 1.047; x = p[0] + Math.cos(a) * 1.7; z = p[1] + Math.sin(a) * 1.5; } else [x, z] = C.naissances[u.c][u.rang];
  u.x = x; u.z = z; u.y = 0; u.y = sol(S.M, x, z, 0.1); u.vx = u.vy = u.vz = u.kx = u.kz = 0; degager(S.M, u, u.r, u.h); const b = S.ch ? surVoie(S.M, S.ch.s + (u.c === S.att ? 6 : 0)) : { x: 0, z: 0 }; u.yaw = Math.atan2(b.x - u.x, b.z - u.z); u.pit = 0; u.nid = { x: u.x, z: u.z }; poser(u, 'protege', 2);
}
export const poser = (u, k, t, p = {}) => { const a = u.e[k]; if (a && a.t > t && !(p.v > a.v)) return a; return (u.e[k] = { t, ...p }); };
export const controle = (u) => !!(u.e.etourdi || u.e.fige);
const ev = (S, k, p) => { S.ev.push({ k, ...p }); };
export { ev };
/** Soigne, sans jamais dépasser le plein. */
export function soigner(S, src, u, n, dot) { if (!vivant(u) || n <= 0) return 0; const g = Math.min(n, u.pvm - u.pv); if (g <= 0) return 0; u.pv += g; if (src) src.soins += g; if (!dot) ev(S, 'soin', { u: u.id, de: src?.id, n: g, x: u.x, y: u.y, z: u.z }); return g; }
/** Dégâts, avec tous les partages. o : { dot, dir, prive (déjà partagé), arme } */
export function infliger(S, src, u, n, o = {}) {
  if (!vivant(u) || S.fin || u.e.protege || n <= 0) return 0; const vs = src && src.e ? src : null;
  if (!o.prive && vs) { const e = vs.e; if (e.fort) n *= 1 + e.fort.v; if (e.terrain) n *= 1 + e.terrain.v; if (e.front2) n *= 1 + e.front2.v; if (e.malus) n *= 1 - e.malus.v; if (e.temps && o.arme) { n *= 1 + e.temps.v; delete e.temps; ev(S, 'temps', { x: u.x, y: u.y + 1.2, z: u.z }); }
    const m = u.e.jugement; if (m && m.par === vs.id) n *= 1 + m.v; if (u.e.encre) n *= 1 + u.e.encre.v; const f = u.e.faille; if (f && f.par === vs.id && o.tir) { n *= 1 + f.v; delete u.e.faille; }
    const s = e.serment; if (s) { const g = par(S, s.par); if (g && g !== u && vivant(g) && g.c === u.c && dist(g, u) < s.r) { infliger(S, src, g, n * s.v, { ...o, prive: true, dot: true }); n *= 1 - s.v; } } }
  for (const k of ['encaisse', 'zoneD', 'racine', 'eveil', 'marche', 'inebranlable']) if (u.e[k]) n *= 1 - u.e[k].v;
  if (!o.prive) { const t = u.e.toile, l = u.e.voile; if (t) { const G = S.u.filter((q) => q.c === u.c && vivant(q)); if (G.length > 1) { const q0 = n / G.length; for (const q of G) if (q !== u) infliger(S, src, q, q0, { ...o, prive: true, dot: true }); n = q0; } } else if (l) { const q = par(S, l.avec); if (q && vivant(q)) { n *= 1 - l.v; infliger(S, src, q, n / 2, { ...o, prive: true, dot: true }); n /= 2; } } }
  const f = u.e.avance; if (f && src && f.pv > 0) { const a = Math.atan2(src.x - u.x, src.z - u.z) - u.yaw; if (Math.cos(a) > 0.35) { const q = Math.min(f.pv, n); f.pv -= q; n -= q; if (f.pv <= 0) delete u.e.avance; ev(S, 'pare', { u: u.id, x: u.x, y: u.y + 1, z: u.z }); if (n <= 0) return 0; } }
  const b = u.e.bouclier; if (b) { const q = Math.min(b.pv, n); b.pv -= q; n -= q; if (b.pv <= 0) delete u.e.bouclier; }
  const n0 = Math.min(n, u.pv); u.pv -= n; u.touche = S.t; if (vs) { vs.deg += n0; vs.vuT = S.t; u.coups.set(vs.id, S.t); } ev(S, 'coup', { u: u.id, de: src?.id, n, x: u.x, y: u.y, z: u.z, sx: src?.x ?? u.x, sz: src?.z ?? u.z, dot: !!o.dot, fort: n >= 80 });
  if (vs && !o.prive) { // soins nés des dégâts
    const l = vs.e.lien; if (l) { const q = par(S, l.avec); if (q && dist(vs, u) < 18) soigner(S, vs, q, n0 * l.v, true); } if (HEROS[vs.t].arme.vol && o.arme) { const q = blesse(S, vs.c, vs, 22); if (q) soigner(S, vs, q, n0 * HEROS[vs.t].arme.vol, true); }
    for (const q of S.u) if (q.c === vs.c && q.e.registre) { const w = blesse(S, vs.c, null, 99); if (w) soigner(S, q, w, n0 * q.e.registre.v, true); }
    const br = vs.e.braise; if (br && !o.braise) { const q = par(S, br.avec); if (q && vivant(q)) for (const w of S.u) if (enn(w, vs) && vivant(w) && w !== u && dist(w, q) < br.r) infliger(S, vs, w, Math.min(40, n0 * br.v), { prive: true, dot: true, braise: true }); } }
  if (u.pv <= 0) mourir(S, u, src); return n0;
}
export function blesse(S, c, sauf, r) { let b = null, m = 0.995; for (const q of S.u) if (q.c === c && vivant(q) && q !== sauf && (!sauf || dist(q, sauf) < r) && q.pv / q.pvm < m) { m = q.pv / q.pvm; b = q; } return b; }
function mourir(S, u, src) {
  const v = src && src.e ? src : null; u.pv = 0; u.mort = S.R.renait; u.d++; u.serie = 0; u.e = {}; u.dash = u.charge = null; for (const q of S.u) for (const k of ['voile', 'lien', 'braise']) if (q.e[k]?.avec === u.id) delete q.e[k];
  const aides = []; for (const [id, t] of u.coups) { const q = par(S, id); if (q && q !== v && q.c !== u.c && S.t - t < 6) { q.a++; aides.push(id); } } u.coups.clear(); if (v && v !== u) { v.k++; v.serie++; }
  if (S.ban) for (const b of S.ban) if (b.par === u.id) { b.etat = 'sol'; b.par = 0; b.x = u.x; b.z = u.z; b.y = u.y; b.t = 0; u.porte = false; ev(S, 'chute', { c: b.c, u: u.id }); }
  ev(S, 'mort', { u: u.id, de: v?.id, t: u.t, c: u.c, x: u.x, y: u.y, z: u.z, yaw: u.yaw, aides, serie: v?.serie || 0 }); if (!S.prem) { S.prem = true; ev(S, 'premier', { u: v?.id }); }
  if (S.mode === 'melee' && v) S.score[v.c]++; if (S.mode === 'duel' && v) S.score[v.c]++;
}
/** Rayon contre un cylindre debout : distance ou -1. */
export function touche(q, ox, oy, oz, dx, dy, dz, marge = 0) { const r = q.r + marge, fx = ox - q.x, fz = oz - q.z, a = dx * dx + dz * dz, y0 = q.y - marge, y1 = q.y + q.h + marge; let n = 0, f = 1e9; if (a < 1e-9) { if (fx * fx + fz * fz > r * r) return -1; } else { const b = fx * dx + fz * dz, c = fx * fx + fz * fz - r * r, D = b * b - a * c; if (D < 0) return -1; const s = Math.sqrt(D); n = (-b - s) / a; f = (-b + s) / a; } if (Math.abs(dy) > 1e-9) { const p = (y0 - oy) / dy, q2 = (y1 - oy) / dy; n = Math.max(n, Math.min(p, q2)); f = Math.min(f, Math.max(p, q2)); } else if (oy < y0 || oy > y1) return -1; return f < Math.max(0, n) ? -1 : Math.max(0, n); }
function toucheMur(m, ox, oy, oz, dx, dy, dz) { const s = Math.sin(m.yaw), c = Math.cos(m.yaw), rx = ox - m.x, rz = oz - m.z, lz = rx * s + rz * c, dz2 = dx * s + dz * c; if (Math.abs(dz2) < 1e-6) return -1; const t = -lz / dz2; if (t < 0) return -1; const lx = (rx + dx * t) * c - (rz + dz * t) * s, y = oy + dy * t; return Math.abs(lx) <= m.l / 2 && y >= m.y - 0.1 && y <= m.y + m.h ? t : -1; }
/** Premier obstacle ou corps sur la ligne. qui : 'ennemi' | 'allie' | 'tous' */
export function viser(S, u, o, d, max, qui = 'ennemi', marge = 0, perce) {
  let t = rayon(S.M, o[0], o[1], o[2], d[0], d[1], d[2], max), q = null, ob = null; const tous = [];
  for (const m of S.o) { if (m.c === u.c || m.pv <= 0) continue; const k = m.k === 'mur' ? toucheMur(m, ...o, ...d) : touche(m, ...o, ...d); if (k >= 0 && k < t) { if (perce && m.k !== 'mur') continue; t = k; ob = m; q = null; } }
  if (S.ch) { const k = touche(CORPS(S), ...o, ...d); if (k >= 0 && k < t) { t = k; ob = null; } }
  for (const v of S.u) { if (v === u || !vivant(v)) continue; const e = v.c !== u.c; if (qui === 'ennemi' ? !e : qui === 'allie' ? e : false) continue; const k = touche(v, ...o, ...d, marge); if (k < 0) continue; if (perce) { if (k < t) tous.push([k, v]); } else if (k < t) { t = k; q = v; ob = null; } }
  return { t, u: q, o: ob, l: perce ? tous.filter(([k]) => k < t).sort((a, b) => a[0] - b[0]).map((x) => x[1]) : null, x: o[0] + d[0] * t, y: o[1] + d[1] * t, z: o[2] + d[2] * t };
}
const CORPS = (S) => (S.ch.corps ||= { r: 1.25, h: 1.9, y: 0, get x() { return S.ch.x; }, get z() { return S.ch.z; } });
/** Voit-on b depuis a ? Fumée, murs dressés et voile compris. */
export function voit(S, a, b) {
  const d = Math.hypot(b.x - a.x, b.z - a.z); if (b.e?.invis && d > 2.5) return false; if (a.e?.brume && d > 6) return false; if (b.e?.jugement && par(S, b.e.jugement.par)?.c === a.c) return true;
  const ox = a.x, oy = oeil(a), oz = a.z; for (const z of S.z) if (z.k === 'fumee' && d > 2.5) { const k = cl(((z.x - ox) * (b.x - ox) + (z.z - oz) * (b.z - oz)) / (d * d || 1), 0, 1); if (Math.hypot(ox + (b.x - ox) * k - z.x, oz + (b.z - oz) * k - z.z) < z.r * 0.85) return false; }
  for (const f of [0.85, 0.45]) { const dy = b.y + b.h * f - oy, l = Math.hypot(d, dy) || 1, D = [(b.x - ox) / l, dy / l, (b.z - oz) / l]; if (rayon(S.M, ox, oy, oz, ...D, l) >= l - 0.05 && !S.o.some((m) => m.k === 'mur' && m.c !== a.c && m.pv > 0 && (() => { const k = toucheMur(m, ox, oy, oz, ...D); return k >= 0 && k < l; })())) return true; } return false;
}
export function blesserObjet(S, src, m, n) { m.pv -= n; ev(S, 'objet', { o: m.id, n, x: m.x, y: m.y + 1, z: m.z, de: src?.id }); if (src?.e) src.vuT = S.t; if (m.pv <= 0) { m.t = 0; ev(S, 'brise', { x: m.x, y: m.y + 1, z: m.z, q: m.k, c: m.c }); } }
export function explosion(S, src, x, y, z, r, deg, bord, o = {}) { ev(S, 'boum', { x, y, z, r, q: o.q || 'poudre', c: src.c }); const n = []; for (const u of S.u) { if (!enn(u, src) || !vivant(u)) continue; const d = Math.hypot(u.x - x, (u.y + u.h / 2 - y) * 0.7, u.z - z) - u.r; if (d > r) continue; const D = [u.x - x, u.y + u.h * 0.6 - y, u.z - z], l = Math.hypot(...D) || 1; if (rayon(S.M, x, y + 0.15, z, D[0] / l, D[1] / l, D[2] / l, l) < l - 0.6) continue; infliger(S, src, u, deg + (bord - deg) * cl(d / r, 0, 1), o); n.push(u); } for (const m of S.o) if (m.c !== src.c && m.pv > 0 && Math.hypot(m.x - x, m.z - z) < r + 0.5) blesserObjet(S, src, m, deg * 0.7); return n; }
export const tirer = (S, u, o) => { const d = o.d || direction(u.yaw, u.pit), e = oeil(u) - 0.12; S.p.push({ id: S.n++, c: u.c, par: u.id, x: u.x + d[0] * 0.5, y: e + d[1] * 0.5, z: u.z + d[2] * 0.5, vx: d[0] * o.v, vy: d[1] * o.v + (o.haut || 0), vz: d[2] * o.v, g: o.g || 0, vie: o.por / o.v * (o.g ? 1.8 : 1), ...o.p }); };
export const zone = (S, u, k, x, z, r, t, p = {}) => { const o = { id: S.n++, k, c: u.c, par: u.id, x, z, y: sol(S.M, x, z, (p.y ?? u.y) + 1.5), r, t, tm: t, ...p }; S.z.push(o); return o; };
export const objet = (S, u, k, x, z, p) => { const o = { id: S.n++, k, c: u.c, par: u.id, x, z, y: sol(S.M, x, z, u.y + 1.5), yaw: u.yaw, r: 0.4, h: 1.4, ...p }; o.pvm = o.pv; o.tm = o.t; S.o.push(o); return o; };
/** Point au sol visé, borné par la portée. */
export function pointSol(S, u, max) { const d = direction(u.yaw, u.pit), o = [u.x, oeil(u), u.z], t = rayon(S.M, ...o, ...d, 60); let x = o[0] + d[0] * (t - 0.3), z = o[2] + d[2] * (t - 0.3); const l = Math.hypot(x - u.x, z - u.z); if (l > max) { x = u.x + (x - u.x) / l * max; z = u.z + (z - u.z) / l * max; } return [x, z]; }
export const mobile = (S, u) => !u.e.immobile && !u.e.ancre && !u.e.barrage && !controle(u);
/** Pourquoi une capacité ne part pas ('' si elle part). */
export function pret(S, u, s) { const k = capa(u, s); if (!k) return 'vide'; if (u.t === 'isendra' && s === 1 && u.e.ancre) return ''; if (u.t === 'wrenna' && s === 1 && S.z.some((z) => z.k === 'mine' && z.par === u.id)) return ''; if (u.cd[s] > 0 && !(k.charges && u.ch > 0)) return 'recharge'; if (controle(u) || u.dash || u.e.barrage) return 'controle'; if (u.porte && MOBILES.has(u.t + s)) return 'banniere'; if (u.e.ancre && MOBILES.has(u.t + s)) return 'controle'; return ''; }
export function recharger(S, u, s) { const k = capa(u, s); if (k.charges) { if (u.ch === k.charges) u.cd[s] = k.cd; u.ch--; } else u.cd[s] = u.t === 'renn' && s === 1 && u.e.debout ? u.e.debout.bond : k.cd; }
function lancer(S, u, s, c) { if (pret(S, u, s)) return false; const k = capa(u, s); if (k.vise === 'charge') { if (!u.charge) { u.charge = { s, t: 0 }; ev(S, 'charge', { u: u.id }); } return true; } const r = KITS[u.t][s](S, u, k, c); if (r === false) return false; if (r !== 'garde') recharger(S, u, s); if (u.t !== 'isendra' || s !== 2) delete u.e.invis; delete u.e.protege; ev(S, s === 3 ? 'ultime' : 'capa', { u: u.id, s, x: u.x, y: u.y, z: u.z, c: u.c, t: u.t }); return true; }
function frapper(S, u) {
  const A = HEROS[u.t].arme, d = direction(u.yaw, u.pit), o = [u.x, oeil(u), u.z]; u.at = 1 / A.cad; u.coupT = S.t; delete u.e.invis; delete u.e.protege; ev(S, 'arme', { u: u.id, x: u.x, y: u.y, z: u.z, type: A.type });
  if (A.type === 'melee') { let b = null, bs = 1e9; for (const q of S.u) { if (!enn(q, u) || !vivant(q)) continue; const D = Math.hypot(q.x - u.x, q.z - u.z) - q.r, dy = q.y - u.y; if (D > A.por || dy > 2.4 || dy < -2.4) continue; const a = Math.abs(Math.atan2(Math.sin(Math.atan2(q.x - u.x, q.z - u.z) - u.yaw), Math.cos(Math.atan2(q.x - u.x, q.z - u.z) - u.yaw))); if (a > 0.62 && D > 0.5) continue; const w = D + a * 3; if (w < bs) { bs = w; b = q; } } const v = viser(S, u, o, d, A.por + 0.6); if (b) { const l = Math.hypot(b.x - u.x, b.y + b.h * 0.6 - o[1], b.z - u.z) || 1, w = viser(S, u, o, [(b.x - u.x) / l, (b.y + b.h * 0.6 - o[1]) / l, (b.z - u.z) / l], A.por + 1.2); if (w.u) { infliger(S, u, w.u, A.deg, { arme: true }); return; } if (w.o) { blesserObjet(S, u, w.o, A.deg); return; } } if (v.o) blesserObjet(S, u, v.o, A.deg); else if (A.jet) tirer(S, u, { v: A.jet.v, por: A.jet.por, p: { k: 'arme', t: u.t, deg: A.jet.deg, arme: true } }); }
  else if (A.type === 'proj') tirer(S, u, { v: A.v, g: A.grav, haut: A.grav ? 1.6 : 0, por: A.por, p: { k: 'arme', t: u.t, deg: A.deg, r: A.r || 0, soin: A.soin || 0, arme: true } });
  else { const por = u.e.ancre && u.t === 'isendra' ? 36 : A.por, v = viser(S, u, o, d, por, 'ennemi', A.type === 'fil' ? 0.45 : 0.06); ev(S, 'trait', { u: u.id, x: v.x, y: v.y, z: v.z, type: A.trait || 'fil', c: u.c }); if (v.u) infliger(S, u, v.u, A.deg, { arme: true, tir: true }); else if (v.o) blesserObjet(S, u, v.o, A.deg); }
}
function unite(S, u, c, dt) {
  if (u.mort > 0) { u.mort -= dt; if (u.mort <= 0) { u.mort = 0; changer(S, u, u.veut || u.t); u.veut = null; placer(S, u); ev(S, 'retour', { u: u.id }); } return; }
  const H = HEROS[u.t], e = u.e; for (const k in e) { e[k].t -= dt; if (e[k].t <= 0) { const f = e[k]; delete e[k]; if (k === 'regen' && f) continue; } }
  for (let s = 0; s < 4; s++) if (u.cd[s] > 0) { u.cd[s] = Math.max(0, u.cd[s] - dt); if (!u.cd[s] && H.cap[s]?.charges && ++u.ch < H.cap[s].charges) u.cd[s] = H.cap[s].cd; } u.objCd = Math.max(0, u.objCd - dt); u.at = Math.max(0, u.at - dt);
  if (e.regen) soigner(S, par(S, e.regen.par), u, e.regen.v * dt, true); if (e.lien) { const q = par(S, e.lien.avec); if (q) soigner(S, u, q, e.lien.mini * dt, true); }
  u.yaw = c.yaw ?? u.yaw; u.pit = cl(c.pit ?? u.pit, -1.45, 1.45); const ko = controle(u); if (ko) u.charge = null;
  // actions
  const prep = S.prep > 0; if (!ko && !prep) {
    for (let s = 0; s < 4; s++) { const n = c.cap?.[s] ? 1 : 0; if (n && !u.tenu[s]) lancer(S, u, s, c); u.tenu[s] = n; }
    if (u.charge) { const k = capa(u, 0); u.charge.t += dt / (e.ancre ? capa(u, 1).mult : 1); if (!u.tenu[u.charge.s] || u.charge.t > k.charge + 2.2) { const q = u.charge; u.charge = null; if (q.t > 0.12) { KITS[u.t][0](S, u, k, c, q.t); recharger(S, u, 0); delete e.invis; delete e.protege; ev(S, 'capa', { u: u.id, s: 0, x: u.x, y: u.y, z: u.z, c: u.c, t: u.t }); } } }
    if (c.objet && u.objet && u.objCd <= 0) utiliser(S, u); if (c.tir && u.at <= 0 && !u.dash && !u.charge && !e.barrage && !e.racines) frapper(S, u); }
  // déplacement
  let vit = VIT * H.vit; for (const k of ['vite', 'marche', 'terrainV', 'debout', 'avance', 'appel']) if (e[k]?.vit) vit *= 1 + e[k].vit; if (e.ralenti) vit *= 1 - e.ralenti.v; if (u.charge) vit *= 0.6; if (u.porte) vit *= 0.9; if (prep) vit = 0;
  const fige = !!e.fige; let mx = 0, mz = 0; if (!ko && !e.immobile && !e.ancre && !e.barrage && !e.racines) { const f = cl(c.av || 0, -1, 1), r = cl(c.cote || 0, -1, 1), l = Math.max(1, Math.hypot(f, r)), s = Math.sin(u.yaw), k = Math.cos(u.yaw); mx = (s * f - k * r) / l; mz = (k * f + s * r) / l; }
  const terre = u.y <= sol(S.M, u.x, u.z, u.y) + 0.02; const k = 1 - Math.exp(-(terre ? 14 : 4) * dt); u.vx += (mx * vit - u.vx) * k; u.vz += (mz * vit - u.vz) * k; if (c.saut && terre && u.vy <= 0 && !ko && !prep && !e.immobile && !e.ancre && !e.barrage && !e.racines) { u.vy = SAUT; ev(S, 'saut', { u: u.id, x: u.x, z: u.z }); }
  let x = u.vx, z = u.vz; const D = u.dash; if (D) { x = D.dx * D.v; z = D.dz * D.v; D.t -= dt; } x += u.kx; z += u.kz; const am = Math.exp(-5 * dt); u.kx *= am; u.kz *= am; if (fige) { x = z = 0; u.vy = 0; }
  const n = Math.ceil(Math.hypot(x, z) * dt / 0.35) || 1; let bute = false; for (let i = 0; i < n; i++) { u.x += x * dt / n; u.z += z * dt / n; bute = degager(S.M, u, u.r, u.h) || bute; const y = sol(S.M, u.x, u.z, u.y); if (y > u.y) u.y = y; for (const m of S.o) if (m.k === 'mur' && m.c !== u.c && m.pv > 0 && u.y < m.y + m.h) { const s = Math.sin(m.yaw), q = Math.cos(m.yaw), lx = (u.x - m.x) * q - (u.z - m.z) * s, lz = (u.x - m.x) * s + (u.z - m.z) * q, R = u.r + 0.18; if (Math.abs(lx) < m.l / 2 + 0.1 && Math.abs(lz) < R) { const w = (lz < 0 ? -R : R) - lz; u.x += s * w; u.z += q * w; bute = true; } } if (S.ch) { const a = u.x - S.ch.x, b = u.z - S.ch.z, l = Math.hypot(a, b), R = 1.35 + u.r; if (l < R && u.y < 1.7) { u.x = S.ch.x + a / (l || 1) * R; u.z = S.ch.z + b / (l || 1) * R; } } }
  if (D) { D.pas?.(S, u, D); if (u.dash && (D.t <= 0 || (bute && D.mur))) { u.dash = null; D.fin?.(S, u, D); } }
  if (!fige) { u.vy -= GRAV * dt; u.y += u.vy * dt; } const y = sol(S.M, u.x, u.z, u.y - Math.min(0, u.vy * dt)); if (u.y <= y) { if (u.vy < -9) ev(S, 'pose', { u: u.id, x: u.x, z: u.z }); u.y = y; u.vy = 0; }
  u.allure = Math.hypot(x, z);
}
function utiliser(S, u) {
  const k = u.objet, O = OBJETS[k], d = direction(u.yaw, u.pit), o = [u.x, oeil(u), u.z];
  if (k === 'sablier') { const [x, z] = pointSol(S, u, O.por); zone(S, u, 'fige', x, z, O.r, 0.5 + O.duree, {}); for (const q of S.u) if (enn(q, u) && vivant(q) && Math.hypot(q.x - x, q.z - z) < O.r + q.r) poser(q, 'fige', O.duree); }
  else if (k === 'fanion') { const [x, z] = pointSol(S, u, O.por); objet(S, u, 'fanion', x, z, { pv: O.pv, t: O.duree, h: 2, attire: O.r }); }
  else if (k === 'cloche') { const [x, z] = pointSol(S, u, O.por); zone(S, u, 'cloche', x, z, O.r, O.duree); }
  else if (k === 'braise') { const v = viser(S, u, o, d, O.por, 'allie', 0.6).u || S.u.filter((q) => q.c === u.c && q !== u && vivant(q)).sort((a, b) => dist(a, u) - dist(b, u))[0]; if (!v || dist(v, u) > O.por) return; poser(u, 'braise', O.duree, { avec: v.id, v: O.part, r: O.r }); poser(v, 'braise', O.duree, { avec: u.id, v: O.part, r: O.r }); }
  else if (k === 'encre') { const v = viser(S, u, o, d, O.por, 'ennemi', 0.5).u; if (!v) return; poser(v, 'encre', O.duree, { v: O.v }); }
  else if (k === 'metronome') { poser(u, 'metronome', O.duree, { bat: 0 }); }
  u.objCd = O.cd; ev(S, 'etal', { u: u.id, q: k, x: u.x, y: u.y, z: u.z });
}
function projectiles(S, dt) {
  for (const p of S.p) {
    p.vie -= dt; const l = Math.hypot(p.vx, p.vy, p.vz) || 1, L = l * dt, d = [p.vx / l, p.vy / l, p.vz / l], src = par(S, p.par), o = [p.x, p.y, p.z]; const v = viser(S, src, o, d, L, p.allie ? 'allie' : p.soin ? 'tous' : 'ennemi', p.allie ? 0.55 : p.k === 'marque' ? 0.35 : 0.12);
    if (v.u || v.o || v.t < L - 1e-6) { p.fini = true; p.x = v.x; p.y = v.y; p.z = v.z; if (p.touche) p.touche(S, src, v, p); else if (p.r) explosion(S, src, v.x, Math.max(0.1, v.y), v.z, p.r, p.deg, p.bord ?? p.deg * 0.5, { arme: p.arme, q: p.t === 'thraka' ? 'poudre' : p.t === 'kessit' ? 'roc' : 'poudre' }); else if (v.u) { if (enn(v.u, src)) infliger(S, src, v.u, p.deg, { arme: p.arme, tir: true }); else if (p.soin) soigner(S, src, v.u, p.soin); } else if (v.o) blesserObjet(S, src, v.o, p.deg); if (!p.r) ev(S, 'eclat', { x: v.x, y: v.y, z: v.z, c: p.c, t: p.t }); continue; }
    p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vy -= p.g * dt; if (p.vie <= 0) { p.fini = true; if (p.r) explosion(S, src, p.x, p.y, p.z, p.r, p.deg, p.bord ?? p.deg * 0.5, { arme: p.arme }); }
  } S.p = S.p.filter((p) => !p.fini);
}
const dans = (z, u) => Math.hypot(u.x - z.x, u.z - z.z) < z.r + u.r * 0.5 && u.y > z.y - 1.6 && u.y < z.y + 3.4;
function zones(S, dt) {
  for (const z of S.z) { z.t -= dt; const src = par(S, z.par); if (z.meche !== undefined) { z.meche -= dt; if (z.meche <= 0) { z.t = 0; z.saute(S, src, z); } continue; }
    if (z.k === 'mine') { if (S.u.some((u) => enn(u, z) && vivant(u) && dist(u, z) < 1.7 && Math.abs(u.y - z.y) < 1.6) || z.go) { z.t = 0; explosion(S, src, z.x, z.y + 0.3, z.z, z.R, z.deg, z.deg * 0.5); } continue; }
    if (z.k === 'fige' || z.k === 'fumee') continue;
    for (const u of S.u) { if (!vivant(u) || !dans(z, u)) continue; if (u.c === z.c) { if (z.hps) soigner(S, src, u, z.hps * dt, true); if (z.reduc) poser(u, 'zoneD', 0.12, { v: z.reduc }); if (z.k === 'chasse') { const m = u.id === z.par; poser(u, 'terrain', 0.12, { v: m ? z.deg : z.degA }); poser(u, 'terrainV', 0.12, { vit: m ? z.vit : z.vitA }); } }
      else { if (z.lent) poser(u, 'ralenti', 0.2, { v: z.lent }); if (z.k === 'cloche') poser(u, 'brume', 0.3); if (z.dps) { u.dotA = (u.dotA || 0) + dt; z.acc ||= {}; z.acc[u.id] = (z.acc[u.id] || 0) + dt; if (z.acc[u.id] >= 0.25) { infliger(S, src, u, z.dps * z.acc[u.id], { dot: true }); z.acc[u.id] = 0; } } } }
  } S.z = S.z.filter((z) => z.t > 0);
  for (const m of S.o) { m.t -= dt; const src = par(S, m.par); if (m.k === 'tourelle') { m.at = (m.at || 0) - dt; let b = null, bd = m.port; for (const u of S.u) if (enn(u, m) && vivant(u)) { const d = dist(u, m); if (d < bd && !u.e.invis && voit(S, { x: m.x, y: m.y, z: m.z, h: 1.2, c: m.c }, u)) { bd = d; b = u; } } if (b) { m.yaw = Math.atan2(b.x - m.x, b.z - m.z); if (m.at <= 0) { m.at = 0.25; ev(S, 'trait', { o: m.id, ox: m.x, oy: m.y + 1.05, oz: m.z, x: b.x, y: b.y + 1, z: b.z, type: 'tourelle', c: m.c }); infliger(S, src, b, m.dps * 0.25, { dot: true }); } } }
    if (m.k === 'banniere') for (const u of S.u) if (u.c === m.c && vivant(u) && dist(u, m) < m.aura) poser(u, 'front2', 0.12, { v: m.deg }); } S.o = S.o.filter((m) => m.t > 0 && m.pv > 0);
  for (const u of S.u) if (vivant(u)) { const e = u.e; if (e.metronome) { e.metronome.bat -= dt; if (e.metronome.bat <= 0) { const O = OBJETS.metronome; e.metronome.bat = O.bat; for (const q of S.u) if (q.c === u.c && vivant(q) && dist(q, u) < O.r) poser(q, 'temps', 1, { v: O.bonus }); ev(S, 'bat', { x: u.x, y: u.y, z: u.z, c: u.c, r: O.r }); } }
    if (e.trace) { e.trace.a = (e.trace.a || 0) - dt; if (e.trace.a <= 0) { e.trace.a = 0.3; const k = capa(u, 1); zone(S, u, 'trace', u.x, u.z, k.r, k.reste, { lent: k.lent }); } } if (e.inebranlable) for (const q of S.u) if (enn(q, u) && vivant(q) && dist(q, u) < 10) poser(q, 'ralenti', 0.2, { v: e.inebranlable.lent });
    if (e.barrage) { e.barrage.a = (e.barrage.a || 0) - dt; if (e.barrage.a <= 0) { e.barrage.a = 0.1; const k = capa(u, 3), d = direction(u.yaw, u.pit); ev(S, 'barrage', { u: u.id, x: u.x, y: oeil(u) - 0.3, z: u.z, d, c: u.c }); for (const q of S.u) if (enn(q, u) && vivant(q) && dist(q, u) < k.por) { const D = [q.x - u.x, q.y + q.h / 2 - oeil(u), q.z - u.z], l = Math.hypot(...D) || 1; if ((D[0] * d[0] + D[1] * d[1] + D[2] * d[2]) / l > Math.cos(k.cone / 2 * Math.PI / 180) && voit(S, u, q)) infliger(S, u, q, k.dps * 0.1, { dot: true }); } } } }
  for (const f of S.frit) { if (f.t > 0) { f.t -= dt; continue; } for (const u of S.u) if (vivant(u) && u.pv < u.pvm - 5 && Math.hypot(u.x - f.x, u.z - f.z) < 1.1 && u.y < 1.2) { soigner(S, null, u, 90); f.t = 14; ev(S, 'friture', { u: u.id, x: f.x, z: f.z }); break; } }
}
const placerCh = (S) => { const p = surVoie(S.M, S.ch.s); S.ch.x = p.x; S.ch.z = p.z; S.ch.yaw = p.yaw; };
function finir(S, gagnant, motif) { if (S.fin) return; S.fin = { gagnant, motif, t: S.t }; ev(S, 'fin', { gagnant }); }
const departage = (S) => { const d = [0, 0]; for (const u of S.u) d[u.c] += u.deg; return d[0] >= d[1] ? 0 : 1; };
function regles(S, dt) {
  const R = S.R; if (S.prep > 0) { S.prep -= dt; if (S.prep <= 0) { S.prep = 0; ev(S, 'depart', {}); } return; } S.reste -= dt;
  if (S.mode === 'melee') { const i = S.score.findIndex((n) => n >= R.but); if (i >= 0) finir(S, i, 'but'); else if (S.reste <= 0) finir(S, S.score[0] === S.score[1] ? departage(S) : S.score[0] > S.score[1] ? 0 : 1, 'temps'); }
  if (S.mode === 'duel') { const m = Math.max(...S.score); if (m >= R.but || S.reste <= 0) { const l = S.u.filter((u) => S.score[u.c] === m).sort((a, b) => a.d - b.d || b.deg - a.deg); finir(S, l[0].c, m >= R.but ? 'but' : 'temps'); } }
  if (S.ban) { for (const b of S.ban) { if (b.etat === 'porte') { const u = par(S, b.par); b.x = u.x; b.z = u.z; b.y = u.y; const m = S.ban[u.c]; if (m.etat === 'base' && Math.hypot(u.x - m.bx, u.z - m.bz) < 1.8) { u.porte = false; u.obj++; b.etat = 'base'; b.par = 0; b.x = b.bx; b.z = b.bz; b.y = 0; S.score[u.c]++; ev(S, 'capture', { u: u.id, c: u.c }); if (S.score[u.c] >= R.but) finir(S, u.c, 'but'); } continue; } if (b.etat === 'sol') { b.t += dt; if (b.t > 18) rendre(S, b); }
      for (const u of S.u) { if (!vivant(u) || Math.hypot(u.x - b.x, u.z - b.z) > 1.4 || Math.abs(u.y - b.y) > 1.8) continue; if (u.c !== b.c) { b.etat = 'porte'; b.par = u.id; u.porte = true; u.dash = null; delete u.e.invis; ev(S, 'vol', { u: u.id, c: b.c }); break; } if (b.etat === 'sol') { u.obj++; rendre(S, b, u); break; } } }
    if (S.reste <= 0 && !S.fin) { if (S.score[0] !== S.score[1]) finir(S, S.score[0] > S.score[1] ? 0 : 1, 'temps'); else if (!S.mort1) { S.mort1 = true; S.reste = 60; S.R = { ...R, but: S.score[0] + 1 }; ev(S, 'prolonge', {}); } else finir(S, departage(S), 'temps'); } }
  if (S.ch) { const c = S.ch; c.temps = (c.temps || 0) + dt; let a = 0, d = 0; for (const u of S.u) if (vivant(u) && Math.hypot(u.x - c.x, u.z - c.z) < 5 && u.y < 3) { if (u.c === S.att) { a++; u.obj += dt / 5; } else d++; } c.nb = a; c.dispute = a > 0 && d > 0; const B = S.M.C.bornes.map((b) => b * S.M.long); if (a && !d) { c.vide = 0; c.arr = 0; c.s = Math.min(S.M.long, c.s + (1.7 + 0.3 * (Math.min(3, a) - 1)) * dt); } else if (!a) { c.vide = (c.vide || 0) + dt; if (c.vide > 9) c.s = Math.max(c.borne ? B[c.borne - 1] : 0, c.s - 0.45 * dt); } placerCh(S);
    if (c.borne < 2 && c.s >= B[c.borne]) { c.borne++; S.reste += R.plus; ev(S, 'borne', { n: c.borne, c: S.att }); } const p1 = S.bilans[0], bout = c.s >= S.M.long - 0.01; if (S.manche === 1 && p1) { if (!p1.bout && c.s > p1.s + 0.01) return finir(S, S.att, 'but'); if (p1.bout && bout) return finir(S, S.att, 'but'); if (p1.bout && c.temps >= p1.temps) return finir(S, 1 - S.att, 'temps'); }
    if (S.reste <= 0 && a > 0 && !bout) { if (!c.prol) { c.prol = true; ev(S, 'prolonge', {}); } S.reste = Math.min(0, S.reste); c.sursis = 1.2; } else if (S.reste <= 0) c.sursis = (c.sursis || 0) - dt; if (bout || (S.reste <= 0 && !(c.sursis > 0))) { if (S.manche === 1) return finir(S, 1 - S.att, 'temps'); S.bilans.push({ s: c.s, bout, temps: c.temps }); S.manche = 1; S.att = 1; ev(S, 'inverse', { s: c.s, bout }); S.ch = { s: 0, borne: 0, arr: 0, nb: 0 }; placerCh(S); S.reste = R.duree; S.prep = 5; S.p = []; S.z = []; S.o = []; for (const u of S.u) { u.mort = 0; const cd = u.cd[3]; u.coups.clear(); u.e = {}; u.dash = u.charge = null; u.pv = u.pvm; u.cd = [0, 0, 0, cd]; placer(S, u); } } }
}
function rendre(S, b, u) { b.etat = 'base'; b.x = b.bx; b.z = b.bz; b.y = 0; b.t = 0; b.par = 0; ev(S, 'rendu', { c: b.c, u: u?.id }); }
/** Avance d'un pas. cmd = commande du joueur : { av, cote, yaw, pit, saut, tir, cap[4], objet } */
export function pas(S, cmd) {
  S.ev = []; if (S.fin) return; S.t += DT; const C = S.u.map((u) => (u.humain && !u.pilote ? cmd || {} : decider(S, u, DT))); S.u.forEach((u, i) => unite(S, u, C[i], DT)); separer(S); projectiles(S, DT); zones(S, DT); regles(S, DT);
}
function separer(S) { for (let i = 0; i < S.u.length; i++) for (let j = i + 1; j < S.u.length; j++) { const a = S.u[i], b = S.u[j]; if (!vivant(a) || !vivant(b) || Math.abs(a.y - b.y) > 1.5) continue; const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), r = (a.r + b.r) * 1.2; if (d >= r) continue; const k = (r - d) / 2 * (a.c === b.c ? 0.25 : 0.8), nx = d > 0.001 ? dx / d : 1, nz = d > 0.001 ? dz / d : 0; a.x -= nx * k; a.z -= nz * k; b.x += nx * k; b.z += nz * k; degager(S.M, a, a.r, a.h); degager(S.M, b, b.r, b.h); } }
/** Notes de fin de match, du plus fort au plus discret. */
export const note = (u) => u.k * 10 + u.a * 4 + u.deg / 55 + u.soins / 45 + u.obj * 14 - u.d * 3;
