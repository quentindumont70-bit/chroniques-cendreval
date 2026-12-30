import {statSync} from 'node:fs';
import {chapelle, citadelle, pont, puits, revers, village} from './vallee.ts';
import {cuire} from './cuire.ts';
import {Forge} from './forge.ts';
import {Glb} from './glb.ts';
import {betes, objets, PERSONNES} from './vie.ts';
Forge.leger = true; // rendu en 360 lignes : les chanfreins ne se verraient pas
const G = new Glb(), vite = process.argv.includes('--vite');
for (const [n, f, p] of [['village', village(), 3], ['chapelle', chapelle(), 4], ['pont', pont(), 3], ['puits', puits(), 2], ['revers', revers(), 5], ['citadelle', citadelle(), 26]] as const) { G.scene.addChild(G.node(n, G.mesh(n, f, cuire(f, [f], [], {rayons: vite ? 10 : 40, portee: p})))); console.log(n, f.tris); }
for (const [n, P, p] of [['objets', objets(), 2], ['betes', betes(), .5], ...Object.entries(PERSONNES).map(([k, fn]) => ['personne-' + k, fn(), .5])] as [string, import('./vie.ts').Pantin, number][]) { G.scene.addChild(G.node(n, G.mesh(n, P.f, P.appliquer(cuire(P.f, [P.f], [], {rayons: vite ? 10 : 40, portee: p}))))); console.log(n, P.f.tris); }
await G.write('src/vallee.glb'); console.log((statSync('src/vallee.glb').size / 1024).toFixed(0), 'Ko');

