/**
 * La vie du village : habitants, bêtes, gestes. Les corps sont dans vallee.glb, qui fait quoi est dans reglages-vallee.ts.
 * Un seul maillage instancié par silhouette ; les membres bougent dans le shader, le processeur ne déplace que ceux qui marchent.
 */
import * as T from 'three';
import {RANG as R} from './rampes.ts';
import {BETES, GESTE, HABITANTS, OUTIL, type Corps, type Habitant} from './reglages-vallee.ts';
import {axe, solVallee} from './relief-vallee.ts';

/** b.y = numéro du membre × 16, b.z = hauteur du pivot / 2,5. */
const MEMBRES = /* glsl */`
  attribute vec4 _bake; attribute float _layer; uniform float uTemps;
  mat2 tour(float a){ float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
  /** Rotation autour de l'axe droite-gauche : angle positif = vers l'avant pour ce qui pend. */
  void plie(inout vec3 p, inout vec3 n, float y, float z, float a){ mat2 m = tour(a); p.yz = m * (p.yz - vec2(y, z)) + vec2(y, z); n.yz = m * n.yz; }
  void tourne(inout vec3 p, inout vec3 n, float a){ mat2 m = tour(-a); p.xz = m * p.xz; n.xz = m * n.xz; }`;
const GESTES = /* glsl */`
  attribute vec4 aG; attribute vec4 aC;
  /** aG : geste, phase, outil, regard. */
  void anime(inout vec3 p, inout vec3 n){ float id = floor(_bake.y * 255.0 / 16.0 + .5), pv = _bake.z * 2.5, g = aG.x, t = uTemps + aG.y * 7.0;
    if (id > 5.5 && abs(id - aG.z) > .5) { p = vec3(0.0); return; }
    bool jambe = id > .5 && id < 2.5, gauche = id > 2.5 && id < 3.5, droit = (id > 3.5 && id < 4.5) || id > 5.5, tete = id > 4.5 && id < 5.5; float s = id < 1.5 ? -1.0 : 1.0;
    float bg = .05, bd = .05, buste = 0.0, jb = 0.0, haut = 0.0, tor = 0.0, hoche = sin(t * .9) * .05;
    if (g < .5) { float parle = smoothstep(.1, .7, sin(t * .55)); bd = aG.z > .5 ? .25 : .15 + parle * (.7 + .25 * sin(t * 4.0)); bg = .12 + (1.0 - parle) * .25 * (1.0 + sin(t * 1.7)); haut = sin(t * 1.6) * .006; hoche += parle * sin(t * 5.0) * .06; }
    else if (g < 1.5) { float b = sin(t * 2.3); tor = b * .38; bg = .55 + b * .12; bd = .42 - b * .12; buste = -.16; hoche = -.12; }
    else if (g < 2.5) { float u = fract(t * .36), leve = smoothstep(.05, .5, u) * (1.0 - smoothstep(.56, .64, u)); bd = .55 + leve * 1.95; bg = bd; buste = -.38 + leve * .5; hoche = .1; haut = -.03 * (1.0 - leve); }
    else if (g < 3.5) { float b = sin(t * 5.2); jb = b * .5; bg = b * .4; bd = aG.z > .5 ? .3 : -b * .4; haut = abs(cos(t * 5.2)) * .035; tor = b * .06; }
    else if (g < 4.5) { bg = .75; bd = aG.z > .5 ? .85 + sin(t * .7) * .04 : .75; buste = .06; hoche += sin(t * .35) * .05; }
    else if (g < 5.5) { float u = fract(t * .3), leve = smoothstep(.0, .45, u) * (1.0 - smoothstep(.5, .6, u)); bd = .35 + leve * 1.35; bg = bd; buste = -.62 + leve * .42; hoche = .2; }
    else if (g < 6.5) { float b = sin(t * 11.0); jb = b * .95; bg = b * .9 + .3; bd = -b * .9 + .3; haut = abs(cos(t * 11.0)) * .09; buste = -.14; }
    else { float b = sin(t * 1.1); bg = 2.0 + b * .25; bd = 2.0 - b * .25; hoche = .2; haut = max(0.0, b) * .02; }
    if (tete) { plie(p, n, pv, 0.0, hoche); tourne(p, n, clamp(aG.w, -1.1, 1.1)); }
    if (gauche) plie(p, n, pv, 0.0, bg); if (droit) plie(p, n, pv, 0.0, bd);
    if (jambe) plie(p, n, pv, 0.0, jb * s);
    // la robe suit les jambes sans qu'on ait à la simuler
    if (id < .5 && p.y < .8) p.z += -abs(jb) * .16 * (.8 - p.y) * sign(p.z) * -1.0 + sin(t * 1.3 + p.x * 6.0) * .012 * (.8 - p.y);
    if (g > 3.5 && g < 4.5 && (jambe || (id < .5 && p.y < .8))) { float q = max(0.0, .84 - p.y), k = min(q, .34), w = smoothstep(.3, .4, q); p.y = mix(.84 - p.z * .75 * smoothstep(0.0, .12, q), .84 - (q - .34) , w) ; p.z = -k + p.z * mix(.25, .8, w); n = normalize(mix(vec3(n.x, -n.z, n.y), n, w)); }
    float m = id < .5 ? smoothstep(.72, 1.0, p.y) : jambe ? 0.0 : 1.0; plie(p, n, .84, 0.0, buste * m); tourne(p, n, tor * m); p.y += haut; }`;
const BESTIAIRE = /* glsl */`
  attribute vec4 aG; const vec4 aC = vec4(0.0);
  /** aG : espèce, phase, marche 0→1, tête baissée 0→1. */
  void anime(inout vec3 p, inout vec3 n){ float id = floor(_bake.y * 255.0 / 16.0 + .5), e = floor(id / 4.0), k = id - e * 4.0, pv = _bake.z * 2.5, t = uTemps + aG.y * 5.0; if (abs(e - aG.x) > .5) { p = vec3(0.0); return; }
    float v = e < .5 ? 6.0 : 16.0; if (k > .5 && k < 2.5) p.z += sin(t * v) * (k < 1.5 ? 1.0 : -1.0) * aG.z * (pv - p.y) * .55;
    if (k > 2.5) { if (e < .5) plie(p, n, pv, -.3, -aG.w * .75 + sin(t * 3.0) * .05 * aG.w); else if (e < 1.5) plie(p, n, pv, -.05, -aG.w * (1.2 + .5 * step(.4, sin(t * 7.0)))); else { tourne(p, n, sin(t * .4) * .35); } }
    if (e > 2.5 && k < .5 && p.y < .02) p.x += sin(t * 1.4) * .06 * -p.y * 4.0;
    if (e > 1.5) p.y *= 1.0 + sin(t * 1.8) * .025; }`;
const CORPS = (f: string) => `${MEMBRES}\n${f}\nvarying vec4 vB; varying float vR; void main(){ vec3 p = position, n = normal; anime(p, n); vec4 w = instanceMatrix * vec4(p, 1.0); vW = w.xyz; vN = normalize(mat3(instanceMatrix) * n); vB = _bake; vR = _layer > 101.5 ? aC.z : _layer > 100.5 ? aC.y : _layer > 99.5 ? aC.x : _layer; gl_Position = projectionMatrix * viewMatrix * w;`;
const FRAG = (fin: string) => /* glsl */`varying vec4 vB; varying float vR; void main(){ float r = floor(vR + .5), ao = vB.x * vB.x, t = vB.w * 2.0; vec3 n = normalize(vN);
  float i = (.2 + max(dot(n, uSoleil), 0.0) * .62 * getShadowMask() * (1.0 - nuees(vW) * .5) + (n.y * .5 + .5) * .16) * (.5 + .5 * ao) + (t - .95) * .3; if (r == ${R.peau}.0) i = i * .8 + .16; vec3 c = rampe(r, i); c = plans(c, i, vW); c = torche(c, r, i, vW, n); ${fin} }`;
const OMBRE = (f: string) => `${MEMBRES}\n${f}\nvoid main(){ vec3 p = position, n = normal; anime(p, n); gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(p, 1.0); }`;

export type Present = {def: Habitant; x: number; y: number; z: number; tetiere: number};
export type Vie = {group: T.Group; habitants: Present[]; update: (t: number, dt: number, cam: T.Vector3) => void; dispose: () => void};
type Peint = (v: string, f: string, x?: T.ShaderMaterialParameters) => T.ShaderMaterial;
const hasard = (a: number, b: number) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const TAILLE: Record<Corps, number> = {femme: 1, homme: 1.05, ancien: .95, enfant: .68};

export function creerVie(modeles: Record<string, T.Mesh>, peint: Peint, U: Record<string, T.IUniform>, o: {ombreV: string; fin: string; ombre: boolean}): Vie {
  const group = new T.Group(); group.name = 'vie'; const dep: {dispose: () => void}[] = [], M = new T.Matrix4(), q = new T.Quaternion(), p = new T.Vector3(), e = new T.Vector3(), Y = new T.Vector3(0, 1, 0);
  const fabrique = (nom: string, n: number, mat: T.ShaderMaterial, prof: T.ShaderMaterial, couleurs?: Float32Array) => { const g = modeles[nom].geometry, G = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); G.setUsage(T.DynamicDrawUsage); g.setAttribute('aG', G); if (couleurs) g.setAttribute('aC', new T.InstancedBufferAttribute(couleurs, 4));
    const m = new T.InstancedMesh(g, mat, n); m.name = nom; m.frustumCulled = false; m.receiveShadow = true; m.castShadow = o.ombre; m.customDepthMaterial = prof; m.instanceMatrix.setUsage(T.DynamicDrawUsage); group.add(m); dep.push(m); return {m, G}; };
  const paire = (f: string) => { const mat = peint(CORPS(f) + o.ombreV + '}', FRAG(o.fin)), prof = new T.ShaderMaterial({uniforms: U, vertexShader: OMBRE(f), fragmentShader: '#include <common>\n#include <packing>\nvoid main(){ gl_FragColor = packDepthToRGBA(gl_FragCoord.z); }'}); dep.push(prof); return [mat, prof] as const; };

  const [mp, pp] = paire(GESTES), habitants: Present[] = [], suivi: (() => void)[] = []; let t = 0, dt = 0; const cam = new T.Vector3();
  for (const corps of ['femme', 'homme', 'ancien', 'enfant'] as Corps[]) { const L = HABITANTS.filter(h => h.corps === corps); if (!L.length) continue;
    const C = new Float32Array(L.length * 4); L.forEach((h, i) => C.set([R[h.habit], R[h.second], R[h.cheveux], 0], i * 4)); const {m, G} = fabrique('personne-' + corps, L.length, mp, pp, C);
    L.forEach((h, i) => { const ph = hasard(i + 3, h.z), S = TAILLE[corps] * (.96 + ph * .08), P: Present = {def: h, x: axe(h.z) + h.x, y: 0, z: h.z, tetiere: S * (h.geste === 'assis' ? 1.45 : 1.95)}; habitants.push(P); let cap = h.cap, d = ph * 30, regard = 0; G.setXYZW(i, GESTE[h.geste], ph, OUTIL[h.outil ?? 'rien'], 0);
      const poser = () => { P.y = solVallee(P.x, P.z) + (h.hauteur ?? 0); m.setMatrixAt(i, M.compose(p.set(P.x, P.y, P.z), q.setFromAxisAngle(Y, cap), e.setScalar(S))); }; poser();
      suivi.push(() => { const dx = cam.x - P.x, dz = cam.z - P.z, D = Math.hypot(dx, dz); if (D > 70) return; let geste: number = GESTE[h.geste];
        if (h.vers !== undefined) { if (D < 1.7) geste = GESTE.debout; else { d += dt * 1.15; const L = Math.abs(h.vers - h.z), u = d % (2 * L), va = u < L, s = Math.sign(h.vers - h.z), z = va ? h.z + s * u : h.vers - s * (u - L), pas = va ? s : -s, cx = axe(z) + h.x; P.x = cx; P.z = z; const c = Math.atan2(-(axe(z + pas * .5) - axe(z)), -pas * .5); cap += Math.atan2(Math.sin(c - cap), Math.cos(c - cap)) * Math.min(1, dt * 4); } }
        else if (h.ronde) { const a = h.cap + t * 1.45; P.x = axe(h.z) + h.x + Math.cos(a) * h.ronde; P.z = h.z + Math.sin(a) * h.ronde; cap = Math.PI - a; }
        const vu = D < 5 && h.geste !== 'course' ? Math.atan2(-dx, -dz) - cap : 0, v = Math.atan2(Math.sin(vu), Math.cos(vu)); regard += ((Math.abs(v) < 2 ? v : 0) - regard) * Math.min(1, dt * 5); G.setX(i, geste); G.setW(i, regard); G.needsUpdate = true;
        if (h.vers !== undefined || h.ronde) { poser(); m.instanceMatrix.needsUpdate = true; } }); }); }

  // deux troupeaux : les moutons d'un côté, les petites bêtes de l'autre, pour ne pas envoyer les quatre silhouettes à chaque bête
  const [mb, pb] = paire(BESTIAIRE), ESP = {mouton: 0, poule: 1, chien: 2, chat: 3}, gb = modeles.betes.geometry, place = new Map<number, {t: ReturnType<typeof fabrique>; j: number}>(), troupes = [true, false].map(mouton => {
    const g = gb.clone(), bk = gb.attributes._bake, I = gb.index!.array, idx: number[] = []; for (let i = 0; i < I.length; i += 3) if ((Math.floor(Math.round(bk.getY(I[i]) * 255 / 16) / 4) === 0) === mouton) idx.push(I[i], I[i + 1], I[i + 2]); g.setIndex(idx); dep.push(g); const nom = mouton ? 'moutons' : 'betes'; modeles[nom] = new T.Mesh(g);
    const L = BETES.map((_, i) => i).filter(i => (BETES[i].espece === 'mouton') === mouton), t = fabrique(nom, L.length, mb, pb); L.forEach((i, j) => place.set(i, {t, j})); return t; });
  const bete = (i: number) => { const b = BETES[i], T0 = b.espece === 'mouton' ? 7 : 2.6, u = t / T0 + i * .37, k = Math.floor(u), f = u - k, part = b.espece === 'mouton' ? .38 : .3, av = Math.min(1, f / part), s = av * av * (3 - 2 * av), pt = (j: number) => { const a = hasard(i, j) * 6.283, r = b.r * Math.sqrt(hasard(j, i + 9)); return [Math.cos(a) * r, Math.sin(a) * r]; }, [ax, az] = pt(k), [bx, bz] = pt(k + 1), x = axe(b.z) + b.x + ax + (bx - ax) * s, z = b.z + az + (bz - az) * s, marche = b.r && f < part ? Math.sin(av * Math.PI) : 0, cap = b.r ? Math.atan2(-(bx - ax), -(bz - az)) : b.espece === 'chat' ? .9 : -.8;
    const {t: B, j} = place.get(i)!; B.m.setMatrixAt(j, M.compose(p.set(x, solVallee(x, z) + (b.hauteur ?? 0), z), q.setFromAxisAngle(Y, cap), e.setScalar(.92 + hasard(i, 2) * .2))); B.G.setXYZW(j, ESP[b.espece], hasard(i, 5), marche, marche ? 0 : Math.min(1, (f - part) * 5) * Math.min(1, (1 - f) * 6)); };
  BETES.forEach((_, i) => bete(i)); for (const B of troupes) { B.m.computeBoundingSphere(); B.m.boundingSphere!.radius += 5; B.m.frustumCulled = true; }
  return {group, habitants, update(T1, d, c) { t = T1; dt = d; cam.copy(c); const pres = c.z < -40; group.visible = pres; if (!pres) return; for (const f of suivi) f(); BETES.forEach((_, i) => bete(i)); for (const B of troupes) { B.m.instanceMatrix.needsUpdate = true; B.G.needsUpdate = true; } }, dispose() { for (const x of dep) x.dispose(); }};
}
