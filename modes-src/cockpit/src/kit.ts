// Géométrie procédurale à couleurs par facette, et la matière peinte partagée par tout le cockpit.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Hasard reproductible : le décor est le même à chaque ouverture. */
export function hasard(graine: number) {
  let a = graine >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export interface Pose { rx?: number; ry?: number; rz?: number; sx?: number; sy?: number; sz?: number; lueur?: boolean; grain?: number }

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();

export class Kit {
  private mats: THREE.BufferGeometry[] = [];
  private lueurs: THREE.BufferGeometry[] = [];
  private r: () => number;
  /** parFace : une teinte par face de boîte, sans la diagonale des triangles. Pour les grandes pièces vues de près. */
  constructor(graine = 1, private parFace = false) { this.r = hasard(graine); }

  forme(g: THREE.BufferGeometry, x: number, y: number, z: number, couleur: string, p: Pose = {}) {
    const n = g.index ? g.toNonIndexed() : g;
    n.deleteAttribute('uv');
    _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(p.rx ?? 0, p.ry ?? 0, p.rz ?? 0)), _s.set(p.sx ?? 1, p.sy ?? 1, p.sz ?? 1));
    n.applyMatrix4(_m);
    n.computeVertexNormals();
    const nb = n.attributes.position.count, col = new Float32Array(nb * 3), grain = p.grain ?? 0.09;
    const pas = this.parFace && g instanceof THREE.BoxGeometry ? 6 : 3;
    for (let i = 0; i < nb; i += pas) {
      _c.set(couleur).multiplyScalar(1 + (this.r() - 0.5) * 2 * (p.lueur ? 0 : grain));
      for (let k = 0; k < pas; k++) _c.toArray(col, (i + k) * 3);
    }
    n.setAttribute('color', new THREE.BufferAttribute(col, 3));
    (p.lueur ? this.lueurs : this.mats).push(n);
    return this;
  }
  boite(l: number, h: number, d: number, x: number, y: number, z: number, c: string, p?: Pose) { return this.forme(new THREE.BoxGeometry(l, h, d), x, y, z, c, p); }
  /** Boîte posée : y est le bas. */
  bloc(l: number, h: number, d: number, x: number, y: number, z: number, c: string, p?: Pose) { return this.boite(l, h, d, x, y + h / 2, z, c, p); }
  tube(rh: number, rb: number, h: number, x: number, y: number, z: number, c: string, n = 7, p?: Pose) { return this.forme(new THREE.CylinderGeometry(rh, rb, h, n), x, y + h / 2, z, c, p); }
  cone(r: number, h: number, x: number, y: number, z: number, c: string, n = 7, p?: Pose) { return this.forme(new THREE.ConeGeometry(r, h, n), x, y + h / 2, z, c, p); }
  boule(r: number, x: number, y: number, z: number, c: string, d = 1, p?: Pose) { return this.forme(new THREE.IcosahedronGeometry(r, d), x, y, z, c, p); }
  anneau(r: number, e: number, x: number, y: number, z: number, c: string, p?: Pose, seg = 16) { return this.forme(new THREE.TorusGeometry(r, e, 5, seg), x, y, z, c, p); }

  fermer(matiere: THREE.Material, matiereLueur: THREE.Material): THREE.Group {
    const g = new THREE.Group();
    if (this.mats.length) g.add(new THREE.Mesh(mergeGeometries(this.mats), matiere));
    if (this.lueurs.length) g.add(new THREE.Mesh(mergeGeometries(this.lueurs), matiereLueur));
    for (const x of [...this.mats, ...this.lueurs]) x.dispose();
    return g;
  }
}

export const EAU = { fond: '#050b1e', milieu: '#0d2348', surface: '#2a6f93' };

/** Fonction GLSL partagée : couleur de l'eau selon la direction du regard. */
export const GLSL_EAU = /* glsl */ `
  vec3 eau(vec3 d){
    float h = d.y;
    vec3 c = mix(vec3(.020,.040,.115), vec3(.050,.125,.275), smoothstep(-.55,.05,h));
    c = mix(c, vec3(.100,.330,.460), smoothstep(.05,.62,h));
    c += vec3(.12,.03,.16) * smoothstep(.35,.0,abs(h+.12)) * .55;
    return c;
  }`;

/** Le ciel du crépuscule, au-dessus de l'eau. */
export const GLSL_AIR = /* glsl */ `
  vec3 air(vec3 d){
    float h = max(d.y,0.); float o = dot(normalize(d.xz+1e-5), vec2(-.75,-.66))*.5+.5;
    vec3 c = mix(mix(vec3(.86,.44,.44), vec3(1.,.66,.38), o), vec3(.68,.33,.52), smoothstep(0.,.15,h));
    c = mix(c, vec3(.27,.20,.50), smoothstep(.09,.36,h));
    return mix(c, vec3(.065,.08,.25), smoothstep(.28,.80,h));
  }`;

/** Recul de la carte : vue de très haut, la brume et l'horizon s'écartent d'autant. Partagé par toute la surface. */
export const RECUL = { value: 1 };

export interface Peinture { soleil?: THREE.Color; ombre?: THREE.Color; dir?: THREE.Vector3; lampe?: THREE.Vector3; lampeCouleur?: THREE.Color; portee?: number; brume?: number; lisse?: boolean; /** Liseré de lumière sur les bords, pour détacher la silhouette du fond. */ lisere?: THREE.Color; /** À la surface : la brume prend la couleur du ciel, pas celle de l'eau. */ air?: boolean }

/** Matière peinte : une lumière principale en paliers, une ombre colorée, une lampe locale, la brume d'eau. */
export function peinture(o: Peinture = {}): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexColors: true,
    uniforms: {
      uSoleil: { value: o.soleil ?? new THREE.Color('#ffe9c8') },
      uOmbre: { value: o.ombre ?? new THREE.Color('#3a4a86') },
      uDir: { value: (o.dir ?? new THREE.Vector3(-0.5, 0.8, 0.55)).clone().normalize() },
      uLampe: { value: o.lampe ?? new THREE.Vector3() },
      uLampeC: { value: o.lampeCouleur ?? new THREE.Color(0, 0, 0) },
      uPortee: { value: o.portee ?? 0.6 },
      uBrume: { value: o.brume ?? 0.05 },
      uJour: { value: 1 },
      uRecul: o.air ? RECUL : { value: 1 },
      uLisere: { value: o.lisere ?? new THREE.Color(0, 0, 0) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vN, vL, vW, vC, vNl;
      void main(){
        vC = color; vL = position; vNl = normal;
        vN = normalize(mat3(modelMatrix) * normal);
        vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vN, vL, vW, vC, vNl;
      uniform vec3 uSoleil, uOmbre, uDir, uLampe, uLampeC, uLisere; uniform float uPortee, uBrume, uJour, uRecul;
      ${o.air ? GLSL_AIR : GLSL_EAU}
      void main(){
        vec3 n = normalize(vN);
        float nl = clamp(dot(n,uDir)*.6+.4, 0., 1.);
        nl = mix(nl, floor(nl*4.+.5)/4., .65);
        vec3 l = mix(uOmbre, uSoleil, nl);
        vec3 dl = uLampe - vL; float d = length(dl);
        float p = pow(clamp(1. - d/uPortee, 0., 1.), 1.5) * (.55 + .45*clamp(dot(normalize(vNl), dl/max(d,.001)),0.,1.));
        vec3 c = vC * (l + uLampeC * p * 2.2);
        vec3 v = vW - cameraPosition; float z = length(v);
        c += uLisere * pow(1. - abs(dot(n, v/z)), 2.6);
        c = mix(c, ${o.air ? 'air' : 'eau'}(v/z), (1. - exp(-z*uBrume/uRecul)) );
        gl_FragColor = vec4(c*uJour, 1.);
      }`,
  });
}

/** Matière lumineuse : couleur pure. L'alpha à 0 dit au rendu pixel de ne pas la cerner. */
export function lumineux(force = 1, brume = 0): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexColors: true, uniforms: { uForce: { value: force }, uBrume: { value: brume } },
    vertexShader: `varying vec3 vC, vW; void main(){ vC=color; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `varying vec3 vC, vW; uniform float uForce, uBrume; ${GLSL_EAU}
      void main(){ vec3 c = vC*uForce, v = vW-cameraPosition; float z = length(v); gl_FragColor = vec4(mix(c, eau(v/z), 1.-exp(-z*uBrume)), 0.); }`,
  });
}

/** Halo additif rond, toujours face caméra. */
export function halo(couleur: string, taille: number, force = 0.6): THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uC: { value: new THREE.Color(couleur) }, uF: { value: force }, uT: { value: taille } },
    vertexShader: `uniform float uT; varying vec2 vU; void main(){ vU = uv*2.-1.; vec4 p = modelViewMatrix*vec4(0.,0.,0.,1.); p.xy += position.xy*uT; gl_Position = projectionMatrix*p; }`,
    fragmentShader: `uniform vec3 uC; uniform float uF; varying vec2 vU; void main(){ float d = 1.-clamp(length(vU),0.,1.); gl_FragColor = vec4(uC*d*d*uF, 1.); }`,
  }));
  m.frustumCulled = false;
  return m;
}
