// La scène : lumières, caméras, acteurs, maquettes. Tout ce que le récit peut commander.
import * as THREE from 'three';
import { ROLES } from './tablee.js';
import { LEGER } from './sdf.js';
import { PixelRenderer } from './pixel.js';
import { buildRoom, SEATS, seatPos, glow } from './room.js';
import { Actor, rim, parts, SPECS } from './cast.js';
import { buildMireval, buildCrypt, buildTokens, reveal, pol } from './scenes.js';
import { Particles, Waves, Dice } from './fx.js';
import { buildArena } from './arena.js';
import { enroll, FOE_IDS, NOM_IDS } from './orcs.js';
import { buildTente, buildRiviere } from './tente.js';
import { inscrire, COURSE_IDS, VOIX_IDS } from './gens.js';
import { buildCourse, buildHangar } from './fonderie.js';
import { buildFleche, buildSalle } from './fleche.js';
import { buildPhareScene } from './phare-scenes.js';
import {buildTonneauScene} from './tonneau-scenes.js';
import {buildMalletteScene} from './mallette-scenes.js';
import {buildPieceScene} from './piece-scenes.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), C = (r, g, b) => new THREE.Color(r, g, b);
export const MOODS = { // amb, projecteur, scène (couleur, force), feu, lune, liseré, exposition, bougies
  salon: { amb: ['#6a6a98', .7], spot: ['#ffdcb4', 9], st: ['#ffa040', .5], fire: 9, moon: 2.2, rim: [.2, .28, .6], ex: 1.12, can: 1, tint: [1, 1, 1] },
  crepuscule: { amb: ['#6a6098', .75], spot: ['#ffc094', 11], st: ['#ff9a5a', .9], fire: 6, moon: 2, rim: [.55, .25, .35], ex: 1.12, can: .8, tint: [1.05, .98, .98] },
  nuit: { amb: ['#3a4a90', .5], spot: ['#7a9cf0', 6], st: ['#ffb050', .9], fire: 3.4, moon: 4, rim: [.25, .45, 1.1], ex: 1.12, can: .5, tint: [.92, .98, 1.12] },
  noir: { amb: ['#232a5a', .3], spot: ['#4a6ac8', 1.4], st: ['#3a5ad0', .35], fire: .5, moon: 3, rim: [.12, .22, .7], ex: 1.05, can: 0, tint: [.85, .95, 1.15] },
  crypte: { amb: ['#2f3f80', .45], spot: ['#6ab8d8', 5], st: ['#3af0d8', 2.1], fire: 1.6, moon: 1.5, rim: [.12, .75, .8], ex: 1.12, can: .25, tint: [.94, 1, 1.05] },
  choix: { amb: ['#45306a', .4], spot: ['#d8b0ff', 5.5], st: ['#b87aff', 1.7], fire: 1.6, moon: 1.2, rim: [.6, .35, 1.1], ex: 1.1, can: .3, tint: [1, .97, 1.05] },
  brise: { amb: ['#4a2040', .45], spot: ['#ff8a5a', 7], st: ['#ff5a2a', 2.4], fire: 5, moon: 1, rim: [1, .3, .15], ex: 1.15, can: .5, tint: [1.08, .96, .94] },
  arene: { amb: ['#6a6290', .72], spot: ['#ffd2a8', 9.5], st: ['#ff9a50', .8], fire: 4, moon: 3.6, rim: [.3, .42, .95], ex: 1.14, can: .85, tint: [1.02, .99, 1.02] },
  arene2: { amb: ['#6a5080', .68], spot: ['#ffb494', 8.8], st: ['#ff5a2a', 1.7], fire: 6, moon: 3.4, rim: [.85, .3, .3], ex: 1.14, can: 1.1, tint: [1.04, .97, .99] },
  cendre: { amb: ['#5a6288', .7], spot: ['#b8c8f0', 5.5], st: ['#c8b8d8', .6], fire: 1.6, moon: 4, rim: [.3, .45, .9], ex: 1.12, can: .3, tint: [.95, .99, 1.08] },
  veille: { amb: ['#34488c', .62], spot: ['#8fb0ff', 7.5], st: ['#6a90ff', .9], fire: 1.6, moon: 4.6, rim: [.25, .5, 1.2], ex: 1.16, can: .25, tint: [.9, .98, 1.14] },
  serment: { amb: ['#6a5a7a', .7], spot: ['#e8c0a0', 7.5], st: ['#ff8a4a', 1.2], fire: 3, moon: 3, rim: [.55, .35, .5], ex: 1.12, can: .45, tint: [1.02, .98, 1] },
  fonderie: { amb: ['#6a5a80', .7], spot: ['#ffc890', 9.5], st: ['#ff7a30', 1.5], fire: 6, moon: 2.6, rim: [.95, .4, .2], ex: 1.12, can: .8, tint: [1.04, .98, .97] },
  hangar: { amb: ['#3c4a86', .62], spot: ['#9ab4ea', 6.2], st: ['#8fb0ff', .8], fire: 1.4, moon: 4.4, rim: [.3, .5, 1.05], ex: 1.14, can: .22, tint: [.93, .98, 1.1] },
  adieu: { amb: ['#5a5278', .7], spot: ['#ffd4a0', 7.2], st: ['#ffb060', 1.1], fire: 2.4, moon: 3.4, rim: [.6, .45, .5], ex: 1.14, can: .35, tint: [1.02, .99, 1] },
  soie: { amb: ['#5a5a9c', .75], spot: ['#ffe2b8', 9], st: ['#ffd080', .8], fire: 3, moon: 3.6, rim: [.45, .45, 1], ex: 1.1, can: .7, tint: [.99, .99, 1.04] },
  soienuit: { amb: ['#3c4688', .62], spot: ['#a8b8f0', 6.4], st: ['#30d8c8', .8], fire: 1.6, moon: 4.4, rim: [.2, .6, 1], ex: 1.14, can: .3, tint: [.93, .99, 1.1] },
  aube: { amb: ['#8a7a9a', .75], spot: ['#ffdca8', 13], st: ['#ffd090', 1], fire: 6, moon: 3, rim: [.7, .5, .45], ex: 1.12, can: .9, tint: [1.04, 1, .97] },
};
export class Stage {
  constructor(canvas) {
    this.px = new PixelRenderer(canvas); const s = this.scene = new THREE.Scene(); s.background = C(.006, .005, .012); s.fog = new THREE.Fog('#0b0818', 3.6, 8.5);
    this.cam = new THREE.PerspectiveCamera(42, 16 / 9, .06, 14); this.camPos = V(0, 1.1, 2.6); this.camTgt = V(0, .3, -1); this.fov = 40; this.cam.position.copy(this.camPos);
    this.view = 'siege'; this.az = 0; this.el = .86; this.zoomC = 1; this.pan = V(0, 0, 0); this.panT = V(0, 0, 0); this.zoom = .92; this.talking = false; this.near = false; this.lx = this.ly = 0; this.mx = this.my = 0; this.shake = 0; this.t = 0; this.focusW = 0; this.over = null; this.flashV = 0; this.flashC = C(.6, .7, 1); this.fade = 0; this.fadeT = 1; this.beat = 0;
    const L = this.L = {}; L.amb = new THREE.HemisphereLight('#5a4a78', '#1c0f12', .6); L.spot = new THREE.SpotLight('#ffc98a', 9, 7, .52, .7, 1.4); L.spot.position.set(.45, 3.1, .75); L.spot.target.position.set(0, 0, -.12); L.spot.castShadow = true; L.spot.shadow.mapSize.setScalar(LEGER ? 512 : 1024); L.spot.shadow.camera.near = 1; L.spot.shadow.camera.far = 5; L.spot.shadow.bias = -.0012; L.spot.shadow.normalBias = .012; L.spot.shadow.radius = 2;
    L.st = new THREE.PointLight('#ffa040', 1, 3.2, 1.6); L.st.position.set(0, .42, .02); L.fire = new THREE.PointLight('#ff7424', 9, 6.5, 1.5); L.fire.position.set(0, -.1, -2.75); L.c1 = new THREE.PointLight('#ffa850', .55, 2.4, 1.7); L.c1.position.set(-.66, .36, -.6); L.c2 = new THREE.PointLight('#ffa850', .55, 2.4, 1.7); L.c2.position.set(.9, .36, .1); L.key = new THREE.PointLight('#ffb878', 1.7, 2.6, 1.4); L.key.position.set(-.35, 1.15, -.35); L.moon = new THREE.SpotLight('#6f9cff', 3, 8, .5, .8, .9); L.moon.position.set(2.7, 1.9, -3.3); L.moon.target.position.set(-.3, -.1, .3);
    for (const k in L) { s.add(L[k]); if (L[k].target) s.add(L[k].target); }
    this.cone = new THREE.Mesh(new THREE.CylinderGeometry(.1, 1.0, 3, 24, 1, true), glow('#ffcf90', .035)); this.cone.position.set(.12, 1.5, .2); this.cone.rotation.set(-.14, 0, .1); s.add(this.cone);
    this.mood = structuredClone(MOODS.salon); this.moodT = MOODS.salon; this.drop = 0; this.stagePulse = 0;
    this.add = new Particles(900, true); this.mist = new Particles(260, false); s.add(this.add.pts, this.mist.pts); this.waves = new Waves(s); this.dice = new Dice(s); this.motes = []; this.fogOn = 0; this.motesK = 0;
  }
  *build(hero) { // par étapes, pour l'écran de chargement
    yield 'On dresse la table'; this.room = buildRoom(this.scene); this.actors = {};
    for (const id of ['verrou', 'halgrim', 'grimjaw', 'elowen', 'sanchez']) { yield { verrou: 'Verrou cherche ses dés', halgrim: 'Halgrim vérifie la solidité des chaises', grimjaw: 'Grimjaw est déjà assis', elowen: 'Elowen salue les boiseries', sanchez: 'Sanchez accorde le silence' }[id]; const a = this.actors[id] = new Actor(id), [x, y, z, r] = seatPos(SEATS[id]); a.root.position.set(x, y + (id === 'halgrim' ? .03 : 0), z); a.root.rotation.y = r; this.scene.add(a.root); }
    for (const id of ['ranulf', 'kestrel', 'isolde']) { yield { ranulf: 'Ranulf note le nom du tavernier', kestrel: 'Kestrel a déjà fait le tour du bâtiment', isolde: 'Isolde a trois coups d’avance' }[id]; parts(id); }
    yield 'On plante Mireval'; this.mireval = buildMireval(); this.scene.add(this.mireval.g);
    yield 'On souffle les fioles'; this.crypt = buildCrypt(); this.scene.add(this.crypt.g); this.dio = null;
    yield 'On peint les figurines'; this.tokens = buildTokens(['grimjaw', 'halgrim', 'elowen', 'sanchez', 'ranulf', 'kestrel', 'isolde']); for (const k in this.tokens) this.scene.add(this.tokens[k].o); reveal.y.value = 0;
    yield 'On tire les portraits'; this.faces = {}; for (const id in SPECS) this.faces[id] = this.portrait(id); this.setHero(hero || 'ranulf'); this.table = Object.fromEntries(ROLES.map(r => [r, r]));
  }
  *buildArena() { if (this.arena) return; enroll(); for (const id of [...FOE_IDS, 'marguk']) { yield { bruska: 'Bruska aiguise la gauche en premier', vorgar: 'Vorgar arrive. Lentement', hurga: 'Hurga réchauffe ses pointes', tisk: 'Tisk cherche où souffler dans le cor', marguk: 'Marguk balaie. Il ne lève pas la tête' }[id]; parts(id); this.faces[id] = this.portrait(id); } yield 'On ratisse les cendres'; this.arena = buildArena(this.room); this.scene.add(this.arena.g); }
  *buildNom() { if (this.tente) return; yield* this.buildArena(); for (const id of NOM_IDS) { if (this.faces[id]) continue; yield { skarvold: 'On rouvre une tombe, poliment', autre: 'Quelqu’un attend, de l’autre côté de l’eau' }[id]; parts(id); this.faces[id] = this.portrait(id); } yield 'On tend la toile de la tente'; this.tente = buildTente(this.room); this.scene.add(this.tente.g); yield 'On fait couler la rivière'; this.riviere = buildRiviere(this.room); this.scene.add(this.riviere.g); }
  *asseoir(ids, dits) { inscrire(); for (const id of ids) { if (this.faces[id]) continue; yield dits[id]; parts(id); this.faces[id] = this.portrait(id); } }
  *buildFonderies() { if (this.course) return; yield* this.asseoir(COURSE_IDS, { fulmine: 'Madame Fulmine recompte ses doigts', fizzwick: 'Fizzwick vérifie une information. Après l’avoir dite', rivette: 'La commissaire Rivette taille sa craie', piston: 'La Baronne Piston accorde sa machine' }); yield 'On allume le haut fourneau'; this.course = buildCourse(this.room); this.scene.add(this.course.g); yield 'On ouvre un hangar fermé depuis longtemps'; this.hangar = buildHangar(); this.scene.add(this.hangar.g); }
  *buildConclave() { if (this.fleche) return; yield* this.asseoir(VOIX_IDS, { aurelian: 'Aurelian commence une phrase, et…', cassiopee: 'Dame Cassiopée sert le thé. Pas le sien', theodane: 'Théodane trouve ce chargement remarquable', perrine: 'Pardonnez-nous, c’est presque prêt', ellandre: 'Maître Ellandre annonce qu’il va arriver', seraphin: 'Séraphin se tait' }); yield 'On dresse la flèche'; this.fleche = buildFleche(); this.scene.add(this.fleche.g); yield 'On compte les sièges. Deux fois'; this.salle = buildSalle(); this.scene.add(this.salle.g); }
  *buildPhare() { if (this.phare) return; this.phare={}; for(const key of ['plaine','caravane','spirale','lentille']) { yield {plaine:'On pose les plaines',caravane:'On dispose les chariots',spirale:'On monte la spirale',lentille:'On taille la lentille'}[key]; const d=this.phare[key]=buildPhareScene(key); this.scene.add(d.g); } }
  *buildTonneau(){if(this.tonneau)return;this.tonneau={};for(const key of ['auberge','comptoir','memoires','mediation']){yield {auberge:'On rallume l’auberge',comptoir:'On dresse le comptoir',memoires:'On dispose les souvenirs',mediation:'On prépare la dernière table'}[key];const d=this.tonneau[key]=buildTonneauScene(key);this.scene.add(d.g)}}
  *buildMallette(){if(this.mallette)return;this.mallette={};for(const key of ['table','mallette','bascule','question']){yield {table:'On installe la table',mallette:'On ouvre la mallette',bascule:'On change de point de vue',question:'On pose le dé'}[key];const d=this.mallette[key]=buildMalletteScene(key);this.scene.add(d.g)}}
  *buildPiece(){if(this.piece)return;this.piece={};for(const key of ['theatre','coulisses','repetition','scene']){yield {theatre:'On lève les rideaux',coulisses:'On installe les coulisses',repetition:'On prépare la répétition',scene:'On allume la rampe'}[key];const d=this.piece[key]=buildPieceScene(key);this.scene.add(d.g)}}
  portrait(id) { const s = new THREE.Scene(), a = new Actor(id); s.background = { verrou: C(.05, .018, .07), grimjaw: C(.075, .02, .01), halgrim: C(.07, .035, .01), elowen: C(.012, .05, .03), sanchez: C(.05, .012, .075), ranulf: C(.015, .035, .065), marguk: C(.04, .04, .05), skarvold: C(.05, .02, .03), autre: C(.01, .03, .06), kestrel: C(.07, .04, .015), isolde: C(.03, .02, .08), fulmine: C(.08, .035, .012), fizzwick: C(.02, .045, .07), rivette: C(.05, .035, .03), piston: C(.07, .02, .05), aurelian: C(.04, .045, .07), cassiopee: C(.02, .035, .08), theodane: C(.07, .015, .035), perrine: C(.04, .03, .065), ellandre: C(.075, .025, .015), seraphin: C(.05, .055, .065) }[id] || C(.075, .012, .012); const k = new THREE.DirectionalLight('#ffd0a0', 2.7), r = new THREE.DirectionalLight('#6a8cff', 2.2); k.position.set(-1, 1.1, 1.6); r.position.set(1.4, .6, -1); s.add(a.root, k, r, new THREE.HemisphereLight('#8a7ab0', '#3a2018', 1)); a.look.set(-.3, .75, 2); for (let i = 0; i < 40; i++) a.update(.05, 0); s.updateMatrixWorld(true); const c = new THREE.PerspectiveCamera(24, 1, .1, 6), y = (a.spec.neck[1] + .155) * (a.spec.scale || 1); c.position.set(-.12, y + .03, 1.32 * (a.spec.scale || 1)); c.lookAt(0, y + .005, 0); return this.px.portrait(s, c, 96).toDataURL(); }
  setHero(id) { if (this.me) this.scene.remove(this.me.root); this.hero = id; const a = this.me = new Actor(id); this.actors.joueur = a; const [x, y, z, r] = seatPos(0); a.mine = 1; a.rest(); a.root.position.set(x, y, z + .02); a.root.rotation.y = r; this.scene.add(a.root); a.look.set(0, .2, 0); }
  setMood(n) { this.moodT = MOODS[n]; this.moodName = n; }
  // --- maquettes
  async show(d, dur = 2.4) { if (this.dio === d) return; if (this.dio) await this.hide(1.1); this.dio = d; d.g.visible = true; reveal.y.value = 0; await this.tween(dur, u => { reveal.y.value = u * 1.25; if (Math.random() < .6) this.add.emit({ n: 2, p: [0, .02 + u * .25, 0], spread: [.55, .02, .55], vel: [0, .25, 0], col: [[1.6, 1, .35], [1, .6, .2]], life: .7, size: .006 }); }); reveal.y.value = 3; }
  async hide(dur = 1.4) { const d = this.dio; if (!d) return; for (const k in this.tokens) this.tokens[k].o.visible = false; await this.tween(dur, u => reveal.y.value = 1.25 * (1 - u)); d.g.visible = false; this.dio = null; }
  tween(dur, f) { return new Promise(r => { (this.tw ||= []).push({ t: 0, dur: Math.max(.001, dur), f, r }); }); }
  wait(s) { return this.tween(s, () => { }); }
  party() { return [this.hero, ...ROLES.map(r => this.table[r])]; }
  // assoit quatre héros aux sièges des rôles ; les absents quittent la pièce, pas la mémoire
  setTable(table) {
    const C = this.chaises ||= {}; for (const id of ROLES) if (this.actors[id]) C[id] ||= this.actors[id]; for (const id in C) { this.scene.remove(C[id].root); delete this.actors[id]; }
    this.table = table; for (const r of ROLES) { const id = table[r], a = C[id] ||= new Actor(id), [x, y, z, ry] = seatPos(SEATS[r]); a.root.position.set(x, y + (id === 'halgrim' ? .03 : 0), z); a.root.rotation.y = ry; a.mood = 0; a.leanT = 0; a.rest(); this.actors[id] = a; this.scene.add(a.root); }
  }
  place(x, z, now, r = .058) { this.party().forEach((id, i) => { const T = this.tokens[id], a = i / 5 * Math.PI * 2 + .3, p = [x + Math.sin(a) * r, z + Math.cos(a) * r]; if (now || !T.o.visible) { T.o.visible = true; T.from = p; T.to = p; T.u = 1; T.pop = 0; } else { T.from = [T.o.position.x, T.o.position.z]; T.to = p; T.u = 0; T.delay = i * .09; } }); }
  setView(v) { this.view = v; this.onView?.(v); }
  focus(o, garde) { this.foc = o; if (!garde) this.plan = null; } // {p:Vector3, w, fov}
  // en gros plan, une figurine du groupe qui passe devant celle qui parle s'efface
  degage(p) { const q = this.plan; for (const id in this.tokens) { const o = this.tokens[id].o; let cache = false; if (p) { const dx = q.p.x - p.x, dz = q.p.z - p.z, l = Math.hypot(dx, dz), ox = o.position.x - p.x, oz = o.position.z - p.z, u = (ox * dx + oz * dz) / l, e = Math.abs(ox * dz - oz * dx) / l; cache = u < l - .03 && e < .1; } o.scale.setScalar(Math.max(.001, (o.scale.x + ((cache ? 0 : 1) - o.scale.x) * .2))); } }
  // gros plan : la caméra quitte la chaise et descend au ras des figurines. Il tient tant que parlent le meneur ou les figurines.
  gros(p, { az = .25, el = .36, d = .46, fov = 30, auto } = {}) { this.plan = this.calm || this.view !== 'siege' ? null : { p, az, el, d, fov, auto }; }
  dieCam(on) { this.over = on ? { p: V(0, .62, 1.22), t: V(0, .02, .8), fov: 25 } : null; }
  flash(v = 1, c = [.55, .7, 1.1]) { if (this.calm) v *= .2; this.flashV = Math.max(this.flashV, v); this.flashC.setRGB(...c); }
  finesse(h) { this.px.targetH = h; this.resize(); }
  resize() { const w = innerWidth, h = innerHeight; this.px.resize(w, h, Math.min(devicePixelRatio || 1, 3)); this.cam.aspect = this.px.w / this.px.h; this.add.m.uniforms.h.value = this.mist.m.uniforms.h.value = this.px.h; }
  headOf(id) { const a = this.actors[id]; return a ? a.head.getWorldPosition(V(0, 0, 0)).add(V(0, .16, 0)) : V(0, .2, 0); }
  project(p) { const v = V(...p).project(this.cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight, v.z < 1]; }
  update(dt) {
    if (this.arret > 0) { this.arret -= dt; dt *= this.calm ? 1 : .06; } // l'image retient son souffle sur un coup juste
    const t = this.t += dt, L = this.L, m = this.mood, T = this.moodT, k = 1 - Math.exp(-dt * 2.2), q8 = Math.floor(t * 9);
    if (this.tw) { const l = this.tw; this.tw = []; for (const w of l) { w.t += dt; const u = Math.min(1, w.t / w.dur); w.f(u); u < 1 ? this.tw.push(w) : w.r(); } }
    // humeur lumineuse
    const lc = (li, hex, i, f = 1) => { li.color.lerp(_c.set(hex), k); li.userData.i = (li.userData.i ?? i) + (i - (li.userData.i ?? i)) * k; li.intensity = li.userData.i * f; };
    const fl = .86 + .14 * Math.sin(q8 * 2.31) * Math.sin(q8 * 1.17), fl2 = .85 + .15 * Math.sin(q8 * 1.71 + 1);
    lc(L.amb, T.amb[0], T.amb[1] * 2.1); lc(L.spot, T.spot[0], T.spot[1]); lc(L.st, T.st[0], (this.dio ? T.st[1] : .25), .92 + .08 * Math.sin(t * 2.4) + this.stagePulse); lc(L.fire, '#ff7424', T.fire, fl); lc(L.c1, '#ffa850', .75 * T.can, fl2); lc(L.c2, '#ffa850', .75 * T.can, fl); lc(L.moon, '#6f9cff', T.moon * 2.2); lc(L.key, '#ffd2a4', .35 + 1.5 * Math.min(1, T.spot[1] / 7)); this.stagePulse *= Math.exp(-dt * 3);
    const R = rim.color.value; R.r += (T.rim[0] - R.r) * k; R.g += (T.rim[1] - R.g) * k; R.b += (T.rim[2] - R.b) * k; m.ex += (T.ex - m.ex) * k; for (let i = 0; i < 3; i++) m.tint[i] += (T.tint[i] - m.tint[i]) * k; m.can += (T.can - m.can) * k;
    if (this.drop > 0) { this.drop -= dt; const b = t * 174 / 60 / 2, p = this.calm ? .5 : .35 + .65 * (1 - (b % 1)); L.spot.color.setHSL((Math.floor(b) * .37) % 1, 1, .6); L.spot.intensity = 5 + 14 * p * p; L.st.color.setHSL((Math.floor(b) * .21 + .5) % 1, 1, .55); L.st.intensity = 4 * p; R.setHSL((b * .13) % 1, .9, .5); for (const id in this.actors) this.actors[id].nod = .09; }
    const u = this.px.grade.uniforms; u.expo.value = m.ex; u.tint.value.setRGB(...m.tint); this.fade += (this.fadeT - this.fade) * Math.min(1, dt * 2.5); u.fade.value = this.fade; this.flashV *= Math.exp(-dt * 7); u.flash.value.copy(this.flashC).multiplyScalar(this.flashV * .14); L.moon.intensity += this.flashV * 60; if (this.room) { const n = 1.05 + this.flashV * 5; this.room.night.material.color.setRGB(n, n * 1.05, n * 1.25); }
    if (this.room) { for (const [tx, o] of this.room.fire) tx.offset.x = ((q8 + o) % 8) / 8; this.room.candles.forEach((c, i) => { const v = m.can * (.92 + .08 * Math.sin(q8 * 2.1 + i * 2)); c.f.visible = m.can > .08 + i * .02; c.hl.material.opacity = .34 * v; c.f.scale.y = .085 * (.9 + .12 * Math.sin(q8 * 1.9 + i)); }); this.room.caseDice.forEach((d, i) => { d.rotation.y = t * .3 + i; d.position.y = .088 + Math.max(0, Math.sin(t * 1.1 + i * 1.7)) * .006; }); this.room.ring.rotation.y = t * .05; const rg = this.dio ? 1 : .25; this.room.ring.material.color.lerp(_c.set(T.st[0]).multiplyScalar(rg * (1.1 + .3 * Math.sin(t * 1.5) + this.stagePulse * 2)), k); this.room.ring.scale.y = this.dio ? 1 : .35; this.room.ray.material.uniforms.o.value = .05 + T.moon * .012 + this.flashV * .3; }
    this.cone.material.uniforms.c.value.lerp(_c.set(T.spot[0]), k); this.cone.material.uniforms.o.value = this.view !== 'siege' ? 0 : .006 + T.spot[1] * .0022;
    reveal.t.value = t; reveal.col.value.set(T.st[0]).multiplyScalar(1.8);
    if (this.dio) { this.dio.update(dt, t); if (reveal.y.value > 1) this.dio.vie?.(this, dt); }
    for (const id in this.tokens || {}) { const o = this.tokens[id]; if (!o.o.visible) continue; o.pop = Math.min(1, (o.pop ?? 1) + dt * 2.2); if (o.delay > 0) o.delay -= dt; else if (o.u < 1) { o.u = Math.min(1, o.u + dt / 1.1); } const e = o.u * o.u * (3 - 2 * o.u), x = o.from[0] + (o.to[0] - o.from[0]) * e, z = o.from[1] + (o.to[1] - o.from[1]) * e, w = o.u < 1; o.o.position.set(x, .026 + (w ? Math.abs(Math.sin(o.u * Math.PI * 5)) * .022 : 0) + (1 - o.pop) ** 2 * .3, z); if (w) { o.o.rotation.y = Math.atan2(o.to[0] - o.from[0], o.to[1] - o.from[1]); if (Math.floor(o.u * 5) !== o.st) { o.st = Math.floor(o.u * 5); this.onStep?.(); } } }
    for (const id in this.actors || {}) this.actors[id].update(dt, t);
    this.onFrame?.(dt);
    // particules continues
    if (this.room) { if (Math.random() < dt * 14) this.add.emit({ p: [0, -.35, -2.95], spread: [.4, .1, .05], vel: [0, .55, .12], jit: [.12, .25, .1], col: [[2, .9, .2], [1.8, .45, .1]], life: 1.5, size: .012, wob: .12 }); if (Math.random() < dt * 9) this.add.emit({ p: [.1, .9, -.3], spread: [1.6, .8, 1.5], vel: [.01, -.012, 0], col: [[.5, .38, .22], [.3, .3, .45]], life: 7, size: .005, wob: .03 });
      if (this.dio === this.mireval && reveal.y.value > 1) { if (Math.random() < dt * 9) { const s = [[-.12, .37, -.42], [.33, .22, -.3], [-.4, .24, -.31], [.17, .24, -.46]][Math.floor(Math.random() * 4)]; this.mist.emit({ p: s, spread: [.006, 0, .006], vel: [.02, .06, 0], col: [[.3, .28, .36], [.42, .38, .44]], life: 2.2, size: .013, grow: 1.6, a: .8 }); } if (Math.random() < dt * 5) this.add.emit({ p: [this.mireval.forge[0] - .02, .07, this.mireval.forge[1]], spread: [.02, .01, .02], vel: [0, .1, 0], jit: [.04, .05, .04], col: [[2.2, .9, .2]], life: .8, size: .005 }); }
      if (this.dio === this.crypt && reveal.y.value > 1 && Math.random() < dt * 16 * this.crypt.power) this.add.emit({ p: [0, .16, -.05], spread: [.5, .16, .45], vel: [0, .025, 0], col: [[.2, 1.1, .95], [.9, .6, .2], [.6, .3, 1]], life: 3, size: .005, wob: .03, swirl: .1 });
      if (this.dio === this.mireval && this.dio && reveal.y.value > 1) { if (this.moodName === 'crepuscule' && Math.random() < dt * 5) this.add.emit({ p: [0, .22, 0], spread: [.5, .06, .5], vel: [.03, -.045, .01], col: [[.9, .34, .1], [.8, .5, .14], [.55, .2, .1]], life: 4.5, size: .007, wob: .09, floor: .03 }); if (this.moodName === 'nuit' && Math.random() < dt * 6) this.add.emit({ p: [0, .09, 0], spread: [.5, .05, .5], vel: [0, .008, 0], col: [[.7, 1.5, .4], [1.2, 1.3, .4]], life: 3, size: .0055, wob: .07 }); }
      if (this.dio && this.dio === this.tente && reveal.y.value > 1) { if (Math.random() < dt * 9) this.add.emit({ p: [-.02, .22, -.04], spread: [.12, .16, .12], vel: [0, -.012, 0], col: [[.5, .55, .8], [.35, .35, .5]], life: 4, size: .0045, wob: .03 }); const [x, z] = this.tente.brasero; if (Math.random() < dt * 8) this.add.emit({ p: [x, .14, z], spread: [.02, .01, .02], vel: [0, .13, 0], jit: [.03, .05, .03], col: [[2, .8, .2]], life: 1, size: .005, wob: .05 }); if (Math.random() < dt * 14 * this.tente.voix) this.add.emit({ p: [0, .13, -.04], spread: [.03, .01, .03], vel: [0, .06, 0], col: [[1.6, .9, .4], [1, .8, .7]], life: 2.2, size: .005, swirl: .9 }); }
      if (this.dio && this.dio === this.riviere && reveal.y.value > 1) { const n = this.moodName === 'veille'; if (Math.random() < dt * (n ? 9 : 4)) { const x = Math.random() * 1.1 - .55; this.mist.emit({ p: [x, .034, -.09 + Math.sin(x * 5.2) * .035 + x * .06], spread: [.03, .004, .07], vel: [.03, .003, 0], col: n ? [[.36, .46, .7], [.26, .34, .56]] : [[.6, .62, .66]], life: 3.4, size: .04, grow: .9, a: .09 }); } if (n && Math.random() < dt * 6) this.add.emit({ p: [0, .07, -.05], spread: [.5, .04, .45], vel: [0, .006, 0], col: [[.6, 1.4, .5], [.5, 1, 1.4]], life: 3, size: .005, wob: .06 }); for (const [x, z] of [[.371, .197], [-.371, .197]]) if (Math.random() < dt * 4) this.add.emit({ p: [x, .08, z], spread: [.012, .01, .012], vel: [0, .12, 0], jit: [.03, .05, .03], col: [[2, .8, .2]], life: 1, size: .0045, wob: .06 }); }
      if (this.dio && this.dio === this.arena && !this.onFrame && Math.random() < dt * 8) this.add.emit({ p: [0, .1, 0], spread: [.55, .1, .5], vel: [0, .05, 0], col: [[1.8, .6, .15], [.6, .5, .55]], life: 2.6, size: .005, wob: .05 });
      if (this.fogOn > 0 && Math.random() < dt * 26 * this.fogOn) { const a = Math.random() * 6.3, r = .3 + Math.random() * .33; this.mist.emit({ p: [Math.sin(a) * r, .035, Math.cos(a) * r], spread: [.02, .008, .02], vel: [Math.cos(a) * .03, .004, -Math.sin(a) * .03], col: [[.3, .34, .5], [.2, .24, .4], [.42, .46, .62]], life: 3.4, size: .055, grow: 1.1, a: .13 }); } }
    this.add.update(dt, t); this.mist.update(dt, t); this.waves.update(dt); this.dice.update(dt);
    // caméra
    this.lx += (this.mx - this.lx) * Math.min(1, dt * 5); this.ly += (this.my - this.ly) * Math.min(1, dt * 5); this.pan.lerp(this.panT, Math.min(1, dt * 2.6)); let p, g, f; const narrow = Math.max(0, 1.6 - this.cam.aspect);
    if (this.view === 'carte') { const nr = Math.max(0, 1.5 - this.cam.aspect), d = (1.62 + nr * .95) * this.zoomC, a = this.az + this.lx * .05, e = this.el, c = this.pan; p = V(c.x + Math.sin(a) * Math.cos(e) * d, Math.sin(e) * d, c.z + Math.cos(a) * Math.cos(e) * d); const dn = this.padB ?? .07; g = V(c.x + Math.sin(a) * dn, .02, c.z + Math.cos(a) * dn); f = 38; }
    else if (this.view === 'dessus') { const z = this.zoom * (this.near ? .82 : 1); p = V(this.lx * .35, 3.02 * z + narrow, .5 * z + this.ly * .2); g = V(this.lx * .28, 0, -.03 + this.ly * .28); f = 42; }
    else { p = V(this.lx * .1, .84 + Math.sin(t * .55) * .008, 1.62 + narrow * .4); const yaw = this.lx * .62, pit = (this.talking ? (this.dio ? -.375 : -.3) : -.268) - this.ly * .3 + Math.sin(t * .4) * .002; g = V(p.x + Math.sin(yaw) * 2, p.y + Math.tan(pit) * 2, p.z - Math.cos(yaw) * 2); f = 43; }
    if (this.foc && !this.over && this.view !== 'carte') { const w = this.foc.w ?? .55; if (this.view === 'siege') { const d = this.foc.p.clone().sub(p).normalize().multiplyScalar(2); g.lerp(p.clone().add(d), w); f += ((this.foc.fov ?? 33) - f) * Math.min(1, w * 1.3); p.lerp(this.foc.p, .1 * w); } else { g.lerp(V(this.foc.p.x, 0, this.foc.p.z), .22 * w); f -= 3 * w; } }
    if (this.plan && this.view === 'siege') { const q = this.plan, d = q.d * (1 + narrow * .32), a = q.az + this.lx * .12 + Math.sin(t * .22) * .025, e = q.el - this.ly * .06; g = V(q.p.x, q.p.y - d * .045, q.p.z); p = V(q.p.x + Math.sin(a) * Math.cos(e) * d, Math.max(.05, q.p.y + Math.sin(e) * d), q.p.z + Math.cos(a) * Math.cos(e) * d); f = q.fov; }
    this.degage(this.plan && this.view === 'siege' ? p : null);
    if (this.over) { p = this.over.p.clone(); g = this.over.t.clone(); f = this.over.fov; }
    const ck = 1 - Math.exp(-dt * (this.over ? 5 : 2.9)); this.camPos.lerp(p, ck); this.camTgt.lerp(g, ck); this.fov += (f - this.fov) * ck; this.shake *= Math.exp(-dt * 5);
    this.cam.position.copy(this.camPos); if (this.shake > .001 && !this.calm) this.cam.position.add(V((Math.random() - .5) * this.shake * .05, (Math.random() - .5) * this.shake * .05, 0)); this.cam.fov = this.fov; this.cam.updateProjectionMatrix(); this.cam.lookAt(this.camTgt);
    if (this.me) { const top = this.camPos.y > 1.35; this.me.torso.children[0].visible = top; this.me.head.visible = top; for (const a of this.me.arms) a.u.visible = top; }
  }
  // l'ombre ne suit qu'une image sur deux (trois sur téléphone) : la seule lampe qui en porte ne bouge pas
  render() { const s = this.px.gl.shadowMap; s.autoUpdate = false; if ((this.nImg = (this.nImg || 0) + 1) % (this.pasOmbre ?? (LEGER ? 3 : 2)) === 0 || this.nImg < 4) s.needsUpdate = true; this.px.render(this.scene, this.cam); }
}
const _c = new THREE.Color();
export { pol };
