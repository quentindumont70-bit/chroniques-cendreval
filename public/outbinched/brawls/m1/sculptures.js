// Figurines sculptées du M1 : chaque personnage est un seul volume souple, construit ici en code, sans image ni modèle importé.
// Repère : pieds en y = 0, face vers +z, bras le long du corps. La pose vient de figurines.js ; ce fichier ne décrit que la matière.
(() => { 'use strict';
const teinte = (h, k = 1) => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 1.25 * k);
const mel = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const lisse = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// Matières lues par le shader des figurines.
const MAT = 0, METAL = 1, TISSU = 2, PEAU = 3, CAMP = 4, LISERE = 5;
// Os : un sommet suit un os, ou un mélange de deux près d'une articulation.
const OS = { bassin: 0, torse: 1, tete: 2, cuisseD: 3, tibiaD: 4, cuisseG: 5, tibiaG: 6, brasD: 7, avantD: 8, brasG: 9, avantG: 10, armeD: 11, armeG: 12, dos: 13, dosBas: 14, pagne: 15, robe: 16, libre: 17 };
const NB_OS = 18, PAS = 14; // position, normale, couleur et lueur, os a, os b, poids de b, matière

class Argile {
  constructor(loin = false) { this.loin = loin; this.v = []; this.i = []; this.p = []; this.m = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]; this.a = 0; this.b = 0; this.f = null; }
  os(a, b = a, f = null) { this.a = a; this.b = b; this.f = f; return this; }
  push() { this.p.push(this.m); return this; }
  pop() { this.m = this.p.pop(); return this; }
  t(x, y, z) { const m = this.m; this.m = [m[0], m[1], m[2], m[0] * x + m[1] * y + m[2] * z + m[3], m[4], m[5], m[6], m[4] * x + m[5] * y + m[6] * z + m[7], m[8], m[9], m[10], m[8] * x + m[9] * y + m[10] * z + m[11]]; return this; }
  tourne(a, b, r) { const m = this.m, o = [...m], c = Math.cos(r), s = Math.sin(r); for (let i = 0; i < 12; i += 4) { o[i + a] = m[i + a] * c + m[i + b] * s; o[i + b] = m[i + b] * c - m[i + a] * s; } this.m = o; return this; }
  rx(r) { return this.tourne(1, 2, r); } ry(r) { return this.tourne(2, 0, r); } rz(r) { return this.tourne(0, 1, r); }
  s(x, y = x, z = x) { this.m = this.m.map((v, i) => v * [x, y, z, 1][i % 4]); return this; }
  deux(f) { for (const c of [1, -1]) { this.push().s(c, 1, 1); f(c); this.pop(); } return this; }
  /** Nappe de points nu × nv. Normales lissées, toujours tournées vers l'extérieur. */
  grille(P, nu, nv, c, o = {}) {
    const m = this.m, pts = [], W = nu + 1, k0 = this.v.length / PAS, n = [], pos = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = P(i / nu, j / nv, i, j); pts.push(q); pos.push([m[0] * q[0] + m[1] * q[1] + m[2] * q[2] + m[3], m[4] * q[0] + m[5] * q[1] + m[6] * q[2] + m[7], m[8] * q[0] + m[9] * q[1] + m[10] * q[2] + m[11]]); n.push([0, 0, 0]); }
    const idx = [], ajoute = (a, b, d) => { const A = pos[a], B = pos[b], D = pos[d], x = B[0] - A[0], y = B[1] - A[1], z = B[2] - A[2], X = D[0] - A[0], Y = D[1] - A[1], Z = D[2] - A[2], N = [y * Z - z * Y, z * X - x * Z, x * Y - y * X]; if (N[0] ** 2 + N[1] ** 2 + N[2] ** 2 < 1e-14) return; idx.push(a, b, d); for (const q of [a, b, d]) for (let t = 0; t < 3; t++) n[q][t] += N[t]; };
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * W + i, b = a + 1, d = a + W, e = d + 1; ajoute(a, d, b); ajoute(b, d, e); }
    if (o.boucle) for (let j = 0; j <= nv; j++) { const a = n[j * W], b = n[j * W + nu]; for (let t = 0; t < 3; t++) a[t] = b[t] = a[t] + b[t]; }
    if (o.poles) for (const j of [0, nv]) { const S = [0, 0, 0]; for (let i = 0; i <= nu; i++) for (let t = 0; t < 3; t++) S[t] += n[j * W + i][t]; for (let i = 0; i <= nu; i++) n[j * W + i] = [...S]; }
    let sens = 0; const g = [0, 1, 2].map((t) => pos.reduce((s, q) => s + q[t], 0) / pos.length), vers = o.vers && [m[0] * o.vers[0] + m[1] * o.vers[1] + m[2] * o.vers[2], m[4] * o.vers[0] + m[5] * o.vers[1] + m[6] * o.vers[2], m[8] * o.vers[0] + m[9] * o.vers[1] + m[10] * o.vers[2]];
    pos.forEach((q, k) => { for (let t = 0; t < 3; t++) sens += n[k][t] * (vers ? vers[t] : q[t] - g[t]); }); sens = sens < 0 ? -1 : 1;
    pos.forEach((q, k) => { const N = n[k], l = (Math.hypot(...N) || 1) * sens, i = k % W, j = (k / W) | 0, C = typeof c === 'function' ? c(i / nu, j / nv, j) : c, f = this.f ? this.f(q) : 0; this.v.push(q[0], q[1], q[2], N[0] / l, N[1] / l, N[2] / l, C[0], C[1], C[2], o.e || 0, this.a, this.b, f, o.mat || 0); });
    for (let q = 0; q < idx.length; q += 3) this.i.push(k0 + idx[q], k0 + idx[q + (sens < 0 ? 2 : 1)], k0 + idx[q + (sens < 0 ? 1 : 2)]); return this; // faces tournées vers l'extérieur : le dos n'est pas dessiné
  }
  /** Volume tourné : anneaux [y, rx, rz, x, z, éclat] de bas en haut. q = 2 ovale, plus = carré adouci. */
  tour(S, c, o = {}) {
    const n = this.loin ? Math.max(5, Math.round((o.n || 10) * 0.6)) : o.n || 10, e = 2 / (o.q || 2), R = (v) => Math.sign(v) * Math.abs(v) ** e, L = [[S[0][0], 0, 0, S[0][3], S[0][4], S[0][5]], ...S, [S[S.length - 1][0], 0, 0, S[S.length - 1][3], S[S.length - 1][4], S[S.length - 1][5]]];
    const corps = S, col = (j) => { const k = corps[j][5] ?? 1; return Array.isArray(c[0]) ? c[Math.min(j, c.length - 1)].map((v) => v * k) : c.map((v) => v * k); };
    const P = (T) => (u, v, i, j) => { const a = (i % n) / n * 6.28318 + (o.a || 0), r = T[j]; return [(r[3] || 0) + R(Math.sin(a)) * r[1], r[0], (r[4] || 0) + R(Math.cos(a)) * r[2]]; };
    this.grille(P(corps), n, corps.length - 1, (u, v, j) => col(j), { ...o, boucle: 1 });
    if (!o.ouvert) for (const [j, d] of [[0, -1], [S.length - 1, 1]]) if (S[j][1] > 0.012) { const T = d < 0 ? [L[0], L[1]] : [L[L.length - 2], L[L.length - 1]]; this.grille(P(T), n, 1, col(j), { ...o, vers: [0, d, 0] }); }
    return this;
  }
  boule(x, y, z, rx, ry, rz, c, o = {}) { if (this.loin) { if (Math.max(...[0, 1, 2].map((i) => Math.hypot(this.m[i], this.m[i + 4], this.m[i + 8]) * [rx, ry, rz][i])) < 0.045 && !o.e) return this; o = { ...o, n: 5, k: 3 }; } const k = o.k || 5, S = []; for (let i = 0; i <= k; i++) { const a = i / k * Math.PI; S.push([y - Math.cos(a) * ry, Math.sin(a) * rx, Math.sin(a) * rz, x, z]); } return this.grille((u, v, i, j) => { const n = o.n || 8, a = (i % n) / n * 6.28318, r = S[j]; return [r[3] + Math.sin(a) * r[1], r[0], r[4] + Math.cos(a) * r[2]]; }, o.n || 8, k, c, { ...o, boucle: 1, poles: 1 }); }
  /** Boudin le long d'un tracé : cornes, tresses, lianes, hampes. r nombre ou r(0-1). */
  boudin(P, r, c, o = {}) {
    const fin = Math.hypot(this.m[0], this.m[4], this.m[8]) * Math.max(...P.map((_, i) => (typeof r === 'function' ? r(i / (P.length - 1)) : r))); if (this.loin && fin < 0.0325) return this; // invisible de loin
    const n = this.loin ? 3 : o.n || 6, K = P.length - 1, F = []; let u = null;
    for (let j = 0; j <= K; j++) { const a = P[Math.max(0, j - 1)], b = P[Math.min(K, j + 1)], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, T = d.map((v) => v / l); if (!u) u = Math.abs(T[1]) < 0.9 ? [0, 1, 0] : [0, 0, 1]; const q = u[0] * T[0] + u[1] * T[1] + u[2] * T[2]; let N = u.map((v, t) => v - T[t] * q); const ln = Math.hypot(...N) || 1; N = N.map((v) => v / ln); u = N; F.push([N, [T[1] * N[2] - T[2] * N[1], T[2] * N[0] - T[0] * N[2], T[0] * N[1] - T[1] * N[0]]]); }
    const ray = typeof r === 'function' ? r : () => r, pl = o.plat || 1;
    return this.grille((x, y, i, j) => { const bout = j === 0 || j === K + 2, k = Math.min(K, Math.max(0, j - 1)), a = (i % n) / n * 6.28318, R = bout ? 0 : ray(k / K), [N, B] = F[k], p = P[k]; return [0, 1, 2].map((t) => p[t] + (N[t] * Math.cos(a) * pl + B[t] * Math.sin(a)) * R); }, n, K + 2, typeof c === 'function' ? (x, y, j) => c(Math.min(1, Math.max(0, (j - 1) / K))) : c, { ...o, boucle: 1 });
  }
  /** Plaque taillée dans un contour [x, y] vu de face : tranchant fin, biseau clair, méplat. */
  lame(C, ep, c, o = {}) {
    const n = C.length, g = o.centre || [0, 1].map((t) => C.reduce((s, q) => s + q[t], 0) / n), k = o.biseau ?? 0.7, B = o.bord || mel(c, [1, 1, 1], 0.32), fin = o.fin ?? 0.16;
    if (this.loin) { for (const z of [1, -1]) this.grille((u, v, i, j) => { const q = C[i % n]; return j ? [g[0], g[1], z * ep * 0.5] : [q[0], q[1], 0]; }, n, 1, (u, v) => (v ? c : mel(c, B, 0.6)), { ...o, vers: [0, 0, z] }); return this; }
    for (const z of [1, -1]) {
      for (let i = 0; i < n; i++) { const A = C[i], D = C[(i + 1) % n], I = (q) => [g[0] + (q[0] - g[0]) * k, g[1] + (q[1] - g[1]) * k]; const a = I(A), d = I(D), dx = D[0] - A[0], dy = D[1] - A[1], l = Math.hypot(dx, dy) || 1, mx = (A[0] + D[0]) / 2 - g[0], my = (A[1] + D[1]) / 2 - g[1], sg = mx * dy - my * dx > 0 ? 1 : -1;
        this.grille((u, v) => { const P = v ? [a, d] : [A, D]; const q = P[u]; return [q[0], q[1], z * ep * (v ? 0.5 : 0.5 * fin)]; }, 1, 1, B, { ...o, vers: [dy / l * sg * 0.6, -dx / l * sg * 0.6, z] }); }
      this.grille((u, v, i, j) => { const q = C[i % n]; return j ? [g[0], g[1], z * ep * (o.bombe || 0.5)] : [g[0] + (q[0] - g[0]) * k, g[1] + (q[1] - g[1]) * k, z * ep * 0.5]; }, n, 1, c, { ...o, vers: [0, 0, z] });
    }
    if (fin > 0.3) this.grille((u, v, i) => { const q = C[i % n]; return [q[0], q[1], (v - 0.5) * ep * fin]; }, n, 1, B, o); return this;
  }
  /** Étoffe à deux faces : P(u, v) décrit le dessus, doublure décalée vers l'intérieur. */
  etoffe(P, nu, nv, c, dbl, o = {}) { const ep = o.ep || 0.025, v = o.vers || [0, 0, -1]; this.grille(P, nu, nv, c, { mat: TISSU, ...o, vers: v }); return this.grille((a, b, i, j) => { const q = P(a, b, i, j); return [q[0] - v[0] * ep, q[1] - v[1] * ep, q[2] - v[2] * ep]; }, nu, nv, dbl, { mat: TISSU, ...o, vers: v.map((x) => -x) }); }
  anneau(x, y, z, r, e, c, o = {}) { const P = []; for (let i = 0; i <= (o.pas || 10); i++) { const a = i / (o.pas || 10) * 6.28318; P.push([x + Math.sin(a) * r, y, z + Math.cos(a) * r * (o.rz || 1)]); } return this.boudin(P, e, c, { n: 5, ...o }); }
  rendu() { return { loin: this.loin ? 1 : 0, v: new Float32Array(this.v), i: new Uint16Array(this.i), n: this.i.length }; }
}

// ---------- matières communes ----------
const FER = teinte('#a9b6c6'), FERS = teinte('#566174'), NOIRF = teinte('#333947'), OR = teinte('#f2b442'), BRONZE = teinte('#b9783a'), BOIS = teinte('#7a4d2a'), BOISF = teinte('#523320'), CUIR = teinte('#6b4226'), CUIRF = teinte('#432a1e'), OSS = teinte('#efe3c4'), OSF = teinte('#b9a684'), NOIR = teinte('#17141d'), BLANC = teinte('#fbf4e2'), CORDE = teinte('#d8b673'), DRAP = [1, 1, 1];
const M = { mat: METAL }, T = { mat: TISSU }, P = { mat: PEAU };

/** Repères du squelette, tirés des mêmes proportions que l'animation. */
const reperes = (D) => { const H = D.j + D.th; return { ...D, H, by: D.j + D.th * 0.88, ax: D.tw * 0.64, main: D.j + D.th * 0.88 - D.br * 0.88, coude: D.j + D.th * 0.88 - D.br * 0.46, genou: D.j * 0.5, cx: D.tw * 0.26, ty: H + D.hd * 0.52 }; };

/** Jambes : cuisse, genou souple, botte à semelle. */
function jambes(a, R, o) {
  const { j, cx, genou } = R, r = o.r, g = o.g || r * 0.78;
  for (const s of [1, -1]) {
    const k = s > 0 ? [OS.cuisseD, OS.tibiaD] : [OS.cuisseG, OS.tibiaG], f = (q) => 1 - lisse(genou - 0.05, genou + 0.05, q[1]);
    a.push().s(s, 1, 1).os(k[0], k[1], f);
    a.tour([[genou - 0.06, g * 0.86, g * 0.9, cx, 0, 0.8], [genou + 0.02, g, g * 1.06, cx, 0.012], [j * 0.74, r * 0.98, r * 1.04, cx], [j * 1.02, r * 1.06, r * 1.08, cx * 0.94, 0, 0.82]], o.c, { mat: o.mat ?? TISSU, n: 8 });
    a.os(k[1]); const b = o.botte || CUIR, h = o.haut || genou * 0.86, l = o.pied || r * 1.1;
    a.tour([[0.05, l * 0.72, l * 0.8, cx, 0], [h * 0.45, g * 0.78, g * 0.86, cx, 0, 0.9], [h * 0.8, g * 0.98, g * 1.04, cx], [h, g * 1.1, g * 1.14, cx]], b, { mat: o.matBotte ?? MAT, n: 8 });
    a.tour([[h * 0.9, g * 1.16, g * 1.2, cx], [h * 1.08, g * 1.2, g * 1.24, cx]], o.revers || mel(b, BLANC, 0.18), { mat: o.matRevers ?? MAT, n: 8 });
    a.tour([[0, l * 0.9, l * 1.42, cx, l * 0.5, 0.55], [0.035, l * 0.94, l * 1.48, cx, l * 0.5, 0.6], [0.04, l * 0.84, l * 1.34, cx, l * 0.5], [0.1, l * 0.76, l * 1.12, cx, l * 0.36], [0.15, l * 0.5, l * 0.6, cx, l * 0.08]], b, { mat: o.matBotte ?? MAT, n: 9, q: 2.5 });
    if (o.genouillere) { a.push().t(cx, genou + 0.015, g * 0.82).rx(-0.15); a.boule(0, 0, 0, g * 0.82, g * 0.95, g * 0.55, o.genouillere, { mat: o.matG ?? METAL, n: 7, k: 4 }); a.pop(); }
    a.pop();
  }
}
/** Bras : épaule ronde, coude souple, poing fermé. s = 1 main d'arme. */
function bras(a, R, s, o) {
  const { by, ax, coude, main } = R, r = o.r, k = s > 0 ? [OS.brasD, OS.avantD] : [OS.brasG, OS.avantG], f = (q) => 1 - lisse(coude - 0.05, coude + 0.05, q[1]), av = o.av || r * 0.92, c = o.c, ca = o.ca || c;
  a.push().s(s, 1, 1).os(k[0], k[1], f);
  a.tour([[coude - 0.03, r * 0.76, r * 0.78, ax], [coude + 0.06, r * 0.86, r * 0.88, ax], [by - (by - coude) * 0.42, r * (o.muscle || 1.02), r * (o.muscle || 1.02), ax + 0.005], [by - 0.02, r * 1.06, r * 1.08, ax - 0.01], [by + r * 0.6, r * 0.7, r * 0.72, ax - r * 0.3]], c, { mat: o.mat ?? TISSU, n: 8 });
  a.os(k[1]);
  a.tour([[main + 0.03, av * 0.66, av * 0.7, ax], [main + (coude - main) * 0.55, av * 0.98, av * 1.02, ax], [coude + 0.02, av * 0.84, av * 0.86, ax]], ca, { mat: o.matA ?? o.mat ?? TISSU, n: 8 });
  if (o.brassard) a.tour([[main + 0.05, av * 0.84, av * 0.88, ax], [main + (coude - main) * 0.7, av * 1.2, av * 1.22, ax], [main + (coude - main) * 0.82, av * 1.14, av * 1.16, ax]], o.brassard, { mat: o.matB ?? MAT, n: 8 });
  const p = o.poing || r * 0.9; // poing : quatre doigts repliés et un pouce
  a.boule(ax, main, 0.01, p * 0.86, p * 0.98, p * 0.98, o.main, { mat: o.matM ?? PEAU, n: 7, k: 4 });
  for (let i = 0; i < 2; i++) a.boudin([[ax - p * 0.5, main - p * 0.05 - i * p * 0.5, p * 0.7], [ax + p * 0.1, main - p * 0.05 - i * p * 0.5, p * 1.05], [ax + p * 0.62, main - p * 0.05 - i * p * 0.5, p * 0.62]], p * 0.27, o.main, { mat: o.matM ?? PEAU, n: 5 });
  a.pop();
}
/** Tête : crâne, mâchoire, arcade, yeux, nez, bouche. Tout est en fractions de h. */
function visage(a, R, o) {
  const h = R.hd, y = R.ty, w = o.w || 1, m = o.m || 1, z0 = 0.03, c = o.c, f = o.f || mel(c, teinte('#8a3a3a'), 0.3);
  a.os(OS.tete).push().t(0, y, z0).s(h);
  a.tour([[-0.64, 0.17 * m, 0.15 * m, 0, 0.17, 0.86], [-0.54, 0.31 * m, 0.29 * m, 0, 0.11, 0.92], [-0.34, 0.43 * (m + w) / 2, 0.42, 0, 0.05], [-0.06, 0.5 * w, 0.52, 0, 0.01], [0.2, 0.52 * w, 0.54], [0.42, 0.42 * w, 0.45, 0, -0.02], [0.56, 0.22 * w, 0.25, 0, -0.03], [0.6, 0, 0, 0, -0.03]], c, { mat: PEAU, n: 12 });
  a.deux(() => { // arcades et yeux francs, lisibles de loin
    a.push().t(0.215 * w, 0.045, 0.49).rz(o.incline ?? -0.12); a.boule(0, 0, 0, 0.115, 0.082, 0.05, o.blanc || BLANC, { n: 7, k: 3, e: 0.12, mat: MAT }); a.boule(-0.018, -0.004, 0.034, 0.055, 0.068, 0.03, o.iris || NOIR, { n: 6, k: 3, e: o.lueur || 0, mat: MAT }); a.pop();
    a.boudin([[0.05, 0.1 + (o.colere ? -0.03 : 0.02), 0.535], [0.2 * w, 0.165, 0.525], [0.4 * w, 0.12 + (o.colere ? 0.06 : 0), 0.38]], o.arcade || 0.05, o.sourcil || f, { n: 5, mat: o.sourcil ? MAT : PEAU });
  });
  if (o.nez !== 0) { const n = o.nez || 1; a.boudin([[0, 0.08, 0.5], [0, -0.06, 0.58 + 0.06 * n], [0, -0.16, 0.6 + 0.14 * n], [0, -0.2, 0.52]], (q) => [0.05, 0.06, 0.088, 0.05][Math.round(q * 3)] * (0.7 + n * 0.35), mel(c, f, 0.35), { mat: PEAU, n: 6 }); }
  if (o.bouche !== 0) { const q = o.sourire || 0; a.boudin([[-0.17 * m, -0.35 + q, 0.4], [0, -0.375, 0.47], [0.17 * m, -0.35 + q * (o.coin ?? 1), 0.4]], 0.024, teinte('#5a2026'), { n: 4, mat: MAT }); if (o.dents) a.boudin([[-0.13 * m, -0.345 + q * 0.7, 0.425], [0, -0.355, 0.478], [0.13 * m, -0.345 + q * 0.7, 0.425]], 0.022, BLANC, { n: 4, e: 0.1, mat: MAT }); }
  if (o.oreilles === 'pointe' || o.oreilles === 'longue') { const L = o.oreilles === 'longue' ? 1 : 0.55; a.deux(() => { a.push().t(0.44 * w, 0.02, -0.04).ry(0.5).rz(0.32); a.lame([[0, -0.17 * (0.6 + L * 0.4)], [0.34 * L, -0.15 * L], [0.98 * L, 0.06], [0.5 * L, 0.17 * (0.7 + L * 0.4)], [0, 0.17]], 0.1, c, { mat: PEAU, bord: mel(c, f, 0.2), centre: [0.28 * L, 0], biseau: 0.66, bombe: 0.16 }); a.pop(); }); }
  else if (o.oreilles !== 0) a.deux(() => a.boule(0.5 * w, 0.0, -0.02, 0.07, 0.12, 0.09, c, { ...P, n: 6, k: 4 }));
  a.pop();
}
/** Torse en tonneau, taille resserrée, raccord souple au bassin. */
function torse(a, R, o) {
  const { j, th, tw, td, H } = R, q = o.q || 2.5, L = o.l || 1;
  a.os(OS.bassin, OS.torse, (q) => lisse(j - 0.02, j + th * 0.3, q[1]));
  a.tour([[j - 0.07, tw * 0.36, td * 0.44, 0, 0, 0.72], [j + th * 0.04, tw * 0.44 * (o.taille || 1), td * 0.52, 0, 0, 0.86], [j + th * 0.26, tw * 0.41 * (o.taille || 1), td * 0.5 * (o.ventre || 1), 0, (o.ventre ? 0.03 : 0), 0.94], [j + th * 0.5, tw * 0.48 * L, td * 0.56, 0, 0.012], [j + th * 0.74, tw * 0.53 * L, td * 0.57, 0, 0.012], [j + th * 0.92, tw * 0.47 * L, td * 0.46, 0, 0], [H + 0.01, tw * 0.25, td * 0.34, 0, 0], [H + R.hd * 0.14, R.hd * 0.24, R.hd * 0.26, 0, 0.01, 0.8]], o.c, { mat: o.mat ?? TISSU, n: 12, q });
}
const ceinture = (a, R, c, b, o = {}) => { const { j, th, tw, td } = R; a.os(OS.bassin, OS.torse, () => 0.3); a.tour([[j + th * 0.0, tw * 0.47 * (o.l || 1), td * 0.56 * (o.p || 1), 0, o.z || 0], [j + th * 0.13, tw * 0.47 * (o.l || 1), td * 0.56 * (o.p || 1), 0, o.z || 0]], c, { mat: MAT, n: 12, q: 2.5 }); a.push().t(0, j + th * 0.065, td * 0.57 * (o.p || 1) + (o.z || 0)); a.lame([[-0.075, -0.06], [0.075, -0.06], [0.085, 0], [0.075, 0.06], [-0.075, 0.06], [-0.085, 0]], 0.05, b, { mat: METAL, fin: 0.6, e: o.lueur || 0 }); a.pop(); };
/** Étoffe de camp des troupes : cape courte au dos et pagne devant, teints par le moteur de rendu. Absente des portraits. */
function etoffeCamp(a, R, o = {}) {
  const { H, tw, td, th, j } = R, y0 = H - th * 0.03, l = o.long || th * 1.12, w = tw * (o.large || 0.44), z = -td * (o.z || 0.62), F = (v) => lisse(0.25, 0.75, v);
  if (!o.sansDos) {
    a.os(OS.dos, OS.dosBas, (q) => F((y0 - q[1]) / l));
    const S = (u, v) => { const x = (u - 0.5) * 2; return [x * w * (0.86 + v * 0.3), y0 - v * l - (v > 0.98 ? (Math.round(u * 8) % 2 ? 0.05 : 0) : 0), z - Math.cos(x * 1.35) * td * 0.1 - v * 0.05 + Math.cos(x * 9) * 0.034 * v]; };
    a.etoffe(S, 8, 4, (u, v) => DRAP.map((k) => k * (0.72 + 0.28 * Math.abs(Math.cos(u * 14))) * (1 - v * 0.14)), [0.45, 0.45, 0.45], { mat: CAMP });
    const B = (v0, v1) => a.grille((u, v, i, k) => { const q = S(u, v0 + (v1 - v0) * v); q[2] -= 0.014; return q; }, 8, 1, DRAP, { mat: LISERE, vers: [0, 0, -1] }); B(0.86, 0.95);
    a.push().t(0, y0 - l * 0.45, z - td * 0.12 - 0.045); a.lame([[0, -w * 0.4], [w * 0.34, 0], [0, w * 0.4], [-w * 0.34, 0]], 0.03, DRAP, { mat: LISERE, bord: DRAP, fin: 0.5 }); a.pop();
  }
  a.os(OS.pagne); const pz = td * (o.pz || 0.56), py = j + th * 0.02, pl = o.pagne || R.j * 0.56, pw = tw * 0.17;
  a.etoffe((u, v) => [(u - 0.5) * 2 * pw * (1 + v * 0.15), py - v * pl - (v > 0.98 && u === 0.5 ? 0.06 : 0), pz + 0.02 + v * 0.03], 2, 3, (u, v) => DRAP.map((k) => k * (v > 0.8 ? 0.7 : 1)), [0.45, 0.45, 0.45], { mat: CAMP, vers: [0, 0, 1] });
}
/** Robe : jupe plissée qui part de la taille et suit le pas. */
function robe(a, R, c, ourlet, o = {}) {
  const { j, th, tw, td } = R, h = j + th * 0.1, w = o.w || 1, N = 16, plis = o.plis ?? 0.07, bas = o.bas ?? 0.03, k0 = (v) => 1 + (o.evase || 0.62) * v ** 1.15;
  const S = (e) => (u, v, i) => { const a1 = (i % N) / N * 6.28318, p = 1 + (i % 2 ? plis : -plis) * v, y = h - v * (h - bas) - (o.dechire && v > 0.98 ? -((i * 7) % 5) * 0.035 : 0); return [Math.sin(a1) * tw * 0.44 * w * k0(v) * p * e, y, Math.cos(a1) * td * 0.56 * w * (k0(v) + v * 0.42) * p * e]; };
  a.os(OS.bassin, OS.robe, (q) => lisse(h, h * 0.45, q[1]) * 0.999);
  a.grille(S(1), N, 5, (u, v) => { const k = (Math.round(u * N) % 2 ? 1.06 : 0.74 + (1 - v) * 0.2); return (v > 0.9 ? ourlet : c).map((q) => q * k); }, { mat: TISSU, boucle: 1 });
  a.grille(S(0.93), N, 2, c.map((q) => q * 0.3), { mat: TISSU, boucle: 1, vers: [0, -1, 0] });
  if (o.panneau) { const q0 = o.panneau; a.etoffe((u, v) => { const x = (u - 0.5) * 2, r = k0(v) + v * 0.42; return [x * tw * 0.15 * (1 + v * 0.5), h - v * (h - bas - 0.04), td * 0.56 * w * r * 1.04 - Math.abs(x) * 0.015]; }, 2, 4, (u, v) => (v > 0.85 ? o.bordure || ourlet : q0), q0, { vers: [0, 0, 1], ep: 0.02 }); }
}
/** Hampe de bâton : tenue inclinée, comme les gestes l'attendent. */
const hampe = (a, f) => { a.os(OS.armeD).push().rx(-0.75); f(); a.pop(); };
const long = (z0, z1, n, x = () => 0, y = () => 0) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [x(t), y(t), z0 + (z1 - z0) * t]; });

// ---------- armes ----------
const ARME = {
  epee(a) { a.os(OS.armeD); a.boudin(long(-0.13, 0.13, 4), (t) => 0.035 + (t > 0.3 && t < 0.7 ? 0.006 : 0), CUIRF, { n: 6 }); a.boule(0, 0, -0.16, 0.055, 0.055, 0.045, OR, { ...M, n: 7, k: 4 });
    a.boudin([[0, -0.21, 0.19], [0, -0.1, 0.15], [0, 0.1, 0.15], [0, 0.21, 0.19]], (t) => 0.036 + Math.abs(t - 0.5) * 0.03, OR, { ...M, n: 6 }); a.boule(0.03, 0, 0.15, 0.03, 0.04, 0.04, teinte('#35b8ff'), { n: 6, k: 3, e: 0.5 });
    a.push().t(0, 0, 0).ry(-Math.PI / 2); a.lame([[0.17, -0.068], [0.5, -0.078], [0.92, -0.062], [1.16, 0], [0.92, 0.062], [0.5, 0.078], [0.17, 0.068]], 0.055, teinte('#c5d6ea'), { ...M, biseau: 0.46, centre: [0.62, 0], bord: teinte('#f4fbff') }); a.pop(); },
  hache(a, o = {}) { const s = o.s || 1; a.os(o.os || OS.armeD); a.boudin(long(-0.2, 0.82 * s, 5, () => 0, (t) => Math.sin(t * 3) * 0.02), 0.034 * s, BOIS, { n: 6 }); a.boudin([[0, 0, 0.56 * s], [0, 0, 0.78 * s]], 0.06 * s, o.fer || FERS, { ...M, n: 6 });
    a.push().t(0, 0, 0.67 * s).ry(-Math.PI / 2); const q = (x, y) => [x * s, y * s];
    a.lame([q(-0.07, 0.03), q(-0.11, 0.17), q(-0.25, 0.33), q(-0.1, 0.43), q(0.07, 0.45), q(0.2, 0.39), q(0.29, 0.27), q(0.12, 0.16), q(0.07, 0.03)], 0.075 * s, o.lame || FER, { ...M, centre: q(0.01, 0.25), biseau: 0.62, bord: o.bord || teinte('#eef5fb') }); a.lame([q(-0.06, -0.03), q(0.06, -0.03), q(0.03, -0.2), q(-0.03, -0.2)], 0.07 * s, o.fer || FERS, M); a.pop(); },
  pioche(a) { a.os(OS.armeD); a.boudin(long(-0.24, 0.8, 4), 0.036, BOIS, { n: 6 }); a.boudin([[0, 0, 0.62], [0, 0, 0.8]], 0.075, BRONZE, { ...M, n: 6 }); a.boudin([[0, -0.47, 0.54], [0, -0.3, 0.67], [0, 0, 0.72], [0, 0.3, 0.67], [0, 0.47, 0.54]], (t) => 0.014 + 0.055 * (1 - Math.abs(t - 0.5) * 2), FER, { ...M, n: 5 }); },
  dague(a, os) { a.os(os); a.boudin(long(-0.09, 0.09, 2), 0.03, CUIRF, { n: 5 }); a.boudin([[0, -0.085, 0.1], [0, 0.085, 0.1]], 0.026, OR, { ...M, n: 5 }); a.push().ry(-Math.PI / 2); a.lame([[0.11, -0.045], [0.3, -0.05], [0.5, 0.05], [0.56, 0.15], [0.38, 0.09], [0.11, 0.05]], 0.045, FER, { ...M, centre: [0.3, 0.02], biseau: 0.5, bord: teinte('#f1f8fb') }); a.pop(); },
  massue(a) { a.os(OS.armeD); const c = teinte('#3f2a20'); a.boudin([[0, 0, -0.24], [0, 0, 0.1], [0, 0.01, 0.4], [0, 0.02, 0.62], [0, 0.02, 0.9], [0, 0.01, 1.04]], (t) => [0.045, 0.045, 0.075, 0.15, 0.2, 0.13][Math.round(t * 5)], (t) => c.map((v) => v * (0.8 + t * 0.35)), { n: 8 }); for (const z of [0.56, 0.86]) { const P2 = []; for (let i = 0; i <= 8; i++) { const q = i / 8 * 6.283, r = z > 0.7 ? 0.205 : 0.145; P2.push([Math.sin(q) * r, 0.02 + Math.cos(q) * r, z]); } a.boudin(P2, 0.03, teinte('#8a5f4a'), { ...M, n: 4 }); }
    for (let i = 0; i < 7; i++) { const q = i * 2.4, z = 0.68 + (i % 3) * 0.12, x = Math.sin(q), y = Math.cos(q); a.boudin([[x * 0.15, 0.02 + y * 0.15, z], [x * 0.33, 0.02 + y * 0.33, z + 0.02]], (t) => (a.loin ? 0.06 : 0.045) * (1 - t) + 0.002, OSS, { n: 5 }); } },
  baton(a, c, f) { hampe(a, () => { a.boudin(long(-0.72, 0.9, 7, (t) => Math.sin(t * 9) * 0.018, (t) => Math.cos(t * 7) * 0.014), (t) => 0.03 + 0.012 * Math.sin(t * 20) ** 2, c, { n: 6 }); f(); }); },
};
/** Écu rond cerclé, porté sur l'avant-bras gauche. */
function ecuRond(a, c, r, umbo, o = {}) {
  a.os(OS.armeG).push().t(-0.13, 0.02, 0.12).ry(-Math.PI / 2); const N = 14;
  a.grille((u, v, i) => { const q = (i % N) / N * 6.28318, k = r * v; return [Math.sin(q) * k, Math.cos(q) * k, 0.1 * (1 - v * v) + 0.02]; }, N, 3, (u, v) => (v > 0.9 ? c.map((x) => x * 0.7) : Math.floor(u * 7) % 2 ? c : c.map((x) => x * 0.84)), { mat: o.mat ?? MAT, vers: [0, 0, 1] });
  a.grille((u, v, i) => { const q = (i % N) / N * 6.28318; return [Math.sin(q) * r * v, Math.cos(q) * r * v, 0]; }, N, 1, BOISF, { vers: [0, 0, -1] });
  const Pt = []; for (let i = 0; i <= N; i++) { const q = i / N * 6.28318; Pt.push([Math.sin(q) * r, Math.cos(q) * r, 0.02]); } a.boudin(Pt, 0.042, FERS, { ...M, n: 5 }); a.boule(0, 0, 0.11, 0.1, 0.1, 0.08, umbo, { ...M, n: 8, k: 4 });
  for (let i = 0; i < 6; i++) { const q = i / 6 * 6.283 + 0.3; a.boule(Math.sin(q) * r * 0.78, Math.cos(q) * r * 0.78, 0.065, 0.03, 0.03, 0.025, FER, { ...M, n: 5, k: 3 }); } a.pop();
}
const epauliere = (a, R, s, c, o = {}) => { const k = o.k || 1, r = R.tw * 0.27 * k; a.os(OS.torse, s > 0 ? OS.brasD : OS.brasG, () => 0.45); a.push().s(s, 1, 1).t(R.ax + 0.01, R.by + 0.05, 0).rz(-(o.pente ?? 0.38));
  for (let i = (o.n || 2) - 1; i >= 0; i--) a.tour([[-r * (0.62 + i * 0.42), r * (1.02 + i * 0.06), r * (1.16 + i * 0.04)], [-r * (0.28 + i * 0.4), r * (1 + i * 0.05), r * (1.14 + i * 0.03)], [r * (0.22 - i * 0.3), r * 0.74, r * 0.86], [r * (0.46 - i * 0.3), r * 0.3, r * 0.36]], i ? c.map((v) => v * 0.72) : c, { mat: o.mat ?? METAL, n: 10 });
  a.tour([[-r * 0.68, r * 1.06, r * 1.2], [-r * 0.54, r * 1.1, r * 1.24], [-r * 0.44, r * 1.04, r * 1.18]], o.bord || OR, { mat: o.matBord ?? METAL, n: 10 }); if (o.f) o.f(r); a.pop(); };
const fiole = (a, x, y, z, k, c) => { a.push().t(x, y, z).s(k); a.tour([[-0.1, 0.05, 0.05], [-0.07, 0.088, 0.088], [0.0, 0.1, 0.1], [0.06, 0.07, 0.07], [0.09, 0.034, 0.034], [0.13, 0.034, 0.034]], c.map((v, i) => v * (i ? 0.82 : 1)), { e: 0.42, n: 7, mat: MAT }); a.tour([[0.12, 0.045, 0.045], [0.17, 0.04, 0.04]], BOIS, { n: 6 }); a.pop(); };
/** Sangle en bandoulière posée sur la poitrine puis le dos. */
const bandouliere = (a, R, c, s = 1, e = 0.035, k = 1.05) => { a.os(OS.torse); const { j, th, tw, td } = R, Pt = []; for (let i = 0; i <= 12; i++) { const q = i / 12 * 6.28318, x = Math.sin(q); Pt.push([s * x * tw * 0.5 * k, j + th * (0.55 + x * 0.36), Math.cos(q) * td * 0.6 * k + 0.012]); } a.boudin(Pt, e, c, { n: 5, plat: 1.5 }); return Pt; };

// ---------- personnages ----------
const MODELES = {
  // Ranulf, éclaireur des cimes : heaume ouvert à cimier ambre, harnois bleu acier cerclé d'or, cape au losange, corde et piolet de montagne.
  sevan_leader(a, R) {
    const { j, th, tw, td, H, hd, ty, by, ax } = R, AC = teinte('#4f78a8'), ACS = teinte('#2b4468'), BL = teinte('#1c4f8c'), LA = teinte('#e9ddc4'), BARBE = teinte('#8a4b28'), PE = teinte('#e2a47c');
    jambes(a, R, { r: 0.1, g: 0.088, c: ACS, mat: TISSU, botte: CUIR, revers: LA, matRevers: TISSU, pied: 0.088, genouillere: OR });
    torse(a, R, { c: BL, l: 1.02, taille: 0.96 });
    a.os(OS.torse); // plastron bombé à arête, gorgerin et filets d'or
    a.tour([[j + th * 0.3, tw * 0.44, td * 0.56, 0, 0.02, 0.85], [j + th * 0.5, tw * 0.5, td * 0.66, 0, 0.022], [j + th * 0.72, tw * 0.53, td * 0.68, 0, 0.016], [j + th * 0.9, tw * 0.42, td * 0.52, 0, 0.0]], AC, { ...M, n: 12, q: 2.3 });
    a.boudin([[0, j + th * 0.3, td * 0.6], [0, j + th * 0.56, td * 0.74], [0, j + th * 0.78, td * 0.69]], 0.022, OR, { ...M, n: 5 });
    a.deux(() => a.boudin([[0.01, j + th * 0.34, td * 0.6], [tw * 0.26, j + th * 0.42, td * 0.52], [tw * 0.45, j + th * 0.44, td * 0.2]], 0.02, OR, { ...M, n: 5 }));
    a.tour([[H - 0.035, tw * 0.33, td * 0.5, 0, 0.005], [H + 0.035, hd * 0.44, hd * 0.47, 0, 0.01], [H + 0.065, hd * 0.47, hd * 0.5, 0, 0.01]], OR, { ...M, n: 10 });
    ceinture(a, R, CUIR, OR, { l: 1.04, p: 1.06, lueur: 0.15 });
    a.os(OS.bassin, OS.cuisseD, () => 0.5); for (const s of [1, -1]) { a.os(OS.bassin, s > 0 ? OS.cuisseD : OS.cuisseG, () => 0.55); for (let i = 0; i < 2; i++) { a.push().s(s, 1, 1).t(tw * (0.19 + i * 0.17), j - 0.07, td * (0.5 - i * 0.28)).ry(0.35 + i * 0.75).rx(-0.16); a.lame([[-0.075, -0.13], [0, -0.17], [0.075, -0.13], [0.08, 0.1], [-0.08, 0.1]], 0.045, AC, { ...M, bord: OR, biseau: 0.76, fin: 0.5 }); a.pop(); } }
    // corde lovée et piolet, son métier de montagnard
    a.os(OS.bassin); a.push().t(tw * 0.5, j - 0.03, -0.05).rz(Math.PI / 2 - 0.15); for (const k of [0, 1]) a.anneau(0, k * 0.045 - 0.02, 0, 0.115 - k * 0.01, 0.027, k ? CORDE : CORDE.map((v) => v * 0.8), { pas: 9 }); a.pop();
    a.os(OS.bassin).push().t(-tw * 0.47, j - 0.06, -0.06).rz(0.12).rx(0.15); a.boudin([[0, -0.24, 0], [0, 0.14, 0]], 0.02, BOIS, { n: 5 }); a.boudin([[0, 0.08, 0.15], [0, 0.14, 0.05], [0, 0.14, -0.04], [0, 0.09, -0.12]], (t) => 0.012 + 0.018 * (1 - Math.abs(t * 2 - 1)), FER, { ...M, n: 5 }); a.pop();
    for (const s of [1, -1]) { bras(a, R, s, { r: 0.083, c: BL, ca: ACS, main: CUIR, matM: MAT, brassard: AC, matB: METAL, poing: 0.082 }); epauliere(a, R, s, AC, { k: 1.12, n: 3, bord: OR, f: (r) => { a.tour([[-r * 0.06, r * 0.93, r * 1.06], [r * 0.24, r * 0.78, r * 0.9], [r * 0.5, r * 0.34, r * 0.42]], OR, { ...M, n: 10 }); } }); }
    // cape : losange d'or, bords lourds
    const y0 = H + 0.01, l = H * 0.84, z = -td * 0.62, F = (v) => lisse(0.2, 0.8, v), S = (u, v) => { const x = (u - 0.5) * 2; return [x * tw * (0.47 + v * 0.3) + Math.sin(v * 5 + 0.6) * 0.012, y0 - v * l + x * x * v * 0.08, z + 0.1 - Math.cos(x * 1.45) * (0.17 + v * 0.07) - v * 0.07 + Math.cos(x * 9.4) * 0.042 * v]; };
    a.os(OS.dos, OS.dosBas, (q) => F((y0 - q[1]) / l)); a.etoffe(S, 12, 6, (u, v) => { const k = 0.66 + 0.34 * (0.5 - 0.5 * Math.cos((u - 0.5) * 18.8)); return BL.map((q) => q * 1.25 * k * (1.06 - v * 0.2)); }, teinte('#7f96ad'), {}); for (const [u0, u1] of [[0, 0.055], [0.945, 1]]) a.grille((u, v) => { const q = S(u0 + (u1 - u0) * u, v); q[2] -= 0.014; return q; }, 1, 6, OR.map((q) => q * 0.85), { ...T, vers: [0, 0, -1] });
    a.grille((u, v) => { const q = S(u, 0.93 + v * 0.05); q[2] -= 0.014; return q; }, 12, 1, OR.map((q) => q * 0.85), { ...T, vers: [0, 0, -1] });
    a.push().t(0, y0 - l * 0.42, z - 0.13); a.lame([[0, -0.2], [0.15, 0], [0, 0.2], [-0.15, 0]], 0.03, OR, { ...M, bord: OR, biseau: 0.66, fin: 0.5 }); a.lame([[0, -0.1], [0.075, 0], [0, 0.1], [-0.075, 0]], 0.05, ACS, { ...M, bord: ACS, fin: 0.5 }); a.pop();
    a.os(OS.torse); a.deux(() => { a.boule(tw * 0.34, H - 0.015, td * 0.42, 0.045, 0.045, 0.03, OR, { ...M, n: 7, k: 3 }); }); // fibules
    a.boudin([[-tw * 0.52, H - 0.01, -td * 0.3], [-tw * 0.3, H + 0.055, -td * 0.55], [0, H + 0.07, -td * 0.62], [tw * 0.3, H + 0.055, -td * 0.55], [tw * 0.52, H - 0.01, -td * 0.3]], 0.07, LA, { ...T, n: 6 }); // col de laine
    visage(a, R, { c: PE, sourcil: BARBE, nez: 0.9, iris: teinte('#1f4a7a'), sourire: 0.02 });
    a.os(OS.tete).push().t(0, ty, 0.03).s(hd); // barbe courte et heaume ouvert
    a.tour([[-0.84, 0.05, 0.05, 0, 0.3], [-0.68, 0.25, 0.2, 0, 0.24], [-0.5, 0.4, 0.33, 0, 0.17], [-0.34, 0.47, 0.4, 0, 0.1], [-0.2, 0.5, 0.36, 0, 0.0]], BARBE, { n: 10 }); a.boudin([[-0.2, -0.3, 0.5], [0, -0.25, 0.58], [0.2, -0.3, 0.5]], 0.055, BARBE.map((v) => v * 1.15), { n: 5 });
    a.tour([[0.16, 0.6, 0.63, 0, -0.02], [0.3, 0.6, 0.63, 0, -0.02], [0.5, 0.52, 0.55, 0, -0.03], [0.68, 0.34, 0.38, 0, -0.04], [0.78, 0.08, 0.1, 0, -0.05]], AC, { ...M, n: 12 }); a.tour([[0.12, 0.63, 0.66, 0, -0.02], [0.24, 0.645, 0.675, 0, -0.02]], OR, { ...M, n: 12 });
    a.boudin([[0, 0.24, 0.64], [0, 0.0, 0.665], [0, -0.14, 0.66]], (t) => 0.05 - t * 0.012, OR, { ...M, n: 5 });
    a.tour([[-0.44, 0.4, 0.34, 0, -0.22], [-0.2, 0.55, 0.45, 0, -0.16], [0.16, 0.59, 0.5, 0, -0.14]], ACS, { ...M, n: 12 }); a.deux(() => { a.push().t(0.55, -0.16, 0.2).ry(1.15); a.lame([[-0.18, 0.3], [0.17, 0.3], [0.12, -0.12], [0.0, -0.34], [-0.14, -0.2]], 0.07, AC, { ...M, bord: OR, biseau: 0.74, fin: 0.5 }); a.pop(); });
    a.os(OS.tete, OS.libre, (q) => lisse(ty + hd * 0.5, ty + hd * 1.1, q[1]) * 0.6 + lisse(0, -0.45, q[2]) * 0.4); const PL = teinte('#ff8a2e'), PR = teinte('#d9402c');
    a.boudin([[0, 0.66, 0.42], [0, 0.86, 0.3], [0, 1.02, 0.02], [0, 1.0, -0.34], [0, 0.78, -0.66], [0, 0.42, -0.86]], (t) => [0.05, 0.12, 0.17, 0.18, 0.14, 0.02][Math.round(t * 5)], (t) => mel(PL, PR, t), { ...T, n: 7, plat: 1.25 }); a.boudin([[0, 0.5, 0.56], [0, 0.72, 0.36], [0, 0.82, 0], [0, 0.74, -0.34]], 0.055, OR, { ...M, n: 5 }); a.pop();
    ARME.epee(a);
    a.os(OS.armeG).push().t(-0.15, -0.02, 0.1).ry(-Math.PI / 2); a.lame([[-0.27, 0.3], [0, 0.37], [0.27, 0.3], [0.29, 0], [0.17, -0.29], [0, -0.46], [-0.17, -0.29], [-0.29, 0]], 0.1, teinte('#2f7fd0'), { ...M, bord: OR, biseau: 0.8, bombe: 1.15, fin: 0.4, centre: [0, 0] }); a.push().t(0, 0, 0.06); a.lame([[0, -0.2], [0.13, 0], [0, 0.2], [-0.13, 0]], 0.05, OR, { ...M, bord: OR, biseau: 0.6 }); a.pop().pop();
  },
  // Gorlok, orc de première ligne : hache à une main, petit bouclier rond, cuir épais terre cuite et fer, peintures tribales.
  gorlok(a, R) {
    const { j, th, tw, td, H, hd, ty } = R, V = teinte('#6b8f42'), TC = teinte('#b9552c'), TF = teinte('#7d3520'), PEINT = teinte('#e8dcc0');
    jambes(a, R, { r: 0.145, g: 0.12, c: TF, botte: CUIRF, revers: OSF, matRevers: TISSU, pied: 0.125, genouillere: FERS });
    torse(a, R, { c: V, mat: PEAU, l: 1.06, ventre: 1.04 });
    a.os(OS.torse); a.tour([[j + th * 0.1, tw * 0.44, td * 0.56, 0, 0.02, 0.8], [j + th * 0.34, tw * 0.46, td * 0.6, 0, 0.025], [j + th * 0.6, tw * 0.535, td * 0.64, 0, 0.02], [j + th * 0.82, tw * 0.53, td * 0.6, 0, 0.008], [j + th * 0.94, tw * 0.4, td * 0.47]], TC, { n: 12, q: 2.5 }); for (let i = 0; i < 12; i++) { const q = i / 12 * 6.283; a.push().ry(q).t(0, H - 0.02, tw * 0.37 - Math.abs(Math.cos(q)) * tw * 0.06).rx(-0.75); a.lame([[-0.085, 0.08], [0.085, 0.08], [0.05, -0.1], [0, -0.17 - (i % 2) * 0.04], [-0.05, -0.1]], 0.06, i % 2 ? OSF : OSF.map((v) => v * 0.75), { ...T, bombe: 1.1 }); a.pop(); }
    for (let i = 0; i < 3; i++) a.boudin([[-tw * 0.3, j + th * (0.24 + i * 0.16), td * 0.5], [0, j + th * (0.2 + i * 0.16), td * (0.62 + i * 0.015)], [tw * 0.3, j + th * (0.24 + i * 0.16), td * 0.5]], 0.024, TF, { n: 4 });
    bandouliere(a, R, CUIRF, -1, 0.045, 1.08); a.push().t(0.02, j + th * 0.6, td * 0.7); a.lame([[-0.09, 0], [0, -0.1], [0.09, 0], [0, 0.1]], 0.06, FER, { ...M, fin: 0.5 }); a.pop();
    ceinture(a, R, CUIRF, FER, { p: 1.1, l: 1.04 }); a.os(OS.bassin); a.deux(() => { a.push().t(tw * 0.3, j - 0.09, td * 0.34).ry(0.6); a.lame([[-0.1, 0.1], [0.1, 0.1], [0.09, -0.14], [0, -0.2], [-0.09, -0.12]], 0.045, TC, { bord: TF, fin: 0.5 }); a.pop(); });
    for (const s of [1, -1]) { bras(a, R, s, { r: 0.13, c: V, mat: PEAU, main: V, brassard: FERS, matB: METAL, muscle: 1.14, poing: 0.118 }); epauliere(a, R, s, FERS, { k: 1.06, bord: TC, matBord: MAT, f: (r) => { for (const [x, y] of [[0.5, 0.1], [0.05, 0.42]]) a.boudin([[r * x, r * y, 0], [r * (x + 0.34), r * (y + 0.52), 0]], (t) => 0.05 * (1 - t) + 0.003, OSS, { n: 6 }); } }); }
    tetOrc(a, R, V, { arcade: 0.075 }); a.os(OS.tete).push().t(0, ty, 0.03).s(hd);
    a.tour([[0.2, 0.55, 0.58, 0, -0.01], [0.34, 0.55, 0.58, 0, -0.01]], FERS, { ...M, n: 12 }); a.push().t(0, 0.3, 0.58); a.lame([[-0.13, -0.1], [0.13, -0.1], [0.08, 0.17], [0, 0.26], [-0.08, 0.17]], 0.1, FER, { ...M, fin: 0.5 }); a.pop();
    a.deux(() => a.boudin([[0.3, -0.1, 0.46], [0.38, -0.3, 0.37]], 0.035, PEINT, { n: 4 })); a.os(OS.tete, OS.libre, () => 0.5); a.boudin([[0, 0.55, -0.1], [0, 0.82, -0.22], [0, 0.78, -0.5], [0, 0.45, -0.7], [0, 0.1, -0.72]], (t) => [0.14, 0.13, 0.14, 0.11, 0.02][Math.round(t * 4)], teinte('#2b1d20'), { n: 6 }); a.boudin([[0, 0.66, -0.15], [0, 0.72, -0.18]], 0.17, TC, { n: 7 }); a.pop();
    ARME.hache(a, { s: 1.12 }); ecuRond(a, TC, 0.36, FER); etoffeCamp(a, R, { large: 0.42 });
  },
  // Bramm, mineur nain : casque à lampe, barbe tressée, pioche lourde, tablier de cuir et bottes ferrées.
  bramm(a, R) {
    const { j, th, tw, td, H, hd, ty } = R, AR = teinte('#5d738c'), ARF = teinte('#3b4a5e'), BA = teinte('#b4562a'), PE = teinte('#dfa07a'), LAI = teinte('#f0b43c');
    jambes(a, R, { r: 0.13, g: 0.118, c: ARF, botte: CUIR, revers: FERS, matRevers: METAL, pied: 0.128, haut: 0.15 });
    torse(a, R, { c: AR, l: 1.02, ventre: 1.16, taille: 1.1 }); a.os(OS.torse, OS.bassin, (q) => 1 - lisse(j, j + th * 0.3, q[1]));
    a.etoffe((u, v) => { const x = (u - 0.5) * 2; return [x * tw * (0.3 + v * 0.06), j + th * 0.82 - v * (th * 0.82 + 0.17), td * (0.62 + Math.sin(Math.min(1, v * 1.25) * 3) * 0.06) * Math.cos(x * 0.62) + 0.02]; }, 6, 5, (u, v) => CUIR.map((k) => k * (v > 0.9 ? 1.35 : 1.05)), CUIRF, { vers: [0, 0, 1], mat: MAT });
    a.os(OS.torse); a.deux(() => a.boudin([[tw * 0.27, j + th * 0.78, td * 0.52], [tw * 0.3, H, td * 0.2], [tw * 0.25, H - 0.02, -td * 0.42], [tw * 0.08, j + th * 0.55, -td * 0.66], [-tw * 0.16, j + th * 0.14, -td * 0.62]], 0.036, CUIRF, { n: 5 })); ceinture(a, R, CUIRF, BRONZE, { p: 1.24, l: 1.08, z: 0.01 });
    a.os(OS.bassin).push().t(tw * 0.5, j - 0.04, 0.02); a.tour([[-0.1, 0.07, 0.09], [0.04, 0.08, 0.1], [0.06, 0.085, 0.105]], CUIR, { n: 7, q: 3 }); a.boule(0, 0.07, 0, 0.055, 0.045, 0.07, teinte('#4bd0e8'), { e: 0.5, n: 5, k: 3 }); a.pop();
    for (const s of [1, -1]) { bras(a, R, s, { r: 0.118, c: AR, ca: PE, matA: PEAU, main: CUIR, matM: MAT, brassard: CUIRF, poing: 0.112 }); epauliere(a, R, s, FERS, { k: 0.92, n: 2, bord: BRONZE, pente: 0.5 }); }
    visage(a, R, { c: PE, w: 1.05, m: 1.1, nez: 1.9, sourcil: BA, arcade: 0.075, colere: 1, bouche: 0 });
    a.os(OS.tete, OS.libre, (q) => lisse(ty - hd * 0.35, ty - hd * 1.3, q[1]) * 0.8).push().t(0, ty, 0.03).s(hd);
    a.tour([[-1.28, 0.1, 0.09, 0, 0.5, 0.8], [-1.05, 0.28, 0.2, 0, 0.47, 0.9], [-0.75, 0.46, 0.33, 0, 0.36], [-0.45, 0.56, 0.44, 0, 0.18], [-0.16, 0.56, 0.4, 0, 0.04]], BA, { n: 12 }); a.os(OS.tete); a.tour([[-0.5, 0.36, 0.2, 0, -0.3], [-0.2, 0.53, 0.42, 0, -0.14], [0.2, 0.55, 0.5, 0, -0.08]], BA.map((v) => v * 0.85), { n: 10 });
    a.deux(() => { a.boudin([[0.04, -0.22, 0.6], [0.24, -0.27, 0.56], [0.42, -0.42, 0.46], [0.46, -0.6, 0.46]], (t) => [0.08, 0.095, 0.08, 0.015][Math.round(t * 3)], BA.map((v) => v * 1.3), { n: 6 }); a.boudin([[0.26, -0.6, 0.6], [0.28, -0.85, 0.66], [0.25, -1.1, 0.64], [0.24, -1.36, 0.6], [0.24, -1.52, 0.58]], (t) => 0.105 + (Math.round(t * 4) % 2 ? 0.02 : -0.014) - t * 0.03, BA.map((v) => v * 1.18), { n: 6 }); a.boudin([[0.24, -1.3, 0.61], [0.24, -1.42, 0.59]], 0.115, OR, { ...M, n: 6 }); });
    a.os(OS.tete); a.tour([[0.16, 0.7, 0.78, 0, 0.03], [0.22, 0.68, 0.74, 0, 0.02], [0.25, 0.57, 0.6, 0, -0.01], [0.48, 0.52, 0.55, 0, -0.02], [0.66, 0.36, 0.39, 0, -0.03], [0.75, 0.1, 0.12, 0, -0.03]], LAI, { ...M, n: 12 }); a.boudin([[0, 0.3, 0.6], [0, 0.6, 0.44], [0, 0.78, 0], [0, 0.6, -0.48], [0, 0.3, -0.62]], 0.055, BRONZE, { ...M, n: 5 });
    a.push().t(0, 0.42, 0.62).rx(Math.PI / 2); a.tour([[-0.12, 0.13, 0.13], [0.05, 0.19, 0.19], [0.09, 0.2, 0.2]], BRONZE, { ...M, n: 9 }); a.boule(0, 0.08, 0, 0.155, 0.07, 0.155, teinte('#fff0a8'), { e: 1, n: 8, k: 3 }); a.pop().pop();
    ARME.pioche(a); etoffeCamp(a, R, { large: 0.42, pz: 0.72 });
  },
  // Kevin, éclaireur gobelin : capuche en haillons, grandes oreilles, écharpe rouge, deux dagues courbes.
  kevin(a, R) {
    const { j, th, tw, td, H, hd, ty } = R, V = teinte('#86ab42'), MO = teinte('#3f7a4c'), MF = teinte('#26503a'), RO = teinte('#e0453a');
    jambes(a, R, { r: 0.07, g: 0.062, c: CUIRF, botte: CUIR, revers: MO, matRevers: TISSU, pied: 0.078, haut: 0.14 });
    torse(a, R, { c: MO }); a.os(OS.torse); a.tour([[j + th * 0.16, tw * 0.43, td * 0.53, 0, 0.01], [j + th * 0.6, tw * 0.5, td * 0.62, 0, 0.012], [j + th * 0.84, tw * 0.46, td * 0.53, 0, 0]], CUIR, { n: 10, q: 2.4 }); a.deux(() => a.boudin([[0.02, j + th * 0.2, td * 0.58], [0.05, j + th * 0.5, td * 0.64], [0.03, j + th * 0.8, td * 0.58]], 0.014, CORDE, { n: 4 }));
    ceinture(a, R, CUIRF, OR, { p: 1.08, l: 1.04 }); a.os(OS.bassin); for (let i = 0; i < 7; i++) { const q = -1.9 + i * 0.63; a.push().ry(q).t(0, j - 0.03, td * 0.46 + Math.abs(Math.sin(q)) * 0.045).rx(-0.22); a.lame([[-0.062, 0.06], [0.062, 0.06], [0.05, -0.08], [0, -0.17 - (i % 2) * 0.04], [-0.05, -0.08]], 0.025, i % 2 ? MO : MF, { ...T, bord: MO, fin: 0.6 }); a.pop(); }
    for (const s of [1, -1]) bras(a, R, s, { r: 0.06, c: MO, ca: V, matA: PEAU, main: V, brassard: CUIR, poing: 0.07 });
    a.os(OS.brasG); a.boule(-R.ax, R.by + 0.02, 0, 0.1, 0.075, 0.105, CUIRF, { n: 8, k: 4 });
    visage(a, R, { c: V, w: 1.04, m: 0.86, nez: 1.9, oreilles: 'longue', blanc: teinte('#ffe98a'), sourire: 0.1, dents: 1, colere: 1, f: teinte('#5f8236') });
    a.os(OS.tete).push().t(0, ty, 0.03).s(hd); // capuche pointue, ouverte sur le visage
    a.grille((u, v) => { const q = (u - 0.5) * 2, A = Math.PI + q * [2.3, 2.35, 2.5, 3.1416, 3.1416][Math.round(v * 4)], y = [-0.5, -0.1, 0.25, 0.56, 0.78][Math.round(v * 4)], r = [0.5, 0.6, 0.62, 0.45, 0.08][Math.round(v * 4)], zc = [0.02, -0.01, -0.03, -0.08, -0.22][Math.round(v * 4)]; return [Math.sin(A) * r, y + (Math.abs(q) > 0.95 ? 0.05 : 0), zc + Math.cos(A) * r * 1.04]; }, 14, 4, (u) => (u < 0.1 || u > 0.9 ? MO.map((q) => q * 1.5) : MO), { ...T, vers: [0, 0.3, -1] });
    a.boudin([[-0.56, 0.2, 0.26], [-0.34, 0.44, 0.42], [0, 0.5, 0.5], [0.34, 0.44, 0.42], [0.56, 0.2, 0.26]], 0.075, MO.map((q) => q * 1.4), { ...T, n: 5 }); a.boudin([[0, 0.68, -0.2], [0, 0.8, -0.42], [0, 0.7, -0.66], [0, 0.48, -0.78]], (t) => 0.2 * (1 - t) + 0.02, MF, { ...T, n: 6 }); a.pop();
    a.os(OS.torse); a.tour([[H - 0.03, hd * 0.52, hd * 0.54, 0, 0.01], [H + 0.02, hd * 0.6, hd * 0.63, 0, 0.02], [H + 0.07, hd * 0.5, hd * 0.53, 0, 0.02]], RO, { ...T, n: 10 }); a.os(OS.torse, OS.libre, (q) => lisse(-0.15, -0.5, q[2])); a.etoffe((u, v) => [-0.08 + (u - 0.5) * 0.15, H + 0.02 - v * 0.1 + Math.sin(v * 6) * 0.03, -hd * 0.45 - v * 0.2], 2, 4, (u, v) => RO.map((q) => q * (v > 0.85 ? 1.3 : 1)), RO.map((q) => q * 0.6), { vers: [0, 1, 0] });
    ARME.dague(a, OS.armeD); ARME.dague(a, OS.armeG); etoffeCamp(a, R, { large: 0.5, long: th * 0.95 });
  },
  // Fizzwick, alchimiste gobelin : lunettes sur le front, manteau moutarde rapiécé, bandoulière de fioles ambrées.
  fizzwick(a, R) {
    const { j, th, tw, td, H, hd, ty } = R, V = teinte('#90b046'), MO = teinte('#c08a2a'), MF = teinte('#94631f'), AM = teinte('#ffa21f');
    jambes(a, R, { r: 0.07, g: 0.064, c: CUIRF, botte: CUIR, revers: CORDE, pied: 0.08, haut: 0.14 });
    torse(a, R, { c: MO, l: 1.04 }); robe(a, R, MO, MF, { w: 1.06, bas: R.j * 0.42, evase: 0.24, plis: 0.05 }); a.os(OS.torse); a.deux(() => { a.boudin([[0.035, j + th * 0.1, td * 0.6], [0.075, j + th * 0.6, td * 0.64], [0.13, H - 0.02, td * 0.36]], 0.032, MF, { ...T, n: 4 }); }); a.push().t(tw * 0.24, j + th * 0.3, td * 0.56).ry(0.45); a.lame([[-0.06, -0.05], [0.05, -0.06], [0.06, 0.05], [-0.05, 0.06]], 0.03, teinte('#7a5aa0'), { ...T, bord: CORDE, fin: 0.6 }); a.pop();
    bandouliere(a, R, CUIRF, 1, 0.04, 1.14); for (let i = 0; i < 4; i++) { const t = i / 3; fiole(a, -tw * 0.33 + t * tw * 0.64, j + th * (0.35 + t * 0.44), td * (0.66 + Math.sin(t * 3.14) * 0.09) + 0.02, 0.52, i % 2 ? AM : teinte('#ff7a3a')); }
    ceinture(a, R, CUIR, BRONZE, { p: 1.1, l: 1.1 });
    for (const s of [1, -1]) bras(a, R, s, { r: 0.066, c: MO, main: CUIR, matM: MAT, brassard: CUIR, poing: 0.074 });
    a.os(OS.torse); a.tour([[H - 0.05, tw * 0.44, td * 0.56, 0, -0.01], [H + 0.05, hd * 0.6, hd * 0.58, 0, -0.03], [H + 0.08, hd * 0.66, hd * 0.64, 0, -0.04]], MF, { ...T, n: 10 });
    a.push().t(0, j + th * 0.52, -td * 0.72); a.tour([[-0.17, 0.2, 0.09], [0.12, 0.2, 0.09], [0.14, 0.18, 0.08]], CUIR, { n: 10, q: 4 }); for (const [x, c] of [[-0.12, '#ff6a5a'], [0, '#54e0b4'], [0.12, '#ffc93c']]) fiole(a, x, 0.2, 0, 0.86, teinte(c)); a.pop();
    visage(a, R, { c: V, w: 1.06, m: 0.84, nez: 2.3, oreilles: 'longue', blanc: teinte('#fff3b0'), sourire: 0.09, dents: 1, f: teinte('#6a8a38') });
    a.os(OS.tete).push().t(0, ty, 0.03).s(hd); a.tour([[0.2, 0.55, 0.57, 0, 0], [0.33, 0.52, 0.55, 0, -0.01]], CUIRF, { n: 12 }); a.deux(() => { a.push().t(0.21, 0.34, 0.5).rx(Math.PI / 2 - 0.35).rz(-0.1); a.tour([[-0.08, 0.17, 0.17], [0.07, 0.19, 0.19], [0.11, 0.16, 0.16]], BRONZE, { ...M, n: 9 }); a.boule(0, 0.09, 0, 0.135, 0.06, 0.135, AM, { e: 0.75, n: 8, k: 3 }); a.pop(); });
    const CH = teinte('#4a3226'); for (const [x, z, h1, l1] of [[-0.18, -0.05, 0.96, -0.34], [0.02, 0.08, 1.08, 0.06], [0.2, -0.08, 0.94, 0.38], [0, -0.28, 0.9, -0.06]]) a.boudin([[x, 0.42, z], [x + l1 * 0.3, 0.7, z - 0.06], [x + l1, h1, z - 0.2]], (t) => 0.13 * (1 - t) + 0.01, CH, { n: 5 }); a.pop();
    a.os(OS.armeD); fiole(a, 0, 0.1, 0.14, 1.5, AM); a.boudin([[0, 0.34, 0.14], [0.03, 0.42, 0.16], [0.0, 0.48, 0.2]], 0.014, CORDE, { n: 4 }); a.boule(0, 0.5, 0.21, 0.035, 0.035, 0.035, teinte('#ffe27a'), { e: 1, n: 5, k: 3 });
    etoffeCamp(a, R, { sansDos: 1, pagne: R.j * 0.5, pz: 0.72 }); camail(a, R, 1.12);
  },
  // Sœur Maribel, soigneuse : voile crème à bandeau d'or, robe claire, médaillon, bâton au soleil.
  maribel(a, R) {
    const { j, th, tw, td, H, hd, ty } = R, CR = teinte('#dccfb0'), DO = teinte('#dcae3e'), DF = teinte('#a97a2c'), PE = teinte('#e9b48c');
    pieds(a, R, CUIR); robe(a, R, CR, DO, { panneau: DO, bordure: CR, plis: 0.075 }); torse(a, R, { c: CR, taille: 0.92, l: 0.96 }); ceinture(a, R, DO, OR, { l: 0.98, lueur: 0.2 });
    a.os(OS.torse); a.tour([[j + th * 0.66, tw * 0.56, td * 0.66, 0, 0.0, 0.9], [j + th * 0.86, tw * 0.52, td * 0.6, 0, 0], [H, hd * 0.52, hd * 0.52, 0, 0], [H + 0.05, hd * 0.42, hd * 0.44, 0, 0.01]], DO, { ...T, n: 14 }); a.tour([[j + th * 0.64, tw * 0.58, td * 0.69], [j + th * 0.69, tw * 0.575, td * 0.68]], CR, { ...T, n: 14 });
    a.push().t(0, j + th * 0.52, td * 0.68).rx(-0.05); a.lame(Array.from({ length: 12 }, (_, i) => { const q = i / 12 * 6.283, r = i % 2 ? 0.055 : 0.1; return [Math.sin(q) * r, Math.cos(q) * r]; }), 0.04, OR, { ...M, centre: [0, 0], e: 0.25 }); a.boule(0, 0, 0.02, 0.035, 0.035, 0.02, teinte('#e24a52'), { e: 0.3, n: 6, k: 3 }); a.pop();
    for (const s of [1, -1]) { bras(a, R, s, { r: 0.068, c: CR, main: PE, poing: 0.068 }); manche(a, R, s, CR, DO); }
    visage(a, R, { c: PE, m: 0.84, w: 0.96, nez: 0.45, iris: teinte('#3d6a4a'), sourire: 0.05, sourcil: teinte('#8a5a34'), arcade: 0.032, incline: 0.05 });
    a.os(OS.tete, OS.libre, (q) => lisse(H + 0.02, H - 0.3, q[1]) * 0.8).push().t(0, ty, 0.03).s(hd);
    a.boudin([[-0.44, -0.3, 0.3], [-0.46, 0.08, 0.34], [-0.28, 0.38, 0.44], [0, 0.44, 0.5], [0.28, 0.38, 0.44], [0.46, 0.08, 0.34], [0.44, -0.3, 0.3]], 0.085, teinte('#9a6236'), { n: 5 }); // mèches
    voile(a, CR, DO, { bas: -1.35, dbl: teinte('#b9a888') }); a.tour([[0.3, 0.63, 0.66, 0, -0.03], [0.4, 0.61, 0.64, 0, -0.035]], OR, { ...M, n: 14, q: 2 }); a.boule(0, 0.36, 0.62, 0.075, 0.09, 0.04, teinte('#ffe9a0'), { e: 0.8, n: 6, k: 3 }); a.pop();
    ARME.baton(a, BOIS, () => { a.boudin([[0, 0, 0.78], [0, 0, 0.94]], 0.055, OR, { ...M, n: 7 }); a.push().t(0, 0, 1.1); const Pt = []; for (let i = 0; i <= 12; i++) { const q = i / 12 * 6.283; Pt.push([Math.sin(q) * 0.17, 0, Math.cos(q) * 0.17]); } a.boudin(Pt, 0.03, OR, { ...M, n: 5, e: 0.25 }); a.boule(0, 0, 0, 0.095, 0.07, 0.095, teinte('#fff0b0'), { e: 1, n: 8, k: 4 }); for (let i = 0; i < 8; i++) { const q = i / 8 * 6.283; a.boudin([[Math.sin(q) * 0.19, 0, Math.cos(q) * 0.19], [Math.sin(q) * 0.3, 0, Math.cos(q) * 0.3]], (t) => 0.034 * (1 - t) + 0.003, OR, { ...M, n: 4, e: 0.35 }); } a.pop(); });
    etoffeCamp(a, R, { z: 0.78, pz: 0.8, pagne: R.j * 0.62, large: 0.5 });
  },
  // Willowhaze, druidesse elfe : chevelure de feuilles, bras ceints de ronces, robe verte à pans, bâton vivant.
  willow(a, R) {
    const { j, th, tw, td, H, hd, ty } = R, VE = teinte('#37794d'), VF = teinte('#255a3c'), FE = teinte('#8fd24a'), PE = teinte('#dcae82'), EP = teinte('#b8ff4e'), CH = teinte('#7a4426');
    pieds(a, R, CUIRF); robe(a, R, VE, FE, { panneau: VF, bordure: FE, plis: 0.085, dechire: 1, w: 0.96 }); torse(a, R, { c: VE, taille: 0.86, l: 0.96 }); ceinture(a, R, CUIRF, FE, { l: 0.92, lueur: 0.3 });
    a.os(OS.torse); for (let i = 0; i < 9; i++) { const q = i / 9 * 6.283 + 0.35; a.push().ry(q).t(0, H - 0.035, tw * 0.25).rx(-1.0 + Math.abs(Math.sin(q)) * 0.25); a.lame([[0, 0.06], [0.075, -0.06], [0.045, -0.18], [0, -0.26], [-0.045, -0.18], [-0.075, -0.06]], 0.03, i % 2 ? FE : VE.map((v) => v * 1.35), { ...T, bombe: 1.1, bord: FE }); a.pop(); }
    for (const s of [1, -1]) { bras(a, R, s, { r: 0.06, c: PE, mat: PEAU, main: PE, poing: 0.066 }); a.push().s(s, 1, 1).os(s > 0 ? OS.avantD : OS.avantG, s > 0 ? OS.brasD : OS.brasG, (q) => lisse(R.coude - 0.04, R.coude + 0.05, q[1])); const Pt = []; for (let i = 0; i <= 14; i++) { const q = i * 1.05; Pt.push([R.ax + Math.sin(q) * 0.074, R.main + 0.07 + i / 14 * (R.by - R.main - 0.1), Math.cos(q) * 0.076]); } a.boudin(Pt, 0.02, teinte('#4c5a26'), { n: 4 }); for (let i = 1; i < 14; i += 2) { const q = i * 1.05, y = Pt[i][1]; a.boudin([[R.ax + Math.sin(q) * 0.08, y, Math.cos(q) * 0.08], [R.ax + Math.sin(q) * 0.16, y + 0.035, Math.cos(q) * 0.16]], (t) => 0.02 * (1 - t) + 0.002, EP, { n: 4, e: 0.55 }); } a.pop(); }
    visage(a, R, { c: PE, m: 0.8, w: 0.94, nez: 0.45, oreilles: 'pointe', iris: teinte('#2f8a3a'), lueur: 0.25, sourcil: CH, arcade: 0.032, incline: 0.14, sourire: 0.02, f: teinte('#b0623e') });
    a.os(OS.tete).push().t(0, ty, 0.03).s(hd); a.deux(() => a.boudin([[0.3, -0.16, 0.45], [0.36, -0.36, 0.34]], 0.022, FE, { n: 4, e: 0.25 })); // tatouages
    a.os(OS.tete, OS.libre, (q) => lisse(ty, ty - hd * 1.5, q[1])); a.tour([[-1.5, 0.1, 0.06, 0, -0.5], [-1.1, 0.34, 0.14, 0, -0.5], [-0.6, 0.47, 0.2, 0, -0.4], [-0.1, 0.55, 0.4, 0, -0.18], [0.24, 0.57, 0.56, 0, -0.06], [0.5, 0.44, 0.47, 0, -0.06], [0.66, 0.14, 0.16, 0, -0.06]], CH, { n: 12 }); a.deux(() => a.boudin([[0.06, 0.52, 0.4], [0.34, 0.34, 0.44], [0.47, 0.0, 0.36], [0.46, -0.4, 0.28], [0.42, -0.85, 0.3]], (t) => 0.1 - t * 0.07, CH.map((v) => v * 1.25), { n: 5 }));
    a.os(OS.tete); for (let i = 0; i < 15; i++) { const q = i * 2.399, k = i / 15, y = 0.26 + k * 0.34, r = 0.6 - k * 0.3; a.push().ry(q).t(0, y, r - 0.02).rx(0.95 - k * 0.8); a.lame([[0, -0.05], [0.13, 0.12], [0.09, 0.32], [0, 0.56], [-0.09, 0.32], [-0.13, 0.12]], 0.06, [FE, VE.map((v) => v * 1.5), FE.map((v) => v * 0.75)][i % 3], { ...T, bombe: 1.2, bord: FE }); a.pop(); } a.pop();
    ARME.baton(a, teinte('#6a4a2a'), () => { for (const [x, y] of [[0.14, 0.03], [-0.13, 0.05], [0.01, -0.14]]) a.boudin([[0, 0, 0.78], [x, y, 0.94], [x * 1.1, y, 1.1], [x * 0.4, y * 0.4, 1.24]], (t) => 0.032 * (1 - t) + 0.008, teinte('#6a4a2a'), { n: 5 }); a.boule(0, 0, 1.03, 0.085, 0.085, 0.105, EP, { e: 1, n: 7, k: 4 }); for (let i = 0; i < 4; i++) { a.push().t(0, 0, 0.84).rz(i * 1.6 + 0.4).rx(0.5).t(0, 0.06, 0); a.lame([[0, 0], [0.07, 0.11], [0, 0.27], [-0.07, 0.11]], 0.03, FE, { ...T, bord: EP }); a.pop(); } });
    etoffeCamp(a, R, { z: 0.72, pz: 0.8, pagne: R.j * 0.6, large: 0.48 });
  },
  // MC Marrow, nécromancien : crâne sous capuche, côtes à nu, robe violette en lambeaux, bâton d'os au petit crâne.
  marrow(a, R) {
    const { j, th, tw, td, H, hd, ty } = R, VI = teinte('#7a4fc0'), VF = teinte('#43286f'), OB = teinte('#eadfbe'), LU = teinte('#d48cff'), OR2 = teinte('#c9a04a');
    pieds(a, R, NOIRF); robe(a, R, VI, VF, { dechire: 1, plis: 0.1, panneau: VF, bordure: LU }); torse(a, R, { c: VF, taille: 0.84, l: 0.92 }); ceinture(a, R, NOIRF, OR2, { l: 0.92 });
    a.os(OS.torse); a.boudin([[0, j + th * 0.2, td * 0.52], [0, j + th * 0.85, td * 0.55]], 0.03, OB, { n: 5 }); for (let i = 0; i < 4; i++) { const y = j + th * (0.34 + i * 0.15), w = tw * (0.3 + i * 0.035); a.boudin([[-w, y + 0.035, td * 0.3], [-w * 0.72, y, td * 0.55], [0, y - 0.03, td * 0.62], [w * 0.72, y, td * 0.55], [w, y + 0.035, td * 0.3]], 0.027, OB, { n: 5 }); }
    a.boule(0, j + th * 0.54, td * 0.42, 0.11, 0.17, 0.05, LU, { e: 0.8, n: 7, k: 4 });
    a.deux(() => a.etoffe((u, v) => [tw * (0.2 + u * 0.36) + v * 0.02, H + 0.02 - v * th * 0.95 - u * 0.05 - (v > 0.98 && Math.round(u * 4) % 2 ? 0.07 : 0), td * (0.62 - u * u * 0.52) + 0.035], 4, 4, (u, v) => (u < 0.2 ? LU.map((q) => q * 0.8) : VI).map((q) => q * (0.85 + 0.15 * Math.cos(u * 16))), VF, { vers: [0.4, 0, 1] }));
    for (const s of [1, -1]) { bras(a, R, s, { r: 0.056, c: VF, ca: OB, matA: MAT, main: OB, matM: MAT, poing: 0.066, av: 0.042 }); manche(a, R, s, VI, VF, 1.15); epauliere(a, R, s, VI, { k: 1.05, n: 1, mat: TISSU, bord: OR2, f: (r) => a.boudin([[r * 0.3, r * 0.2, 0], [r * 0.9, r * 0.9, 0], [r * 1.0, r * 1.5, 0.02]], (t) => 0.045 * (1 - t) + 0.004, OB, { n: 5 }) }); }
    crane(a, R, OB, LU); a.os(OS.tete, OS.libre, (q) => lisse(H + 0.02, H - 0.3, q[1]) * 0.7).push().t(0, ty, 0.03).s(hd); voile(a, VI, LU, { bas: -0.95, dbl: VF, r: 1.1, pointe: 0.3 }); a.pop();
    hampe(a, () => { a.boudin(long(-0.72, 0.86, 8), (t) => 0.026 + (Math.round(t * 8) % 2 ? 0.014 : 0), OB.map((v) => v * 0.85), { n: 6 }); a.deux(() => a.boudin([[0, 0, 0.82], [0.13, 0, 0.92], [0.19, 0, 1.08], [0.12, 0, 1.24]], (t) => 0.034 * (1 - t) + 0.006, OB, { n: 5 })); a.push().t(0, 0, 1.06).rx(Math.PI / 2).s(0.24); crane0(a, OB, LU); a.pop(); a.boule(0, 0, 1.24, 0.05, 0.05, 0.07, LU, { e: 1, n: 6, k: 4 }); });
    etoffeCamp(a, R, { z: 0.8, pz: 0.8, pagne: R.j * 0.6, large: 0.5 });
  },
  // Cinderpocket, artilleur gobelin : canon harnaché sur l'épaule, tablier de cuir, lunettes noires de suie.
  cinderpocket(a, R) {
    const { j, th, tw, td, H, hd, ty } = R, V = teinte('#7e9f40'), OB = teinte('#bf5628'), OF = teinte('#833818'), AC = teinte('#59606f');
    jambes(a, R, { r: 0.085, g: 0.078, c: CUIRF, botte: NOIRF, revers: OB, pied: 0.092, haut: 0.14 });
    torse(a, R, { c: OB, l: 1.14, ventre: 1.34, taille: 1.26 }); a.os(OS.torse, OS.bassin, (q) => 1 - lisse(j, j + th * 0.3, q[1]));
    a.etoffe((u, v) => { const x = (u - 0.5) * 2; return [x * tw * (0.36 + v * 0.1), j + th * 0.86 - v * (th * 0.86 + 0.17), td * (0.64 + Math.sin(Math.min(1, v * 1.2) * 3.1) * 0.13) * Math.cos(x * 0.66) + 0.02]; }, 6, 5, (u, v) => CUIR.map((k) => k * (v > 0.9 || u < 0.1 || u > 0.9 ? 0.72 : 1.08)), CUIRF, { vers: [0, 0, 1], mat: MAT });
    a.os(OS.torse); a.deux(() => a.boule(tw * 0.3, j + th * 0.8, td * 0.56, 0.035, 0.035, 0.02, OR, { ...M, n: 6, k: 3 })); ceinture(a, R, CUIRF, OR, { l: 1.26, p: 1.36, z: 0.015 });
    for (const s of [1, -1]) { bras(a, R, s, { r: 0.076, c: OB, main: CUIRF, matM: MAT, brassard: CUIR, poing: 0.084 }); epauliere(a, R, s, AC, { k: 0.95, n: 1, bord: OB, matBord: MAT }); }
    visage(a, R, { c: V, w: 1.08, m: 1.02, nez: 2, oreilles: 'longue', blanc: teinte('#ffe98a'), sourire: 0.08, coin: 1.9, f: teinte('#587434') });
    a.os(OS.tete).push().t(0, ty, 0.03).s(hd); a.boudin([[-0.5, 0.08, 0.2], [0, 0.1, 0.56], [0.5, 0.08, 0.2]], 0.06, CUIRF, { n: 5 }); a.deux(() => { a.push().t(0.22, 0.07, 0.53).rx(Math.PI / 2); a.tour([[-0.05, 0.18, 0.17], [0.07, 0.2, 0.19], [0.11, 0.17, 0.16]], AC, { ...M, n: 9 }); a.boule(0, 0.09, 0, 0.14, 0.06, 0.135, teinte('#ff9a3c'), { e: 0.7, n: 8, k: 3 }); a.pop(); }); a.tour([[0.24, 0.55, 0.57, 0, -0.02], [0.44, 0.5, 0.52, 0, -0.03], [0.6, 0.32, 0.34, 0, -0.04], [0.68, 0.08, 0.1, 0, -0.04]], CUIRF, { n: 11 }); a.boule(0, 0.68, -0.04, 0.08, 0.06, 0.08, OR, { ...M, n: 6, k: 3 }); a.pop();
    // le canon : culasse, fût cerclé, gueule évasée encore chaude
    a.os(OS.torse).push().t(tw * 0.66, H + 0.14, -td * 0.35).rz(-0.06).rx(1.1); a.tour([[-0.5, 0.05, 0.05], [-0.47, 0.13, 0.13], [-0.38, 0.22, 0.22], [-0.2, 0.235, 0.235], [0.12, 0.205, 0.205], [0.42, 0.185, 0.185]], AC, { ...M, n: 12 }); for (const y of [-0.24, 0.08]) a.tour([[y, 0.252, 0.252], [y + 0.09, 0.245, 0.245]], OB, { ...M, n: 12 }); a.tour([[0.4, 0.2, 0.2], [0.5, 0.26, 0.26], [0.6, 0.285, 0.285], [0.63, 0.25, 0.25]], BRONZE, { ...M, n: 12 }); a.tour([[0.635, 0.215, 0.215], [0.64, 0.2, 0.2]], NOIR, { n: 12 }); a.boule(0, 0.63, 0, 0.13, 0.03, 0.13, teinte('#ff7a24'), { e: 0.75, n: 9, k: 3 }); a.boudin([[0, -0.36, -0.2], [0, -0.42, -0.32], [0.03, -0.36, -0.42]], 0.02, CORDE, { n: 4 }); a.boule(0.03, -0.35, -0.44, 0.04, 0.04, 0.04, teinte('#ffe27a'), { e: 1, n: 5, k: 3 }); a.pop();
    a.boudin([[-tw * 0.42, j + th * 0.3, td * 0.5], [0, j + th * 0.72, td * 0.76], [tw * 0.42, H + 0.02, td * 0.36], [tw * 0.62, H + 0.1, 0.02]], 0.04, CUIRF, { n: 5 }); a.tour([[H - 0.06, 0.16, 0.16, tw * 0.55, -0.02], [H + 0.02, 0.15, 0.17, tw * 0.58, -0.02]], CUIRF, { n: 8 });
    etoffeCamp(a, R, { sansDos: 1, pagne: R.j * 0.5, pz: 0.86 }); camail(a, R, 1.3);
  },
  // Maraudeur : bandit orc, casque de récupération à pointe relevé sur un regard de braise, cuir brûlé barré de rouge, fer clair.
  raider(a, R) {
    const { j, th, tw, td, H, hd, ty } = R, V = teinte('#66803f'), RO = teinte('#b82a26'), RF = teinte('#4a181a'), RU = teinte('#b59a80'), CB = teinte('#3e2a24'), CN = teinte('#241917'), g = a.loin ? 1.35 : 1;
    jambes(a, R, { r: 0.13, g: 0.108, c: CB, botte: CN, revers: OSF, matRevers: TISSU, pied: 0.115 });
    torse(a, R, { c: V, mat: PEAU }); a.os(OS.torse); a.tour([[j + th * 0.08, tw * 0.44, td * 0.55, 0, 0.01, 0.75], [j + th * 0.4, tw * 0.48, td * 0.61, 0, 0.02], [j + th * 0.66, tw * 0.525, td * 0.62, 0, 0.012], [j + th * 0.9, tw * 0.48, td * 0.5]], CB, { n: 11, q: 2.5 });
    a.push().t(-0.07, j + th * 0.55, td * 0.62).rz(0.14); a.lame([[-0.2, 0.15], [0.16, 0.18], [0.2, -0.05], [0.04, -0.2], [-0.17, -0.12]], 0.09, RU, { ...M, biseau: 0.8, fin: 0.4, bord: teinte('#e2d4c4') }); a.pop(); bandouliere(a, R, RO, 1, 0.05 * g, 1.1); ceinture(a, R, CN, RU, { p: 1.08 });
    a.os(OS.bassin); for (let i = 0; i < 5; i++) { a.push().ry(-1.2 + i * 0.6).t(0, j - 0.03, td * 0.52 + Math.abs(i - 2) * 0.05).rx(-0.12); a.lame([[-0.1, 0.07], [0.1, 0.07], [0.07, -0.12], [0, -0.21 - (i % 2) * 0.05], [-0.07, -0.11]], 0.035, i % 2 ? CB : CN, { fin: 0.6, bord: i % 2 ? RO : CUIR }); a.pop(); }
    for (const s of [1, -1]) bras(a, R, s, { r: 0.115, c: V, mat: PEAU, main: V, brassard: s > 0 ? RU : CN, matB: s > 0 ? METAL : MAT, muscle: 1.1, poing: 0.108 });
    epauliere(a, R, 1, RO, { k: 1.2, bord: RU, f: (r) => { for (const x of [0.62, 0.05]) a.boudin([[r * x, r * (0.45 - x * 0.35), 0], [r * (x + 0.5), r * (1.0 - x * 0.3), 0], [r * (x + 0.5), r * (1.55 - x * 0.4), 0]], (t) => 0.06 * (1 - t) + 0.003, OSS, { n: 6 }); } });
    a.os(OS.torse); a.tour([[H - 0.09, tw * 0.55, td * 0.66], [H - 0.01, tw * 0.44, td * 0.56], [H + 0.06, hd * 0.52, hd * 0.56]], teinte('#3d2a24'), { ...T, n: 11 }); // fourrure roussie : le clair reste à Gorlok
    for (let i = 0; i < 11; i++) { const q = i / 11 * 6.283; a.push().ry(q).t(0, H - 0.07, tw * 0.5 - Math.abs(Math.cos(q)) * (tw * 0.5 - td * 0.6)).rx(-0.35); a.lame([[-0.06, 0.05], [0.06, 0.05], [0, -0.13]], 0.05, teinte('#5a3a2c'), { ...T }); a.pop(); }
    tetOrc(a, R, V, { arcade: 0.07, blanc: teinte('#ff9a3a'), iris: teinte('#ffe08a'), lueur: 0.9 }); a.os(OS.tete).push().t(0, ty, 0.03).s(hd); a.boudin([[-0.5, 0.05, 0.22], [-0.28, 0.06, 0.5], [0, 0.03, 0.555], [0.28, 0.06, 0.5], [0.5, 0.05, 0.22]], 0.1, NOIR, { n: 5, plat: 0.5 }); // bandeau de suie
    a.deux(() => { a.push().t(0.22, 0.06, 0.575).rz(0.2); a.boule(0, 0, 0, 0.105 * g, 0.05 * g ** 2, 0.03 * g ** 2, teinte('#ff8a2a'), { e: 1, n: 6, k: 3 }); a.pop(); });
    a.push().t(0, 0.3, 0).rx(-0.3).t(0, -0.3, 0); a.tour([[0.17, 0.6, 0.63, 0, -0.02], [0.27, 0.61, 0.64, 0, -0.02], [0.46, 0.53, 0.56, 0, -0.03], [0.66, 0.34, 0.37, 0, -0.04], [0.76, 0.12, 0.13, 0, -0.04], [1.16, 0.0, 0.0, 0, -0.07]], RU, { ...M, n: 11 }); a.tour([[0.14, 0.63, 0.66, 0, -0.02], [0.25, 0.65, 0.68, 0, -0.02]], RO, { ...M, n: 11 }); a.boudin([[0.02, 0.24, 0.66], [0.03, -0.1, 0.68]], 0.05, RU, { ...M, n: 5 }); a.pop(); a.pop();
    ARME.hache(a, { s: 1.16, lame: teinte('#d8c9ba'), fer: RF, bord: teinte('#fff0dc') }); etoffeCamp(a, R, { large: 0.44 });
  },
  // Brute : masse de muscles, longues cornes, fer noir de forge et plaques rouges, massue brûlée cloutée d'os. Aucun gris bleu : cette teinte est celle de nos armures.
  brute(a, R) {
    const { j, th, tw, td, H, hd, ty } = R, V = teinte('#5b743c'), RO = teinte('#b02426'), NO = teinte('#33221e'), g = a.loin ? 1.3 : 1;
    jambes(a, R, { r: 0.155, g: 0.13, c: teinte('#33231f'), botte: NO, matBotte: MAT, revers: RO, pied: 0.135, genouillere: NO });
    torse(a, R, { c: V, mat: PEAU, l: 1.16, ventre: 1.16, q: 2.3 }); a.os(OS.torse); a.deux(() => { a.boule(tw * 0.25, j + th * 0.74, td * 0.42, tw * 0.27, th * 0.17, td * 0.28, V, { ...P, n: 9, k: 5 }); a.boudin([[tw * 0.2, j + th * 0.66, td * 0.68], [tw * 0.3, j + th * 0.86, td * 0.6]], 0.03, RO, { n: 4 }); });
    for (let i = 0; i < 2; i++) a.boudin([[-tw * 0.22, j + th * (0.3 + i * 0.13), td * 0.58], [0, j + th * (0.285 + i * 0.13), td * 0.67], [tw * 0.22, j + th * (0.3 + i * 0.13), td * 0.58]], 0.018, V.map((v) => v * 0.6), { ...P, n: 4 });
    bandouliere(a, R, NO, 1, 0.055, 1.16); bandouliere(a, R, NO, -1, 0.055, 1.17); a.push().t(0, j + th * 0.56, td * 0.76); a.lame([[-0.1, 0.06], [0, 0.13], [0.1, 0.06], [0.07, -0.09], [0, -0.14], [-0.07, -0.09]], 0.07, OSS, { fin: 0.5 }); a.deux(() => a.boule(0.04, 0.015, 0.035, 0.026, 0.03, 0.02, NOIR, { n: 5, k: 3 })); a.pop(); ceinture(a, R, NO, OSS, { p: 1.2, l: 1.12 });
    a.os(OS.bassin); a.deux(() => { a.push().t(tw * 0.34, j - 0.1, td * 0.34).ry(0.7); a.lame([[-0.13, 0.13], [0.13, 0.13], [0.12, -0.13], [0, -0.23], [-0.12, -0.13]], 0.06, RO, { ...M, bord: NO, fin: 0.5 }); a.pop(); });
    for (const s of [1, -1]) { bras(a, R, s, { r: 0.15, c: V, mat: PEAU, main: V, brassard: NO, matB: METAL, muscle: 1.22, poing: 0.138 }); epauliere(a, R, s, RO, { k: 1.16, n: 2, bord: NO, f: (r) => { for (const [x, y] of [[0.72, -0.12], [0.34, 0.28], [-0.1, 0.44]]) a.boudin([[r * x, r * y, 0], [r * (x * 1.6 + 0.1), r * (y * 1.4 + 0.5), 0]], (t) => 0.06 * (1 - t) + 0.003, OSS, { n: 6 }); } }); }
    tetOrc(a, R, V, { m: 1.28, w: 1.08, arcade: 0.095, blanc: teinte('#ffb04a'), iris: teinte('#ff5a1a'), lueur: 0.9, defense: 1.35 * g }); if (a.loin) { a.os(OS.tete).push().t(0, ty, 0.03).s(hd).deux(() => { a.push().t(0.23, 0.045, 0.56).rz(0.2); a.boule(0, 0, 0, 0.14, 0.085, 0.05, teinte('#ff9a2a'), { e: 1 }); a.pop(); }); a.pop(); } a.os(OS.tete).push().t(0, ty, 0.03).s(hd);
    a.tour([[0.18, 0.59, 0.62, 0, -0.02], [0.4, 0.57, 0.6, 0, -0.02], [0.58, 0.4, 0.43, 0, -0.03], [0.68, 0.1, 0.12, 0, -0.03]], NO, { ...M, n: 11 }); a.boudin([[0, 0.14, 0.62], [0, 0.4, 0.6], [0, 0.66, 0.3], [0, 0.72, -0.1], [0, 0.5, -0.5]], 0.07, RO, { ...M, n: 5 });
    a.deux(() => a.boudin([[0.46, 0.34, 0], [0.82, 0.36, 0.02], [1.1, 0.56, 0.08], [1.14, 0.9, 0.16], [1.0, 1.16, 0.22]], (t) => [0.15, 0.135, 0.105, 0.065, 0.006][Math.round(t * 4)], (t) => mel(OSF, OSS, t), { n: 7 })); a.pop();
    ARME.massue(a); etoffeCamp(a, R, { large: 0.48 });
  },
  // MC Ossuar, rempart mort-vivant : chair spectrale mauve sous des plaques d'os, crâne à cornes, grand bouclier d'os forgé, fémur de guerre.
  ossuar(a, R) {
    const { j, th, tw, td, H, hd, ty, by, ax } = R, CH = teinte('#9a68c8'), CF = teinte('#4a3168'), vu = a.loin ? 0.6 : 1, OB = teinte('#e6dccb', vu), OO = teinte('#9d8678', a.loin ? 0.58 : 1), LU = teinte('#d79bff'), SP = teinte(a.loin ? '#9a3dff' : '#c084f5'), ET = teinte('#6d4a86');
    jambes(a, R, { r: 0.1, g: 0.084, c: CH, mat: PEAU, botte: OO, revers: OB, pied: 0.108, haut: 0.25, genouillere: OB, matG: MAT });
    for (const s of [1, -1]) { a.os(s > 0 ? OS.cuisseD : OS.cuisseG).push().s(s, 1, 1).t(R.cx + 0.035, j * 0.78, 0.075).ry(0.35); a.lame([[-0.075, 0.13], [0.075, 0.13], [0.09, 0], [0.03, -0.14], [-0.05, -0.12], [-0.085, 0]], 0.06, OB, { bord: OO, bombe: 0.9 }); a.pop(); a.os(s > 0 ? OS.tibiaD : OS.tibiaG).push().s(s, 1, 1); a.boudin([[R.cx, 0.07, 0.125], [R.cx, 0.17, 0.115], [R.cx, 0.27, 0.1]], (t) => 0.03 + 0.016 * t, OB, { n: 5 }); a.pop(); }
    // chair spectrale : elle luit doucement entre les plaques
    a.os(OS.bassin, OS.torse, (q) => lisse(j - 0.02, j + th * 0.3, q[1]));
    a.tour([[j - 0.07, tw * 0.4, td * 0.5, 0, 0, 0.6], [j + th * 0.1, tw * 0.42, td * 0.54, 0, 0, 0.72], [j + th * 0.3, tw * 0.43, td * 0.56, 0, 0, 0.9], [j + th * 0.55, tw * 0.58, td * 0.7, 0, 0.01], [j + th * 0.8, tw * 0.64, td * 0.72, 0, 0.005], [j + th * 0.95, tw * 0.5, td * 0.58], [H + 0.03, tw * 0.28, td * 0.42], [H + 0.07, hd * 0.24, hd * 0.26, 0, 0.01, 0.8]], CH, { mat: PEAU, n: 12, q: 2.4, e: 0.3 });
    a.os(OS.torse); // cage de plaques : sternum, côtes larges, échine saillante
    a.push().t(0, j + th * 0.66, td * 0.76).rx(-0.05); a.lame([[-0.075, 0.17], [0, 0.2], [0.075, 0.17], [0.06, 0], [0.025, -0.2], [0, -0.25], [-0.025, -0.2], [-0.06, 0]], 0.085, OB, { bord: OO, bombe: 0.85 }); a.pop();
    for (let i = a.loin ? 1 : 0; i < 4; i++) { const y = j + th * (0.34 + i * 0.165), k = [0.86, 1.02, 1.12, 1.1][i], Pt = []; const N = a.loin ? 3 : 5; for (let q = 0; q <= N; q++) { const f = q / N, A = 0.1 + f * 2.72; Pt.push([Math.sin(A) * tw * 0.63 * k, y + Math.sin(f * 3.14) * 0.055 - (f < 0.2 ? 0.02 : 0), Math.cos(A) * td * 0.76 * k]); } a.deux(() => a.boudin(Pt, (t) => 0.026 + 0.02 * Math.sin(Math.min(1, t * 1.5) * 3.14 * 0.9) + 0.004, i % 2 ? OB : OB.map((v) => v * 0.9), { n: 4 })); }
    for (let i = a.loin ? 2 : 0; i < 5; i++) { const y = j + th * (0.16 + i * 0.19); a.boudin([[0, y, -td * (i ? 0.66 : 0.5)], [0, y + 0.035, -td * 0.92 - 0.03 * (i > 2)], [0, y + 0.085, -td * 1.02 - 0.05 * (i > 2)]], (t) => 0.056 * (1 - t) + 0.006, OO, { n: 5 }); }
    // gorgerin de phalanges
    if (!a.loin) for (let i = 0; i < 8; i++) { const q = i / 8 * 6.283 + 0.39; a.push().ry(q).t(0, H + 0.005, tw * 0.37 - Math.abs(Math.cos(q)) * 0.03).rx(-0.6); a.lame([[-0.068, 0.06], [0.068, 0.06], [0.05, -0.08], [0, -0.14], [-0.05, -0.08]], 0.05, i % 2 ? OB : OO, { bombe: 1 }); a.pop(); }
    ceinture(a, R, CF, OB, { l: 1.05, p: 1.1 }); a.os(OS.bassin); a.boule(0, j + th * 0.065, td * 0.66, 0.035, 0.035, 0.025, LU, { e: 0.9, n: 6, k: 3 });
    a.deux(() => { a.push().t(tw * 0.33, j - 0.01, td * 0.34).ry(0.72); a.lame([[-0.1, 0.07], [0.02, 0.11], [0.12, 0.06], [0.11, -0.08], [0.03, -0.16], [-0.07, -0.1]], 0.07, OB, { bord: OO, bombe: 0.9 }); a.pop(); }); // ailes du bassin
    a.os(OS.bassin, OS.robe, (q) => lisse(j, j * 0.5, q[1])); a.deux((s) => a.etoffe((u, v) => { const A = 0.95 + u * 1.5, r = 1 + v * 0.5; return [Math.sin(A) * tw * 0.47 * r, j - 0.0 - v * j * (0.56 + (v > 0.98 ? ((Math.round(u * 5) * 3) % 4) * 0.07 : 0)), Math.cos(A) * td * 0.6 * r]; }, 5, 3, (u, v) => ET.map((k) => k * (0.72 + 0.28 * Math.abs(Math.cos(u * 8))) * (v > 0.9 ? 0.7 : 1)), CF, { vers: [1, 0, 0] }));
    for (const s of [1, -1]) {
      bras(a, R, s, { r: 0.095, c: CH, mat: PEAU, main: OB, matM: MAT, brassard: OB, matB: MAT, muscle: 1.2, poing: 0.1 });
      a.os(s > 0 ? OS.avantD : OS.avantG).push().s(s, 1, 1); a.boudin([[ax + 0.085, R.coude - 0.02, -0.03], [ax + 0.13, R.coude + 0.05, -0.07], [ax + 0.14, R.coude + 0.14, -0.1]], (t) => 0.04 * (1 - t) + 0.004, OO, { n: 5 }); a.pop();
      epauliere(a, R, s, OB, { k: 1.5, n: a.loin ? 1 : 2, mat: MAT, bord: OO, matBord: MAT, pente: 0.42, f: (r) => { for (const [x, y, l] of a.loin ? [[0.5, 0.2, 1.2]] : [[0.66, 0.02, 1], [0.3, 0.32, 1.25], [-0.12, 0.42, 0.9]]) a.boudin([[r * x, r * y, 0], [r * (x * 1.3 + 0.12), r * (y + 0.34 * l), 0], [r * (x * 1.3 + 0.1), r * (y + 0.74 * l), 0]], (t) => 0.05 * (1 - t) + 0.003, OSF, { n: 4 }); } });
    }
    // crâne massif : visière d'os soudée, cornes dressées, mâchoire de gardien
    a.os(OS.tete).push().t(0, ty, 0.03).s(hd * 1.06); crane0(a, OB, LU);
    a.tour([[0.2, 0.56, 0.59, 0, -0.01, 0.9], [0.32, 0.58, 0.61, 0, -0.02], [0.52, 0.46, 0.5, 0, -0.03], [0.68, 0.16, 0.2, 0, -0.04]], [OO, OB, OB], { n: 11 }); a.boudin([[0, 0.5, 0.52], [0, 0.72, 0.2], [0, 0.72, -0.2], [0, 0.42, -0.56], [0, 0.0, -0.58]], (t) => 0.1 - 0.05 * t, OO, { n: 5 }); a.deux(() => a.boudin([[0, 0.1, 0.63], [0.17, 0.17, 0.62], [0.36, 0.3, 0.5], [0.5, 0.36, 0.28]], (t) => 0.085 - 0.02 * t, OB, { n: 6 })); a.push().t(0, 0.34, 0.6).rx(-0.3); a.lame([[-0.13, 0.05], [0, 0.34], [0.13, 0.05], [0.07, -0.16], [0, -0.26], [-0.07, -0.16]], 0.13, OB, { bord: OB, bombe: 0.8 }); a.pop(); a.boule(0, 0.37, 0.67, 0.05, 0.07, 0.03, LU, { e: 0.9, n: 6, k: 3 });
    a.deux(() => { a.boudin([[0.42, 0.34, 0], [0.7, 0.42, 0.02], [0.84, 0.68, 0.05], [0.76, 1.02, 0.1]], (t) => [0.16, 0.135, 0.085, 0.006][Math.round(t * 3)], (t) => mel(OO, OB, t), { n: 7 }); a.tour([[-0.5, 0.02, 0.04, 0.4, 0.2], [-0.3, 0.055, 0.11, 0.46, 0.12], [-0.05, 0.06, 0.17, 0.5, 0.05], [0.24, 0.06, 0.2, 0.52, 0.0]], OO, { n: 6 }); }); a.pop();
    // fémur de guerre, cerclé, cœur mauve
    a.os(OS.armeD); a.boudin(long(-0.2, 0.74, 6), (t) => 0.044 + 0.03 * Math.abs(t - 0.45) ** 1.5 * 3, OB, { n: 7 }); a.boudin(long(-0.1, 0.1, 2), 0.06, CF, { ...T, n: 6 }); a.deux(() => { a.boule(0.085, 0, 0.84, 0.11, 0.115, 0.125, OB, { n: 8, k: 5 }); a.boule(0.05, 0, -0.22, 0.06, 0.06, 0.06, OO, { n: 6, k: 4 }); });
    if (!a.loin) for (const z of [0.52, 0.66]) { const Pt = []; for (let i = 0; i <= 8; i++) { const q = i / 8 * 6.283; Pt.push([Math.sin(q) * 0.078, Math.cos(q) * 0.078, z]); } a.boudin(Pt, 0.02, FERS, { ...M, n: 4 }); } for (const s of [1, -1]) a.boudin([[0, s * 0.08, 0.84], [0, s * 0.2, 0.88], [0, s * 0.27, 0.95]], (t) => 0.05 * (1 - t) + 0.003, OO, { n: 5 });
    // bouclier d'os forgé : omoplates soudées, échine, côtes, lueur entre les joints
    a.os(OS.armeG).push().t(-0.14, 0, 0.14).ry(-Math.PI / 2); const B = [[0, 0.5], [0.17, 0.44], [0.33, 0.47], [0.37, 0.2], [0.33, -0.1], [0.2, -0.36], [0, -0.54], [-0.2, -0.36], [-0.33, -0.1], [-0.37, 0.2], [-0.33, 0.47], [-0.17, 0.44]];
    a.lame(B, 0.11, OO, { bord: OB, biseau: 0.82, bombe: 0.8, fin: 0.55, centre: [0, 0.02] }); a.boudin([...B, B[0]].map(([x, y]) => [x, y, 0]), 0.034, OB, { n: 5 });
    a.lame([[0, 0.38], [0.17, 0.33], [0.25, 0.08], [0.13, -0.2], [0, -0.4], [-0.13, -0.2], [-0.25, 0.08], [-0.17, 0.33]], 0.2, SP.map((v) => v * 0.9), { bord: SP, e: 0.5, biseau: 0.9, bombe: 0.5, centre: [0, 0] });
    if (!a.loin) for (let i = 0; i < 5; i++) a.boule(0, 0.33 - i * 0.165, 0.125, 0.055 - i * 0.004, 0.06, 0.05, OB, { n: 6, k: 4 });
    for (let i = 0; i < 4; i++) a.deux(() => a.boudin([[0.02, 0.27 - i * 0.16, 0.12], [0.16 - i * 0.012, 0.31 - i * 0.16, 0.115], [0.29 - i * 0.035, 0.22 - i * 0.16, 0.05]], (t) => 0.034 - t * 0.012, OB, { n: 4 }));
    a.deux(() => a.boudin([[0.3, 0.44, 0.02], [0.4, 0.56, 0.05], [0.4, 0.7, 0.12]], (t) => 0.055 * (1 - t) + 0.004, OSF, { n: 5 })); a.pop();
    etoffeCamp(a, R, { z: 0.95, pz: 0.66, large: 0.6, pagne: j * 0.55 });
  },
  // Fenwick, sonneur troll : grand cor de cérémonie cerclé d'or, nattes violettes, bandes ocre, collier d'os et sourire de meneur.
  fenwick(a, R) {
    const { j, th, tw, td, H, hd, ty, ax } = R, PE = teinte('#4d9a8e'), PF = teinte('#2b6262'), OC = teinte('#d08a4c'), OCF = teinte('#8c5230'), CR = teinte('#f0d6a2'), VI = teinte('#6b3f86'), VF = teinte('#3c2356'), OG = teinte('#ffc04a');
    jambes(a, R, { r: 0.125, g: 0.096, c: OCF, botte: CUIR, revers: CR, matRevers: TISSU, pied: 0.108, haut: 0.2 });
    for (const s of [1, -1]) { a.os(s > 0 ? OS.tibiaD : OS.tibiaG).push().s(s, 1, 1); for (let i = 0; i < (a.loin ? 1 : 3); i++) a.tour([[0.08 + i * 0.05, 0.096 + i * 0.005, 0.104 + i * 0.005, R.cx, 0.002], [0.108 + i * 0.05, 0.1 + i * 0.005, 0.108 + i * 0.005, R.cx, 0.002]], i % 2 ? OC : CR, { ...T, n: 8 }); a.pop(); }
    torse(a, R, { c: PE, mat: PEAU, l: 0.96, taille: 0.78, q: 2.25 });
    a.os(OS.torse); a.deux(() => { a.boule(tw * 0.2, j + th * 0.74, td * 0.36, tw * 0.2, th * 0.13, td * 0.24, PE, { ...P, n: 9, k: 5 }); a.boudin([[tw * 0.09, j + th * 0.68, td * 0.59], [tw * 0.24, j + th * 0.62, td * 0.57], [tw * 0.36, j + th * 0.68, td * 0.42]], 0.02, OG, { n: 4 }); });
    // bandes ocre croisées à la taille
    a.os(OS.bassin, OS.torse, (q) => lisse(j - 0.02, j + th * 0.3, q[1])); for (let i = 0; i < 3; i++) a.tour([[j + th * (0.1 + i * 0.09), tw * 0.365, td * 0.545, 0, 0.004, 0.86], [j + th * (0.15 + i * 0.09), tw * 0.385, td * 0.565, 0, 0.006], [j + th * (0.19 + i * 0.09), tw * 0.37, td * 0.545, 0, 0.004, 0.9]], [OC, CR, OC][i], { ...T, n: 12 });
    bandouliere(a, R, OC, -1, 0.05, 0.98); if (!a.loin) bandouliere(a, R, OCF, -1, 0.03, 1.02);
    ceinture(a, R, CUIRF, OG, { l: 0.86, p: 1.05 }); a.os(OS.bassin);
    a.deux((s) => { a.push().t(tw * 0.28, j - 0.01, td * 0.34).ry(0.6); a.lame([[-0.11, 0.07], [0.11, 0.07], [0.13, -0.16], [0.05, -0.25], [0, -0.19], [-0.06, -0.27], [-0.12, -0.15]], 0.045, OC, { ...T, bord: CR, fin: 0.5 }); a.pop(); }); a.boudin([[-tw * 0.36, j + 0.02, td * 0.2], [-tw * 0.43, j - 0.16, td * 0.22], [-tw * 0.44, j - 0.34, td * 0.2]], (t) => 0.035 + t * 0.03, VI, { ...T, n: 5 }); a.boule(-tw * 0.43, j - 0.14, td * 0.22, 0.055, 0.03, 0.055, OG, { ...M, n: 6, k: 3 });
    for (const s of [1, -1]) {
      bras(a, R, s, { r: 0.108, c: PE, mat: PEAU, main: PE, brassard: OC, matB: TISSU, muscle: 1.14, poing: 0.108 });
      a.os(s > 0 ? OS.avantD : OS.avantG).push().s(s, 1, 1); for (const k of a.loin ? [0.5] : [0.16, 0.5]) a.tour([[R.main + (R.coude - R.main) * k, 0.118 + k * 0.015, 0.122 + k * 0.015, ax], [R.main + (R.coude - R.main) * (k + 0.13), 0.122 + k * 0.015, 0.126 + k * 0.015, ax]], CR, { ...T, n: 8 }); a.pop();
      a.os(s > 0 ? OS.brasD : OS.brasG).push().s(s, 1, 1); a.tour([[R.by - 0.2, 0.128, 0.13, ax], [R.by - 0.14, 0.132, 0.134, ax]], OG, { ...M, n: 9 }); a.pop();
    }
    epauliere(a, R, -1, OC, { k: 1.02, n: 2, mat: TISSU, bord: CR, matBord: TISSU, f: (r) => { for (const [x, y] of [[0.55, 0.05], [0.1, 0.4]]) a.boudin([[r * x, r * y, 0], [r * (x + 0.28), r * (y + 0.34), 0], [r * (x + 0.3), r * (y + 0.72), 0]], (t) => 0.048 * (1 - t) + 0.003, OSS, { n: 5 }); } });
    // collier de dents et perles de bois
    a.os(OS.torse); for (let i = a.loin ? 2 : 0; i < (a.loin ? 7 : 9); i++) { const q = (i - 4) * 0.34, l = 0.1 + (i % 2 ? 0 : 0.05); a.push().t(Math.sin(q) * tw * 0.36, H - 0.06 - Math.cos(q) * 0.1, Math.cos(q) * td * 0.56 + 0.025).ry(q).rx(-0.22); a.boudin([[0, 0.02, 0], [0, -l * 0.5, 0.02], [0, -l, 0.005]], (t) => 0.033 * (1 - t) + 0.003, i % 2 ? OG : OSS, { n: 5 }); a.pop(); } a.boudin([[-tw * 0.37, H + 0.0, -0.02], [-tw * 0.33, H - 0.07, td * 0.34], [0, H - 0.145, td * 0.6], [tw * 0.33, H - 0.07, td * 0.34], [tw * 0.37, H + 0.0, -0.02], [0, H + 0.03, -td * 0.5], [-tw * 0.37, H, -0.02]], 0.024, CUIRF, { n: 4 });
    // visage de meneur : long nez, grandes oreilles, défenses, large sourire
    visage(a, R, { c: PE, f: PF, w: 0.96, m: 1.14, nez: 2.5, oreilles: 'longue', blanc: teinte('#fff0b0'), iris: teinte('#8a3a12'), bouche: 0, incline: 0.1, sourcil: VF, arcade: 0.045 });
    a.os(OS.tete).push().t(0, ty, 0.03).s(hd); a.boudin([[-0.33, -0.2, 0.36], [-0.2, -0.33, 0.43], [0, -0.38, 0.47], [0.2, -0.33, 0.43], [0.33, -0.2, 0.36]], (t) => 0.02 + 0.06 * Math.sin(t * 3.14), teinte('#5a2026'), { n: 5 }); a.boudin([[-0.24, -0.26, 0.42], [0, -0.345, 0.5], [0.24, -0.26, 0.42]], 0.036, BLANC, { n: 4, e: 0.1 }); a.deux(() => { a.boudin([[0.24, -0.4, 0.4], [0.37, -0.36, 0.56], [0.42, -0.1, 0.66], [0.38, 0.1, 0.66]], (t) => [0.08, 0.075, 0.05, 0.005][Math.round(t * 3)], OSS, { n: 6 }); a.boudin([[0.3, -0.06, 0.48], [0.43, -0.14, 0.34]], 0.032, OG, { n: 4 }); a.boudin([[0.32, -0.15, 0.46], [0.43, -0.23, 0.32]], 0.032, OG, { n: 4 }); const Pt = []; for (let i = 0; i <= 7; i++) { const q = i / 7 * 6.283; Pt.push([0.54 + Math.sin(q) * 0.02, -0.25 + Math.cos(q) * 0.1, -0.02 + Math.sin(q) * 0.1]); } a.boudin(Pt, 0.028, OG, { ...M, n: 4 }); });
    a.tour([[0.24, 0.53, 0.56, 0, -0.01], [0.42, 0.5, 0.53, 0, -0.03]], OC, { ...T, n: 12 }); a.tour([[0.3, 0.55, 0.58, 0, -0.01], [0.35, 0.55, 0.58, 0, -0.01]], CR, { ...T, n: 12 }); a.boule(0, 0.33, 0.57, 0.09, 0.1, 0.05, OG, { ...M, n: 7, k: 4 });
    a.tour([[0.34, 0.48, 0.52, 0, -0.04], [0.52, 0.4, 0.45, 0, -0.07], [0.64, 0.22, 0.26, 0, -0.16], [0.72, 0.15, 0.16, 0, -0.22]], VF, { n: 10 }); a.tour([[0.66, 0.19, 0.2, 0, -0.2], [0.75, 0.17, 0.18, 0, -0.23]], OG, { ...M, n: 8 });
    const nat = (P0, r, c, z) => { a.boudin(P0, (t) => r * (1 - 0.35 * t) * (1 + 0.12 * Math.cos(t * 19)), c, { n: 5 }); if (a.loin) return; const q = P0[z]; a.boule(q[0], q[1], q[2], r * 1.25, r * 0.8, r * 1.25, OG, { ...M, n: 6, k: 3 }); };
    a.os(OS.tete, OS.libre, (q) => lisse(H + 0.34, H - 0.1, q[1])); // la touffe nouée retombe en gerbe, les nattes suivent la tête
    for (let i = 0; i < 5; i += a.loin ? 2 : 1) { const q = (i - 2) * 0.55, x = Math.sin(q), z = -Math.cos(q); nat([[x * 0.07, 0.74, -0.24], [x * 0.2, 1.06 - Math.abs(i - 2) * 0.05, -0.34], [x * 0.42, 0.98 - Math.abs(i - 2) * 0.09, -0.7], [x * 0.56, 0.46, -0.9]], 0.12, i % 2 ? VI.map((v) => v * 1.25) : VI, 2); }
    for (let i = 0; i < 7; i += a.loin ? 1.5 : 1) { const q = (i - 3) * 0.47, x = Math.sin(q), z = -Math.cos(q), l = i === 3 ? 1.5 : 1.3 - Math.abs(i - 3) * 0.06; nat([[x * 0.48, 0.3, -0.04 + z * 0.48], [x * 0.62, -0.1, -0.06 + z * 0.62], [x * 0.68, -0.1 - l * 0.45, -0.08 + z * 0.74], [x * 0.64, -0.1 - l * 0.85, -0.08 + z * 0.78]], 0.1, i % 2 ? VI.map((v) => v * 1.25) : VF.map((v) => v * 1.4), i % 2 ? 2 : 3); } a.pop();
    // le cor : embouchure dans la main, courbe d'ivoire, trois cercles d'or, pavillon ouvert vers le ciel
    a.os(OS.armeD); const CO = [[0, 0.02, -0.26], [0, 0, -0.08], [0, 0.01, 0.12], [0, 0.07, 0.32], [0, 0.2, 0.47], [0, 0.39, 0.53]], rc = (t) => 0.036 + 0.085 * t ** 1.4; a.boudin(CO, rc, (t) => mel(teinte('#8a5a34'), OSS, lisse(0.15, 0.75, t)), { n: 8 });
    a.boudin([[0, 0.025, -0.32], [0, 0.02, -0.25]], 0.055, OG, { ...M, n: 7 }); for (const [k, r] of [[3, 0.083], [4, 0.108]]) { const A = CO[k - 1], C = CO[k + 1], q = Math.atan2(C[1] - A[1], C[2] - A[2]); a.push().t(...CO[k]).rx(Math.PI / 2 - q); a.tour([[-0.03, r, r], [0, r * 1.1, r * 1.1], [0.03, r, r]], OG, { ...M, n: 9 }); a.pop(); }
    a.push().t(0, 0.36, 0.53).rx(-0.02); a.tour([[-0.05, 0.105, 0.105], [0, 0.118, 0.118], [0.09, 0.145, 0.145], [0.18, 0.2, 0.2], [0.25, 0.275, 0.275]], OSS, { n: 12, ouvert: 1 }); a.tour([[0.215, 0.255, 0.255], [0.25, 0.292, 0.292], [0.285, 0.29, 0.29], [0.28, 0.25, 0.25]], OG, { ...M, n: 12, ouvert: 1 }); a.grille((u, v, i) => { const q = (i % 12) / 12 * 6.28318, r = 0.255 - v * 0.19; return [Math.sin(q) * r, 0.275 - v * 0.17, Math.cos(q) * r]; }, 12, 2, (u, v) => mel(teinte('#c8641e'), teinte('#ffd877'), v), { boucle: 1, e: 0.45, vers: [0, 1, 0] }); a.boule(0, 0.11, 0, 0.07, 0.02, 0.07, teinte('#fff0b0'), { e: 0.9, n: 6, k: 3 }); a.pop();
    a.boudin([[0, -0.04, 0.0], [0.02, -0.16, 0.16], [0, 0.0, 0.36]], 0.018, CUIRF, { n: 4 }); for (const [x, c] of [[-0.03, OC], [0.03, VI]]) a.boudin([[x, -0.1, 0.1], [x * 2, -0.24, 0.1], [x * 2.4, -0.38, 0.08]], (t) => 0.02 + t * 0.022, c, { ...T, n: 5 });
    etoffeCamp(a, R, { large: 0.42, z: 0.66 });
  },
};
// ---------- pièces partagées ----------
function pieds(a, R, c) { for (const s of [1, -1]) { a.os(s > 0 ? OS.tibiaD : OS.tibiaG).push().s(s, 1, 1); a.tour([[0, 0.065, 0.12, R.cx, 0.06, 0.6], [0.05, 0.065, 0.12, R.cx, 0.06], [0.11, 0.045, 0.06, R.cx, 0.02]], c, { n: 7 }); a.pop(); } }
function manche(a, R, s, c, b, k = 1) { const { ax, coude, main } = R, l = coude - main; a.os(s > 0 ? OS.avantD : OS.avantG).push().s(s, 1, 1); a.tour([[main + 0.07, 0.125 * k, 0.15 * k, ax, -0.035], [main + 0.1, 0.12 * k, 0.142 * k, ax, -0.03], [main + l * 0.6, 0.09 * k, 0.1 * k, ax, -0.01], [coude + 0.03, 0.074, 0.078, ax]], [b, b, c, c], { ...T, n: 9 }); a.pop(); }
/** Camail de camp : pour les figurines qui portent déjà quelque chose au dos. */
function camail(a, R, k) { const { H, tw, td, th } = R; a.os(OS.dos); a.grille((u, v, i) => { const q = (i % 14) / 14 * 6.28318, r = 0.62 + v * 0.5; return [Math.sin(q) * tw * 0.56 * r * k, H + 0.045 - v * th * 0.24 - (v > 0.9 && i % 2 ? 0.05 : 0), Math.cos(q) * td * 0.68 * r * k]; }, 14, 2, (u, v) => DRAP.map((x) => x * (v > 0.8 ? 1 : 0.86)), { mat: CAMP, boucle: 1 }); }
function voile(a, c, b, o) { // capuchon ouvert sur le visage, pan qui tombe sur les épaules
  const r0 = o.r || 1, Y = [o.bas, -0.72, -0.3, 0.08, 0.36, 0.62, 0.8 + (o.pointe || 0)], Rr = [0.74, 0.66, 0.6, 0.63, 0.56, 0.34, 0.03], Z = [-0.16, -0.1, -0.05, -0.03, -0.05, -0.1, -0.2 - (o.pointe || 0) * 0.8], ouv = [1.75, 2.05, 2.3, 2.45, 2.62, 3.1416, 3.1416];
  const S = (e) => (u, v) => { const j = Math.round(v * 6), q = (u - 0.5) * 2, A = Math.PI + q * ouv[j], r = Rr[j] * r0 * e * (1 + (j < 2 ? Math.cos(q * 16) * 0.05 : 0)); return [Math.sin(A) * r, Y[j], Z[j] + Math.cos(A) * r * 1.06]; };
  a.grille(S(1), 16, 6, (u) => (u < 0.07 || u > 0.93 ? b : c.map((q) => q * (0.84 + 0.16 * Math.abs(Math.cos(u * 25))))), { ...T, vers: [0, 0.4, -1] }); a.grille(S(0.93), 16, 6, o.dbl, { ...T, vers: [0, -0.2, 1] });
}
function crane0(a, c, l) { // crâne : calotte, pommettes, orbites creuses, dents
  a.tour([[-0.3, 0.24, 0.3, 0, 0.14, 0.8], [-0.2, 0.36, 0.4, 0, 0.08], [0.0, 0.47, 0.5, 0, 0.02], [0.24, 0.53, 0.56], [0.46, 0.42, 0.46, 0, -0.02], [0.6, 0.0, 0.0, 0, -0.03]], c, { n: 12 });
  a.tour([[-0.66, 0.16, 0.14, 0, 0.24, 0.8], [-0.56, 0.26, 0.22, 0, 0.2], [-0.42, 0.3, 0.24, 0, 0.16]], c, { n: 9 }); a.boudin([[-0.22, -0.34, 0.33], [0, -0.35, 0.42], [0.22, -0.34, 0.33]], 0.06, NOIR, { n: 4 });
  for (let i = -2; i <= 2; i++) a.boudin([[i * 0.085, -0.26, 0.44 - Math.abs(i) * 0.03], [i * 0.085, -0.4, 0.43 - Math.abs(i) * 0.03]], 0.035, BLANC, { n: 4 });
  a.deux(() => { a.boule(0.21, 0.06, 0.45, 0.15, 0.15, 0.09, NOIR, { n: 8, k: 4 }); a.boule(0.2, 0.05, 0.53, 0.075, 0.085, 0.04, l, { e: 1, n: 6, k: 3 }); a.boudin([[0.05, 0.14, 0.53], [0.22, 0.24, 0.52], [0.42, 0.12, 0.36]], 0.06, c, { n: 5 }); a.boudin([[0.2, -0.12, 0.47], [0.42, -0.1, 0.32]], 0.065, c, { n: 5 }); }); a.push().t(0, -0.12, 0.53); a.lame([[0, 0.09], [0.06, -0.06], [-0.06, -0.06]], 0.05, NOIR, { bord: NOIR }); a.pop();
}
const crane = (a, R, c, l) => { a.os(OS.tete).push().t(0, R.ty, 0.03).s(R.hd); crane0(a, c, l); a.pop(); };
function tetOrc(a, R, c, o) { // mâchoire lourde, défenses qui remontent
  visage(a, R, { c, w: o.w || 1.02, m: o.m || 1.2, nez: 1.5, colere: 1, oreilles: 'pointe', arcade: o.arcade, blanc: o.blanc || teinte('#ffe6a0'), iris: o.iris, lueur: o.lueur, f: c.map((v) => v * 0.55), bouche: 0 });
  a.os(OS.tete).push().t(0, R.ty, 0.03).s(R.hd); a.tour([[-0.66, 0.28, 0.2, 0, 0.26, 0.85], [-0.5, 0.42, 0.33, 0, 0.22], [-0.33, 0.44, 0.32, 0, 0.18]], c, { ...P, n: 10 }); a.boudin([[-0.3, -0.31, 0.43], [0, -0.325, 0.54], [0.3, -0.31, 0.43]], 0.03, teinte('#3a1a1e'), { n: 4 });
  const k = o.defense || 1; a.deux(() => a.boudin([[0.2, -0.4, 0.48], [0.25, -0.27, 0.58], [0.25, -0.27 + 0.26 * k, 0.56]], (t) => 0.07 * (1 - t) + 0.005, OSS, { n: 6 })); a.pop();
}
const faits = {};
/** loin : mêmes formes, moitié moins de facettes, pour la vue tactique. Renvoie le volume d'un personnage, construit à la première demande, ou null s'il garde sa figurine d'origine. */
function modele(id, D, loin) { if (!MODELES[id]) return null; const k = id + (loin ? '-' : '+'); if (!faits[k]) { const a = new Argile(loin); MODELES[id](a, reperes(D)); faits[k] = { id, ...a.rendu() }; } return faits[k]; }
window.M1_SCULPT = { modele, a: (id) => !!MODELES[id], ids: Object.keys(MODELES), OS, NB_OS, PAS, reperes, Argile, teinte, mel };
})();
