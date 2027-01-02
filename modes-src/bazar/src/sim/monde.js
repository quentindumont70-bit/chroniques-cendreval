// Le lieu vu par la simulation : collisions, rayons, grille de marche et chemins.
import { CARTES } from '../data/cartes.js';
export const PAS = 0.55, HAUT = 1.8, RAYON = 0.42, CEL = 0.75;
const cl = (v, a, b) => (v < a ? a : v > b ? b : v);
export function creerMonde(id) {
  const C = CARTES[id], [X, Z] = C.demi;
  const B = C.boites.map(([x, z, l, p, h, y0, s]) => ({ x0: x - l / 2, x1: x + l / 2, z0: z - p / 2, z1: z + p / 2, y0, y1: h, s }));
  const nx = Math.ceil(2 * X / CEL), nz = Math.ceil(2 * Z / CEL), h = new Float32Array(nx * nz), M = { id, C, X, Z, B, nx, nz, h };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = -X + (i + 0.5) * CEL, z = -Z + (j + 0.5) * CEL; let y = 0; if (Math.abs(x) > X - 0.4 || Math.abs(z) > Z - 0.4) y = 99; for (const b of B) if (x > b.x0 - 0.36 && x < b.x1 + 0.36 && z > b.z0 - 0.36 && z < b.z1 + 0.36 && b.y1 > y) y = b.y1; h[j * nx + i] = y; }
  if (C.chemin) { const P = []; let d = 0; C.chemin.forEach((p, i) => { if (i) d += Math.hypot(p[0] - C.chemin[i - 1][0], p[1] - C.chemin[i - 1][1]); P.push([...p, d]); }); M.voie = P; M.long = d; }
  // Cellules réellement accessibles à pied depuis le sol d'une naissance.
  const vu = M.acces = new Uint8Array(nx * nz), n0 = C.naissances ? C.naissances[0][0] : C.attaque[0], F = [cellule(M, n0[0], n0[1])]; vu[F[0]] = 1; while (F.length) { const c = F.pop(); for (const v of voisins(M, c)) if (!vu[v]) { vu[v] = 1; F.push(v); } }
  return M;
}
export const cellule = (M, x, z) => cl(Math.floor((z + M.Z) / CEL), 0, M.nz - 1) * M.nx + cl(Math.floor((x + M.X) / CEL), 0, M.nx - 1);
export const centre = (M, c) => [-M.X + (c % M.nx + 0.5) * CEL, -M.Z + (Math.floor(c / M.nx) + 0.5) * CEL];
const libre = (M, a, b) => M.h[b] < 50 && M.h[b] - M.h[a] <= 1 && M.h[a] - M.h[b] <= 2.6;
function* voisins(M, c) { const i = c % M.nx, j = (c / M.nx) | 0; for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { if (!di && !dj) continue; const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= M.nx || b >= M.nz) continue; const v = b * M.nx + a; if (!libre(M, c, v)) continue; if (di && dj && (!libre(M, c, j * M.nx + a) || !libre(M, c, b * M.nx + i))) continue; yield v; } }
/** Point accessible le plus proche. */
export function proche(M, x, z) { const c = cellule(M, x, z); if (M.acces[c]) return c; let b = c, bd = 1e9; const [cx, cz] = [c % M.nx, (c / M.nx) | 0]; for (let r = 1; r < 9; r++) { for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) { if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue; const a = cx + di, e = cz + dj; if (a < 0 || e < 0 || a >= M.nx || e >= M.nz) continue; const v = e * M.nx + a; if (M.acces[v] && di * di + dj * dj < bd) { bd = di * di + dj * dj; b = v; } } if (bd < 1e9) break; } return b; }
/** A* sur la grille ; renvoie des points [x, z] déjà lissés. */
export function chemin(M, x0, z0, x1, z1) {
  const n = M.nx * M.nz, a = proche(M, x0, z0), b = proche(M, x1, z1); if (a === b) return [[x1, z1]];
  if (!M._g) { M._g = new Float32Array(n); M._p = new Int32Array(n); M._s = new Int32Array(n); M._n = 0; } const G = M._g, P = M._p, S = M._s, tour = ++M._n; const T = [], K = []; const bx = b % M.nx, bz = (b / M.nx) | 0, H = (c) => { const dx = Math.abs(c % M.nx - bx), dz = Math.abs(((c / M.nx) | 0) - bz); return Math.max(dx, dz) + 0.41 * Math.min(dx, dz); };
  const met = (c, k) => { let i = T.length; T.push(c); K.push(k); while (i) { const p = (i - 1) >> 1; if (K[p] <= k) break; T[i] = T[p]; K[i] = K[p]; i = p; } T[i] = c; K[i] = k; };
  const ote = () => { const r = T[0], c = T.pop(), k = K.pop(); if (T.length) { let i = 0; for (;;) { let q = 2 * i + 1; if (q >= T.length) break; if (q + 1 < T.length && K[q + 1] < K[q]) q++; if (K[q] >= k) break; T[i] = T[q]; K[i] = K[q]; i = q; } T[i] = c; K[i] = k; } return r; };
  S[a] = tour; G[a] = 0; P[a] = -1; met(a, H(a)); let ok = false, it = 0;
  while (T.length && it++ < 9000) { const c = ote(); if (c === b) { ok = true; break; } for (const v of voisins(M, c)) { const diag = (v % M.nx !== c % M.nx) && (((v / M.nx) | 0) !== ((c / M.nx) | 0)), g = G[c] + (diag ? 1.41 : 1) + Math.max(0, M.h[v] - M.h[c]) * 1.5; if (S[v] !== tour || g < G[v] - 1e-4) { S[v] = tour; G[v] = g; P[v] = c; met(v, g + H(v)); } } }
  if (!ok) return [[x1, z1]]; const L = []; for (let c = b; c >= 0; c = P[c]) L.push(centre(M, c)); L.reverse(); const [ex, ez] = centre(M, b); if (Math.hypot(ex - x1, ez - z1) < 1) L[L.length - 1] = [x1, z1];
  const R = []; let i = 0; while (i < L.length - 1) { let j = Math.min(L.length - 1, i + 14); while (j > i + 1 && !droit(M, L[i], L[j])) j--; R.push(L[j]); i = j; } return R;
}
function droit(M, a, b) { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(d / 0.3), px = -(b[1] - a[1]) / (d || 1) * 0.3, pz = (b[0] - a[0]) / (d || 1) * 0.3; for (const s of [-1, 1]) { let c = cellule(M, a[0], a[1]); for (let i = 1; i <= n; i++) { const v = cellule(M, a[0] + (b[0] - a[0]) * i / n + px * s, a[1] + (b[1] - a[1]) * i / n + pz * s); if (v === c) continue; if (Math.abs(M.h[v] - M.h[c]) > PAS) return false; c = v; } } return true; }
/** Hauteur du sol sous un corps posé en y. */
export function sol(M, x, z, y, r = RAYON * 0.7) { let s = 0; for (const b of M.B) if (b.y1 > s && b.y1 <= y + PAS && x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r) s = b.y1; return s; }
/** Sort un corps des murs. Renvoie vrai s'il a buté. */
export function degager(M, u, r, h) {
  let bute = false; for (let k = 0; k < 2; k++) for (const b of M.B) { if (b.y1 <= u.y + PAS || b.y0 >= u.y + h) continue; const cx = cl(u.x, b.x0, b.x1), cz = cl(u.z, b.z0, b.z1); let dx = u.x - cx, dz = u.z - cz, d = dx * dx + dz * dz; if (d >= r * r) continue; bute = true; if (d > 1e-8) { d = Math.sqrt(d); u.x = cx + dx / d * r; u.z = cz + dz / d * r; } else { const q = [u.x - b.x0, b.x1 - u.x, u.z - b.z0, b.z1 - u.z], m = Math.min(...q), i = q.indexOf(m); if (i === 0) u.x = b.x0 - r; else if (i === 1) u.x = b.x1 + r; else if (i === 2) u.z = b.z0 - r; else u.z = b.z1 + r; } }
  const X = M.X - r, Z = M.Z - r; if (Math.abs(u.x) > X) { u.x = cl(u.x, -X, X); bute = true; } if (Math.abs(u.z) > Z) { u.z = cl(u.z, -Z, Z); bute = true; } return bute;
}
/** Distance jusqu'au premier obstacle fixe (sol, murs, boîtes). */
export function rayon(M, ox, oy, oz, dx, dy, dz, max) {
  let t = max; if (dy < -1e-6) t = Math.min(t, -oy / dy); if (dx > 1e-6) t = Math.min(t, (M.X - ox) / dx); else if (dx < -1e-6) t = Math.min(t, (-M.X - ox) / dx); if (dz > 1e-6) t = Math.min(t, (M.Z - oz) / dz); else if (dz < -1e-6) t = Math.min(t, (-M.Z - oz) / dz);
  const ix = 1 / (dx || 1e-9), iy = 1 / (dy || 1e-9), iz = 1 / (dz || 1e-9);
  for (const b of M.B) { let a = (b.x0 - ox) * ix, c = (b.x1 - ox) * ix, n = Math.min(a, c), f = Math.max(a, c); if (f < 0 || n > t) continue; a = (b.z0 - oz) * iz; c = (b.z1 - oz) * iz; n = Math.max(n, Math.min(a, c)); f = Math.min(f, Math.max(a, c)); if (n > f || f < 0 || n > t) continue; a = (b.y0 - oy) * iy; c = (b.y1 - oy) * iy; n = Math.max(n, Math.min(a, c)); f = Math.min(f, Math.max(a, c)); if (n > f || f < 0) continue; if (n < t && n >= 0) t = n; }
  return Math.max(0, t);
}
/** Point du tracé de la charrette à s mètres du départ. */
export function surVoie(M, s) { const P = M.voie; s = cl(s, 0, M.long); let i = 1; while (i < P.length - 1 && P[i][2] < s) i++; const a = P[i - 1], b = P[i], k = (s - a[2]) / (b[2] - a[2]); return { x: a[0] + (b[0] - a[0]) * k, z: a[1] + (b[1] - a[1]) * k, yaw: Math.atan2(b[0] - a[0], b[1] - a[1]) }; }
