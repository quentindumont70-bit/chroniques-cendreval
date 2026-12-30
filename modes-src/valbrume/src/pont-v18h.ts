/**
 * Pont d'essai vers le jeu (écrit sur la v18h). À appeler à la fin de loadZone, derrière un drapeau :
 *
 *   if (zone === 'valley' && new URLSearchParams(location.search).has('seuil')) void import('./seuil/pont-v18h.ts').then(m => m.brancherSeuil(this));
 *
 * Il HABILLE la vallée : décor, ciel et lumières d'origine masqués (jamais supprimés), Veilleur posé sur le squelette existant.
 * Il ne touche ni aux collisions, ni aux ennemis, ni aux PV, ni à la sauvegarde, ni au HUD, ni à la Sentinelle du seuil.
 */
import * as T from 'three';
import {SEUIL_GRADE, type Qualite} from './ambiance.ts';
import {creerSeuil} from './seuil.ts';
import {creerVeilleur, type Veilleur} from './veilleur.ts';

type Kit = {id: string; root: T.Group; joints: Record<string, T.Group>; anim: {glow: number}; hit: (dx: number, dz: number, lourd?: boolean) => void; burn: (u: number) => void};
type Jeu = {
  scene: T.Scene; renderer: T.WebGLRenderer; camera: T.Camera; quality: string; requestShadow: () => void; grade?: {set: (g: never) => void};
  world: {root: T.Group; markers: Map<string, T.Group>; gates: T.Object3D[]; birds: T.Group[]; village: T.Group; tick: (s: number) => void}; enemies: {id: string; model: {root: T.Group}}[];
};
/** Ce que le jeu garde affiché : repères, PNJ, portes logiques, forge, projets, exploration. */
const GARDES = new Set(['forge-fire', 'village-ward', 'project-garden', 'project-lanterns', 'project-memorial', 'wayfinding']);
const QUALITES: Record<string, Qualite> = {Fluide: 'fluide', 'Équilibré': 'equilibre', 'Détaillé': 'detaille'};

export async function brancherSeuil(partie: unknown) {
  const jeu = partie as Jeu, monde = jeu.world, seuil = await creerSeuil(jeu.renderer, {qualite: QUALITES[jeu.quality] ?? 'equilibre'});
  if (jeu.world !== monde) { seuil.dispose(); return; } // la zone a changé pendant le chargement
  const garde = new Set<T.Object3D>([...monde.markers.values(), ...monde.gates, ...monde.birds, monde.village]);
  for (const o of monde.root.children) if (!garde.has(o) && !GARDES.has(o.name)) o.visible = false;
  monde.root.add(seuil.group); jeu.scene.fog = seuil.brume; jeu.scene.background = null; jeu.grade?.set(SEUIL_GRADE as never);

  const veilleurs: Veilleur[] = [], kits: Kit[] = [];
  for (const e of jeu.enemies) {
    const kit = e.model.root.userData.kit as Kit | undefined; if (!kit?.joints.cape || !kit.joints.grip) continue; // seuls les Veilleurs creux ont cape et hampe
    const anciens: T.Object3D[] = []; kit.root.traverse(o => { if (o instanceof T.SkinnedMesh) anciens.push(o); });
    const v = await creerVeilleur(seuil, {os: kit.joints, racine: kit.root}); if (jeu.world !== monde) { v.dispose(); break; }
    for (const o of anciens) o.visible = false;
    const {hit, burn} = kit; kit.hit = (x, z, l) => { hit(x, z, l); v.eclair(l ? 1 : .7); }; kit.burn = u => { burn(u); v.cendre(u); };
    veilleurs.push(v); kits.push(kit);
  }
  // les dalles dépassent le sol logique de 2 à 13 cm : les signaux d'attaque au sol remontent d'autant, sinon la pierre les cache
  const signaux = () => { for (const e of jeu.enemies) { const u = e.model.root.userData, k = e.model.root.scale.y || 1; for (const m of [u.attackCue, u.foeLane] as (T.Object3D | undefined)[]) if (m) m.position.y = .17 / k; } };
  let avant = -1; const tick = monde.tick, herse = monde.root.getObjectByName('threshold-portcullis');
  monde.tick = s => { tick(s); const dt = avant < 0 ? 0 : Math.min(.1, Math.max(0, s - avant)); avant = s; seuil.update(dt, jeu.camera); signaux(); veilleurs.forEach((v, i) => v.suivre(dt, kits[i].anim.glow)); seuil.ouvrirPorte(herse && herse.position.y > 1 ? 1 : 0); };
  // disposeWorld libère géométries et matériaux ; ici, le reste (textures, reflets)
  const fin = (monde.root.userData.extraDispose ??= []) as (() => void)[]; fin.push(() => { veilleurs.forEach(v => v.dispose()); seuil.dispose(); });
  jeu.requestShadow();
}
