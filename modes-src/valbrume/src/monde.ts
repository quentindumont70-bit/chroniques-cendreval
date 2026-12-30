/**
 * Valbrume, monde ouvert : lieux, solides, planchers, eau, arbres et règle de déplacement. Fonctions pures, sans three : testées sous Node.
 * Le relief est dans relief-vallee.ts, les modèles dans bake/monde.ts, les règles de jeu dans demo/. Noms et textes = PROPOSITIONS.
 */
import {HABITANTS} from './reglages-vallee.ts';
import {axe, BANC, BOIS, bruit, CERCLE, cheminVallee, CITADELLE, ecartVallee, ILE, LAC, largeurVallee, lisse, MAISONS, PONT, PORTE, PUITS, reliefVallee, RUISSEAU, solVallee, TOUR, VOLUMES} from './relief-vallee.ts';

export type Lieu = {id: string; nom: string; x: number; z: number; /** rayon de découverte */ r: number; /** ce que dit la première arrivée */ dit: string};
export const MOULIN = {x: 47, z: RUISSEAU.z(47) - 8.6}, STELE = {x: -130, z: -226}, CABANE = {x: 262, z: -160}, ARBRE = {x: -222, z: -268};
/** L'ordre juste est celui de la stèle : la plus grave d'abord. */
export const CLOCHES = [{x: -168, z: -206, note: 196}, {x: -212, z: -222, note: 147}, {x: -180, z: -262, note: 262}], ORDRE = [1, 0, 2];
export const LIEUX_MONDE: Lieu[] = [
  {id: 'village', nom: 'Valbrume', x: axe(-135), z: -135, r: 26, dit: 'Le village. Le même midi depuis longtemps.'},
  {id: 'moulin', nom: 'Le moulin arrêté', x: MOULIN.x, z: MOULIN.z, r: 15, dit: 'L’eau coule. La roue, non.'},
  {id: 'lac', nom: 'Le lac de l’anneau noyé', x: LAC.x - 40, z: LAC.z + 8, r: 30, dit: 'Un morceau de l’anneau est tombé ici. L’eau s’est refermée dessus.'},
  {id: 'bois', nom: 'Le bois des Sonneurs', x: BOIS.x + 38, z: BOIS.z + 4, r: 30, dit: 'Trois cloches, pas de clocher. Quelqu’un les a pendues aux arbres.'},
  {id: 'tour', nom: 'La tour du Guet', x: TOUR.x, z: TOUR.z, r: 20, dit: 'De là-haut, on devait voir venir. On n’a rien vu.'},
  {id: 'banc', nom: 'Le banc d’en haut', x: BANC.x, z: BANC.z, r: 10, dit: 'Un banc, face à la citadelle. L’herbe autour n’est pas foulée.'},
  {id: 'cercle', nom: 'Les pierres debout', x: CERCLE.x, z: CERCLE.z, r: 13, dit: 'Neuf pierres. Aucune ne fait d’ombre du bon côté.'},
  {id: 'porte', nom: 'La porte de la citadelle', x: PORTE.x, z: PORTE.z + 6, r: 17, dit: 'La citadelle a poussé dans l’anneau. Sa porte attend qu’on le lui rende.'},
];
export type EclatId = 'lac' | 'bois' | 'tour';
/** Hauteur du sommet de la tour, au-dessus de son pied. */
export const HTOUR = 15, YTOUR = reliefVallee(TOUR.x, TOUR.z);
export const ECLATS: Record<EclatId, {x: number; z: number; y: number; nom: string}> = {
  lac: {x: ILE.x, z: ILE.z, y: reliefVallee(ILE.x, ILE.z), nom: 'Éclat noyé'}, bois: {x: BOIS.x, z: BOIS.z, y: reliefVallee(BOIS.x, BOIS.z), nom: 'Éclat sonnant'}, tour: {x: TOUR.x, z: TOUR.z, y: YTOUR + HTOUR, nom: 'Éclat guetteur'}};
/** Braises : repos, retour après une chute, voyage. */
export const FEUX = [{id: 'pont', nom: 'Braise du couvert', x: axe(-77) + 4.6, z: -77}, {id: 'village', nom: 'Braise du village', x: axe(-167) - 3.8, z: -167}, {id: 'lac', nom: 'Braise du lac', x: 156, z: -122}, {id: 'bois', nom: 'Braise des Sonneurs', x: -112, z: -219}, {id: 'porte', nom: 'Braise de l’esplanade', x: -3, z: -303}].map(f => ({...f, y: reliefVallee(f.x, f.z)}));
/** Traqueurs : tanières. nuit = seulement quand le soir est tombé. */
export const TANIERES: {x: number; z: number; nuit?: boolean}[] = [[100, -100], [106, -108], [112, -98], [44, -226], [70, -222], [66, -262], [-120, -205], [-196, -246], [-206, -240], [-60, -262], [-54, -274], [205, -84]].map(([x, z]) => ({x, z})).concat([[20, -238], [2, -262], [-30, -215], [36, -190], [180, -104], [-92, -190]].map(([x, z]) => ({x, z, nuit: true})));

/* ——— solides : disques et boîtes tournées, avec un bas et un haut. On marche sur le haut, on bute contre le côté. */
export type Solide = {x: number; z: number; r?: number; w?: number; d?: number; c: number; s: number; bas: number; haut: number};
export const SOLIDES: Solide[] = [];
const y0 = reliefVallee, disque = (x: number, z: number, r: number, bas: number, haut: number) => SOLIDES.push({x, z, r, c: 1, s: 0, bas, haut}), boite = (x: number, z: number, w: number, d: number, a: number, bas: number, haut: number) => SOLIDES.push({x, z, w: w / 2, d: d / 2, c: Math.cos(a), s: Math.sin(a), bas, haut});
for (const b of VOLUMES) { const maison = MAISONS.some(m => m[0] === b.x && m[1] === b.z); boite(b.x, b.z, b.w, b.d, 0, -99, y0(b.x, b.z) + (maison ? 7 : b.w === 2.5 ? 1.1 : 1.9)); }
for (const [x, z, a, s] of MAISONS.filter(m => m[1] <= -175)) boite(x, z, 6 * s, 8.4 * s, a, -99, y0(x, z) + 7 * s);
{ const cx = axe(-176) + 21, cz = -205, a = .35; boite(cx, cz, 8.6, 17, a, -99, 0); boite(cx + Math.sin(a) * 10.5, cz + Math.cos(a) * 10.5, 6.2, 6.2, a, -99, 0); } // chapelle et clocher
/** Angle et hauteur de la marche i de l'escalier de la tour : deux tours complets à l'extérieur du fût. */
export const NMARCHES = 40, PIED = reliefVallee(TOUR.x + Math.cos(.6) * 5.1, TOUR.z + Math.sin(.6) * 5.1), marcheTour = (i: number) => { const a = .6 + i / NMARCHES * Math.PI * 4; return {a, x: TOUR.x + Math.cos(a) * 5.1, z: TOUR.z + Math.sin(a) * 5.1, y: PIED + (i + 1) / NMARCHES * (YTOUR + HTOUR - PIED)}; };
disque(TOUR.x, TOUR.z, 4, YTOUR - 3, YTOUR + HTOUR); for (let i = 0; i < NMARCHES; i++) { const m = marcheTour(i); boite(m.x, m.z, 2.4, 1.85, -m.a, m.y - .45, m.y); }
export const ROUE = {x: MOULIN.x - 4.2, z: MOULIN.z + 5.4, r: 3.1}, YMOULIN = y0(MOULIN.x, MOULIN.z);
boite(MOULIN.x, MOULIN.z, 7.4, 7, 0, -99, YMOULIN + 10); boite(ROUE.x, ROUE.z, 6, 1.3, 0, -99, YMOULIN + 3);
boite(CABANE.x, CABANE.z, 5.2, 4.6, .5, -99, y0(CABANE.x, CABANE.z) + 4.6); disque(ARBRE.x, ARBRE.z, 3, -99, 40);
for (const c of CLOCHES) for (const s of [-1, 1]) disque(c.x + s * 1.5, c.z, .24, -99, y0(c.x, c.z) + 3.4); boite(STELE.x, STELE.z, 1.3, .5, .9, -99, y0(STELE.x, STELE.z) + 2.2);
for (let i = 0; i < 9; i++) { const a = i / 9 * 6.2832; disque(CERCLE.x + Math.cos(a) * 8, CERCLE.z + Math.sin(a) * 8, .75, -99, y0(CERCLE.x + Math.cos(a) * 8, CERCLE.z + Math.sin(a) * 8) + 3); }
boite(BANC.x, BANC.z, 1.9, .5, 0, -99, y0(BANC.x, BANC.z) + .5); for (const f of FEUX) disque(f.x, f.z, .6, -99, f.y + .5);
/** Pierres de gué vers l'île : on saute de l'une à l'autre, ou on nage. */
export const GUE = Array.from({length: 11}, (_, i) => ({x: 167 + i * 3.75, z: -125 - i * .62 + Math.sin(i * 1.7) * 1.1, r: .95 + .25 * Math.abs(Math.sin(i * 2.3)), y: LAC.y + .3 + .12 * Math.sin(i * 3.1)})); for (const g of GUE) disque(g.x, g.z, g.r, -99, g.y);
/** Porte de la citadelle : deux piles et la porte elle-même. */
for (const s of [-1, 1]) boite(PORTE.x + s * 7.2, PORTE.z - 12, 6.6, 5, 0, -99, 30); boite(PORTE.x, PORTE.z - 12.6, 8.2, 2, 0, -99, 30);
{ const u = PONT.long / 2; for (const s of [-1, 1]) boite(PONT.x + s * (PONT.large / 2 + .12), PONT.z, .42, PONT.long, 0, y0(PONT.x, PONT.z) - 3, solVallee(PONT.x, PONT.z) + .5); void u; }
/** La porte du seuil : muraille de part et d'autre de l'anneau. */
for (const s of [-1, 1]) boite(s * 9.5, 3.2, 13.6, 2.4, 0, -99, 40);

/* ——— arbres et rochers : même liste partout, la qualité ne change que les versants lointains */
export type Arbre = {x: number; z: number; y: number; h: number; genre: 0 | 1 | 2; rampe: 'pin' | 'feuillu' | 'herbe'};
const sentiers: [number, number][][] = [
  [[axe(-116), -113], [24, -106], [38, -108], [60, -101], [84, -103], [112, -106], [140, -114], [156, -118], [166, -124]],
  [[axe(-160), -160], [-34, -176], [-62, -198], [-92, -214], [-122, -222], [-150, -228], [-184, -232]],
  [[axe(-196), -196], [14, -214], [36, -232], [46, -240], [54, -240.5]],
  [[axe(-131) - 5, -131], [-28, -134], [-46, -128], [-60, -131], [-65, -133]],
  [[axe(-250), -250], [-28, -258], [-51, -266]], [[166, -124], [182, -88], [222, -82], [252, -104], [262, -140], [259, -156]],
];
const BORNES = sentiers.map(L => [Math.min(...L.map(p => p[0])) - 4, Math.max(...L.map(p => p[0])) + 4, Math.min(...L.map(p => p[1])) - 4, Math.max(...L.map(p => p[1])) + 4]);
/** Distance au sentier le plus proche (9 au-delà de quelques mètres). */
export function distSentier(x: number, z: number) { let b = 9; sentiers.forEach((L, k) => { const B = BORNES[k]; if (x < B[0] || x > B[1] || z < B[2] || z > B[3]) return; for (let i = 0; i < L.length - 1; i++) { const [ax, az] = L[i], u = L[i + 1][0] - ax, v = L[i + 1][1] - az, t = Math.min(1, Math.max(0, ((x - ax) * u + (z - az) * v) / (u * u + v * v))); b = Math.min(b, Math.hypot(x - ax - u * t, z - az - v * t)); } }); return b; }
/** Poids de terre battue : le grand chemin, les sentiers, l'esplanade, le tour des feux. */
export function cheminMonde(x: number, z: number) {
  let c = z > -258 ? cheminVallee(x, z) : 0; const g = (bruit(x * .9, z * .9) - .5) * .8, d = distSentier(x, z); if (d < 3) c = Math.max(c, .92 * (1 - lisse(.8, 1.7, d + g)));
  if (z < -250) { const u = z - PORTE.z, m = Math.abs(x - PORTE.x - (axe(z) - PORTE.x) * lisse(8, 60, u)); if (u > 4) c = Math.max(c, 1 - lisse(1.5, 2.6, m + g)); c = Math.max(c, 1 - lisse(8, 11, Math.hypot(x - PORTE.x, u) + g * 3)); }
  for (const f of FEUX) { const q = Math.abs(x - f.x) + Math.abs(z - f.z); if (q < 6) c = Math.max(c, 1 - lisse(1.6, 2.6, Math.hypot(x - f.x, z - f.z) + g)); } if (Math.abs(x - BOIS.x) < 9 && Math.abs(z - BOIS.z) < 9) c = Math.max(c, 1 - lisse(4, 6, Math.hypot(x - BOIS.x, z - BOIS.z) + g)); return c;
}
/** Niveau de l'eau ici, ou −999. */
export function eauMonde(x: number, z: number) { return Math.hypot(x - LAC.x, z - LAC.z) < 66 || (x > -128 && x < 178 && Math.abs(z - RUISSEAU.z(x)) < 3.4) ? LAC.y : -999; }
const libre = (x: number, z: number, m: number) => !MAISONS.some(h => Math.hypot(x - h[0], z - h[1]) < m + 5) && Math.hypot(x - axe(-176) - 21, z + 202) > 14 && [[TOUR, 11], [MOULIN, 10], [BANC, 8], [CERCLE, 13], [PORTE, 22], [CABANE, 7], [ARBRE, 9], [BOIS, 9], [STELE, 4], ...CLOCHES.map(c => [c, 4.5] as const), ...FEUX.map(f => [f, 4.5] as const)].every(([p, r]) => Math.hypot(x - (p as {x: number}).x, z - (p as {z: number}).z) > (r as number) + m * .5) && !HABITANTS.some(h => Math.hypot(x - axe(h.z) - h.x, z - h.z) < 3);
export const ARBRES: Arbre[] = [], ROCHERS: {x: number; z: number; y: number; s: number; v: number; a: number}[] = [];
{ let g = 1; const al = () => { g = (g * 16807) % 2147483647; return g / 2147483647; }, mouille = (x: number, z: number) => eauMonde(x, z) > y0(x, z) - .35;
  // semis sur une grille secouée : plus dense dans le bois et sur les coteaux, clairsemé près du village
  for (let gz = 0; gz > -372; gz -= 4.1) for (let gx = -300; gx < 330; gx += 4.1) {
    const x = gx + (al() - .5) * 3.8, z = gz + (al() - .5) * 3.8, e = ecartVallee(x, z), p = al(), t = al(), v = al(); if (e > 62 || z > -6) continue; const da = Math.abs(x - axe(z)); if (z > -175 && da < largeurVallee(z) + 3) continue;
    const bois = 1 - lisse(48, 86, Math.hypot(x - BOIS.x, z - BOIS.z)), coteau = lisse(-12, 14, e), touffe = bruit(x * .045 + 7, z * .045), dens = Math.max(bois * .34, coteau * (.3 + .38 * lisse(.35, .6, touffe)), .3 * lisse(.62, .78, touffe) * lisse(16, 30, da)); if (p > dens) continue;
    if ((z < BANC.z && z > BANC.z - 70 && Math.abs(x - BANC.x) < 6 + (BANC.z - z) * .55) || distSentier(x, z) < 2.8 || !libre(x, z, 2) || mouille(x, z) || (z < -240 && Math.abs(x - axe(z)) < 7)) continue; const y = y0(x, z), pente = Math.hypot(y0(x + 1.5, z) - y, y0(x, z + 1.5) - y) / 1.5; if (pente > .95) continue;
    const pin = t < .5 + .3 * coteau + .25 * bois; ARBRES.push(pin ? {x, z, y, h: 9 + v * 9 + bois * 4, genre: v < .5 ? 0 : 1, rampe: 'pin'} : {x, z, y, h: 4.5 + v * 5, genre: 2, rampe: v < .8 ? 'feuillu' : 'herbe'}); }
  for (let i = 0; i < 900; i++) { const x = -290 + al() * 590, z = -10 - al() * 345, e = ecartVallee(x, z), s = .45 + al() ** 3 * 2.4, v = Math.floor(al() * 3), a = al() * 6.28; if (e > 50 || al() > .22 + .5 * lisse(0, 25, e) || distSentier(x, z) < 2.2 + s || cheminMonde(x, z) > .02 || !libre(x, z, 1 + s) || (z > -190 && Math.abs(x - axe(z)) < largeurVallee(z) + 2)) continue; ROCHERS.push({x, z, y: y0(x, z), s, v, a}); }
  for (const r of ROCHERS) if (r.s > .7) disque(r.x, r.z, r.s * .82, -99, r.y + r.s * .62); for (const t of ARBRES) disque(t.x, t.z, t.genre === 2 ? .3 : .42, -99, t.y + 5); }

/* ——— grille de recherche */
const MAILLE = 6, grille = new Map<number, Solide[]>(), cle = (i: number, j: number) => i * 4096 + j;
for (const s of SOLIDES) { const R = s.r ?? Math.hypot(s.w!, s.d!); for (let i = Math.floor((s.x - R) / MAILLE); i <= Math.floor((s.x + R) / MAILLE); i++) for (let j = Math.floor((s.z - R) / MAILLE); j <= Math.floor((s.z + R) / MAILLE); j++) { const k = cle(i, j); let L = grille.get(k); if (!L) grille.set(k, L = []); L.push(s); } }
function* autour(x: number, z: number, r: number) { const vus = new Set<Solide>(); for (let i = Math.floor((x - r) / MAILLE); i <= Math.floor((x + r) / MAILLE); i++) for (let j = Math.floor((z - r) / MAILLE); j <= Math.floor((z + r) / MAILLE); j++) for (const s of grille.get(cle(i, j)) ?? []) if (!vus.has(s)) { vus.add(s); yield s; } }
const MARCHE = .62, TAILLE = 1.7;
/** Sol sous les pieds pour quelqu'un dont les pieds sont à la hauteur y : relief, tablier du pont, marches, rochers. */
export function solMonde(x: number, z: number, y = 1e9) { let h = solVallee(x, z); if (y > 1e8) return h; for (const s of autour(x, z, 0)) if (s.haut > h && s.haut <= y + MARCHE && dedans(s, x, z, .12)) h = s.haut; return h; }
const dedans = (s: Solide, x: number, z: number, m: number) => { const u = x - s.x, v = z - s.z; return s.r !== undefined ? u * u + v * v < (s.r + m) ** 2 : Math.abs(u * s.c - v * s.s) < s.w! + m && Math.abs(u * s.s + v * s.c) < s.d! + m; };
export const LIMITE = 47;
/** Déplace un corps de rayon r, pieds à y, de (x0, z0) vers (x, z) : solides, pentes trop raides, bord du monde. Rend la place permise. */
export function bougerMonde(x0: number, z0: number, x: number, z: number, y: number, r = .4, auSol = true): [number, number] {
  for (let tour = 0; tour < 2; tour++) for (const s of autour(x, z, r)) { if (s.haut <= y + MARCHE || s.bas >= y + TAILLE || !dedans(s, x, z, r)) continue; const u = x - s.x, v = z - s.z;
    if (s.r !== undefined) { const l = Math.hypot(u, v) || 1e-4; x = s.x + u / l * (s.r + r); z = s.z + v / l * (s.r + r); }
    else { let a = u * s.c - v * s.s, b = u * s.s + v * s.c; const pa = s.w! + r - Math.abs(a), pb = s.d! + r - Math.abs(b); if (pa < pb) a += pa * Math.sign(a || 1); else b += pb * Math.sign(b || 1); x = s.x + a * s.c + b * s.s; z = s.z - a * s.s + b * s.c; } }
  const e = Math.max(ecartVallee(x, z), -z - 300 + (Math.abs(x - PORTE.x) < 14 ? 0 : 6)); if (z < -200 && -z - 300 > 24) z = -324; if (z > 1.2) z = 1.2; if (e > LIMITE) { const k = .5, gx = ecartVallee(x + k, z) - ecartVallee(x - k, z), gz = ecartVallee(x, z + k) - ecartVallee(x, z - k), n = Math.hypot(gx, gz) || 1; x -= gx / n * (e - LIMITE); z -= gz / n * (e - LIMITE); }
  if (auSol) { // pente trop raide vers le haut : on glisse le long
    const raide = (X: number, Z: number) => { const d = Math.hypot(X - x0, Z - z0); if (d < 1e-5) return false; const k = .45 / d; return reliefVallee(x0 + (X - x0) * k, z0 + (Z - z0) * k) - reliefVallee(x0, z0) > .45 * 1.25; };
    if (raide(x, z) && solMonde(x, z, y) <= solVallee(x, z) + .01) { if (!raide(x, z0)) z = z0; else if (!raide(x0, z)) x = x0; else { x = x0; z = z0; } } }
  return [x, z];
}
/** Une ligne droite est-elle libre de gros obstacles ? (regard des traqueurs) */
export function vue(x0: number, z0: number, x1: number, z1: number, y: number) { const d = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(d / 1.5); for (let i = 1; i < n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n; if (reliefVallee(x, z) > y + 1.4) return false; for (const s of autour(x, z, 0)) if (s.haut > y + 1.4 && s.bas < y && dedans(s, x, z, 0)) return false; } return true; }
export {axe, BANC, BOIS, CERCLE, CITADELLE, ecartVallee, ILE, LAC, PONT, PORTE, PUITS, reliefVallee, RUISSEAU, TOUR};

/* ——— sous le puits : une galerie qui descend, puis une salle. Loin derrière la porte, jamais visible de la vallée. */
export const GROTTE = {x: 0, z: 120, y: -60};
export const axeGrotte = (t: number): [x: number, z: number, y: number, r: number] => { const u = Math.min(1, Math.max(0, t)); return [GROTTE.x + Math.sin(u * 5) * 6, GROTTE.z + u * 58, GROTTE.y - 7 * lisse(.05, .8, u), 2.3 + 7.2 * lisse(.62, .84, u) - 3 * lisse(.95, 1, u)]; };
export const solGrotte = (x: number, z: number) => { const t = (z - GROTTE.z) / 58, [cx, , y, r] = axeGrotte(t), d = Math.abs(x - cx) / r; return y + .9 * Math.max(0, d - .45) ** 2 + (bruit(x * .5, z * .5) - .5) * .25; };
export function bornerGrotte(x: number, z: number): [number, number] { z = Math.min(GROTTE.z + 50, Math.max(GROTTE.z + .8, z)); const [cx, , , r] = axeGrotte((z - GROTTE.z) / 58), m = r - .75; return [Math.min(cx + m, Math.max(cx - m, x)), z]; }
