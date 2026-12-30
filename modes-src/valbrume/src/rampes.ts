/**
 * Les couleurs de Valbrume. Une matière = une rampe de 6 teintes, de l'ombre à la lumière.
 * L'ombre ne va jamais vers le noir : elle glisse vers l'indigo. La lumière glisse vers le jaune.
 * La palette du mode « peint » est l'union de ces rampes : décor, ciel, mains et ennemis partagent donc les mêmes couleurs.
 */
import * as T from 'three';
export const RAMPES = {
  herbe: ['#0d2f3a', '#12563f', '#2f8a3c', '#77b838', '#c3de4d', '#f4f28a'],
  pin: ['#071a2b', '#0a3336', '#0f5340', '#23794a', '#4fa455', '#9ccb62'],
  feuillu: ['#0b2b38', '#14533f', '#2c8148', '#5fae4a', '#a5d158', '#e6ee86'],
  chemin: ['#3a3358', '#6b5a6e', '#a48a78', '#d3bc8c', '#efe0a8', '#fdf8d6'],
  roche: ['#161a45', '#283070', '#4150a0', '#6d7cc4', '#a3a9d8', '#dcd6e8'],
  loin: ['#141c5e', '#22308a', '#3349b4', '#5570d2', '#8ba0e6', '#c9cdf4'],
  tuile: ['#3b1436', '#7a2338', '#b83c34', '#e2663a', '#f79b4e', '#fdd58a'],
  crepi: ['#4a3a6a', '#8a6f8a', '#c7a48f', '#ecd2a2', '#faeec2', '#fffbe6'],
  bois: ['#1d1430', '#3a2238', '#63383a', '#8f5a42', '#bd8656', '#e6bf86'],
  pierre: ['#242347', '#454672', '#71709a', '#a49db0', '#d4c9bd', '#f5eed6'],
  feu: ['#5a1030', '#b0202c', '#ec4a1e', '#ff8a22', '#ffcb4a', '#fff6c0'],
  eau: ['#0c2a5e', '#14509a', '#1f86c4', '#4fbfdc', '#9fe6e6', '#f2fff2'],
  nuage: ['#4f55a8', '#7a7cc8', '#a9a2dc', '#d8cfd8', '#f3ebb4', '#fdfbd0'],
  fleur: ['#6a1440', '#b82a48', '#ee5a3c', '#ff9440', '#ffd05e', '#fff2a8'],
  citadelle: ['#0b0f3e', '#141b5c', '#1f2b80', '#3143a4', '#5a6cc6', '#9aa4e2'],
  peau: ['#4a2440', '#8a4a52', '#c47f62', '#e6ab7e', '#f6d0a0', '#fff0cc'],
  bleu: ['#1a1a50', '#2a3584', '#3f5ab4', '#6c8cd4', '#a6bfe8', '#e0eaf6'],
  moutarde: ['#4a2a3a', '#8a5434', '#c48a34', '#e6b848', '#f6dc7a', '#fff6be'],
  prune: ['#2a1440', '#4f2560', '#7f3f80', '#b06a9c', '#dca0b8', '#f8dcdc'],
  sauge: ['#1c2e40', '#34545a', '#5c8474', '#8fb092', '#c2d4b0', '#f0f2d8'],
  laine: ['#4a4470', '#7d76a0', '#b4a8bc', '#ded2cc', '#f6eeda', '#fffdf0'],
} as const;
/** Teintes du seuil de nuit et du bronze, ajoutées à la palette seulement. */
const SEULES = ['#05060f', '#07082a', '#0e1042', '#1f2468', '#3a3c98', '#5f5ec2', '#958fe0', '#c4b6f4', '#04202c', '#08404a', '#0e6a68', '#2f9a86', '#7ccca8', '#1f1020', '#4a2a2a', '#86512f', '#c08a44', '#eec26a', '#2a2c3c', '#4c5068', '#7d8298', '#b4b8c6', '#ffffff'];
export type Rampe = keyof typeof RAMPES;
export const RANG = Object.fromEntries(Object.keys(RAMPES).map((k, i) => [k, i])) as Record<Rampe, number>;
export const NB_RAMPES = Object.keys(RAMPES).length;
const rvb = (h: string) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
/** Texture 6 × NB_RAMPES, en sRGB. */
export function textureRampes() {
  const d = new Uint8Array(6 * NB_RAMPES * 4); Object.values(RAMPES).forEach((r, j) => r.forEach((h, i) => d.set([...rvb(h), 255], (j * 6 + i) * 4)));
  const t = new T.DataTexture(d, 6, NB_RAMPES); t.colorSpace = T.SRGBColorSpace; t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; return t;
}
const oklab = (r: number, g: number, b: number) => { const f = (v: number) => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; r = f(r); g = f(g); b = f(b); const l = Math.cbrt(.4122 * r + .5363 * g + .0515 * b), m = Math.cbrt(.2119 * r + .6807 * g + .1074 * b), s = Math.cbrt(.0883 * r + .2817 * g + .63 * b); return [.2105 * l + .7936 * m - .0041 * s, 1.978 * l - 2.4286 * m + .4506 * s, .0259 * l + .7828 * m - .8087 * s]; };
/**
 * Table de conversion couleur → palette, 32³ dépliée en 1024 × 64. Moitié basse : teinte la plus proche.
 * Moitié haute : la voisine à tramer avec elle, et dans l'alpha la part de cette voisine.
 */
export function tablePalette() {
  const P = [...new Set([...Object.values(RAMPES).flat(), ...SEULES])].map(rvb), L = P.map(p => oklab(p[0], p[1], p[2])), N = 32, d = new Uint8Array(N * N * N * 2 * 4);
  for (let b = 0; b < N; b++) for (let g = 0; g < N; g++) for (let r = 0; r < N; r++) {
    const c = oklab(r * 255 / 31, g * 255 / 31, b * 255 / 31), di = (q: number[]) => (c[0] - q[0]) ** 2 * 1.3 + (c[1] - q[1]) ** 2 * 2 + (c[2] - q[2]) ** 2 * 2; let a = 0, da = 9; L.forEach((q, i) => { const e = di(q); if (e < da) { da = e; a = i; } });
    // voisine : celle dont le mélange avec la première approche le mieux la couleur, sans damier trop contrasté
    let v = a, t = 0, best = da; L.forEach((q, i) => { if (i === a) return; const p = L[a], w = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], n = w[0] ** 2 + w[1] ** 2 + w[2] ** 2; if (n > .03) return; const k = Math.min(.5, Math.max(0, ((c[0] - p[0]) * w[0] + (c[1] - p[1]) * w[1] + (c[2] - p[2]) * w[2]) / n)), e = di([p[0] + w[0] * k, p[1] + w[1] * k, p[2] + w[2] * k]) + n * .02; if (e < best) { best = e; v = i; t = k; } });
    const o = (g * 1024 + b * N + r) * 4; d.set([...P[a], 255], o); d.set([...P[v], Math.round(t * 255)], o + N * 1024 * 4);
  }
  const t = new T.DataTexture(d, 1024, 64); t.magFilter = t.minFilter = T.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return t;
}

/* ——— les heures : la même palette, éclairée autrement. Le jour ne bouge que si le joueur rend un éclat (demo/aventure.ts). */
type Heure = {nom: string; soleil: [number, number, number]; /** force du soleil sur les formes */ sol: number; nuit: number; mul: [number, number, number]; surcharge: Partial<Record<Rampe, readonly string[]>>; brume: string; astre: string; lampe: string; force: number; ciel: number};
export const HEURES: Heure[] = [
  {nom: 'midi', soleil: [.62, .7, -.28], sol: 1, nuit: 0, mul: [1, 1, 1], surcharge: {}, brume: '#a9b6ee', astre: '#f6efc0', lampe: '#ffeec0', force: 2.6, ciel: 1.5},
  {nom: 'or', soleil: [.72, .44, -.42], sol: 1.06, nuit: .12, mul: [1.07, .9, .68], surcharge: {nuage: ['#6a4a9a', '#a0609a', '#e08a78', '#ffb860', '#ffdf8a', '#fff6c8'], loin: ['#241f66', '#453a92', '#6d58b0', '#a578b6', '#e0a0a4', '#ffd8a6']}, brume: '#c79ac0', astre: '#ffcf8a', lampe: '#ffc878', force: 2.7, ciel: 1.2},
  {nom: 'couchant', soleil: [.3, .2, -.92], sol: .95, nuit: .5, mul: [.88, .56, .66], surcharge: {nuage: ['#2a1a5e', '#5a2a7a', '#a83a70', '#ee5a4a', '#ff9440', '#ffd878'], loin: ['#141048', '#2a1c66', '#52287e', '#8a3a80', '#cc566a', '#ff9a58'], eau: ['#1a1450', '#3a2070', '#7a3a80', '#d0605a', '#ff9a58', '#ffe0a0']}, brume: '#8a4a86', astre: '#ff8a4a', lampe: '#ff8a50', force: 2.2, ciel: .8},
  {nom: 'nuit', soleil: [-.4, .62, -.55], sol: .8, nuit: 1, mul: [.13, .22, .52], surcharge: {nuage: ['#0a0c30', '#141850', '#20286e', '#323c8e', '#5058ac', '#8a8cd0'], loin: ['#060822', '#0c1038', '#141a50', '#1e2868', '#2e3a84', '#4a58a4'], eau: ['#05082a', '#0a1444', '#12245e', '#1e3c80', '#3a68a8', '#8ab4e0'], citadelle: ['#04061e', '#080b30', '#0e1448', '#161e60', '#262e7c', '#3a3c98']}, brume: '#2a2c70', astre: '#5a5ec0', lampe: '#8a90ff', force: 1.1, ciel: .55},
];
const versLin = (v: number) => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, versS = (v: number) => 255 * (v <= .0031308 ? v * 12.92 : 1.055 * Math.min(1, v) ** (1 / 2.4) - .055);
const TABLES = HEURES.map(H => Object.entries(RAMPES).flatMap(([k, r]) => { const s = H.surcharge[k as Rampe]; if (s) return s.map(h => rvb(h).map(versLin)); return r.map(h => { const c = rvb(h).map(versLin); return k === 'feu' ? c : c.map((v, i) => v * H.mul[i]); }); }));
/** Réécrit la texture des rampes pour l'heure h (0 à 3, avec les entre-deux). */
export function heureRampes(t: T.DataTexture, h: number) { const a = Math.min(2, Math.max(0, Math.floor(h))), k = Math.min(1, Math.max(0, h - a)), A = TABLES[a], B = TABLES[a + 1], d = t.image.data as Uint8Array; for (let i = 0; i < A.length; i++) for (let c = 0; c < 3; c++) d[i * 4 + c] = versS(A[i][c] + (B[i][c] - A[i][c]) * k); t.needsUpdate = true; }
