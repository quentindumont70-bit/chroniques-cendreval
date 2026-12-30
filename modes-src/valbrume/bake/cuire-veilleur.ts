import {statSync} from 'node:fs';
import {veilleur} from './veilleur.ts';
import {cuire} from './cuire.ts';
import {Glb} from './glb.ts';
const {corps, signal} = veilleur(), G = new Glb();
G.scene.addChild(G.node('veilleur-corps', G.mesh('veilleur-corps', corps, cuire(corps, [corps], [], {rayons: process.argv.includes('--vite') ? 16 : 96, portee: .55}), true)));
G.scene.addChild(G.node('veilleur-signal', G.mesh('veilleur-signal', signal, new Float32Array(signal.pos.length / 3 * 4).fill(1), true)));
await G.write('src/veilleur.glb'); console.log('veilleur', corps.tris, signal.tris, (statSync('src/veilleur.glb').size / 1024).toFixed(0), 'Ko');
