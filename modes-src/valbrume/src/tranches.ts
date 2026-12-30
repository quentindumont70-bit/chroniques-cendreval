/**
 * Découpe le long du chemin (axe z). Une grande matière d'un seul tenant est toujours dessinée en entier, même derrière la caméra ;
 * en tranches, three.js écarte tout seul celles qui sont hors champ, pour l'image comme pour l'ombre.
 */
import * as T from 'three';

/** Instances (herbe, arbres) → un groupe de maillages. Les attributs par instance suivent ; matières et sommets restent partagés. */
export function trancherInstances(m: T.InstancedMesh, pas: number): T.Group {
  const G = new T.Group(), P = new Map<number, number[]>(), M = m.instanceMatrix.array; G.name = m.name;
  for (let i = 0; i < m.count; i++) { const k = Math.floor(M[i * 16 + 14] / pas); let L = P.get(k); if (!L) P.set(k, L = []); L.push(i); }
  for (const L of P.values()) {
    const g = new T.BufferGeometry(); g.setIndex(m.geometry.index);
    for (const [n, a] of Object.entries(m.geometry.attributes) as [string, T.BufferAttribute][]) { if (!(a instanceof T.InstancedBufferAttribute)) { g.setAttribute(n, a); continue; } const s = a.itemSize, d = new Float32Array(L.length * s); L.forEach((i, j) => d.set(a.array.subarray(i * s, i * s + s) as unknown as ArrayLike<number>, j * s)); g.setAttribute(n, new T.InstancedBufferAttribute(d, s)); }
    const t = new T.InstancedMesh(g, m.material, L.length); L.forEach((i, j) => (t.instanceMatrix.array as Float32Array).set((M as Float32Array).subarray(i * 16, i * 16 + 16), j * 16));
    t.name = m.name; t.castShadow = m.castShadow; t.receiveShadow = m.receiveShadow; if (m.customDepthMaterial) t.customDepthMaterial = m.customDepthMaterial; t.computeBoundingSphere(); t.boundingSphere!.radius += .6; G.add(t);
  }
  m.dispose(); return G;
}
/** Maillage indexé (terrain, village) → un groupe ; chaque triangle va dans la tranche de son centre. `bords` : z décroissants. */
export function trancherMaillage(m: T.Mesh, bords: number[]): T.Group {
  const G = new T.Group(), g = m.geometry, I = g.index!.array, P = g.attributes.position, L: number[][] = Array.from({length: bords.length + 1}, () => []), v = new T.Vector3(); G.name = m.name; G.position.copy(m.position); G.quaternion.copy(m.quaternion); G.scale.copy(m.scale); G.updateMatrix();
  for (let i = 0; i < I.length; i += 3) { let z = 0; for (let k = 0; k < 3; k++) z += v.fromBufferAttribute(P as T.BufferAttribute, I[i + k]).applyMatrix4(G.matrix).z / 3; let t = 0; while (t < bords.length && z < bords[t]) t++; L[t].push(I[i], I[i + 1], I[i + 2]); }
  for (const idx of L) { if (!idx.length) continue; const s = new T.BufferGeometry(); for (const [n, a] of Object.entries(g.attributes)) s.setAttribute(n, a); s.setIndex(idx); const b = new T.Box3(); for (const i of idx) b.expandByPoint(v.fromBufferAttribute(P as T.BufferAttribute, i)); s.boundingBox = b; s.boundingSphere = b.getBoundingSphere(new T.Sphere()); const t = new T.Mesh(s, m.material); t.name = m.name; t.castShadow = m.castShadow; t.receiveShadow = m.receiveShadow; G.add(t); }
  return G;
}
/** Libère les géométries propres à un groupe de tranches. */
export const libererTranches = (G: T.Group) => { for (const t of G.children as T.Mesh[]) { t.geometry.dispose(); if (t instanceof T.InstancedMesh) t.dispose(); } };
