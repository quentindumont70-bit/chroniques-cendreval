import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Kit, hasard, lumineux, peinture } from './kit';

export const R = 1.25;
const N = 46, C = 9;
const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/** Un tentacule qui monte du fond et s'enroule sous le globe (centre en 0, rayon R). */
export class Tentacule {
  groupe = new THREE.Group();
  private pos = new Float32Array((N + 1) * C * 3);
  private nor = new Float32Array((N + 1) * C * 3);
  private geo = new THREE.BufferGeometry();
  private vent: THREE.InstancedMesh;
  private pts = Array.from({ length: N + 1 }, () => v());
  mat: THREE.ShaderMaterial; matV: THREE.ShaderMaterial;
  private phase: number; private sens: number; private base: THREE.Vector3;
  constructor(graine: number, lueur: string, air = false) {
    const r = hasard(graine * 97 + 3);
    this.phase = r() * 6.28; this.sens = r() < 0.5 ? -1 : 1; this.base = v((r() - 0.5) * 5, -8.5, -1.5 - r() * 2);
    const col = new Float32Array((N + 1) * C * 3), idx: number[] = [];
    const dos = new THREE.Color('#5b36a6'), bout = new THREE.Color('#d85fa8'), ventre = new THREE.Color('#f2a8c4'), c = new THREE.Color();
    for (let i = 0; i <= N; i++) for (let j = 0; j < C; j++) {
      const u = i / N, a = Math.cos((j / C) * 6.283);
      c.copy(dos).lerp(bout, u * u).lerp(ventre, Math.max(0, a - 0.35) * 1.1);
      if (a < 0 && r() < 0.16) c.multiplyScalar(0.74); else c.multiplyScalar(0.94 + r() * 0.12);
      c.toArray(col, (i * C + j) * 3);
      if (i < N) { const p = i * C + j, q = i * C + ((j + 1) % C); idx.push(p, q, p + C, q, q + C, p + C); }
    }
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.geo.setIndex(idx);
    const op = { soleil: new THREE.Color('#c8d8ff'), ombre: new THREE.Color('#3a3a90'), lampeCouleur: new THREE.Color(lueur).multiplyScalar(0.55), portee: 4.2, brume: air ? 0.0075 : 0.030, air, lisere: new THREE.Color(lueur).lerp(new THREE.Color('#8fb4ff'), 0.45).multiplyScalar(air ? 0.3 : 0.62) };
    this.mat = peinture(op);
    const chair = new THREE.Mesh(this.geo, this.mat); chair.frustumCulled = false;
    const g = new THREE.TorusGeometry(0.7, 0.34, 5, 9), nb = g.attributes.position.count, cv = new Float32Array(nb * 3), cc = new THREE.Color('#ffd6e2');
    for (let i = 0; i < nb; i++) cc.toArray(cv, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(cv, 3));
    this.matV = peinture({ ...op, portee: 0.001 });
    this.matV.vertexShader = this.matV.vertexShader.replace('modelMatrix * vec4(position,1.)', 'modelMatrix * instanceMatrix * vec4(position,1.)').replace('mat3(modelMatrix) * normal', 'mat3(modelMatrix) * mat3(instanceMatrix) * normal');
    this.vent = new THREE.InstancedMesh(g, this.matV, 44); this.vent.frustumCulled = false;
    this.groupe.add(chair, this.vent);
  }
  /** prise : 0 desserré, 1 bien enroulé. */
  animer(t: number, prise = 1) {
    const f = this.phase, S = this.sens, B = this.base;
    for (let i = 0; i <= N; i++) {
      const u = i / N, p = this.pts[i];
      if (u < 0.5) {
        const k = u / 0.5, k2 = k * k * (3 - 2 * k), w = Math.sin(k * Math.PI);
        p.set(B.x * (1 - k2) + w * Math.sin(t * 0.5 + f + k * 4) * 0.7, B.y + (-R * 1.12 - B.y) * k, B.z * (1 - k2) + w * Math.cos(t * 0.37 + f + k * 3) * 0.45);
      } else {
        const k = (u - 0.5) / 0.5, lat = -1.42 + k * 1.02 + Math.max(0, k - 0.9) * 2.4, lon = S * (k * 11.2 - 3.4) + Math.sin(t * 0.4 + f) * 0.06, bout = Math.max(0, k - 0.84) / 0.16;
        const ray = R * (1.1 + (1 - prise) * 0.5 * k) + bout * bout * (0.34 + Math.sin(t * 1.3 + f) * 0.12);
        const cl = Math.cos(lat), m = Math.min(1, k * 6);
        p.set(Math.sin(lon) * cl * ray * m, Math.sin(lat) * ray, Math.cos(lon) * cl * ray * m);
        if (k < 0.12) p.y = THREE.MathUtils.lerp(-R * 1.12, p.y, k / 0.12);
      }
    }
    const T = v(), n = v(), b = v(), ref = v(), m = new THREE.Matrix4(), ech = v(); let s = 0;
    for (let i = 0; i <= N; i++) {
      const u = i / N, p = this.pts[i];
      T.subVectors(this.pts[Math.min(N, i + 1)], this.pts[Math.max(0, i - 1)]).normalize();
      ref.copy(p).multiplyScalar(-1).normalize().lerp(b.set(0, 0, 1), 1 - THREE.MathUtils.smoothstep(u, 0.44, 0.6));
      n.copy(ref).addScaledVector(T, -ref.dot(T)).normalize(); b.crossVectors(T, n);
      const e = 0.5 * (1 - u) ** 0.85 + 0.045 + Math.sin(u * 26 - t * 1.6 + f) * 0.012 * (1 - u);
      for (let j = 0; j < C; j++) {
        const a = (j / C) * 6.283, ca = Math.cos(a), sa = Math.sin(a), q = (i * C + j) * 3;
        for (let d = 0; d < 3; d++) { const nn = n.getComponent(d) * ca + b.getComponent(d) * sa; this.nor[q + d] = nn; this.pos[q + d] = p.getComponent(d) + nn * e; }
      }
      if (i > 6 && i < N - 1 && s < 43) for (const c of [-1, 1]) {
        const a = c * 0.55, dir = ref.copy(n).multiplyScalar(Math.cos(a)).addScaledVector(b, Math.sin(a)), g = e * 0.3;
        m.makeBasis(T, v().crossVectors(dir, T), dir).scale(ech.set(g, g, g)).setPosition(p.x + dir.x * e, p.y + dir.y * e, p.z + dir.z * e);
        if (s < 44 && (i % 2 === 0 || u > 0.2)) this.vent.setMatrixAt(s++, m);
      }
    }
    this.vent.count = s; this.vent.instanceMatrix.needsUpdate = true;
    this.geo.attributes.position.needsUpdate = true; this.geo.attributes.normal.needsUpdate = true;
  }
  liberer() { this.geo.dispose(); this.vent.geometry.dispose(); this.vent.dispose(); this.mat.dispose(); this.matV.dispose(); }
}

const EAU = new THREE.Color('#58c0f0');
/** Le repère du globe choisi : une couronne de losanges, le même signe que dans la réglette et sur la carte, et un rai venu de la surface. */
export class Repere {
  groupe = new THREE.Group(); private couronne: THREE.Mesh; private rai: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>; private c = new THREE.Color();
  private mat = new THREE.ShaderMaterial({ uniforms: { uC: { value: new THREE.Color() }, uF: { value: 0 } },
    vertexShader: `varying float vH; void main(){ vH=position.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform vec3 uC; uniform float uF; void main(){ gl_FragColor=vec4(mix(uC,vec3(1.,.95,.82),.35)*uF,0.); }` });
  constructor(rayon = R) {
    const perles: THREE.BufferGeometry[] = [], o = new THREE.Object3D();
    for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, gros = i % 6 === 0, g = new THREE.OctahedronGeometry(gros ? 0.07 : 0.032, 0); o.position.set(Math.sin(a) * rayon * 1.16, Math.cos(a) * rayon * 1.16, 0); o.rotation.z = -a; o.scale.set(gros ? 0.8 : 1, gros ? 1.9 : 1, 0.3); o.updateMatrix(); perles.push(g.applyMatrix4(o.matrix)); }
    this.couronne = new THREE.Mesh(mergeGeometries(perles), this.mat);
    this.rai = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uC: { value: new THREE.Color() }, uF: { value: 0 }, uT: { value: 0 } },
      vertexShader: `varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `varying vec2 vU; uniform vec3 uC; uniform float uF,uT; void main(){ float l=mix(.98,.34,vU.y), x=abs(vU.x*2.-1.)/l; float a=pow(max(1.-x,0.),1.4)*smoothstep(0.,.35,vU.y)*(.72+.28*sin(vU.x*26.+uT*.5)*sin(vU.x*11.-uT*.3)); gl_FragColor=vec4(uC*a*uF,1.); }` }));
    this.rai.scale.set(rayon * 3.1, rayon * 7.5, 1); this.rai.position.set(0, rayon * 2.6, -rayon * 0.9); this.rai.renderOrder = -2;
    this.groupe.add(this.couronne, this.rai);
  }
  /** choix : 0 à 1, le globe arrive au centre. leger : la couronne seule, sans le rai. */
  animer(t: number, lueur: string, choix: number, leger: boolean, calme: boolean) {
    this.c.set(lueur); this.mat.uniforms.uC.value.copy(this.c); this.mat.uniforms.uF.value = choix; this.groupe.visible = choix > 0.02;
    this.couronne.rotation.z = calme ? 0 : t * 0.09; this.couronne.scale.setScalar(1.25 - 0.25 * choix);
    const u = this.rai.material.uniforms; u.uC.value.copy(this.c).lerp(EAU, 0.6); u.uF.value = choix * 0.34; u.uT.value = calme ? 0 : t; this.rai.visible = !leger;
  }
}

/** Les modes connus pendent à une chaîne qui monte vers la surface. */
export function chaine(lueur: string): { groupe: THREE.Group; mats: THREE.ShaderMaterial[] } {
  const k = new Kit(5), or = '#c98a45', somb = '#8f5a34';
  // La monture borde le globe sans jamais passer devant le décor.
  k.anneau(R * 1.03, 0.055, 0, 0, 0, or, {}, 36); k.anneau(R * 0.9, 0.05, 0, -R * 0.52, 0, somb, { rx: Math.PI / 2 }, 26);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283; k.boule(0.06, Math.sin(a) * R * 1.05, Math.cos(a) * R * 1.05, 0.03, '#f0cc88', 0); }
  k.tube(0.12, 0.3, 0.2, 0, R * 0.99, 0, or, 8); k.tube(0.17, 0.17, 0.06, 0, R * 0.99 + 0.18, 0, somb, 8);
  k.tube(0.32, 0.1, 0.16, 0, -R * 1.12, 0, or, 8); k.cone(0.1, 0.22, 0, -R * 1.12 - 0.2, 0, somb, 6, { rx: Math.PI });
  for (let i = 0; i < 36; i++) k.anneau(0.12, 0.034, 0, R + 0.32 + i * 0.19, 0, i % 2 ? or : somb, { ry: i % 2 ? 0 : Math.PI / 2, sy: 1.25 }, 7);
  const m = peinture({ soleil: new THREE.Color('#ffe0b8'), ombre: new THREE.Color('#4a4a92'), lampeCouleur: new THREE.Color(lueur).multiplyScalar(0.4), portee: 3, brume: 0.035 }), l = lumineux();
  return { groupe: k.fermer(m, l), mats: [m, l] };
}
