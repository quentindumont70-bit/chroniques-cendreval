import {statSync} from 'node:fs';
import {cuire} from './cuire.ts';
import {Forge} from './forge.ts';
import {Glb} from './glb.ts';
import * as MO from './monde.ts';
Forge.leger = true; const vite = process.argv.includes('--vite');
// les lieux du monde ouvert vont dans leur propre fichier : la vallée livrée en v18i se charge toujours seule
const H = new Glb(); let total = 0; for (const [n, f, p] of [['moulin', MO.moulin(), 3], ['roue', MO.roue(), 1], ['tour', MO.tour(), 3], ['sonneurs', MO.sonneurs(), 2], ['cloche', MO.cloche(), .6], ['lac', MO.lac(), 5], ['pierres', MO.pierres(), 2], ['cabane', MO.cabane(), 2], ['arbre-creux', MO.arbre(), 4], ['porte', MO.porte(), 6], ['vantaux', MO.vantaux(), 1], ['grotte', MO.grotte(), 3], ['eclat', MO.eclat(), .2], ...MO.rochers().map((f, i) => ['rocher-' + i, f, .8])] as [string, Forge, number][]) { H.scene.addChild(H.node(n, H.mesh(n, f, cuire(f, [f], [], {rayons: vite ? 10 : 40, portee: p})))); total += f.tris; console.log(n, f.tris); }
{ const P = MO.traqueur(); H.scene.addChild(H.node('traqueur', H.mesh('traqueur', P.f, P.appliquer(cuire(P.f, [P.f], [], {rayons: vite ? 10 : 40, portee: .5}))))); console.log('traqueur', P.f.tris); }
await H.write('src/monde.glb'); console.log('monde', total, (statSync('src/monde.glb').size / 1024).toFixed(0), 'Ko');
