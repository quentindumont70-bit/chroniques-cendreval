// Boîte à outils de décor : textures pixel, formes colorées fusionnées par matière, apparition « peinte par la lumière ».
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { hash } from './sdf.js';

export function canvasTex(w, h, draw, repeat = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter; t.colorSpace = THREE.SRGBColorSpace; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
const gray = v => { v = Math.max(0, Math.min(255, v | 0)); return `rgb(${v},${v},${v})`; };
const TX = {
  noise: x => { for (let i = 0; i < 4096; i++) { x.fillStyle = gray(205 + 50 * hash(i, 1)); x.fillRect(i % 64, i >> 6, 1, 1); } },
  plaster: x => { for (let i = 0; i < 1024; i++) { x.fillStyle = gray(215 + 40 * hash(i, 2)); x.fillRect((i % 32) * 2, (i >> 5) * 2, 2, 2); } for (let i = 0; i < 30; i++) { x.fillStyle = gray(175); x.fillRect(hash(i, 5) * 64, hash(i, 6) * 64, 1 + hash(i) * 5, 1); } },
  brick: x => { x.fillStyle = gray(95); x.fillRect(0, 0, 64, 64); for (let r = 0; r < 8; r++) for (let c = -1; c < 5; c++) { const o = r % 2 * 8, v = 170 + 80 * hash(r, (c + 4) % 4); x.fillStyle = gray(v); x.fillRect(c * 16 + o, r * 8, 15, 7); x.fillStyle = gray(v + 28); x.fillRect(c * 16 + o, r * 8, 15, 1); x.fillStyle = gray(v - 35); x.fillRect(c * 16 + o, r * 8 + 6, 15, 1); } },
  shingle: x => { x.fillStyle = gray(80); x.fillRect(0, 0, 64, 64); for (let r = 0; r < 8; r++) for (let c = -1; c < 9; c++) { const o = r % 2 * 4, v = 150 + 95 * hash(r, (c + 8) % 8, 2); x.fillStyle = gray(v); x.fillRect(c * 8 + o, r * 8, 7, 7); x.fillStyle = gray(v + 30); x.fillRect(c * 8 + o, r * 8 + 5, 7, 1); x.fillStyle = gray(70); x.fillRect(c * 8 + o, r * 8, 7, 2); } },
  plank: x => { for (let c = 0; c < 4; c++) { const v = 170 + 60 * hash(c, 9); for (let y = 0; y < 64; y++) for (let i = 0; i < 16; i++) { const g = Math.sin(i * 1.7 + Math.sin(y * .12 + c * 3) * 2) * 14 + hash(i, y >> 3, c) * 22; x.fillStyle = gray(v + g - (i === 0 ? 100 : i === 1 ? -24 : 0)); x.fillRect(c * 16 + i, y, 1, 1); } x.fillStyle = gray(90); const y = hash(c, 3) * 60; x.fillRect(c * 16, y, 16, 1); x.fillRect(c * 16 + 3, y + 3, 1, 1); x.fillRect(c * 16 + 12, y + 3, 1, 1); } },
  cobble: x => { x.fillStyle = gray(85); x.fillRect(0, 0, 64, 64); for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { const v = 150 + 90 * hash(r, c, 7), X = c * 8 + (r % 2) * 4, w = 6 + (hash(c, r) > .5); for (const o of [0, -64]) { x.fillStyle = gray(v); x.fillRect(X + o, r * 8 + 1, w, 6); x.fillStyle = gray(v + 30); x.fillRect(X + o + 1, r * 8 + 1, w - 2, 1); x.fillStyle = gray(v - 40); x.fillRect(X + o + 1, r * 8 + 6, w - 1, 1); } } },
};
const texCache = {}; export const tex = n => texCache[n] ||= canvasTex(64, 64, TX[n]);

// L'apparition : une ligne de lumière monte et peint le décor.
export const reveal = { y: { value: 1 }, col: { value: new THREE.Color(1.6, .9, .3) }, t: { value: 0 } };
export function paintIn(m) {
  m.onBeforeCompile = s => { s.uniforms.uRev = reveal.y; s.uniforms.uRevC = reveal.col;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 wp=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        wp=instanceMatrix*wp;
      #endif
      vWP=(modelMatrix*wp).xyz; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; uniform float uRev; uniform vec3 uRevC; float hh(vec3 p){ p=floor(p*130.); return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5); }')
      .replace('#include <opaque_fragment>', `float rk=vWP.y*1.6+length(vWP.xz)*.55+hh(vWP)*.09; float rd=uRev*1.25-rk; if(rd<0.) discard; outgoingLight=mix(uRevC*(.8+hh(vWP+.3)),outgoingLight,smoothstep(0.,.1,rd));\n#include <opaque_fragment>`); };
  return m;
}
const mats = {}; const dens = { noise: 3, plaster: 4, brick: 5.5, shingle: 6, plank: 4.5, cobble: 5 };
const matOf = (n, room) => mats[n + room] ||= (m => room ? m : paintIn(m))(new THREE.MeshLambertMaterial({ map: tex(n), vertexColors: true }));

export class Kit {
  constructor(room = false) { this.room = room; this.by = {}; this.m = new THREE.Matrix4(); }
  add(geo, tx, col, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1], shade = .12) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(this.m.compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...s)));
    if (this.base) g.applyMatrix4(this.base);
    g.computeVertexNormals(); const P = g.attributes.position, N = g.attributes.normal, uv = new Float32Array(P.count * 2), C = new Float32Array(P.count * 3), c = new THREE.Color(col), d = dens[tx] * (this.room ? .26 : 1);
    for (let i = 0; i < P.count; i++) { const ax = Math.abs(N.getX(i)), ay = Math.abs(N.getY(i)), az = Math.abs(N.getZ(i)), x = P.getX(i), y = P.getY(i), z = P.getZ(i); let u, v; if (ay > .85) { u = x; v = z; } else if (ax > az) { u = z; v = y; } else { u = x; v = y; } uv[i * 2] = u * d; uv[i * 2 + 1] = v * d; const k = 1 + (hash(Math.floor(i / 6), col.length + Math.floor(x * 9)) - .5) * shade; C[i * 3] = c.r * k; C[i * 3 + 1] = c.g * k; C[i * 3 + 2] = c.b * k; }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); (this.by[tx] ||= []).push(g); return this;
  }
  at(x, y, z, ry = 0, s = 1) { this.base = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(s, s, s)); return this; }
  world() { this.base = null; return this; }
  box(tx, col, x, y, z, w, h, d, r) { return this.add(new THREE.BoxGeometry(w, h, d), tx, col, [x, y, z], r); }
  cyl(tx, col, x, y, z, r0, r1, h, n = 10, r) { return this.add(new THREE.CylinderGeometry(r0, r1, h, n), tx, col, [x, y, z], r); }
  ball(tx, col, x, y, z, a, b = a, c = a, n = 8) { return this.add(new THREE.SphereGeometry(1, n, Math.ceil(n * .7)), tx, col, [x, y, z], undefined, [a, b, c]); }
  roof(tx, col, x, y, z, w, h, d, r) { // prisme : faîtage selon z
    const s = new THREE.BufferGeometry(), a = w / 2, b = d / 2; s.setAttribute('position', new THREE.Float32BufferAttribute([-a, 0, b, a, 0, b, 0, h, b, a, 0, -b, -a, 0, -b, 0, h, -b, -a, 0, -b, -a, 0, b, 0, h, b, -a, 0, -b, 0, h, b, 0, h, -b, a, 0, b, a, 0, -b, 0, h, -b, a, 0, b, 0, h, -b, 0, h, b, -a, 0, b, -a, 0, -b, a, 0, -b, -a, 0, b, a, 0, -b, a, 0, b], 3)); return this.add(s, tx, col, [x, y, z], r); }
  build(shadow = true) { const g = new THREE.Group(); for (const k in this.by) { const m = new THREE.Mesh(mergeGeometries(this.by[k]), matOf(k, this.room)); m.castShadow = shadow; m.receiveShadow = true; g.add(m); } return g; }
}
