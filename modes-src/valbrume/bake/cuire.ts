import * as T from 'three';
import {MeshBVH} from 'three-mesh-bvh';
import {Forge, rng} from './forge.ts';
export type Lampe = {p: [number, number, number]; canal: 1 | 2; force: number; portee: number; rayon: number};
const fus = (L: Forge[]) => { const g = new T.BufferGeometry(), pos: number[] = [], idx: number[] = []; for (const f of L) { const o = pos.length / 3; for (const v of f.pos) pos.push(v); for (const i of f.idx) idx.push(i + o); } g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); return g; };
/** Occlusion (48 rayons cosinus) + lumières fixes avec ombres douces (6 rayons). Renvoie (ao, chaud, froid, teinte) par sommet. */
export function cuire(f: Forge, occ: Forge[], lampes: Lampe[], o: {brut?: boolean; rayons?: number; portee?: number; mat?: T.Matrix4; double?: boolean} = {}) {
  const bvh = new MeshBVH(fus(occ)), n = f.pos.length / 3, out = new Float32Array(n * 4), R = rng(1), N = o.rayons ?? 48, P = o.portee ?? 5, cache = new Map<string, [number, number, number]>(), ray = new T.Ray(), p = new T.Vector3(), k = new T.Vector3(), t = new T.Vector3(), b = new T.Vector3();
  const dirs = Array.from({length: N}, (_, i) => { const u = (i + .5) / N, a = i * 2.39996; return [Math.sqrt(u) * Math.cos(a), Math.sqrt(u) * Math.sin(a), Math.sqrt(1 - u)]; });
  for (let i = 0; i < n; i++) {
    p.set(f.pos[i * 3], f.pos[i * 3 + 1], f.pos[i * 3 + 2]); k.set(f.nor[i * 3], f.nor[i * 3 + 1], f.nor[i * 3 + 2]); if (o.mat) { p.applyMatrix4(o.mat); k.transformDirection(o.mat); }
    const key = [p.x, p.y, p.z].map(v => v.toFixed(2)).join() + [k.x, k.y, k.z].map(v => v.toFixed(1)).join(); let c = cache.get(key);
    if (!c) { t.set(Math.abs(k.y) < .9 ? 0 : 1, Math.abs(k.y) < .9 ? 1 : 0, 0).cross(k).normalize(); b.copy(k).cross(t); const org = p.clone().addScaledVector(k, .025); let open = 0; const rot = R() * 6.28, cr = Math.cos(rot), sr = Math.sin(rot);
      for (const [x, y, z] of dirs) { ray.origin.copy(org); ray.direction.set(0, 0, 0).addScaledVector(t, x * cr - y * sr).addScaledVector(b, x * sr + y * cr).addScaledVector(k, z); const h = bvh.raycastFirst(ray, T.DoubleSide, 0, P); open += h ? Math.min(1, h.distance / P) ** 1.2 : 1; }
      c = [open / N, 0, 0];
      for (const l of lampes) { const d = new T.Vector3(...l.p).sub(p), D = d.length(); if (D > l.portee) continue; let vis = 0; for (let s = 0; s < 6; s++) { const q = new T.Vector3(l.p[0] + (R() - .5) * l.rayon, l.p[1] + (R() - .5) * l.rayon, l.p[2] + (R() - .5) * l.rayon).sub(org), L = q.length(); ray.origin.copy(org); ray.direction.copy(q.divideScalar(L)); const h = bvh.raycastFirst(ray, T.DoubleSide, 0, L - .45); if (!h) vis++; }
        const nl = Math.max(0, d.dot(k) / D) * .85 + .15, w = (1 - (D / l.portee) ** 4) ** 2; c[l.canal] += vis / 6 * nl * w * l.force / (1 + D * D * .35); }
      cache.set(key, c); }
    out[i * 4] = Math.sqrt(c[0]); out[i * 4 + 1] = Math.min(1, Math.sqrt(c[1])); out[i * 4 + 2] = Math.min(1, Math.sqrt(c[2])); out[i * 4 + 3] = o.brut ? f.tint[i] : Math.min(1, f.tint[i] * .5);
  }
  return out;
}
