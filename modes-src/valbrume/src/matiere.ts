/**
 * Matières du seuil : 13 textures peintes par le code (albédo + relief), rangées dans deux DataArrayTexture.
 * Tout le décor statique partage UN matériau, donc un appel de rendu par morceau. Les lumières fixes (braise, serment)
 * et l'occlusion sont cuites dans l'attribut `_bake` = (occlusion, chaud, froid, teinte).
 */
import * as T from 'three';
import {AMBIANCE as A} from './ambiance.ts';

export const COUCHE = {pierre: 0, appareil: 1, dalle: 2, terre: 3, prairie: 4, bois: 5, ardoise: 6, bronze: 7, fer: 8, etoffe: 9, maille: 10, frise: 11, gravure: 12} as const;
const NB = 13;

/* ------------------------------------------------------------------ bruit tuilable */
const H = (x: number, y: number, s: number) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const mod = (a: number, n: number) => ((a % n) + n) % n;
/** x,y ∈ [0,1) ; p = période (cellules). */
function vn(x: number, y: number, p: number, s: number, q = p) { x *= p; y *= q; const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  const a = H(mod(i, p), mod(j, q), s), b = H(mod(i + 1, p), mod(j, q), s), c = H(mod(i, p), mod(j + 1, q), s), d = H(mod(i + 1, p), mod(j + 1, q), s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
const fbm = (x: number, y: number, p: number, s: number, o = 4) => { let t = 0, a = .5, n = 0; for (let k = 0; k < o; k++) { t += vn(x, y, p << k, s + k) * a; n += a; a *= .5; } return t / n; };
/** Voronoï tuilable : [distance au bord, identifiant]. */
function voro(x: number, y: number, p: number, s: number, jit = .8): [number, number] { x *= p; y *= p; const i = Math.floor(x), j = Math.floor(y); let d1 = 9, d2 = 9, id = 0;
  for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const ci = mod(i + a, p), cj = mod(j + b, p), dx = i + a + .5 + (H(ci, cj, s) - .5) * jit - x, dy = j + b + .5 + (H(ci, cj, s + 1) - .5) * jit - y, d = Math.hypot(dx, dy); if (d < d1) { d2 = d1; d1 = d; id = H(ci, cj, s + 2); } else if (d < d2) d2 = d; }
  return [d2 - d1, id]; }
const cl = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ss = (a: number, b: number, x: number) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const D = (x: number, c: number) => { const d = Math.abs(x - c); return Math.min(d, 1 - d); };

/** Un texel : h relief 0–1, v valeur 0–1 (index dans la rampe), r rugosité, m métal, k 0–1 mélange vers la seconde rampe. */
type Texel = [h: number, v: number, r: number, m: number, k: number];
type Matiere = {a: string[]; b?: string[]; relief: number; f: (x: number, y: number) => Texel};
const pierre = (x: number, y: number, s: number): Texel => { const n = fbm(x, y, 5, s, 5), g = fbm(x, y, 40, s + 9, 2), e = ss(.56, .75, fbm(x, y, 9, s + 20, 4)), li = ss(.6, .74, fbm(x, y, 6, s + 31, 4)); return [n * .6 + g * .16 - e * .22, .26 + n * .5 + (g - .5) * .34 - e * .12, .9 - n * .12, 0, li * .8]; };
/** Anneau brisé gravé : distance au motif. */
const motif = (x: number, y: number, R: number, w: number) => { const r = Math.hypot(x, y), a = Math.atan2(y, x), gap = Math.abs(Math.atan2(Math.sin(a - .8), Math.cos(a - .8))) < .42; return !gap && Math.abs(r - R) < w ? 1 : 0; };
const M: Matiere[] = [
  // 0 pierre : gris-bleu, lichen ocre pâle
  {a: ['#25262e', '#3d3f4a', '#5b5e68', '#7c7f87', '#a09f9f', '#c4bfb3'], b: ['#3b3d33', '#5b5c44', '#7f7d58', '#a19c70'], relief: 2.6, f: (x, y) => pierre(x, y, 11)},
  // 1 appareil : assises irrégulières, joints creusés
  {a: ['#1f2029', '#363843', '#54555f', '#73747b', '#959390', '#b9b2a4'], b: ['#33372f', '#4f5340', '#6f7053', '#8e8b66'], relief: 4.2, f: (x, y) => {
    const rows = 5, Y = y * rows, j = Math.floor(Y), off = H(j, 3, 5), n = 2 + (H(j, 8, 5) > .5 ? 1 : 0), X = mod(x + off, 1) * n, i = Math.floor(X), wob = (fbm(x, y, 12, 40, 2) - .5) * .06;
    const dx = Math.min(X - i, 1 - X + i) / n, dy = Math.min(Y - j, 1 - Y + j) / rows, d = Math.min(dx, dy) + wob * .35, e = ss(.006, .024, d), id = H(i, j, 77), p = pierre(x, y, 50);
    return [e * (.62 + id * .2) + p[0] * .22 * e, (p[1] * .85 + (id - .5) * .3) * (.4 + .6 * e) + .04, .94, 0, cl(p[4] * .8 + (1 - e) * .45)]; }},
  // 2 dalles
  {a: ['#1d1d24', '#33343d', '#4c4d55', '#67676c', '#84817e', '#9f988c'], b: ['#363525', '#54523a', '#736e4c'], relief: 2.4, f: (x, y) => { const p = pierre(x, y, 90), us = fbm(x, y, 3, 95, 3), rai = ss(.02, 0, Math.abs(fbm(x, y, 4, 97, 4) - .5)); return [p[0] * .7 + us * .3 - rai * .35, p[1] * .7 + us * .42 - rai * .28, .84 - us * .24, 0, p[4] * .5]; }},
  // 3 terre cendreuse
  {a: ['#1f1d22', '#34303a', '#4c464c', '#69605f', '#8a7f78', '#aaa096'], relief: 3, f: (x, y) => { const n = fbm(x, y, 6, 130, 5), [d, id] = voro(x, y, 17, 134), c = id > .62 ? ss(.12, .5, d) : 0; return [n * .55 + c * .5, .16 + n * .48 + c * (.18 + id * .16), .96, 0, 0]; }},
  // 4 prairie : brins couchés cendre-olive
  {a: ['#1c211c', '#2f3628', '#474c34', '#626344', '#807d58', '#a19a70'], b: ['#3a3532', '#5b514b', '#7f7364'], relief: 3.4, f: (x, y) => { let h = 0; for (let k = 0; k < 3; k++) { const sx = x + (vn(x, y, 5, 160 + k) - .5) * .16; h = Math.max(h, vn(sx, y, 70, 150 + k, 11) * (.7 + .3 * vn(x, y, 9, 170 + k))); } const n = fbm(x, y, 4, 175, 4); return [h * .8 + n * .2, h * .74 + n * .36 - .26, .97, 0, ss(.55, .72, fbm(x, y, 5, 180, 4)) * .8]; }},
  // 5 bois
  {a: ['#17131a', '#2a2327', '#413634', '#5e4e45', '#7d6a5a', '#9a8773'], relief: 3, f: (x, y) => { const w = vn(x, y, 4, 200, 3) * .12, g = vn(x + w, y, 42, 201, 3), f = vn(x + w, y, 90, 202, 5), n = fbm(x, y, 6, 204, 3), c = ss(.8, .92, g); return [g * .5 + f * .3 - c * .4, .16 + g * .32 + f * .22 + n * .26 - c * .32, .9, 0, 0]; }},
  // 6 ardoise : écailles
  {a: ['#141a2c', '#232c45', '#364262', '#4e5c7f', '#6d7b9c', '#93a0b9'], b: ['#363a33', '#565844', '#7b795a'], relief: 4.4, f: (x, y) => { const r = 9, Y = y * r, j = Math.floor(Y), X = mod(x * 8 + (j & 1) * .5, 8), i = Math.floor(X), fx = X - i, fy = Y - j, id = H(i, j, 230), e = ss(0, .1, Math.min(fx, 1 - fx)) * ss(0, .1, fy - (fx - .5) ** 2 * .45), n = fbm(x, y, 14, 231, 3); return [e * (1 - fy) * .8 + e * .12 + id * .1, (.14 + id * .4 + n * .36) * (.35 + .65 * e) + (fy < .22 ? .1 : 0), .66 + n * .2, 0, ss(.62, .8, fbm(x, y, 5, 236, 3)) * .8]; }},
  // 7 bronze patiné : coulures vert-de-gris
  {a: ['#281c14', '#4c3622', '#7c5a35', '#ab7f48', '#d3a765', '#f2d596'], b: ['#26332e', '#40574e', '#65806f', '#94a890'], relief: 1.7, f: (x, y) => { const n = fbm(x, y, 6, 260, 4), co = fbm(x, y, 9, 262, 3) * .5 + vn(x, y, 24, 263, 3) * .5, k = ss(.56, .72, co * .6 + n * .45), s = vn(x, y, 60, 265), ch = s > .9 ? 1 : 0; return [n * .5 + k * .25 - ch * .3, .24 + n * .5 + (s - .5) * .16 + ch * .18, .34 + k * .42 + n * .12, 1 - k * .75, k]; }},
  // 8 fer noir martelé
  {a: ['#0f1116', '#1d2129', '#30363f', '#484f59', '#69717b', '#959ca3'], b: ['#2b1d1a', '#4a3129', '#6d4a39'], relief: 2, f: (x, y) => { const [d, id] = voro(x, y, 13, 290), n = fbm(x, y, 9, 292, 3); return [ss(0, .6, d) * .5 + n * .3, .2 + n * .42 + id * .14 + ss(0, .5, d) * .1, .5 + n * .26, .9, ss(.6, .74, fbm(x, y, 7, 296, 4)) * .8]; }},
  // 9 étoffe : trame usée, ourlets de cendre
  {a: ['#161618', '#262627', '#3a3937', '#53504b', '#736d62', '#9b9280'], b: ['#45403a', '#675e4f', '#8f8267'], relief: 1.9, f: (x, y) => { const w = (Math.sin(x * Math.PI * 2 * 64) * Math.sin(y * Math.PI * 2 * 64)) * .5 + .5, n = fbm(x, y, 5, 320, 4), f = vn(x, y, 26, 322, 3); return [w * .3 + n * .3 + f * .4, .14 + n * .44 + f * .24 + w * .1, .97, 0, ss(.6, .76, fbm(x, y, 8, 326, 4)) * .6]; }},
  // 10 maille : anneaux en quinconce
  {a: ['#0b0d12', '#191c23', '#2c3038', '#474c54', '#6c7178', '#9ba0a3'], relief: 3.6, f: (x, y) => { const p = 28, Y = y * p, j = Math.floor(Y), X = x * p + (j & 1) * .5, i = Math.floor(X), r = Math.hypot(X - i - .5, Y - j - .5), e = ss(.5, .38, r) * ss(.12, .26, r), n = fbm(x, y, 5, 350, 3); return [e, e * (.55 + n * .4) + .06, .5, .85 * e, 0]; }},
  // 11 frise : anneaux brisés et noms gravés
  {a: ['#23242d', '#3d3e4a', '#5d5f69', '#7f8189', '#a4a3a2', '#c9c3b6'], b: ['#33372f', '#54583f', '#7b7a57'], relief: 4, f: (x, y) => { const p = pierre(x, y, 11), cx = mod(x * 4, 1) - .5, row = Math.floor(y * 4), cy = mod(y * 4, 1) - .5; let g = 0;
    if (row % 2 === 0) g = motif(cx, cy, .3, .05); else if (Math.abs(cy) < .34) { const li = Math.floor((cy + .34) * 11.7), c = Math.floor(x * 84); g = H(c, row * 9 + li, 380) > .42 && mod(x * 84, 1) < .7 && mod((cy + .34) * 11.7, 1) < .62 ? .6 : 0; }
    const b = D(y * 2 % 1, 0) < .03 ? .5 : 0; return [p[0] * .4 + .5 - g * .5 + b * .3, p[1] - g * .3 + b * .12, .86, 0, p[4] * .7]; }},
  // 12 gravure d'armure : bronze, filets, rivets, motif
  {a: ['#2a1f17', '#523c26', '#86633a', '#b58a51', '#dcb473', '#f8e2ae'], b: ['#2c362c', '#48574a', '#6c7d69', '#9aa78c'], relief: 2.6, f: (x, y) => { const n = fbm(x, y, 7, 400, 4), k = ss(.62, .78, fbm(x, y, 9, 402, 3) * .5 + vn(x, y, 22, 403, 3) * .3 + n * .25), u = mod(x * 6, 1), v = mod(y * 6, 1), fil = Math.abs(v - .5) < .05 || Math.abs(v - .66) < .025 ? 1 : 0, rv = Math.hypot(u - .5, v - .12) < .1 ? 1 : 0, ch = H(Math.floor(x * 120), Math.floor(y * 120), 405) > .94 ? 1 : 0;
    return [n * .3 + .4 - fil * .4 + rv * .5, .28 + n * .44 - fil * .24 + rv * .26 + ch * .14, .3 + k * .44 + n * .12, 1 - k * .7, cl(k + fil * .35)]; }},
];

const lin = (hex: string) => { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
/** Peint les deux tableaux de textures. ~0,5 s sur un téléphone récent, une seule fois. */
export function peindreMatieres(N = 256) {
  const alb = new Uint8Array(N * N * 4 * NB), rel = new Uint8Array(N * N * 4 * NB), h = new Float32Array(N * N), BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  M.forEach((m, L) => {
    const ra = m.a.map(lin), rb = (m.b ?? m.a).map(lin), o = L * N * N * 4;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const [hh, v, r, me, k] = m.f(x / N, y / N), i = o + (y * N + x) * 4, d = (BAY[(x & 3) + (y & 3) * 4] / 16 - .47) * .55; h[y * N + x] = hh;
      // rampe quantifiée et tramée : le grain « pixel art » reste net de près
      const q = (R: number[][]) => R[cl(Math.floor(cl(v) * R.length + d * .55), 0, R.length - 1)], c = k > .5 + d * .5 ? q(rb) : q(ra);
      alb[i] = c[0]; alb[i + 1] = c[1]; alb[i + 2] = c[2]; alb[i + 3] = me * 255; rel[i + 2] = cl(r) * 255;
    }
    const at = (x: number, y: number) => h[mod(y, N) * N + mod(x, N)], s = m.relief * N / 256;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = o + (y * N + x) * 4; let nx = (at(x - 1, y) - at(x + 1, y)) * s, ny = (at(x, y - 1) - at(x, y + 1)) * s; const l = Math.hypot(nx, ny, 1); nx /= l; ny /= l;
      const moy = (at(x - 3, y) + at(x + 3, y) + at(x, y - 3) + at(x, y + 3)) / 4; rel[i] = nx * 127 + 128; rel[i + 1] = ny * 127 + 128; rel[i + 3] = cl(1 - (moy - at(x, y)) * 1.8) * 255; }
  });
  return {N, alb, rel};
}
export type Matieres = {albedo: T.DataArrayTexture; relief: T.DataArrayTexture; dispose: () => void};
export function creerTextures(N: number, aniso: number): Matieres {
  const p = peindreMatieres(N), mk = (d: Uint8Array<ArrayBuffer>, srgb: boolean) => { const t = new T.DataArrayTexture(d, N, N, NB); t.format = T.RGBAFormat; t.type = T.UnsignedByteType; t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.NearestFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; if (srgb) t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; return t; };
  const albedo = mk(p.alb, true), relief = mk(p.rel, false); return {albedo, relief, dispose() { albedo.dispose(); relief.dispose(); }};
}

/* ------------------------------------------------------------------ uniformes communs */
const col = (c: string) => new T.Color(c);
export const uniformes = () => ({
  uTemps: {value: 0}, uAstre: {value: new T.Vector3(...A.astre).normalize()}, uBrume: {value: col(A.brume.couleur)}, uBrumeAstre: {value: col(A.brume.astre)},
  uBrumeP: {value: new T.Vector4(A.brume.densite, A.brume.base, A.brume.hauteur, A.brume.plancher)},
  uChaud: {value: col(A.braise.couleur).multiplyScalar(A.braise.force)}, uFroid: {value: col(A.serment.couleur).multiplyScalar(A.serment.force)},
  uFeu: {value: 1}, uJure: {value: 1}, uFlash: {value: new T.Color(0, 0, 0)}, uCendre: {value: 0},
});
export type Uniformes = ReturnType<typeof uniformes>;
/** Brume en hauteur, plus dense au sol, éclairée du côté de l'astre. Remplace le chunk de brume de three. */
export const BRUME_GLSL = /* glsl */`
uniform vec3 uAstre; uniform vec3 uBrume; uniform vec3 uBrumeAstre; uniform vec4 uBrumeP;
vec3 seuilBrume(vec3 c, vec3 wp){ vec3 v = wp - cameraPosition; float d = length(v); vec3 k = v / max(d, 1e-3);
  float hm = .5 * (wp.y + cameraPosition.y) - uBrumeP.y, dens = uBrumeP.x * mix(uBrumeP.w, 1.0, exp(-max(hm, 0.0) / uBrumeP.z));
  float f = 1.0 - exp(-pow(d * dens, 1.35)); float s = pow(max(dot(k, uAstre), 0.0), 5.0), loin = smoothstep(140.0, 200.0, d); f = mix(f, .5 + .4 * exp(-max(wp.y, 0.0) / 30.0), loin);
  return mix(c, mix(uBrume, uBrumeAstre, s * (1.0 - loin * .75)) * (1.0 - loin * .22), f); }`;

type Opt = {terrain?: boolean; perso?: boolean; env?: T.Texture | null; couture?: number};
/** Matériau partagé : MeshStandardMaterial (lumières, ombres et skinning de three) dont seules les entrées changent. */
export function materiau(tex: Matieres, U: Uniformes, o: Opt = {}) {
  const m = new T.MeshStandardMaterial({color: '#ffffff', roughness: 1, metalness: 1, envMap: o.env ?? null, envMapIntensity: .75});
  m.fog = false;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, {tAlb: {value: tex.albedo}, tRel: {value: tex.relief}});
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 _bake; attribute float _layer; varying vec4 vBake; varying float vCouche; varying vec2 vTuile; varying vec3 vMonde; varying vec3 vRepos;`)
      .replace('#include <project_vertex>', `#include <project_vertex>
      vBake = _bake; vCouche = _layer; vTuile = (uv - .5) * 64.0; vRepos = position; vMonde = (modelMatrix * vec4(transformed, 1.0)).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      precision highp sampler2DArray; uniform sampler2DArray tAlb; uniform sampler2DArray tRel; uniform vec3 uChaud; uniform vec3 uFroid; uniform float uFeu; uniform float uJure; uniform float uTemps; uniform vec3 uFlash; uniform float uCendre;
      varying vec4 vBake; varying float vCouche; varying vec2 vTuile; varying vec3 vMonde; varying vec3 vRepos; ${BRUME_GLSL}
      vec4 gRel; float gMetal; float gBord = 0.0;
      float hc(vec3 p){ return fract(sin(dot(floor(p), vec3(12.9898, 78.233, 37.719))) * 43758.5453); }`)
      .replace('#include <map_fragment>', o.terrain ? /* glsl */`
        vec4 a1 = texture(tAlb, vec3(vTuile, 4.0)), a2 = texture(tAlb, vec3(vTuile * 1.13 + .37, 3.0)), r1 = texture(tRel, vec3(vTuile, 4.0)), r2 = texture(tRel, vec3(vTuile * 1.13 + .37, 3.0));
        float mt = smoothstep(.42, .58, vBake.w + (r2.a - r1.a) * .35 + (texture(tAlb, vec3(vTuile * .13, 0.0)).g - .3) * .5);
        vec4 tA = mix(a1, a2, mt); gRel = mix(r1, r2, mt); float macro = .72 + .75 * texture(tAlb, vec3(vTuile * .07 + .2, 0.0)).g;
        gMetal = 0.0; diffuseColor.rgb = tA.rgb * macro * gRel.a;` : /* glsl */`
        vec4 tA = texture(tAlb, vec3(vTuile, floor(vCouche + .5))); gRel = texture(tRel, vec3(vTuile, floor(vCouche + .5))); gMetal = tA.a; diffuseColor.rgb = tA.rgb * (vBake.w * 2.0) * gRel.a;
        ${o.perso ? `if (uCendre > 0.0) { float n = hc(vRepos * 34.0) * .55 + hc(vRepos * 9.0) * .25 + (1.0 - vRepos.y / 2.6) * .3; if (n < uCendre * 1.15) discard; gBord = 1.0 - smoothstep(0.0, .1, n - uCendre * 1.15); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.32, .33, .36), smoothstep(0.0, .5, uCendre)); }` : ''}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(gRel.b, .2, 1.0);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = gMetal;')
      .replace('#include <normal_fragment_maps>', /* glsl */`{ vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition); vec2 s0 = dFdx(vTuile), s1 = dFdy(vTuile);
        vec3 N = normal, q1p = cross(q1, N), q0p = cross(N, q0); vec3 tt = q1p * s0.x + q0p * s1.x, bb = q1p * s0.y + q0p * s1.y; float det = max(dot(tt, tt), dot(bb, bb)), sc = det == 0.0 ? 0.0 : inversesqrt(det);
        vec2 nm = gRel.rg * 2.0 - 1.0; float loin = 1.0 - smoothstep(18.0, 60.0, length(vViewPosition)); normal = normalize(tt * sc * nm.x * loin + bb * sc * nm.y * loin + N * sqrt(max(.05, 1.0 - dot(nm, nm)))); }`)
      .replace('#include <aomap_fragment>', /* glsl */`{ float ao = ${o.perso ? 'vBake.x' : 'vBake.x * vBake.x'};
        reflectedLight.indirectDiffuse *= ao; reflectedLight.indirectSpecular *= ao * ao;
        vec3 cuit = ${o.perso ? 'vec3(0.0)' : 'uChaud * uFeu * vBake.y * vBake.y + uFroid * uJure * vBake.z * vBake.z'};
        reflectedLight.indirectDiffuse += cuit * mix(diffuseColor.rgb, tA.rgb, .3) * .3183;
        ${o.perso ? /* glsl */`float fr = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0); vec3 vw = inverseTransformDirection(normal, viewMatrix); reflectedLight.indirectDiffuse += uBrumeAstre * fr * smoothstep(-.4, .8, dot(vw, uAstre) * .6 + vw.y * .5) * 1.1 * vBake.x;
        vec3 df = vec3(0.0, 3.75, -35.0) - vMonde; float dd = dot(df, df); reflectedLight.indirectDiffuse += uChaud * uFeu * mix(tA.rgb, vec3(.5), .15) * pow(saturate(dot(vw, normalize(df)) * .8 + .2), 1.5) * .2 * pow(max(0.0, 1.0 - dd / 150.0), 2.0) / (1.0 + dd * .12) * vBake.x;` : ''} }`)
      .replace('#include <opaque_fragment>', `outgoingLight += uFlash + gBord * vec3(2.2, .8, .22);
      #include <opaque_fragment>`)
      .replace('#include <tonemapping_fragment>', `gl_FragColor.rgb = seuilBrume(gl_FragColor.rgb, vMonde);
      #include <tonemapping_fragment>`);
  };
  m.customProgramCacheKey = () => `seuil-${o.terrain ? 't' : o.perso ? 'p' : 'd'}`;
  return m;
}
