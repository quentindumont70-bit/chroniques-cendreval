// Le fond : lumière de surface, village englouti, poussière d'eau, poissons, et une présence.
import * as THREE from 'three';
import { GLSL_EAU, Kit, hasard, lumineux, peinture } from './kit';

const EAU_CLAIRE = new THREE.Color('#3aa6d8');
export class Abysse {
  groupe = new THREE.Group();
  private dome: THREE.ShaderMaterial; private rais: THREE.ShaderMaterial; private poudre: THREE.ShaderMaterial; private bulles: THREE.ShaderMaterial;
  private bancs: THREE.InstancedMesh[] = [];
  private pere: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private tBulles = -99;
  presence = 0; oeil = 0;
  private decor: THREE.Object3D[] = [];
  /** Effets légers : ni rais, ni poussière, ni second banc. */
  alleger(oui: boolean) { for (const o of this.decor) o.visible = !oui; }
  constructor() {
    const r = hasard(42);
    this.dome = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { uT: { value: 0 }, uLueur: { value: new THREE.Color(0, 0, 0) }, uVers: { value: new THREE.Vector3(0, 0, -1) } },
      vertexShader: `varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `varying vec3 vP; uniform float uT; uniform vec3 uLueur, uVers; ${GLSL_EAU}
        void main(){ vec3 d=normalize(vP); vec3 c=eau(d); float a=atan(d.x,-d.z);
          float k=sin(a*9.+uT*.13)*sin(a*17.-uT*.09)+.5*sin(a*31.+uT*.2); c+=vec3(.10,.26,.30)*max(k,0.)*smoothstep(-.12,.6,d.y)*.5;
          float o=sin(d.x*22.+uT*.7)*sin(d.z*22.-uT*.5); c+=vec3(.25,.4,.4)*smoothstep(.35,.95,o)*smoothstep(.55,.85,d.y);
          float vs=max(dot(d,uVers),0.); c+=uLueur*(pow(vs,7.)*.20+pow(vs,40.)*.16);
          gl_FragColor=vec4(c,1.); }` });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(110, 32, 20), this.dome); dome.renderOrder = -10; this.groupe.add(dome);

    // La présence. Montrée, jamais nommée.
    this.pere = new THREE.Mesh(new THREE.PlaneGeometry(74, 46), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uP: { value: 0 }, uO: { value: 0 }, uX: { value: 0 } },
      vertexShader: `varying vec2 vU; void main(){ vU=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `varying vec2 vU; uniform float uT,uP,uO,uX;
        void main(){ vec2 p=vU*vec2(1.6,1.); float bras=0.; for(int i=0;i<7;i++){ float f=float(i)-3.; float x=p.x-f*.36-sin(p.y*3.+uT*.12+f)*.10*(1.-p.y); bras=max(bras, smoothstep(.13+p.y*.05,.0,abs(x))*smoothstep(.1,-.25,p.y)); }
          float corps=smoothstep(1.,.72,length((p-vec2(0.,.18))/vec2(1.12,.68))); float m=max(corps,bras*.8);
          vec3 c=vec3(.012,.018,.062); float bord=corps*(1.-corps)*4.; c+=vec3(.05,.10,.22)*bord*.7;
          vec2 q=(p-vec2(0.,.12))/vec2(.40,.24*max(uO,.001)); float d=abs(q.x)<1.? abs(q.y)/max(1.-q.x*q.x,.001):9.;
          float ouvert=smoothstep(1.,.86,d)*step(.02,uO); vec2 i=p-vec2(uX*.12,.12); float ir=length(i);
          vec3 iris=mix(vec3(.95,.75,.30),vec3(.35,.10,.30),smoothstep(.02,.19,ir)); iris*=.75+.25*sin(atan(i.y,i.x)*22.); iris*=smoothstep(.022,.03,abs(i.x)+max(0.,abs(i.y)-.12)*.5); iris*=smoothstep(.21,.19,ir)*.9+.1;
          c=mix(c,iris*.75,ouvert); c+=vec3(.16,.09,.05)*exp(-ir*5.)*uO*(1.-ouvert);
          gl_FragColor=vec4(c, m*uP*.9); }` }));
    this.pere.renderOrder = -9; this.pere.frustumCulled = false; this.groupe.add(this.pere);

    const k = new Kit(4), P = '#6f7fae', Q = '#5a6896';
    const ferme = new THREE.PlaneGeometry(150, 150, 44, 44); ferme.rotateX(-Math.PI / 2);
    const pf = ferme.attributes.position; for (let i = 0; i < pf.count; i++) { const x = pf.getX(i), z = pf.getZ(i), d = Math.hypot(x, z); pf.setY(i, Math.sin(x * 0.21) * Math.cos(z * 0.17) * 1.3 + Math.max(0, d - 26) * 0.13 + r() * 0.5); }
    k.forme(ferme, 0, -8.6, 0, '#4f6a8e', { grain: 0.14 });
    const clocher = (x: number, z: number, h: number, ry: number) => {
      const b = -7.6, p: { ry: number } = { ry }, c = Math.cos(ry), s = Math.sin(ry), a = (dx: number, dz: number): [number, number] => [x + dx * c + dz * s, z - dx * s + dz * c];
      k.bloc(2.2, h, 2.2, x, b, z, P, p); for (const dx of [-0.85, 0.85]) for (const dz of [-0.85, 0.85]) { const [u, w] = a(dx, dz); k.bloc(0.4, 1.7, 0.4, u, b + h, w, Q, p); }
      k.bloc(2.5, 0.3, 2.5, x, b + h + 1.7, z, P, p); k.cone(1.75, 2.8, x, b + h + 2, z, '#46568c', 4, { ry: ry + Math.PI / 4 }); k.cone(0.55, 0.85, x, b + h + 0.45, z, '#c09050', 8);
      if (r() < 0.6) { const [u, w] = a(0, 1.12); k.bloc(0.4, 0.75, 0.06, u, b + h * 0.6, w, '#ffb860', { ry, lueur: true }); }
    };
    for (let i = 0; i < 15; i++) { const a = i * 0.42 + r() * 0.2, d = 21 + r() * 17; clocher(Math.sin(a) * d, -Math.cos(a) * d, 3.5 + r() * 6, -a + (r() - 0.5) * 0.6); }
    for (let i = 0; i < 34; i++) { const a = r() * 6.283, d = 14 + r() * 26, x = Math.sin(a) * d, z = -Math.cos(a) * d, l = 1.4 + r() * 1.4; k.bloc(l, l * 0.75, l, x, -7.7, z, r() < 0.5 ? P : Q, { ry: a, rz: (r() - 0.5) * 0.14 }); k.cone(l * 0.92, l * 0.8, x, -7.7 + l * 0.75, z, '#4c5c90', 4, { ry: a + Math.PI / 4 }); if (r() < 0.35) k.bloc(l * 0.2, l * 0.28, 0.05, x - Math.sin(a) * l * 0.52, -7.7 + l * 0.2, z + Math.cos(a) * l * 0.52, '#ffb860', { ry: -a, lueur: true }); }
    for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3, d = 13.5, x = Math.sin(a) * d, z = -Math.cos(a) * d; for (const s of [-1, 1]) k.tube(0.32, 0.4, 5.2, x + Math.cos(a) * s * 1.7, -7.8, z + Math.sin(a) * s * 1.7, Q, 7); if (i % 3) k.forme(new THREE.TorusGeometry(1.7, 0.33, 5, 9, Math.PI), x, -2.6, z, P, { ry: -a }); }
    for (let i = 0; i < 60; i++) { const a = r() * 6.283, d = 8 + r() * 16; k.cone(0.11, 1.2 + r() * 2.6, Math.sin(a) * d, -8.3, -Math.cos(a) * d, r() < 0.5 ? '#3a8a86' : '#6a4a9a', 4, { rz: (r() - 0.5) * 0.4 }); }
    this.groupe.add(k.fermer(peinture({ soleil: new THREE.Color('#9fd4e8'), ombre: new THREE.Color('#2a3a80'), dir: new THREE.Vector3(-0.3, 1, 0.2), brume: 0.040, lisere: new THREE.Color('#1c4f66') }), lumineux(1.15, 0.046)));
    // Un rideau d'algues entre les globes et le village : le plan moyen, sombre, qui donne l'échelle.
    const q = new Kit(9), couleurs = ['#2f7f86', '#3a639c', '#5a4fa6'];
    for (let i = 0; i < 63; i++) { const g = (i % 21) * 0.3 + r() * 0.16, d = 14 + r() * 5, h = 2.6 + r() * r() * 7.5; q.cone(0.34 + r() * 0.3, h, Math.sin(g) * d, -8.2, -Math.cos(g) * d, couleurs[i % 3], 4, { rz: (r() - 0.5) * 0.16, ry: r() * 3 }); }
    const onde = (m: THREE.ShaderMaterial) => { m.uniforms.uT = this.dome.uniforms.uT; m.vertexShader = 'uniform float uT;\n' + m.vertexShader.replace('modelMatrix * vec4(position,1.)', 'modelMatrix * vec4(position + onde(position),1.)').replace('void main()', 'vec3 onde(vec3 p){ float h=max(p.y+8.2,0.); return vec3(sin(uT*.7+p.z*.6+h*.35),0.,cos(uT*.55+p.x*.6+h*.3))*h*h*.011; }\n void main()'); return m; };
    this.groupe.add(q.fermer(onde(peinture({ soleil: new THREE.Color('#8fd0dc'), ombre: new THREE.Color('#33458c'), dir: new THREE.Vector3(-0.3, 1, 0.2), brume: 0.046 })), lumineux()));

    this.rais = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 } },
      vertexShader: `varying vec2 vU; varying float vI; void main(){ vU=uv; vI=float(gl_InstanceID); gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }`,
      fragmentShader: `varying vec2 vU; varying float vI; uniform float uT; void main(){ float x=abs(vU.x*2.-1.); float a=(1.-x*x)*pow(vU.y,1.3)*(.55+.45*sin(uT*.4+vI*2.1)); gl_FragColor=vec4(vec3(.22,.56,.62)*a*.40,1.); }` });
    const rais = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), this.rais, 16), o = new THREE.Object3D(); rais.frustumCulled = false;
    for (let i = 0; i < 16; i++) { const a = i * 0.393 + r() * 0.2, d = 12 + r() * 14; o.position.set(Math.sin(a) * d, 5, -Math.cos(a) * d); o.rotation.set(0, -a, 0.22 + r() * 0.16); o.scale.set(1.4 + r() * 3, 26, 1); o.updateMatrix(); rais.setMatrixAt(i, o.matrix); }
    this.groupe.add(rais); this.decor.push(rais);

    const points = (n: number, frag: string, vert: string) => { const g = new THREE.BufferGeometry(), p = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) p[i] = r(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uO: { value: new THREE.Vector3() } }, vertexShader: vert, fragmentShader: frag }); const q = new THREE.Points(g, m); q.frustumCulled = false; this.groupe.add(q); if (n > 200) this.decor.push(q); return m; };
    this.poudre = points(520, `varying float vA; void main(){ gl_FragColor=vec4(vec3(.55,.8,.9)*vA,1.); }`,
      `uniform float uT; varying float vA; void main(){ vec3 p=position*vec3(24.,14.,24.); p+=vec3(sin(uT*.2+position.z*40.),-uT*.12+sin(uT*.3+position.x*30.)*.3,cos(uT*.17+position.y*40.)); p=mod(p,vec3(24.,14.,24.))-vec3(12.,7.,12.); vec4 v=modelViewMatrix*vec4(p,1.); vA=.55*smoothstep(13.,3.,-v.z)*(.4+position.y*.6); gl_PointSize=-v.z<4.?2.:1.; gl_Position=projectionMatrix*v; }`);
    this.bulles = points(170, `varying float vA; void main(){ vec2 q=gl_PointCoord*2.-1.; float d=length(q); if(d>1.) discard; gl_FragColor=vec4(vec3(.6,.9,1.)*vA*(.35+step(.6,d)*.8),1.); }`,
      `uniform float uT; uniform vec3 uO; varying float vA; void main(){ float d=position.z*1.6, t=uT-d; vec3 p=uO+vec3((position.x-.5)*3.4+sin(uT*3.+position.y*40.)*.15, -7.+t*(3.2+position.y*3.), (fract(position.x*17.3)-.5)*2.6); vA=step(0.,t)*smoothstep(5.,3.,t); vec4 v=modelViewMatrix*vec4(p,1.); gl_PointSize=1.+position.y*4.; gl_Position=projectionMatrix*v; }`);

    const gp = new THREE.ConeGeometry(0.09, 0.4, 4); gp.rotateX(Math.PI / 2); gp.scale(0.5, 1, 1); const cp = new Float32Array(gp.attributes.position.count * 3).fill(0.85); gp.setAttribute('color', new THREE.BufferAttribute(cp, 3));
    const mp = peinture({ brume: 0.05 }); mp.vertexShader = mp.vertexShader.replace('modelMatrix * vec4(position,1.)', 'modelMatrix * instanceMatrix * vec4(position,1.)').replace('mat3(modelMatrix) * normal', 'mat3(modelMatrix) * mat3(instanceMatrix) * normal');
    for (let b = 0; b < 2; b++) { const m = new THREE.InstancedMesh(gp, mp, 26); m.frustumCulled = false; this.bancs.push(m); this.groupe.add(m); if (b) this.decor.push(m); }
  }
  private teinte = new THREE.Color();
  /** L'eau derrière le globe choisi prend sa lumière : sa silhouette se détache, et l'œil sait où aller. */
  eclairer(lueur: string, angle: number, part: number) {
    const u = this.dome.uniforms; u.uLueur.value.lerp(this.teinte.set(lueur).lerp(EAU_CLAIRE, 0.55), part);
    u.uVers.value.set(Math.sin(angle), 0.02, -Math.cos(angle)).normalize();
  }
  souffler(o: THREE.Vector3, t: number) { this.bulles.uniforms.uO.value.copy(o); this.tBulles = t; }
  animer(t: number, dt: number, cap: number) {
    this.dome.uniforms.uT.value = this.rais.uniforms.uT.value = this.poudre.uniforms.uT.value = t;
    this.bulles.uniforms.uT.value = t - this.tBulles;
    const o = new THREE.Object3D();
    this.bancs.forEach((m, b) => { for (let i = 0; i < 26; i++) { const s = b ? -1 : 1, a = s * t * (0.07 + b * 0.02) + i * 0.035 + b * 2.4, d = 12.5 + b * 5 + Math.sin(i * 2.3) * 0.9; o.position.set(Math.sin(a) * d, 1.4 + b * 1.8 + Math.sin(i * 5.1) * 0.7 + Math.sin(t * 0.6 + i) * 0.15, -Math.cos(a) * d); o.rotation.set(0, -a + (s * Math.PI) / 2 + Math.sin(t * 6 + i) * 0.18, 0); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } m.instanceMatrix.needsUpdate = true; });
    // Elle suit le regard avec beaucoup de retard, et cille rarement.
    const u = this.pere.material.uniforms, a = this.pere.userData.a ?? cap; this.pere.userData.a = a + (cap - a) * Math.min(1, dt * 0.12);
    const p = a - 0.13; this.pere.position.set(Math.sin(p) * 62, 1 + Math.sin(t * 0.1), -Math.cos(p) * 62); this.pere.rotation.y = -p;
    u.uT.value = t; u.uP.value += (this.presence - u.uP.value) * Math.min(1, dt * 0.4); u.uX.value = Math.max(-1, Math.min(1, (cap - a) * 3));
    const cil = Math.min(1, Math.abs(((t * 0.09) % 1) - 0.5) * 30); u.uO.value += (this.oeil * cil - u.uO.value) * Math.min(1, dt * 2.5);
  }
}
