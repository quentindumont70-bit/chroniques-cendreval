import { Stage } from '../src/stage.js';
import { mini, FOE_IDS } from '../src/orcs.js'; import { figureMaterial } from '../src/cast.js'; import { hexPos, Y } from '../src/arena.js'; import { reveal } from '../src/kit.js';
const c = document.createElement('canvas'); document.body.style.margin = 0; document.body.append(c); const s = window.S = new Stage(c); for (const x of s.build('kestrel')) { } const t0 = performance.now(); for (const x of s.buildArena()) { } window.T = performance.now() - t0;
s.resize(); s.fade = 1; s.dio = s.arena; s.arena.g.visible = true; reveal.y.value = 3; s.setMood('arene'); s.setView('carte'); const mat = figureMaterial(); const P = { grimjaw: [0, 1], halgrim: [-2, 2], kestrel: [2, 0], elowen: [-1, 4], sanchez: [1, 3], ranulf: [3, 1], isolde: [4, -1], bruska: [0, 0], vorgar: [-2, 0], hurga: [2, -4], tisk: [3, -3] };
for (const id in P) { const m = mini(id, mat, FOE_IDS.includes(id) ? 'f' : 'h'), [x, z] = hexPos(...P[id]); m.o.position.set(x, Y, z); m.o.rotation.y = FOE_IDS.includes(id) ? 0 : Math.PI; s.scene.add(m.o); }
s.arena.paint([['0,2', [.03, .2, 1]], ['1,1', [.03, .2, 1]], ['-1,2', [.03, .2, 1]], ['0,0', [1, .04, .02]], ['1,-1', [1, .22, 0], 1], ['2,-1', [1, .22, 0], 1]].map(([k, c, x]) => ({ k, c, f: .22, e: .8, x })));
window.go = (n, dt = .05) => { for (let i = 0; i < n; i++) s.update(dt); s.render(); }; window.ok = 1;
