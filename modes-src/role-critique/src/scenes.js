// Les maquettes vivantes : Mireval et la crypte aux fioles. Tout tient dans un disque de 62 cm au centre de la table.
import * as THREE from 'three';
import { Kit, canvasTex, paintIn, reveal } from './kit.js';
import { sculpt, cap, ell, tor, box, hex, hash } from './sdf.js';
import { figurine, figureMaterial } from './cast.js';
import { glow, R_STAGE, halo } from './room.js';

const pol = (r, a) => [Math.sin(a * Math.PI / 180) * r, Math.cos(a * Math.PI / 180) * r];
const figMat = (() => { const m = new THREE.MeshLambertMaterial({ vertexColors: true }); return paintIn(m); })();
const heroMat = figureMaterial();

// Petits habitants sculptés
function folk(robe, hair, skin = '#dc9f78', kind = 0) {
  const p = [cap(0, .016, 0, 0, .052, 0, .02, .012, robe, { k: .008 }), ell(0, .081, 0, .0135, .0155, .0135, skin, { k: .003 }), cap(.013, .055, 0, .02, .03, .008, .006, .005, robe, { mir: 1, k: .004 })];
  if (kind === 0) p.push(tor(0, .09, 0, .011, .005, 1, 1, hair, { k: .002 }), ell(0, .096, 0, .012, .008, .012, hair, { k: .002 }));
  if (kind === 1) p.push(ell(0, .087, -.004, .0155, .014, .014, hair, { k: .002 }), ell(0, .101, -.008, .008, .008, .008, hair, { k: .002 }), box(0, .035, .015, .011, .017, .003, .002, '#efe6d2', { k: 0 }));
  if (kind === 2) p.push(ell(0, .092, 0, .017, .006, .017, '#878b8f', { k: 0 }), ell(0, .098, 0, .012, .01, .012, '#878b8f', { k: .002 }), cap(.03, .0, .01, .03, .13, .01, .0028, .0028, '#683620', { k: 0 }), cap(.03, .13, .01, .03, .15, .01, .005, .001, '#dadcd2', { k: 0 }));
  if (kind === 3) p.push(cap(0, .08, -.006, 0, .1, -.012, .019, .006, robe, { k: .004 }), box(.026, .045, .012, .008, .011, .001, 0, '#fff0c8', { k: 0 }));
  return p;
}
const FB = [-.045, -.004, -.04, .045, .16, .04];
const mini = (p, res = .0042, b = FB, mat = figMat) => { const m = new THREE.Mesh(sculpt(p, b, res), mat); m.castShadow = true; return m; };

function groundTex(crypt) {
  return canvasTex(400, 400, (x, w) => {
    const c = w / 2, im = x.createImageData(w, w); const G = [[22, 48, 42], [36, 72, 47], [63, 111, 57], [103, 150, 69], [156, 192, 90]], P = [[45, 46, 55], [69, 71, 80], [99, 102, 110], [135, 139, 143], [176, 180, 176]], T = [[50, 34, 26], [74, 52, 37], [100, 74, 50], [128, 97, 65], [160, 124, 84]], N = [[14, 12, 26], [23, 20, 43], [33, 29, 63], [46, 43, 87], [63, 65, 118]], O = [[90, 60, 24], [140, 96, 36], [196, 138, 78], [251, 184, 71], [255, 224, 122]];
    for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) {
      const X = i - c, Y = j - c, r = Math.hypot(X, Y), a = Math.atan2(X, Y) * 180 / Math.PI; let R = G, v;
      if (crypt) { const ri = Math.floor(r / 22), seg = Math.max(6, ri * 7), s = Math.floor((a + 180) / 360 * seg), fr = ((a + 180) / 360 * seg) % 1; R = N; v = 1.3 + hash(ri, s) * 1.6 + (r % 22 < 1.4 || fr * r * 6.28 / seg < 1.4 ? -1.5 : r % 22 < 3 ? .6 : 0) + hash(i, j) * .35; if (Math.abs(r - 74) < 2 || Math.abs(r - 80) < 1 || (r < 74 && Math.abs(Math.sin(a * Math.PI / 180 * 3.5)) * r < 1.4)) { R = O; v = 1.2 + hash(i >> 2, j >> 2) * 1.8; } }
      else { v = 1.4 + hash(i >> 1, j >> 1) * .8 + Math.sin(X * .045) * Math.sin(Y * .05 + 1) * .9; if (hash(i, j) > .985) v = 4; const wob = Math.sin(r * .06) * 7;
        const path = [0, 128, 232, 305].some(q => { const d = ((a - q + 540) % 360) - 180; return Math.abs(d) < 90 && Math.abs(Math.sin(d * Math.PI / 180) * r + wob) < 12; }); const edge = 74 + Math.sin(a * .12) * 4;
        if (r < edge) { R = P; const row = Math.floor(r / 7), n = Math.max(4, row * 6), s = Math.floor((a + 180) / 360 * n), fr = ((a + 180) / 360 * n) % 1; v = 1.6 + hash(row, s) * 1.9 - (r % 7 < 1 || fr * r * 6.28 / n < 1 ? 1.6 : 0); } else if (path || r < edge + 4) { R = T; v = 2 + hash(i >> 1, j >> 1) * 1.6; } else if (X > 70 && Y > 40 && r < 185) { R = (Math.floor((X + Y * .4) / 6) & 1) ? T : G; v = 1.8 + hash(i, j >> 1) * 1.4; } }
      if (r > 192) { R = crypt ? N : T; v = 1 + hash(Math.floor(a * 1.2), 1) * 1.5; } v = Math.max(0, Math.min(4, Math.round(v + (((i & 1) ^ (j & 1)) - .5) * .5))); const o = (j * w + i) * 4; im.data[o] = R[v][0]; im.data[o + 1] = R[v][1]; im.data[o + 2] = R[v][2]; im.data[o + 3] = 255;
    } x.putImageData(im, 0, 0);
  }, false);
}
function ground(crypt) { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.CircleGeometry(R_STAGE, 48), paintIn(new THREE.MeshLambertMaterial({ map: groundTex(crypt) }))); m.rotation.x = -Math.PI / 2; m.position.y = .026; m.receiveShadow = true; const s = new THREE.Mesh(new THREE.CylinderGeometry(R_STAGE, R_STAGE, .024, 48, 1, true), new THREE.MeshLambertMaterial({ color: crypt ? '#2e2b57' : '#4c2619' })); s.position.y = .013; g.add(m, s); return g; }

export function buildMireval() {
  const g = new THREE.Group(), k = new Kit(), wins = [], doors = []; g.add(ground(false));
  const Y = .026;
  const house = (r, a, w, d, h, roof, o = {}) => {
    const [x, z] = pol(r, a), ry = o.ry ?? (a + 180) * Math.PI / 180; k.at(x, Y, z, ry); const pl = o.wall || '#e6d3a4', tb = '#5a3320', hw = w / 2, hd = d / 2;
    k.box('brick', '#8a8790', 0, .014, 0, w + .008, .028, d + .008).box('plaster', pl, 0, .028 + h / 2, 0, w, h, d);
    for (const s of [-1, 1]) for (const q of [-1, 1]) k.box('plank', tb, s * hw, .028 + h / 2, q * hd, .011, h, .011);
    for (const q of [-1, 1]) { k.box('plank', tb, 0, .028 + h, q * hd, w + .01, .011, .011); if (h > .1) k.box('plank', tb, 0, .028 + h * .52, q * hd, w, .009, .012); k.box('plank', tb, 0, .028 + h * .5, q * hd, .008, h, .011); }
    for (const s of [-1, 1]) { k.box('plank', tb, s * hw, .028 + h, 0, .011, .011, d); k.box('plank', tb, s * hw, .028 + h * .5, 0, .012, h, .008); k.box('plank', tb, s * hw * .52, .028 + h * .75, hd, .007, h * .56, .012, [0, 0, s * .75]); }
    const rh = w * .62; k.roof('shingle', roof, 0, .03 + h, 0, w + .04, rh, d + .036).roof('plaster', pl, 0, .029 + h, 0, w - .002, rh * .92, d + .004); k.box('plank', '#3d2218', 0, .03 + h + rh, 0, .011, .01, d + .045);
    for (const s of [-1, 1]) k.box('plank', tb, s * (w + .03) / 4, .032 + h + rh / 2, hd + .017, Math.hypot(w / 2 + .02, rh), .012, .009, [0, 0, -s * Math.atan2(rh, w / 2 + .02)]);
    if (!o.nochim) { k.box('brick', '#9a7468', hw * .55, .03 + h + rh * .8, -hd * .4, .024, .085, .024).box('brick', '#6d5a58', hw * .55, .03 + h + rh * .8 + .043, -hd * .4, .032, .011, .032); }
    const T = k.base.clone(); const W = (px, py, pz, r2 = 0) => { k.box('plank', '#3d2218', px, py, pz, r2 ? .004 : .034, .036, r2 ? .034 : .004); const m = new THREE.Matrix4().compose(new THREE.Vector3(px + (r2 ? Math.sign(px) * .003 : 0), py, pz + (r2 ? 0 : Math.sign(pz) * .003)), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, r2, 0)), new THREE.Vector3(1, 1, 1)); wins.push(T.clone().multiply(m)); };
    k.box('plank', '#4c2619', -hw * .45, .028 + .03, hd + .002, .03, .06, .008).box('noise', '#e2b04a', -hw * .45 + .009, .056, hd + .007, .004, .004, .004);
    W(hw * .5, .028 + Math.min(.05, h * .45), hd + .002); if (h > .11) { W(-hw * .5, .028 + h * .8, hd + .002); W(hw * .5, .028 + h * .8, hd + .002); } W(hw + .002, .028 + h * .5, 0, Math.PI / 2); W(-hw - .002, .028 + h * .5, 0, Math.PI / 2); if (rh > .07) W(0, .03 + h + rh * .36, hd + .004);
    k.world(); return { x, z, h: Y + .03 + h + rh };
  };
  const spots = {};
  spots.inn = house(.41, 196, .2, .17, .135, '#b0402c'); // auberge
  k.at(...[pol(.41, 196)[0], Y, pol(.41, 196)[1]], (196 + 180) * Math.PI / 180); k.box('plank', '#5a3320', .125, .13, .06, .05, .008, .008).cyl('plank', '#a5682f', .14, .1, .06, .018, .018, .034, 8, [Math.PI / 2, 0, 0]).cyl('noise', '#454750', .14, .1, .06, .019, .019, .006, 8, [Math.PI / 2, 0, 0]).box('noise', '#dadcd2', .14, .112, .075, .003, .03, .003, [0, 0, .7]); k.world();
  house(.47, 162, .125, .12, .085, '#5b4a8a'); house(.46, 232, .13, .12, .1, '#7a5a38', { wall: '#d8c0a0' }); house(.5, 262, .115, .11, .07, '#a04a30'); house(.5, 100, .12, .11, .075, '#4a5a96', { wall: '#dcd0b8' }); house(.5, 296, .11, .1, .06, '#6d5490');
  spots.forge = house(.43, 128, .15, .11, .08, '#4a4a5c', { wall: '#a59a94' });
  // auvent et enclume
  { const [x, z] = pol(.31, 128); k.at(x, Y, z, 308 * Math.PI / 180); for (const s of [-1, 1]) k.box('plank', '#5a3320', s * .065, .04, .02, .009, .08, .009); k.box('shingle', '#4a4a5c', 0, .085, .0, .155, .009, .085, [.22, 0, 0]).box('noise', '#3a3c46', 0, .02, .035, .02, .022, .014).box('noise', '#6a6e78', 0, .034, .035, .045, .009, .018).box('brick', '#6d5a58', -.045, .022, -.01, .045, .044, .04); k.world(); }
  // chapelle en ruine
  { const [x, z] = pol(.5, 180); k.at(x, Y, z, 0); k.box('brick', '#8a8790', 0, .11, 0, .075, .22, .075).box('brick', '#75727c', 0, .225, 0, .086, .014, .086).add(new THREE.ConeGeometry(.062, .13, 4), 'shingle', '#3f4f86', [0, .297, 0], [0, Math.PI / 4, 0]); k.box('noise', '#141020', 0, .175, .037, .028, .042, .006).ball('noise', '#d29a3a', 0, .172, .034, .011, .012, .011).box('noise', '#e2b04a', 0, .385, 0, .004, .05, .004).box('noise', '#e2b04a', 0, .388, 0, .02, .004, .004); k.world(); }
  // puits
  { k.at(0, Y, 0, .3); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; k.box('brick', i % 2 ? '#a3a0a8' : '#878490', Math.sin(a) * .05, .022, Math.cos(a) * .05, .027, .044, .02, [0, a, 0]); } for (const s of [-1, 1]) k.box('plank', '#5a3320', s * .056, .06, 0, .009, .12, .009); k.roof('shingle', '#7a3a2a', 0, .118, 0, .09, .045, .145, [0, Math.PI / 2, 0]).cyl('plank', '#7a4a2a', 0, .095, 0, .007, .007, .11, 7, [0, 0, Math.PI / 2]); k.world(); }
  // arbres, clôtures, tonneaux, lampadaires, foin
  const tree = (r, a, s, c) => { const [x, z] = pol(r, a); k.at(x, Y, z, a, s); k.cyl('plank', '#5a3320', 0, .03, 0, .007, .012, .06, 6).add(new THREE.IcosahedronGeometry(.045, 1), 'noise', c, [0, .09, 0], [a, a, 0], [1, .95, 1], .4).add(new THREE.IcosahedronGeometry(.032, 1), 'noise', c, [.022, .118, .008], [0, a, 1], [1, 1, 1], .4); k.world(); };
  [[.56, 143, 1, '#c8702c'], [.56, 212, 1.1, '#b8541c'], [.56, 247, .9, '#d29a3a'], [.57, 80, .9, '#c8702c'], [.55, 280, .8, '#679645'], [.56, 318, .7, '#b8541c'], [.54, 20, .5, '#679645'], [.56, 338, .55, '#c8702c'], [.56, 115, .8, '#a04a30']].forEach(q => tree(...q));
  for (let a = 24; a < 80; a += 7) { const [x, z] = pol(.575, a); k.at(x, Y, z, a * Math.PI / 180); k.box('plank', '#7a4a2a', 0, .016, 0, .007, .034, .007).box('plank', '#8a5a34', .035, .022, 0, .068, .006, .004); k.world(); }
  for (const [r, a] of [[.27, 178], [.29, 184], [.27, 214]]) { const [x, z] = pol(r, a); k.at(x, Y, z); k.cyl('plank', '#8a5a34', 0, .016, 0, .013, .013, .032, 8).cyl('noise', '#454750', 0, .016, 0, .0142, .0142, .005, 8); k.world(); }
  const lamps = []; for (const a of [40, 150, 245, 325]) { const [x, z] = pol(.225, a); k.at(x, Y, z); k.box('noise', '#2d2e37', 0, .05, 0, .006, .1, .006).box('noise', '#2d2e37', 0, .118, 0, .018, .005, .018); k.world(); lamps.push([x, Y + .108, z]); }
  g.add(k.build());
  // vitres : une instance chacune, on les allume une à une
  const winMat = paintIn(new THREE.MeshBasicMaterial()), win = new THREE.InstancedMesh(new THREE.BoxGeometry(.026, .028, .002), winMat, wins.length + lamps.length); wins.forEach((m, i) => win.setMatrixAt(i, m)); lamps.forEach((p, i) => win.setMatrixAt(wins.length + i, new THREE.Matrix4().makeTranslation(...p).multiply(new THREE.Matrix4().makeScale(.5, .6, 7)))); win.frustumCulled = false; g.add(win);
  const lid = new Kit(); lid.at(0, Y, 0, .3); lid.cyl('plank', '#6b4128', 0, .048, 0, .05, .05, .009, 12).box('noise', '#454750', 0, .055, 0, .11, .005, .013).box('noise', '#454750', 0, .055, 0, .013, .005, .11); const lidG = lid.build(); g.add(lidG);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.11, .04, .6, 14, 1, true), glow('#47e8d8', 0)); beam.position.y = Y + .34; beam.scale.y = -1; g.add(beam);
  const shade = []; { const sm = new THREE.MeshBasicMaterial({ color: '#08060f' }); wins.forEach((m, i) => { if (hash(i, 4) < .62) { const s = new THREE.Mesh(new THREE.PlaneGeometry(.011, .021), sm); s.matrixAutoUpdate = false; s.matrix.copy(m).multiply(new THREE.Matrix4().makeTranslation((hash(i) - .5) * .008, -.003, .002)); s.visible = false; g.add(s); shade.push(s); } }); }
  // habitants
  const V = {}; const put = (id, m, r, a) => { const [x, z] = pol(r, a); m.position.set(x, Y, z); m.userData.home = [x, z]; g.add(m); V[id] = m; };
  put('oseille', mini(folk('#a8325a', '#d9823a', '#f1c79f', 1)), .25, 196); put('prosper', mini(folk('#3f5c9a', '#4c2619', '#dc9f78', 2)), .2, 285); put('forgeron', mini(folk('#5a3320', '#22110f', '#bd7659', 1)), .27, 124);
  [['#6c7a3a', '#c9b88a', 0], ['#7a4a6a', '#5a3320', 1], ['#4a6a7a', '#dadcd2', 1], ['#8a5a34', '#33201a', 0], ['#5a4a7a', '#a66637', 0], ['#8a3a2a', '#dadcd2', 1], ['#3f6e46', '#4c2619', 0]].forEach((q, i) => put('v' + i, mini(folk(q[0], q[1], i % 2 ? '#dc9f78' : '#f1c79f', q[2])), [.17, .2, .19, .21, .18, .23, .22][i], [150, 172, 215, 240, 262, 100, 316][i]));
  put('voyageur', mini(folk('#7a4a2a', '#4c2619', '#bd7659', 3)), .56, 0); V.voyageur.visible = false;
  const cat = mini([cap(0, .008, -.008, 0, .009, .008, .0065, .0065, '#dc8a3a', { k: .003 }), ell(0, .019, .013, .0066, .006, .006, '#dc8a3a', { k: .002 }), cap(.004, .024, .012, .005, .029, .012, .003, .0008, '#dc8a3a', { mir: 1, k: 0 }), cap(0, .01, -.013, .006, .024, -.02, .0026, .002, '#fff0d8', { k: .002 })], .0021, [-.014, -.002, -.026, .014, .034, .024]); cat.position.set(.075, Y, .06); cat.rotation.y = .4; cat.visible = false; g.add(cat);
  const col = new THREE.Color(), lit = new Float32Array(win.count), want = new Float32Array(win.count).fill(.0);
  const self = { g, V, cat, lid: lidG, beam, spots, kind: 'mireval', smoke: 1, forge: pol(.33, 128),
    windows(f, shades = false) { for (let i = 0; i < want.length; i++) want[i] = typeof f === 'function' ? f(i) : f; self.shades = shades; },
    snap() { lit.set(want); }, beamT: 0, faceAll: null,
    update(dt, t) { for (let i = 0; i < win.count; i++) { lit[i] += (want[i] - lit[i]) * Math.min(1, dt * (3 + hash(i) * 6)); const f = lit[i] * (.9 + .1 * Math.sin(Math.floor(t * 8) * 1.7 + i)); col.setRGB(.05 + 2.3 * f, .06 + 1.35 * f, .13 + .42 * f); win.setColorAt(i, col); } win.instanceColor.needsUpdate = true;
      for (const s of shade) s.visible = !!self.shades && lit[0] > .3; const o = beam.material.uniforms.o; o.value += (self.beamT - o.value) * Math.min(1, dt * 2);
      for (const id in V) { const m = V[id]; if (self.faceAll) { const a = Math.atan2(self.faceAll[0] - m.position.x, self.faceAll[1] - m.position.z); let d = ((a - m.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI; m.rotation.y += d * Math.min(1, dt * 6); } else m.rotation.y += Math.sin(t * .4 + hash(id.charCodeAt(1)) * 20) * dt * .5; if (!self.frozen) m.scale.y = 1 + Math.sin(t * 2 + m.position.x * 40) * .012; const q = m.userData; if (q.to) { const dx = q.to[0] - m.position.x, dz = q.to[1] - m.position.z, L = Math.hypot(dx, dz); if (L < .006) { q.to = null; m.position.y = Y; } else { const v = Math.min(L, dt * (q.sp || .12)); m.position.x += dx / L * v; m.position.z += dz / L * v; m.position.y = Y + Math.abs(Math.sin(t * 11)) * .009; m.rotation.y = Math.atan2(dx, dz); } } } } };
  g.visible = false; return self;
}

export function buildCrypt() {
  const g = new THREE.Group(), k = new Kit(), Y = .026; g.add(ground(true)); const vials = [], names = [];
  const arc = (r, a0, a1, h, rows, step) => { for (let a = a0; a < a1; a += step) { const w = r * step * Math.PI / 180, [x, z] = pol(r, a + step / 2); k.at(x, Y, z, (a + step / 2 + 180) * Math.PI / 180); const hh = h * (1 - .0); k.box('plank', '#3a2430', 0, hh / 2, -.018, w * 1.02, hh, .008); for (const s of [-1, 1]) k.box('plank', '#6b4138', s * w / 2, hh / 2 + .004, 0, .008, hh + .012, .042); k.box('plank', '#7a4c3a', 0, hh + .004, 0, w + .01, .008, .046); for (let i = 0; i < rows; i++) { const y = i * hh / rows; k.box('plank', '#5a3430', 0, y + .003, 0, w, .006, .038); const n = Math.floor(w / .0165); for (let j = 0; j < n; j++) { if (hash(a, i, j) < .1) continue; vials.push([k.base.clone().multiply(new THREE.Matrix4().makeTranslation(-w / 2 + (j + .75) * (w / (n + .5)), y + .017, .004 + hash(j, a) * .01)), hash(a, i, j + 9), i / rows]); } } if (hash(a, r) > .55) k.ball('noise', '#c48a4e', 0, hh + .02, 0, .012, .014, .012); k.world(); } };
  arc(.55, 122, 238, .34, 8, 11.6); arc(.405, 134, 172, .2, 5, 12.6); arc(.405, 188, 226, .2, 5, 12.6); arc(.55, 74, 118, .2, 5, 11); arc(.55, 242, 286, .2, 5, 11); arc(.5, 40, 62, .09, 2, 11); arc(.5, 298, 320, .09, 2, 11);
  // arches de pierre, voûte brisée
  for (const a of [120, 240]) { const [x, z] = pol(.56, a); k.at(x, Y, z, (a + 180) * Math.PI / 180); k.box('brick', '#5a5870', 0, .22, 0, .05, .44, .05).box('brick', '#75728c', 0, .445, 0, .066, .018, .066).box('brick', '#75728c', 0, .01, 0, .066, .022, .066); k.world(); }
  for (let i = 0; i <= 14; i++) { const a = 120 + i * 120 / 14, [x, z] = pol(.56, a), y = Y + .46 + Math.sin(i / 14 * Math.PI) * .1; if (i > 5 && i < 9) continue; k.at(x, y, z, (a + 180) * Math.PI / 180); k.box('brick', i % 2 ? '#6b6884' : '#565470', 0, 0, 0, .09, .05, .046, [0, 0, (i - 7) * -.09]); k.world(); }
  // escalier depuis le puits
  for (let i = 0; i < 10; i++) { const a = 292 + i * 4.4, [x, z] = pol(.36 + i * .006, a); k.at(x, Y, z, a * Math.PI / 180); k.box('brick', '#6b6884', 0, (i + 1) * .009, 0, .034, (i + 1) * .018, .1); k.world(); }
  // pupitre, piles de livres, tapis
  k.at(0, Y, -.13, 0); k.box('plank', '#6b4128', 0, .03, 0, .1, .06, .045).box('plank', '#8a5a34', 0, .066, .004, .115, .008, .062, [.25, 0, 0]).box('noise', '#fff0c8', -.017, .074, .004, .032, .005, .042, [.25, 0, .08]).box('noise', '#efe0bc', .017, .074, .004, .032, .005, .042, [.25, 0, -.08]); k.world();
  for (let i = 0; i < 16; i++) { const [x, z] = pol(.2 + hash(i) * .16, 105 + hash(i, 2) * 150); if (Math.abs(x) < .09) continue; k.at(x, Y, z, hash(i, 3) * 6); for (let j = 0; j < 2 + hash(i, 4) * 5; j++) k.box('noise', ['#8a1c1a', '#146069', '#c48a35', '#562a72', '#3f6e39'][Math.floor(hash(i, j) * 5)], hash(j, i) * .006, .005 + j * .01, 0, .034, .009, .025, [0, hash(i, j, 2), 0]); k.world(); }
  // l'alcôve aux noms : cinq fioles plus grandes sur un présentoir, à l'avant droit
  const [nx, nz] = pol(.33, 72); k.at(nx, Y, nz, 252 * Math.PI / 180); k.box('plank', '#7a4c3a', 0, .03, 0, .19, .06, .046).box('noise', '#e2b04a', 0, .062, 0, .196, .006, .05); const nb = k.base.clone(); k.world();
  g.add(k.build());
  const vm = paintIn(new THREE.MeshBasicMaterial()), im = new THREE.InstancedMesh(new THREE.BoxGeometry(.0088, .018, .0088), vm, vials.length); vials.forEach((v, i) => im.setMatrixAt(i, v[0])); im.frustumCulled = false; g.add(im);
  const pal = [[.25, 1.5, 1.3], [.2, 1, 1.5], [1.7, 1.05, .3], [1.05, .4, 1.6], [.45, 1.6, .7], [1.6, .4, .75]];
  ['grimjaw', 'halgrim', 'elowen', 'sanchez', 'joueur'].forEach((id, i) => { const o = new THREE.Group(), c = [[2.4, .85, .2], [2.1, 1.3, .35], [.6, 1.9, .7], [1.5, .5, 2.2], [.8, 1.7, 2.3]][i]; const m = new THREE.Mesh(new THREE.CylinderGeometry(.011, .013, .036, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(...c) })); const n = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, .014, 6), new THREE.MeshLambertMaterial({ color: '#c48a4e' })); n.position.y = .024; const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo(), color: new THREE.Color(...c).multiplyScalar(.4), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); h.scale.setScalar(.1); o.add(m, n, h); const p = new THREE.Vector3(-.076 + i * .038, .084, 0).applyMatrix4(nb); o.position.copy(p); o.userData.base = p.clone(); g.add(o); names.push(o); });
  const arch = mini([cap(0, .012, 0, 0, .1, -.002, .034, .015, '#35174a', { k: .01 }), cap(0, .02, .02, 0, .1, .012, .012, .008, '#6d9cb0', { k: .006 }), ell(0, .13, 0, .015, .018, .016, '#cfe0ec', { k: .004 }), cap(0, .13, -.008, 0, .155, -.016, .02, .008, '#24102e', { k: .005 }), ell(.0065, .133, .0145, .005, .005, .003, '#d6fff2', { mir: 1, k: 0 }), cap(.018, .1, 0, .03, .07, .026, .009, .008, '#35174a', { mir: 1, k: .006 }), box(0, .066, .036, .018, .012, .005, .002, '#c48a35', { k: 0 }), cap(.045, .0, .01, .045, .16, .01, .003, .003, '#c48a4e', { k: 0 }), tor(.045, .17, .01, .01, .003, 1, 1, '#ffe07a', { k: 0 })], .0036, [-.05, -.006, -.05, .062, .185, .05]); arch.position.set(0, Y, -.18); arch.scale.setScalar(1.25); g.add(arch);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.07, .2, .7, 16, 1, true), glow('#8fd8ff', .045)); shaft.position.set(0, .37, .05); g.add(shaft);
  const col = new THREE.Color(); const n0 = new THREE.Matrix4().makeScale(0, 0, 0);
  const self = { g, kind: 'crypte', names, arch, power: 1, powerT: 1, vials, hidden: new Set(), nameGlow: -1, V: {}, archSpeak: 0,
    shatter(p) { const out = []; vials.forEach((v, i) => { if (!self.hidden.has(i) && Math.random() < p) { self.hidden.add(i); im.setMatrixAt(i, n0); out.push(new THREE.Vector3().setFromMatrixPosition(v[0])); } }); im.instanceMatrix.needsUpdate = true; return out; },
    restore() { self.hidden.clear(); vials.forEach((v, i) => im.setMatrixAt(i, v[0])); im.instanceMatrix.needsUpdate = true; names.forEach(n => n.visible = true); },
    update(dt, t) { self.power += (self.powerT - self.power) * Math.min(1, dt * 2); const T = Math.floor(t * 10) / 10; for (let i = 0; i < vials.length; i++) { const h = vials[i][1], c = pal[Math.floor(h * (h > .75 ? 6 : 2.6))], b = (.42 + .58 * Math.pow(.5 + .5 * Math.sin(T * (.6 + h) + h * 60 - vials[i][2] * 3), 2)) * self.power; col.setRGB(c[0] * b, c[1] * b, c[2] * b); im.setColorAt(i, col); } im.instanceColor.needsUpdate = true;
      names.forEach((n, i) => { const on = self.nameGlow === i; n.rotation.y = t * 1.2 + i; n.position.y = n.userData.base.y + (on ? .05 + Math.sin(t * 2) * .008 : 0) * 1; n.children[2].scale.setScalar(on ? .26 : .085 + .015 * Math.sin(t * 2 + i)); n.scale.setScalar(on ? 1.5 : 1); });
      arch.position.y = Y + .01 + Math.sin(t * 1.3) * .005; arch.rotation.z = self.archSpeak > 0 ? Math.sin(t * 7) * .04 : 0; self.archSpeak -= dt; } };
  g.visible = false; return self;
}

export function buildTokens(ids) {
  const T = {}; for (const id of ids) { const o = figurine(id, heroMat); o.position.y = .026; o.visible = false; T[id] = { o, from: [0, 0], to: [0, 0], u: 1, delay: 0 }; }
  return T;
}
export { reveal, pol };
