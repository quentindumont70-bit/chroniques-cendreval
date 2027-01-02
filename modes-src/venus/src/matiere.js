// Matières et formes. Un maillage = des volumes simples fondus ensemble, couleurs par sommet.
// Le tampon gN porte la normale (xyz) et un drapeau (w) : 0 sans encre, 1 décor, 2 garde ses couleurs quand le monde se simplifie.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const TEMPS = { value: 0 };
const SORTIE = '\nlayout(location = 1) out highp vec4 gN;\n';
export function encrer(m, drapeau = 1, vent = 0) {
  m.onBeforeCompile = (s) => {
    s.uniforms.temps = TEMPS;
    s.fragmentShader = SORTIE + s.fragmentShader.replace('#include <dithering_fragment>', `#include <dithering_fragment>\n gN = vec4(normalize(normal) * 0.5 + 0.5, ${drapeau.toFixed(1)});`);
    if (vent) s.vertexShader = 'uniform float temps;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n { float h = max(0., transformed.y) * ${vent.toFixed(3)}; transformed.x += (sin(temps * 1.7 + transformed.x * .35 + transformed.z * .5) + sin(temps * 3.1 + transformed.x * 1.3) * .35) * h; }`);
  };
  m.customProgramCacheKey = () => `e${drapeau}v${vent}`; return m;
}
export const matVif = (drapeau = 1, vent = 0, o = {}) => encrer(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, ...o }), drapeau, vent);
export const alea = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
export class Atelier {
  constructor() { this.l = []; }
  /** `c` : couleur, ou [couleur, éclat] pour ce qui brille. */
  add(g, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
    g = g.index ? g.toNonIndexed() : g.clone(); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    g.applyMatrix4(M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.set(sx, sy, sz)));
    const n = g.attributes.position.count, a = new Float32Array(n * 3), vif = Array.isArray(c) ? c[1] : 1; C.set(Array.isArray(c) ? c[0] : c);
    for (let i = 0; i < n; i++) { const j = vif > 1 ? 1 : 0.93 + 0.14 * ((((i / 3) | 0) * 7919 + this.l.length * 131) % 97) / 97; a[i * 3] = C.r * vif * j; a[i * 3 + 1] = C.g * vif * j; a[i * 3 + 2] = C.b * vif * j; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); this.l.push(g); return this;
  }
  boite(c, w, h, d, ...p) { return this.add(new THREE.BoxGeometry(w, h, d), c, ...p); }
  cyl(c, r0, r1, h, x, y, z, rx, ry, rz, n = 8) { return this.add(new THREE.CylinderGeometry(r0, r1, h, n), c, x, y, z, rx, ry, rz); }
  boule(c, r, x, y, z, sx = 1, sy = sx, sz = sx, n = 1) { return this.add(new THREE.IcosahedronGeometry(r, n), c, x, y, z, 0, 0, 0, sx, sy, sz); }
  cone(c, r, h, x, y, z, rx, ry, rz, n = 6) { return this.add(new THREE.ConeGeometry(r, h, n), c, x, y, z, rx, ry, rz); }
  tore(c, r, t, x, y, z, rx, ry, rz, arc = Math.PI * 2, n = 16) { return this.add(new THREE.TorusGeometry(r, t, 5, n, arc), c, x, y, z, rx, ry, rz); }
  feuille(c, l, e, ...p) { const s = new THREE.OctahedronGeometry(0.5).scale(l, l * 0.12, e).translate(l / 2, 0, 0); return this.add(s, c, ...p); }
  fondre(mat, ombre = true) { const m = new THREE.Mesh(this.l.length ? mergeGeometries(this.l) : new THREE.BufferGeometry(), mat); m.castShadow = m.receiveShadow = ombre; return m; }
}

export function toile(w, h, peindre, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); peindre(g, w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
export const parquet = (t, graine = 3) => (g, w, h) => {
  const r = alea(graine), L = 16; for (let y = 0; y < h; y += L) { let x = -((r() * 40) | 0); while (x < w) { const l = 48 + ((r() * 40) | 0); g.fillStyle = t[1 + ((r() * (t.length - 2)) | 0)]; g.fillRect(x, y, l, L); g.globalAlpha = 0.35; for (let i = 0; i < 9; i++) { g.fillStyle = t[(r() * t.length) | 0]; g.fillRect(x + r() * l, y + 2 + ((r() * 12) | 0), 6 + r() * 20, 1); } g.globalAlpha = 1; g.fillStyle = t[0]; g.fillRect(x, y, 1, L); x += l; } g.fillStyle = t[0]; g.fillRect(0, y, w, 1); }
};
export const papierPeint = (fond, motif, clair, graine = 5) => (g, w, h) => {
  const r = alea(graine); g.fillStyle = fond; g.fillRect(0, 0, w, h); g.fillStyle = motif; for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 2, h);
  for (let y = 8; y < h; y += 32) for (let x = 17; x < w; x += 32) { const o = ((y / 32) | 0) % 2 ? 0 : 0; g.fillStyle = motif; g.fillRect(x - 1 + o, y, 2, 14); g.fillRect(x - 5, y + 6, 4, 2); g.fillRect(x + 1, y + 9, 4, 2); g.fillStyle = clair; g.fillRect(x - 3, y - 4, 6, 5); g.fillRect(x - 1, y - 6, 2, 9); if (r() < 0.3) { g.fillStyle = fond; g.fillRect(x - 4, y - 5, 5, 5); } }
};
export const tapis = (a, b, c) => (g, w, h) => {
  g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b; g.fillRect(5, 5, w - 10, h - 10); g.fillStyle = a; g.fillRect(9, 9, w - 18, h - 18); g.fillStyle = c; for (let x = 14; x < w - 12; x += 10) { g.fillRect(x, 12, 4, 4); g.fillRect(x, h - 16, 4, 4); } for (let y = 14; y < h - 12; y += 10) { g.fillRect(12, y, 4, 4); g.fillRect(w - 16, y, 4, 4); }
  const X = w / 2, Y = h / 2; for (const [k, q] of [[1, b], [0.72, c], [0.5, a], [0.28, b]]) { g.fillStyle = q; g.beginPath(); g.moveTo(X - w * 0.3 * k, Y); g.lineTo(X, Y - h * 0.32 * k); g.lineTo(X + w * 0.3 * k, Y); g.lineTo(X, Y + h * 0.32 * k); g.fill(); }
};

export const BRUIT = 'float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y);} float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);} float fbm(vec2 p){ return vn(p)*.55+vn(p*2.1+7.)*.28+vn(p*4.3+3.)*.17; }';
export const TETE = 'precision highp float; layout(location=0) out vec4 oC; layout(location=1) out vec4 gN;';
const VS = 'out vec3 vP; out vec2 vU; void main(){ vU=uv; vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }';
export const nuancer = (fs, u = {}, o = {}) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, uniforms: { t: TEMPS, ...Object.fromEntries(Object.entries(u).map(([k, v]) => [k, { value: v }])) }, vertexShader: VS, fragmentShader: `${TETE} in vec3 vP; in vec2 vU; uniform float t; ${BRUIT} ${fs}`, ...o });
/** Voile de lumière : ce qui entre par une fenêtre. */
export const voile = (c, l, h, op) => new THREE.Mesh(new THREE.PlaneGeometry(l, h), nuancer('uniform vec3 c; uniform float o; void main(){ float a=smoothstep(0.,.25,vU.x)*smoothstep(1.,.75,vU.x)*smoothstep(0.,.4,vU.y); a*=.72+.28*sin(vU.x*19.+t*.35)*sin(vU.x*8.-t*.2); oC=vec4(c*a*o,1.); gN=vec4(0.); }', { c: new THREE.Color(c), o: op }, { blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));

/** Annonce au sol d'un geste adverse. genre : 0 disque, 1 cône, 2 bande, 3 anneau de souffle, 4 lumière. */
export const matZone = () => nuancer(`uniform float k,fin; uniform int g; uniform vec4 F; uniform vec2 G; uniform vec3 c;
  void main(){ vec2 d=vP.xz-F.xy; float s,av; float l=length(d);
    if(g==1){ float a=atan(d.y,d.x)-F.w; a=atan(sin(a),cos(a)); s=max(l-F.z,(abs(a)-G.x)*max(l,.4)); av=l/F.z; }
    else if(g==2){ float a=F.w; vec2 q=vec2(d.x*cos(a)+d.y*sin(a),-d.x*sin(a)+d.y*cos(a)); s=max(max(-q.x,q.x-F.z),abs(q.y)-G.x*.5); av=q.x/F.z; }
    else { s=l-F.z; av=g==3? 1.-l/F.z : l/F.z; }
    if(s>0.) discard; vec2 p=floor(vP.xz*14.); float tr=mod(p.x+p.y,2.), b=step(-.12,s); float n=fbm(vP.xz*2.+t*.4);
    float a = b>.5? 1. : (av<k? .5+.16*tr : .14+.1*tr) ; if(g==4) a = b>.5? .9 : .22+.3*k*step(.45,n);
    vec3 q = c*(b>.5?1.5:.95); a*=1.-fin; if(fin>0.) q=mix(q,vec3(2.6,2.2,2.),1.-fin); oC=vec4(q,a); gN=vec4(0.,0.,0.,0.); }`,
  { k: 0, fin: 0, g: 0, F: new THREE.Vector4(), G: new THREE.Vector2(), c: new THREE.Color(1.5, 0.3, 0.35) });
