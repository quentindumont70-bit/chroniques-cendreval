/**
 * Valbrume, le mode jouable : le seuil de nuit, la vallée ouverte et ce qu'il y a dessous.
 * Règles et textes dans aventure.ts, bêtes dans bete.ts, monde dans ../src/monde.ts. Une seule clé locale : outbinched-valbrume-v1.
 */
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {AMBIANCE, QUALITE, type Qualite} from '../src/ambiance.ts';
import {creerFinition, type Finition} from '../src/finition.ts';
import {materiau} from '../src/matiere.ts';
import {creerPeinture, type Peinture} from '../src/peinture.ts';
import {REGLAGES_VALLEE} from '../src/reglages-vallee.ts';
import {axe, PONT, solVallee} from '../src/relief-vallee.ts';
import {ARBRE, axeGrotte, BANC, bornerGrotte, bougerMonde, CABANE, CERCLE, CLOCHES, eauMonde, ECLATS, type EclatId, FEUX, GROTTE, LIEUX_MONDE, marcheTour, MOULIN, NMARCHES, PORTE, PUITS, solGrotte, solMonde, STELE, TOUR} from '../src/monde.ts';
import {CLE, cibles, heureDe, lire, neuve, objectif, replique, SECRETS, sonner, vieMax, type Partie} from './aventure.ts';
import {frapper as frapperBete, naitre, penser, type Bete} from './bete.ts';
import {creerCarte} from './carte.ts';
import {creerSeuil, textureNuages, type Seuil} from '../src/seuil.ts';
import {creerFlamme} from '../src/torche.ts';
import {creerVallee, type Vallee} from '../src/vallee.ts';
import {COLLISIONS_DECOR} from '../src/collisions-decor.ts';
import {BOITES, LIEUX, sol} from '../src/terrain.ts';
import {creerVeilleur, type Veilleur} from '../src/veilleur.ts';
import {creerSon} from './son.ts';

const $ = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E;
const M = (globalThis as any).MODELES as Record<'decor' | 'leger' | 'veilleur' | 'epee' | 'vallee' | 'monde', string>;
const octets = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;
/** ?banc : boucle arrêtée, les tests pilotent __demo pas à pas */
const banc = new URLSearchParams(location.search).has('banc');
const tactile = matchMedia('(pointer: coarse)').matches, borne = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), ecart = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** Sans WebGL 2, une page claire au lieu d'un écran mort (correctif DOT-03, reporté dans la source le 30/12). */
function repliMode3D(err: unknown): never {
  console.error(err); const p = document.createElement('section'); p.id = 'repli'; p.setAttribute('role', 'alert'); p.style.cssText = 'position:fixed;inset:0;z-index:2147483647;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:16px;background:#0b1124;color:#fff4d0;padding:24px;text-align:center;box-sizing:border-box;font:18px system-ui';
  const h = document.createElement('h1'), m = document.createElement('p'); h.textContent = 'Ce mode ne peut pas démarrer'; h.tabIndex = -1; m.textContent = 'Ce navigateur refuse la 3D (WebGL 2), et ce mode en a besoin. Une version récente de Chrome, Safari ou Firefox devrait suffire. Ta sauvegarde n’a pas bougé.'; p.append(h, m);
  if (parent !== window) { const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Remonter au cockpit'; b.onclick = () => parent.postMessage({type: 'outbinched:quitter'}, '*'); p.append(b); } else { const a = document.createElement('a'); a.href = '../../index.html'; a.textContent = 'Retour au cockpit'; a.style.color = '#ffe4a3'; p.append(a); }
  document.body.append(p); h.focus(); throw err;
}
const r = (() => { try { return new T.WebGLRenderer({canvas: $<HTMLCanvasElement>('jeu'), antialias: false, powerPreference: 'high-performance'}); } catch (e) { return repliMode3D(e); } })();
r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = AMBIANCE.exposition; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.shadowMap.autoUpdate = false; r.info.autoReset = false;
const scene = new T.Scene(), cam = new T.PerspectiveCamera(72, 1, .06, 1200), astre = new T.Vector3(...AMBIANCE.astre).normalize(); cam.rotation.order = 'YXZ'; scene.add(cam);
let S: Seuil, W: Vallee, V: Veilleur, F: Finition, P: Peinture, flamme: ReturnType<typeof creerFlamme>, torche: T.Object3D, avantG: T.Object3D, epee: T.Object3D, main: T.Object3D, avant: T.Object3D, qualite: Qualite = tactile ? 'equilibre' : 'detaille', peint = true, echelle = 1, son: ReturnType<typeof creerSon> | null = null, muet = false, volume = .7;

function taille() {
  const w = innerWidth, h = innerHeight; r.setPixelRatio(1); cam.aspect = w / h; cam.fov = w < h ? 80 : 72; cam.updateProjectionMatrix();
  if (peint) { // un pixel peint = k × k pixels de l'écran, toujours un nombre entier : aucun pixel plus gros que son voisin
    const dp = devicePixelRatio, k = Math.max(1, Math.round(Math.min(w, h) * dp / (REGLAGES_VALLEE.lignes * echelle))), m = Math.ceil(w * dp / k), n = Math.ceil(h * dp / k); r.setSize(m, n, false); P.setSize(m, n); toile.style.width = m * k / dp + 'px'; toile.style.height = n * k / dp + 'px'; toile.style.imageRendering = 'pixelated';
  } else { const pr = Math.min(devicePixelRatio, 1.5) * echelle, m = Math.round(w * pr), n = Math.round(h * pr); r.setSize(m, n, false); F.setSize(m, n); F.pixel(0); toile.style.width = w + 'px'; toile.style.height = h + 'px'; toile.style.imageRendering = 'auto'; }
}
/* ——— deux lieux, une seule scène : celui qu'on ne voit pas ne coûte rien */
let lieu: 'seuil' | 'vallee' | 'grotte' = 'seuil', eclat = 0, heure = 0; const nuit = {brume: new T.Color(), astre: new T.Color(), p: new T.Vector4(), dir: new T.Vector3()};
const jour = new T.Group(), lueur = new T.PointLight('#ffb65c', 0, 19, 1.4), feuMain = new T.PointLight('#ff9340', 0, 10, 1.5), voile = new T.Mesh(new T.PlaneGeometry(13, 13), new T.ShaderMaterial({uniforms: {f: {value: .5}}, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform float f; varying vec2 u; void main(){ vec2 p = (u - vec2(.5, .36)) * vec2(1.0, 1.3); float d = length(p); vec3 c = mix(vec3(1.7, 1.12, .36), vec3(1.0, .42, .16), smoothstep(.02, .24, d)); c = mix(c, vec3(.42, .3, .85), smoothstep(.16, .42, d)); gl_FragColor = vec4(c * f, 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}));
voile.position.set(0, sol(0, -51) + 3.4, -51); lueur.position.set(0, sol(0, -50) + 2.4, -50.4); jour.add(voile, lueur); scene.add(jour); cam.add(feuMain); feuMain.position.set(-.5, .5, -1.7);
function habiller() {
  const v = lieu !== 'seuil', U = S.uniformes; S.group.visible = !v; jour.visible = !v; W.group.visible = v; r.toneMapping = v ? T.LinearToneMapping : T.ACESFilmicToneMapping; r.toneMappingExposure = v ? 1 : AMBIANCE.exposition; r.shadowMap.needsUpdate = true;
  if (v) { W.monde.heure(heure); W.monde.grotte(lieu === 'grotte'); for (const id of Object.keys(ECLATS) as EclatId[]) W.monde.eclat(id, !P0.eclats.includes(id) && (id !== 'bois' || P0.cloches)); W.monde.tourner(P0.eclats.length > 0); W.monde.ouvrir(P0.fini ? 1 : 0); air(); } else { U.uBrume.value.copy(nuit.brume); U.uBrumeAstre.value.copy(nuit.astre); U.uBrumeP.value.copy(nuit.p); U.uAstre.value.copy(nuit.dir); }
}
/** L'air de la vallée sur le Veilleur et les mains : même brume, même soleil. */
function air() { const U = S.uniformes; U.uBrume.value.copy(W.monde.brume); U.uBrumeAstre.value.copy(W.monde.astre).multiplyScalar(.55); U.uBrumeP.value.x = lieu === 'grotte' ? .02 : .0025; U.uAstre.value.copy(W.soleil.position).sub(W.soleil.target.position).normalize(); }
function passer(vers: typeof lieu) {
  const de = lieu; lieu = vers; eclat = 1; j.vy = 0; j.assis = 0;
  if (vers === 'vallee' && de === 'seuil') { j.x = axe(-.6) + borne(j.x, -1.5, 1.5) * .5; j.z = -.6; P.eclat(1, '#fff0b0'); } else if (vers === 'grotte') { const [x, z] = axeGrotte(.05); j.x = x; j.z = z; j.yaw = Math.PI; j.pitch = 0; P.eclat(1, '#05060f'); } else if (de === 'grotte') { j.x = PUITS[0] - 2.1; j.z = PUITS[1]; j.yaw = Math.PI / 2; P.eclat(1, '#fff0b0'); } else { j.x = 0; j.z = -48.6; P.eclat(1, '#1a1560'); }
  j.y = sous(j.x, j.z, 1e9); g = lieu === 'seuil' ? gs.seuil : plusProche(); habiller(); W.update(0, cam); enPlace(); if (lieu === 'vallee') P0.lieu = 'vallee'; else if (lieu === 'seuil') P0.lieu = 'seuil'; son?.lieu(lieu, heure); garder();
}
/** Sol sous le joueur, pieds à la hauteur y. */
const sous = (x: number, z: number, y: number) => lieu === 'seuil' ? sol(x, z) : lieu === 'grotte' ? solGrotte(x, z) : solMonde(x, z, y);
const solici = (x: number, z: number) => lieu === 'seuil' ? sol(x, z) : solVallee(x, z);
async function monter(q: Qualite) {
  if (S) { V.dispose(); W.dispose(); S.dispose(); F.dispose(); P.dispose(); flamme.dispose(); epee.removeFromParent(); epee.traverse(o => { if (o instanceof T.Mesh) { o.geometry.dispose(); (o.material as T.Material).dispose(); } }); }
  qualite = q; S = await creerSeuil(r, {qualite: q, decor: octets(QUALITE[q].leger ? M.leger : M.decor)}); scene.add(S.group); nuit.brume.copy(S.uniformes.uBrume.value); nuit.astre.copy(S.uniformes.uBrumeAstre.value); nuit.p.copy(S.uniformes.uBrumeP.value); nuit.dir.copy(S.uniformes.uAstre.value);
  W = await creerVallee(S.matieres, textureNuages(), {qualite: q, modele: octets(M.vallee), monde: octets(M.monde)}); scene.add(W.group);
  V = await creerVeilleur(S, {modele: octets(M.veilleur)}); scene.add(V.racine, onde);
  F = creerFinition(r, {rais: q === 'detaille', msaa: q === 'fluide' ? 0 : tactile ? 2 : 4, astre});
  P = creerPeinture(r, {lignes: 99999, msaa: q === 'fluide' ? 0 : 4});
  const g = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(octets(M.epee), ''); epee = new T.Group(); main = g.scene.getObjectByName('epee')!; avant = g.scene.getObjectByName('avant-bras')!; const arme = new T.Group(); arme.add(main); const bras = new T.Group(); bras.add(avant); torche = new T.Group(); avantG = new T.Group(); avantG.add(avant.clone()); flamme = creerFlamme(textureNuages(), S.uniformes.uTemps); flamme.objet.position.y = .33; torche.add(g.scene.getObjectByName('torche')!, flamme.objet); epee.add(arme, bras, torche, avantG); main = arme; avant = bras; const m = materiau(S.matieres, {...S.uniformes, uBrumeAstre: {value: S.uniformes.uBrumeAstre.value.clone().multiplyScalar(.3)}}, {env: S.env, perso: true}); m.envMapIntensity = 2; const orig = m.onBeforeCompile; m.onBeforeCompile = (x, y) => { orig(x, y); x.fragmentShader = x.fragmentShader.replace('clamp(gRel.b, .2, 1.0)', 'clamp(gRel.b + .2, .5, 1.0)').replace('diffuseColor.rgb = tA.rgb * (vBake.w * 2.0) * gRel.a;', 'diffuseColor.rgb = tA.rgb * (vBake.w * 2.0) * gRel.a; if (abs(vCouche - 8.0) < .5) { diffuseColor.rgb = vec3(.62, .8, .92) * (.55 + tA.g * 1.1) * vBake.w; gMetal = .3; }'); }; m.customProgramCacheKey = () => 'seuil-main'; epee.traverse(o => { if (o instanceof T.Mesh && o !== flamme.objet) { o.material = m; o.frustumCulled = false; } }); cam.add(epee); feuMain.intensity = q === 'fluide' ? 0 : 5;
  echelle = 1; taille(); habiller(); enPlace();
}

/* ——— état de la partie */
let P0: Partie = neuve(), invincible = false; try { P0 = lire(localStorage.getItem(CLE)); } catch { /* stockage refusé : on joue sans garder */ }
if (banc && !new URLSearchParams(location.search).has('garde')) P0 = neuve();
const j = {x: 0, z: -4, y: 0, vy: 0, sol: true, haut: 0, yaw: 0, pitch: .06, pv: 100, souffle: 100, essouffle: false, marche: 0, coup: 0, cote: 1, frappe: false, esq: 0, esqR: 0, dx: 0, dz: 0, touche: 0, nage: false, assis: 0, plane: 0};
type Garde = {id: string; nom: string; x: number; z: number; x0: number; z0: number; cap: number; pv: number; max: number; taille: number; eveil: number; dort: boolean; elan: number; frappe: number; repos: number; chancele: number; mort: number; bouge: boolean; suite: number; recu: number; pas: number; impact: boolean; onde: number};
const gardien = (id: string, nom: string, x: number, z: number, max: number, taille: number, eveil: number, cap = Math.PI): Garde => ({id, nom, x, z, x0: x, z0: z, cap, pv: max, max, taille, eveil, dort: true, elan: 0, frappe: 0, repos: 0, chancele: 0, mort: P0.morts.includes(id) ? 99 : -1, bouge: false, suite: 0, recu: 0, pas: 0, impact: true, onde: -1});
const lesGardes = () => ({seuil: gardien('seuil', 'Veilleur déchu du seuil', LIEUX.veilleur.x, LIEUX.veilleur.z, 100, 1, 13), pont: gardien('pont', 'Veilleur déchu du pont', PONT.x, PONT.z - .5, 100, 1, 9), tour: gardien('tour', 'Veilleur du guet', TOUR.x - 11, TOUR.z + 7, 125, 1.08, 9, 2.2), citadelle: gardien('citadelle', 'Veilleur de la citadelle', PORTE.x, PORTE.z - 7, 430, 1.42, 0)});
let gs = lesGardes(), g: Garde = gs.seuil, betes: Bete[] = naitre();
let mode: 'titre' | 'jeu' | 'pause' = 'titre', temps = 0, secousse = 0, arret = 0, sonne = false, suite: number[] = [], fondu = 0, tGarde = 0, vantail = 0;
const garder = () => { if (mode === 'titre' && !P0.commence) return; if (lieu !== 'grotte' && j.sol && !j.nage) { P0.x = j.x; P0.z = j.z; P0.yaw = j.yaw; } if (banc && !new URLSearchParams(location.search).has('garde')) return; try { localStorage.setItem(CLE, JSON.stringify(P0)); } catch { /* stockage plein ou refusé */ } };
/** Le Veilleur qui compte : le plus proche encore debout. Un seul corps est dessiné. */
function plusProche(): Garde { let m = 1e9, b: Garde = gs.pont; for (const k of ['pont', 'tour', 'citadelle'] as const) { const q = gs[k], d = Math.hypot(q.x - j.x, q.z - j.z) + (q.mort >= 0 ? 400 : 0); if (d < m) { m = d; b = q; } } return b; }
function enPlace() { V.racine.scale.setScalar(g.taille); V.cendre(0); V.jouer(g.mort >= 0 ? 'mort' : g.dort ? 'dort' : 'veille', 0, true); if (g.mort > 5) V.cendre(1); V.racine.visible = lieu !== 'grotte'; $('nomV').textContent = g.nom; placer(); }
function placer() { V.racine.position.set(g.x, (lieu === 'seuil' ? sol(g.x, g.z) : solVallee(g.x, g.z)) + .03, g.z); V.racine.rotation.y = g.cap; }
function renaitre() { for (const k in gs) { const q = gs[k as keyof typeof gs]; if (q.mort < 0) Object.assign(q, gardien(q.id, q.nom, q.x0, q.z0, q.max, q.taille, q.eveil, q.id === 'tour' ? 2.2 : Math.PI)); } betes = naitre(); }
/** Reprendre là où la braise l'a gardé. */
function revenir() {
  const f = FEUX.find(f => f.id === P0.feu); renaitre(); onde.visible = false; Object.assign(j, {vy: 0, sol: true, pitch: 0, pv: vieMax(P0), souffle: 100, coup: 0, esq: 0, assis: 0, nage: false});
  if (lieu === 'grotte') { lieu = 'vallee'; habiller(); } if (lieu === 'seuil') Object.assign(j, {x: 0, z: -4, yaw: 0, pitch: .06}); else if (f) Object.assign(j, {x: f.x - 1.6, z: f.z + 1.6, yaw: -.6}); else Object.assign(j, {x: axe(-3), z: -3, yaw: 0});
  j.y = sous(j.x, j.z, 1e9); g = lieu === 'seuil' ? gs.seuil : plusProche(); enPlace();
}
/** Pose le joueur d'après la sauvegarde, au chargement. */
function reprise() { lieu = P0.lieu; heure = heureDe(P0); gs = lesGardes(); betes = naitre(); vantail = P0.fini ? 1 : 0; S.ouvrirPorte(P0.porte ? 1 : 0); Object.assign(j, {x: P0.x, z: P0.z, yaw: P0.yaw, pv: vieMax(P0), vy: 0, sol: true}); if (lieu === 'vallee') [j.x, j.z] = bougerMonde(j.x, j.z, j.x, j.z, solVallee(j.x, j.z), .4, false); j.y = sous(j.x, j.z, 1e9); g = lieu === 'seuil' ? gs.seuil : plusProche(); habiller(); enPlace(); }
function recommencer() { P0 = neuve(); P0.commence = true; suite = []; sonne = false; eclat = 0; P.eclat(0); reprise(); j.pitch = .06; garder(); }
let finMot = 0; const dire = (t: string, s = 4) => { $('mot').textContent = t; $('mot').classList.add('vu'); finMot = temps + s; };
const annoncer = (t: string) => { const e = $('annonce'); e.textContent = t; e.classList.remove('va'); void e.offsetWidth; e.classList.add('va'); };

/* ——— le cockpit : il écoute, on lui dit ce qu'on a trouvé. Rien ne s'affiche ici qui nommerait un mode. */
const cockpit = (type: string, x: object = {}) => { if (parent !== window) parent.postMessage({type: 'outbinched:' + type, ...x}, '*'); };
function secret(id: keyof typeof SECRETS | string, x: number, z: number, y: number, L = 4) { W.monde.surgir(x, y, z, L); son?.dessous(); secousse = Math.max(secousse, .5); vibre(60); if (!P0.secrets.includes(id)) { P0.secrets.push(id); garder(); } cockpit('decouvrir', {id: SECRETS[id]}); }

/* ——— agir : une seule touche, ce qui est le plus proche et devant soi */
type Action = {mot: string; x: number; z: number; r: number; fait: () => void}; let voisin: Action | null = null; const tours = new Map<string, number>(), tour = (id: string) => { const n = tours.get(id) ?? 0; tours.set(id, n + 1); return n; };
function actions(): Action[] {
  if (lieu === 'seuil') return []; if (lieu === 'grotte') { const [x, z] = axeGrotte(0); return [{mot: 'Remonter la corde', x, z: z + 1.4, r: 3.2, fait: () => passer('vallee')}]; }
  const L: Action[] = [], soir = heureDe(P0) >= 2, a = (mot: string, x: number, z: number, r: number, fait: () => void) => { if (Math.abs(x - j.x) < 6 && Math.abs(z - j.z) < 6) L.push({mot, x, z, r, fait}); };
  for (const h of W.habitants) if (h.def.dit) a('Parler à ' + h.def.nom!.split(' · ')[0], h.x, h.z, 2.8 + (h.def.ronde ? 1 : 0), () => { const n = tour(h.def.id); dire(replique(h.def.id, h.def.dit!, n, P0), 8); if (h.def.id === 'ancien' && !P0.appris) { P0.appris = true; garder(); } });
  for (const f of FEUX) a('Se reposer', f.x, f.z, 2.6, () => reposer(f.id));
  CLOCHES.forEach((c, i) => a('Sonner la cloche', c.x, c.z, 2.9, () => cloche(i)));
  a('Lire la stèle', STELE.x, STELE.z, 2.6, () => dire('« D’abord la plus grave, pour réveiller. Puis la moyenne, pour qu’on vienne. L’aiguë en dernier : elle referme. »', 8));
  a(P0.eclats.length ? 'Descendre dans le puits' : 'Se pencher sur le puits', PUITS[0], PUITS[1], 2.7, () => { if (P0.eclats.length) { passer('grotte'); dire('La corde est mouillée. Quelqu’un est remonté il n’y a pas longtemps.', 6); } else dire(tour('puits') % 2 ? 'Tout au fond, quelque chose de très grand change de côté pour mieux dormir.' : 'L’eau du puits remue. Il n’a pas plu.', 6); });
  a('Écouter l’arbre creux', ARBRE.x, ARBRE.z, 5, () => { const n = tour('arbre'); if (n === 0) dire('Le bois respire. Lentement. Tu comptes jusqu’à sept entre deux souffles.', 7); else if (n === 1) dire('Quelqu’un dort là-dedans. Quelqu’un rêve très loin d’ici.', 6); else { dire('Le souffle s’arrête. Il t’a entendu l’écouter.', 6); if (n === 2) { const k = Math.hypot(j.x - ARBRE.x, j.z - ARBRE.z) || 1, x = ARBRE.x + (j.x - ARBRE.x) / k * 7 + 2.5, z = ARBRE.z + (j.z - ARBRE.z) / k * 7; secret('arbre', x, z, solVallee(x, z), 5); } } });
  { const c = Math.cos(.5), n = Math.sin(.5), x = CABANE.x + 2 * c + 3.2 * n, z = CABANE.z - 2 * n + 3.2 * c; a(soir ? 'S’asseoir' : 'Regarder la chaise', x, z, 2.4, () => { if (!soir) dire('Une chaise vide. Une mallette fermée. À l’intérieur, quelque chose roule tout seul.', 6); else { dire('Tu t’assois. Derrière le volet, une voix dit : « Ah. Le cinquième joueur. »', 7); if (!tour('chaise')) secret('chaise', x + 3, z + 2.4, solVallee(x + 3, z + 2.4), 3.6); } }); }
  if (!j.assis) a('S’asseoir', BANC.x, BANC.z, 2, () => { j.assis = .01; j.x = BANC.x; j.z = BANC.z + .1; j.yaw = 0; j.pitch = .04; dire('Rien ne te réclame.', 5); });
  a('Toucher la pierre', CERCLE.x, CERCLE.z, 4.5, () => { if (P0.coeur) dire('Elles sont tièdes, maintenant. Comme si tu leur avais rendu quelque chose.', 5); else if (soir) { P0.coeur = true; j.pv = vieMax(P0); garder(); son?.don(); annoncer('Ta vie grandit'); dire('Neuf pierres, neuf battements. Le dixième est à toi.', 6); } else dire('Froide. Elle attend une ombre du bon côté.', 5); });
  a(P0.eclats.length ? 'Regarder la roue' : 'Pousser la roue', MOULIN.x - 4.2, MOULIN.z + 4.4, 3.4, () => dire(P0.eclats.length ? 'Elle tourne. Le meunier n’est pas là pour le voir. Il est assis au pied du mur et il rit.' : 'Elle ne bloque pas. Elle n’a juste pas envie de passer à l’instant d’après.', 6));
  if (!P0.fini && P0.eclats.length < 3) a('Pousser la porte', PORTE.x, PORTE.z - 11, 3.6, () => dire(`Trois encoches dans le bois, en arc. ${['Aucune n’est remplie.', 'Il en manque deux.', 'Il en manque une.'][P0.eclats.length]}`, 6));
  return L;
}
function chercher() { voisin = null; if (mode === 'jeu' && !j.assis && j.coup <= 0) { let m = 1e9; for (const h of actions()) { const dx = h.x - j.x, dz = h.z - j.z, d = Math.hypot(dx, dz); if (d < h.r && d < m && (d < 1.2 || Math.abs(ecart(Math.atan2(-dx, -dz) - j.yaw)) < .95)) { m = d; voisin = h; } } } const b = $('parler'), t = voisin ? (tactile ? '' : pad ? 'Y · ' : 'E · ') + voisin.mot : ''; if (b.textContent !== t) b.textContent = t; b.hidden = !voisin; }
function parler() { if (mode === 'jeu') voisin?.fait(); }
function reposer(id: string) { P0.feu = id; j.pv = vieMax(P0); j.souffle = 100; renaitre(); g = plusProche(); enPlace(); if (P0.fini) { P0.heure = (P0.heure + 1) % 4; dire(['Midi. Un vrai : il passera.', 'L’après-midi.', 'Le soir.', 'La nuit.'][P0.heure], 5); } else dire('La braise te garde. Les bêtes reviennent, elles aussi.', 5); $('noir').classList.add('vu'); setTimeout(() => $('noir').classList.remove('vu'), 550); son?.don(); garder(); }
function cloche(i: number) { W.monde.sonner(i); son?.cloche(CLOCHES[i].note); if (P0.cloches) return; const s = sonner(suite, i); suite = s.suite; if (s.juste) { P0.cloches = true; W.monde.eclat('bois', true); garder(); setTimeout(() => son?.glas(), 900); dire('Les trois notes tiennent ensemble. Au milieu du bois, quelque chose répond.', 7); } else dire(suite.length ? 'La note reste en l’air. Elle attend la suivante.' : 'La note retombe. Ce n’était pas l’ordre.', 4); }
function prendre(id: EclatId) { P0.eclats.push(id); W.monde.eclat(id, false); son?.eclat(); eclat = .7; P.eclat(.49, '#ffd27a'); secousse = .4; vibre(50); W.monde.tourner(true); annoncer(ECLATS[id].nom); const n = P0.eclats.length; dire(id === 'tour' ? 'La toile du guetteur se noue à tes épaules. ' + (tactile ? 'Garde Saut appuyé pour planer.' : 'Garde Espace appuyé pour planer.') : ['', 'Midi vient de finir. Les ombres bougent.', 'Le soleil touche la montagne. Au village, on allume.', 'La nuit tombe. La première depuis très longtemps.'][n], 8); garder(); }
const vibre = (n: number) => { try { navigator.vibrate?.(n); } catch { /* iPhone : pas de vibration web */ } };

/* ——— commandes */
const T0 = new Set<string>(), manette = {x: 0, y: 0, id: -1, ox: 0, oy: 0}; let regard = -1, rx = 0, ry = 0, verrou = false;
let sautTenu = false, pad = false; const sauter = () => { if (mode !== 'jeu') return; if (j.assis) { j.assis = 0; return; } if (j.sol || j.nage) { j.vy = j.nage ? 4.6 : 5.6; j.sol = false; j.haut = j.y; j.souffle = Math.max(0, j.souffle - 6); son?.saut(); } };
const frapper = () => { if (mode === 'jeu' && j.coup <= .12 && j.esq <= 0 && !j.nage && !j.assis) { j.coup = .46; j.cote = -j.cote; j.frappe = true; son?.lame(); } };
const esquiver = () => { if (mode !== 'jeu' || j.esqR > 0 || j.nage || j.assis || j.essouffle) return; j.souffle = Math.max(0, j.souffle - 20); let [x, y] = direction(); if (!x && !y) y = -1; const l = Math.hypot(x, y), c = Math.cos(j.yaw), s = Math.sin(j.yaw); j.dx = (c * x - s * y) / l; j.dz = (-s * x - c * y) / l; j.esq = .24; j.esqR = .75; son?.esquive(); };
/** x : droite, y : avant */
function direction(): [number, number] { const k = (a: string, b: string) => (T0.has(a) || T0.has(b) ? 1 : 0); return [borne(k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft') + manette.x, -1, 1), borne(k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown') + manette.y, -1, 1)]; }
addEventListener('keydown', e => { if (e.code === 'Escape' || (mode === 'pause' && !$('carte').hidden && (e.code === 'KeyM' || e.code === 'Semicolon' || e.code === 'Tab'))) { e.preventDefault(); if (mode === 'pause') reprendre(); else if (mode === 'jeu') pause(); return; } if (mode !== 'jeu') return; if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); T0.add(e.code); if (e.repeat) return; pad = false; if (e.code === 'Space') { sautTenu = true; sauter(); } if (e.code === 'KeyC' || e.code === 'ControlLeft') esquiver(); if (e.code === 'KeyF') frapper(); if (e.code === 'KeyE') parler(); if (e.code === 'KeyM' || e.code === 'Semicolon' || e.code === 'Tab') { e.preventDefault(); ouvrirCarte(); } });
addEventListener('keyup', e => { T0.delete(e.code); if (e.code === 'Space') sautTenu = false; }); addEventListener('blur', () => { T0.clear(); sautTenu = false; });
const toile = $('jeu'), tourner = (dx: number, dy: number, k: number) => { j.yaw -= dx * k; j.pitch = borne(j.pitch - dy * k, -1.2, 1.2); };
const verrouiller = () => { if (tactile) return; try { (toile.requestPointerLock() as unknown as Promise<void> | undefined)?.catch?.(() => {}); } catch { /* cadre sans capture de souris : on tourne en glissant */ } };
document.addEventListener('pointerlockchange', () => { const v = document.pointerLockElement === toile; if (verrou && !v && mode === 'jeu') pause(); verrou = v; });
document.addEventListener('mousemove', e => { if (verrou && mode === 'jeu') tourner(e.movementX, e.movementY, .0022); });
toile.addEventListener('pointerdown', e => {
  if (mode !== 'jeu') return;
  if (e.pointerType === 'mouse') { if (e.button === 0) frapper(); if (e.button === 2) esquiver(); if (!verrou) { verrouiller(); regard = e.pointerId; rx = e.clientX; ry = e.clientY; } return; }
  toile.setPointerCapture(e.pointerId);
  if (e.clientX < innerWidth * .45 && manette.id < 0) { Object.assign(manette, {id: e.pointerId, ox: e.clientX, oy: e.clientY, x: 0, y: 0}); const s = $('stick'); s.style.left = e.clientX + 'px'; s.style.top = e.clientY + 'px'; s.classList.add('vu'); } else if (regard < 0) { regard = e.pointerId; rx = e.clientX; ry = e.clientY; }
});
toile.addEventListener('pointermove', e => {
  if (e.pointerId === manette.id) { let x = (e.clientX - manette.ox) / 52, y = (manette.oy - e.clientY) / 52; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } manette.x = Math.abs(x) < .12 ? 0 : x; manette.y = Math.abs(y) < .12 ? 0 : y; ($('stick').firstElementChild as HTMLElement).style.transform = `translate(${x * 34}px,${-y * 34}px)`; }
  else if (e.pointerId === regard && !verrou) { tourner(e.clientX - rx, e.clientY - ry, e.pointerType === 'mouse' ? .004 : .0062); rx = e.clientX; ry = e.clientY; }
});
const lacher = (e: PointerEvent) => { if (e.pointerId === manette.id) { Object.assign(manette, {id: -1, x: 0, y: 0}); $('stick').classList.remove('vu'); } if (e.pointerId === regard) regard = -1; };
toile.addEventListener('pointerup', lacher); toile.addEventListener('pointercancel', lacher); addEventListener('contextmenu', e => e.preventDefault());
$('parler').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); parler(); }); $('frapper').addEventListener('pointerdown', e => { e.preventDefault(); frapper(); }); $('esquiver').addEventListener('pointerdown', e => { e.preventDefault(); esquiver(); });
$('sauter').addEventListener('pointerdown', e => { e.preventDefault(); $('sauter').setPointerCapture(e.pointerId); sautTenu = true; sauter(); }); for (const n of ['pointerup', 'pointercancel'] as const) $('sauter').addEventListener(n, () => { sautTenu = false; });
/** Manette : stick gauche marcher, droit regarder, A sauter, B esquiver, X ou gâchette frapper, Y agir, Start pause, Select carte. */
let avantPad: boolean[] = []; function manettes(dt: number) { const m = [...(navigator.getGamepads?.() ?? [])].find(m => m?.connected && m.mapping === 'standard'); if (!m) return; const z = (v: number) => Math.abs(v) < .16 ? 0 : (v - Math.sign(v) * .16) / .84, [lx, ly, dx, dy] = m.axes.map(z), B = m.buttons.map(b => b.pressed), neuf = (i: number) => B[i] && !avantPad[i]; if (lx || ly || dx || dy || B.some(Boolean)) pad = true;
  if (mode === 'jeu') { if (manette.id < 0 && pad) { manette.x = lx; manette.y = -ly; } if (dx || dy) tourner(dx * Math.abs(dx) ** .5, dy * Math.abs(dy) ** .5, 3 * dt); if (neuf(0)) { sautTenu = true; sauter(); } if (avantPad[0] && !B[0]) sautTenu = false; if (neuf(1)) esquiver(); if (neuf(2) || neuf(7)) frapper(); if (neuf(3)) parler(); if (neuf(9)) pause(); if (neuf(8)) ouvrirCarte(); } else if (mode === 'pause' && (neuf(9) || neuf(1) || neuf(8))) reprendre(); else if (mode === 'titre' && neuf(0)) $('entrer').click(); avantPad = B; }

/* ——— simulation */
const onde = new T.Mesh(new T.RingGeometry(.93, 1, 56).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({color: '#ffb347', transparent: true, depthWrite: false, side: T.DoubleSide})); onde.visible = false; onde.name = 'onde';
const MURS = [...BOITES, ...COLLISIONS_DECOR.map(([x, z, w, d]) => ({x, z, w, d}))];
function murs(x: number, z: number, R: number): [number, number] {
  for (const b of MURS) { const px = b.w / 2 + R - Math.abs(x - b.x), pz = b.d / 2 + R - Math.abs(z - b.z); if (px > 0 && pz > 0) { if (px < pz) x += px * Math.sign(x - b.x || 1); else z += pz * Math.sign(z - b.z || 1); } } return [x, z];
}
function collisions(x: number, z: number): [number, number] {
  const rond = (cx: number, cz: number, d: number) => { const l = Math.hypot(x - cx, z - cz); if (l < d && l > 1e-4) { x = cx + (x - cx) / l * d; z = cz + (z - cz) / l * d; } }; if (lieu !== 'grotte' && g.mort < 0 && j.y < V.racine.position.y + 2) rond(g.x, g.z, .95 * g.taille);
  if (lieu === 'vallee') { if (g.id === 'citadelle' && g.mort < 0 && !g.dort) { const l = Math.hypot(x - PORTE.x, z - PORTE.z - 2); if (l > 17) { x = PORTE.x + (x - PORTE.x) / l * 17; z = PORTE.z + 2 + (z - PORTE.z - 2) / l * 17; } } const p = bougerMonde(j.x, j.z, x, z, j.y, .4, j.sol); if (vantail > .9 && Math.abs(x - PORTE.x) < 3.4 && z < PORTE.z - 9 && z > PORTE.z - 14) return [x, z]; return p; }
  if (lieu === 'grotte') return bornerGrotte(x, z);
  [x, z] = murs(x, z, .4); if (!P0.porte) z = Math.max(z, -46.9); return [borne(x, -25, 25), borne(z, -51.4, 3)];
}
function blesserJoueur(n: number, mot?: string) { if (invincible) n = 0; j.pv -= n; j.touche = 1; j.assis = 0; secousse = .8; vibre(40); son?.touche(); if (mot && j.pv > 0 && j.pv < 45) dire(mot, 3); }
/** Hauteur : saut, chute, planer, nage. */
function hauteur(dt: number) {
  const bas = sous(j.x, j.z, j.sol ? j.y : j.y + .05), eau = lieu === 'vallee' ? eauMonde(j.x, j.z) - 1.12 : -999;
  if (j.y <= eau + .05 && bas < eau + .02) { if (!j.nage) { son?.eau(); if (Math.hypot(j.vy) > 6) secousse = .4; } if (j.vy <= 0) { j.nage = true; j.sol = false; j.y += (eau + Math.sin(temps * 1.6) * .05 - j.y) * Math.min(1, dt * 6); j.vy = 0; j.haut = j.y; W.monde.dansLeau(j.x, j.z); return; } } else if (j.nage && bas >= eau - .1) { j.nage = false; j.sol = true; j.y = Math.max(j.y, bas); }
  if (j.sol) { if (bas < j.y - .75) { j.sol = false; j.vy = 0; j.haut = j.y; } else { j.y = bas > j.y ? Math.min(bas, j.y + dt * 9) : Math.max(bas, j.y - dt * 9); return; } }
  j.nage = false; const plane = P0.eclats.includes('tour') && sautTenu && j.vy < -.5; j.plane += ((plane ? 1 : 0) - j.plane) * Math.min(1, dt * 7); j.vy -= 15 * dt; if (plane) { j.vy = Math.max(j.vy, -1.7); j.haut = j.y; } j.vy = Math.max(-32, j.vy); j.haut = Math.max(j.haut, j.y); j.y += j.vy * dt;
  if (j.vy <= 0 && j.y <= bas) { const h = j.haut - bas; j.y = bas; j.sol = true; j.vy = 0; j.plane = 0; son?.pas(); if (h > 6.5) blesserJoueur((h - 6) * 9); else if (h > 2.5) secousse = Math.max(secousse, .18); }
}
function pas(dt: number) {
  if (mode === 'pause') return;
  temps += dt; eclat = Math.max(0, eclat - dt * .85); P.eclat(eclat * eclat);
  /* joueur */
  const [ax, ay] = direction(), l = Math.min(1, Math.hypot(ax, ay)); if (j.assis) { j.assis += dt; if (l > .3) j.assis = 0; else if (j.assis > 12 && !tours.has('banc-vu')) { tour('banc-vu'); dire('L’herbe se couche doucement, d’un seul côté. Pas de vent.', 7); secret('banc', BANC.x + 5, BANC.z - 9, solVallee(BANC.x + 5, BANC.z - 9), 5); } }
  const veut = T0.has('ShiftLeft') || T0.has('ShiftRight') || (manette.id >= 0 && l > .92) || (pad && l > .95), court = veut && l > .3 && !j.essouffle && !j.nage, bouge = l > .05 && !j.assis; j.souffle = borne(j.souffle + dt * (court && j.sol && bouge ? -9 : j.sol ? 26 : 8), 0, 100); if (j.souffle <= 0) j.essouffle = true; else if (j.souffle > 30) j.essouffle = false;
  const v = (j.nage ? 2.5 : j.plane > .5 ? 8.6 : court ? 6.2 : 3.9) * (j.assis ? 0 : j.plane > .5 ? Math.max(l, .35) : l), c = Math.cos(j.yaw), s = Math.sin(j.yaw), n = Math.hypot(ax, ay) || 1, py = ay || (j.plane > .5 && !ax ? 1 : 0);
  let vx = (c * ax - s * py) / n * v, vz = (-s * ax - c * py) / n * v; j.esqR -= dt; if (j.esq > 0) { j.esq -= dt; vx = j.dx * 12.5; vz = j.dz * 12.5; }
  [j.x, j.z] = collisions(j.x + vx * dt, j.z + vz * dt); hauteur(dt); const m0 = j.marche; if (bouge && j.esq <= 0 && j.sol) j.marche += v * dt; if (Math.floor(m0 / 1.7) !== Math.floor(j.marche / 1.7)) son?.pas(); j.touche = Math.max(0, j.touche - dt * 1.6);
  const dx = j.x - g.x, dz = j.z - g.z, d = Math.hypot(dx, dz), vers = Math.atan2(-dx, -dz), vivant = g.mort < 0 && lieu !== 'grotte', portee = 2.9 + (g.taille - 1) * 1.6;
  if (j.coup > 0) { j.coup -= dt; if (j.frappe && j.coup < .31) { j.frappe = false; const face = Math.abs(ecart(Math.atan2(dx, dz) - j.yaw)); if (vivant && d < portee && face < .8 && Math.abs(j.y - V.racine.position.y) < 2.4) blesser(); if (lieu === 'vallee') for (const b of betes) { if (b.etat === 'mort' || (b.nuit && heure < 2.5)) continue; const bx = b.x - j.x, bz = b.z - j.z, bd = Math.hypot(bx, bz); if (bd < 2.7 && Math.abs(b.y - j.y) < 1.8 && Math.abs(ecart(Math.atan2(-bx, -bz) - j.yaw)) < .85) { const m = frapperBete(b, bx, bz, 14); arret = m ? .11 : .06; secousse = Math.max(secousse, .14); vibre(12); son?.touche(); if (m) { son?.jappe(); son?.cendre(); } } } } }
  /* bêtes */
  if (lieu === 'vallee' && mode === 'jeu') penser(betes, dt, {x: j.x, z: j.z, y: j.y, esq: j.esq, vivant: j.pv > 0 && !j.assis}, heure > 2.5, e => { if (e.quoi === 'alerte') son?.grogne(e.d); else if (e.quoi === 'ramasse') son?.arme(); else if (e.quoi === 'bond') son?.esquive(); else if (e.quoi === 'morsure') blesserJoueur(15, 'Esquive quand la bête se ramasse et que ses côtes s’allument.'); });
  /* Veilleur */
  g.repos -= dt; g.chancele -= dt; g.frappe -= dt; g.bouge = false; let garde = false;
  if (vivant && mode !== 'titre') {
    if (g.dort) { if (d < g.eveil || (g.id === 'citadelle' && P0.eclats.length === 3 && d < 12)) reveiller(); }
    else if (V.clip !== 'lever' && g.chancele <= 0) {
      if (g.elan > 0) { const e0 = g.elan; g.elan -= dt; if (g.elan > .28) g.cap += ecart(vers - g.cap) * Math.min(1, dt * 5); if (e0 > .16 && g.elan <= .16) son?.fauchage(); if (g.elan <= 0) { g.elan = 0; g.frappe = .2; g.impact = true; } }
      else if (g.frappe > 0) { if (g.impact && g.frappe < .13) { g.impact = false; secousse = Math.max(secousse, .35 * borne(1.4 - d / 9, 0, 1)); son?.impact(); if (g.id === 'citadelle') { g.onde = 0; secousse = .6; } if (d < 3.7 * g.taille && Math.abs(ecart(vers - g.cap)) < .62 && j.esq <= 0 && j.y < V.racine.position.y + 2.2) encaisser(); g.repos = g.suite > 0 ? .5 : 1.5 + Math.random() * .8; } }
      else if (!/frappe|reprise/.test(V.clip) || (g.suite > 0 && g.repos <= 0)) {
        g.cap += ecart(vers - g.cap) * Math.min(1, dt * 3.2);
        if (d < 3.2 * g.taille && g.repos <= 0) { g.elan = g.suite > 0 ? .62 : .9; g.suite = g.suite > 0 ? g.suite - 1 : g.pv < g.max * .3 && g.id === 'citadelle' ? 2 : g.pv < g.max * .55 ? 1 : 0; son?.arme(); }
        else if (d > 2.7 * g.taille) { g.bouge = true; const w = d > 8 ? 2.1 : 1.55; g.x += dx / d * w * dt; g.z += dz / d * w * dt; [g.x, g.z] = lieu === 'seuil' ? murs(g.x, g.z, .45) : bougerMonde(g.x - dx / d * w * dt, g.z - dz / d * w * dt, g.x, g.z, solVallee(g.x, g.z), .6); if (lieu === 'vallee' && d > 34 && g.id !== 'citadelle') { Object.assign(g, gardien(g.id, g.nom, g.x0, g.z0, g.max, g.taille, g.eveil)); enPlace(); } g.pas += dt; if (g.pas > .62) { g.pas = 0; if (d < 12) son?.lourd(); } } else garde = true;
      }
    }
  }
  if (g.mort >= 0 && g.mort < 60) { const m0 = g.mort; g.mort += dt; if (m0 < 1.9 && g.mort >= 1.9) son?.cendre(); V.cendre(borne((g.mort - 1.9) / 2.2, 0, 1)); if (m0 < 3.3 && g.mort >= 3.3) tombe(); }
  V.piloter({dt, dort: g.dort, bouge: g.bouge, garde, elan: g.elan, frappe: g.frappe, chancele: g.chancele > 0, mort: g.mort >= 0}); if (d < 60) placer();
  /* onde de choc du dernier Veilleur : elle court au sol, on saute par-dessus */
  if (g.onde >= 0) { const r0 = g.onde; g.onde += dt * 10; const y = V.racine.position.y; onde.visible = true; onde.position.set(g.x, y + .22, g.z); onde.scale.setScalar(Math.max(.1, g.onde)); (onde.material as T.MeshBasicMaterial).opacity = 1 - g.onde / 15; if (d > r0 - .3 && d <= g.onde + .3 && d > 2 && j.y < y + .55 && j.esq <= 0 && j.touche < .5) blesserJoueur(18, 'Saute par-dessus l’onde.'); if (g.onde > 15) { g.onde = -1; onde.visible = false; } }
  /* lieux */
  const h = heureDe(P0); if (heure !== h) { const e = h - heure; heure = Math.abs(e) < .01 ? h : Math.abs(e) > 1.5 ? h : heure + Math.sign(e) * Math.min(Math.abs(e), dt / 9); if (lieu !== 'seuil') { W.monde.heure(heure); air(); } if (heure === h) son?.lieu(lieu, heure); }
  if (mode !== 'jeu') return; tGarde += dt; if (tGarde > 6) { tGarde = 0; garder(); }
  if (lieu === 'vallee') {
    if (j.z > .7 && Math.abs(j.x) < 4) { passer('seuil'); return; }
    const q = plusProche(); if (q !== g && (g.mort < 0 ? g.dort && d > 45 : g.mort > 5) && Math.hypot(q.x - j.x, q.z - j.z) < 90) { g = q; enPlace(); }
    for (const L of LIEUX_MONDE) if (!P0.vus.includes(L.id) && Math.hypot(j.x - L.x, j.z - L.z) < L.r) { P0.vus.push(L.id); annoncer(L.nom); dire(L.dit, 6); son?.lieuTrouve(); garder(); }
    for (const id of Object.keys(ECLATS) as EclatId[]) { const e = ECLATS[id]; if (!P0.eclats.includes(id) && (id !== 'bois' || P0.cloches) && Math.hypot(j.x - e.x, j.z - e.z) < 1.7 && Math.abs(j.y - e.y) < 1.8) prendre(id); }
    if (gs.citadelle.mort > 5 && vantail < 1) { vantail = Math.min(1, vantail + dt / 4); W.monde.ouvrir(vantail); }
    if (g.id === 'citadelle' && !g.dort && P0.eclats.length < 3) g.dort = true;
    if (!P0.fini && vantail >= 1 && j.z < PORTE.z - 11.4) { P0.fini = true; P0.heure = 3; garder(); son?.eclat(); $('fin').hidden = false; pause(true); }
  } else if (lieu === 'grotte') { const [x, z, y] = axeGrotte(.8); if (Math.hypot(j.x - x, j.z - z) < 4 && !tours.has('fond')) { tour('fond'); dire('L’anneau est entier, ici. Personne ne l’a cassé en bas.', 7); secret('puits', x + 2.2, GROTTE.z + 58 * .86, y - .3, 7); } }
  else {
    if (!sonne && Math.hypot(j.x + 17, j.z + 18) < 9) { sonne = true; S.glas(); son?.glas(); dire('La cloche sonne sans vent.'); }
    if (Math.hypot(j.x, j.z + 35) < 3.4 && (g.dort || !vivant) && j.pv < vieMax(P0)) j.pv = Math.min(vieMax(P0), j.pv + dt * 22);
    if (!P0.porte && vivant && j.z < -45.4 && temps > finMot) dire('Un serment tient encore cette porte.');
    if (P0.porte && j.z < -49.8) { const neuf = !P0.vus.length; passer('vallee'); if (neuf) dire('Valbrume, telle qu’elle était promise.', 6); return; }
  }
  if (j.pv <= 0 && fondu <= 0) { dire('La cendre te rend au chemin.', 4); son?.glas(); $('noir').classList.add('vu'); setTimeout(() => $('noir').classList.remove('vu'), 700); revenir(); }
}
/** Ce que change la chute d'un Veilleur. */
function tombe() {
  if (!P0.morts.includes(g.id)) P0.morts.push(g.id); son?.glas(); if (g.id === 'seuil') { P0.porte = true; S.glas(); S.ouvrirPorte(1); son?.herse(); dire('Le serment est rompu. La porte se lève.', 6); }
  else if (g.id === 'pont') dire('Le pont est libre. Au village, on a rouvert un volet.', 6); else if (g.id === 'tour') dire('Il guettait la vallée. Il n’a pas vu qu’elle s’était arrêtée.', 6); else { dire('Le dernier serment tombe. Les vantaux descendent dans la pierre.', 7); son?.herse(); } garder();
}
function reveiller() { g.dort = false; g.repos = 1; son?.arme(); V.jouer('lever', .1, true); dire(g.id === 'citadelle' ? 'Il s’est assis à la place du soleil. Il se lève.' : 'Le Veilleur déchu se lève.', 4); }
function blesser() {
  const enGarde = V.clip === 'garde' || V.clip === 'marche' || V.clip === 'lever'; if (g.dort) reveiller(); arret = enGarde ? .035 : .075; V.eclair(enGarde ? .35 : 1); secousse = Math.max(secousse, .12); vibre(12);
  if (enGarde) { g.pv -= 3; son?.garde(); if (g.recu++ === 1) dire('Sa garde tient. Frappe juste après son coup.', 4); } else { g.pv -= 14; son?.touche(); if (V.clip !== 'elan' && Math.random() < (g.id === 'citadelle' ? .14 : .4)) { g.chancele = .8; g.repos = 1.1; g.suite = 0; } }
  if (g.pv <= 0) { g.onde = -1; onde.visible = false; g.pv = 0; g.mort = 0; g.elan = g.frappe = 0; son?.glas(); arret = .16; }
}
function encaisser() { blesserJoueur(g.id === 'citadelle' ? 30 : 34, 'Esquive quand la lame passe au blanc.'); }

/* ——— image */
const poignet = new T.Vector3(), coude = new T.Vector3(), Z = new T.Vector3(0, 0, 1);
const pose = (o: T.Object3D) => { const k = j.coup > 0 ? 1 - j.coup / .46 : -1, b = j.marche * 3.7, bal = Math.sin(b * .5) * .012, h = Math.abs(Math.cos(b * .5)) * .012; let x = .3 + bal, y = -.31 - h, z = -.5, rX = -.42, rY = .1, rZ = -.2; if (cam.aspect < 1) x = .17;
  if (k >= 0) { const a = k < .24 ? k / .24 : 1, e = k < .24 ? 0 : 1 - (1 - Math.min(1, (k - .24) / .26)) ** 3, f = k > .62 ? (k - .62) / .38 : 0, q = f * f * (3 - 2 * f), C = j.cote, m = (r0: number, r1: number, r2: number) => { const w = r0 + (r1 - r0) * a * (1 - e) + (r2 - r0) * e; return w + (r0 - w) * q; };
    x = m(x, C > 0 ? .42 : -.1, C > 0 ? -.22 : .4); y = m(y, -.2, -.3); z = m(z, -.5, -.66); rX = m(rX, -.1, -.62); rY = m(rY, C > 0 ? -.15 : .25, C > 0 ? .3 : -.2); rZ = m(rZ, C > 0 ? -.85 : 1.1, C > 0 ? 1.75 : -1.7); }
  if (j.esq > 0) { y -= .06; rZ -= .25; } o.position.set(x, y, z); o.rotation.set(rX, rY, rZ, 'YXZ');
  // l'avant-bras part du poignet vers un coude presque fixe : aucun retournement pendant la taille
  poignet.set(.042, -.045, .07).applyEuler(o.rotation).add(o.position); avant.position.copy(poignet); avant.quaternion.setFromUnitVectors(Z, coude.set(cam.aspect < 1 ? .24 : .4, -.6, .06).sub(poignet).normalize()); };
const tv = new T.Vector3(), uT = new T.Vector4(), pg = new T.Vector3(); let yaw0 = 0, penche = 0;
function poserTorche(dt: number) { const b = j.marche * 3.7, x = (cam.aspect < 1 ? -.17 : -.37) - Math.sin(b * .5) * .01, y = -.3 - Math.abs(Math.sin(b * .5)) * .014, k = j.coup > 0 ? Math.sin((1 - j.coup / .46) * Math.PI) : 0; penche += (borne(ecart(j.yaw - yaw0) / Math.max(dt, .008), -4, 4) * -.03 - penche) * Math.min(1, dt * 8); yaw0 = j.yaw; flamme.pencher(penche);
  torche.position.set(x - k * .07, y - k * .05, -.56 + k * .05); torche.rotation.set(-.2, 0, .1 + k * .12, 'YXZ'); torche.scale.x = -1; pg.set(-.04, -.045, .07).add(torche.position); avantG.position.copy(pg); avantG.quaternion.setFromUnitVectors(Z, coude.set(cam.aspect < 1 ? -.26 : -.46, -.62, .06).sub(pg).normalize()); }
let vueY = 0;
/** La toile du guetteur, vue d'en dessous quand on plane. */
const toileVol = (() => { const g = new T.PlaneGeometry(4.2, 1.9, 14, 4), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setXYZ(i, x, -.16 * x * x + .06 * Math.sin(x * 7), y - 1.5 + .1 * Math.abs(x)); } g.computeVertexNormals(); const c = new Float32Array(p.count * 3), A = new T.Color('#c48a34'), B = new T.Color('#7f3f80'); for (let i = 0; i < p.count; i++) (Math.abs(p.getX(i)) % 1.2 < .6 ? A : B).toArray(c, i * 3); g.setAttribute('color', new T.BufferAttribute(c, 3)); const m = new T.Mesh(g, new T.MeshBasicMaterial({vertexColors: true, side: T.DoubleSide})); m.visible = false; m.frustumCulled = false; m.name = 'toile'; cam.add(m); return m; })();
const visibles: Bete[] = []; function montrerBetes() { visibles.length = 0; for (const b of betes) if ((!b.nuit || heure > 2.5 || b.etat === 'mort') && b.cendre < 1 && Math.abs(b.x - j.x) < 95 && Math.abs(b.z - j.z) < 95) visibles.push(b); if (visibles.length > 12) visibles.sort((a, b) => Math.hypot(a.x - j.x, a.z - j.z) - Math.hypot(b.x - j.x, b.z - j.z)); W.monde.meute.poser(visibles); }
function image(dt: number) {
  if (mode === 'titre') { const u = Math.sin(performance.now() / 9000) * .5 + .5; if (lieu === 'seuil') { cam.position.set(-1.6 + u * 2.6, sol(0, -18) + 1.25, -19.5 - u * 1.5); cam.rotation.set(.12, -.02 - u * .05, 0); } else { cam.position.set(j.x, j.y + 1.9, j.z); cam.rotation.set(.06, j.yaw - .1 + u * .2, 0); } epee.visible = false; }
  else { secousse = Math.max(0, secousse - dt * 2.2); const q = secousse * secousse * .09, a = performance.now() / 1000, y = 1.62 + Math.sin(j.marche * 3.7) * .02; vueY += (j.y - vueY) * (Math.abs(j.y - vueY) > 2 ? 1 : Math.min(1, dt * (j.sol ? 18 : 40) || 1)); cam.position.set(j.x, vueY + y - (j.esq > 0 ? .16 : 0) - (j.assis ? .55 : 0), j.z); cam.rotation.set(j.pitch + Math.sin(a * 61) * q, j.yaw + Math.sin(a * 47) * q, Math.sin(a * 53) * q); epee.visible = !j.nage && !j.assis; toileVol.visible = j.plane > .05; toileVol.position.y = 1.35 + (1 - j.plane) * .7; toileVol.rotation.z = Math.sin(a * 1.7) * .05; pose(main); poserTorche(dt); }
  cam.updateMatrixWorld(); S.update(dt, cam); const vac = flamme.vacille(S.uniformes.uTemps.value); feuMain.intensity = epee.visible && qualite !== 'fluide' ? (lieu === 'seuil' ? 7 : lieu === 'grotte' ? 6 : 2.5 + heure) * vac : 0; lueur.intensity += ((P0.porte ? 95 : 30) - lueur.intensity) * Math.min(1, dt * .8); (voile.material as T.ShaderMaterial).uniforms.f.value = .5 + lueur.intensity / 95 * .5;
  if (lieu !== 'seuil') { if (lieu === 'vallee') montrerBetes(); feuMain.getWorldPosition(tv); W.update(dt, cam, uT.set(tv.x, tv.y, tv.z, vac)); }
}
let im = 0; function dessiner() { r.info.reset(); r.shadowMap.needsUpdate = im++ % (tactile ? 2 : 1) === 0; if (peint) P.render(scene, cam); else F.render(scene, cam); }
/** Boussole : nord vers la citadelle. Une marque par but, une par braise connue. */
const reperes = new Map<string, HTMLElement>(); function boussole() { const B = $('boussole'); B.classList.toggle('vu', lieu === 'vallee' && mode === 'jeu'); if (lieu !== 'vallee') return; const demi = B.clientWidth / 2, met = (id: string, t: string, a: number, cl: string) => { let e = reperes.get(id); if (!e) { e = document.createElement('i'); e.className = cl; e.textContent = t; B.append(e); reperes.set(id, e); } const k = ecart(j.yaw - a) / 1.15; e.style.opacity = Math.abs(k) < 1 ? String(1 - Math.abs(k) ** 3) : '0'; e.style.transform = `translate(-50%,0) translateX(${k * demi}px)`; e.dataset.t = String(cpt0); };
  cpt0++; for (const [t, a] of [['N', 0], ['O', Math.PI / 2], ['S', Math.PI], ['E', -Math.PI / 2]] as const) met(t, t, a, 'cap'); for (const c of cibles(P0)) met('b-' + c.id, '◆', Math.atan2(j.x - c.x, j.z - c.z), 'but'); for (const [k, e] of reperes) if (e.dataset.t !== String(cpt0)) { e.remove(); reperes.delete(k); } } let cpt0 = 0;
function hud() { chercher();
  $('vie').style.transform = `scaleX(${borne(j.pv / vieMax(P0), 0, 1)})`; $('souffle').style.transform = `scaleX(${j.souffle / 100})`; $('souffleB').classList.toggle('vu', j.souffle < 99.5); $('moi').style.width = P0.coeur ? 'min(247px,38vw)' : ''; $('vieV').style.transform = `scaleX(${g.pv / g.max})`; $('ennemi').classList.toggle('vu', mode === 'jeu' && lieu !== 'grotte' && !g.dort && g.mort < 2); boussole(); const o = objectif(P0); if ($('objectif').textContent !== o) $('objectif').textContent = o; $('coup').style.opacity = String(j.touche * .8); if (temps > finMot) $('mot').classList.remove('vu');
}
/** Fluidité mesurée pendant qu'on joue, lieu par lieu : c'est ce que le Menu affiche. */
const releves: Record<'seuil' | 'vallee' | 'grotte', number[]> = {seuil: [], vallee: [], grotte: []};
const bilan = (nom: string, L: number[]) => { if (L.length < 60) return ''; const t = [...L].sort((a, b) => a - b), m = L.reduce((a, b) => a + b, 0) / L.length; return `${nom} : ${Math.round(1000 / m)} images/s, ${Math.round(1000 / t[Math.floor(t.length * .95)])} dans les moments durs. `; };
let av = 0, lisse = 16, lent = 0, cpt = 0;
function boucle(t: number) {
  requestAnimationFrame(boucle); if (!S || document.hidden) { av = t; return; } const brut = Math.min(250, t - av); av = t; if (brut < 1) return; let dt = Math.min(.05, brut / 1000); manettes(dt);
  if (mode !== 'pause') { if (arret > 0) { arret -= dt; dt *= .06; } for (let n = Math.ceil(dt / .034), i = 0; i < n; i++) pas(dt / n); image(dt); hud(); } else image(0);
  dessiner(); if (mode === 'jeu' && brut < 250) { const L = releves[lieu]; L.push(brut); if (L.length > 1800) L.shift(); } lisse += (brut - lisse) * .05;
  // la définition baisse toute seule si l'appareil peine, et ne remonte pas (pas de pompage)
  lent = lisse > 24 && mode === 'jeu' ? lent + brut : 0; if (lent > 1800 && echelle > .55) { echelle = Math.max(.55, echelle - .15); lent = 0; lisse = 17; taille(); }
  if (++cpt % 20 === 0 && !$('menu').hidden) $('mesure').textContent = `${bilan('Seuil', releves.seuil) + bilan('Vallée', releves.vallee) || 'Joue quelques secondes pour mesurer la fluidité. '}${r.info.render.calls} appels, ${Math.round(r.info.render.triangles / 1000)} k triangles, définition ${Math.round(echelle * 100)} %`;
}

/* ——— menus */
function etatMenu() { for (const b of document.querySelectorAll<HTMLButtonElement>('[data-q]')) b.setAttribute('aria-pressed', String(b.dataset.q === qualite)); for (const b of document.querySelectorAll<HTMLButtonElement>('[data-i]')) b.setAttribute('aria-pressed', String((b.dataset.i === 'peint') === peint)); $('son').setAttribute('aria-pressed', String(!muet)); $('son').textContent = muet ? 'Son coupé' : 'Son activé'; }
const carte = creerCarte($('carte'), id => { const f = FEUX.find(f => f.id === id)!; P0.feu = id; reprendre(); revenir(); eclat = 1; P.eclat(1, '#ffd27a'); dire(f.nom + '.', 3); garder(); });
function ouvrirCarte() { if (lieu !== 'vallee') { dire('Aucune carte ne va jusqu’ici.', 3); return; } pause(true); carte.montrer(P0, j); }
function pause(deFin = false) { garder(); sautTenu = false; mode = 'pause'; T0.clear(); Object.assign(manette, {id: -1, x: 0, y: 0}); regard = -1; $('stick').classList.remove('vu'); $('menu').hidden = deFin; document.body.classList.add('fige'); if (document.pointerLockElement) document.exitPointerLock(); etatMenu(); }
function reprendre() { $('menu').hidden = true; $('fin').hidden = true; $('carte').hidden = true; mode = 'jeu'; document.body.classList.remove('fige'); verrouiller(); son?.reprendre(); }
$('entrer').addEventListener('click', () => { $('titre').hidden = true; document.body.classList.add('joue'); try { son ??= creerSon(); son.volume(muet ? 0 : volume); } catch { /* sans son */ } reprendre(); if (tactile && !banc) (document.documentElement.requestFullscreen?.() as Promise<void> | undefined)?.catch(() => {}); son?.lieu(lieu, heure); if (!P0.commence) dire(tactile ? 'Pouce gauche pour marcher, pouce droit pour regarder.' : 'ZQSD pour marcher, clic pour frapper, clic droit pour esquiver, Espace pour sauter.', 7); P0.commence = true; garder(); });
$('neuve').addEventListener('click', () => { recommencer(); $('entrer').click(); });
$('regler').addEventListener('click', () => pause()); $('continuer').addEventListener('click', reprendre);
let sur = 0; $('relever').addEventListener('click', () => { if (!sur) { sur = window.setTimeout(() => { sur = 0; $('relever').textContent = 'Tout recommencer'; }, 3500); $('relever').textContent = 'Effacer ta partie ?'; return; } clearTimeout(sur); sur = 0; $('relever').textContent = 'Tout recommencer'; recommencer(); reprendre(); });
$('flaner').addEventListener('click', reprendre); $('fermer').addEventListener('click', reprendre); $('plan').addEventListener('click', ouvrirCarte);
$('son').addEventListener('click', () => { muet = !muet; son?.volume(muet ? 0 : volume); etatMenu(); });
for (const b of document.querySelectorAll<HTMLButtonElement>('[data-i]')) b.addEventListener('click', () => { peint = b.dataset.i === 'peint'; taille(); etatMenu(); });
for (const b of document.querySelectorAll<HTMLButtonElement>('[data-q]')) b.addEventListener('click', async () => { if (b.dataset.q === qualite) return; $('mesure').textContent = 'Chargement…'; releves.seuil.length = releves.vallee.length = 0; await monter(b.dataset.q as Qualite); if (P0.porte) S.ouvrirPorte(1); etatMenu(); });
addEventListener('resize', () => F && taille()); document.addEventListener('visibilitychange', () => { if (document.hidden) { if (mode === 'jeu') pause(); son?.pause(); } else son?.reprendre(); });

addEventListener('pagehide', garder); if (parent !== window) document.body.classList.add('cadre');
/* le cockpit parle : volume, réglages d'atelier, pause */
addEventListener('message', e => { if (e.source !== parent || parent === window) return; const t = e.data?.type; if (t === 'outbinched:bienvenue') { const c = e.data.contexte ?? {}; invincible = c.options?.invincible === 'aucun'; if (typeof c.volume === 'number') { volume = borne(c.volume, 0, 1); if (volume === 0) muet = true; son?.volume(muet ? 0 : volume); } } else if (t === 'outbinched:pause' && mode === 'jeu') pause(); });
monter(qualite).then(() => { reprise(); $('entrer').removeAttribute('disabled'); $('entrer').textContent = P0.commence ? 'Continuer' : 'Entrer'; $('neuve').hidden = !P0.commence; cockpit('pret');
  (globalThis as any).__demo = {j, axe, sous, M: {LIEUX_MONDE, ECLATS, CLOCHES, FEUX, STELE, ARBRE, PUITS, CABANE, BANC, CERCLE, PORTE, TOUR, axeGrotte, solMonde, eauMonde, marcheTour, NMARCHES}, get g() { return g; }, set g(v) { g = v; enPlace(); }, get gs() { return gs; }, get betes() { return betes; }, get P0() { return P0; }, set P0(p) { P0 = p; reprise(); }, passer, get W() { return W; }, get lieu() { return lieu; }, get heure() { return heure; }, set heure(h) { heure = h; W.monde.heure(h); air(); }, pas, image, dessiner, hud, T0, r, cam, scene, get V() { return V; }, get S() { return S; }, monter, set peint(v: boolean) { peint = v; taille(); }, get mode() { return mode; }, frapper, esquiver, sauter, parler, get voisin() { return voisin?.mot; }, set tenu(v: boolean) { sautTenu = v; }, ouvrirCarte, reprendre, prendre, objectif: () => objectif(P0), get mot() { return $('mot').textContent; }, manette}; if (!banc) requestAnimationFrame(boucle); }, e => { $('entrer').textContent = 'WebGL indisponible sur cet appareil'; console.error(e); });
