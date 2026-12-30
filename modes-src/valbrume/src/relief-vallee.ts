/** La vallée de Valbrume : relief, chemin et volumes. Fonctions pures, utilisables par le jeu (collisions) comme par le décor. */
import {HABITANTS} from './reglages-vallee.ts';
export type Volume = {x: number; z: number; w: number; d: number};
const cl = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lisse = (a: number, b: number, x: number) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const H = (x: number, y: number) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function bruit(x: number, y: number) { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), a = H(i, j), b = H(i + 1, j), c = H(i, j + 1), d = H(i + 1, j + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
const crete = (x: number, y: number) => { let t = 0, a = .55, p = 1; for (let k = 0; k < 5; k++) { const n = 1 - Math.abs(bruit(x * p + k * 17, y * p - k * 9) * 2 - 1); t += n * n * a; a *= .48; p *= 2.07; } return t; };
/** Axe du chemin. */
export const axe = (z: number) => 8 * Math.sin(z * .03) + 10 * Math.sin(z * .011);
const altitude = (z: number) => -28 * (1 - Math.pow(1 - lisse(-14, 118, -z), 1.25)) + .4 - 6 * lisse(175, 280, -z);
export const RUISSEAU = {z: (x: number) => -96 + 6 * Math.sin(x * .045), y: altitude(-96) - .95};
export const PONT = {x: axe(-96), z: RUISSEAU.z(axe(-96)), long: 9.5, large: 3.7};
export const CITADELLE = {x: -34, z: -400, y: 34, R: 46};
/* ——— le monde ouvert : trois bassins reliés, creusés dans la même montagne (lieux et règles dans monde.ts) */
export const LAC = {x: 212, z: -128, r: 50, y: RUISSEAU.y - .25}, ILE = {x: 218, z: -134}, BOIS = {x: -185, z: -232};
export const TOUR = {x: 58, z: -246}, BANC = {x: -66, z: -134}, CERCLE = {x: -60, z: -268}, PORTE = {x: 8, z: -314, y: -15};
const smin = (a: number, b: number, k: number) => { const h = cl(.5 + .5 * (b - a) / k); return b + (a - b) * h - k * h * (1 - h); };
const capsule = (x: number, z: number, ax: number, az: number, bx: number, bz: number) => { const u = bx - ax, v = bz - az, t = cl(((x - ax) * u + (z - az) * v) / (u * u + v * v)); return Math.hypot(x - ax - u * t, z - az - v * t); };
/** Mètres au-delà du fond de vallée : négatif = praticable, 0 → 55 = coteau, plus = montagne. */
export function ecartVallee(x: number, z: number) {
  const m = -z, e = Math.abs(x - axe(Math.max(z, -330))) - (13 + 80 * lisse(48, 135, m)); if (Math.abs(x) < 45 && m < 215) return e;
  const gorge = Math.hypot(Math.max(0, 30 - x, x - 160), z - RUISSEAU.z(x)) - 17;
  return smin(smin(e, smin(gorge, Math.hypot(x - LAC.x, z - LAC.z) - 76, 16), 14), smin(Math.hypot(x - BOIS.x, z - BOIS.z) - 80, capsule(x, z, -70, -212, -150, -230) - 24, 16), 14);
}
const bosse = (x: number, z: number, c: {x: number; z: number}, h: number, r: number) => { const q = ((x - c.x) ** 2 + (z - c.z) ** 2) / (r * r); return q > 9 ? 0 : h * Math.exp(-q); };
export function reliefVallee(x: number, z: number) {
  const m = -z, d = Math.abs(x - axe(Math.max(z, -330))), e = ecartVallee(x, z);
  let y = altitude(z) + (bruit(x * .06, z * .06) - .5) * 2.2 * lisse(2, 14, d) * (m > 70 && m < 125 ? 1 - .95 * Math.exp(-(((z - RUISSEAU.z(x)) / 7) ** 2)) : 1) + Math.min(d, 30) * .03 * lisse(4, 20, d);
  y += 24 * lisse(0, 80, e) * (.65 + .7 * bruit(x * .013 + 5, z * .013)) + 125 * lisse(55, 230, e) * (.25 + 1.05 * crete(x * .0085, z * .0085 + 3));
  y += 150 * lisse(440, 620, m) * (.35 + .9 * crete(x * .007 + 9, z * .007));
  // le pic de la citadelle : falaises raides, sommet aplani
  const r = Math.hypot(x - CITADELLE.x, (z - CITADELLE.z) * .9), k = cl(1 - r / 130); if (k > 0) y = Math.max(y, Math.min(CITADELLE.y + 1.5, -36 + 112 * Math.pow(k, 1.55) * (.72 + .5 * crete(x * .022, z * .022))));
  y += 34 * lisse(338, 385, m) * (k > 0 ? 1 - lisse(0, .25, k) : 1);
  y += bosse(x, z, TOUR, 9, 24) + bosse(x, z, BANC, 13, 21) + bosse(x, z, BOIS, 3, 40);
  // lac : une cuvette, une plage, une île
  const rl = Math.hypot(x - LAC.x, z - LAC.z); if (rl < 80) { y = y + (LAC.y + 1.1 + (bruit(x * .06, z * .06) - .5) * 1.4 - y) * (1 - lisse(56, 78, rl)); y -= 5 * (1 - lisse(30, 56, rl)); const ri = Math.hypot(x - ILE.x, z - ILE.z); if (ri < 17) y += 6.3 * (1 - lisse(4.5, 16, ri)); }
  // esplanade de la citadelle, avec une rampe douce vers la vallée
  const rp = Math.hypot(x - PORTE.x, z - PORTE.z); if (rp < 40) { const w = 1 - lisse(13, 24, rp); y += (PORTE.y - y) * w; } { const u = PORTE.z - z, d = Math.abs(x - PORTE.x); if (u > 13 && u < 34 && d < 5.6) y += (PORTE.y - .6 - y) * (1 - lisse(4.4, 5.4, d)) * lisse(13.2, 14.4, u) * (1 - lisse(30.5, 32.5, u)); } // tranchée de l'escalier
  { const u = z - PORTE.z; if (u > 6 && u < 62) { const w = (1 - lisse(5, 12, Math.abs(x - PORTE.x - (axe(z) - PORTE.x) * lisse(8, 60, u)))) * lisse(6, 12, u) * (1 - lisse(52, 62, u)); if (w > 0) y += (PORTE.y + (-31.5 - PORTE.y) * lisse(8, 60, u) - y) * w; } }
  if (m > 60 && m < 130 && x < 190) y -= 2.3 * Math.exp(-(((z - RUISSEAU.z(x)) / 3) ** 2));
  // remblai au bout du pont, côté village : sans lui, une marche de 75 cm empêchait de remonter sur le tablier
  const s = PONT.z - 4 - z; if (s > -1 && s < 8) y += Math.max(0, altitude(PONT.z) + .1 - y) * lisse(-1, 0, s) * (1 - lisse(.8, 8, s)) * (1 - lisse(2.6, 6.5, Math.abs(x - (PONT.x + axe(z)) / 2)));
  return y;
}
/** Sol marchable : le relief, ou le tablier du pont. */
export function solVallee(x: number, z: number) {
  const u = (z - PONT.z) / (PONT.long / 2); if (Math.abs(x - PONT.x) < PONT.large / 2 + .1 && Math.abs(u) < 1) return Math.max(reliefVallee(x, z), altitude(PONT.z) + .15 + .55 * (1 - u * u)); return reliefVallee(x, z);
}
/** Poids du chemin de terre claire, 0 → 1. */
export const cheminVallee = (x: number, z: number) => z < -330 ? 0 : 1 - lisse(1.25, 2.3, Math.abs(x - axe(z)) + (bruit(x * .9, z * .9) - .5) * .8);
/** Maisons : x et z relatifs au chemin, angle, taille, variante. */
export const MAISONS: [x: number, z: number, a: number, s: number, v: number][] = ([[-9.5, -120, .35, 1.05, 0], [10, -127, -.5, 1.15, 1], [-10.5, -139, 1.5, .95, 2], [9, -146, -1.4, 1, 3], [-9, -158, .2, 1.2, 4], [13, -163, -.3, 1.1, 5], [27, -138, .7, .95, 6], [-29, -128, -.6, 1.1, 7], [-33, -158, .4, .9, 8], [34, -175, .1, 1.1, 9], [-14, -186, .9, 1, 10], [8, -192, -.2, 1.2, 11], [-46, -205, .3, 1, 12], [30, -225, .6, 1.1, 13], [-20, -240, -.4, 1.1, 14], [52, -200, -.5, 1, 15]] as [number, number, number, number, number][]).map(([x, z, a, s, v]) => [x + axe(z), z, a, s, v]);
export const CHAPELLE = {x: axe(-176) - 1 + 22, z: -205, s: 1.5};
/** Accroche pour un accès caché : le jeu peut y brancher ce qu'il veut. */
export const PUITS: [x: number, z: number] = [axe(-151) + 3.6, -151];
export const VOLUMES: Volume[] = [{x: PUITS[0], z: PUITS[1], w: 2.5, d: 2.5}, ...MAISONS.filter(m => m[1] > -175).map(([x, z, a, s]) => { const c = Math.abs(Math.cos(a)), n = Math.abs(Math.sin(a)), w = 6.2 * s, d = 8.4 * s; return {x, z, w: w * c + d * n, d: w * n + d * c}; }),
  // étal, étendoir, banc, billot, bûches, charrette, tonneaux, puis les gens qui ne se déplacent pas
  ...([[8.6, -121.6, 1.4, 2.9], [6.3, -116.95, 4.8, 1.9], [-5.75, -131.4, .7, 2], [5.8, -136.4, .7, .7], [9.2, -136.8, 1.6, 2.9], [-7.6, -143.6, 2.6, 3.2], [-5.9, -115.8, .7, .7], [5.9, -124.7, .7, .7], [5.6, -143, .7, .7], [-5.4, -156.2, .7, .7]] as const).map(([dx, z, w, d]) => ({x: axe(z) + dx, z, w, d})),
  ...HABITANTS.filter(h => h.vers === undefined && !h.ronde).map(h => ({x: axe(h.z) + h.x, z: h.z, w: .5, d: .5}))];
/** Demi-largeur marchable de part et d'autre du chemin : aucun grand arbre n'y pousse. */
export const largeurVallee = (z: number) => 2.6 + 4.9 * lisse(3, 9, -z) + 6 * lisse(60, 110, -z);
/** Garde le joueur dans la partie jouable, sur le pont au-dessus du ruisseau, et hors des maisons. */
export function bornerVallee(x: number, z: number, r = .4): [number, number] {
  z = cl(z, -168, 1.2); for (const b of VOLUMES) { const px = b.w / 2 + r - Math.abs(x - b.x), pz = b.d / 2 + r - Math.abs(z - b.z); if (px > 0 && pz > 0) { if (px < pz) x += px * Math.sign(x - b.x || 1); else z += pz * Math.sign(z - b.z || 1); } }
  const c = axe(z), l = largeurVallee(z); x = cl(x, c - l, c + l);
  const dz = z - PONT.z; if (Math.abs(dz) < PONT.long / 2) { if (Math.abs(x - PONT.x) < PONT.large / 2 + .5) x = cl(x, PONT.x - PONT.large / 2 + r, PONT.x + PONT.large / 2 - r); else { const e = z - RUISSEAU.z(x); if (Math.abs(e) < 3) z += (3 - Math.abs(e)) * Math.sign(e || 1); } } return [x, z];
}
