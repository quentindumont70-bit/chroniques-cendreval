// Petit sculpteur : formes implicites fondues -> maillage (surface nets), couleur et occlusion par sommet.
import * as THREE from 'three';
export const hex = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const S = Math.sqrt, A = Math.abs, MX = Math.max, MN = Math.min;
export const hash = (x, y = 0, z = 0) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };

function mk(dist, col, o = {}) { return { d: o.mir ? (x, y, z) => dist(A(x), y, z) : dist, col: typeof col === 'function' ? col : (c => () => c)(hex(col)), k: o.k ?? .02, sub: o.sub, cut: o.cut }; }
export const ell = (x0, y0, z0, a, b, c, col, o = {}) => {
  let R = null; if (o.rot) { const e = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...o.rot)).invert().elements; R = e; }
  return mk((x, y, z) => { x -= x0; y -= y0; z -= z0; if (R) { const X = R[0] * x + R[4] * y + R[8] * z, Y = R[1] * x + R[5] * y + R[9] * z; z = R[2] * x + R[6] * y + R[10] * z; x = X; y = Y; }
    const u = x / a, v = y / b, w = z / c, k0 = S(u * u + v * v + w * w); if (k0 < 1e-4) return -MN(a, b, c); const p = u / a, q = v / b, r = w / c; return k0 * (k0 - 1) / S(p * p + q * q + r * r); }, col, o);
};
export const cap = (ax, ay, az, bx, by, bz, ra, rb, col, o = {}) => { const X = bx - ax, Y = by - ay, Z = bz - az, L = X * X + Y * Y + Z * Z || 1e-6;
  return mk((x, y, z) => { x -= ax; y -= ay; z -= az; const h = MX(0, MN(1, (x * X + y * Y + z * Z) / L)); x -= X * h; y -= Y * h; z -= Z * h; return S(x * x + y * y + z * z) - (ra + (rb - ra) * h); }, col, o); };
export const box = (x0, y0, z0, a, b, c, r, col, o = {}) => { let R = null; if (o.rot) R = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...o.rot)).invert().elements;
  return mk((x, y, z) => { x -= x0; y -= y0; z -= z0; if (R) { const X = R[0] * x + R[4] * y + R[8] * z, Y = R[1] * x + R[5] * y + R[9] * z; z = R[2] * x + R[6] * y + R[10] * z; x = X; y = Y; }
    x = A(x) - a + r; y = A(y) - b + r; z = A(z) - c + r; const X = MX(x, 0), Y = MX(y, 0), Z = MX(z, 0); return S(X * X + Y * Y + Z * Z) + MN(MX(x, MX(y, z)), 0) - r; }, col, o); };
export const tor = (x0, y0, z0, Rr, r, sx, sz, col, o = {}) => mk((x, y, z) => { x = (x - x0) / sx; y -= y0; z = (z - z0) / sz; const q = S(x * x + z * z) - Rr; return (S(q * q + y * y) - r) * MN(1, sx, sz); }, col, o);
// Chaîne de capsules : pour mèches, tresses, moustaches.
export const strand = (pts, r0, r1, col, o) => { const out = []; for (let i = 0; i < pts.length - 1; i++) { const a = i / (pts.length - 1), b = (i + 1) / (pts.length - 1); out.push(cap(...pts[i], ...pts[i + 1], r0 + (r1 - r0) * a, r0 + (r1 - r0) * b, col, o)); } return out; };

export function sculpt(prims, bounds, res) {
  prims = prims.flat();
  const [x0, y0, z0, x1, y1, z1] = bounds, add = prims.filter(p => !p.sub), sub = prims.filter(p => p.sub), nA = add.length, nS = sub.length;
  const f = (x, y, z) => { let d = 1e3; for (let i = 0; i < nA; i++) { const p = add[i], e = p.d(x, y, z), k = p.k; if (k > 0) { const h = MX(k - A(d - e), 0) / k; d = MN(d, e) - h * h * k * .25; } else d = MN(d, e); }
    for (let i = 0; i < nS; i++) { const p = sub[i], e = -p.d(x, y, z), k = p.k || .001, h = MX(k - A(d - e), 0) / k; d = MX(d, e) + h * h * k * .25; } return d; };
  const nx = Math.ceil((x1 - x0) / res) + 1, ny = Math.ceil((y1 - y0) / res) + 1, nz = Math.ceil((z1 - z0) / res) + 1;
  const g = new Float32Array(nx * ny * nz).fill(1), B = 4, id = (i, j, k) => i + nx * (j + ny * k), diag = res * B * .9;
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
    const c = f(x0 + (i + B / 2) * res, y0 + (j + B / 2) * res, z0 + (k + B / 2) * res), far = A(c) > diag * 1.7;
    for (let c2 = k; c2 < MN(k + B, nz); c2++) for (let b = j; b < MN(j + B, ny); b++) for (let a = i; a < MN(i + B, nx); a++) g[id(a, b, c2)] = far ? c : f(x0 + a * res, y0 + b * res, z0 + c2 * res);
  }
  const vi = new Int32Array(nx * ny * nz).fill(-1), P = [], N = [], C = [], I = [];
  const co = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]], ed = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const v = new Float32Array(8), e = res * .5;
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0; for (let q = 0; q < 8; q++) { v[q] = g[id(i + co[q][0], j + co[q][1], k + co[q][2])]; if (v[q] < 0) m |= 1 << q; }
    if (m === 0 || m === 255) continue;
    let sx = 0, sy = 0, sz = 0, n = 0;
    for (const [a, b] of ed) { const va = v[a], vb = v[b]; if ((va < 0) === (vb < 0)) continue; const t = va / (va - vb); sx += co[a][0] + (co[b][0] - co[a][0]) * t; sy += co[a][1] + (co[b][1] - co[a][1]) * t; sz += co[a][2] + (co[b][2] - co[a][2]) * t; n++; }
    const x = x0 + (i + sx / n) * res, y = y0 + (j + sy / n) * res, z = z0 + (k + sz / n) * res;
    let a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e); const L = S(a * a + b * b + c * c) || 1; a /= L; b /= L; c /= L;
    vi[id(i, j, k)] = P.length / 3; P.push(x, y, z); N.push(a, b, c);
    let bi = add[0], bd = 1e9; for (const p of add) { const q = p.d(x, y, z) - (p.pri || 0); if (q < bd) { bd = q; bi = p; } } for (const p of sub) if (p.cut && A(p.d(x, y, z)) < res * 1.2) bi = p;
    const col = bi.col(x, y, z), ao = MX(.35, MN(1, .55 + 5 * MN(f(x + a * .05, y + b * .05, z + c * .05), .05) + 1.8 * MN(f(x + a * .12, y + b * .12, z + c * .12), .12)));
    C.push(col[0] * ao, col[1] * ao, col[2] * ao);
  }
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; flip ? I.push(a, c, b, a, d, c) : I.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = g[id(i, j, k)] < 0;
    if (s !== g[id(i + 1, j, k)] < 0) quad(vi[id(i, j - 1, k - 1)], vi[id(i, j, k - 1)], vi[id(i, j, k)], vi[id(i, j - 1, k)], !s);
    if (s !== g[id(i, j + 1, k)] < 0) quad(vi[id(i - 1, j, k - 1)], vi[id(i - 1, j, k)], vi[id(i, j, k)], vi[id(i, j, k - 1)], !s);
    if (s !== g[id(i, j, k + 1)] < 0) quad(vi[id(i - 1, j - 1, k)], vi[id(i, j - 1, k)], vi[id(i, j, k)], vi[id(i - 1, j, k)], !s);
  }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); G.setIndex(I);
  return G;
}

// --- alléger. Un téléphone (écran tactile) reçoit des sculptures un peu moins fines ; ?qualite=haute ou ?qualite=legere force le choix.
const voulu = typeof location === 'undefined' ? '' : new URLSearchParams(location.search).get('qualite');
export const LEGER = voulu ? voulu === 'legere' : typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
// index simplifié : un seul sommet gardé par petit cube de côté c, les triangles aplatis disparaissent
function fondu(g, c) {
  const P = g.attributes.position, I = g.userData.hi ? g.index.array.slice(0, g.userData.hi) : g.index.array, cells = new Map(), of = new Uint32Array(P.count);
  for (let i = 0; i < P.count; i++) { const k = (Math.floor(P.getX(i) / c) + 512) * 1048576 + (Math.floor(P.getY(i) / c) + 512) * 1024 + Math.floor(P.getZ(i) / c) + 512; let e = cells.get(k); if (!e) cells.set(k, e = { l: [], x: 0, y: 0, z: 0, v: 0 }); e.l.push(i); e.x += P.getX(i); e.y += P.getY(i); e.z += P.getZ(i); }
  for (const e of cells.values()) { const n = e.l.length; let b = 1e9; for (const i of e.l) { const d = (P.getX(i) - e.x / n) ** 2 + (P.getY(i) - e.y / n) ** 2 + (P.getZ(i) - e.z / n) ** 2; if (d < b) { b = d; e.v = i; } } for (const i of e.l) of[i] = e.v; }
  const o = []; for (let i = 0; i < I.length; i += 3) { const a = of[I[i]], b = of[I[i + 1]], d = of[I[i + 2]]; if (a !== b && b !== d && a !== d) o.push(a, b, d); } return o;
}
const petits = new WeakMap();
// version de loin (figurines) : mêmes sommets, moins de triangles
export function deLoin(g, c) { let q = petits.get(g); if (!q) { q = new THREE.BufferGeometry(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(fondu(g, c)); petits.set(g, q); } return q; }
// ombre à part : la fin de l'index porte la version simplifiée, tracée seulement dans la carte d'ombre
export function ombreLegere(m, c) {
  const g = m.geometry; if (!g.userData.lo) { const hi = Array.from(g.index.array), lo = fondu(g, c); g.setIndex(hi.concat(lo)); g.userData.hi = hi.length; g.userData.lo = lo.length; g.setDrawRange(0, hi.length); }
  m.onBeforeShadow = () => g.setDrawRange(g.userData.hi, g.userData.lo); m.onAfterShadow = () => g.setDrawRange(0, g.userData.hi); return m;
}
