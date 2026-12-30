// La troisième maquette : l'arène du Tournoi des Cendres. Un plateau d'hexagones, son public, ses braseros.
import * as THREE from 'three';
import { Kit, canvasTex, paintIn, reveal } from './kit.js';
import { cap, ell, box, strand, tor, sculpt, hash, deLoin, LEGER } from './sdf.js';
import { pol } from './scenes.js';
import { R_STAGE } from './room.js';
import { R, K, unK, inside, PILLARS, FIRES } from './tactics.js';

export const HEX = .096, Y = .026, hexPos = (q, r) => [HEX * (q + r / 2), HEX * r * .8660254 - .012];
export const hexAt = (x, z) => { const r = (z + .012) / (HEX * .8660254), q = x / HEX - r / 2, s = -q - r; let a = Math.round(q), b = Math.round(r), c = Math.round(s); const da = Math.abs(a - q), db = Math.abs(b - r), dc = Math.abs(c - s); if (da > db && da > dc) a = -b - c; else if (db > dc) b = -a - c; return [a, b]; };
const ASH = [[30, 26, 38], [46, 41, 54], [66, 60, 73], [90, 83, 94], [118, 111, 118], [152, 146, 146]], DIRT = [[34, 22, 22], [50, 33, 28], [70, 48, 36], [96, 68, 48], [126, 92, 62]], EMB = [[90, 26, 14], [150, 48, 20], [214, 92, 30], [250, 170, 70]];

function groundTex() {
  return canvasTex(560, 560, (x, w) => {
    const c = w / 2, im = x.createImageData(w, w), s = R_STAGE / c, F = FIRES.map(k => hexPos(...unK(k)));
    for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) {
      const X = (i + .5 - c) * s, Z = (j + .5 - c) * s, [q, r] = hexAt(X, Z), rad = Math.hypot(X, Z), n1 = hash(i, j), n2 = hash(i >> 1, j >> 1), n3 = hash(i >> 3, j >> 3); let P = ASH, v;
      if (inside(q, r)) { const [hx, hz] = hexPos(q, r), dx = Math.abs(X - hx), dz = Math.abs(Z - hz), e = Math.max(dx, dx * .5 + dz * .8660254) / (HEX / 2); // 1 au bord
        v = 1.9 + hash(q + 9, r + 9) * 1.1 + n2 * .7 + n3 * .4 + (Z > hz && e > .8 ? -.3 : 0) + (Z < hz && e > .78 && e < .9 ? .6 : 0); if (e > .93) v = .3 + n2 * .5;
        const a = Math.abs(rad - .2); if (a < .006 && n2 > .25) v = 4.4 + n1 * .6; // cercle de cendre claire
        const ax = Math.abs(X), az = Z + .01; if (rad < .17 && n2 > .2 && ((ax < .006 && az > -.12 && az < .13) || (ax > .012 && ax < .075 && Math.abs(az + .055) < .018 + (ax - .012) * .62 && ax * ax + (az + .055) ** 2 < .0056))) v = 4.2 + n1 * .8;
        for (const [fx, fz] of F) { const d = Math.hypot(X - fx, Z - fz); if (d < .1) { const cr = Math.abs(Math.sin(Math.atan2(X - fx, Z - fz) * 4.5 + Math.sin(d * 90))) ; if (cr < .16 * (1 - d * 9) + .02) { P = EMB; v = 3 - d * 26; } else v -= (1 - d / .1) * 1.8; } } if (n1 > .988) v += 1.6; }
      else { P = DIRT; v = 1.4 + n2 * 1.3 + n3 * .8; let near = false; for (const [a, b] of [[1, 0], [0, 1], [-1, 0], [0, -1], [1, -1], [-1, 1]]) if (inside(q + a, r + b)) { const [hx, hz] = hexPos(q + a, r + b), dx = Math.abs(X - hx), dz = Math.abs(Z - hz); if (Math.max(dx, dx * .5 + dz * .8660254) < HEX / 2 + .013) near = true; } if (near) { P = ASH; v = 3 + hash(Math.floor((X + 1) * 42), Math.floor((Z + 1) * 42)) * 1.4 + (n1 > .8 ? -.8 : 0); } }
      if (rad > R_STAGE - .014) { P = DIRT; v = .6 + n2; } v = Math.max(0, Math.min(P.length - 1, Math.round(v + (((i & 1) ^ (j & 1)) - .5) * .4))); const o = (j * w + i) * 4; im.data.set([...P[v], 255], o);
    } x.putImageData(im, 0, 0);
  }, false);
}
export const bannerTex = () => canvasTex(32, 48, x => { x.fillStyle = '#8a1c1a'; x.fillRect(0, 0, 32, 48); x.fillStyle = '#a8281e'; for (let i = 0; i < 90; i++) x.fillRect(hash(i) * 32, hash(i, 2) * 48, 1, 3); x.fillStyle = '#4a0e12'; x.fillRect(0, 0, 2, 48); x.fillRect(30, 0, 2, 48); x.fillStyle = '#f0dcae'; x.fillRect(15, 9, 2, 26); for (let i = 0; i < 8; i++) { x.fillRect(17 + i, 15 - (i >> 1), 1, 6 + (i & ~1)); x.fillRect(14 - i, 15 - (i >> 1), 1, 6 + (i & ~1)); } x.fillStyle = '#d99a34'; x.fillRect(0, 0, 32, 3); x.fillRect(13, 34, 6, 2); x.clearRect(0, 44, 5, 4); x.clearRect(11, 42, 4, 6); x.clearRect(22, 45, 5, 3); }, false);

// Le public : trois orcs taillés gros, recopiés avec leurs couleurs
export const orc = (skin, cloth, k) => { const p = [cap(0, .018, 0, 0, .046, 0, .024, .021, cloth, { k: .008 }), ell(0, .078, .002, .0165, .0165, .016, skin, { k: .003 }), ell(0, .07, .01, .012, .008, .009, skin, { k: .004 }), cap(.015, .08, 0, .029, .088, -.004, .006, .001, skin, { mir: 1, k: .003 }), cap(.007, .068, .018, .008, .076, .021, .0026, .0008, '#f0e6c4', { mir: 1, k: 0 })];
  if (k === 0) p.push(cap(0, .094, -.002, 0, .108, -.01, .007, .009, '#1b1310', { k: .003 }), cap(.022, .055, 0, .034, .1, .006, .008, .007, skin, { k: .005 }), cap(.034, .1, .006, .035, .108, .008, .0085, .0085, skin, { k: 0 }));
  if (k === 1) p.push(ell(0, .088, 0, .0185, .012, .018, '#5c5f68', { k: 0 }), cap(.017, .094, 0, .026, .108, 0, .004, .0008, '#e9dcbc', { mir: 1, k: 0 }), cap(.024, .05, .01, .012, .04, .024, .008, .006, skin, { mir: 1, k: .004 }));
  if (k === 2) p.push(cap(.022, .055, 0, .03, .102, 0, .008, .007, skin, { mir: 1, k: .005 }), ell(0, .06, -.012, .026, .016, .014, '#6a4a2c', { k: .004 })); return deLoin(sculpt(p, [-.05, -.008, -.036, .05, .125, .036], .0048), LEGER ? .0105 : .008); };
export const ringGeo = (r0, r1, n = 6) => { const g = new THREE.RingGeometry(r0, r1, n, 1, Math.PI / 6); g.rotateX(-Math.PI / 2); return g; };

export function buildArena(room) {
  const g = new THREE.Group(), k = new Kit(), base = new THREE.Mesh(new THREE.CircleGeometry(R_STAGE, 48), paintIn(new THREE.MeshLambertMaterial({ map: groundTex() }))); base.rotation.x = -Math.PI / 2; base.position.y = Y; base.receiveShadow = true;
  const rimM = new THREE.Mesh(new THREE.CylinderGeometry(R_STAGE, R_STAGE, .024, 48, 1, true), new THREE.MeshLambertMaterial({ color: '#3a2426' })); rimM.position.y = .013; g.add(base, rimM);
  const at = (r, a, s = 1, dy = 0) => { const [x, z] = pol(r, a); k.at(x, Y + dy, z, (a + 180) * Math.PI / 180, s); return [x, z]; };
  // menhirs de l'arène, un nom gravé sur chacun
  PILLARS.forEach((c, i) => { const [x, z] = hexPos(...unK(c)); k.at(x, Y, z, hash(i, 2) * 1.2 - .6); const h = .088 + hash(i) * .025; k.box('brick', '#5d5a68', 0, .008, 0, .078, .016, .072).box('brick', '#8d8a98', 0, .012 + h / 2, 0, .054, h, .046, [0, 0, (hash(i, 5) - .5) * .06]).box('brick', '#a5a2ae', 0, .012 + h, 0, .062, .015, .054, [0, 0, (hash(i, 5) - .5) * .06]); for (let j = 0; j < 4; j++) k.box('noise', j === 1 && i === 2 ? '#d99a34' : '#33303e', (hash(i, j) - .5) * .012, .03 + j * .017, .0245, .012 + hash(j, i) * .02, .005, .003, [0, 0, (hash(i, j, 3) - .5) * .7]); k.box('noise', '#a8261a', 0, .02 + h * .84, 0, .06, .012, .052).box('noise', '#8a1c1a', .012, h * .62, .0262, .012, h * .42, .002); k.world(); });
  // braseros
  const cores = [], flames = []; const flameMat = off => { const t = room.flame.clone(); t.repeat.set(1 / 8, 1); t.needsUpdate = true; room.fire.push([t, off]); return new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: .3, color: new THREE.Color(1.9, 1.5, 1.2), side: THREE.DoubleSide }); };
  const brazier = (x, z, s, i) => { k.at(x, Y, z, i, s); for (let j = 0; j < 3; j++) { const a = j * 2.094; k.cyl('noise', '#2d2e37', Math.sin(a) * .022, .024, Math.cos(a) * .022, .004, .005, .052, 5, [Math.cos(a) * -.3, 0, Math.sin(a) * .3]); } k.cyl('noise', '#454750', 0, .054, 0, .036, .02, .024, 9).cyl('noise', '#6a6e78', 0, .066, 0, .038, .038, .005, 9); k.world(); const m = new THREE.Mesh(new THREE.CylinderGeometry(.03 * s, .03 * s, .004, 9), paintIn(new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, .9, .2) }))); m.position.set(x, Y + .069 * s, z); g.add(m); cores.push(m); const fm = flameMat(i * 3); for (const r of [0, Math.PI / 2]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(.062 * s, .1 * s), fm); p.position.set(x, Y + .115 * s, z); p.rotation.y = r + .4; g.add(p); flames.push(p); } };
  FIRES.forEach((c, i) => brazier(...hexPos(...unK(c)), 1, i)); brazier(...pol(.56, 60), .7, 3); brazier(...pol(.56, 300), .7, 4);
  // gradins de bois, palissade, totems
  const seats = []; const row = (r, a0, a1, y, st) => { for (let a = a0; a <= a1; a += st) { const w = r * st * Math.PI / 180; at(r, a); k.box('plank', '#5a3a28', 0, y / 2, 0, w * 1.03, y, .052).box('plank', '#7a4f34', 0, y - .003, .02, w * 1.03, .008, .02); k.world(); for (let j = 0; j < 2; j++) seats.push([r + (hash(a, j) - .5) * .012, a + (j - .5) * st * .5 + (hash(a, j, 4) - .5) * 2, y]); } };
  row(.492, 163, 197, .028, 6.8); row(.548, 102, 142, .032, 6); row(.548, 148, 214, .062, 6); row(.548, 240, 258, .032, 6); row(.594, 108, 218, .098, 5.4);
  for (let a = 100; a <= 262; a += 3.1) { if (a > 219 && a < 238) continue; const h = .15 + hash(a) * .035; at(.612, a); k.box('plank', hash(a, 2) > .5 ? '#4c3024' : '#5e3c2a', 0, h / 2, 0, .031, h, .012).add(new THREE.ConeGeometry(.018, .03, 4), 'plank', '#6b4630', [0, h + .012, 0], [0, .78, 0]); k.world(); }
  // porte aux os, au fond
  { at(.6, 180); for (const s of [-1, 1]) k.box('plank', '#3d2620', s * .07, .16, .01, .022, .32, .022).box('noise', '#a8261a', s * .07, .25, .01, .026, .03, .026); k.box('plank', '#4c3024', 0, .3, .01, .2, .02, .026).ball('noise', '#e9e2d2', 0, .335, .015, .03, .032, .03).ball('noise', '#1a1014', .011, .336, .042, .007, .008, .005).ball('noise', '#1a1014', -.011, .336, .042, .007, .008, .005).box('noise', '#e9e2d2', 0, .309, .03, .022, .014, .018); for (const s of [-1, 1]) { k.add(new THREE.ConeGeometry(.011, .07, 6), 'noise', '#e9e2d2', [s * .045, .35, .015], [0, 0, -s * 1.05]).add(new THREE.ConeGeometry(.0085, .05, 6), 'noise', '#e9e2d2', [s * .083, .382, .015], [0, 0, -s * .3]); } k.world(); }
  // la tente des cendres
  const tent = pol(.555, 228); k.at(tent[0], Y, tent[1], (228 + 180) * Math.PI / 180); k.add(new THREE.ConeGeometry(.088, .2, 8, 1), 'plaster', '#b9b2b4', [0, .1, 0], [0, .39, 0]).add(new THREE.ConeGeometry(.092, .03, 8, 1, true), 'plaster', '#7d7680', [0, .018, 0], [0, .39, 0]).box('noise', '#141018', 0, .04, .071, .034, .082, .01, [-.41, 0, 0]).box('noise', '#a8261a', .024, .046, .073, .008, .09, .01, [-.41, 0, .2]).box('noise', '#a8261a', -.024, .046, .073, .008, .09, .01, [-.41, 0, -.2]); for (let i = 0; i < 4; i++) k.cyl('plank', '#5a3a28', Math.sin(i * 1.6) * .012, .21, Math.cos(i * 1.6) * .012, .003, .004, .05, 5, [Math.cos(i * 1.6) * .4, 0, -Math.sin(i * 1.6) * .4]); k.world();
  // l'avant : bornes basses et cordes, crânes, tambour
  for (const a of [-44, -28, -12, 12, 28, 44]) { at(.578, a); k.box('brick', '#75727c', 0, .015, 0, .03, .03, .026).box('noise', '#a8261a', 0, .031, 0, .032, .004, .028); k.world(); } for (const a of [-36, -20, 0, 20, 36]) { at(.578, a); k.box('noise', '#c9a26a', 0, .02, 0, a ? .13 : .21, .004, .004); k.world(); }
  for (const a of [76, 284]) { at(.55, a); k.cyl('plank', '#7a2c1c', 0, .03, 0, .042, .036, .06, 10).cyl('plaster', '#e6d3a4', 0, .062, 0, .04, .04, .006, 10).cyl('noise', '#d99a34', 0, .05, 0, .0435, .0435, .005, 10).cyl('noise', '#d99a34', 0, .012, 0, .039, .039, .005, 10); k.world(); }
  g.add(k.build());
  // bannières au vent
  const bt = bannerTex(), bm = paintIn(new THREE.MeshLambertMaterial({ map: bt, side: THREE.DoubleSide, alphaTest: .5 })), flags = []; for (const [r, a, h, s] of [[.6, 104, .3, 1], [.606, 142, .36, 1.1], [.606, 165, .3, .8], [.606, 195, .3, .8], [.606, 215, .36, 1.1], [.6, 257, .3, 1]]) { const [x, z] = pol(r, a), ry = (a + 180) * Math.PI / 180; const p = new THREE.Mesh(new THREE.CylinderGeometry(.004, .005, h, 5), paintIn(new THREE.MeshLambertMaterial({ color: '#4c3024' }))); p.position.set(x, Y + h / 2, z); const f = new THREE.Mesh(new THREE.PlaneGeometry(.085 * s, .13 * s, 3, 5), bm); f.position.set(x, Y + h - .068 * s, z).add(new THREE.Vector3(Math.sin(ry) * .012, 0, Math.cos(ry) * .012)); f.rotation.y = ry; f.castShadow = p.castShadow = true; f.userData.b = f.geometry.attributes.position.array.slice(); g.add(p, f); flags.push(f); }
  // foule
  const cm = paintIn(new THREE.MeshLambertMaterial({ vertexColors: true })), kinds = [orc('#6f9145', '#6a3a26', 0), orc('#7f9a86', '#44464f', 1), orc('#94a052', '#7a2c1c', 2)], crowd = kinds.map((geo, i) => { const l = seats.filter((_, j) => Math.floor(hash(j, 7) * 3) === i), m = new THREE.InstancedMesh(geo, cm, l.length); m.castShadow = true; m.frustumCulled = false; l.forEach((_, j) => m.setColorAt(j, new THREE.Color().setHSL(.1 * hash(j, i), .15, .62 + .3 * hash(j, i, 2)))); g.add(m); return { m, l }; });
  // surlignage des cases : remplissage + liseré, additif
  const MAX = 91 * 2, hm = new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), rr = HEX / Math.sqrt(3);
  const fill = new THREE.InstancedMesh(ringGeo(0, rr * .86), hm, MAX), edge = new THREE.InstancedMesh(ringGeo(rr * .8, rr * .95), hm, MAX), mark = new THREE.InstancedMesh((() => { const q = new THREE.BufferGeometry(), v = []; for (const a of [Math.PI / 4, -Math.PI / 4]) { const c = Math.cos(a), s = Math.sin(a), l = rr * .5, w = rr * .085; const P = (u, t) => [u * c - t * s, 0, u * s + t * c]; v.push(...P(-l, w), ...P(l, w), ...P(l, -w), ...P(-l, w), ...P(l, -w), ...P(-l, -w)); } q.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); return q; })(), hm, 40); for (const m of [fill, edge, mark]) { m.count = 0; m.frustumCulled = false; m.renderOrder = 3; g.add(m); m.setColorAt(0, new THREE.Color()); }
  const M4 = new THREE.Matrix4(), col = new THREE.Color(), D = new THREE.Object3D(); let layers = [];
  const self = { g, kind: 'arene', tent, flames, cheer: .15, cheerT: .15, bt: 0, marks: layers,
    // liste de { k, c: [r,v,b], f: force du fond, e: force du liseré, x: croix, p: pulsation }
    paint(l) { layers = l; }, roots: [],
    update(dt, t) {
      self.cheer += (self.cheerT - self.cheer) * Math.min(1, dt * 1.6); if (Math.floor(t * 20) !== self.q20) for (const { m, l } of crowd) { l.forEach(([r, a, y], j) => { const [x, z] = pol(r, a), h = hash(j, a), T = Math.floor((t * (1.1 + self.cheer * 1.4) + h * 5) * 6) / 6, up = Math.abs(Math.sin(T * 3)) * .02 * self.cheer * (.4 + h); D.position.set(x, Y + y + up, z); D.rotation.set(0, (a + 180) * Math.PI / 180 + Math.sin(T * .7 + h * 9) * .22, Math.sin(T * 3 + h * 6) * .1 * self.cheer); D.scale.setScalar(.9 + h * .25); D.updateMatrix(); m.setMatrixAt(j, D.matrix); }); m.instanceMatrix.needsUpdate = true; } self.q20 = Math.floor(t * 20);
      for (const f of flags) { const p = f.geometry.attributes.position, b = f.userData.b; for (let i = 0; i < p.count; i++) { const u = .5 - b[i * 3 + 1] / .14; p.array[i * 3 + 2] = Math.sin(t * 2.6 + u * 4 + f.position.x * 7 + b[i * 3] * 18) * .011 * Math.max(0, u); } p.needsUpdate = true; }
      const on = reveal.y.value > 1; for (const f of flames) { f.visible = on; f.scale.y = .9 + .16 * Math.sin(Math.floor(t * 9) * 1.9 + f.position.x * 9); } const T = Math.floor(t * 12) / 12; let nf = 0, ne = 0, nx = 0;
      if (on) for (const o of layers) { const [x, z] = hexPos(...unK(o.k)), pu = o.p ? .6 + .4 * Math.sin(T * o.p + x * 6) : 1; M4.makeTranslation(x, Y + .0016 + (o.y || 0), z); if (o.f && nf < MAX) { fill.setMatrixAt(nf, M4); fill.setColorAt(nf++, col.setRGB(...o.c).multiplyScalar(o.f * pu)); } if (o.e && ne < MAX) { M4.elements[13] += .0004; edge.setMatrixAt(ne, M4); edge.setColorAt(ne++, col.setRGB(...o.c).multiplyScalar(o.e * pu)); } if (o.x && nx < 40) { M4.elements[13] += .0008; mark.setMatrixAt(nx, M4); mark.setColorAt(nx++, col.setRGB(...o.c).multiplyScalar(1.3 * pu)); } }
      fill.count = nf; edge.count = ne; mark.count = nx; for (const m of [fill, edge, mark]) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
      for (const c of cores) c.material.color.setRGB(2.4, .9 + .2 * Math.sin(T * 7), .2);
    } };
  g.visible = false; return self;
}
