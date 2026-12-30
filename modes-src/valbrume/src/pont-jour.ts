/**
 * Pont vers le jeu (écrit sur la v18h) pour la zone 'jour' : pose le paysage peint, ses habitants et sa lumière dans le monde déjà créé.
 * Appelé à la fin de loadZone. Il remplace la passe d'image du jeu tant qu'on est dans la vallée, puis remet tout comme avant en partant.
 * Il ne touche ni aux collisions, ni aux PV, ni à la sauvegarde, ni au HUD.
 */
import * as T from 'three';
import {QUALITE, type Qualite} from './ambiance.ts';
import {creerTextures, uniformes} from './matiere.ts';
import {creerPeinture} from './peinture.ts';
import {REGLAGES_VALLEE as RV} from './reglages-vallee.ts';
import {textureNuages} from './seuil.ts';
import {creerVallee, JOUR, SOLEIL} from './vallee.ts';
import {creerVeilleur, type Veilleur} from './veilleur.ts';

type Kit = {root: T.Group; joints: Record<string, T.Group>; anim: {glow: number}; hit: (dx: number, dz: number, lourd?: boolean) => void; burn: (u: number) => void};
type Passe = {render: (s: T.Scene, c: T.PerspectiveCamera) => void; setSize: (w: number, h: number) => void; set: (o: never) => void; dispose: () => void; enabled: boolean};
type Jeu = {scene: T.Scene; renderer: T.WebGLRenderer; camera: T.PerspectiveCamera; canvas: HTMLCanvasElement; quality: string; grade: Passe; resize: () => void; requestShadow: () => void;
  world: {root: T.Group; markers: Map<string, T.Group>; tick: (s: number) => void}; enemies: {id: string; model: {root: T.Group}}[]};
const QUALITES: Record<string, Qualite> = {Fluide: 'fluide', 'Équilibré': 'equilibre', 'Détaillé': 'detaille'};

export async function brancherVallee(partie: unknown) {
  const jeu = partie as Jeu, monde = jeu.world, r = jeu.renderer, q = QUALITES[jeu.quality] ?? 'equilibre', fin = (monde.root.userData.extraDispose ??= []) as (() => void)[], parti = () => jeu.world !== monde;
  const tex = creerTextures(QUALITE[q].texture, Math.min(QUALITE[q].aniso, r.capabilities.getMaxAnisotropy())), nuages = textureNuages(), libres: (() => void)[] = [() => tex.dispose(), () => nuages.dispose()];
  let v: Awaited<ReturnType<typeof creerVallee>>; try { v = await creerVallee(tex, nuages, {qualite: q}); } catch (e) { libres.forEach(f => f()); throw e; }
  if (parti()) { v.dispose(); libres.forEach(f => f()); return; }
  monde.root.add(v.group); jeu.scene.background = null; libres.push(() => v.dispose());

  /* image : la passe peinte prend la place de l'étalonnage du jeu, à l'identique pour lui (render, setSize) */
  const P = creerPeinture(r, {lignes: 99999, msaa: q === 'fluide' ? 0 : 4}), avant = {grade: jeu.grade, tm: r.toneMapping, ex: r.toneMappingExposure, far: jeu.camera.far, css: jeu.canvas.style.imageRendering};
  jeu.grade = {render: P.render, set() {}, dispose() { avant.grade.dispose(); }, enabled: true,
    setSize(w, h) { const dp = devicePixelRatio, k = Math.max(1, Math.round(Math.min(w, h) * dp / (RV.lignes * (jeu.quality === 'Fluide' ? .8 : 1)))), m = Math.round(w * dp / k), n = Math.round(h * dp / k); r.setPixelRatio(1); r.setSize(m, n, false); P.setSize(m, n); }};
  r.toneMapping = T.LinearToneMapping; r.toneMappingExposure = 1; jeu.camera.far = 1200; jeu.canvas.style.imageRendering = 'pixelated'; jeu.resize();

  /* Veilleurs : même habit qu'au seuil, sous le soleil */
  const U = uniformes(); U.uBrume.value.set(JOUR.brume); U.uBrumeAstre.value.set(JOUR.astre).multiplyScalar(.55); U.uBrumeP.value.x = JOUR.densite; U.uAstre.value.copy(SOLEIL);
  const veilleurs: Veilleur[] = [], kits: Kit[] = [], pm = new T.PMREMGenerator(r), sc = new T.Scene(), dome = new T.Mesh(new T.SphereGeometry(50, 16, 10), new T.MeshBasicMaterial({vertexColors: true, side: T.BackSide}));
  { const p = dome.geometry.attributes.position, c = new Float32Array(p.count * 3), haut = new T.Color('#5570d2'), bas = new T.Color('#2f6a3c'), hor = new T.Color('#f3ebb4'), x = new T.Color(); for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 50; x.copy(hor).lerp(y > 0 ? haut : bas, Math.min(1, Math.abs(y) * 2.2)); c.set([x.r, x.g, x.b], i * 3); } dome.geometry.setAttribute('color', new T.BufferAttribute(c, 3)); sc.add(dome); }
  const tm = r.toneMapping; r.toneMapping = T.NoToneMapping; const reflets = pm.fromScene(sc, .02, 1, 100); r.toneMapping = tm; pm.dispose(); dome.geometry.dispose(); dome.material.dispose(); libres.push(() => reflets.dispose());
  fin.push(() => { veilleurs.forEach(x => x.dispose()); libres.forEach(f => f()); P.dispose(); jeu.grade = avant.grade; r.toneMapping = avant.tm; r.toneMappingExposure = avant.ex; jeu.camera.far = avant.far; jeu.canvas.style.imageRendering = avant.css; jeu.resize(); });

  const signaux = () => { for (const e of jeu.enemies) { const u = e.model.root.userData, k = e.model.root.scale.y || 1; for (const m of [u.attackCue, u.foeLane] as (T.Object3D | undefined)[]) if (m) m.position.y = .17 / k; } };
  const tick = monde.tick, torche = new T.Vector4(), main = new T.Vector3(); let t0 = -1, eclat = 1;
  const gens = v.habitants.map(h => ({h, m: monde.markers.get('jour-' + h.def.id)})).filter(g => g.m);
  monde.tick = s => { tick(s); const dt = t0 < 0 ? 0 : Math.min(.1, Math.max(0, s - t0)); t0 = s; U.uTemps.value = s; jeu.camera.updateMatrixWorld(); main.set(-.5, .3, -1.4).applyMatrix4(jeu.camera.matrixWorld); torche.set(main.x, main.y, main.z, .9 + .1 * Math.sin(s * 9) * Math.sin(s * 5.3)); v.update(dt, jeu.camera, torche);
    for (const {h, m} of gens) m!.position.set(h.x, h.y, h.z); signaux(); veilleurs.forEach((x, i) => x.suivre(dt, kits[i].anim.glow)); eclat = Math.max(0, eclat - dt * .85); P.eclat(eclat * eclat, '#fff0b0'); };
  P.eclat(1, '#fff0b0'); jeu.requestShadow();

  for (const e of jeu.enemies) {
    const kit = e.model.root.userData.kit as Kit | undefined; if (!kit?.joints.cape || !kit.joints.grip) continue;
    const anciens: T.Object3D[] = []; kit.root.traverse(o => { if (o instanceof T.SkinnedMesh) anciens.push(o); });
    const x = await creerVeilleur({matieres: tex, uniformes: U, env: reflets.texture}, {os: kit.joints, racine: kit.root}); if (parti()) { x.dispose(); return; }
    for (const o of anciens) o.visible = false; const {hit, burn} = kit; kit.hit = (a, b, l) => { hit(a, b, l); x.eclair(l ? 1 : .7); }; kit.burn = u => { burn(u); x.cendre(u); }; veilleurs.push(x); kits.push(kit);
  }
  jeu.requestShadow();
}
