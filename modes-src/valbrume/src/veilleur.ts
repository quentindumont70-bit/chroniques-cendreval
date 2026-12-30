/**
 * Le Veilleur déchu du seuil. Un maillage à squelette (≤ 4 poids) + un maillage lumineux : 2 appels de rendu.
 *
 * Deux façons de s'en servir :
 *  A. AUTONOME : creerVeilleur(seuil).piloter({...}) avec ses propres animations ;
 *  B. SUR LE RIG DU JEU : creerVeilleur(seuil, {os: ennemi.joints, racine: ennemi.root}). Le maillage suit les os existants
 *     (hips, spine, chest… grip). Les clips, durées, hitbox et PV du jeu ne changent pas ; seule l'étoffe est simulée ici.
 */
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {AMBIANCE as A} from './ambiance.ts';
import {materiau, type Matieres, type Uniformes} from './matiere.ts';
import {CHAINES, OS} from './squelette.ts';

type V3 = [number, number, number];
/** Angles d'Euler par os (absolus) ; $y/$z décalent le bassin ; $g fait coulisser la hampe ; $m = 0–1, main gauche sur la hampe ; $h = où elle se pose. */
type Pose = Record<string, V3 | number>;
type Cle = [u: number, p: Pose, e?: 'lin' | 'in' | 'out' | 'io' | 'snap'];
export type Clip = {dur: number; boucle?: boolean; cles: Cle[]; lueur?: (u: number) => number; suite?: string};
const E = {lin: (u: number) => u, in: (u: number) => u * u * u, out: (u: number) => 1 - (1 - u) ** 3, io: (u: number) => u < .5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2, snap: (u: number) => 1 - (1 - u) ** 6};

const VEILLE: Pose = {$y: -.012, $z: 0, $g: -.3, $m: 0, $h: .55, hips: [0, .16, 0], spine: [-.02, -.05, 0], chest: [-.05, -.08, 0], neck: [.02, 0, 0], head: [-.14, -.06, 0], armR: [.42, 0, -.16], foreR: [.86, 0, 0], handR: [0, 0, .1], grip: [-1.3, 0, .02], armL: [.06, 0, .16], foreL: [.3, 0, 0], handL: [0, 0, 0], legL: [.1, 0, -.05], shinL: [-.1, 0, 0], footL: [0, .2, 0], legR: [-.09, -.1, .07], shinR: [-.06, 0, 0], footR: [.12, 0, 0]};
const GENOU: Pose = {...VEILLE, $y: -.515, $z: .05, $g: -.05, hips: [-.1, 0, 0], spine: [-.2, 0, 0], chest: [-.2, 0, 0], neck: [-.2, 0, 0], head: [-.38, 0, 0], armR: [.95, 0, -.1], foreR: [.62, 0, 0], grip: [-1.12, 0, 0], armL: [.75, .1, .06], foreL: [.6, 0, 0], legL: [1.62, 0, -.06], shinL: [-1.52, 0, 0], footL: [0, 0, 0], legR: [.12, 0, .05], shinR: [-1.6, 0, 0], footR: [-.5, 0, 0]};
const GARDE: Pose = {...VEILLE, $y: -.1, $z: .04, $g: -.12, $m: 1, hips: [0, -.42, 0], spine: [-.05, .12, 0], chest: [-.04, .2, 0], head: [-.03, .12, 0], armR: [.62, 0, -.5], foreR: [1.35, 0, .3], handR: [0, 0, 0], grip: [-1.05, 0, 1.08], armL: [.8, 0, .2], foreL: [1, 0, 0], legL: [.42, 0, -.1], shinL: [-.42, 0, 0], legR: [-.3, -.3, .12], shinR: [-.34, 0, 0], footR: [.3, 0, 0]};
// Élan : tout le corps se tend vers l'arrière et vers le haut ; la lame passe AU-DESSUS du halo (lisible à 15 m, même en silhouette)
const ELAN: Pose = {...VEILLE, $y: -.02, $z: .16, $g: .05, $m: 1, hips: [.04, -.3, 0], spine: [.14, -.08, -.04], chest: [.18, -.12, 0], neck: [0, .14, 0], head: [-.16, .28, 0], armR: [2.62, 0, -.22], foreR: [.72, 0, 0], handR: [0, 0, 0], grip: [-3.02, 0, .3], armL: [2.3, 0, .1], foreL: [1.1, 0, 0], legL: [.56, 0, -.06], shinL: [-.4, 0, 0], legR: [-.36, -.3, .1], shinR: [-.24, 0, 0], footR: [.3, 0, 0]};
const FRAPPE: Pose = {...VEILLE, $y: -.24, $z: -.52, $g: .05, $m: 1, $h: -.42, hips: [-.06, .1, 0], spine: [-.42, 0, 0], chest: [-.3, .06, 0], neck: [.2, 0, 0], head: [.3, -.1, 0], armR: [1.2, 0, .16], foreR: [.2, 0, 0], handR: [0, 0, 0], grip: [-2.42, 0, .1], armL: [.9, 0, 0], foreL: [.4, 0, 0], legL: [.95, 0, -.05], shinL: [-.92, 0, 0], legR: [-.62, -.1, .08], shinR: [-.34, 0, 0], footR: [.5, 0, 0]};
const pas = (s: number, y: number): Pose => ({...VEILLE, $y: -.03 + y, $g: -.18, hips: [-.03, s * .1, s * .03], spine: [-.05, -s * .07, 0], chest: [-.04, -s * .1, -s * .02], armR: [.4 + s * .07, 0, -.16], foreR: [.8, 0, 0], armL: [-s * .34, 0, .16], foreL: [.34 + Math.max(0, -s) * .2, 0, 0], legL: [s * .42 + .04, 0, -.03], shinL: [-.1 - Math.max(0, -s) * .34, 0, 0], footL: [s > 0 ? .1 : -.24, 0, 0], legR: [-s * .42 + .04, 0, .03], shinR: [-.1 - Math.max(0, s) * .34, 0, 0], footR: [s < 0 ? .1 : -.24, 0, 0]});
const mi = (av: 'L' | 'R', y: number): Pose => { const p = pas(0, y), ar = av === 'L' ? 'R' : 'L'; p['leg' + ar] = [.4, 0, 0]; p['shin' + ar] = [-.86, 0, 0]; p['leg' + av] = [.02, 0, 0]; p['shin' + av] = [-.05, 0, 0]; return p; };
export const CLIPS: Record<string, Clip> = {
  dort: {dur: 5, boucle: true, cles: [[0, GENOU], [.5, {...GENOU, chest: [-.225, 0, 0], $y: -.52}]], lueur: u => .1 + .1 * Math.sin(u * 6.283)},
  lever: {dur: 2.6, cles: [[0, GENOU], [.2, {...GENOU, head: [.12, 0, 0], neck: [.05, 0, 0]}, 'out'], [.42, {...GENOU, head: [.05, 0, 0], neck: [0, 0, 0], spine: [-.34, 0, 0], $z: -.02}, 'io'], [.82, {...VEILLE, $y: -.08, spine: [-.16, 0, 0], legL: [.34, 0, -.05], shinL: [-.36, 0, 0]}, 'io'], [1, VEILLE, 'out']], lueur: u => u < .2 ? u * 4 : .8 * (1 - u), suite: 'veille'},
  veille: {dur: 4.2, boucle: true, cles: [[0, VEILLE], [.5, {...VEILLE, chest: [-.015, -.08, 0], head: [-.12, .1, 0], armL: [.08, 0, .19], $y: 0}]]},
  marche: {dur: 1.24, boucle: true, cles: [[0, pas(1, -.03)], [.25, mi('L', .015)], [.5, pas(-1, -.03)], [.75, mi('R', .015)]]},
  garde: {dur: 1.9, boucle: true, cles: [[0, GARDE], [.5, {...GARDE, $y: -.115, chest: [-.02, .2, 0]}]]},
  elan: {dur: .9, cles: [[0, VEILLE], [.22, {...VEILLE, $m: .4, $y: -.09, spine: [-.12, .1, 0], armR: [.6, 0, -.3], foreR: [1.1, 0, 0]}, 'out'], [.66, ELAN, 'out'], [1, {...ELAN, spine: [.19, -.22, -.05], armR: [2.7, 0, -.43]}, 'lin']], lueur: u => u < .62 ? u / .62 : 1 + (u - .62) / .38},
  frappe: {dur: .2, cles: [[0, ELAN], [1, FRAPPE, 'snap']], lueur: () => .9, suite: 'reprise'},
  reprise: {dur: .95, cles: [[0, FRAPPE], [.42, {...FRAPPE, $y: -.25, spine: [-.45, .16, 0]}, 'lin'], [1, VEILLE, 'io']], lueur: u => Math.max(0, .6 - u * 1.4), suite: 'veille'},
  chancele: {dur: .8, cles: [[0, VEILLE], [.2, {...VEILLE, $z: .28, $y: -.07, hips: [.08, .1, 0], spine: [.3, 0, .12], chest: [.2, .24, 0], head: [.3, 0, .16], armL: [.7, 0, .7], foreL: [.7, 0, 0], armR: [.1, 0, -.5], legL: [.42, 0, 0], shinL: [-.42, 0, 0], legR: [-.3, 0, 0]}, 'snap'], [.5, {...VEILLE, $z: .3, $y: -.12, spine: [-.14, 0, .05], legL: [.3, 0, 0], shinL: [-.5, 0, 0], legR: [.1, 0, 0], shinR: [-.42, 0, 0]}, 'io'], [1, VEILLE, 'io']], suite: 'veille'},
  mort: {dur: 2.4, cles: [[0, VEILLE], [.12, {...VEILLE, spine: [.24, 0, 0], head: [.4, 0, 0], $z: .1}, 'snap'], [.42, {...GENOU, $m: 0, spine: [-.05, 0, 0], head: [.1, 0, 0]}, 'in'], [.6, GENOU, 'io'], [1, {...GENOU, head: [-.62, 0, .1], spine: [-.36, 0, 0], chest: [-.3, 0, 0], armL: [.1, 0, .1], foreL: [.2, 0, 0]}, 'io']], lueur: u => Math.max(0, .5 - u)},
};
export type EtatVeilleur = {dt: number; dort?: boolean; bouge: boolean; garde?: boolean; /** secondes avant l'impact */ elan: number; /** > 0 pendant la frappe */ frappe: number; chancele?: boolean; mort?: boolean};
export type Veilleur = {
  racine: T.Object3D; os: Record<string, T.Object3D>; corps: T.SkinnedMesh; clip: string; hauteur: number;
  jouer: (clip: string, fondu?: number, relance?: boolean) => void;
  /** Mode autonome : choisit le clip d'après l'état du combat. La pose d'impact tombe pile quand elan arrive à 0. */
  piloter: (e: EtatVeilleur) => void;
  /** Mode B : à appeler après l'animation du jeu. lueur 0 repos → 1 arme → 2 impact. */
  suivre: (dt: number, lueur?: number) => void;
  /** Éclair de coup reçu (0–1), puis combustion en cendre (0 intact → 1 disparu). */
  avancer: (dt: number) => void; eclair: (v?: number) => void; cendre: (u: number) => void; dispose: () => void;
};
type Contexte = {uniformes: Uniformes; matieres: Matieres; env: T.Texture};

export async function creerVeilleur(ctx: Contexte, o: {modele?: string | ArrayBuffer; os?: Record<string, T.Object3D>; racine?: T.Object3D} = {}): Promise<Veilleur> {
  const src = o.modele ?? new URL('./veilleur.glb', import.meta.url).href, L = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), gltf = typeof src === 'string' ? await L.loadAsync(src) : await L.parseAsync(src, '');
  const racine = o.racine ?? new T.Group(); if (!o.racine) racine.name = 'veilleur-dechu';
  const M = OS.map(([, , x, y, z, rx]) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx ?? 0, 0, 0)), new T.Vector3(1, 1, 1))), idx = Object.fromEntries(OS.map((b, i) => [b[0], i])), crees: T.Object3D[] = [];
  const os: Record<string, T.Object3D> = {}, repos: Record<string, T.Vector3> = {};
  for (const [n, p] of OS) {
    let b = o.os?.[n]; if (!b) { if (o.os && !/^(pan|tab)/.test(n)) throw new Error(`Veilleur : l'os « ${n} » manque dans le rig fourni`); b = new T.Bone(); b.name = n; const loc = (p ? M[idx[p]].clone().invert() : new T.Matrix4()).multiply(M[idx[n]]); loc.decompose(b.position, b.quaternion, b.scale); (p ? os[p] : racine).add(b); crees.push(b); }
    os[n] = b; repos[n] = b.position.clone();
  }
  const U = {...ctx.uniformes, uFlash: {value: new T.Color(0, 0, 0)}, uCendre: {value: 0}}, matC = materiau(ctx.matieres, U, {env: ctx.env, perso: true}), matS = new T.MeshBasicMaterial({color: A.signal.repos, fog: false});
  matC.envMapIntensity = 2.4;
  const sq = new T.Skeleton(OS.map(b => os[b[0]] as T.Bone), M.map(m => m.clone().invert())), maille: T.SkinnedMesh[] = [];
  for (const nom of ['veilleur-corps', 'veilleur-signal']) {
    const n = gltf.scene.getObjectByName(nom) as T.Mesh, g = n.geometry; n.updateMatrix(); // la quantification est annulée ici : les poids d'os travaillent en mètres
    const pq = g.attributes.position, p = new Float32Array(pq.count * 3), v = new T.Vector3(); for (let i = 0; i < pq.count; i++) v.fromBufferAttribute(pq, i).applyMatrix4(n.matrix).toArray(p, i * 3); g.setAttribute('position', new T.BufferAttribute(p, 3));
    const m = new T.SkinnedMesh(g, nom === 'veilleur-corps' ? matC : matS); m.name = nom; m.bind(sq, new T.Matrix4()); m.boundingSphere = new T.Sphere(new T.Vector3(0, 1.2, 0), 3.4); // assez large pour la hampe et la chute : hors champ, il n'est plus dessiné
    m.castShadow = m.receiveShadow = nom === 'veilleur-corps'; racine.add(m); maille.push(m);
  }
  /* ——— animation */
  const noms = OS.map(b => b[0]).filter(n => VEILLE[n] !== undefined), can = ['$y', '$z', '$g', '$m', '$h'], cur: Record<string, number[]> = {}, dep: Record<string, number[]> = {}, cib: Record<string, number[]> = {}; for (const n of [...noms, ...can]) { cur[n] = [0, 0, 0]; dep[n] = [0, 0, 0]; cib[n] = [0, 0, 0]; }
  let clip = '', t = 0, fondu = 0, dureeF = 0, lueur = 0, eclair = 0, maxElan = 0, temps = Math.random() * 9;
  const ech = (c: Clip) => { const u = c.boucle ? (t % c.dur) / c.dur : Math.min(1, t / c.dur), K = c.cles; let a = K[K.length - 1], b: Cle = c.boucle ? [1, K[0][1], K[0][2]] : a; for (let i = 0; i < K.length - 1; i++) if (u >= K[i][0] && u <= K[i + 1][0]) { a = K[i]; b = K[i + 1]; break; }
    const f = b[0] > a[0] ? E[b[2] ?? 'io'](Math.min(1, (u - a[0]) / (b[0] - a[0]))) : 1;
    for (const n of noms) { const x = (a[1][n] ?? VEILLE[n]) as V3, y = (b[1][n] ?? VEILLE[n]) as V3; for (let k = 0; k < 3; k++) cib[n][k] = x[k] + (y[k] - x[k]) * f; } for (const n of can) { const x = (a[1][n] as number) ?? 0, y = (b[1][n] as number) ?? 0; cib[n][0] = x + (y - x) * f; } lueur = c.lueur?.(u) ?? 0; };
  const jouer = (n: string, f = .16, re = false) => { if (!CLIPS[n] || (n === clip && !re)) return; for (const k in cur) dep[k] = [...cur[k]]; clip = n; t = 0; fondu = dureeF = f; };
  const q1 = new T.Quaternion(), q2 = new T.Quaternion(), qp = new T.Quaternion(), BAS = new T.Vector3(0, -1, 0), S = new T.Vector3(), H = new T.Vector3(), D = new T.Vector3(), C = new T.Vector3(), P = new T.Vector3();
  /** Main gauche posée sur la hampe (deux os, coude vers le bas et l'extérieur). */
  const ik = (w: number) => { if (w <= .001) return; racine.updateMatrixWorld(true); const a = .3306, b = .335; S.setFromMatrixPosition(os.armL.matrixWorld); H.set(0, cur.$h[0], 0).applyMatrix4(os.grip.matrixWorld); D.subVectors(H, S); const d = Math.min(a + b - .004, Math.max(.12, D.length())); D.normalize(); const e = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a * a - e * e));
    P.set(-.5, -1, .1).transformDirection(racine.matrixWorld); P.addScaledVector(D, -P.dot(D)).normalize(); C.copy(S).addScaledVector(D, e).addScaledVector(P, h); const dir = (o3: T.Object3D, de: T.Vector3, vers: T.Vector3) => { o3.parent!.getWorldQuaternion(qp).invert(); q1.setFromUnitVectors(BAS, vers.clone().sub(de).normalize().applyQuaternion(qp)); o3.quaternion.slerp(q1, w); o3.updateMatrixWorld(true); };
    dir(os.armL, S, C); const main = S.clone().addScaledVector(D, d); dir(os.foreL, C, main); os.grip.getWorldQuaternion(q2); os.handL.parent!.getWorldQuaternion(qp).invert(); };
  /* ——— étoffe : chaînes amorties, l'air et la vitesse les entraînent */
  const etat = CHAINES.map(c => c.map(() => ({x: 0, z: 0, vx: 0, vz: 0}))), av = new T.Vector3(), ap = new T.Vector3(), inv = new T.Quaternion(), qh = new T.Quaternion(), eh = new T.Euler(); let init = false, lacet = 0;
  const etoffe = (dt: number) => { if (dt <= 0) return; dt = Math.min(dt, .05); os.chest.updateWorldMatrix(true, false); ap.setFromMatrixPosition(os.cape.matrixWorld); racine.getWorldQuaternion(inv); eh.setFromQuaternion(inv, 'YXZ'); const ly = eh.y; if (!init) { av.copy(ap); lacet = ly; init = true; } const v = ap.clone().sub(av).divideScalar(dt); if (v.length() > 14) v.set(0, 0, 0); av.copy(ap); const dl = Math.atan2(Math.sin(ly - lacet), Math.cos(ly - lacet)) / dt; lacet = ly; v.applyQuaternion(inv.invert());
    // l'inclinaison du buste ne doit pas entraîner le manteau : il pend à la verticale
    os.cape.getWorldQuaternion(qh); racine.getWorldQuaternion(q1).invert(); qh.premultiply(q1); eh.setFromQuaternion(qh, 'XYZ'); os.hips.getWorldQuaternion(q2).premultiply(q1); const ehz = new T.Euler().setFromQuaternion(q2, 'XYZ');
    CHAINES.forEach((ch, k) => ch.forEach((n, i) => { const e = etat[k][i], tab = k === 3, inc = i ? 0 : -(tab ? ehz.x : eh.x), incz = i ? 0 : -(tab ? ehz.z : eh.z), vent = Math.sin(temps * (1.15 + k * .21) - i * .85 + k * 1.3) * (.03 + i * .012) + Math.sin(temps * .37) * .03;
      const cx = inc + (v.z * (i ? .07 : .2)) + vent - (tab ? 0 : .015) + (tab ? 0 : Math.max(-.35, Math.min(.12, v.y * .12))), cz = incz + Math.max(-.4, Math.min(.4, -v.x * .12 + dl * .05)) + Math.sin(temps * .8 + k + i) * .012, K = 70 - i * 12, Z = 8.5; e.vx += ((Math.max(-1.25, Math.min(tab ? 1.2 : .5, cx)) - e.x) * K - e.vx * Z) * dt; e.vz += ((cz - e.z) * K - e.vz * Z) * dt; e.x += e.vx * dt; e.z += e.vz * dt; os[n].rotation.set(e.x, 0, e.z); })); };
  const cF = new T.Color(A.signal.repos), cA = new T.Color(A.signal.arme), cI = new T.Color(A.signal.impact), c = new T.Color();
  const lumiere = (dt: number, l: number) => { c.copy(cF).lerp(cA, Math.min(1, l * 1.4)); if (l > 1) c.lerp(cI, Math.min(1, l - 1)); matS.color.copy(c).multiplyScalar(1.1 + Math.min(2, l) * 1.7); eclair = Math.max(0, eclair - dt / .15); U.uFlash.value.set(.85, .72, .5).multiplyScalar(eclair * eclair * .28); };
  const V: Veilleur = {
    racine, os, corps: maille[0], hauteur: 2.65, get clip() { return clip; }, jouer,
    piloter(e) {
      const c0 = clip; temps += e.dt;
      if (e.mort) jouer('mort', .1); else if (e.dort) jouer('dort', .3); else if (c0 === 'dort') jouer('lever', .1); else if (e.chancele) { if (c0 !== 'chancele') jouer('chancele', .05); }
      else if (e.elan > 0) { if (c0 !== 'elan') { maxElan = e.elan; jouer('elan', .12, true); } t = (1 - e.elan / Math.max(.01, maxElan)) * CLIPS.elan.dur - e.dt; }
      else if (e.frappe > 0 && c0 !== 'frappe' && c0 !== 'reprise') jouer('frappe', .02, true);
      else if (!['frappe', 'reprise', 'chancele', 'lever'].includes(c0)) jouer(e.bouge ? 'marche' : e.garde ? 'garde' : 'veille', .28);
      V.avancer(e.dt);
    },
    suivre(dt, l = 0) { temps += dt; etoffe(dt); lumiere(dt, l); },
    eclair(v = 1) { eclair = v; },
    cendre(u) { U.uCendre.value = Math.max(0, Math.min(1, u)); maille[0].castShadow = u < .25; maille[0].visible = u < 1; maille[1].visible = u < .3; },
    dispose() { maille.forEach(m => { m.removeFromParent(); m.geometry.dispose(); }); matC.dispose(); matS.dispose(); sq.dispose(); crees.forEach(b => b.removeFromParent()); if (!o.racine) racine.removeFromParent(); },
    avancer(dt: number) { t += dt; const k = CLIPS[clip]; if (!k) return; if (!k.boucle && t >= k.dur && k.suite) { jouer(k.suite, .18); return V.avancer(0); } ech(k); const f = dureeF > 0 ? E.io(1 - Math.max(0, fondu -= dt) / dureeF) : 1;
      for (const n in cur) for (let i = 0; i < 3; i++) cur[n][i] = dep[n][i] + (cib[n][i] - dep[n][i]) * f;
      for (const n of noms) os[n].rotation.set(cur[n][0], cur[n][1], cur[n][2]); os.hips.position.set(repos.hips.x, repos.hips.y + cur.$y[0], repos.hips.z + cur.$z[0]); os.grip.position.copy(repos.grip); os.grip.position.add(P.set(0, -cur.$g[0], 0).applyEuler(os.grip.rotation).multiplyScalar(-1)); ik(cur.$m[0]); etoffe(dt); lumiere(dt, lueur); },
  };
  if (!o.os) { jouer('veille', 0); V.avancer(0); } else lumiere(0, 0);
  return V;
}
