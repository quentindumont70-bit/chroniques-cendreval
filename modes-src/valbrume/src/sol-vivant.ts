/**
 * Ce qui suit le joueur dans le monde ouvert : dalles de terrain à finesse variable, herbe et sapins en volume.
 * Rien n'est dessiné loin s'il ne se voit pas, et chaque image ne fabrique qu'un petit morceau : pas de temps de chargement en marchant.
 */
import * as T from 'three';
import {ARBRES, cheminMonde, eauMonde, ecartVallee, reliefVallee as relief, RUISSEAU, solMonde, type Arbre} from './monde.ts';
import {axe, bruit, lisse} from './relief-vallee.ts';
import {REGLAGES_VALLEE as RV} from './reglages-vallee.ts';

const h2 = (a: number, b: number, c = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };

/** Terrain en arbre de quatre : des carrés de 576 m au loin, de 72 m sous les pieds, tous de n × n mailles. */
export function creerDalles(mat: T.Material, n: number) {
  const group = new T.Group(); group.name = 'terrain'; const RACINE = 576, FIN = 72, w = n + 3, idx: number[] = [];
  for (let j = 0; j < w - 1; j++) for (let i = 0; i < w - 1; i++) { const a = j * w + i; idx.push(a, a + w + 1, a + 1, a, a + w, a + w + 1); }
  const index = new T.BufferAttribute(new Uint16Array(idx), 1);
  type Dalle = {x: number; z: number; t: number; m: T.Mesh | null; vu: number; f: Dalle[] | null}; const racines: Dalle[] = [], vives = new Set<Dalle>(); let tour = 0, budget = 0;
  for (let x = -576; x < 576; x += RACINE) for (let z = -1104; z < 48; z += RACINE) racines.push({x, z, t: RACINE, m: null, vu: 0, f: null});
  const fabrique = (d: Dalle) => {
    const p = d.t / n, H = new Float32Array((n + 3) ** 2), P = new Float32Array(w * w * 3), N = new Float32Array(w * w * 3), K = new Float32Array(w * w * 3); for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) H[j * w + i] = relief(d.x + (i - 1) * p, d.z + (j - 1) * p);
    for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) { const k = (j * w + i) * 3, bi = i === 0 || i === w - 1, bj = j === 0 || j === w - 1, ci = Math.min(w - 2, Math.max(1, i)), cj = Math.min(w - 2, Math.max(1, j)), x = d.x + (ci - 1) * p, z = d.z + (cj - 1) * p, c = cj * w + ci;
      // le premier et le dernier rang pendent sous le bord : une jupe qui cache les raccords entre finesses
      P[k] = x; P[k + 1] = H[c] - (bi || bj ? p * 1.6 : 0); P[k + 2] = z; const nx = H[c - 1] - H[c + 1], nz = H[c - w] - H[c + w], l = Math.hypot(nx, 2 * p, nz); N[k] = nx / l; N[k + 1] = 2 * p / l; N[k + 2] = nz / l;
      if (d.t > RACINE / 2) continue; const m = -z, x0 = x - axe(Math.max(z, -330)), W = 13 + 80 * lisse(48, 135, m), eau = eauMonde(x, z); K[k] = cheminMonde(x, z); K[k + 2] = Math.hypot(x - 212, z + 128) < 80 || Math.abs(z - RUISSEAU.z(x)) < 8 && x > -130 && x < 180 ? 1 : 0; void eau;
      K[k + 1] = lisse(100, 118, m) * (1 - lisse(178, 205, m)) * (1 - lisse(W - 34, W - 18, Math.abs(x0))) * lisse(9, 15, Math.abs(x0)) * lisse(6, 10, Math.abs(z - RUISSEAU.z(x))) * (K[k] > .1 ? 0 : 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('aK', new T.BufferAttribute(K, 3)); g.setIndex(index); g.computeBoundingSphere(); d.m = new T.Mesh(g, mat); d.m.receiveShadow = true; d.m.matrixAutoUpdate = false; d.m.name = 'terrain'; group.add(d.m); vives.add(d); };
  const pret = (d: Dalle) => { if (!d.m && budget > 0) { budget--; fabrique(d); } return !!d.m; };
  const jeter = (d: Dalle) => { d.m!.geometry.dispose(); d.m!.removeFromParent(); d.m = null; vives.delete(d); };
  const montre = (d: Dalle) => { d.vu = tour; if (d.m) d.m.visible = true; };
  const visite = (d: Dalle, cx: number, cz: number) => { const dx = Math.max(d.x - cx, 0, cx - d.x - d.t), dz = Math.max(d.z - cz, 0, cz - d.z - d.t);
    if (d.t > FIN && Math.hypot(dx, dz) < d.t * .85) { d.f ??= [0, 1, 2, 3].map(i => ({x: d.x + (i & 1) * d.t / 2, z: d.z + (i >> 1) * d.t / 2, t: d.t / 2, m: null, vu: 0, f: null})); let tous = true; for (const f of d.f) if (f.m || f.f?.every(q => q.m) || pret(f)) { /* prête */ } else tous = false; if (tous) { d.vu = tour; for (const f of d.f) visite(f, cx, cz); return; } }
    if (pret(d)) montre(d); };
  return {group, update(cx: number, cz: number, max = 2) { tour++; budget = max; for (const d of vives) d.m!.visible = false; for (const r of racines) visite(r, cx, cz); if (vives.size > 150) for (const d of vives) if (tour - d.vu > 240 && d.t < RACINE) jeter(d); }, dispose() { for (const d of [...vives]) jeter(d); }};
}

/** Herbe : 4 × 4 carreaux de 16 m qui tournent autour du joueur comme un tapis roulant. */
export function creerHerbe(touffe: T.BufferGeometry, mat: T.Material, n: number) {
  const group = new T.Group(), C = 16, K = 4, M = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), p = new T.Vector3(), s3 = new T.Vector3(); group.name = 'herbe';
  const L = Array.from({length: K * K}, () => { const g = new T.BufferGeometry(); for (const [k, a] of Object.entries(touffe.attributes)) g.setAttribute(k, a as T.BufferAttribute); const F = new T.InstancedBufferAttribute(new Float32Array(n), 1); g.setAttribute('aF', F); const m = new T.InstancedMesh(g, mat, n); m.count = 0; m.name = 'herbe'; m.receiveShadow = true; m.boundingSphere = new T.Sphere(); group.add(m); return {m, F, i: 1e9, j: 1e9}; });
  const semer = (c: typeof L[number], I: number, J: number) => { c.i = I; c.j = J; let k = 0, ym = 0; for (let t = 0; t < n; t++) { const x = (I + h2(I, J, t)) * C, z = (J + h2(J, I, t + .5)) * C; if (z > -.2) continue; const y = relief(x, z), a = h2(t, I, J + .3); if (ecartVallee(x, z) > 52 || eauMonde(x, z) > y - .25 || cheminMonde(x, z) > .15 + a * .4 || bruit(x * .3, z * .3) < .27) continue; if (Math.hypot(relief(x + .7, z) - y, relief(x, z + .7) - y) > .62 || solMonde(x, z, y + 1.5) > y + .06) continue;
      const s = .75 + h2(t, J, I + .7) * .85, fl = bruit(x * .16 + 40, z * .16) > .66 && a < RV.fleurs ? (h2(I, t, J) < .7 ? 1 : 2) : 0; M.compose(p.set(x, y - .03, z), q.setFromEuler(e.set((a - .5) * .3, a * 43, (h2(J, t) - .5) * .3)), s3.set(s, s * (fl ? .75 : 1), s)); c.m.setMatrixAt(k, M); c.F.setX(k++, fl); ym += y; }
    c.m.count = k; c.m.instanceMatrix.needsUpdate = c.F.needsUpdate = true; c.m.boundingSphere!.set(p.set((I + .5) * C, k ? ym / k : -900, (J + .5) * C), C * .9); };
  return {group, update(x: number, z: number, max = 2) { const I0 = Math.round(x / C) - 2, J0 = Math.round(z / C) - 2; for (let j = J0; j < J0 + K && max > 0; j++) for (let i = I0; i < I0 + K && max > 0; i++) { const c = L[(((j % K) + K) % K) * K + ((i % K) + K) % K]; if (c.i !== i || c.j !== j) { semer(c, i, j); max--; } } }, dispose() { for (const c of L) { c.m.geometry.dispose(); c.m.dispose(); } }};
}

/** Les sapins les plus proches passent de la carte peinte au volume. `rayon` dit jusqu'où : au-delà, la carte reste. */
export function creerSapinsProches(g: T.BufferGeometry, mat: T.Material, prof: T.Material, n: number, ombre: boolean) {
  const P = 24, G = new Map<string, Arbre[]>(), m = new T.InstancedMesh(g, mat, n), M = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), p = new T.Vector3(), s = new T.Vector3(), rayon = {value: 0}; let lx = 1e9, lz = 1e9; m.count = 0; m.castShadow = ombre; m.receiveShadow = true; m.customDepthMaterial = prof; m.name = 'sapins-proches'; m.boundingSphere = new T.Sphere(); for (const a of ARBRES) if (a.genre < 2) { const k = Math.floor(a.x / P) + ',' + Math.floor(a.z / P); let L = G.get(k); if (!L) G.set(k, L = []); L.push(a); }
  return {mesh: m, rayon, update(x: number, z: number) { if (Math.hypot(x - lx, z - lz) < 1.5) return; lx = x; lz = z; const L: [number, Arbre][] = [], I = Math.floor(x / P), J = Math.floor(z / P), R = 34; for (let i = I - 2; i <= I + 2; i++) for (let j = J - 2; j <= J + 2; j++) for (const a of G.get(i + ',' + j) ?? []) { const d = Math.hypot(a.x - x, a.z - z); if (d < R) L.push([d, a]); }
    L.sort((a, b) => a[0] - b[0]); const k = Math.min(n, L.length); rayon.value = L.length > n ? L[n - 1][0] : R; for (let i = 0; i < k; i++) { const a = L[i][1], r = h2(a.x, a.z), w = a.h * (.95 + r * .3); m.setMatrixAt(i, M.compose(p.set(a.x, a.y - .1, a.z), q.setFromEuler(e.set((r - .5) * .05, r * 6.28, (r - .5) * -.05)), s.set(w, a.h, w))); } m.count = k; m.instanceMatrix.needsUpdate = true; m.boundingSphere!.set(p.set(x, L[0]?.[1].y ?? 0, z), R + 20); }, dispose() { m.dispose(); }};
}

/** Copies d'un même modèle, rangées par carrés pour que le hors-champ ne coûte rien. */
export function instancier(g: T.BufferGeometry, mat: T.Material, L: {x: number; y: number; z: number; s: number; a: number}[], pas: number, ombre: boolean) {
  const group = new T.Group(), P = new Map<string, typeof L>(), M = new T.Matrix4(), q = new T.Quaternion(), Y = new T.Vector3(0, 1, 0), p = new T.Vector3(), s = new T.Vector3(); for (const o of L) { const k = Math.floor(o.x / pas) + ',' + Math.floor(o.z / pas); let l = P.get(k); if (!l) P.set(k, l = []); l.push(o); }
  for (const l of P.values()) { const m = new T.InstancedMesh(g, mat, l.length); l.forEach((o, i) => m.setMatrixAt(i, M.compose(p.set(o.x, o.y, o.z), q.setFromAxisAngle(Y, o.a), s.setScalar(o.s)))); m.castShadow = ombre; m.receiveShadow = true; m.computeBoundingSphere(); group.add(m); } return {group, dispose() { for (const m of group.children as T.InstancedMesh[]) m.dispose(); }};
}
