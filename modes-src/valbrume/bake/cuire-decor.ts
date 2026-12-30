import {statSync} from 'node:fs';
import * as T from 'three';
import {CLOCHE, cloche, clocher, bois, herse, horizon, porte, route, terrain, BORNES} from './decor.ts';
import {cuire, type Lampe} from './cuire.ts';
import {Glb} from './glb.ts';
import {Forge} from './forge.ts';
import {sol} from '../src/terrain.ts';
Forge.leger = process.argv.includes('--leger'); const sortie = Forge.leger ? 'src/seuil-decor-leger.glb' : 'src/seuil-decor.glb';
const t0 = Date.now(), vite = process.argv.includes('--vite'), rayons = vite ? 12 : 64;
const P = {terrain: terrain(), route: route(), porte: porte(), clocher: clocher(), bois: bois(), horizon: horizon(), herse: herse(), cloche: cloche()};
for (const f of [P.herse]) for (let i = 2; i < f.pos.length; i += 3) f.pos[i] += -48.55;
const L: Lampe[] = [
  {p: [0, sol(0, -35) + .75, -35], canal: 1, force: 1.15, portee: 13, rayon: .5},
  {p: [-3.55, sol(-3.55, -43.2) + 2.5, -43.2], canal: 2, force: 1, portee: 11, rayon: .3}, {p: [3.55, sol(3.55, -43.2) + 2.5, -43.2], canal: 2, force: 1, portee: 11, rayon: .3},
  {p: [0, 7, -50.6], canal: 2, force: 5, portee: 17, rayon: 2.2},
  {p: [-17, 2.6, -20.6], canal: 2, force: 1.3, portee: 12, rayon: .8}, {p: [CLOCHE[0], CLOCHE[1] - 1.5, CLOCHE[2]], canal: 2, force: 3.2, portee: 13, rayon: 2.4},
  ...BORNES.map(([x, z, , s]) => ({p: [x, sol(x, z) + 1.78 * s, z] as [number, number, number], canal: 2 as const, force: .3, portee: 4.5, rayon: .1})),
];
const occ = [P.terrain, P.route, P.porte, P.clocher, P.bois], G = new Glb(), stats: Record<string, number> = {};
for (const [k, f] of Object.entries(P)) {
  const piv = k === 'cloche' ? CLOCHE : [0, 0, 0] as [number, number, number], loin = k === 'horizon', mat = new T.Matrix4().makeTranslation(...piv);
  const b = cuire(f, k === 'cloche' ? [P.cloche] : k === 'herse' ? [P.herse, P.porte] : loin ? [P.horizon] : occ, loin ? [] : L, {rayons, mat: k === 'cloche' ? undefined : undefined, brut: k === 'terrain', portee: loin ? 40 : k === 'terrain' ? 4 : 5});
  G.scene.addChild(G.node(k, G.mesh(k, f, b), piv)); stats[k] = f.tris; console.log(k, f.tris, 'tris', ((Date.now() - t0) / 1000).toFixed(1) + 's');
}
console.log('total', Object.values(stats).reduce((a, b) => a + b));
await G.write(sortie); console.log('glb', (statSync(sortie).size / 1024).toFixed(0), 'Ko', CLOCHE);
