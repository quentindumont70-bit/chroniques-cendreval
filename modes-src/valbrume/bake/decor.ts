import * as T from 'three';
import {Forge, lerp, rng, smooth, type V3} from './forge.ts';
import {COUCHE as C} from '../src/matiere.ts';
import {chemin, sol, LIBRES} from '../src/terrain.ts';
const PI = Math.PI;

/* ------------------------------------------------------------ terrain */
export function terrain() {
  const f = new Forge(3), xs: number[] = [], zs: number[] = [];
  for (let x = -46; x <= 46;) { xs.push(x); x += Math.abs(x) < 6 ? .5 : Math.abs(x) < 16 ? .8 : 2; }
  for (let z = -64; z <= 16;) { zs.push(z); z += z > -54 && z < 4 ? .6 : 1.6; }
  const id: number[][] = [], h = (x: number, z: number) => { const e = Math.max(0, Math.abs(x) - 30) / 16, b = Math.max(0, z - 6) / 10; return sol(x, z) + e * e * 7 + b * .0 + .02; };
  for (const z of zs) { const row: number[] = []; for (const x of xs) { const n = new T.Vector3(h(x - .3, z) - h(x + .3, z), .6, h(x, z - .3) - h(x, z + .3)).normalize(); f.pos.push(x, h(x, z), z); f.nor.push(n.x, n.y, n.z); f.uv.push(x / 2.4, z / 2.4); f.layer.push(4); f.tint.push(chemin(x, z)); for (let k = 0; k < 4; k++) { f.skinI.push(0); f.skinW.push(0); } row.push(f.pos.length / 3 - 1); } id.push(row); }
  for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) f.idx.push(id[j][i], id[j + 1][i], id[j + 1][i + 1], id[j][i], id[j + 1][i + 1], id[j][i + 1]);
  return f;
}

/* ------------------------------------------------------------ motifs communs */
/** Mur en blocs : assises de pierres chanfreinées sur la face +z locale, avec retrait et pierres manquantes. */
function assises(f: Forge, w: number, h: number, d: number, bh: number, bw: number, o: {manque?: number; saillie?: number; ruine?: number} = {}) {
  const r = f.r; let y = 0;
  while (y < h - .1) { const hh = Math.min(h - y, bh * (.8 + r() * .45)); let x = -w / 2 - r() * bw * .4;
    while (x < w / 2) { const ww = bw * (.65 + r() * .8), a = Math.max(-w / 2, x), b = Math.min(w / 2, x + ww); x += ww; if (b - a < .12) continue; if (r() < (o.manque ?? 0) || (o.ruine && y > h - o.ruine * (.3 + .7 * Math.abs(Math.sin((a + w) * 1.7 + 1)))) ) continue;
      f.teinte = .62 + r() * .28; const s = (r() - .4) * (o.saillie ?? .08); f.at((a + b) / 2, y + hh / 2, s, 0, 0, 0, 1, () => f.bloc(b - a - .015, hh - .015, d, .04, .018, {dos: false})); }
    y += hh; }
}
/** Panneau plein texturé, subdivisé pour porter la lumière cuite. */
function panneau(f: Forge, w: number, h: number, pas = .8) { const nx = Math.max(1, Math.round(w / pas)), ny = Math.max(1, Math.round(h / pas)); f.grille(nx, ny, (u, v) => [(u - .5) * w, v * h, 0], {uv: [w / 2, h / 2]}); }
/** Chaînage d'angle : besace de gros blocs. */
function chainage(f: Forge, h: number, s: number, bh = .55) { for (let y = 0, i = 0; y < h; y += bh, i++) { f.teinte = .68 + f.r() * .3; const l = i % 2; f.at(0, y + bh / 2, 0, 0, (f.r() - .5) * .03, 0, 1, () => f.bloc(s * (l ? 1.3 : .95), bh - .02, s * (l ? .95 : 1.3), .055, .03)); } }

/* ------------------------------------------------------------ porte : deux tours et l'anneau brisé */
export function porte() {
  const f = new Forge(21);
  for (const s of [-1, 1]) {
    const H = s < 0 ? 17.5 : 14.2, y0 = 2.6, X = s * 9;
    // corps : faces pleines en appareil, léger fruit
    f.couche = C.appareil; f.teinte = .78;
    const fruit = (p: T.Vector3) => { const t = (p.y - 4) / 14; p.x = X + (p.x - X) * (1 - .07 * t); p.z = -46 + (p.z + 46) * (1 - .06 * t); };
    f.deform = fruit;
    f.at(X, y0, -41.5, 0, 0, 0, 1, () => panneau(f, 10, H)); f.at(X - s * 5, y0, -46, 0, -s * PI / 2, 0, 1, () => panneau(f, 9, H)); f.at(X + s * 5, y0, -46, 0, s * PI / 2, 0, 1, () => panneau(f, 9, H, 1.2)); f.at(X, y0, -50.5, 0, PI, 0, 1, () => panneau(f, 10, H, 1.5));
    f.couche = C.pierre;
    for (const [cx, cz] of [[X - 5, -41.5], [X + 5, -41.5], [X - s * 5, -50.2]]) f.at(cx, y0, cz, 0, 0, 0, 1, () => chainage(f, H, .8));
    // soubassement taluté, cordons, corniche
    f.at(X, y0, -41.3, -.1, 0, 0, 1, () => assises(f, 10.6, 3.1, .7, .7, 1.3, {saillie: .1}));
    f.couche = C.frise; f.teinte = .9; for (let i = 0; i < 9; i++) f.at(X - 4.7 + i * 1.18, 9.6, -41.42, 0, 0, 0, 1, () => f.bloc(1.16, .62, .42, .05, .02));
    f.couche = C.pierre; f.teinte = .85; for (let i = 0; i < 8; i++) { f.at(X - 4.6 + i * 1.32, 9.18, -41.36, 0, 0, 0, 1, () => f.bloc(1.3, .2, .62, .05, .015)); f.at(X - 4.6 + i * 1.32, 10.05, -41.36, 0, 0, 0, 1, () => f.bloc(1.3, .24, .7, .06, .015)); }
    // contreforts
    for (const dx of [-2.9, 2.9]) for (let k = 0; k < 3; k++) { const w = 1.35 - k * .22, hh = [5.2, 4.2, 3][k], yy = [y0, y0 + 5.2, y0 + 9.4][k]; f.at(X + dx, yy, -41.1 + (2 - k) * .16, 0, 0, 0, 1, () => { assises(f, w, hh, 1.1 - k * .2, .62, 1.1, {saillie: .04}); f.teinte = .95; f.at(0, hh + .02, .1, .5, 0, 0, 1, () => f.bloc(w + .16, .22, 1.1 - k * .15, .06)); }); }
    // meurtrières : niche sombre en profondeur, encadrée
    f.couche = C.pierre; for (const [dx, y] of [[0, 6.3], [0, 12.2]]) { f.teinte = .12; f.at(X + dx, y, -41.42, 0, 0, 0, 1, () => f.bloc(.42, 1.7, .1, .02)); f.teinte = .92; for (const k of [-1, 1]) f.at(X + dx + k * .36, y, -41.36, 0, 0, 0, 1, () => f.bloc(.26, 1.95, .32, .05, .02)); f.at(X + dx, y + 1.08, -41.34, 0, 0, 0, 1, () => f.bloc(1.12, .28, .4, .06, .02)); f.at(X + dx, y - 1.02, -41.3, 0, 0, 0, 1, () => f.bloc(1.2, .22, .5, .06, .02)); }
    // couronnement : mâchicoulis et merlons, ruiné côté droit
    const top = y0 + H; f.couche = C.pierre;
    for (let i = 0; i < 9; i++) { f.teinte = .7 + f.r() * .25; f.at(X - 4.6 + i * 1.15, top - .35, -41.15, 0, 0, 0, 1, () => { f.bloc(.42, .7, .9, .07, .03); }); }
    for (let i = 0; i < 9; i++) { f.teinte = .7 + f.r() * .25; f.at(X - 4.7 + i * 1.18, top + .25, -41.1, 0, 0, 0, 1, () => f.bloc(1.16, .5, 1.1, .05, .03)); }
    for (let i = 0; i < 6; i++) { const casse = s > 0 && i > 1 && i < 5; if (casse && f.r() < .75) continue; f.teinte = .7 + f.r() * .25; f.at(X - 4.5 + i * 1.8, top + 1.1, -41, 0, 0, (f.r() - .5) * .04, 1, () => f.bloc(1.02, 1.2 * (casse ? .5 : 1), .75, .07, .05)); }
    for (let i = 0; i < 5; i++) { f.teinte = .7 + f.r() * .2; f.at(X - s * 5, top + 1, -42.4 - i * 1.85, 0, PI / 2, 0, 1, () => f.bloc(1, i % 2 ? 1.2 : 1, .75, .07, .05)); }
    f.couche = C.ardoise; f.teinte = .85;
    if (s < 0) f.at(X, top + .4, -46, 0, 0, 0, 1, () => f.fut([{y: 0, rx: 5.1, rz: 4.6, n: 14}, {y: 1.4, rx: 4.1, rz: 3.7, n: 9}, {y: 4.6, rx: 2.2, rz: 2, n: 6, cx: .15}, {y: 8.4, rx: .7, rz: .7, n: 4, cx: .55}, {y: 10.6, rx: .05, rz: .05, cx: .95}], 28, {sub: 3}));
    else { f.couche = C.bois; f.teinte = .7; for (let i = 0; i < 6; i++) f.at(X - 3.6 + i * 1.45, top + 1.1, -46, .3 - i * .02, 0, .12 * (i - 2.5), 1, () => f.bloc(.24, 3.4 + (i * 7 % 3) * .7, .26, .03, .05)); }
    f.deform = null;
    // éboulis au pied de la tour ruinée
    f.couche = C.pierre; const r = f.r; for (let i = 0; i < (s > 0 ? 30 : 9); i++) { const x = X + (r() - .5) * 10, z = -40.3 + r() * 2.8, k = .25 + r() * r() * .8; f.teinte = .65 + r() * .25; f.at(x, sol(x, z) + k * .22, z, r() * .7, r() * 3, r() * .7, 1, () => f.bloc(k * 1.5, k, k * 1.1, .05, .1)); }
  }
  // ——— l'anneau : la porte EST le motif du serment. R 4,15 m, brèche en haut à droite, claveaux qui flottent encore à leur place.
  const cy = 7.55, z = -47.4;
  f.at(0, cy, z, 0, 0, 0, 1, () => {
    const br0 = .62, br1 = 1.18, r = f.r;
    const n = 34; for (let i = 0; i < n; i++) { const a0 = -PI / 2 + i / n * 2 * PI, a = a0 + PI / n, w = Math.atan2(Math.sin(a), Math.cos(a)); if (w > br0 && w < br1) continue; f.couche = i % 4 === 1 ? C.frise : C.pierre; f.teinte = .8 + r() * .22; const L = 2 * PI * 4.2 / n - .02, bord = Math.min(Math.abs(w - br0), Math.abs(w - br1)) < .12;
      f.at(Math.cos(a) * 4.2, Math.sin(a) * 4.2, 0, 0, 0, a - PI / 2, 1, () => f.bloc(L, 1.05 * (bord ? .8 : 1), 1.7, .07, .035)); }
    // fragments suspendus dans la brèche, décalés vers l'extérieur
    for (let i = 0; i < 4; i++) { const a = lerp(br0, br1, (i + .5) / 4), R = 4.35 + i * .34 + r() * .2; f.couche = C.pierre; f.teinte = 1; f.at(Math.cos(a) * R, Math.sin(a) * R, .1 + i * .12, .2 * i, .3 - i * .2, a - PI / 2 + (r() - .5) * .6, 1, () => f.bloc(.55 - i * .06, .62 - i * .07, .9 - i * .12, .07, .08)); }
    // cercle intérieur de bronze, rainuré
    f.couche = C.bronze; f.teinte = .95; f.anneau(3.62, .2, 1.5, br1 + .02, br0 - .02 + 2 * PI, 72, {bevel: .05}); f.couche = C.gravure; f.anneau(3.98, .5, .14, br1 + .05, br0 - .05 + 2 * PI, 72, {bevel: .03}); f.at(0, 0, .82, 0, 0, 0, 1, () => f.anneau(4.02, .34, .12, br1 + .06, br0 - .06 + 2 * PI, 72, {bevel: .035}));
    // clous de bronze
    for (let i = 0; i < 22; i++) { const a = br1 + .14 + i * (2 * PI - (br1 - br0) - .28) / 21; f.at(Math.cos(a) * 4.46, Math.sin(a) * 4.46, .86, PI / 2, 0, 0, 1, () => f.fut([{y: 0, rx: .12, rz: .12}, {y: .07, rx: .1, rz: .1}, {y: .13, rx: .02, rz: .02}], 8)); }
  });
  // mur de liaison entre les tours, percé par l'anneau
  f.couche = C.appareil; f.teinte = .68;
  for (const s of [-1, 1]) f.at(0, 0, -48, 0, 0, 0, 1, () => { const N = 26, R = 4.5; for (let i = 0; i < N; i++) { const a = -.9 + i / N * (PI / 2 + .9), b = -.9 + (i + 1) / N * (PI / 2 + .9), P = (t: number): V3 => [s * Math.cos(t) * R, cy + Math.sin(t) * R, 0], Q = (t: number): V3 => { const yy = cy + Math.sin(t) * R; return t > .8 ? [s * Math.max(0, Math.cos(t) * 6.4), 13.6 + .8 * Math.sin(t * 9) * (s > 0 ? .6 : .2), 0] : [s * 5, lerp(yy, 13.6, smooth(.2, .8, t)), 0]; }; const q = [P(a), Q(a), Q(b), P(b)]; f.vers(q, [0, 0, 1]); } });
  f.couche = C.pierre; for (let i = 0; i < 9; i++) { f.teinte = .7 + f.r() * .25; if (i > 5 && f.r() < .5) continue; f.at(-4.4 + i * 1.1, 13.85 + (i > 5 ? -.3 : 0), -47.9, 0, 0, (f.r() - .5) * .06, 1, () => f.bloc(1.04, .62, 1.3, .06, .05)); }
  // jambages du passage (mêmes 4,8 m qu'en jeu) et marches usées
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { f.teinte = .7 + f.r() * .25; f.at(s * (2.72 + i * .05), 4.2 + i * .56, -47.9, 0, 0, 0, 1, () => f.bloc(.92 + (i % 2) * .16, .54, 1.35, .06, .03)); }
  f.couche = C.dalle; for (let k = 0; k < 3; k++) for (let i = 0; i < 6; i++) { f.teinte = .8 + f.r() * .25; f.at(-2.7 + i * 1.08, 3.93 + k * .035, -46.2 - k * .75, (f.r() - .5) * .02, 0, (f.r() - .5) * .02, 1, () => f.bloc(1.05, .3, .74, .05, .02)); }
  // coupes de flamme jurée, de part et d'autre
  for (const s of [-1, 1]) coupe(f, s * 3.55, sol(s * 3.55, -43.2), -43.2, 2.1);
  // arrière-cour noire derrière la herse
  f.couche = C.pierre; f.teinte = .2; f.at(0, 3, -51.9, 0, 0, 0, 1, () => panneau(f, 8.4, 9, 1.2));
  return f;
}
/** Vasque sur fût de bronze. Hauteur h jusqu'à la flamme. */
function coupe(f: Forge, x: number, y: number, z: number, h: number) { f.at(x, y, z, 0, f.r() * 3, 0, 1, () => { f.couche = C.pierre; f.teinte = .8; f.at(0, .16, 0, 0, 0, 0, 1, () => f.bloc(.78, .34, .78, .06, .04)); f.couche = C.bronze; f.teinte = .9;
  f.fut([{y: .3, rx: .2, rz: .2}, {y: .42, rx: .11, rz: .11}, {y: h * .5, rx: .075, rz: .075}, {y: h * .55, rx: .13, rz: .13}, {y: h * .6, rx: .07, rz: .07}, {y: h - .28, rx: .09, rz: .09}, {y: h - .16, rx: .3, rz: .3}, {y: h + .02, rx: .42, rz: .42}, {y: h + .02, rx: .36, rz: .36}, {y: h - .1, rx: .22, rz: .22}, {y: h - .12, rx: .01, rz: .01}], 12);
  for (let i = 0; i < 3; i++) f.at(0, h - .1, 0, 0, i * 2.09, 0, 1, () => f.at(.42, .1, 0, 0, 0, -.25, 1, () => f.fut([{y: -.1, rx: .035, rz: .035}, {y: .16, rx: .03, rz: .03}, {y: .3, rx: .004, rz: .004}], 5))); }); }
export function herse() {
  const f = new Forge(33); f.couche = C.fer;
  const cy = 7.55, R = 3.6; for (let i = -7; i <= 7; i++) { const x = i * .45, t = Math.sqrt(R * R - x * x), y0 = 3.98 + (i % 2 ? .02 : .1), y1 = cy + t; f.teinte = .8 + f.r() * .3; f.at(x, (y0 + y1) / 2 + .15, 0, 0, 0, 0, 1, () => f.bloc(.11, y1 - y0 - .3, .11, .025)); f.at(x, y0 + .3, 0, PI, 0, 0, 1, () => f.fut([{y: 0, rx: .085, rz: .085, n: 4}, {y: .3, rx: .004, rz: .004}], 4, {flat: true})); }
  for (let k = 0; k < 5; k++) { const y = 4.9 + k * 1.2, w = 2 * Math.sqrt(Math.max(.1, R * R - (y - cy) ** 2)); f.teinte = .9; f.at(0, y, .02, 0, 0, 0, 1, () => f.bloc(w, .15, .17, .03)); for (let i = -7; i <= 7; i++) if (Math.abs(i * .45) < w / 2 - .1) f.at(i * .45, y, .11, PI / 2, 0, 0, 1, () => f.fut([{y: 0, rx: .055, rz: .055}, {y: .05, rx: .01, rz: .01}], 6)); }
  // sceau au centre : l'anneau brisé en bronze, un tiers manque
  f.couche = C.gravure; f.teinte = 1.05; f.at(0, 7.3, .2, 0, 0, 0, 1, () => { f.anneau(1.02, .3, .16, 1.25, .5 + 2 * PI, 40, {bevel: .05}); f.anneau(.52, .1, .12, 2.4, 1.3 + 2 * PI, 28, {bevel: .03}); });
  return f;
}

/* ------------------------------------------------------------ clocher : vrillé, penché sur la route */
/** Sous 5 m rien ne bouge (collisions) ; au-dessus la tour penche vers la route et tourne sur elle-même. */
export function devers(p: T.Vector3) {
  const h = Math.max(0, p.y - 5.5), a = h * h * .00062, cx = -17, cz = -20, dx = p.x - cx, dz = p.z - cz, c = Math.cos(a), s = Math.sin(a), e = 1 - Math.min(.3, h * .0085);
  p.x = cx + (dx * c - dz * s) * e + h ** 1.75 * .0145; p.z = cz + (dx * s + dz * c) * e + h ** 1.6 * .006; p.y -= h * h * .0011 * (dx * .12);
}
export const CLOCHE: V3 = (() => { const p = new T.Vector3(-17, 22.6, -20); devers(p); return p.toArray() as V3; })();
export function clocher() {
  const f = new Forge(44), Y = .4, W = 6.9, D = 9, X = -17, Z = -20, HB = 17.5; f.deform = devers;
  const cote = (k: number, fn: (w: number) => void, y = Y) => { const a = k * PI / 2, w = k % 2 ? D : W, d = (k % 2 ? W : D) / 2; f.at(X + Math.sin(a) * d, y, Z + Math.cos(a) * d, 0, a, 0, 1, () => fn(w)); };
  // fût : appareil plein, percé d'une arche au sud (accès existant), grandes lésènes
  f.couche = C.appareil; f.teinte = .8;
  for (let k = 1; k < 4; k++) cote(k, w => panneau(f, w, HB, .85));
  cote(0, w => { const a = 1.75, ha = 3.1; for (const s of [-1, 1]) f.at(s * (w / 4 + a / 2), 0, 0, 0, 0, 0, 1, () => panneau(f, w / 2 - a, ha, .6)); f.at(0, ha + 1.7, 0, 0, 0, 0, 1, () => panneau(f, w, HB - ha - 1.7, .85));
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const t0 = i / 9 * PI / 2, t1 = (i + 1) / 9 * PI / 2, P = (t: number): V3 => [s * Math.cos(t) * a, ha + Math.sin(t) * 1.7, 0], Q = (t: number): V3 => [s * lerp(w / 2, 0, smooth(.5, 1.57, t)), ha + 1.7 * smooth(0, .8, t), 0]; f.vers([P(t0), Q(t0), Q(t1), P(t1)], [0, 0, 1]); } });
  f.couche = C.pierre; cote(0, () => { for (let i = 0; i < 13; i++) { const t = (i + .5) / 13 * PI; f.teinte = .8 + f.r() * .3; f.at(Math.cos(t) * 1.98, 3.1 + Math.sin(t) * 1.92, .1, 0, 0, t - PI / 2, 1, () => f.bloc(.5, .52, .7, .06, .03)); } for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { f.teinte = .75 + f.r() * .25; f.at(s * 2, .26 + i * .52, .1, 0, 0, 0, 1, () => f.bloc(.55 + (i % 2) * .16, .5, .7, .06, .03)); }
    f.couche = C.frise; f.teinte = 1; for (let i = 0; i < 5; i++) f.at(-2.3 + i * 1.15, 6.2, .12, 0, 0, 0, 1, () => f.bloc(1.12, .7, .34, .05, .02)); f.couche = C.pierre; });
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) f.at(X + sx * W / 2, Y, Z + sz * D / 2, 0, 0, 0, 1, () => { chainage(f, HB, .85, .62); for (let k = 0; k < 2; k++) { f.at(sx * .42, 0, sz * .42, 0, sx * sz > 0 ? PI / 4 : -PI / 4, 0, 1, () => { for (let y = 0; y < 7.5 - k * 2.6; y += .62) { f.teinte = .7 + f.r() * .25; f.at(0, y + .31, 0, 0, 0, 0, 1, () => f.bloc(1.1, .6, 2.1 - y * .17 - k * .2, .06, .03)); } }); } });
  // cordons, fenêtres aveugles hautes et étroites
  for (const y of [7.6, 12.8, 17.6]) for (let k = 0; k < 4; k++) cote(k, w => { const n = Math.round(w / 1.15); for (let i = 0; i < n; i++) { f.teinte = .85 + f.r() * .2; f.at(-w / 2 + (i + .5) * w / n, y - Y, .12, 0, 0, 0, 1, () => f.bloc(w / n - .02, .34, .6, .07, .02)); } });
  for (const k of [0, 1, 3]) cote(k, w => { for (const x of w > 8 ? [-2.1, 2.1] : [0]) { f.teinte = .1; f.at(x, 10, .02, 0, 0, 0, 1, () => f.bloc(.72, 3.4, .1, .02)); f.teinte = .95; for (const s of [-1, 1]) f.at(x + s * .55, 10, .1, 0, 0, 0, 1, () => f.bloc(.32, 3.7, .4, .07, .02)); for (let i = 0; i < 5; i++) { const t = (i + .5) / 5 * PI; f.at(x + Math.cos(t) * .55, 11.8 + Math.sin(t) * .55, .1, 0, 0, t - PI / 2, 1, () => f.bloc(.4, .32, .42, .05, .02)); } } });
  // beffroi : quatre piles d'angle, baies ouvertes, abat-son arrachés
  const yB = Y + HB + .1, hB = 6.6;
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) f.at(X + sx * (W / 2 - .7), yB, Z + sz * (D / 2 - .8), 0, 0, 0, 1, () => { for (let i = 0; i < 10; i++) { f.teinte = .72 + f.r() * .25; f.at(0, .33 + i * .66, 0, 0, 0, 0, 1, () => f.bloc(1.55 + (i % 2) * .12, .64, 1.75 - (i % 2) * .1, .08, .04)); } });
  for (let k = 0; k < 4; k++) cote(k, w => { const a = w / 2 - 1.5; for (let i = 0; i < 11; i++) { const t = (i + .5) / 11 * PI; f.teinte = .8 + f.r() * .25; f.at(Math.cos(t) * a, 4.6 + Math.sin(t) * 1.75, -.35, 0, 0, Math.atan2(Math.sin(t) * a, Math.cos(t) * 1.75) - PI / 2, 1, () => f.bloc(a * .34, .6, .8, .07, .03)); }
    f.couche = C.bois; f.teinte = .8; for (let i = 0; i < 4; i++) if ((i + k) % 3) f.at((f.r() - .5) * .2, .7 + i * .62, -.5, .55, 0, (f.r() - .5) * .16, 1, () => f.bloc(a * 2, .07, .5, .015, .03)); f.couche = C.pierre; }, yB);
  for (let k = 0; k < 4; k++) cote(k, w => { const n = Math.round(w / 1.2); for (let i = 0; i < n; i++) { f.teinte = .8 + f.r() * .2; f.at(-w / 2 + (i + .5) * w / n, hB + .22, 0, 0, 0, 0, 1, () => f.bloc(w / n - .02, .5, 1.1, .08, .03)); } }, yB);
  f.couche = C.bois; f.teinte = .9; f.at(X, yB + hB - .5, Z, 0, 0, 0, 1, () => f.bloc(W - .6, .5, .5, .05)); // mouton de la cloche
  // flèche : quatre pans trop longs, qui se courbe
  f.couche = C.ardoise; f.teinte = .9; const yS = yB + hB + .45;
  f.at(X, yS, Z, 0, 0, 0, 1, () => f.fut([{y: 0, rx: W / 2 + .45, rz: D / 2 + .45, n: 12}, {y: 1.1, rx: W / 2 - .55, rz: D / 2 - 1, n: 10}, {y: 5, rx: 2, rz: 2.3, n: 8}, {y: 11, rx: 1.05, rz: 1.1, n: 6, cx: .2}, {y: 16, rx: .4, rz: .4, n: 4, cx: .75}, {y: 19, rx: .05, rz: .05, cx: 1.35}], 32, {sub: 4}));
  f.couche = C.gravure; f.at(X + 1.4, yS + 19.9, Z, 0, .3, 0, 1, () => f.anneau(.85, .13, .13, 1.3, .3 + 2 * PI, 28)); // girouette : l'anneau brisé
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) f.at(X + sx * (W / 2 - .1), yS - .1, Z + sz * (D / 2 - .1), 0, 0, 0, 1, () => { f.couche = C.pierre; f.teinte = .95; f.bloc(1, .9, 1, .1); f.couche = C.ardoise; f.fut([{y: .4, rx: .58, rz: .58, n: 8}, {y: 1.6, rx: .3, rz: .3, n: 6}, {y: 3.4, rx: .02, rz: .02}], 12, {sub: 2}); });
  // intérieur noir du rez-de-chaussée, chaînes de la cloche qui descendent
  f.couche = C.fer; f.teinte = .8; for (const x of [-.6, .7]) f.at(X + x, 0, Z + x * .4, 0, 0, 0, 1, () => { for (let y = 2.6; y < 5.6; y += .2) f.at(0, y, 0, 0, y * 7.85, 0, 1, () => f.anneau(.075, .03, .03, 0, 2 * PI, 8, {bevel: .008})); });
  f.deform = null; return f;
}
export function cloche() { // pivot : l'axe du mouton
  const f = new Forge(55); f.couche = C.gravure; f.teinte = 1;
  const p = [{y: -4.05, rx: 1.86, rz: 1.86}, {y: -3.86, rx: 1.8, rz: 1.8}, {y: -3.4, rx: 1.52, rz: 1.52}, {y: -2.5, rx: 1.24, rz: 1.24}, {y: -1.5, rx: 1.08, rz: 1.08}, {y: -.95, rx: .94, rz: .94}, {y: -.62, rx: .55, rz: .55}, {y: -.52, rx: .02, rz: .02}];
  f.fut(p, 36, {sub: 2, mod: a => (Math.abs(Math.atan2(Math.sin(a - 1.2), Math.cos(a - 1.2))) < .05 ? .965 : 1)}); f.teinte = .35; f.fut(p.map(s => ({...s, rx: s.rx * .9, rz: s.rz * .9, y: s.y - .02})).reverse(), 28, {sub: 1});
  f.couche = C.bronze; f.teinte = 1; for (const y of [-3.62, -2.0, -1.2]) { const r = y < -3 ? 1.66 : y < -1.5 ? 1.16 : 1.03; f.at(0, y, 0, PI / 2, 0, 0, 1, () => f.anneau(r, .12, .12, 0, 2 * PI, 40)); }
  f.couche = C.fer; for (const x of [-.3, .3]) f.at(x, -.35, 0, 0, 0, 0, 1, () => f.bloc(.16, .8, .3, .04)); f.at(.2, -3.4, .1, 0, 0, .06, 1, () => { f.fut([{y: 2.2, rx: .07, rz: .07}, {y: -.2, rx: .09, rz: .09}, {y: -.5, rx: .28, rz: .28}, {y: -.85, rx: .24, rz: .24}, {y: -1.1, rx: .05, rz: .05}], 10); });
  return f;
}

/* ------------------------------------------------------------ route, bornes, priants, foyer */
export const BORNES: [number, number, number, number][] = [[-3.4, -12, .05, 1.15], [3.1, -21, -.08, 1], [3.7, -9.5, .1, 1.3], [-3.5, -27.5, .13, 1.05], [-3.75, -39.2, -.05, 1.25], [4.4, -33.6, .22, .9]];
function borne(f: Forge, x: number, z: number, rz: number, s: number) {
  f.at(x, sol(x, z) - .05, z, (f.r() - .5) * .08, -x * .06, rz, s, () => { const r = f.r; f.couche = C.pierre; f.teinte = .8; f.at(0, .13, 0, 0, 0, 0, 1, () => f.bloc(.78, .3, .64, .07, .04)); f.at(0, .34, 0, 0, 0, 0, 1, () => f.bloc(.6, .16, .5, .05, .02));
    f.couche = C.frise; f.teinte = 1; f.at(0, .98, 0, 0, 0, 0, 1, () => f.fut([{y: -.58, rx: .25, rz: .17, n: 7}, {y: -.1, rx: .22, rz: .15, n: 7}, {y: .3, rx: .19, rz: .14, n: 7}, {y: .38, rx: .23, rz: .17, n: 7}, {y: .46, rx: .2, rz: .15, n: 7}, {y: .46, rx: .01, rz: .01, n: 7}], 20, {flat: false}));
    const g = .4 + r() * 1.6; f.couche = C.pierre; f.teinte = 1.05; f.at(0, 1.78, 0, 0, 0, 0, 1, () => f.anneau(.34, .13, .16, g + .75, g + 2 * PI, 26, {ondule: a => Math.sin(a * 5) * .008}));
    f.couche = C.bronze; f.at(0, 1.78, .09, 0, 0, 0, 1, () => f.anneau(.34, .05, .03, g + .8, g - .05 + 2 * PI, 26));
  });
}
/** Mort agenouillé, drapé de cendre, tourné vers la porte. */
function priant(f: Forge, x: number, z: number, o: {s?: number; penche?: number; variante: number; tourne?: number}) {
  const yaw = Math.atan2(0 - x, -(-46 - z)) + (o.tourne ?? 0), v = o.variante, seed = f.r() * 9;
  f.at(x, sol(x, z) - .06, z, 0, -yaw, 0, o.s ?? 1, () => { const pen = o.penche ?? .3, pli = (a: number, t: number) => 1 + (.05 + .09 * (1 - t)) * Math.sin(a * 9 + seed + t * 2) * (1 - t * .7) + .03 * Math.sin(a * 17 + seed * 3);
    f.couche = C.etoffe; f.teinte = 1.9; // face = -z
    f.fut([{y: 0, rx: .4, rz: .56, cz: .12, n: 2.4}, {y: .16, rx: .36, rz: .5, cz: .1, n: 2.3}, {y: .42, rx: .29, rz: .34, cz: .1}, {y: .72, rx: .25, rz: .22, cz: .02 - pen * .15}, {y: .98, rx: .28, rz: .2, cz: -.05 - pen * .4}, {y: 1.12, rx: .2, rz: .17, cz: -.09 - pen * .52}, {y: 1.2, rx: .1, rz: .11, cz: -.12 - pen * .6}], 26, {sub: 2, mod: pli});
    f.at(0, 1.2 - pen * .1, -.14 - pen * .66, -.35 - pen, 0, v === 1 ? .16 : 0, 1, () => { f.fut([{y: -.08, rx: .15, rz: .15, cz: .02}, {y: .05, rx: .15, rz: .17}, {y: .18, rx: .125, rz: .16, cz: .02}, {y: .28, rx: .05, rz: .08, cz: .05}, {y: .31, rx: .004, rz: .004, cz: .06}], 16, {sub: 2}); f.teinte = .12; f.at(0, .05, -.15, .1, 0, 0, 1, () => f.fut([{y: -.09, rx: .06, rz: .03}, {y: 0, rx: .085, rz: .045}, {y: .1, rx: .03, rz: .02}], 10, {caps: true})); });
    f.teinte = 1.4; for (const s of [-1, 1]) { const m: V3 = v === 2 && s > 0 ? [.42, .5, -.5] : [s * .05, .78, -.42 - pen * .35]; f.tube([[s * .24, 1.02, -.06 - pen * .38], [s * .32, .78, -.16 - pen * .2], m], t => .085 - t * .03, 7); }
    if (v !== 2) { f.couche = C.bronze; f.teinte = 1; f.at(0, .8, -.5 - pen * .35, .3, 0, .4, 1, () => f.anneau(.13, .035, .035, .9, 2 * PI, 16)); } else { f.couche = C.bois; f.teinte = 1; f.at(.42, .68, -.52, .05, 0, -.08, 1, () => f.fut([{y: -.68, rx: .025, rz: .025}, {y: .9, rx: .022, rz: .022}], 6)); }
  });
}
export const PRIANTS: [number, number, number, number][] = [[-4.6, -14.2, 0, .3], [-5.7, -16.1, 1, .55], [4.9, -13.4, 2, .2], [6.5, -17.6, 0, .6], [-5, -23.6, 2, .45], [5.1, -25.2, 1, .25], [6.4, -26.4, 0, .5], [-4.9, -31.6, 1, .62], [5.4, -37.3, 0, .35], [-5.8, -36.6, 0, .5], [-6.9, -35.1, 2, .3], [-10.6, -17.4, 0, .4], [-12, -14.6, 1, .5]];
export function route() {
  const f = new Forge(66), r = f.r; f.couche = C.dalle;
  for (let z = -1.5; z > -46; ) { const d = .62 + r() * .4, c = .37 * Math.sin(z * .61) + .14 * Math.sin(z * 1.41); let x = c - 2.05 - r() * .3;
    while (x < c + 2) { const w = .62 + r() * .75, xc = x + w / 2, bord = Math.abs(xc - c) > 1.55, foy = Math.hypot(xc, z + 35) < 1.75; if (!foy && r() > (bord ? .5 : .1)) { f.teinte = .72 + r() * .42; f.at(xc, sol(xc, z - d / 2) - .045 + r() * .045, z - d / 2, .1 * 0 + (r() - .5) * .05 + .1, (r() - .5) * .09, (r() - .5) * .05, 1, () => f.bloc(w - .05, .2, d - .05, .045, .07, {dessous: false})); } x += w; } z -= d; }
  // bordures : pierres levées irrégulières, jamais trois identiques
  f.couche = C.pierre; for (const s of [-1, 1]) for (let z = -8; z > -41; z -= 1 + r() * 2.2) { if (Math.abs(z + 15) < 1.6 && s < 0) continue; const c = .37 * Math.sin(z * .61), x = c + s * (2.45 + r() * .3), k = .2 + r() * .28; f.teinte = .65 + r() * .3; f.at(x, sol(x, z) + k * .3, z, (r() - .5) * .3, r() * 3, (r() - .5) * .35, 1, () => f.bloc(k * 1.5, k * 1.5, k * 1.3, .06, .1)); }
  for (const b of BORNES) borne(f, ...b);
  for (const [x, z, v, p] of PRIANTS) priant(f, x, z, {variante: v, penche: p, s: .95 + r() * .14, tourne: (r() - .5) * .16});
  // foyer du seuil : seul refuge, donc seule chaleur. Margelle en anneau brisé.
  const y = sol(0, -35); f.at(0, y, -35, 0, 0, 0, 1, () => { f.couche = C.pierre; for (let i = 0; i < 13; i++) { if (i === 3) continue; const a = i / 13 * 2 * PI + .2; f.teinte = .75 + r() * .3; f.at(Math.cos(a) * .86, .1, Math.sin(a) * .86, 0, -a, (r() - .5) * .1, 1, () => f.bloc(.34, .3, .39, .05, .04)); }
    f.couche = C.bois; for (let i = 0; i < 6; i++) f.at(0, .15, 0, 0, i * 1.05, 0, 1, () => f.at(.24, .1, 0, 0, 0, .72, 1, () => { f.teinte = .5; f.fut([{y: -.34, rx: .055, rz: .055}, {y: .32, rx: .045, rz: .045}], 6, {caps: true}); }));
    f.couche = C.fer; f.teinte = 1; for (let i = 0; i < 3; i++) { const a = i * 2.09 + .5; f.tube([[Math.cos(a) * .72, .05, Math.sin(a) * .72], [Math.cos(a) * .4, .9, Math.sin(a) * .4], [0, 1.5, 0]], () => .022, 5); } f.at(0, 1.02, 0, 0, 0, 0, 1, () => f.fut([{y: -.18, rx: .06, rz: .06}, {y: -.12, rx: .17, rz: .17}, {y: .06, rx: .19, rz: .19}, {y: .06, rx: .16, rz: .16}, {y: -.08, rx: .13, rz: .13}], 12)); f.tube([[0, 1.5, 0], [.01, 1.3, 0], [0, 1.08, 0]], () => .012, 4); });
  // cloche tombée et arche ruinée au premier plan à droite : cadre sombre
  f.at(7.4, sol(7.4, -10.4) - .1, -10.4, 0, -.5, 0, 1, () => { f.couche = C.pierre; assises(f, 1.5, 5.4, 1.2, .6, .95, {saillie: .12}); f.at(0, 0, -1.2, 0, PI, 0, 1, () => assises(f, 1.5, 5.4, .3, .6, .95, {saillie: .1})); for (let i = 0; i < 6; i++) { const t = i / 11 * PI; f.teinte = .7 + r() * .25; f.at(-1.9 + Math.cos(t) * 1.95, 5.3 + Math.sin(t) * 2.1, -.35, 0, 0, t - PI / 2, 1, () => f.bloc(.66, .75, 1.2, .08, .06)); } });
  for (let i = 0; i < 26; i++) { const x = 4.2 + r() * 5, z = -8.4 - r() * 4, k = .15 + r() * r() * .6; f.teinte = .65 + r() * .25; f.at(x, sol(x, z) + k * .2, z, r(), r() * 3, r(), 1, () => f.bloc(k * 1.4, k, k, .05, .08)); }
  return f;
}

/* ------------------------------------------------------------ bois mort, rochers, murets */
function arbre(f: Forge, x: number, z: number, h: number, pen: number, vers: number, seed: number) {
  const r = rng(seed); f.couche = C.bois; f.teinte = .7; const base = new T.Vector3(x, sol(x, z) - .2, z);
  const br = (p: T.Vector3, d: T.Vector3, L: number, R: number, n: number) => { const pts: V3[] = [p.toArray() as V3], q = p.clone(), dd = d.clone(); const seg = n > 2 ? 5 : 3;
    for (let i = 0; i < seg; i++) { dd.x += (r() - .5) * .5 + Math.cos(vers) * pen * .12; dd.z += (r() - .5) * .5 + Math.sin(vers) * pen * .12; dd.y += (r() - .42) * .3; dd.normalize(); q.addScaledVector(dd, L / seg); pts.push(q.toArray() as V3);
      if (n > 0 && i >= (n > 3 ? 1 : 0) && r() < (n > 3 ? .95 : n > 2 ? .8 : .5)) { const a = r() * 6.28, nd = dd.clone().multiplyScalar(.55).add(new T.Vector3(Math.cos(a), .25 + r() * .5, Math.sin(a)).multiplyScalar(.8)).normalize(); br(q, nd, L * (.42 + r() * .25), R * (.42 + r() * .14) * (1 - i / seg * .4), n - 1); } }
    f.teinte = .55 + r() * .25; f.tube(pts, t => R * (1 - t * .72) * (n === 4 && t < .12 ? 1.8 - t * 6 : 1), n > 3 ? 9 : n > 2 ? 6 : n > 1 ? 4 : 3); };
  br(base, new T.Vector3(Math.cos(vers) * pen, 1, Math.sin(vers) * pen).normalize(), h * .62, h * .045, 4);
}
export function bois() {
  const f = new Forge(77), r = f.r;
  // deux arbres-cadres au premier plan, puis des silhouettes de plus en plus lointaines
  arbre(f, -6.4, -9.4, 9.5, .22, -.5, 5); arbre(f, 9.8, -14.5, 8, .3, 3.5, 12);
  ([[-9.5, -28, 7.5, .3, 0, 23], [13.5, -24, 9, .25, 2.9, 31], [-24, -30, 10, .15, .4, 47], [19, -34, 8.5, .3, 3.3, 52], [-12.5, -36.5, 6.5, .35, -.4, 61], [-25, -13, 9.5, .2, .2, 74], [24, -17, 10, .2, 3, 88], [16, -7, 8, .2, 2.7, 97]] as const).forEach(a => arbre(f, ...a));
  f.couche = C.pierre; for (let i = 0; i < 34; i++) { const s = r() < .5 ? -1 : 1, z = -4 - r() * 44; let x = s * (8 + r() * 24); if (Math.abs(x + 17) < 6 && Math.abs(z + 19) < 7 || (Math.abs(x) < 15 && z < -40)) continue; const k = .5 + r() * r() * 2.4; while (LIBRES.some(([a, b]) => Math.hypot(x - a, z - b) < k * 1.25 + 1.1)) x += s * 1.5; f.teinte = .7 + r() * .3; f.at(x, sol(x, z) + k * .12, z, r() * .4, r() * 6, r() * .4, 1, () => f.rocher(k, k * (.5 + r() * .5), k * (.7 + r() * .5), k > 1.4 ? 2 : 1)); }
  // murets et falaises qui ferment le tableau
  for (const s of [-1, 1]) { for (let i = 0; i < 9; i++) { const x = s * (15.5 + i * 2.1), z = -47 + i * .7 + r(); f.teinte = .62 + r() * .2; f.at(x, sol(x, z) + 1.2 - i * .05, z, r() * .3, r() * 6, r() * .2, 1, () => f.rocher(2.2 + r(), 4.6 - i * .3 + r() * 2.4, 2.4, 2, .34)); }
    for (let i = 0; i < 12; i++) { const z = 2 - i * 4.4, x = s * (36 + r() * 3); f.teinte = .6 + r() * .2; f.at(x, sol(s * 30, z) + 2, z, r() * .2, r() * 6, 0, 1, () => f.rocher(3.4, 4 + r() * 4, 3.6, 2, .34)); } }
  return f;
}
/* ------------------------------------------------------------ horizon : le grand anneau (l'anomalie) et les crêtes */
export function horizon() {
  const f = new Forge(88), r = f.r; f.couche = C.pierre;
  // R = 74 m à 230 m : couronne la porte. La brèche laisse passer l'astre. Les morceaux manquants n'ont jamais touché terre.
  f.at(-14, 80, -236, 0, .1, 0, 1, () => { const g0 = .74, g1 = 1.36; f.teinte = 1.15; f.anneau(74, 13, 15, g1, g0 + 2 * PI, 150, {bevel: 2.4, ondule: a => Math.sin(a * 7) * .5 + Math.sin(a * 23) * .35 + Math.sin(a * 51) * .25, flat: true});
    f.teinte = .6; f.at(0, 0, 7.4, 0, 0, 0, 1, () => { f.anneau(76.6, 1.6, 1.4, g1 + .03, g0 - .03 + 2 * PI, 120, {flat: true}); f.anneau(70.6, 1.2, 1.4, g1 + .03, g0 - .03 + 2 * PI, 120, {flat: true}); });
    f.teinte = 1.15; for (let i = 0; i < 7; i++) { const a = lerp(g0 + .07, g1 - .06, i / 6), R = 74 + Math.sin(i * 2.1) * 4 + i * .9, k = .9 + Math.abs(i - 3) * .7 + r() * .6; f.at(Math.cos(a) * R, Math.sin(a) * R, (r() - .5) * 14, r() * 2, r() * 2, a, 1, () => f.rocher(k * 1.3, k, k * .9, 1, .4)); } });
  // crêtes en plans successifs
  for (const [d, h, w, s, t] of [[95, 17, 150, 3, .7], [150, 34, 240, 8, .85], [215, 40, 330, 15, 1]] as const) { f.teinte = t; const N = 64; f.grille(N, 3, (u, v) => { const x = (u - .5) * w, crete = h * (.32 + .42 * Math.abs(Math.sin(u * 7.3 + s)) + .2 * Math.abs(Math.sin(u * 19 + s * 2)) + .1 * Math.sin(u * 47 + s)) * (.45 + .75 * Math.abs(u - .5) * 2) ; return [x, -14 + v * (crete + 14), -46 - d - v * 8 + Math.abs(u - .5) ** 2 * d * 1.1]; }, {uv: [w / 22, h / 14], flat: true}); }
  return f;
}
