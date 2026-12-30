/** Forge : petit atelier de géométrie hors ligne (Node). Produit des triangles avec uv en mètres/2, couche de matière et poids d'os. */
import * as T from 'three';
export type V3 = [number, number, number];
export function rng(seed: number) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export type Skin = [number, number][]; // [os, poids] ≤ 4
export type Section = {y: number; rx: number; rz: number; cx?: number; cz?: number; n?: number};
type GridOpt = {closed?: boolean; flip?: boolean; double?: boolean; uv?: [number, number]; flat?: boolean};
export class Forge {
  /** Version allégée (téléphones) : blocs sans chanfrein (12 triangles au lieu de 44), tubes et fûts moins facettés. */
  static leger = false;
  pos: number[] = []; nor: number[] = []; uv: number[] = []; layer: number[] = []; tint: number[] = []; skinI: number[] = []; skinW: number[] = []; idx: number[] = [];
  m = new T.Matrix4(); private stack: T.Matrix4[] = [];
  uvk: Record<number, number> = {}; densite = 1; couche = 0; teinte = .75; skin: ((p: T.Vector3) => Skin) | null = null; deform: ((p: T.Vector3) => void) | null = null;
  r: () => number;
  constructor(seed = 7) { this.r = rng(seed); }
  at(x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, s = 1, fn?: () => void) {
    this.stack.push(this.m.clone());
    this.m.multiply(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), new T.Vector3(s, s, s)));
    if (fn) { fn(); this.pop(); }
    return this;
  }
  pop() { this.m = this.stack.pop()!; }
  private v(p: T.Vector3, n: T.Vector3, u: number, v: number) {
    const q = p.clone().applyMatrix4(this.m), k = n.clone().transformDirection(this.m);
    const w = this.skin ? this.skin(q) : [];
    if (this.deform) { // normale déformée par différences finies
      const t = Math.abs(k.y) < .9 ? new T.Vector3(0, 1, 0).cross(k).normalize() : new T.Vector3(1, 0, 0), b = k.clone().cross(t).normalize(), e = .01;
      const a1 = q.clone().addScaledVector(t, e), a2 = q.clone().addScaledVector(b, e); this.deform(q); this.deform(a1); this.deform(a2);
      const nn = a1.sub(q).cross(a2.sub(q)).normalize(); if (nn.dot(k) < 0) nn.negate(); k.copy(nn);
    }
    this.pos.push(q.x, q.y, q.z); this.nor.push(k.x, k.y, k.z); const kk = this.uvk[this.couche] ?? 1; this.uv.push(u * kk, v * kk); this.layer.push(this.couche); this.tint.push(this.teinte);
    let s = 0; for (const x of w) s += x[1];
    for (let i = 0; i < 4; i++) { this.skinI.push(w[i]?.[0] ?? 0); this.skinW.push(w[i] ? w[i][1] / s : 0); }
    return this.pos.length / 3 - 1;
  }
  tri(a: V3, b: V3, c: V3, uo = 0, vo = 0) { this.poly([a, b, c], uo, vo); }
  /** Polygone convexe plat, uv projetées sur son plan dominant. */
  poly(pts: V3[], uo = 0, vo = 0) {
    const P = pts.map(p => new T.Vector3(...p)), n = new T.Vector3(); for (let i = 1; i < P.length - 1; i++) n.add(P[i].clone().sub(P[0]).cross(P[i + 1].clone().sub(P[0]))); n.normalize();
    const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
    const uvOf = (p: T.Vector3): [number, number] => ay >= ax && ay >= az ? [p.x, p.z] : ax > az ? [p.z, p.y] : [p.x, p.y];
    const id = P.map(p => { const [u, v] = uvOf(p); return this.v(p, n, u / 2 + uo, v / 2 + vo); });
    for (let i = 1; i < id.length - 1; i++) this.idx.push(id[0], id[i], id[i + 1]);
  }
  /** Polygone orienté vers `out`. */
  vers(p: V3[], out: V3) { const a = new T.Vector3(...p[0]), n = new T.Vector3(...p[1]).sub(a).cross(new T.Vector3(...p[2]).sub(a)); if (n.dot(new T.Vector3(...out)) < 0) p.reverse(); this.poly(p, this.r(), this.r()); }
  /** Boîte chanfreinée (44 triangles, 34 sans dessous) : chaque arête accroche la lumière. */
  bloc(w: number, h: number, d: number, bevel = .035, jitter = 0, o: {dessous?: boolean; dos?: boolean} = {}) {
    const r = this.r, uo = r(), vo = r(), b = Forge.leger ? 0 : Math.min(bevel, w * .3, h * .3, d * .3);
    const J = () => (r() - .5) * jitter, c: Record<string, V3> = {};
    const S = [-1, 1];
    for (const x of S) for (const y of S) for (const z of S) { const jx = J(), jy = J(), jz = J();
      const X = x * w / 2 + jx, Y = y * h / 2 + jy, Z = z * d / 2 + jz, k = `${x}${y}${z}`;
      c[k + 'x'] = [X, Y - y * b, Z - z * b]; c[k + 'y'] = [X - x * b, Y, Z - z * b]; c[k + 'z'] = [X - x * b, Y - y * b, Z]; }
    const g = (x: number, y: number, z: number, f: string) => c[`${x}${y}${z}${f}`];
    const face = (p: V3[], out: V3) => { const a = new T.Vector3(...p[0]), n = new T.Vector3(...p[1]).sub(a).cross(new T.Vector3(...p[2]).sub(a)); if (n.dot(new T.Vector3(...out)) < 0) p.reverse(); this.poly(p, uo, vo); };
    for (const s of S) {
      face([g(s, -1, -1, 'x'), g(s, 1, -1, 'x'), g(s, 1, 1, 'x'), g(s, -1, 1, 'x')], [s, 0, 0]);
      if (s > 0 || o.dessous !== false) face([g(-1, s, -1, 'y'), g(1, s, -1, 'y'), g(1, s, 1, 'y'), g(-1, s, 1, 'y')], [0, s, 0]);
      if (s > 0 || o.dos !== false) face([g(-1, -1, s, 'z'), g(1, -1, s, 'z'), g(1, 1, s, 'z'), g(-1, 1, s, 'z')], [0, 0, s]);
      if (Forge.leger) continue;
      for (const t of S) {
        if (t > 0 || o.dessous !== false) { face([g(s, t, -1, 'x'), g(s, t, 1, 'x'), g(s, t, 1, 'y'), g(s, t, -1, 'y')], [s, t, 0]); face([g(-1, t, s, 'z'), g(1, t, s, 'z'), g(1, t, s, 'y'), g(-1, t, s, 'y')], [0, t, s]); }
        face([g(s, -1, t, 'x'), g(s, 1, t, 'x'), g(s, 1, t, 'z'), g(s, -1, t, 'z')], [s, 0, t]);
        for (const q of S) if (t > 0 || o.dessous !== false) face([g(s, t, q, 'x'), g(s, t, q, 'y'), g(s, t, q, 'z')], [s, t, q]);
      }
    }
  }
  /** Surface paramétrique lissée. fn(u,v) avec u,v ∈ [0,1]. */
  grille(nu: number, nv: number, fn: (u: number, v: number) => V3, o: GridOpt = {}) {
    const [su, sv] = o.uv ?? [1, 1], uo = this.r(), vo = this.r(), P: T.Vector3[][] = [];
    for (let j = 0; j <= nv; j++) { P.push([]); for (let i = 0; i <= nu; i++) P[j].push(new T.Vector3(...fn(i / nu, j / nv))); }
    const N = (i: number, j: number) => {
      const w = (k: number) => o.closed ? (k + nu) % nu : Math.min(nu, Math.max(0, k));
      const du = P[j][w(i + 1)].clone().sub(P[j][w(i - 1)]), dv = P[Math.min(nv, j + 1)][i].clone().sub(P[Math.max(0, j - 1)][i]);
      if (du.lengthSq() < 1e-10) { const jj = j === 0 ? 1 : j - 1; du.copy(P[jj][w(i + 1)]).sub(P[jj][w(i - 1)]); }
      const n = du.cross(dv); if (o.flip) n.negate(); return n.lengthSq() > 1e-14 ? n.normalize() : new T.Vector3(0, 1, 0);
    };
    const pass = (back: boolean) => {
      if (o.flat) { for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = [P[j][i], P[j][i + 1], P[j + 1][i + 1], P[j + 1][i]]; const n = q[1].clone().sub(q[0]).cross(q[3].clone().sub(q[0])); if (n.lengthSq() < 1e-14) n.copy(q[2]).sub(q[1]).cross(q[3].clone().sub(q[1])); n.normalize(); if (o.flip !== back) n.negate();
        const uvs = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], id = q.map((p, k) => this.v(p, n, uvs[k][0] / nu * su + uo, uvs[k][1] / nv * sv + vo)); if (o.flip !== back) id.reverse(); this.idx.push(id[0], id[1], id[2], id[0], id[2], id[3]); } return; }
      const id: number[][] = [];
      for (let j = 0; j <= nv; j++) { id.push([]); for (let i = 0; i <= nu; i++) { const n = N(i, j); if (back) n.negate(); id[j].push(this.v(P[j][i], n, i / nu * su + uo, j / nv * sv + vo)); } }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = id[j][i], b = id[j][i + 1], c = id[j + 1][i + 1], d = id[j + 1][i]; if (!!o.flip !== back) this.idx.push(a, c, b, a, d, c); else this.idx.push(a, b, c, a, c, d); }
    };
    pass(false); if (o.double) pass(true);
  }
  /** Fût : sections superelliptiques empilées. `mod` = facteur radial (arêtes, cannelures, plis). a0/a1 = plaque ouverte avec épaisseur. */
  fut(sec: Section[], seg: number, o: {a0?: number; a1?: number; ep?: number; mod?: (a: number, t: number) => number; sub?: number; caps?: boolean; flat?: boolean; ouv?: (t: number) => number; creux?: boolean} = {}) {
    seg = Math.max(4, Math.round(seg * this.densite * (Forge.leger ? .7 : 1))); const open = o.a0 !== undefined, a0 = o.a0 ?? 0, a1 = o.a1 ?? Math.PI * 2, sub = o.sub ?? 1, nv = (sec.length - 1) * sub;
    const S = (t: number) => { const f = Math.min(sec.length - 1.0001, t * (sec.length - 1)), i = Math.floor(f), k = f - i, A = sec[i], B = sec[i + 1], C = (p: keyof Section, d: number) => {
      const P0 = sec[Math.max(0, i - 1)][p] ?? d, P1 = A[p] ?? d, P2 = B[p] ?? d, P3 = sec[Math.min(sec.length - 1, i + 2)][p] ?? d; if (sub === 1) return lerp(P1, P2, k);
      return .5 * (2 * P1 + (P2 - P0) * k + (2 * P0 - 5 * P1 + 4 * P2 - P3) * k * k + (3 * P1 - P0 - 3 * P2 + P3) * k * k * k); };
      return {y: lerp(A.y, B.y, k), rx: C('rx', 0), rz: C('rz', 0), cx: C('cx', 0), cz: C('cz', 0), n: C('n', 2)}; };
    const P = (off: number) => (u: number, v: number): V3 => { const s = S(v), oo = o.ouv ? o.ouv(v) : 0, a = lerp(a0 + oo, a1 - oo, u), c = Math.cos(a), z = Math.sin(a), e = 2 / s.n, m = o.mod ? o.mod(a, v) : 1;
      return [s.cx + Math.sign(c) * Math.abs(c) ** e * Math.max(.0005, s.rx * m - off), s.y, s.cz + Math.sign(z) * Math.abs(z) ** e * Math.max(.0005, s.rz * m - off)]; };
    const mid = sec[sec.length >> 1], uvs: [number, number] = [(a1 - a0) * (mid.rx + mid.rz) / 4, Math.abs(sec[sec.length - 1].y - sec[0].y) / 2];
    const up = sec[sec.length - 1].y > sec[0].y, out = P(0);
    this.grille(seg, nv, out, {closed: !open, flip: up, uv: uvs, flat: o.flat});
    const ep = o.ep ?? 0;
    if (ep > 0) { const inn = P(ep); this.grille(seg, o.creux ? nv : 1, inn, {closed: !open, flip: !up, uv: uvs, flat: o.flat});
      for (const v of [0, 1]) this.grille(seg, 1, (u, w) => w ? inn(u, v) : out(u, v), {closed: !open, flip: (v === 1) === up, uv: [uvs[0], .02], flat: true});
      if (open) for (const u of [0, 1]) this.grille(1, nv, (w, v) => w ? inn(u, v) : out(u, v), {flip: (u === 0) !== up ? true : false, uv: [.02, uvs[1]], flat: true}); }
    if (o.caps) for (const v of [0, 1]) { const s = S(v); this.grille(seg, 1, (u, w) => { const p = out(u, v); return w ? [s.cx, s.y, s.cz] : p; }, {closed: !open, flip: (v === 1) === up, uv: [uvs[0], .1], flat: true}); }
  }
  /** Anneau (arc) à section rectangulaire chanfreinée, dans le plan XY. `ondule` = variation du rayon. */
  anneau(R: number, w: number, d: number, a0: number, a1: number, seg: number, o: {bevel?: number; ondule?: (a: number) => number; flat?: boolean; effile?: number} = {}) {
    const b = o.bevel ?? Math.min(w, d) * .22, X = w / 2, Z = d / 2, prof: [number, number][] = [[X, -Z + b], [X, Z - b], [X - b, Z], [-X + b, Z], [-X, Z - b], [-X, -Z + b], [-X + b, -Z], [X - b, -Z]];
    const full = Math.abs(a1 - a0 - Math.PI * 2) < 1e-3;
    const pt = (u: number, k: number): V3 => { const a = lerp(a0, a1, u), [dr, z] = prof[k % 8], e = o.effile ? Math.min(1, .25 + Math.min(u, 1 - u) / o.effile) : 1, rr = R + dr * e + (o.ondule?.(a) ?? 0); return [Math.cos(a) * rr, Math.sin(a) * rr, z * e]; };
    for (let k = 0; k < 8; k++) this.grille(seg, 1, (u, v) => pt(u, v ? k + 1 : k), {uv: [(a1 - a0) * R / 2, Math.hypot(prof[(k + 1) % 8][0] - prof[k][0], prof[(k + 1) % 8][1] - prof[k][1]) / 2], flat: o.flat});
    if (!full) for (const u of [0, 1]) { const p = prof.map((_, k) => pt(u, k)), a = u ? a1 : a0, s = u ? 1 : -1; this.vers(p, [-Math.sin(a) * s, Math.cos(a) * s, 0]); }
  }
  /** Tube le long d'une polyligne (branches, chaînes, sangles). */
  tube(pts: V3[], rad: (t: number) => number, seg = 6) {
    if (Forge.leger) seg = Math.max(3, Math.round(seg * .55));
    const c = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), n = Forge.leger ? Math.max(1, pts.length - 1) : Math.max(2, (pts.length - 1) * 2), fr = c.computeFrenetFrames(n, false), L = c.getLength();
    this.grille(seg, n, (u, v) => { const i = Math.round(v * n), p = c.getPointAt(v), a = u * Math.PI * 2, r = rad(v); return p.addScaledVector(fr.normals[i], Math.cos(a) * r).addScaledVector(fr.binormals[i], Math.sin(a) * r).toArray() as V3; }, {closed: true, uv: [Math.max(.05, rad(.5) * 3), L / 2]});
  }
  /** Rocher : icosphère déformée. */
  rocher(rx: number, ry: number, rz: number, det = 2, amp = .28) {
    if (Forge.leger) det = Math.max(0, det - 1);
    const g = new T.IcosahedronGeometry(1, det), p = g.attributes.position, s = this.r() * 90, uo = this.r();
    const f = (v: T.Vector3) => { const n = Math.sin(v.x * 2.3 + s) * Math.cos(v.y * 2.9 - s) + .6 * Math.sin(v.z * 4.1 + s * 2) * Math.cos(v.x * 3.7) + .3 * Math.sin(v.y * 7 + s); const k = 1 + n * amp * .5; return [v.x * k * rx, v.y * k * ry, v.z * k * rz] as V3; };
    for (let i = 0; i < p.count; i += 3) this.poly([0, 1, 2].map(k => f(new T.Vector3().fromBufferAttribute(p, i + k))), uo, 0);
  }
  get tris() { return this.idx.length / 3; }
}
