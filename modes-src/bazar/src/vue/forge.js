// Petite forge de géométrie : primitives fusionnées, couleur et lueur par sommet. Aucun fichier d'art importé.
import * as THREE from 'three';
export const col = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const cache = new Map(); const C = (h) => { if (typeof h !== 'string') return h; let c = cache.get(h); if (!c) cache.set(h, c = col(h)); return c; };
const base = {
  boite: new THREE.BoxGeometry(1, 1, 1), cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 9), cone: new THREE.ConeGeometry(0.5, 1, 7), boule: new THREE.IcosahedronGeometry(0.5, 1), roc: new THREE.IcosahedronGeometry(0.5, 0), tore: new THREE.TorusGeometry(0.5, 0.08, 5, 18), cristal: new THREE.OctahedronGeometry(0.5, 0),
};
for (const k in base) if (base[k].index) base[k] = base[k].toNonIndexed();
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), v = new THREE.Vector3(), n = new THREE.Vector3(), N3 = new THREE.Matrix3();
export class Forge {
  constructor() { this.p = []; this.n = []; this.c = []; this.x = []; }
  /** o : rx ry rz, t (resserre le haut), e (lueur 0..1), k (part teintée au camp), b (bruit de forme) */
  add(f, x, y, z, w, h, d, c, o = {}) {
    const g = base[f], a = g.attributes.position, b = g.attributes.normal, cc = C(c); E.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ'); M.compose(P.set(x, y, z), Q.setFromEuler(E), S.set(w, h, d)); N3.getNormalMatrix(M); const flip = w * h * d < 0;
    const pts = [], nor = []; for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); if (o.t !== undefined) { const q = 1 + (o.t - 1) * (v.y + 0.5); v.x *= q; v.z *= q; } if (o.b) { const r = Math.sin(v.x * 91.7 + v.y * 47.3 + v.z * 71.1 + (o.g || 0)) * o.b; v.multiplyScalar(1 + r); } const gy = v.y + 0.5; v.applyMatrix4(M); pts.push(v.x, v.y, v.z); n.fromBufferAttribute(b, i).applyMatrix3(N3).normalize(); nor.push(n.x, n.y, n.z); const s = o.e ? 1 : 0.74 + 0.34 * gy; this.c.push(cc[0] * s, cc[1] * s, cc[2] * s); this.x.push(o.e || 0, o.k ? 1 : 0); }
    if (o.t !== undefined || o.b || flip) for (let i = 0; i < pts.length; i += 9) { P.set(pts[i + 3] - pts[i], pts[i + 4] - pts[i + 1], pts[i + 5] - pts[i + 2]); S.set(pts[i + 6] - pts[i], pts[i + 7] - pts[i + 1], pts[i + 8] - pts[i + 2]); P.cross(S).normalize(); if (P.x * nor[i] + P.y * nor[i + 1] + P.z * nor[i + 2] < 0) P.negate(); for (let k = 0; k < 3; k++) { nor[i + k * 3] = P.x; nor[i + k * 3 + 1] = P.y; nor[i + k * 3 + 2] = P.z; } }
    for (const q of pts) this.p.push(q); for (const q of nor) this.n.push(q); return this;
  }
  boite(...a) { return this.add('boite', ...a); } cyl(...a) { return this.add('cyl', ...a); } cone(...a) { return this.add('cone', ...a); } boule(...a) { return this.add('boule', ...a); } roc(...a) { return this.add('roc', ...a); } tore(...a) { return this.add('tore', ...a); } cristal(...a) { return this.add('cristal', ...a); }
  /** Ajoute une autre forge, déplacée et tournée. */
  joindre(f, x = 0, y = 0, z = 0, o = {}) { const e = o.s || 1; M.compose(P.set(x, y, z), Q.setFromEuler(E.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')), S.set(e * (o.mx ? -1 : 1), e, e)); for (let i = 0; i < f.p.length; i += 9) { const l = o.mx ? [0, 6, 3] : [0, 3, 6]; for (const k of l) { v.set(f.p[i + k], f.p[i + k + 1], f.p[i + k + 2]).applyMatrix4(M); this.p.push(v.x, v.y, v.z); n.set(f.n[i + k] * (o.mx ? -1 : 1), f.n[i + k + 1], f.n[i + k + 2]).applyQuaternion(Q); this.n.push(n.x, n.y, n.z); this.c.push(f.c[i + k], f.c[i + k + 1], f.c[i + k + 2]); const q = (i + k) / 3 * 2; this.x.push(f.x[q], f.x[q + 1]); } } return this; }
  get vide() { return !this.p.length; }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('aX', new THREE.Float32BufferAttribute(this.x, 2)); return g; }
}

export const blanc = new THREE.DataTexture(new Uint8Array([90, 80, 90, 255]), 1, 1); blanc.needsUpdate = true;
export const uniforms = { uT: { value: 0 }, uLum: { value: blanc }, uDemi: { value: new THREE.Vector2(20, 20) }, uCiel: { value: new THREE.Color('#2a2260') }, uFete: { value: 0 }, uAllume: { value: 1 } };
const BRUIT = `float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }`;
/** Matière commune : lune, carte de lumière des lanternes (avec leurs ombres), paliers francs, lueur propre, camp, éclat. */
export function matiere({ sol = false, corps = false, foule = false } = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec2 aX; varying vec2 vX; varying vec3 vWP; varying vec3 vWN; uniform float uT,uFete; ${corps || foule ? 'attribute vec4 iT; varying vec4 vT;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
${foule ? 'float ph=iT.w*6.283; transformed.y+=abs(sin(uT*(2.2+iT.w*2.)+ph))*(.05+.3*uFete)*step(.3,position.y); transformed.x+=sin(uT*1.7+ph)*.04;' : ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
vec4 qw=vec4(transformed,1.); vec3 qn=normal;
#ifdef USE_INSTANCING
qw=instanceMatrix*qw; qn=mat3(instanceMatrix)*qn;
#endif
vWP=(modelMatrix*qw).xyz; vWN=normalize(mat3(modelMatrix)*qn); vX=aX; ${corps || foule ? 'vT=iT;' : ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vX; varying vec3 vWP; varying vec3 vWN; uniform float uT; uniform sampler2D uLum; uniform vec2 uDemi; uniform vec3 uCiel; uniform float uAllume; ${corps || foule ? 'varying vec4 vT;' : ''}
${BRUIT} float flaque=0.;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
${corps ? 'if(vT.w<0.){ if(mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y),2.)<.5||vT.w<-1.5&&mod(floor(gl_FragCoord.x*.5)+floor(gl_FragCoord.y*.5),2.)<.5) discard; } float tl=dot(diffuseColor.rgb,vec3(.4)); diffuseColor.rgb=mix(diffuseColor.rgb,vT.rgb*(.12+.7*tl),vX.y);' : ''}
${foule ? 'diffuseColor.rgb=mix(diffuseColor.rgb,vT.rgb,vX.y);' : ''}
${sol ? SOL : ''}`)
      .replace('#include <opaque_fragment>', `
vec3 alb=diffuseColor.rgb; vec3 pl=vWP+vWN*.4; vec2 lu=(pl.xz+uDemi)/(2.*uDemi); vec3 L=texture2D(uLum,lu).rgb*4.*uAllume; L*=exp(-max(pl.y-3.6,0.)/4.5)*(.94+.06*sin(uT*7.+vWP.x*.7)); L*=.72+.28*abs(vWN.y)*step(-.2,vWN.y);
vec3 tot=outgoingLight+alb*L*1.15+alb*uCiel*(.26+.16*vWN.y); float lum=max(tot.r,max(tot.g,tot.b)); float lv=pow(max(lum,1e-4),.5)*12.; float dit=(mod(floor(gl_FragCoord.x),2.)*.5+mod(floor(gl_FragCoord.y),2.)*.25)-.37; float q=(floor(lv+dit*.5)+.5)/12.; tot*=mix(1.,(q*q)/max(lum,1e-4),.6); outgoingLight=tot;
${sol ? 'outgoingLight+=flaque*(L*.42*(.7+.3*sin(vWP.x*9.+uT*1.6+sin(vWP.z*7.)))+uCiel*.12);' : ''} outgoingLight+=diffuseColor.rgb*vX.x*2.3*mix(.03,1.,uAllume);
${corps ? 'float rim=pow(1.-max(dot(normal,normalize(vViewPosition)),0.),2.4); outgoingLight+=alb*.09+rim*(alb*.4+vT.rgb*.55)*.8; outgoingLight=mix(outgoingLight,vec3(1.,.86,.72),clamp(vT.w,0.,1.)*.36);' : ''}
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `bazar${+sol}${+corps}${+foule}`; return m;
}
// Sol : gros pavés usés, joints, flaques qui renvoient les lanternes, tapis semés près du centre.
const SOL = `{ vec2 p=floor(vWP.xz*9.)/9.; float n=vn(p*.32), n2=vn(p*1.9); vec2 r=p; r.x+=floor(r.y/.8)*.53; vec2 ce=floor(r/vec2(1.05,.8)), f=fract(r/vec2(1.05,.8)); float j=min(min(f.x,1.-f.x)*1.05,min(f.y,1.-f.y)*.8), h=h21(ce);
vec3 b=mix(vec3(.21,.17,.24),vec3(.36,.28,.31),h)*(.8+.35*n2); if(h>.9) b=mix(b,vec3(.42,.3,.2),.6); if(j<.09) b*=.4; else if(f.y>.78) b*=1.2; b=mix(b,vec3(.2,.13,.12),smoothstep(.62,.8,vn(p*.7+9.))*.6);
flaque=smoothstep(.6,.72,n)*step(.09,j+n2*.05); b*=1.-flaque*.45; diffuseColor.rgb=b; }`;
