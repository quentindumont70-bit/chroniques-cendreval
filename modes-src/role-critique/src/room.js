// Le cabinet du conteur : murs, bibliothèque, cheminée, fenêtre de nuit, table, sièges, bougies, mallette.
import * as THREE from 'three';
import { Kit, canvasTex } from './kit.js';
import { hash } from './sdf.js';

export const SEATS = { verrou: 180, halgrim: 146, sanchez: 112, elowen: -146, grimjaw: -110, joueur: 0 };
export const R_SEAT = 1.32, R_TABLE = 1.05, R_STAGE = .62;
export const seatPos = a => { const t = a * Math.PI / 180; return [Math.sin(t) * R_SEAT, 0, Math.cos(t) * R_SEAT, t + Math.PI]; };

function tableTexture() {
  return canvasTex(560, 560, (x, w) => {
    const im = x.createImageData(w, w), c = w / 2;
    const ramp = [[36, 22, 18], [58, 36, 26], [80, 52, 35], [102, 69, 45], [126, 88, 57], [152, 111, 74]];
    for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) {
      const X = i - c, Y = j - c, r = Math.hypot(X, Y), a = Math.atan2(Y, X); let v, m = 0;
      if (r > 243) { const s = Math.floor((a + Math.PI) / (Math.PI / 12)), f = ((a + Math.PI) % (Math.PI / 12)) * r; v = 3 + hash(s, 4) * 1 + Math.sin(r * .9 + Math.sin(a * 30) * 2) * .7 - (f < 1.5 ? 3 : 0) - (r > 272 ? 1 : 0); }
      else if (r > 236) { m = 1; v = 2.4 + Math.sin(a * 60) * .6 + (r < 238 ? -1.6 : r > 241 ? -1 : 1); }
      else if (r > 174) { const b = Math.floor((i + 9) / 34), g = hash(b, 3); v = 2 + g * 1.5 + Math.sin(i * .9 + Math.sin(j * .035 + b * 5) * 3.4) * .75 + hash(i, j >> 4) * .8 - ((i + 9) % 34 < 1 ? 2.4 : (i + 9) % 34 < 2 ? -1 : 0); if (hash(i >> 1, j >> 1, 5) > .994) v -= 1.6; }
      else if (r > 165) { m = 1; v = 2.6 + (r < 167 ? -2 : r > 172 ? -1.4 : .8) + (Math.floor((a + 3.2) * 18) % 3 === 0 ? -.8 : 0); }
      else { const f = 5, q = Math.abs(Math.sin(a * f / 2 * 2)); v = 1 + (Math.abs(r - 120) < 1.2 || Math.abs(r - 60) < 1.2 || Math.abs(Math.sin(a * 5)) * r < 1.6 || (r > 60 && r < 120 && Math.abs(q * 60 - (r - 60)) < 2) ? 2.6 : 0) + hash(i >> 1, j >> 1) * .7; }
      v += (((i & 1) ^ (j & 1)) - .5) * .5; const k = Math.max(0, Math.min(5, Math.round(v))), p = m ? [[70, 38, 16], [120, 72, 24], [172, 112, 38], [214, 154, 62], [244, 200, 102], [255, 232, 160]][k] : ramp[k]; const o = (j * w + i) * 4; im.data[o] = p[0]; im.data[o + 1] = p[1]; im.data[o + 2] = p[2]; im.data[o + 3] = 255;
    } x.putImageData(im, 0, 0);
  }, false);
}
function nightTexture() {
  return canvasTex(96, 128, (x, w, h) => {
    const cs = ['#0a0f2a', '#101a42', '#1a2a5e', '#2b4482', '#4a6aa8']; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const v = j / h * 4.2 + (((i & 1) * 2 + (j & 1)) / 4 - .4); x.fillStyle = cs[Math.max(0, Math.min(4, Math.round(v)))]; x.fillRect(i, j, 1, 1); }
    for (let i = 0; i < 60; i++) { x.fillStyle = hash(i) > .7 ? '#fff' : '#9fb2d0'; x.fillRect(hash(i, 1) * w, hash(i, 2) * h * .6, 1, 1); }
    for (let j = -15; j <= 15; j++) for (let i = -15; i <= 15; i++) if (i * i + j * j < 225) { x.fillStyle = hash((i + 20) >> 2, (j + 20) >> 2) > .72 ? '#cfd8e8' : '#fffbe8'; if (!((i - 3) ** 2 + (j + 2) ** 2 < 0)) x.fillRect(64 + i, 34 + j, 1, 1); }
    for (const [b, c, f] of [[84, '#24386e', .06], [98, '#16244e', .1], [112, '#0b1230', .16]]) for (let i = 0; i < w; i++) { const y = b - Math.abs(Math.sin(i * f + b) * 14) - hash(i >> 1, b) * 3; x.fillStyle = c; x.fillRect(i, y, 1, h); if (b < 90) { x.fillStyle = '#7686b4'; x.fillRect(i, y, 1, 2); } }
  }, false);
}
function rugTexture() { return canvasTex(256, 256, (x, w) => { for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) { const r = Math.hypot(i - 128, j - 128), a = Math.atan2(j - 128, i - 128); const k = Math.floor(r / 10), m = Math.sin(a * 16) > 0; x.fillStyle = r > 126 ? '#3a0c14' : k % 4 === 0 ? '#c48a4e' : k % 4 === 2 ? (m ? '#8a1c1a' : '#2e2b57') : (hash(i >> 1, j >> 1) > .5 ? '#5a1216' : '#661a1c'); x.fillRect(i, j, 1, 1); } }, false); }
export const pageTexture = seed => canvasTex(48, 64, (x) => { x.fillStyle = '#ead9ae'; x.fillRect(0, 0, 48, 64); x.fillStyle = '#d2b880'; x.fillRect(0, 0, 48, 1); x.fillRect(0, 62, 48, 2); x.fillStyle = '#6b3a35'; x.fillRect(5, 5, 24, 3); for (let i = 0; i < 9; i++) { x.fillStyle = i % 3 ? '#a08a6a' : '#7a5a48'; x.fillRect(5, 14 + i * 5, 10 + hash(i, seed) * 26, 1); } x.strokeStyle = '#8a1c1a'; x.strokeRect(34.5, 4.5, 9, 9); }, false);

export function buildRoom(scene) {
  const out = { fire: [], candles: [], flick: [] };
  const k = new Kit(true), W = '#4c2f22', D = '#33201a', B = '#5f3d28';
  const FY = -.78, wallZ = -3.5, wx = 3.7;
  k.box('plank', '#3d2519', 0, FY - .05, 0, 9, .1, 9);
  k.box('brick', '#4a4652', 0, 1, wallZ - .1, 8, 4, .2); k.box('brick', '#403c4a', -wx - .1, 1, 0, .2, 4, 9); k.box('brick', '#403c4a', wx + .1, 1, 0, .2, 4, 9); k.box('brick', '#3a3644', 0, 1, 4.2, 8, 4, .2);
  k.box('plank', W, 0, FY + .5, wallZ + .02, 8, 1, .06); k.box('plank', B, 0, FY + 1.02, wallZ + .05, 8, .07, .12); for (const s of [-1, 1]) { k.box('plank', W, s * (wx - .02), FY + .5, 0, .06, 1, 9); k.box('plank', B, s * (wx - .05), FY + 1.02, 0, .12, .07, 9); }
  for (const x of [-1.9, 1.9]) k.box('plank', D, x, 2.9, 0, .22, .26, 9); for (const x of [-3.62, -1.38, 1.38, 3.62]) k.box('plank', D, x, 1, wallZ + .06, .2, 4, .2);
  // cheminée derrière Verrou
  k.box('brick', '#6a5a5c', -1.24, .0, wallZ + .28, .42, 1.6, .5); k.box('brick', '#6a5a5c', 1.24, .0, wallZ + .28, .42, 1.6, .5); k.box('brick', '#75646a', 0, 1.62, wallZ + .2, 2.3, 1.75, .34); k.box('plank', '#6b4128', 0, .84, wallZ + .36, 3.1, .12, .66); k.box('brick', '#141014', 0, 0, wallZ + .03, 2.1, 1.6, .06); k.box('brick', '#3a3036', 0, FY + .04, wallZ + .45, 2.9, .1, .9);
  for (let i = 0; i < 8; i++) k.cyl('plank', '#6a3a22', -.7 + i * .2, FY + .16 + (i % 2) * .08, wallZ + .4, .05, .055, .7, 7, [0, .4 - i * .25, Math.PI / 2]);
  // manteau : crâne de dé, fioles, chandeliers, tableau rond
  const cols = ['#a8322e', '#2f7f86', '#d29a3a', '#5a3a86', '#487a3e', '#b06a3a', '#3f5c9a', '#c9b88a'];
  for (const [x, c, h] of [[-1.3, '#47c4b5', .2], [-1.14, '#b05fb5', .15], [-.96, '#c48a4e', .24], [.8, '#f28a2a', .17], [.98, '#9cc05a', .22], [1.16, '#ff4f9a', .13], [1.32, '#3f5c9a', .19]]) { k.cyl('noise', c, x, .9 + h / 2, wallZ + .46, .045, .055, h, 8); k.cyl('noise', '#c48a4e', x, .92 + h, wallZ + .46, .02, .02, .05, 6); }
  k.add(new THREE.IcosahedronGeometry(.17, 0), 'noise', '#d9b25a', [-.02, 1.07, wallZ + .44], [.4, .5, 0]);
  k.add(new THREE.TorusGeometry(.36, .05, 6, 20), 'plank', '#c48a35', [0, 1.72, wallZ + .4]);
  // bibliothèques
  const shelf = (x, z, ry, w, seed) => { k.at(x, FY, z, ry); k.box('plank', D, 0, 1.35, -.16, w, 2.7, .04); for (const s of [-1, 1]) k.box('plank', '#5a3622', s * w / 2, 1.35, 0, .07, 2.7, .36); for (let r = 0; r < 6; r++) { k.box('plank', '#6b4128', 0, .06 + r * .5, 0, w, .05, .36); if (r === 5) break; let u = -w / 2 + .06, n = 0; while (u < w / 2 - .1) { const q = hash(seed, r, n++), bw = .035 + q * .05, bh = .26 + hash(n, r, seed) * .14; if (q > .93) { k.ball('noise', cols[n % 8], u + .08, .19 + r * .5, .02, .08); u += .2; continue; } if (q < .08) { u += .1; continue; } k.box('noise', cols[Math.floor(hash(n, seed, r) * 8)], u + bw / 2, .085 + r * .5 + bh / 2, .02 + q * .03, bw - .006, bh, .22, [0, 0, q > .8 ? .12 : 0]); k.box('noise', '#e2b04a', u + bw / 2, .085 + r * .5 + bh * .78, .02 + q * .03, bw - .002, .014, .224); u += bw + .004; } } k.world(); };
  shelf(-2.6, wallZ + .24, 0, 1.75, 3); shelf(-wx + .24, -1.8, Math.PI / 2, 2.0, 7); shelf(wx - .24, .9, -Math.PI / 2, 2.0, 11);
  // fenêtre : cadre
  for (const [x, y, w, h] of [[2.5, .08, 1.5, .12], [2.5, 2.12, 1.5, .12], [1.78, 1.1, .12, 2.1], [3.22, 1.1, .12, 2.1], [2.5, 1.1, .05, 2], [2.5, .75, 1.4, .05], [2.5, 1.45, 1.4, .05]]) k.box('plank', '#6b4128', x, y, wallZ + .06, w, h, .16);
  // sièges
  for (const [id, a] of Object.entries(SEATS)) { const [x, , z, ry] = seatPos(a), v = id === 'verrou'; if (id === 'joueur') continue; k.at(x, FY, z, ry); const h = v ? 1.72 : 1.28, w = v ? .74 : .6; k.box('plank', '#5a3420', 0, .38, -.02, w, .08, .56); k.box('plank', '#4c2a1c', 0, h / 2 + .1, -.3, w - .1, h, .05); for (const s of [-1, 1]) { k.box('plank', '#74482a', s * w / 2, h / 2 + .05, -.3, .08, h + .1, .08); k.ball('noise', '#c48a35', s * w / 2, h + .14, -.3, .052); k.box('plank', '#5a3420', s * w / 2, .18, .22, .07, .4, .07); } if (v) { k.box('noise', '#5a1f4c', 0, 1.0, -.262, .52, 1.2, .03); k.add(new THREE.TorusGeometry(.13, .032, 6, 16), 'noise', '#e2a53a', [0, h + .24, -.3]); k.box('noise', '#e2a53a', 0, h + .07, -.3, .6, .06, .1); k.add(new THREE.CylinderGeometry(.035, .06, .14, 6), 'noise', '#e2a53a', [0, h + .16, -.3]); } k.world(); }
  // table : tranche, pied
  k.cyl('plank', '#5a3320', 0, -.06, 0, R_TABLE, R_TABLE - .04, .118, 40); k.cyl('plank', '#3d2218', 0, -.42, 0, .3, .5, .7, 12);
  scene.add(k.build());
  const lam = o => new THREE.MeshLambertMaterial(o);
  const top = new THREE.Mesh(new THREE.CircleGeometry(R_TABLE, 56), lam({ map: tableTexture() })); top.rotation.x = -Math.PI / 2; top.receiveShadow = true; scene.add(top);
  const rug = new THREE.Mesh(new THREE.CircleGeometry(2.3, 40), lam({ map: rugTexture() })); rug.rotation.x = -Math.PI / 2; rug.position.y = FY + .006; rug.receiveShadow = true; scene.add(rug);
  const nt = nightTexture(); out.night = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2), new THREE.MeshBasicMaterial({ map: nt, color: new THREE.Color(1.05, 1.1, 1.3) })); out.night.position.set(2.5, 1.1, wallZ + .02); scene.add(out.night);
  // rayon de lune
  const ray = new THREE.Mesh(new THREE.CylinderGeometry(.45, 1.1, 4.4, 12, 1, true), glow('#6a8fe0', .085)); ray.position.set(1.7, .1, -1.9); ray.rotation.set(-.75, 0, -.42); scene.add(ray); out.ray = ray;
  // feu : lames animées
  const flame = canvasTex(8 * 24, 40, (x) => { for (let f = 0; f < 8; f++) for (let j = 0; j < 40; j++) for (let i = 0; i < 24; i++) { const u = (i - 11.5) / 12, v = 1 - j / 40, w = (1 - v) * (.75 + .25 * Math.sin(v * 9 + f * .785)) + .05, s = Math.sin(v * 7 - f * .785 * 1) * .28 * v; const d = Math.abs(u - s) / w + (hash(i >> 1, (j + f * 5) >> 1) - .5) * .35; if (d < 1) { x.fillStyle = d < .35 ? '#fff6c8' : d < .6 ? '#fbb847' : d < .82 ? '#f28a2a' : '#b8341c'; x.fillRect(f * 24 + i, j, 1, 1); } } }, true);
  out.flame = flame; const fm = (c, off) => { const t = flame.clone(); t.repeat.set(1 / 8, 1); t.needsUpdate = true; out.fire.push([t, off]); return new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: .3, color: c, side: THREE.DoubleSide }); };
  for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.42, .66 + (i % 3) * .2), fm(new THREE.Color(2.1, 1.7, 1.4), i * 3)); m.position.set(-.84 + i * .21, FY + .5, wallZ + .4 + (i % 2) * .1); scene.add(m); }
  // bougies
  const wax = lam({ color: '#efe0bc', emissive: '#6a3a14' });
  for (const [x, z, h] of [[-.63, -.66, .19], [-.72, -.58, .11], [.66, -.68, .13], [.95, .12, .15], [-.96, .16, .1], [.9, .22, .08]]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(.024, .027, h, 9), wax); c.position.set(x, h / 2, z); c.castShadow = true; const p = new THREE.Mesh(new THREE.CylinderGeometry(.052, .058, .012, 12), lam({ color: '#b07a2e' })); p.position.set(x, .006, z); const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: fm(0xffffff, x * 9 | 0).map, transparent: true, alphaTest: .3, color: new THREE.Color(2.6, 2.1, 1.5) })); f.scale.set(.044, .085, 1); f.position.set(x, h + .036, z); const hl = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo(), color: new THREE.Color(1, .5, .16), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .34 })); hl.scale.setScalar(.36); hl.position.copy(f.position); scene.add(c, p, f, hl); out.candles.push({ f, hl }); }
  // parchemins, dés épars, chope
  [[.42, .86, .25, 1], [-.78, .3, 1.3, 2], [.8, -.32, -.9, 3], [-.5, -.82, 2.7, 4], [.8, .42, -1.1, 5]].forEach(([x, z, r, s], i) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(.17, .23), lam({ map: pageTexture(s) })); p.rotation.set(-Math.PI / 2, 0, r); p.position.set(x, .003 + i * .0004, z); p.receiveShadow = true; scene.add(p); });
  const o = new Kit(true); [[-.36, .87, '#b8341c'], [-.44, .8, '#1f9290'], [.72, -.45, '#fbb847'], [-.83, -.2, '#b05fb5'], [.88, -.1, '#679645'], [-.6, .72, '#dcb06f']].forEach(([x, z, c], i) => i % 2 ? o.add(new THREE.IcosahedronGeometry(.026, 0), 'noise', c, [x, .022, z], [i, i * 2, 0]) : o.add(new THREE.OctahedronGeometry(.028, 0), 'noise', c, [x, .02, z], [.6, i, .5]));
  for (const [x, z] of [[-.9, -.03], [.78, -.5]]) { o.cyl('plank', '#7a4a2a', x, .055, z, .042, .046, .11, 10); o.cyl('noise', '#e2b04a', x, .03, z, .049, .049, .01, 10); o.cyl('noise', '#e2b04a', x, .09, z, .047, .047, .01, 10); o.cyl('noise', '#fff0c8', x, .112, z, .036, .038, .012, 9); }
  // marteau d'Halgrim contre la table
  o.cyl('plank', '#6b4128', 1.0, -.05, -.98, .02, .02, .8, 8, [.15, 0, -.1]); o.box('noise', '#a8702a', 1.045, .4, -1.05, .28, .15, .15, [0, .5, -.1]); o.box('noise', '#ff9a3a', 1.045, .4, -.97, .1, .03, .012, [0, .5, -.1]);
  // la mallette de Verrou
  const c = new THREE.Group(), ck = new Kit(true); ck.box('noise', '#5a2a20', 0, .035, 0, .36, .07, .22); ck.box('noise', '#2a1030', 0, .066, 0, .32, .012, .18); ck.box('noise', '#5a2a20', 0, .16, -.125, .36, .2, .035, [-.25, 0, 0]); ck.box('noise', '#4a1c52', 0, .162, -.105, .31, .155, .01, [-.25, 0, 0]); for (const s of [-1, 1]) for (const q of [-1, 1]) ck.box('noise', '#e2a53a', s * .17, .035, q * .1, .035, .074, .035); c.add(ck.build());
  out.caseDice = []; for (let i = 0; i < 12; i++) { const m = new THREE.Mesh([new THREE.IcosahedronGeometry(.019, 0), new THREE.OctahedronGeometry(.02, 0), new THREE.DodecahedronGeometry(.018, 0), new THREE.TetrahedronGeometry(.022, 0)][i % 4], lam({ color: ['#ff6a3a', '#47c4b5', '#fbb847', '#b05fb5', '#dadcd2', '#9cc05a'][i % 6], emissive: ['#a02a08', '#0a5a58', '#8a5204', '#54186a', '#404448', '#2a5a10'][i % 6], flatShading: true })); m.position.set(-.125 + (i % 6) * .05, .088, -.04 + Math.floor(i / 6) * .07); m.rotation.set(i, i * 2, i); c.add(m); out.caseDice.push(m); }
  c.position.set(-.3, 0, -.86); c.rotation.y = -.25; scene.add(c); out.case = c;
  scene.add(o.build());
  // anneau de scène : runes de lumière
  const ring = canvasTex(512, 16, (x) => { x.clearRect(0, 0, 512, 16); x.fillStyle = '#fff'; x.fillRect(0, 0, 512, 1); x.fillRect(0, 15, 512, 1); for (let i = 0; i < 32; i++) for (let a = 0; a < 5; a++) for (let b = 0; b < 4; b++) if (hash(i % 11, a, b) > .45) x.fillRect(i * 16 + 4 + b * 2, 3 + a * 2, 2, 1 + (hash(i % 11, b, a) > .5)); });
  out.ring = new THREE.Mesh(new THREE.CylinderGeometry(R_STAGE + .008, R_STAGE + .008, .045, 48, 1, true), new THREE.MeshBasicMaterial({ map: ring, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, color: '#ffb84a' })); out.ring.position.y = .024; scene.add(out.ring);
  return out;
}
let _h; export function halo() { return _h ||= (t => { t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; return t; })(canvasTex(32, 32, (x) => { const g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.3, 'rgba(255,255,255,.42)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); }, false)); }
// Cône de lumière : opacité qui fond vers le bas et sur les bords.
export function glow(col, op, side = THREE.DoubleSide) { return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side, uniforms: { c: { value: new THREE.Color(col) }, o: { value: op } }, vertexShader: 'varying vec2 vU; varying vec3 vN,vP; void main(){ vU=uv; vN=normalMatrix*normal; vec4 m=modelViewMatrix*vec4(position,1.); vP=m.xyz; gl_Position=projectionMatrix*m; }', fragmentShader: 'varying vec2 vU; varying vec3 vN,vP; uniform vec3 c; uniform float o; void main(){ float f=abs(dot(normalize(vN),normalize(vP))); gl_FragColor=vec4(c*o*pow(f,1.6)*smoothstep(0.,.55,vU.y)*2.,1.); }' }); }
