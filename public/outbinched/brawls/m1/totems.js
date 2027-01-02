// Les deux Totems du M1, sculptés en code comme les figurines : aucune image, aucun modèle importé.
// Vue seulement. Repère : centre du socle en y = 0, face vers +z. Même rayon au sol et mêmes hauteurs que les Totems d'origine.
// Chaque camp a trois volumes, un par état de PV (plus de 66 %, plus de 33 %, critique). Les seuils viennent de sentier.js.
(() => { 'use strict';
const S = window.M1_SCULPT; if (!S?.Argile || !(window.M1_3D?.totems >= 1)) return; // moteur ou sculptures plus anciens (cache) : anciens Totems et leur ellipse
const { Argile, teinte, mel } = S;
const METAL = 1, TISSU = 2, PIERRE = 6;
/** Pièces mobiles : le socle reste au sol, le reste suit le corps, qui tremble et tombe. */
const OS = { socle: 0, corps: 1, aileD: 2, aileG: 3, coeur: 4, orbite: 5 };
const OR = teinte('#f2b442'), BRONZE = teinte('#b9783a'), FER = teinte('#8591a3'), FERS = teinte('#4c5567'), NOIR = teinte('#17141d'), OSS = teinte('#efe3c4'), OSF = teinte('#b9a684'), CORDE = teinte('#c9a56a');
const PI = [teinte('#b9b5a8'), teinte('#a6a69f'), teinte('#949aa2')], PF = teinte('#5c6470'), BL = teinte('#2f86e0'), BLC = teinte('#6cc4ff'), BLF = teinte('#1b4690'), LUB = teinte('#56dcff'), MOU = teinte('#5f9442');
const BO = [teinte('#7a4a30'), teinte('#66392a'), teinte('#8a5836')], BF = teinte('#35201f'), RO = teinte('#c8342a'), ROF = teinte('#7d1f22'), LUR = teinte('#ff6a30'), BRAISE = teinte('#ffb84a'), ROC = [teinte('#6a5558'), teinte('#5a4850'), teinte('#776260')];

/** Hasard fixe : la même entaille au même endroit à chaque partie. */
const hasard = (g) => () => { g = (g * 16807) % 2147483647; return g / 2147483647; };
/** Bloc taillé à facettes franches. R = anneaux [y, demi-largeur, demi-profondeur, x, z, éclat] ; o.ch chanfrein, o.j usure, o.pts contour libre. */
function bloc(a, R, c, o = {}) {
  const al = o.al || hasard(7), ch = o.ch ?? 0.14, j = o.j ?? 0.02, e = { mat: PIERRE, ...o };
  const forme = (w, d) => (o.pts ? o.pts.map(([x, z]) => [x * w, z * d]) : [[w, -d + ch], [w, d - ch], [w - ch, d], [-w + ch, d], [-w, d - ch], [-w, -d + ch], [-w + ch, -d], [w - ch, -d]]);
  const A = R.map(([y, w, d, x = 0, z = 0]) => forme(w, d).map(([p, q]) => [p + x + (al() - 0.5) * j * 2, y + (al() - 0.5) * j * (o.jy ?? 1), q + z + (al() - 0.5) * j * 2])), n = A[0].length;
  const tout = A.flat(), g = [0, 1, 2].map((t) => tout.reduce((s, q) => s + q[t], 0) / tout.length), nu = (k) => { const q = Array.isArray(c[0]) ? c[(al() * c.length) | 0] : c, v = (0.93 + al() * 0.14) * k; return q.map((w) => w * v); };
  for (let k = 0; k < A.length - 1; k++) for (let i = 0; i < n; i++) { const L = [A[k][i], A[k][(i + 1) % n], A[k + 1][i], A[k + 1][(i + 1) % n]], y = (R[k][0] + R[k + 1][0]) / 2, v = [0, 1, 2].map((t) => (L[0][t] + L[1][t] + L[2][t] + L[3][t]) / 4 - (t === 1 ? y : g[t])), pente = R[k + 1][1] < R[k][1] - 0.02 && R[k + 1][0] - R[k][0] < 0.2; v[1] = (R[k][1] - R[k + 1][1]) * 2; a.grille((u, w, x, z) => L[x + z * 2], 1, 1, nu((R[k][5] ?? 1) * (pente ? 1.16 : 1)), { ...e, vers: v }); }
  const bout = (k, d) => { const P = A[k], m = [0, 1, 2].map((t) => P.reduce((s, q) => s + q[t], 0) / n); a.grille((u, v, i, q) => (q ? m : P[i % n]), n, 1, nu((R[k][5] ?? 1) * (d > 0 ? 1.08 : 0.6)), { ...e, vers: [0, d, 0] }); };
  bout(A.length - 1, 1); bout(0, -1);
}
const rond = (n, r = 0) => Array.from({ length: n }, (_, i) => [Math.sin((i + r) / n * 6.28318), Math.cos((i + r) / n * 6.28318)]);
/** Cassure : couronne de pointes de pierre ou de bois, plus haute d'un côté. */
function cassure(a, y, w, h, c, al, o = {}) { const n = o.n || 7, k = o.fin || 1; for (let i = 0; i < n; i++) { const q = i / n * 6.28318 + al() * 0.4, r = w * (0.45 + al() * 0.35), l = h * (0.45 + al() * 0.75) * (1 + 0.5 * Math.sin(q + 1)); a.push().t(Math.sin(q) * r, y - 0.08, Math.cos(q) * r).ry(q).rx(-0.12 + al() * 0.3); bloc(a, [[0, w * 0.34 * k, w * 0.26 * k], [l * 0.55, w * 0.27 * k, w * 0.2 * k], [l, w * 0.07, w * 0.05, w * 0.1]], c, { ch: w * 0.08 * k, j: 0.03, al, ...o }); a.pop(); } }
/** Fissure lumineuse posée à fleur de bloc. */
const fissure = (a, P, c, r = 0.022, e = 0.9) => a.boudin(P, (t) => r * (1.2 - t), c, { n: 4, e });
/** Débris tombés sur le socle, jamais au-delà de son bord. */
function debris(a, L, c, al) { a.os(OS.socle); for (const [q, r, s, y = 0.5] of L) { a.push().t(Math.sin(q) * r, y + s * 0.3, Math.cos(q) * r).ry(al() * 6).rz(0.3 + al() * 0.5).rx(al() * 0.5); bloc(a, [[-s * 0.5, s * 0.4, s * 0.35], [-s * 0.3, s * 0.55, s * 0.46], [s * 0.3, s * 0.5, s * 0.42], [s * 0.5, s * 0.3, s * 0.3]], c, { ch: s * 0.15, j: s * 0.08, al }); a.pop(); } }

// ---------- chez nous : pierres empilées, runes claires, ailes peintes et bronze ----------
function allie(a, etat, loin) {
  const al = hasard(23), P = { mat: METAL };
  // socle : deux marches appareillées, huit runes
  a.os(OS.socle); bloc(a, [[0, 1.9, 1.9], [0.16, 1.9, 1.9]], PF, { pts: rond(16), al }); const N = loin ? 8 : 12;
  for (let i = 0; i < N; i++) { const q = (i + 0.5) / N * 6.28318, w = Math.PI * 1.62 / N; a.push().ry(q).t(0, 0, 1.57); bloc(a, [[0, w, 0.34], [0.14, w, 0.34], [0.2 + al() * 0.02, w - 0.05, 0.28]], PI, { ch: 0.06, j: 0.015, al }); a.pop(); }
  bloc(a, [[0.14, 1.36, 1.36, 0, 0, 0.8], [0.4, 1.34, 1.34], [0.5, 1.22, 1.22]], [PI[1], PI[2]], { pts: rond(8, 0.5), al, j: 0.015 });
  for (let i = 0; i < 8; i++) { a.push().ry(i * 0.7854).t(0, 0.29, 1.262); a.lame([[-0.16, -0.09], [0.16, -0.09], [0.19, 0], [0.16, 0.09], [-0.16, 0.09], [-0.19, 0]], 0.05, LUB, { e: 0.8, bord: BLF, biseau: 0.7 }); a.pop(); }
  if (!loin) for (let i = 0; i < 8; i++) { a.push().ry((i + 0.5) * 0.7854).t(0, 0.515, 1.02).rx(-1.5708); a.lame([[0, -0.1], [0.15, 0], [0, 0.1], [-0.15, 0]], 0.03, LUB, { e: 0.8, bord: PF }); a.pop(); }
  if (!loin) for (const [q, r, s] of [[2.6, 1.5, 0.2], [2.95, 1.62, 0.15], [4.3, 1.55, 0.18], [5.9, 1.66, 0.13], [0.5, 1.66, 0.12]]) a.boule(Math.sin(q) * r, 0.2, Math.cos(q) * r, s * 1.4, s * 0.5, s, MOU, { n: 7, k: 3, mat: TISSU });

  // premier bloc : le gardien de pierre
  a.os(OS.corps); const penche = etat > 1;
  bloc(a, [[0.44, 0.8, 0.76, 0, 0, 0.85], [0.66, 0.8, 0.76], [0.75, 0.68, 0.64], [1.78, 0.62, 0.6], [1.86, 0.72, 0.69], [2.02, 0.72, 0.69], [2.08, 0.64, 0.61]], PI, { al });
  for (const s of [1, -1]) for (const z of [1, -1]) { a.push().t(s * 0.63, 0, z * 0.6); bloc(a, [[0.7, 0.13, 0.13], [1.72, 0.11, 0.11], [1.82, 0.15, 0.15]], [PI[2], PI[1]], { ch: 0.04, j: 0.012, al }); a.pop(); }
  visageGardien(a, loin);
  for (const r of [1.5708, -1.5708, 3.14159]) { a.push().ry(r); rune(a, 1.3, 0.655, r === 3.14159 ? 1.15 : 0.95); a.pop(); }
  a.tour([[1.9, 0.79, 0.76], [1.98, 0.79, 0.76]], BRONZE, { ...P, n: 16, q: 5 });

  if (etat < 2) { // deuxième bloc : l'aigle, ses ailes peintes
    bloc(a, [[2.08, 0.58, 0.54], [2.2, 0.72, 0.66], [3.02, 0.76, 0.68], [3.16, 0.66, 0.6]], [PI[1], PI[2], PI[0]], { al });
    aigle(a, loin);
    for (const [x, l, r, c, b] of [[-0.4, 0.92, -0.2, BLF, BL], [0.4, 0.92, 0.2, BLF, BL], [0, 1.16, 0, BL, OR]]) { a.push().t(x, 3.02, -0.74 - (x ? 0 : 0.05)).rz(r).rx(0.1); a.lame([[-0.2, 0], [0.2, 0], [0.27, -l * 0.6], [0, -l], [-0.27, -l * 0.6]], 0.09, c, { bord: b, biseau: 0.78 }); a.pop(); } // queue de l'aigle, au dos
    a.tour([[2.16, 0.74, 0.69], [2.23, 0.77, 0.71]], OR, { ...P, n: 16, q: 5 });
    for (const r of [1.5708, -1.5708]) { a.push().ry(r).t(0.34, 2.6, 0.735); a.lame([[-0.05, -0.3], [0.05, -0.34], [0.05, 0.3], [-0.05, 0.26]], 0.05, LUB, { e: 0.8, bord: PF }); a.pop(); }
    aile(a, 1, loin, false); aile(a, -1, loin, etat > 0);
  }
  if (etat < 1) { // troisième bloc : le heaume et son cercle
    bloc(a, [[3.14, 0.5, 0.48], [3.26, 0.63, 0.59], [3.82, 0.58, 0.55], [4.0, 0.42, 0.4]], PI, { al });
    a.push().t(0, 3.62, 0.585).lame([[-0.44, 0.1], [0.44, 0.1], [0.4, -0.07], [0.1, -0.05], [0.1, -0.3], [-0.1, -0.3], [-0.1, -0.05], [-0.4, -0.07]], 0.07, NOIR, { bord: PF, mat: 0, centre: [0, 0], biseau: 0.84 }); a.pop();
    a.deux(() => { a.push().t(0.24, 3.635, 0.615); a.lame([[-0.13, -0.045], [0.12, -0.03], [0.14, 0.055], [-0.13, 0.04]], 0.05, LUB, { e: 1, bord: BLC }); a.pop(); a.boudin([[0.04, 3.8, 0.58], [0.3, 3.83, 0.57], [0.6, 3.76, 0.4]], 0.075, PI[0], { n: 5, mat: PIERRE });
      for (let i = 0; i < (loin ? 2 : 3); i++) { a.push().t(0.56 - i * 0.05, 3.7 + i * 0.05, 0.12 - i * 0.24).rz(-0.42 + i * 0.1).ry(0.5); a.lame([[-0.1, -0.12], [0.12, -0.05], [0.16, 0.45 - i * 0.07], [0.02, 0.98 - i * 0.14], [-0.1, 0.42]], 0.12, i ? BLF : BL, { bord: i ? BL : OR, biseau: 0.72 }); a.pop(); } });
    a.push().ry(3.14159); rune(a, 3.56, 0.585, 0.8); a.pop(); a.tour([[3.2, 0.67, 0.63], [3.3, 0.67, 0.63]], BL, { n: 16, q: 5 });
    a.tour([[3.96, 0.44, 0.44], [4.06, 0.46, 0.46], [4.14, 0.38, 0.38]], OR, { ...P, n: loin ? 8 : 12 }); for (let i = 0; i < 4; i++) { a.push().ry(i * 1.5708 + 0.785); a.boudin([[0, 4.08, 0.4], [0, 4.25, 0.5], [0, 4.45, 0.42]], (t) => 0.07 * (1.1 - t), OR, { ...P, n: 5 }); a.pop(); }
  }
  // cassures : la pierre garde ses arêtes vives, la lumière file par les fentes
  if (etat === 1) { cassure(a, 3.14, 0.62, 0.5, PI, al); fissure(a, [[0.3, 3.1, 0.7], [0.2, 2.9, 0.76], [0.42, 2.72, 0.76], [0.34, 2.45, 0.74], [0.5, 2.25, 0.7]], LUB); fissure(a, [[-0.79, 3.0, -0.1], [-0.8, 2.75, 0.1], [-0.78, 2.5, -0.05], [-0.76, 2.25, 0.08]], LUB); fissure(a, [[0.1, 3.05, -0.72], [-0.1, 2.8, -0.74], [0.05, 2.45, -0.72]], LUB); debris(a, [[2.2, 1.45, 0.46], [3.5, 1.42, 0.36], [4.4, 1.5, 0.26, 0.3]], PI, al); }
  if (penche) { cassure(a, 2.06, 0.62, 0.52, PI, al); a.os(OS.corps); for (const z of [1, -1]) fissure(a, [[0.34, 2.1, z * 0.72], [0.12, 1.85, z * 0.74], [0.3, 1.55, z * 0.7], [0.06, 1.25, z * 0.72], [0.2, 0.95, z * 0.7], [0.02, 0.7, z * 0.76]], LUB, 0.035, 1); fissure(a, [[0.74, 1.8, 0.1], [0.7, 1.4, -0.08], [0.74, 1.0, 0.12]], LUB, 0.03, 1); debris(a, [[2.2, 1.45, 0.5], [3.5, 1.4, 0.42], [4.5, 1.42, 0.34], [1.9, 1.72, 0.24, 0.25], [5.3, 1.5, 0.22, 0.35], [3.0, 1.62, 0.26, 0.25]], PI, al); }
  coeur(a, LUB, [teinte('#9df2ff'), teinte('#4fc8ff'), teinte('#2f9df0')], rond(6), 0);
}
/** Entaille lumineuse abstraite : un losange entre deux traits. Ni lettre, ni emblème. */
function rune(a, y, z, k) { a.push().t(0, y, z).s(k); a.lame([[-0.26, -0.44], [0.26, -0.44], [0.32, -0.34], [0.32, 0.34], [0.26, 0.44], [-0.26, 0.44], [-0.32, 0.34], [-0.32, -0.34]], 0.05, PF, { mat: PIERRE, bord: PI[0], biseau: 0.86 }); a.t(0, 0, 0.035); a.lame([[0, -0.17], [0.15, 0], [0, 0.17], [-0.15, 0]], 0.04, LUB, { e: 0.95, bord: BLC }); for (const e of [1, -1]) { a.push().t(0, e * 0.25, 0); a.lame([[-0.17, e * 0.05], [0, -e * 0.02], [0.17, e * 0.05], [0.17, e * 0.1], [0, e * 0.045], [-0.17, e * 0.1]], 0.04, LUB, { e: 0.95, bord: BLC, centre: [0, e * 0.04] }); a.pop(); } a.pop(); }
function visageGardien(a, loin) {
  a.deux(() => { a.push().t(0.27, 1.5, 0.61).rz(0.1); a.lame([[-0.2, -0.1], [0.17, -0.12], [0.22, 0.02], [0.17, 0.12], [-0.2, 0.1]], 0.06, NOIR, { bord: PF, mat: 0 }); a.t(0, 0, 0.035); a.lame([[-0.13, -0.055], [0.11, -0.065], [0.14, 0.03], [-0.12, 0.06]], 0.04, LUB, { e: 1, bord: BLC }); a.pop();
    a.push().t(0.3, 1.68, 0.66).rz(0.12); bloc(a, [[-0.07, 0.3, 0.1], [0.03, 0.31, 0.13], [0.09, 0.27, 0.06]], PI[0], { ch: 0.04, j: 0.01 }); a.pop();
    a.push().t(0.36, 1.2, 0.63).rz(-0.2); bloc(a, [[-0.15, 0.13, 0.05], [0.02, 0.18, 0.09], [0.14, 0.13, 0.04]], PI[1], { ch: 0.04, j: 0.01 }); a.pop(); });
  a.push().t(0, 0, 0.64); bloc(a, [[1.2, 0.15, 0.17, 0, 0.02], [1.3, 0.14, 0.17, 0, 0.02], [1.7, 0.08, 0.06]], PI[0], { ch: 0.04, j: 0.008 }); bloc(a, [[0.78, 0.3, 0.1], [0.84, 0.36, 0.13], [0.98, 0.33, 0.1]], PI[2], { ch: 0.06, j: 0.01 }); a.pop();
  a.push().t(0, 1.08, 0.665); a.lame([[-0.3, -0.035], [0.3, -0.035], [0.27, 0.035], [-0.27, 0.035]], 0.05, NOIR, { mat: 0, bord: PF }); a.pop(); if (!loin) for (const x of [-0.14, 0, 0.14]) { a.push().t(x, 0.9, 0.765); a.lame([[-0.02, -0.08], [0.02, -0.08], [0.02, 0.07], [-0.02, 0.07]], 0.03, PF, { mat: 0, bord: PF }); a.pop(); }
}
function aigle(a, loin) {
  a.deux(() => { a.push().t(0.34, 2.72, 0.69).rz(-0.1); a.lame([[-0.21, -0.1], [-0.05, -0.19], [0.16, -0.13], [0.22, 0.04], [0.12, 0.17], [-0.16, 0.12]], 0.07, BLF, { bord: BL, biseau: 0.74 }); a.boule(0.0, -0.01, 0.045, 0.1, 0.1, 0.045, LUB, { e: 1, n: 8, k: 3 }); a.pop();
    a.push().t(0.36, 2.93, 0.76).rz(0.3); a.lame([[-0.36, -0.1], [0.06, -0.07], [0.44, 0.06], [0.5, 0.17], [0.04, 0.12], [-0.34, 0.03]], 0.16, BL, { bord: OR, biseau: 0.66 }); a.pop();
    for (let i = 0; i < (loin ? 1 : 3); i++) { a.push().t(0.5 - i * 0.14, 2.4 - i * 0.05, 0.71 + i * 0.012).rz(0.3 - i * 0.1); a.lame([[-0.09, 0.13], [0.09, 0.13], [0.1, -0.04], [0, -0.2], [-0.1, -0.04]], 0.06, i % 2 ? PI[1] : PI[0], { mat: PIERRE, biseau: 0.7 }); a.pop(); } });
  a.boudin([[0, 2.86, 0.66], [0, 2.84, 0.86], [0, 2.74, 1.03], [0, 2.56, 1.1], [0, 2.42, 1.04]], (t) => [0.15, 0.17, 0.135, 0.075, 0.008][Math.round(t * 4)], OR, { mat: METAL, n: loin ? 5 : 8 }); a.boudin([[0, 2.64, 0.68], [0, 2.58, 0.86], [0, 2.52, 0.93]], (t) => 0.1 * (1.05 - t), BRONZE, { mat: METAL, n: 6 });
}
/** Aile en bois peint : trois rangs de plumes, pointes dorées. Une aile brisée garde son moignon. */
function aile(a, s, loin, brisee) {
  a.os(s > 0 ? OS.aileD : OS.aileG).push().s(s, 1, 1);
  const plume = (x, y, z, r, l, w, c, b) => { a.push().t(x, y, z).rz(r); a.lame([[0, -w * 0.7], [l * 0.55, -w], [l * 0.9, -w * 0.55], [l, 0.02], [l * 0.84, w * 0.75], [0, w * 0.7]], 0.09, c, { bord: b, biseau: 0.76, centre: [l * 0.5, 0] }); a.pop(); };
  const n = loin ? 4 : 5; for (let i = 0; i < n; i++) { const q = i / (n - 1), l = brisee ? 0.42 + (i % 2) * 0.16 : 1.28 - q * 0.38; plume(0.68 + q * 0.04, 2.92 - q * 0.42, -0.02 - i * 0.012, 0.36 - q * 0.62, l, 0.145, i % 2 ? BL : BLF, brisee ? BF : OR); }
  for (let i = 0; i < 3; i++) plume(0.66, 2.96 - i * 0.17, 0.07 + i * 0.01, 0.34 - i * 0.24, brisee ? 0.3 : 0.78 - i * 0.08, 0.12, BLC, BL);
  a.boudin([[0.6, 2.9, 0.06], [0.95, 3.06, 0.08], [1.32, 3.24, 0.03], [1.62, 3.34, -0.02]].slice(0, brisee ? 2 : 4), (t) => 0.12 - t * 0.06, BRONZE, { mat: METAL, n: 6 });
  a.push().t(0.78, 2.84, 0.1).rx(1.5708); a.tour([[-0.06, 0.2, 0.2], [0.06, 0.2, 0.2], [0.12, 0.1, 0.1]], OR, { mat: METAL, n: loin ? 6 : 10 }); a.pop(); a.pop();
}

// ---------- chez eux : pieux noircis, fer rivé, défenses et peaux rouges ----------
function maraudeur(a, etat, loin) {
  const al = hasard(91), P = { mat: METAL };
  a.os(OS.socle); bloc(a, [[0, 1.86, 1.86], [0.14, 1.86, 1.86]], BF, { pts: rond(14), al }); const N = loin ? 7 : 11;
  for (let i = 0; i < N; i++) { const q = (i + 0.5) / N * 6.28318 + (al() - 0.5) * 0.12, w = Math.PI * (1.5 + al() * 0.14) / N; a.push().ry(q).t(0, 0, 1.52).rx((al() - 0.5) * 0.08); bloc(a, [[0, w, 0.36], [0.12 + al() * 0.03, w, 0.34], [0.2 + al() * 0.04, w - 0.08, 0.24]], ROC, { ch: 0.1, j: 0.045, al }); a.pop(); }
  bloc(a, [[0.14, 1.32, 1.32, 0, 0, 0.7], [0.36, 1.3, 1.3], [0.48, 1.12, 1.12]], [ROC[1], ROC[0]], { pts: rond(9), al, j: 0.06 });
  for (let i = 0; i < 8; i++) { const q = i * 0.7854 + 0.39; a.push().ry(q).t(0, 0.3, 1.25); a.lame([[-0.17, -0.05], [0.02, -0.1], [0.19, -0.03], [0.1, 0.07], [-0.08, 0.05]], 0.07, LUR, { e: 0.8, bord: ROF }); a.pop(); if (i % 2 || loin) continue; a.push().ry(q + 0.39); a.boudin([[0, 0.2, 1.3], [0, 0.42, 1.56], [0, 0.72, 1.66], [0, 0.98, 1.6]], (t) => 0.11 * (1 - t) + 0.004, OSS, { n: 6 }); a.boudin([[-0.1, 0.24, 1.33], [0, 0.34, 1.52], [0.1, 0.24, 1.33]], 0.045, CORDE, { n: 4, mat: TISSU }); a.pop(); }

  // premier étage : faisceau de pieux cerclé de fer, gueule ouverte
  a.os(OS.corps); const casse = etat > 1, n = loin ? 8 : 11;
  bloc(a, [[0.4, 0.56, 0.54], [2.0, 0.52, 0.5]], BF, { pts: rond(8), al });
  for (let i = 0; i < n; i++) { const q = (i + 0.5) / n * 6.28318, r = 0.58, w = Math.PI * 0.66 / n, h = casse ? 1.75 + al() * 0.5 : 2.02 + al() * 0.14; if (Math.cos(q) > 0.8) continue; a.push().ry(q).t(0, 0, r).rx(-0.03 + al() * 0.03); bloc(a, [[0.4, w * 1.1, 0.13], [1.2, w, 0.13], [h, w * 0.96, 0.11], [h + 0.16, w * 0.3, 0.03]], BO, { ch: 0.05, j: 0.018, al }); a.pop(); }
  for (const [y, r] of [[0.66, 0.79], [1.84, 0.76]]) { a.tour([[y - 0.09, r, r], [y + 0.09, r - 0.01, r - 0.01]], FERS, { ...P, n: loin ? 10 : 16 }); if (!loin) for (let i = 0; i < 9; i++) { const q = i / 9 * 6.28318 + 0.3; a.boule(Math.sin(q) * r, y, Math.cos(q) * r, 0.05, 0.05, 0.05, FER, { ...P, n: 6, k: 3 }); } }
  gueule(a, loin);
  a.deux(() => { a.boudin([[0.6, 0.82, 0.28], [0.95, 0.86, 0.42], [1.16, 1.18, 0.5], [1.12, 1.62, 0.48], [0.98, 1.92, 0.42]], (t) => [0.17, 0.165, 0.13, 0.075, 0.006][Math.round(t * 4)], (t) => mel(OSF, OSS, t), { n: loin ? 5 : 7 }); a.push().t(0.78, 0.84, 0.35).ry(1.15).rx(1.5708); a.tour([[-0.08, 0.2, 0.2], [0.08, 0.19, 0.19]], ROF, { mat: TISSU, n: 8 }); a.pop(); });
  for (const r of [1.5708, -1.5708, 3.14159]) { a.push().ry(r).t(0, 1.36, 0.73); peau(a, 0.74, 1.0, al); a.pop(); }

  if (etat < 2) { // deuxième étage : masque de fer rapiécé, pieux en travers
    bloc(a, [[2.06, 0.6, 0.55], [2.2, 0.72, 0.64, 0.02], [2.98, 0.8, 0.68, -0.02], [3.14, 0.66, 0.58, -0.02]], BO, { al, j: 0.035, ch: 0.2 });
    for (const [y, w, d] of [[2.3, 0.76, 0.68], [2.94, 0.82, 0.71]]) { a.tour([[y - 0.07, w, d, -0.01], [y + 0.07, w, d, -0.01]], FERS, { ...P, n: 16, q: 4 }); if (!loin) for (const e of [1, -1]) for (const z of [-0.3, 0, 0.3]) a.boule(e * (w - 0.01), y, z, 0.05, 0.05, 0.05, FER, { ...P, n: 6, k: 3 }); }
    masque(a, loin, al); for (const s of [1, -1]) bras(a, s, loin, s < 0 && etat > 0, al);
    a.push().ry(3.14159).t(0, 2.62, 0.7); a.lame([[-0.56, 0.3], [0.5, 0.36], [0.6, -0.2], [0.1, -0.42], [-0.5, -0.3]], 0.12, FERS, { ...P, bord: FER, biseau: 0.84 }); a.t(0, 0, 0.06).lame([[-0.3, 0.16], [-0.16, 0.2], [0.34, -0.22], [0.2, -0.26]], 0.05, RO, { bord: ROF }); a.t(0, 0, 0.02).lame([[0.28, 0.2], [0.14, 0.22], [-0.3, -0.2], [-0.16, -0.24]], 0.05, RO, { bord: ROF }); a.pop();
  }
  if (etat < 1) crane(a, loin);
  if (etat === 1) { cassure(a, 3.1, 0.66, 0.62, BO, al, { mat: 0, n: 11, fin: 0.58 }); fissure(a, [[0.34, 3.1, 0.72], [0.5, 2.85, 0.75], [0.36, 2.6, 0.78], [0.5, 2.3, 0.72]], LUR, 0.03); fissure(a, [[-0.8, 3.0, 0.1], [-0.82, 2.7, -0.08], [-0.78, 2.35, 0.06]], LUR, 0.03); debris(a, [[2.4, 1.42, 0.4], [3.7, 1.46, 0.3], [4.5, 1.5, 0.24, 0.3]], [...BO, OSF], al); }
  if (casse) { cassure(a, 1.98, 0.64, 0.5, BO, al, { mat: 0, n: 11, fin: 0.58 }); for (const z of [1, -1]) fissure(a, [[-0.3, 2.06, z * 0.72], [-0.44, 1.75, z * 0.68], [-0.36, 1.5, z * 0.72], [-0.5, 1.2, z * 0.64]], LUR, 0.04, 1); fissure(a, [[0.76, 1.95, 0], [0.74, 1.5, 0.12], [0.76, 1.05, -0.06]], LUR, 0.035, 1); debris(a, [[2.4, 1.4, 0.48], [3.6, 1.42, 0.4], [4.6, 1.4, 0.32], [2.0, 1.7, 0.24, 0.25], [5.2, 1.5, 0.22, 0.35]], [...BO, OSF, FERS], al); }
  coeur(a, LUR, [BRAISE, LUR, teinte('#e03a22')], rond(5), 0.07);
}
/** Peau rouge en lambeaux, clouée au bois. */
function peau(a, w, h, al) { const C = [[-w * 0.5, h * 0.5], [w * 0.5, h * 0.46]], n = 5; for (let i = 0; i <= n; i++) C.push([w * (0.5 - i / n) * 0.92, -h * (i % 2 ? 0.22 : 0.5) + (al() - 0.5) * 0.12]); a.lame(C, 0.06, RO, { mat: TISSU, bord: ROF, centre: [0, h * 0.14], biseau: 0.8 }); a.t(0, h * 0.14, 0.045); a.lame([[-w * 0.3, 0.1], [w * 0.3, 0.12], [w * 0.24, 0.03], [-w * 0.26, 0.0]], 0.03, OSS, { bord: OSF }); }
function gueule(a, loin) {
  a.boule(0, 1.16, 0.5, 0.46, 0.34, 0.2, NOIR, { n: 10, k: 5 }); a.boule(0, 1.1, 0.6, 0.3, 0.16, 0.12, LUR, { e: 0.9, n: 8, k: 4 });
  a.boudin([[-0.52, 1.3, 0.5], [-0.3, 1.46, 0.7], [0, 1.5, 0.78], [0.3, 1.46, 0.7], [0.52, 1.3, 0.5]], 0.12, BO[1], { n: 6, mat: PIERRE }); a.boudin([[-0.52, 1.14, 0.5], [-0.32, 0.9, 0.72], [0, 0.84, 0.82], [0.32, 0.9, 0.72], [0.52, 1.14, 0.5]], 0.13, BO[0], { n: 6, mat: PIERRE });
  const k = loin ? 3 : 5; for (let i = 0; i < k; i++) { const x = (i / (k - 1) - 0.5) * 0.66, z = 0.8 - Math.abs(x) * 0.42; a.boudin([[x, 1.44 - Math.abs(x) * 0.12, z], [x, 1.18, z + 0.04]], (t) => 0.075 * (1 - t) + 0.004, OSS, { n: 5 }); if (i < k - 1) { const q = x + 0.33 / (k - 1); a.boudin([[q, 0.9 + Math.abs(q) * 0.2, z + 0.05], [q, 1.14, z + 0.05]], (t) => 0.065 * (1 - t) + 0.004, OSF, { n: 5 }); } }
  a.deux(() => { a.push().t(0.3, 1.66, 0.68).rz(0.34); a.lame([[-0.17, -0.05], [0.16, -0.07], [0.19, 0.05], [-0.14, 0.05]], 0.1, LUR, { e: 1, bord: BRAISE }); a.pop(); });
}
function masque(a, loin, al) {
  const P = { mat: METAL }; a.push().t(-0.02, 2.62, 0.68).rz(0.05);
  a.lame([[-0.72, 0.42], [-0.2, 0.5], [0.66, 0.4], [0.7, 0.0], [0.42, -0.42], [0.12, -0.56], [-0.18, -0.52], [-0.56, -0.34], [-0.76, 0.02]], 0.16, FERS, { ...P, bord: FER, biseau: 0.84 });
  a.push().t(0.38, 0.14, 0.07).rz(-0.1); a.lame([[-0.3, 0.3], [0.3, 0.24], [0.28, -0.2], [-0.08, -0.3]], 0.1, FER, { ...P, biseau: 0.84 }); a.pop();
  for (const s of [1, -1]) { a.push().s(s, 1, 1).t(0.33, 0.1, 0.13).rz(0.34); a.lame([[-0.25, -0.09], [0.22, -0.13], [0.27, 0.07], [-0.2, 0.09]], 0.08, NOIR, { mat: 0, bord: NOIR }); a.t(0, 0, 0.045); a.lame([[-0.17, -0.045], [0.16, -0.075], [0.2, 0.035], [-0.14, 0.045]], 0.05, LUR, { e: 1, bord: BRAISE }); a.pop(); a.push().s(s, 1, 1).t(0.35, 0.3, 0.14).rz(0.34); bloc(a, [[-0.06, 0.34, 0.08], [0.05, 0.36, 0.1], [0.1, 0.3, 0.04]], FERS, { mat: METAL, ch: 0.05, j: 0.01 }); a.pop(); }
  a.boudin([[0, 0.14, 0.1], [0, -0.06, 0.36], [0, 0.1, 0.62], [0, 0.34, 0.68]], (t) => 0.14 * (1 - t) + 0.005, OSS, { n: loin ? 5 : 7 }); // corne du nez
  a.push().t(-0.44, -0.1, 0.11).rz(-0.3); a.lame([[-0.05, 0.2], [0.05, 0.2], [0.07, -0.18], [-0.04, -0.22]], 0.04, RO, { bord: ROF }); a.t(0.15, 0, 0); a.lame([[-0.05, 0.16], [0.05, 0.18], [0.06, -0.2], [-0.05, -0.16]], 0.04, RO, { bord: ROF }); a.pop();
  if (!loin) { for (const [x, y] of [[-0.6, 0.3], [-0.24, 0.38], [0.58, 0.3], [0.56, -0.02], [-0.5, -0.26], [0.36, -0.32], [0.02, -0.44]]) a.boule(x, y, 0.1, 0.045, 0.045, 0.045, FER, { ...P, n: 6, k: 3 }); for (let i = -1; i <= 1; i++) { a.push().t(i * 0.17, -0.34, 0.1); a.lame([[-0.035, -0.1], [0.035, -0.1], [0.035, 0.1], [-0.035, 0.1]], 0.05, NOIR, { mat: 0, bord: NOIR }); a.pop(); } }
  a.pop();
}
/** Pieu taillé en travers, lié de corde, avec sa peau. Brisé, il s'arrête net. */
function bras(a, s, loin, brise, al) {
  a.os(s > 0 ? OS.aileD : OS.aileG).push().s(s, 1, 1); const X = brise ? 1.15 : 1.9, pt = (x) => [x, 2.56 + (x - 0.5) * 0.42, 0.02];
  a.boudin([pt(0.4), pt(0.9), pt(X - 0.32), pt(X)], (t) => (t > 0.9 ? (brise ? 0.08 : 0.01) : 0.15 - t * 0.02), (t) => (t > 0.9 ? BO[2] : BO[0]), { n: loin ? 5 : 7, mat: PIERRE });
  for (const x of [0.86, 0.94]) { a.push().t(...pt(x)).rz(0.4 - 1.5708); a.tour([[-0.04, 0.175, 0.175], [0.04, 0.175, 0.175]], CORDE, { n: 8, mat: TISSU }); a.pop(); }
  for (const [x, l] of brise ? [[1.04, 0.42]] : [[1.1, 0.44], [1.42, 0.36]]) { const q = pt(x); a.boudin([[q[0], q[1] + 0.06, 0.05], [q[0] + 0.1, q[1] + l * 0.6, 0.09], [q[0] + 0.02, q[1] + l + 0.12, 0.12]], (t) => 0.085 * (1 - t) + 0.004, OSS, { n: 5 }); }
  if (!brise) { a.push().t(1.26, 2.5, 0.06).rz(0.05); peau(a, 0.72, 0.84, al); a.pop(); } a.pop();
}
/** Crâne à cornes, comme ceux plantés devant leur camp, en plus gros. */
function crane(a, loin) {
  const C = (x) => mel(OSF, OSS, x); a.push().t(0, 3.5, 0.06);
  a.tour([[-0.4, 0.34, 0.34, 0, 0, 0.7], [-0.16, 0.5, 0.48], [0.14, 0.58, 0.54], [0.38, 0.46, 0.44, 0, -0.04], [0.52, 0.2, 0.2, 0, -0.06]], OSS, { n: loin ? 8 : 12, q: 2.4 }); bloc(a, [[-0.6, 0.13, 0.12, 0, 0.56, 0.8], [-0.46, 0.2, 0.17, 0, 0.53], [-0.2, 0.19, 0.18, 0, 0.46], [0.06, 0.25, 0.2, 0, 0.36]], OSS, { ch: 0.08, mat: 0, j: 0.015 });
  a.deux(() => { a.boule(0.25, 0.08, 0.46, 0.17, 0.15, 0.12, NOIR, { n: 8, k: 4 }); a.boule(0.25, 0.07, 0.55, 0.08, 0.08, 0.05, LUR, { e: 1, n: 7, k: 3 }); a.boudin([[0.06, 0.2, 0.56], [0.28, 0.28, 0.5], [0.5, 0.16, 0.3]], 0.07, C(0.7), { n: 5 }); a.boule(0.075, -0.34, 0.7, 0.035, 0.085, 0.03, NOIR, { n: 6, k: 3 });
    a.boudin([[0.42, 0.2, 0], [0.78, 0.2, 0.02], [1.06, 0.42, 0.06], [1.12, 0.78, 0.1], [0.96, 1.1, 0.12]], (t) => [0.17, 0.165, 0.13, 0.075, 0.006][Math.round(t * 4)], (t) => C(t * 0.9 + 0.1), { n: loin ? 5 : 8 }); a.push().t(0.64, 0.2, 0.01).rz(1.5708); a.tour([[-0.07, 0.19, 0.19], [0.07, 0.19, 0.19]], FERS, { mat: METAL, n: 8 }); a.pop(); });
  for (let i = 0; i < (loin ? 2 : 4); i++) { const x = (i / (loin ? 1 : 3) - 0.5) * 0.3; a.boudin([[x * 0.7, -0.55, 0.64], [x * 0.7, -0.7, 0.65]], (t) => 0.06 * (1 - t) + 0.006, OSS, { n: 5 }); } a.pop();
  a.tour([[3.94, 0.3, 0.3, 0, -0.02], [4.06, 0.38, 0.38, 0, -0.02], [4.12, 0.3, 0.3, 0, -0.02]], FERS, { mat: METAL, n: 9 }); for (let i = 0; i < 3; i++) { a.push().ry(i * 2.0944); a.boudin([[0, 4.04, 0.32], [0, 4.26, 0.48], [0, 4.5, 0.36]], (t) => 0.08 * (1.05 - t), FERS, { mat: METAL, n: 5 }); a.pop(); }
}
/** Le cœur lumineux, centré sur son os, et un éclat en orbite, dessiné trois fois. */
function coeur(a, l, C, pts, j) {
  a.os(OS.coeur); bloc(a, [[-0.46, 0.03, 0.03], [-0.14, 0.25, 0.25], [0.12, 0.29, 0.29], [0.46, 0.03, 0.03]], C, { pts, e: 0.72, j, mat: 0, al: hasard(5) });
  for (let i = 0; i < 3; i++) { a.os(OS.orbite + i); bloc(a, [[-0.17, 0.015, 0.015], [-0.02, 0.085, 0.085], [0.17, 0.015, 0.015]], C, { pts: rond(4), e: 0.8, j: j * 0.3, mat: 0, al: hasard(9 + i) }); }
}

const faits = {};
/** camp 0 ou 1, etat 0 (plus de 66 %), 1 (plus de 33 %), 2 (critique) ; loin : moins de facettes pour la vue tactique. */
function volume(camp, etat, loin) { const k = camp + '' + etat + (loin ? '-' : '+'); if (!faits[k]) { const a = new Argile(false); (camp ? maraudeur : allie)(a, etat, loin); faits[k] = { id: 'totem' + k, ...a.rendu(), loin: camp && loin ? 1 : 0 }; } return faits[k]; }

/** Pose du Totem : mêmes tremblement, chute, hauteurs et rythme de lumière que l'ancien. f = fraction de PV. */
function totem(m, camp, f, t, choc, chute, o = {}) {
  const etat = f > 0.66 ? 0 : f > 0.33 ? 1 : 2, os = m.lot.figurine(volume(camp, etat, o.loin), BL, OR, 0, 0); os.fill(0);
  const poser = (k, px = 0, py = 0, pz = 0) => { const a = m.m, i = k * 12; for (let r = 0; r < 12; r += 4) { os[i + r] = a[r]; os[i + r + 1] = a[r + 1]; os[i + r + 2] = a[r + 2]; os[i + r + 3] = a[r + 3] - a[r] * px - a[r + 1] * py - a[r + 2] * pz; } };
  m.lot.f[m.lot.nf - 1].totem = o.leger ? 0.9 : 0.72 + 0.28 * Math.sin(t * (f < 0.34 ? 8 : 2.4));
  const face = camp ? -1.5708 + 0.42 : 1.5708 - 0.42; m.push(); m.push().t(0, -0.38 * (o.retrait || 0), 0).ry(face); poser(OS.socle); m.pop(); // sous Ranulf, le socle s'aligne au ras de la voie
  if (chute > 0) m.t(0, -chute * 1.2, 0).rz(-chute * 1.35).rx(chute * 0.25);
  const s = choc * 0.13; m.t(Math.sin(t * 70) * s, 0, Math.cos(t * 57) * s).s(1.12); m.ry(face); if (etat > 1) m.rz(camp ? 0.05 : -0.05); poser(OS.corps);
  for (const e of [1, -1]) { const X = e * 0.7; m.push().t(X, 2.75, 0).rz(e * ((o.leger ? 0 : Math.sin(t * 1.7) * 0.03) + choc * 0.14 * Math.sin(t * 40 + e))).ry(e * 0.2); poser(e > 0 ? OS.aileD : OS.aileG, X, 2.75, 0); m.pop(); }
  if (!chute) { const y = (etat < 1 ? 4.82 : etat < 2 ? 4.02 : 2.92) + (o.leger ? 0 : Math.sin(t * 1.8) * 0.1); m.push().t(0, y, 0); m.push().ry(t); poser(OS.coeur); m.pop(); for (let i = 0; i < 3; i++) { m.push().ry(t * (o.leger ? 0.5 : 1.6) + i * 2.0944).t(0, o.leger ? 0 : Math.sin(t * 2 + i) * 0.15, 0.72); poser(OS.orbite + i); m.pop(); } m.pop(); }
  m.pop();
}
window.M1_TOTEM = { totem, volume, OS };
})();
