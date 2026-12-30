/**
 * Le seuil de Valbrume : 40 m jouables, route, porte et clocher. Module Three.js isolé (three r180, aucune autre dépendance).
 * Il ne lit ni n'écrit aucune sauvegarde, ne capte aucune commande et ne déplace aucune collision.
 *
 *   const seuil = await creerSeuil(renderer, {qualite: 'equilibre'});
 *   scene.add(seuil.group); scene.background = null; scene.fog = seuil.brume;
 *   // à chaque image : seuil.update(dt, camera)
 */
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {AMBIANCE as A, QUALITE, type Qualite} from './ambiance.ts';
import {trancherInstances} from './tranches.ts';
import {BRUME_GLSL, creerTextures, materiau, uniformes, type Matieres, type Uniformes} from './matiere.ts';
import {BOITES, chemin, sol} from './terrain.ts';

export type OptionsSeuil = {
  qualite?: Qualite;
  /** Adresse ou contenu de seuil-decor.glb. Par défaut, à côté de ce fichier : la version « leger » en fluide et équilibré. */
  decor?: string | ArrayBuffer;
  /** false si le jeu affiche déjà son propre feu au Sanctuaire du seuil (0, -35). */
  foyer?: boolean;
  /** Relief du jeu, pour poser l'herbe. Par défaut : copie de ground('valley'). */
  sol?: (x: number, z: number) => number;
  /** false pour garder le ciel et les lumières du jeu. */
  ciel?: boolean; lumieres?: boolean;
};
export type Seuil = {
  group: T.Group; uniformes: Uniformes; matieres: Matieres; env: T.Texture; astre: T.DirectionalLight; brume: T.FogExp2;
  update: (dt: number, camera: T.Camera) => void;
  /** 0 fermée → 1 levée. Le jeu garde la main sur la collision de la herse. */
  ouvrirPorte: (u: number) => void;
  /** Fait sonner le glas : la cloche balance et les flammes jurées forcissent quelques secondes. */
  glas: () => void;
  dispose: () => void;
};
const alea = (s: number) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/* ------------------------------------------------------------------ ciel peint (une texture, un appel) */
function creerCiel(U: Uniformes) {
  const g = new T.SphereGeometry(390, 40, 20), c = (h: string) => ({value: new T.Color(h)});
  const m = new T.ShaderMaterial({side: T.BackSide, depthWrite: false, fog: false, uniforms: {uAstre: U.uAstre, uTemps: U.uTemps, z: c(A.ciel.zenith), h: c(A.ciel.haut), m: c(A.ciel.milieu), o: c(A.ciel.horizon), l: c(A.ciel.halo), bruit: {value: textureNuages()}},
    vertexShader: 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }',
    fragmentShader: /* glsl */`uniform vec3 uAstre, z, h, m, o, l; uniform float uTemps; uniform sampler2D bruit; varying vec3 d;
      void main(){ vec3 k = normalize(d); float y = k.y, s = max(dot(k, uAstre), 0.0);
        vec3 c = mix(o, m, smoothstep(-.02, .2, y)); c = mix(c, h, smoothstep(.14, .48, y)); c = mix(c, z, smoothstep(.42, .95, y));
        c += l * (pow(s, 5.0) * .13 + pow(s, 40.0) * .42);
        // deux nappes de nuages : bandes étirées, liseré clair côté astre
        vec2 p = k.xz / (max(y, 0.0) + .16); float n1 = texture2D(bruit, p * .055 + vec2(uTemps * .0012, 0.0)).r, n2 = texture2D(bruit, p * vec2(.12, .15) + vec2(-uTemps * .002, .3)).r;
        float n = n1 * .68 + n2 * .32, dens = smoothstep(.47, .72, n) * smoothstep(-.02, .12, y), bord = smoothstep(.45, .55, n) * (1.0 - smoothstep(.55, .72, n));
        vec3 nu = mix(h * .62, m * .95, smoothstep(.0, .5, 1.0 - y)) ; nu = mix(nu, l, pow(s, 6.0) * .35); c = mix(c, nu, dens * .82); c += l * bord * (.05 + .5 * pow(s, 8.0));
        // l'astre : disque pâle cerné d'un anneau, brisé lui aussi
        float a = acos(min(1.0, s)); vec3 r = normalize(cross(vec3(0, 1, 0), uAstre)), u2 = cross(uAstre, r); float th = atan(dot(k, u2), dot(k, r));
        c = mix(c, vec3(1.45, 1.5, 1.6), 1.0 - smoothstep(.042, .046, a)); 
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`});
  const s = new T.Mesh(g, m); s.name = 'ciel'; s.renderOrder = -10; s.frustumCulled = false; return s;
}
let nuages: T.DataTexture | null = null;
export function textureNuages() {
  if (nuages) return nuages; const N = 256, d = new Uint8Array(N * N * 4), r = alea(9), base = Array.from({length: 7}, (_, k) => { const p = 4 << k; return {p, v: Float32Array.from({length: p * p}, () => r())}; });
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let t = 0, a = .5, s = 0; for (const {p, v} of base.slice(0, 6)) { const X = x / N * p, Y = y / N * p, i = Math.floor(X), j = Math.floor(Y), f = X - i, g = Y - j, u = f * f * (3 - 2 * f), w = g * g * (3 - 2 * g), q = (m: number, n: number) => v[(n % p) * p + (m % p)]; t += a * (q(i, j) * (1 - u) * (1 - w) + q(i + 1, j) * u * (1 - w) + q(i, j + 1) * (1 - u) * w + q(i + 1, j + 1) * u * w); s += a; a *= .52; }
    const o = (y * N + x) * 4; d[o] = d[o + 1] = d[o + 2] = t / s * 255; d[o + 3] = 255; }
  nuages = new T.DataTexture(d, N, N); nuages.wrapS = nuages.wrapT = T.RepeatWrapping; nuages.magFilter = nuages.minFilter = T.LinearFilter; nuages.needsUpdate = true; return nuages;
}

/* ------------------------------------------------------------------ herbe cendre-olive, instanciée */
function creerHerbe(U: Uniformes, n: number, h: (x: number, z: number) => number, env: T.Texture) {
  // une touffe = 7 brins effilés, courbés ; la variété vient de l'échelle, du biais et de la teinte
  const pos: number[] = [], t: number[] = [], nor: number[] = [], r = alea(31);
  for (let b = 0; b < 7; b++) { const a = b / 7 * 6.28 + r(), R = r() * .16, H = .24 + r() * .3, w = .02 + r() * .014, c = Math.cos(a), s = Math.sin(a), k = .1 + r() * .24, x0 = c * R, z0 = s * R;
    const P = (u: number, e: number) => [x0 + c * k * u * u - s * w * e * (1 - u * .85), H * u, z0 + s * k * u * u + c * w * e * (1 - u * .85)];
    const q = [[0, -1], [0, 1], [.55, 1], [.55, -1]]; for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(...P(q[i][0], q[i][1])); t.push(q[i][0]); nor.push(c * .3, .95, s * .3); } for (const [u, e] of [[.55, -1], [.55, 1], [1, 0]]) { pos.push(...P(u, e)); t.push(u); nor.push(c * .3, .95, s * .3); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('aT', new T.Float32BufferAttribute(t, 1));
  const m = new T.MeshStandardMaterial({roughness: .95, side: T.DoubleSide, envMap: env, envMapIntensity: .5}); m.fog = false;
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U, {uPied: {value: new T.Color(A.herbe.pied)}, uCorps: {value: new T.Color(A.herbe.corps)}, uPointe: {value: new T.Color(A.herbe.pointe)}});
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aT; uniform float uTemps; varying float vT; varying vec3 vMonde; varying float vAlea;')
      .replace('#include <begin_vertex>', `vec3 transformed = position; vec3 ip = (instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz; vAlea = fract(sin(dot(ip.xz, vec2(12.98, 78.23))) * 43758.5);
        float raf = sin(uTemps * .9 - ip.x * .35 + ip.z * .22) * .5 + .5, v = (raf * raf * .16 + sin(uTemps * 2.3 + vAlea * 6.28) * .025) * aT * aT; transformed.x += v; transformed.z += v * .35; vT = aT;`)
      .replace('#include <project_vertex>', '#include <project_vertex>\nvMonde = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vT; varying vec3 vMonde; varying float vAlea; uniform vec3 uPied, uCorps, uPointe, uChaud; uniform float uFeu; ${BRUME_GLSL}`)
      .replace('#include <map_fragment>', 'diffuseColor.rgb = mix(mix(uPied, uCorps, smoothstep(0.0, .55, vT)), mix(uPointe, uCorps, vAlea * .7), smoothstep(.5, 1.0, vT));')
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);')
      // lumière qui traverse les brins en contre-jour, plus la braise du foyer
      .replace('#include <aomap_fragment>', `{ vec3 k = normalize(vMonde - cameraPosition); float tr = pow(max(dot(k, uAstre), 0.0), 3.0) * vT * vT; reflectedLight.indirectDiffuse *= .35 + .65 * vT; reflectedLight.directDiffuse += diffuseColor.rgb * uBrumeAstre * tr * .9;
        vec3 df = vMonde - vec3(0.0, 3.4, -35.0); reflectedLight.indirectDiffuse += diffuseColor.rgb * uChaud * uFeu * .3 * pow(max(0.0, 1.0 - dot(df, df) / 130.0), 2.0) / (1.0 + dot(df, df) * .2); }`)
      .replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb = seuilBrume(gl_FragColor.rgb, vMonde);\n#include <tonemapping_fragment>'); };
  const I = new T.InstancedMesh(g, m, n), M = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), V = new T.Vector3(), S = new T.Vector3(); let k = 0, essais = 0;
  const amas = (x: number, z: number) => .5 + .5 * Math.sin(x * .55 + Math.sin(z * .4) * 1.7) * Math.cos(z * .47 - x * .2);
  while (k < n && essais++ < n * 14) { const pres = r() < .7, x = (r() - .5) * (pres ? 26 : 62), z = 3 - r() * 50; if (chemin(x, z) > .35 + r() * .3) continue; if (r() > .25 + .75 * amas(x, z)) continue; if (BOITES.some(b => Math.abs(x - b.x) < b.w / 2 + .3 && Math.abs(z - b.z) < b.d / 2 + .3) || (Math.abs(x + 17) < 3.4 && Math.abs(z + 20) < 4.5)) continue;
    const s = (.65 + r() * .75) * (pres ? 1 : 1.35); e.set((r() - .5) * .25, r() * 6.28, (r() - .5) * .25); M.compose(V.set(x, h(x, z) - .02, z), q.setFromEuler(e), S.set(s * (1 + r() * .5), s * (.7 + r() * .7), s * (1 + r() * .5))); I.setMatrixAt(k++, M); }
  I.count = k; I.name = 'herbe'; I.receiveShadow = true; g.dispose(); return trancherInstances(I, 11);
}

/* ------------------------------------------------------------------ brume en cartes, flammes, braises, cendre */
function creerNappes(U: Uniformes, n: number) {
  const g = new T.PlaneGeometry(1, 1), I = new T.InstancedMesh(g, new T.ShaderMaterial({transparent: true, depthWrite: false, uniforms: {uTemps: U.uTemps, uAstre: U.uAstre, uBrume: U.uBrume, uBrumeAstre: U.uBrumeAstre, bruit: {value: textureNuages()}},
    vertexShader: `uniform float uTemps; varying vec2 vU; varying float vK; varying vec3 vMonde; void main(){ vec4 c = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0); vec3 e = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), 0.0); vK = fract(c.x * .137 + c.z * .071);
      vec3 av = c.xyz - cameraPosition; av.y = 0.0; av = normalize(av); vec3 dr = vec3(-av.z, 0.0, av.x); c.x += sin(uTemps * .05 + vK * 40.0) * 2.5; vec3 w = c.xyz + dr * position.x * e.x + vec3(0.0, 1.0, 0.0) * position.y * e.y; vU = uv; vMonde = w; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`,
    fragmentShader: `uniform float uTemps; uniform sampler2D bruit; uniform vec3 uAstre, uBrume, uBrumeAstre; varying vec2 vU; varying float vK; varying vec3 vMonde; void main(){ vec2 p = vU * vec2(.55, .22) + vec2(uTemps * .006 + vK, vK * 3.0); float n = texture2D(bruit, p).r * .6 + texture2D(bruit, p * 2.3 - uTemps * .004).r * .4;
      vec2 b = smoothstep(0.0, .3, vU) * smoothstep(0.0, .45, 1.0 - vU); float d = length(vMonde - cameraPosition), a = smoothstep(.3, .75, n) * b.x * b.y * smoothstep(3.0, 13.0, d); float s = pow(max(dot(normalize(vMonde - cameraPosition), uAstre), 0.0), 4.0);
      gl_FragColor = vec4(mix(uBrume, uBrumeAstre, s), a * .62);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`}), n), M = new T.Matrix4();
  const P = [[1, -38.6, 17, 5.2], [-11, -31, 17, 3], [11, -30, 17, 3.2], [0, -47, 9, 5], [-19, -13, 15, 3], [17, -19, 18, 3.4], [-7, -21, 13, 2], [8, -39, 12, 3], [-26, -36, 22, 6], [25, -35, 22, 6]];
  P.slice(0, n).forEach(([x, z, w, h], i) => I.setMatrixAt(i, M.makeScale(w, h, 1).setPosition(x, sol(x, z) + h * .36, z))); I.count = Math.min(n, P.length); I.name = 'nappes'; I.renderOrder = 5; I.frustumCulled = false; return I;
}
const FEU_V = `attribute vec4 aPos; attribute vec4 aFeu; varying vec2 vU; varying vec4 vF; varying vec3 vMonde; void main(){ vec3 c = (modelMatrix * vec4(aPos.xyz, 1.0)).xyz, av = cameraPosition - c; av.y = 0.0; av = normalize(av); vec3 dr = vec3(av.z, 0.0, -av.x); vec3 w = c + dr * position.x * aPos.w + vec3(0, 1, 0) * (position.y + .5) * aPos.w * 1.7; vU = uv; vF = aFeu; vMonde = w; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`;
/** Flammes en cartes dessinées par le shader. froid=1 : flamme jurée, lente et presque immobile. */
function creerFlammes(U: Uniformes, L: {p: [number, number, number]; t: number; froid: boolean}[]) {
  const q = new T.PlaneGeometry(1, 1), g = new T.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
  g.setAttribute('aPos', new T.InstancedBufferAttribute(new Float32Array(L.flatMap(l => [...l.p, l.t])), 4)); g.setAttribute('aFeu', new T.InstancedBufferAttribute(new Float32Array(L.flatMap((l, i) => [l.froid ? 1 : 0, i * 1.7, 0, 0])), 4)); g.instanceCount = L.length;
  const m = new T.ShaderMaterial({transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: {uTemps: U.uTemps, uJure: U.uJure, uFeu: U.uFeu, bruit: {value: textureNuages()}}, vertexShader: FEU_V,
    fragmentShader: `uniform float uTemps, uJure, uFeu; uniform sampler2D bruit; varying vec2 vU; varying vec4 vF; void main(){ vec2 G = vec2(20.0, 34.0), p = (floor(vU * G) + .5) / G; float v = mix(1.0, .28, vF.x), n = texture2D(bruit, vec2(p.x * .35 + vF.y, p.y * .3 - uTemps * .32 * v)).r - .5, n2 = texture2D(bruit, vec2(p.x * .9 - vF.y, p.y * .7 - uTemps * .6 * v)).r - .5;
      float x = (p.x - .5) * 2.0 + (n * 1.6 + n2 * .7) * p.y * mix(1.0, .6, vF.x), w = mix(.62, .4, vF.x) * pow(1.0 - p.y, .62) * smoothstep(-.06, .16, p.y), f = 1.0 - abs(x) / max(w, .001);
      if (f < 0.0) discard; float e = mix(uFeu, uJure, vF.x); vec3 a = vF.x > .5 ? vec3(.1, .34, .9) : vec3(1.0, .2, .02), b = vF.x > .5 ? vec3(.36, .78, 1.3) : vec3(1.6, .6, .1), c = vF.x > .5 ? vec3(1.0, 1.35, 1.5) : vec3(2.3, 1.65, .75);
      vec3 k = mix(a, b, step(.22, f)); k = mix(k, c, step(.52 + p.y * .4, f)); float al = mix(.92, .7, vF.x); gl_FragColor = vec4(k * e * al, al * .8);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`});
  const me = new T.Mesh(g, m); me.name = 'flammes'; me.frustumCulled = false; me.renderOrder = 6; return me;
}
function creerParticules(U: Uniformes, n: number, foyer: boolean) {
  const g = new T.BufferGeometry(), a = new Float32Array(n * 4), r = alea(77); for (let i = 0; i < n; i++) { a[i * 4] = r(); a[i * 4 + 1] = r(); a[i * 4 + 2] = r(); a[i * 4 + 3] = foyer && i % 3 === 0 ? 1 : 0; }
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aR', new T.BufferAttribute(a, 4));
  const m = new T.ShaderMaterial({transparent: true, depthWrite: false, uniforms: {uTemps: U.uTemps, uH: {value: 900}, uY: {value: sol(0, -35)}},
    vertexShader: `attribute vec4 aR; uniform float uTemps, uH, uY; varying float vB; varying float vA; void main(){ vB = aR.w; vec3 p; if (aR.w > .5) { float u = fract(uTemps * (.12 + aR.x * .14) + aR.y); float t = aR.z * 6.28 + u * 5.0; p = vec3(cos(t) * (.15 + u * .8), uY + .5 + u * 4.2, -35.0 + sin(t) * (.15 + u * .8)); vA = (1.0 - u) * smoothstep(0.0, .08, u); }
      else { vec3 c = cameraPosition, e = vec3(26.0, 9.0, 26.0); p = vec3(aR.x * e.x + sin(uTemps * .3 + aR.y * 40.0) * .6 + uTemps * .25, aR.y * e.y - uTemps * (.18 + aR.z * .2), aR.z * e.z + cos(uTemps * .24 + aR.x * 30.0) * .6); p = mod(p - c + e * .5, e) - e * .5 + c; vA = .55 * smoothstep(1.0, 3.0, distance(p, c)); }
      vec4 v = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * v; gl_PointSize = clamp(uH * (aR.w > .5 ? .022 : .014 + aR.x * .01) / -v.z, 1.5, 4.0); }`,
    fragmentShader: `varying float vB; varying float vA; void main(){ gl_FragColor = vB > .5 ? vec4(vec3(2.4, .95, .25), vA) : vec4(vec3(.62, .66, .74), vA);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`});
  const p = new T.Points(g, m); p.name = 'cendre'; p.frustumCulled = false; p.renderOrder = 7; return p;
}

/* ------------------------------------------------------------------ assemblage */
export async function creerSeuil(renderer: T.WebGLRenderer, o: OptionsSeuil = {}): Promise<Seuil> {
  const Q = QUALITE[o.qualite ?? 'equilibre'], U = uniformes(), tex = creerTextures(Q.texture, Math.min(Q.aniso, renderer.capabilities.getMaxAnisotropy())), group = new T.Group(); group.name = 'seuil-valbrume';
  const src = o.decor ?? (Q.leger ? new URL('./seuil-decor-leger.glb', import.meta.url) : new URL('./seuil-decor.glb', import.meta.url)).href, L = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const gltf = typeof src === 'string' ? await L.loadAsync(src) : await L.parseAsync(src, '');
  // reflets du bronze : le ciel, réduit une fois pour toutes
  const ciel = creerCiel(U), sc = new T.Scene(), dome = ciel.clone(); dome.geometry = ciel.geometry; sc.add(dome); const sousSol = new T.Mesh(new T.CircleGeometry(300, 24).rotateX(-Math.PI / 2).translate(0, -6, 0), new T.MeshBasicMaterial({color: '#2b2c33'})); sc.add(sousSol);
  const pm = new T.PMREMGenerator(renderer), tm = renderer.toneMapping; renderer.toneMapping = T.NoToneMapping; const rt = pm.fromScene(sc, 0, 1, 500); renderer.toneMapping = tm; pm.dispose(); sousSol.geometry.dispose(); (sousSol.material as T.Material).dispose(); const env = rt.texture;
  if (o.ciel !== false) group.add(ciel);
  const mats = {decor: materiau(tex, U, {env}), terrain: materiau(tex, U, {env, terrain: true})}, noeuds: Record<string, T.Object3D> = {};
  for (const n of [...gltf.scene.children]) { noeuds[n.name] = n; n.traverse(x => { if (x instanceof T.Mesh) { (x.material as T.Material).dispose?.(); x.material = n.name === 'terrain' ? mats.terrain : mats.decor; const loin = n.name === 'horizon'; x.castShadow = !loin && n.name !== 'terrain'; x.receiveShadow = !loin; } }); group.add(n); }
  if (o.qualite === 'fluide' && noeuds.bois) noeuds.bois.traverse(x => { x.castShadow = false; });
  const h = o.sol ?? sol; group.add(creerHerbe(U, Q.herbe, h, env), creerNappes(U, Q.brume));
  const feux: {p: [number, number, number]; t: number; froid: boolean}[] = [-3.55, 3.55].map(x => ({p: [x, sol(x, -43.2) + 2.02, -43.2], t: .95, froid: true}));
  if (o.foyer !== false) feux.push({p: [0, h(0, -35) + .12, -35], t: 1.25, froid: false}, {p: [.12, h(0, -35) + .1, -34.86], t: .8, froid: false});
  const BORNES: [number, number, number, number][] = [[-3.4, -12, .05, 1.15], [3.1, -21, -.08, 1], [3.7, -9.5, .1, 1.3], [-3.5, -27.5, .13, 1.05], [-3.75, -39.2, -.05, 1.25], [4.4, -33.6, .22, .9]];
  for (const [x, z, rz, s] of BORNES) feux.push({p: [x - Math.sin(rz) * 1.7 * s, h(x, z) + 1.62 * s, z], t: .24 * s, froid: true});
  group.add(creerFlammes(U, feux), creerParticules(U, Q.braises, o.foyer !== false));

  const astre = new T.DirectionalLight(A.soleil.couleur, A.soleil.force); const dir = new T.Vector3(...A.astre).normalize(); astre.position.copy(dir).multiplyScalar(60).add(new T.Vector3(0, 3, -26)); astre.target.position.set(0, 3, -26);
  if (Q.ombre) { astre.castShadow = true; astre.shadow.mapSize.set(Q.ombre, Q.ombre); Object.assign(astre.shadow.camera, {left: -26, right: 26, top: 30, bottom: -26, near: 5, far: 125}); astre.shadow.bias = -.0006; astre.shadow.normalBias = .05; astre.shadow.radius = 2.5; }
  if (o.lumieres !== false) group.add(astre, astre.target, new T.HemisphereLight(A.hemi.ciel, A.hemi.sol, A.hemi.force));

  const cloche = noeuds.cloche, porte = noeuds.herse, y0 = porte.position.y; let t = 0, glas = 0, ouvert = 0, cible = 0;
  group.traverse(x => { if (x.name !== 'cloche' && x.name !== 'herse' && !x.parent?.name.match(/cloche|herse/)) { x.updateMatrix(); } });
  return {
    group, uniformes: U, matieres: tex, env, astre, brume: new T.FogExp2(A.brume.couleur, A.brume.densite * .8),
    update(dt, cam) {
      t += dt; U.uTemps.value = t; ciel.position.setFromMatrixPosition(cam.matrixWorld);
      U.uFeu.value = .92 + .09 * Math.sin(t * 9.1) * Math.sin(t * 5.3) + .06 * Math.sin(t * 17.7); glas = Math.max(0, glas - dt / 7);
      U.uJure.value = .9 + .1 * Math.sin(t * .8) + glas * 1.1 * (.6 + .4 * Math.sin(t * 2.2));
      cloche.rotation.set(Math.sin(t * .45) * .012, 0, Math.sin(t * 1.75) * (.02 + glas * glas * .34)); // elle bouge sans vent ; elle ne sonne qu'au glas
      ouvert += Math.sign(cible - ouvert) * Math.min(Math.abs(cible - ouvert), dt * .35); porte.position.y = y0 + ouvert * 4.6 + (ouvert > 0 && ouvert < 1 && cible !== ouvert ? Math.sin(t * 40) * .008 : 0);
    },
    ouvrirPorte(u) { cible = u; }, glas() { glas = 1; },
    dispose() { group.removeFromParent(); group.traverse(x => { if (x instanceof T.Mesh || x instanceof T.Points) { x.geometry.dispose(); (x.material as T.Material).dispose(); if (x instanceof T.InstancedMesh) x.dispose(); } }); astre.shadow.dispose(); tex.dispose(); rt.dispose(); mats.decor.dispose(); mats.terrain.dispose(); nuages?.dispose(); nuages = null; },
  };
}
