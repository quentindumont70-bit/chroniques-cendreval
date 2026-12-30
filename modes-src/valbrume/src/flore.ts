/** Végétation peinte par le code : un atlas 512 × 128 (deux sapins, un feuillu, une branche) et les formes qui le portent. */
import * as T from 'three';
import {bruit} from './relief-vallee.ts';
const cl = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** r = valeur 0–1 dans la rampe, a = découpe. Quatre cases de 128 × 128. */
export function atlasFlore() {
  const N = 128, W = N * 4, d = new Uint8Array(W * N * 4), put = (c: number, x: number, y: number, v: number, a: number) => { const o = (y * W + c * N + x) * 4; d[o] = d[o + 1] = d[o + 2] = cl(v) * 255; d[o + 3] = a > 0 ? 255 : 0; };
  for (let c = 0; c < 4; c++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const X = (x + .5) / N * 2 - 1, v = 1 - (y + .5) / N, n = bruit(x * .28 + c * 50, y * .28), m = bruit(x * .09 + c * 90, y * .09); // v = 0 en haut
    if (c < 2) { // sapin : étages retombants, dentelés
      const k = c ? 8 : 10, p = (Math.pow(v, .8) - Math.abs(X) * (.16 + .05 * c)) * k + (m - .5) * .9, f = p - Math.floor(p), larg = (.05 + .9 * Math.pow(v, .85)) * (.42 + .58 * f) * (c ? .8 : .66) + (n - .5) * .2, tronc = Math.abs(X) < .045 && v > .9;
      put(c, x, y, tronc ? .1 : .16 + (1 - f) * .5 + n * .3 + X * .12 - (Math.abs(X) < .12 ? .06 : 0), (v > .015 && v < .955 && Math.abs(X) < larg) || tronc ? 1 : 0);
    } else if (c === 2) { // feuillu : grappes rondes, chacune éclairée d'en haut à droite
      let a = 0, val = 0, zmax = -9; for (let i = 0; i < 22; i++) { const h = bruit(i * 7.3, 3.1), g = bruit(i * 5.1, 9.7), an = i * 2.4, R = .56 * Math.sqrt(i / 22), cx = Math.cos(an) * R + (h - .5) * .2, cy = Math.sin(an) * R * .82 + .08, ra = .23 + g * .13, ex = X - cx, ey = (v * 2 - 1) - cy, q = Math.hypot(ex, ey) + (n - .5) * .13; if (q < ra) { const z = i * .02 - cy * .7 - q; if (z > zmax) { zmax = z; val = .42 + (ex * .8 - ey * 1.25) / ra * .28 + (n - .5) * .34 - cy * .16; a = 1; } } } put(c, x, y, val, a);
    } else { // branche de sapin vue de dessus : axe en bas → en haut
      const t = 1 - v, l = (.94 - t * .7) * (.55 + .45 * Math.sin(cl(t * 5) * 1.57)), peigne = Math.abs(Math.sin((t * 26 - Math.abs(X) * 9 + m * 2))), bord = l * (.62 + .38 * peigne) + (n - .5) * .16; put(c, x, y, .3 + peigne * .3 + n * .3 - Math.abs(X) * .12 + t * .3 - .06, Math.abs(X) < bord && t < .985 && (peigne > .3 || Math.abs(X) < .3 * l) ? 1 : 0); }
  }
  const t = new T.DataTexture(d, W, N); t.magFilter = T.NearestFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
/** Grand sapin proche : tronc et branches en cartes tombantes. Hauteur 1, à mettre à l'échelle. uv dans la case « branche ». */
export function sapinProche(graine = 1, etages = 11) {
  const p: number[] = [], n: number[] = [], u: number[] = [], r: number[] = []; let s = graine * 9.7; const al = () => { s += 1.37; return bruit(s * 3.3, s * 1.7 + 5); };
  const tri = (P: number[][], N: number[][], U: number[][], R: number) => { for (const i of [0, 1, 2, 0, 2, 3]) { p.push(...P[i]); n.push(...N[i]); u.push(...U[i]); r.push(R); } };
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283, b = (i + 1) / 6 * 6.283, q = (an: number, y: number, e: number) => [Math.cos(an) * e, y, Math.sin(an) * e], N = (an: number) => [Math.cos(an), .1, Math.sin(an)]; tri([q(a, -.03, .026), q(b, -.03, .026), q(b, .9, .004), q(a, .9, .004)], [N(a), N(b), N(b), N(a)], [[-1, 0], [-1, 0], [-1, 1], [-1, 1]], 0); }
  for (let e = 0; e < etages; e++) { const t = e / (etages - 1), y = .13 + .8 * Math.pow(t, .92), L = (.215 * (1 - t) + .026) * (.88 + al() * .3), k = Math.max(5, Math.round(11 - t * 5)), o = al() * 6; for (let i = 0; i < k; i++) { const a = o + i / k * 6.283 + (al() - .5) * .4, c = Math.cos(a), z = Math.sin(a), l = L * (.8 + al() * .4), w = l * .3, ch = l * (.34 + al() * .25), y0 = y + (al() - .5) * .03;
    // deux segments : la branche monte un peu puis retombe
    const A = [c * .01, y0, z * .01], B = [c * l * .55, y0 - ch * .22, z * l * .55], D = [c * l, y0 - ch, z * l], S = [-z, 0, c], P = (q: number[], m: number, d: number) => [q[0] + S[0] * w * m, q[1] - Math.abs(m) * d, q[2] + S[2] * w * m], Nn = (h: number) => [c * h, 1 - h * .4, z * h];
    tri([P(A, -1, .01), P(A, 1, .01), P(B, 1, .02), P(B, -1, .02)], [Nn(.1), Nn(.1), Nn(.5), Nn(.5)], [[0, 0], [1, 0], [1, .55], [0, .55]], 1); tri([P(B, -1, .02), P(B, 1, .02), P(D, 1, .03), P(D, -1, .03)], [Nn(.5), Nn(.5), Nn(1), Nn(1)], [[0, .55], [1, .55], [1, 1], [0, 1]], 1); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setAttribute('aFeuille', new T.Float32BufferAttribute(r, 1)); return g;
}
