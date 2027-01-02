// Figurines procédurales : silhouettes, armes, poses clés. La liste et les noms viennent du roster de play.html.
(() => { 'use strict'; const { BOITE, CYL, CONE, BOULE, ANNEAU } = window.M1_3D; let FICHES = {};
// Animation par poses clés. Chaque geste a une anticipation (A) et un contact (B) ; l'instant B tombe exactement quand la simulation frappe.
// r torsion, p inclinaison, d/g bras droit et gauche, z écart du bras droit, y hauteur du bassin, s rotation complète.
const P = (r = 0, p = 0, d = null, g = null, z = 0, y = 0) => ({ r, p, d, g, z, y });
const GESTE = {
  taille: [P(0.95, -0.12, -1.9, -0.4, 0.95), P(-0.95, 0.26, -1.15, 0.35, -0.6)], revers: [P(-0.9, -0.05, -1.25, 0.2, -0.75), P(0.85, 0.2, -1.2, -0.5, 1)],
  estoc: [P(0.75, -0.08, 0.55, -1.2, 0.15), P(-0.65, 0.4, -1.65, 0.6, -0.1)], ecrase: [P(0.1, -0.38, -3.05, -2.95, 0, 0.1), P(-0.1, 0.62, -0.72, -0.72, 0, -0.17)],
  tourne: [P(0.6, 0, -1.4, -1.2, 1), P(-0.3, 0.14, -1.45, -1.3, 1.3)], sol: [P(0, -0.3, -2.95, -2.95, 0.2, 0.22), P(0, 0.72, -0.5, -0.5, 0.2, -0.27)],
  tir: [P(0.45, -0.1, -0.5, -0.6), P(-0.35, 0.22, -1.75, -0.2)], lance: [P(0.7, -0.24, -2.75, -0.9, 0.3), P(-0.55, 0.36, -1.1, 0.4, -0.1)],
  leve: [P(0, 0.2, -0.3, -0.3, 0, -0.14), P(0, -0.22, -2.95, -2.95, 0.35, 0.1)], garde: [P(0.2, -0.1, -0.7, -0.6), P(0, 0.3, -1.3, -1.6, -0.4, -0.12)], ecu: [P(-0.6, -0.1, -0.2, -0.5), P(0.8, 0.34, 0.3, -1.75)],
  cri: [P(0, 0.34, 0.35, 0.35, 0.2, -0.12), P(0, -0.42, -0.5, -0.5, 1.25, 0.06)], souffle: [P(0, -0.34, -1, -1, 0, 0.1), P(0, 0.5, -1.7, -1.7, 0.1, -0.05)], boit: [P(0, 0.05, -1.9, -0.2, -0.3), P(0, -0.5, -2.65, -0.2, -0.45)],
  poing: [P(0.7, 0, 0.45, -1.5), P(-0.8, 0.24, -1.65, 0.45)], saut: [P(0, 0.45, 0.7, 0.7, 0.2, -0.32), P(0, -0.12, -2.7, -2.7, 0.3, 0.12)],
};
/** Poignet : oriente l'arme vers la cible à l'instant du contact. */
const POIGNET = { estoc: [0.2, 1.75], taille: [0, 1], revers: [0.5, 1], tourne: [1.1, 1.2], poing: [0, 1.4], tir: [0, 0.5] };
const doux = (x) => x * x * (3 - 2 * x), b01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
/** f avancement 0-1, i instant du contact. Renvoie la pose et son poids. */
function poseGeste(g, f, i) {
  const G = GESTE[g]; if (!G) return null; const pre = i * 0.62; let a = 0, b = 0;
  if (f < pre) a = doux(f / pre); else if (f < i) { b = b01((f - pre) / (i - pre)) ** 2; a = 1 - b; } else { const q = (f - i) / (1 - i); b = q < 0.3 ? 1 : 1 - doux((q - 0.3) / 0.7); }
  const m = (k, d) => (G[0][k] ?? d) * a + (G[1][k] ?? d) * b; const w = POIGNET[g] || [0, 0]; return { a, b, w: w[0] * a + w[1] * b, p: a + b, r: m('r', 0), x: m('p', 0), d: m('d', 0), g: m('g', 0), z: m('z', 0), y: m('y', 0), tour: g === 'tourne' ? doux(b01((f - pre) / (1 - pre) * 1.35)) * -6.283 : 0 };
}
// Duel en possession. Une pose = un vecteur, une piste = des poses datées ; sentier.js choisit la piste d'après l'état du moteur et fournit l'instant.
// p poids, r torsion, x inclinaison, d/g bras, z/zg écarts, y hauteur, w poignet, e/eg coudes, f fente (pied gauche devant), av pas, cg tour de l'écu vers l'avant, wg poignet gauche (écu droit : g - 0,35 + wg proche de 0).
// Direction de l'arme par rapport au buste : d - 0,35 + w (0 devant, -1,57 vers le haut, 1,57 vers le bas).
const CANAUX = ['p', 'r', 'x', 'd', 'g', 'z', 'zg', 'y', 'w', 'e', 'eg', 'f', 'av', 'cg', 'wg'], V0 = new Array(CANAUX.length).fill(0);
const K = (o, de) => CANAUX.map((c, i) => o[c] ?? (de ? de[i] : c === 'p' ? 1 : 0));
const GARDE = K({ r: 0.1, x: 0.14, d: 0.3, z: 0.5, w: 2.1, e: 0.7, g: -1.3, zg: 0.75, eg: 0.55, cg: 0.85, wg: 1.45, f: 0.42 });
const PRETE = K({ r: 0.4, x: -0.06, d: -1.9, z: 0.75, w: 0.1, e: 0.9, g: -0.75, zg: 0.5, eg: 0.6, f: 0.45 });
const COUPE = K({ r: -0.85, x: 0.42, d: -1, z: -0.35, w: 1.45, e: 0.1, g: 0.3, zg: 0.35, eg: 0.5, f: 0.6, av: 0.14 });
const ABAT = K({ x: 0.6, d: -0.9, g: -0.85, z: -0.1, zg: -0.1, w: 1.4, e: 0.1, eg: 0.15, y: -0.12, f: 0.55, av: 0.12 });
const PISTES = { // [instant en secondes, pose, puissance de l'élan vers cette pose]
  garde: [[0, GARDE]], prete: [[0, PRETE]],
  choc: [[0, GARDE], [0.05, K({ x: -0.14, g: -1, eg: 1.3, wg: 1, y: -0.1, av: -0.16, f: 0.55 }, GARDE)], [0.12, K({ x: -0.1, g: -1.05, eg: 1.2, wg: 1.1, y: -0.08, av: -0.14, f: 0.55 }, GARDE)], [0.32, GARDE]],
  parade: [[0, GARDE], [0.09, K({ r: -0.55, x: -0.04, d: 0.5, z: 0.6, w: 2, e: 0.5, g: -1.45, zg: 1.05, eg: 0.15, cg: 0.6, wg: 1.5, f: 0.6, av: 0.14 })], [0.17, K({ r: -0.6, x: -0.06, d: 0.35, z: 0.7, w: 1.8, e: 0.6, g: -1.4, zg: 1.15, eg: 0.15, cg: 0.6, wg: 1.5, f: 0.6, av: 0.14 })], [0.36, PRETE]],
  riposte: [[0, PRETE], [0.05, K({ r: 0.7, d: -2.1, x: -0.14, f: 0.35, av: -0.06 }, PRETE)], [0.14, K({ r: -0.75, x: 0.36, d: -1.6, z: -0.05, w: 1.6, g: 0.5, zg: 0.6, eg: 0.5, f: 0.8, av: 0.2 }), 2], [0.25, K({ r: -0.8, x: 0.38, d: -1.6, z: -0.05, w: 1.6, g: 0.5, zg: 0.6, eg: 0.5, f: 0.8, av: 0.2 })], [0.44, V0]],
  coup: [[0, V0], [0.05, K({ r: -0.5, x: -0.34, d: -0.1, z: 0.85, w: 1.2, e: 0.7, g: 0.25, zg: 0.8, eg: 0.5, y: -0.05, f: -0.25, av: -0.14 })], [0.14, K({ r: -0.4, x: -0.24, d: -0.1, z: 0.7, w: 1.2, e: 0.7, g: 0.2, zg: 0.7, eg: 0.5, y: -0.08, f: -0.25, av: -0.14 })], [0.4, V0]],
  brise: [[0, V0], [0.08, K({ r: 0.65, x: -0.5, d: -2.5, z: 1.1, w: 0.4, e: 0.2, g: -0.7, zg: 1.2, eg: 0.3, f: -0.35, av: -0.16 })], [0.3, K({ r: 0.55, x: -0.42, d: -2.2, z: 1.1, w: 0.5, e: 0.3, g: -0.5, zg: 1.1, eg: 0.3, f: -0.35, av: -0.18 })], [0.55, K({ r: -0.15, x: 0.42, d: -0.15, z: 0.45, w: 1.5, e: 0.2, g: -0.1, zg: 0.4, eg: 0.3, y: -0.13, f: 0.35 })], [1.2, K({ r: -0.1, x: 0.36, d: -0.15, z: 0.4, w: 1.5, e: 0.2, g: -0.1, zg: 0.35, eg: 0.3, y: -0.12, f: 0.35 })], [1.5, V0]],
};
/** Armement : avancement lu sur le minuteur du moteur. L'arme est au plus haut quand la parade s'ouvre (0,24 s), puis elle tombe pour toucher à zéro. */
const ARMER = {
  raider: [K({ r: 0.75, x: -0.16, d: -2.45, z: 0.8, w: 0.9, e: 0.5, g: -0.8, zg: 0.45, eg: 0.6, f: 0.35, av: -0.06 }), COUPE, [[0, COUPE], [0.14, K({ r: -1.05, x: 0.46, d: -0.55, z: -0.45, w: 1.5 }, COUPE)], [0.5, V0]]],
  brute: [K({ r: 0.7, x: -0.2, d: -2.3, g: -1.3, z: 0.95, zg: 0.15, w: 0.9, e: 0.45, eg: 0.3, y: 0.04, f: 0.35, av: -0.1 }), ABAT, [[0, ABAT], [0.1, K({ x: 0.72, d: -0.6, g: -0.55, y: -0.16 }, ABAT)], [0.34, K({ x: 0.7, d: -0.6, g: -0.55, y: -0.16 }, ABAT)], [0.75, V0]]],
};
const entre = (A, B, k) => A.map((v, i) => v + (B[i] - v) * k);
function suivre(P, t) { let i = 1; while (i < P.length && P[i][0] < t) i++; if (i >= P.length) return P[P.length - 1][1]; const [t0, A] = P[i - 1], [t1, B, e] = P[i], k = b01((t - t0) / (t1 - t0)); return entre(A, B, e ? k ** e : doux(k)); }
const DUEL = { zero: V0, entre, duree: (n) => PISTES[n][PISTES[n].length - 1][0], piste: (n, t) => suivre(PISTES[n], t), connait: (id) => !!ARMER[id],
  armer(id, reste, total) { const [A, B] = ARMER[id], o = 0.24; return reste > o ? entre(V0, A, doux(b01((total - reste) / (total - o)))) : entre(A, B, b01(1 - reste / o) ** 2.2); },
  apres: (id, t) => suivre(ARMER[id][2], t), finApres: (id) => ARMER[id][2].at(-1)[0],
  /** Un geste ordinaire, avec en plus la fente et le pas que le duel rapproché laisse voir. */
  geste(g, f, i) { const Q = poseGeste(g, f, i); if (!Q) return V0; const c = Q.a * 0.75 + Q.b * 0.1, l = ['cri', 'tourne', 'leve', 'saut'].includes(g); return K({ p: Q.p, r: Q.r, x: Q.x, d: Q.d, g: Q.g, z: Q.z, zg: l ? Q.z : 0, y: Q.y, w: Q.w, e: c, eg: c, f: l ? 0 : 0.15 * Q.a + 0.55 * Q.b, av: l ? 0 : 0.14 * Q.b - 0.06 * Q.a }); } };
const poseDuel = (v) => { const Q = { a: 0, b: 0, tour: 0, duel: 1 }; CANAUX.forEach((c, i) => { Q[c] = v[i]; }); return Q; };
// Figurines procédurales : chaque unité a sa silhouette, son arme, son accessoire. Aucune image importée.
const rgb = (h) => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 1.25);
const mel = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), fonce = (a, k) => a.map((v) => v * k);

class Pile { // matrices 3x4 en lignes
  constructor(lot) { this.lot = lot; this.m = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]; this.p = []; this.flash = 0; this.fantome = 0; }
  push() { this.p.push(this.m); return this; } pop() { this.m = this.p.pop(); return this; }
  t(x, y, z) { const m = this.m; this.m = [m[0], m[1], m[2], m[0] * x + m[1] * y + m[2] * z + m[3], m[4], m[5], m[6], m[4] * x + m[5] * y + m[6] * z + m[7], m[8], m[9], m[10], m[8] * x + m[9] * y + m[10] * z + m[11]]; return this; }
  col(a, b, c, s) { const m = this.m, o = [...m]; for (let i = 0; i < 12; i += 4) { o[i + a] = m[i + a] * c + m[i + b] * s; o[i + b] = m[i + b] * c - m[i + a] * s; } this.m = o; return this; }
  rx(a) { return this.col(1, 2, Math.cos(a), Math.sin(a)); } ry(a) { return this.col(2, 0, Math.cos(a), Math.sin(a)); } rz(a) { return this.col(0, 1, Math.cos(a), Math.sin(a)); }
  s(x, y = x, z = x) { const m = this.m; this.m = [m[0] * x, m[1] * y, m[2] * z, m[3], m[4] * x, m[5] * y, m[6] * z, m[7], m[8] * x, m[9] * y, m[10] * z, m[11]]; return this; }
  f(forme, w, h, d, c, e = 0) { this.push().s(w, h, d); const k = this.flash; this.lot.add(forme, this.m, c[0] + (1 - c[0]) * k, c[1] + (1 - c[1]) * k, c[2] + (1 - c[2]) * k, Math.max(e, k * 0.8, this.fantome)); return this.pop(); }
  b(x, y, z, w, h, d, c, e) { return this.push().t(x, y, z).f(BOITE, w, h, d, c, e).pop(); } c(x, y, z, w, h, d, c, e) { return this.push().t(x, y, z).f(CYL, w, h, d, c, e).pop(); }
  k(x, y, z, w, h, d, c, e) { return this.push().t(x, y, z).f(CONE, w, h, d, c, e).pop(); } o(x, y, z, w, h, d, c, e) { return this.push().t(x, y, z).f(BOULE, w, h, d, c, e).pop(); }
}
const RACE = {
  Humaine: { j: 0.6, tw: 0.5, th: 0.6, td: 0.32, hd: 0.36, br: 0.56, p: '#e0ac84' }, Orc: { j: 0.54, tw: 0.8, th: 0.74, td: 0.48, hd: 0.38, br: 0.66, p: '#7f9c4c' },
  Nain: { j: 0.34, tw: 0.7, th: 0.54, td: 0.46, hd: 0.4, br: 0.48, p: '#d89c74' }, Gobelin: { j: 0.34, tw: 0.42, th: 0.42, td: 0.32, hd: 0.44, br: 0.42, p: '#92b548' },
  'Mort-vivant': { j: 0.62, tw: 0.44, th: 0.58, td: 0.28, hd: 0.38, br: 0.6, p: '#e6dfc6' }, Elfe: { j: 0.68, tw: 0.42, th: 0.6, td: 0.28, hd: 0.33, br: 0.58, p: '#d9b48a' },
  Plainsfolk: { j: 0.62, tw: 0.48, th: 0.58, td: 0.3, hd: 0.35, br: 0.56, p: '#a86c46' }, 'Haut-Elfe': { j: 0.72, tw: 0.42, th: 0.64, td: 0.28, hd: 0.33, br: 0.6, p: '#ecd9d2' },
  Troll: { j: 0.66, tw: 0.72, th: 0.82, td: 0.46, hd: 0.4, br: 0.82, p: '#4d9088' },
};
// a = arme main droite, g = main gauche, t = tête, d = dos, r = robe, e = échelle, x = accent
const ALLURE = {
  gorlok: { a: 'hache', g: 'ecu', t: ['epaulieres'], x: '#d8c9a0' }, grumsh: { a: 'masse', t: ['epaulieres', 'casque'], e: 1.12, x: '#d23b32' }, skarn: { a: 'hache', g: 'hache', t: ['crete'], x: '#f04a30' },
  bramm: { a: 'pioche', t: ['lampe', 'barbe'], x: '#c8792e' }, korrin: { a: 'marteauRune', t: ['barbe', 'runes'], x: '#59c8ff' }, brann: { a: 'marteau', t: ['barbeBlanche'], d: 'sacoche', x: '#e8dcc0' },
  kevin: { a: 'dague', g: 'dague', t: ['foulard'], x: '#e0483c' }, fizzwick: { a: 'fiole', t: ['lunettes'], d: 'fioles', x: '#ffd23c' }, cinderpocket: { a: 'rien', t: ['lunettes'], d: 'mortier', x: '#ff8a3a' }, grubnak: { a: 'tuyau', t: ['marmite'], d: 'baril', e: 1.28, x: '#c27a3c' },
  marrow: { a: 'baton', t: ['capuche'], r: 1, x: '#b86bff' }, ossuar: { a: 'os', g: 'bouclierOs', t: ['cornes'], e: 1.16, x: '#c79ae0' },
  maribel: { a: 'batonSoleil', t: ['voile'], r: 1, x: '#ffe58a' }, sevan: { a: 'piolet', g: 'piolet', t: ['bonnet'], d: 'corde', e: 1.06, x: '#e8743a' },
  willow: { a: 'batonFeuille', t: ['ronces', 'cheveux'], r: 1, x: '#9be86a' }, thornbark: { a: 'branche', t: ['arbre'], e: 1.22, x: '#8fd05a' }, sylve: { a: 'batonFeuille', t: ['bois', 'cheveux'], r: 1, x: '#b8ffb0' },
  widesky: { a: 'boomerang', t: ['plumes'], x: '#4ac8e0' }, yuna: { a: 'arc', t: ['queue', 'bandeau'], d: 'carquois', x: '#5a8ae0' }, rooke: { a: 'longuevue', g: 'carte', t: ['chapeau'], d: 'etendard', x: '#e05a4a' },
  lysander: { a: 'livre', t: ['tiare', 'cheveuxClairs'], r: 1, d: 'orbes', x: '#8ab4ff' }, brenna: { a: 'batonAile', t: ['aureole', 'cheveuxClairs'], r: 1, x: '#fff2b0' }, veranne: { a: 'fuseau', t: ['voileFace', 'cheveuxClairs'], r: 1, d: 'metier', x: '#e0b8ff' },
  tumba: { a: 'mailloche', g: 'mailloche', t: ['defenses', 'crete'], d: 'tambour', x: '#ff7ac0' }, fenwick: { a: 'cor', t: ['defenses', 'locks'], x: '#ffc04a' }, bulmog: { a: 'poing', g: 'poing', t: ['defenses', 'roche'], e: 1.24, x: '#9ab0c0' }, mc_krash: { a: 'cymbale', g: 'cymbale', t: ['defenses', 'casqueAudio'], x: '#ffd040' },
  sevan_leader: { a: 'epee', g: 'ecu', t: ['heaume', 'cape'], h: 1, x: '#ffd070' },
  
  
  // Troupes des missions : silhouettes simples et accents rouges, pour ne jamais les confondre avec la collection.
  raider: { a: 'hache', t: ['casque'], x: '#ff7a4a' }, brute: { a: 'masse', t: ['epaulieres', 'cornes'], e: 1.24, x: '#ff5a3a' }, archer: { a: 'arc', t: ['capuche'], d: 'carquois', x: '#ff9a7a' }, wraith: { a: 'rien', t: ['capuche'], r: 1, e: 1.05, x: '#d08aff' }, 
  
};
const BOIS = rgb('#6b4527'), FER = rgb('#b9c2cc'), FERS = rgb('#5d6672'), OS = rgb('#efe7cc'), CUIR = rgb('#5a3a26'), NOIR = rgb('#1e1a22'), CAMP = [rgb('#3fb6ff'), rgb('#ff4b3a')], DRAP = [rgb('#2277d6'), rgb('#c22a26')], DRAP_S = [rgb('#1f78e4'), rgb('#d62a26')], SOCLE = [rgb('#17497f'), rgb('#7c1f22')], DESSUS = [rgb('#3a78ad'), rgb('#a04438')];

const ARMES = {
  bol(m, x) { m.c(0, 0.06, 0.16, 0.34, 0.16, 0.34, rgb('#7a4e2c')); m.c(0, 0.13, 0.16, 0.28, 0.05, 0.28, rgb('#d8743a'), 0.3); }, chope(m, x) { m.c(0, 0.08, 0.16, 0.3, 0.36, 0.3, rgb('#8a5a30')); m.c(0, 0.27, 0.16, 0.32, 0.1, 0.32, rgb('#fff4dc'), 0.3); m.b(0.2, 0.08, 0.16, 0.06, 0.2, 0.1, FERS); }, espadon(m, x) { m.b(0, 0, 0.05, 0.08, 0.08, 0.4, CUIR); m.b(0, 0, 0.26, 0.46, 0.1, 0.09, FERS); m.b(0, 0, 1.02, 0.07, 0.2, 1.45, rgb('#8b93a6')); m.b(0, 0, 1, 0.08, 0.05, 1.2, x, 0.9); },
  rien() {}, poing(m, x) { m.b(0, -0.04, 0.02, 0.3, 0.3, 0.32, rgb('#8fa0ac')); },
  hache(m, x) { m.c(0, 0, 0.32, 0.07, 0.07, 0.95, BOIS); m.b(0, 0.16, 0.68, 0.07, 0.42, 0.3, FER); m.b(0, 0.36, 0.68, 0.05, 0.08, 0.38, x); }, grandeHache(m, x) { m.b(0, 0, 0.45, 0.08, 0.08, 1.4, BOIS); m.b(0, 0.22, 0.95, 0.08, 0.5, 0.42, FER); m.b(0, -0.2, 0.95, 0.08, 0.34, 0.34, FERS); m.b(0, 0.47, 0.95, 0.06, 0.07, 0.5, x, 0.5); },
  masse(m, x) { m.b(0, 0, 0.35, 0.09, 0.09, 1, BOIS); m.o(0, 0, 0.88, 0.44, 0.44, 0.44, FERS); m.k(0, 0.27, 0.88, 0.14, 0.2, 0.14, x); }, pioche(m) { m.b(0, 0, 0.3, 0.07, 0.07, 0.95, BOIS); m.b(0, 0.02, 0.74, 0.08, 0.8, 0.11, FER); }, piolet(m, x) { m.b(0, 0, 0.2, 0.06, 0.06, 0.66, x); m.b(0, 0.05, 0.5, 0.06, 0.42, 0.09, FER); },
  marteau(m, x) { m.b(0, 0, 0.28, 0.08, 0.08, 0.9, BOIS); m.b(0, 0, 0.74, 0.28, 0.5, 0.3, FERS); m.b(0, 0.26, 0.74, 0.3, 0.06, 0.32, x); }, marteauRune(m, x) { m.b(0, 0, 0.28, 0.08, 0.08, 0.9, FERS); m.b(0, 0, 0.74, 0.26, 0.48, 0.3, FERS); m.b(0, 0, 0.74, 0.28, 0.12, 0.32, x, 1); },
  dague(m, x) { m.b(0, 0, 0.08, 0.06, 0.06, 0.18, CUIR); m.b(0, 0.02, 0.34, 0.04, 0.09, 0.36, FER); }, epee(m, x) { m.b(0, 0, 0.02, 0.06, 0.06, 0.26, CUIR); m.b(0, 0, 0.16, 0.3, 0.07, 0.07, x); m.b(0, 0, 0.62, 0.05, 0.12, 0.88, FER); }, lance(m, x) { m.b(0, 0, 0.35, 0.06, 0.06, 1.7, BOIS); m.push().t(0, 0, 1.34).rx(Math.PI / 2).f(CONE, 0.16, 0.36, 0.08, FER).pop(); m.b(0, -0.08, 1.05, 0.05, 0.2, 0.1, x); },
  fiole(m, x) { m.o(0, 0.06, 0.16, 0.26, 0.26, 0.26, x, 0.9); m.b(0, 0.22, 0.16, 0.09, 0.12, 0.09, BOIS); }, tuyau(m, x) { m.push().t(0, 0, 0.35).rx(Math.PI / 2).f(CYL, 0.13, 0.95, 0.13, x).pop(); m.b(0, 0.1, 0.8, 0.14, 0.3, 0.14, FERS); }, os(m) { m.b(0, 0, 0.36, 0.1, 0.1, 0.9, OS); m.o(-0.08, 0, 0.84, 0.2, 0.2, 0.2, OS); m.o(0.08, 0, 0.84, 0.2, 0.2, 0.2, OS); },
  baton(m, x) { m.push().rx(-0.75); m.b(0, 0, 0.2, 0.06, 0.06, 1.55, NOIR); m.o(0, 0, 1.06, 0.28, 0.28, 0.28, x, 1); m.pop(); }, batonSoleil(m, x) { m.push().rx(-0.75); m.b(0, 0, 0.2, 0.06, 0.06, 1.5, BOIS); m.push().t(0, 0, 1.06).rx(Math.PI / 2).f(ANNEAU, 0.5, 0.5, 0.5, x, 1).f(BOULE, 0.2, 0.2, 0.2, x, 1).pop(); m.pop(); }, batonAile(m, x) { m.push().rx(-0.75); m.b(0, 0, 0.2, 0.05, 0.05, 1.6, OS); for (const s of [-1, 1]) m.push().t(s * 0.2, 0, 1.06).ry(s * 0.6).f(BOITE, 0.36, 0.05, 0.16, x, 0.8).pop(); m.o(0, 0, 1.1, 0.18, 0.18, 0.18, x, 1); m.pop(); },
  batonFeuille(m, x) { m.push().rx(-0.75); m.b(0, 0, 0.2, 0.07, 0.07, 1.4, BOIS); for (let i = 0; i < 3; i++) m.push().t(0, 0, 0.86).rz(i * 2.1).t(0.14, 0, 0.06).f(BOULE, 0.26, 0.08, 0.18, x, 0.35).pop(); m.pop(); }, branche(m, x) { m.b(0, 0, 0.3, 0.16, 0.16, 0.9, rgb('#6a4a2c')); m.o(0, 0.1, 0.78, 0.36, 0.3, 0.36, x); },
  boomerang(m, x) { m.push().t(0, 0, 0.26).ry(0.7).f(BOITE, 0.62, 0.05, 0.13, x).pop(); m.push().t(0, 0, 0.26).ry(-0.7).f(BOITE, 0.62, 0.05, 0.13, x).pop(); }, arc(m, x) { m.push().t(0, 0, 0.14); for (const s of [-1, 1]) m.push().rx(s * 0.45).t(0, s * 0.32, 0).f(BOITE, 0.06, 0.62, 0.07, BOIS).pop(); m.b(0, 0, -0.14, 0.015, 1.1, 0.015, OS); m.pop(); },
  longuevue(m, x) { m.push().t(0, 0, 0.2).rx(Math.PI / 2).f(CYL, 0.13, 0.5, 0.13, rgb('#c89a3c')).pop(); }, livre(m, x) { m.push().t(0, 0.1, 0.16).rx(-0.5); m.b(-0.14, 0, 0, 0.28, 0.05, 0.36, x); m.b(0.14, 0, 0, 0.28, 0.05, 0.36, x); m.b(0, 0.04, 0, 0.5, 0.03, 0.32, OS, 0.4); m.pop(); }, fuseau(m, x) { m.k(0, 0, 0.26, 0.2, 0.5, 0.2, x, 0.7); m.push().t(0, -0.24, 0.26).rx(Math.PI).f(CONE, 0.2, 0.4, 0.2, x, 0.7).pop(); },
  mailloche(m, x) { m.b(0, 0, 0.26, 0.06, 0.06, 0.6, BOIS); m.o(0, 0, 0.58, 0.22, 0.22, 0.22, x); }, cor(m, x) { m.push().t(0, 0.08, 0.1).rx(1.1); m.f(CONE, 0.16, 0.3, 0.16, OS); m.pop(); m.push().t(0, 0.16, 0.42).rx(-2.1).f(CONE, 0.44, 0.62, 0.44, x).pop(); }, cymbale(m, x) { m.push().t(0, 0, 0.12).rz(Math.PI / 2).f(CYL, 0.56, 0.05, 0.56, x).pop(); },
  ecu(m, x) { m.b(0.12, 0, 0.14, 0.09, 0.66, 0.56, FERS); m.b(0.18, 0, 0.14, 0.05, 0.46, 0.14, x); }, bouclierOs(m, x) { m.b(0.12, 0, 0.14, 0.1, 0.8, 0.6, OS); m.o(0.2, 0.05, 0.14, 0.16, 0.24, 0.24, x, 0.5); }, carte(m, x) { m.b(0, 0.05, 0.16, 0.36, 0.03, 0.28, rgb('#e6d3a0')); m.b(0.02, 0.07, 0.16, 0.2, 0.02, 0.04, x); },
};
function tete(m, k, D, T, X, u, c) {
  const h = D.hd;
  switch (k) {
    case 'heaume': {
      // A swept amber crest, dark steel and a split gold visor.
      const acier=rgb('#334268'),or=rgb('#ffca63');
      m.c(0,h*.38,0,h*1.28,h*.56,h*1.2,acier);
      m.c(0,h*.22,0,h*1.33,h*.13,h*1.26,or);
      m.b(0,h*.18,h*.57,.09,h*.59,.09,or);
      for(const side of [-1,1]){
        m.b(side*h*.52,0,.05,h*.2,h*.58,h*.58,acier);
        m.b(side*h*.55,h*.03,h*.32,h*.19,h*.33,.05,or);
      }
      m.push().t(0,h*.69,0).rx(.24).b(0,.04,-.13,.14,.2,.52,or)
        .b(0,.06,-.31,.11,.17,.33,rgb('#e6692f')).pop();
      break;
    }
    case 'casque': m.c(0, h * 0.42, 0, h * 1.15, h * 0.4, h * 1.15, FERS); m.k(0, h * 0.95, 0, 0.1, 0.24, 0.1, X); break; case 'crete': for (let i = 0; i < 4; i++) m.b(0, h * 0.62 - i * 0.03, 0.14 - i * 0.12, 0.08, 0.22, 0.12, X); break;
    case 'barbe': case 'barbeBlanche': { const b = k === 'barbe' ? rgb('#a8522a') : rgb('#e6e2d8'); m.b(0, -h * 0.42, h * 0.38, h * 0.95, h * 0.75, h * 0.34, b); m.b(0, -h * 0.85, h * 0.34, h * 0.5, h * 0.4, h * 0.26, b); if (k !== 'barbe') m.b(0, h * 0.42, -0.05, h * 0.9, h * 0.2, h * 0.9, b); break; }
    case 'lampe': m.c(0, h * 0.42, 0, h * 1.2, h * 0.36, h * 1.2, rgb('#d8a030')); m.o(0, h * 0.44, h * 0.62, 0.15, 0.15, 0.12, rgb('#fff0a0'), 1); break; case 'runes': m.b(0, h * 0.18, h * 0.5, h * 0.7, 0.05, 0.05, X, 1); m.b(0, h * 0.48, 0, h * 1.05, 0.12, h * 1.05, FERS); break;
    case 'foulard': m.b(0, -h * 0.4, 0.02, h * 1.1, h * 0.36, h * 1.1, X); m.b(-0.1, -h * 0.55, -h * 0.7, 0.13, 0.1, 0.36, X); break; case 'lunettes': m.b(0, h * 0.12, h * 0.47, h * 0.95, 0.06, 0.05, CUIR); for (const s of [-1, 1]) m.o(s * h * 0.24, h * 0.12, h * 0.5, 0.17, 0.17, 0.09, X, 0.8); break;
    case 'marmite': m.c(0, h * 0.4, 0, h * 1.2, h * 0.5, h * 1.2, FERS); m.b(h * 0.75, h * 0.4, 0, 0.24, 0.05, 0.08, FERS); break; case 'capuche': m.o(0, 0.04, -0.05, h * 1.45, h * 1.5, h * 1.4, fonce(T, 0.55)); m.b(0, 0, h * 0.44, h * 0.72, h * 0.62, h * 0.32, D.peau); for (const s of [-1, 1]) m.b(s * h * 0.18, h * 0.06, h * 0.62, 0.07, 0.06, 0.03, X, 1); break;
    case 'cornes': for (const s of [-1, 1]) m.push().t(s * h * 0.5, h * 0.45, 0).rz(-s * 0.7).f(CONE, 0.13, 0.42, 0.13, OS).pop(); break; case 'voile': m.o(0, 0.05, -0.05, h * 1.35, h * 1.3, h * 1.3, OS); m.b(0, 0, h * 0.42, h * 0.7, h * 0.6, h * 0.3, D.peau); m.b(0, h * 0.42, h * 0.52, h * 0.6, 0.06, 0.06, X, 0.6); m.b(0, -h * 0.8, -h * 0.5, h * 1.1, h * 1.3, 0.1, OS); break;
    case 'bonnet': m.o(0, h * 0.32, 0, h * 1.2, h * 0.85, h * 1.2, X); m.c(0, h * 0.2, 0, h * 1.25, h * 0.2, h * 1.25, OS); m.o(0, h * 0.82, 0, 0.14, 0.14, 0.14, OS); break; case 'ronces': m.c(0, h * 0.32, 0, h * 1.25, 0.08, h * 1.25, rgb('#4a5a2a')); for (let i = 0; i < 6; i++) m.push().ry(i * 1.05).t(0, h * 0.42, h * 0.6).rx(0.5).f(CONE, 0.07, 0.24, 0.07, X, 0.3).pop(); break;
    case 'cheveux': m.o(0, 0.05, -0.05, h * 1.16, h * 1.16, h * 1.1, rgb('#6a3a22')); m.b(0, -h * 0.6, -h * 0.45, h * 0.8, h * 1.3, 0.1, rgb('#6a3a22')); break; case 'cheveuxClairs': m.o(0, 0.06, -0.05, h * 1.15, h * 1.12, h * 1.1, rgb('#efe2b8')); m.b(0, -h * 0.75, -h * 0.45, h * 0.75, h * 1.6, 0.1, rgb('#efe2b8')); break;
    case 'arbre': m.o(0, h * 0.95, 0, 1, 0.66, 0.95, T); m.o(-0.32, h * 0.7, 0.05, 0.55, 0.45, 0.55, fonce(T, 0.8)); m.o(0.32, h * 0.85, -0.1, 0.6, 0.5, 0.6, X); break; case 'bois': for (const s of [-1, 1]) { m.push().t(s * h * 0.4, h * 0.6, 0).rz(-s * 0.4).b(0, 0.16, 0, 0.05, 0.42, 0.05, BOIS).b(s * 0.1, 0.24, 0, 0.2, 0.05, 0.05, BOIS).pop(); } m.o(0, h * 0.5, h * 0.2, 0.14, 0.1, 0.14, X, 0.5); break;
    case 'plumes': for (let i = -2; i <= 2; i++) m.push().t(i * 0.07, h * 0.62, -h * 0.25).rz(-i * 0.28).rx(-0.3).b(0, 0.18, 0, 0.08, 0.4, 0.03, i % 2 ? OS : X).pop(); m.c(0, h * 0.26, 0, h * 1.12, 0.09, h * 1.12, X); m.b(0, h * 0.1, -h * 0.35, h * 0.95, h * 0.9, h * 0.4, NOIR); break; case 'queue': m.o(0, 0.06, -0.04, h * 1.14, h * 1.12, h * 1.08, NOIR); m.b(0, -h * 0.1, -h * 0.9, 0.14, 0.14, 0.4, NOIR); m.b(0, -h * 0.6, -h * 1.25, 0.13, 0.5, 0.12, NOIR); break; case 'bandeau': m.c(0, h * 0.2, 0, h * 1.2, 0.09, h * 1.2, X); break;
    case 'chapeau': m.c(0, h * 0.4, 0, h * 2.1, 0.06, h * 2.1, CUIR); m.c(0, h * 0.62, 0, h * 1.1, 0.24, h * 1.1, CUIR); m.c(0, h * 0.5, 0, h * 1.16, 0.07, h * 1.16, X); break; case 'tiare': m.b(0, h * 0.42, h * 0.42, h * 0.8, 0.07, 0.05, rgb('#ffd870'), 0.4); m.k(0, h * 0.62, h * 0.42, 0.14, 0.3, 0.06, X, 0.8); break; case 'aureole': m.push().t(0, h * 1.05, -0.04).f(ANNEAU, 0.62, 0.62, 0.62, X, 1).pop(); break; case 'voileFace': m.b(0, -h * 0.25, h * 0.5, h * 0.95, h * 0.55, 0.04, X, 0.25); m.push().t(0, h * 0.5, 0).f(ANNEAU, 0.5, 0.5, 0.5, X, 0.7).pop(); break;
    case 'defenses': for (const s of [-1, 1]) m.push().t(s * h * 0.34, -h * 0.28, h * 0.55).rx(0.7).f(CONE, 0.09, 0.34, 0.09, OS).pop(); m.b(0, -0.02, h * 0.62, 0.13, 0.13, 0.26, D.peau); break; case 'locks': for (let i = -2; i <= 2; i++) m.b(i * 0.1, -h * 0.1, -h * 0.5, 0.08, h * 1.5 - Math.abs(i) * 0.1, 0.09, i % 2 ? X : rgb('#3a2050')); m.b(0, h * 0.48, -0.03, h * 0.95, 0.14, h * 0.9, rgb('#3a2050')); break; case 'roche': m.b(0, h * 0.5, -0.02, h * 1.1, 0.2, h, rgb('#7c8a92')); break;
    case 'barbeLongue': { const b = rgb('#8a6a48'); m.b(0, -h * 0.5, h * 0.36, h * 0.9, h * 0.9, h * 0.32, b); m.b(0, -h * 1.15, h * 0.34, h * 0.6, h * 0.8, h * 0.24, b); m.b(0, -h * 0.75, h * 0.53, h * 0.3, 0.05, 0.03, X, 0.5); break; }
    case 'capucheNeige': m.o(0, 0.05, -0.05, h * 1.35, h * 1.35, h * 1.28, rgb('#5a6b7c')); m.b(0, 0, h * 0.42, h * 0.72, h * 0.58, h * 0.3, D.peau); m.push().t(0, 0, h * 0.42).rx(Math.PI / 2).f(ANNEAU, h * 1.2, 1.4, h * 1.2, rgb('#f2f6fa')).pop(); break; case 'chignon': m.o(0, 0.06, -0.03, h * 1.14, h * 1.12, h * 1.1, NOIR); m.o(0, h * 0.72, -0.05, 0.2, 0.2, 0.2, NOIR); m.c(0, h * 0.6, -0.05, 0.14, 0.05, 0.14, X); break; case 'joues': for (const s of [-1, 1]) m.b(s * h * 0.3, -h * 0.12, h * 0.47, 0.09, 0.06, 0.03, rgb('#ff7a6a'), 0.2); break;
    case 'heaume': m.o(0, 0.03, 0, h * 1.3, h * 1.35, h * 1.3, FERS); m.b(0, h * 0.06, h * 0.6, h * 0.8, 0.06, 0.05, X, 1); m.b(0, -h * 0.2, h * 0.62, 0.05, h * 0.5, 0.04, X, 0.7); for (const s of [-1, 1]) m.push().t(s * h * 0.62, h * 0.4, 0).rz(-s * 0.9).f(CONE, 0.13, 0.5, 0.13, rgb('#c8c2b8')).pop(); break;
    case 'casqueAudio': m.push().t(0, h * 0.2, 0).rx(Math.PI / 2).f(ANNEAU, h * 1.7, 0.6, h * 1.7, NOIR).pop(); for (const s of [-1, 1]) m.b(s * h * 0.62, 0, 0, 0.13, 0.24, 0.22, X, 0.75); break;
  }
}
const DOS = {
  gourdes(m, X) { for (const [x, y, s] of [[-0.18, 0.05, 1], [0.16, -0.1, 0.85], [0.02, 0.24, 0.7]]) { m.o(x, y, -0.12, 0.26 * s, 0.26 * s, 0.26 * s, rgb('#c88a44')); m.o(x, y + 0.19 * s, -0.12, 0.16 * s, 0.18 * s, 0.16 * s, rgb('#c88a44')); } m.push().t(0, -0.02, -0.02).rz(0.75).f(BOITE, 0.95, 0.1, 0.07, X).pop(); },
  sacoche(m, X) { m.b(0, 0, -0.1, 0.5, 0.42, 0.24, CUIR); m.b(0, 0.02, -0.24, 0.1, 0.24, 0.03, rgb('#d83a3a')); m.b(0, 0.02, -0.24, 0.24, 0.1, 0.03, rgb('#d83a3a')); }, fioles(m, X) { m.b(0, 0, -0.08, 0.42, 0.34, 0.16, BOIS); [[-0.13, '#ff5a7a'], [0, '#5affc0'], [0.13, '#ffd23c']].forEach(([x, c]) => m.c(x, 0.2, -0.1, 0.12, 0.26, 0.12, rgb(c), 0.85)); },
  mortier(m, X) { m.push().t(0, 0.34, -0.06).rx(1.05).f(CYL, 0.52, 1.15, 0.52, FERS).t(0, 0.5, 0).f(CYL, 0.6, 0.16, 0.6, X).f(BOULE, 0.36, 0.34, 0.36, rgb('#ffb040'), 1).pop(); }, baril(m, X) { m.c(0, -0.06, 0.18, 0.98, 0.82, 0.86, BOIS); m.c(0, 0.16, 0.18, 1.02, 0.09, 0.9, FERS); m.c(0, -0.28, 0.18, 1.02, 0.09, 0.9, FERS); m.b(0.3, 0.06, 0.6, 0.26, 0.3, 0.05, X); }, corde(m, X) { m.push().t(0, 0, -0.08).rx(Math.PI / 2).f(ANNEAU, 0.62, 2, 0.62, rgb('#e6c884')).t(0, -0.06, 0).f(CYL, 0.4, 0.1, 0.4, rgb('#c8a45c')).pop(); }, carquois(m, X) { m.push().t(0.08, 0.06, -0.1).rz(0.4).f(CYL, 0.18, 0.62, 0.18, CUIR).b(0, 0.4, 0, 0.13, 0.2, 0.13, X).pop(); },
  etendard(m, X) { m.b(0.12, 0.62, -0.1, 0.05, 1.7, 0.05, BOIS); m.b(-0.12, 1.18, -0.1, 0.46, 0.46, 0.04, X); m.b(-0.12, 1.18, -0.13, 0.14, 0.14, 0.03, OS); }, orbes(m, X, t) { for (let i = 0; i < 3; i++) m.push().ry(t * 1.5 + i * 2.09).t(0, 0.32 + Math.sin(t * 2 + i) * 0.08, 0.62).f(BOULE, 0.17, 0.17, 0.17, X, 1).pop(); }, metier(m, X, t) { for (let i = 0; i < 4; i++) m.push().t(0, 0.2, -0.16).rz(i * 0.785 + t * 0.3).f(BOITE, 1.05, 0.03, 0.03, X, 0.8).pop(); }, tambour(m, X) { m.push().t(0, -0.08, 0.5).rx(0.35).f(CYL, 0.72, 0.44, 0.72, BOIS).t(0, 0.24, 0).f(CYL, 0.76, 0.05, 0.76, OS).pop(); m.b(0, -0.08, 0.86, 0.12, 0.3, 0.05, X); },
};
/** Pose d'une figurine sculptée. Mêmes angles que les figurines d'origine : l'arme arrive au contact au même instant, dans la même direction. */
const NUL = new Float32Array(12);
function ossature(m, S, D, L, p, o, Q, { t, va, ph, c, jb, bas }) {
  const { OS } = window.M1_SCULPT, j = D.j, by = D.th * 0.88, ax = D.tw * 0.64, tasse = Math.max(0, bas - (Q ? Math.min(0, Q.y * 1.2) : 0)), souple = va * 0.35;
  const gros = o.loin ? 1.2 : 1; // vue tactique : tête et arme forcées, comme sur une vraie figurine de plateau
  const sortie = m.lot.figurine(S, DRAP_S[c], CAMP[c], m.flash, m.fantome);
  const os = (k, x = 0, y = 0, z = 0) => { const a = m.m, i = k * 12; for (let r = 0; r < 12; r += 4) { sortie[i + r] = a[r]; sortie[i + r + 1] = a[r + 1]; sortie[i + r + 2] = a[r + 2]; sortie[i + r + 3] = a[r + 3] - a[r] * x - a[r + 1] * y - a[r + 2] * z; } };
  const F = Q?.f || 0; if (F) m.t(0, -j * (1 - (Math.cos(1.4 * F) + Math.cos(0.2 * F)) / 2), 0); // fente : le bassin descend, les pieds restent au sol
  os(OS.bassin); const flechi = Math.acos(Math.max(0.55, 1 - tasse / j)), assise = p.garde ? 0.16 : 0.07;
  for (const s of [1, -1]) { // cuisse, genou : la jambe se plie quand elle avance ou quand le corps se tasse
    const [a, b] = s > 0 ? [OS.cuisseD, OS.tibiaD] : [OS.cuisseG, OS.tibiaG], devant = F * s < 0, cran = Math.abs(F), pli = va * 1.05 * Math.max(0, -Math.cos(ph) * s) + flechi * 2, plie = pli + cran * (devant ? 1.2 : 0.45); m.push().t(s * D.tw * 0.26, j, 0).rz(s * (assise + flechi * 0.2)).ry(s * 0.18).rx(jb * s * 0.92 - flechi - (pli - flechi * 2) * 0.35 - s * assise * 0.6 + cran * (devant ? -1.4 : 0.7)); os(a, s * D.tw * 0.26, j, 0); m.t(0, -j * 0.5, 0).rx(plie); os(b, s * D.tw * 0.26, j * 0.5, 0); m.pop();
  }
  m.push().t(0, j * 1.1, 0).rx(va * 0.1).rz(Math.sin(ph) * 0.06 * va); os(OS.robe, 0, j * 1.1, 0); m.pop();
  m.t(0, j, 0).rx(0.06 * va + (Q ? Q.x : 0)).ry((Q ? Q.r : 0) - Math.sin(ph) * 0.12 * va); const souffle = Math.sin(t * 2.4 + (o.g || 0)); os(OS.torse, 0, j, 0);
  m.push().t(0, D.th, 0).rx(-0.05 * va + (p.sonne ? 0.3 : 0) - (Q ? Q.x * 0.55 : 0) + souffle * 0.012).ry(Q ? -Q.r * 0.55 : Math.sin(ph) * 0.1 * va).s(gros); os(OS.tete, 0, j + D.th, 0);
  m.t(0, D.hd * 0.6, -0.05).rx(Math.sin(t * 5 + 1) * 0.05 * (0.5 + va) + va * 0.12); os(OS.libre, 0, j + D.th + D.hd * 0.6, -0.05); m.pop();
  if (o.drap || L.h) { m.push().t(0, D.th * 0.97, -D.td * 0.6).rx(0.1 + va * 0.34 + Math.sin(t * 4.2) * 0.035 * (0.5 + va)); os(OS.dos, 0, j + D.th * 0.97, -D.td * 0.6); m.t(0, -D.th * 0.5, 0).rx(va * 0.3 + Math.sin(t * 4.2 - 1.1) * 0.07 * (0.5 + va)).rz(Math.sin(t * 2.7) * 0.03); os(OS.dosBas, 0, j + D.th * 0.47, -D.td * 0.6); m.pop(); } else { sortie.set(NUL, OS.dos * 12); sortie.set(NUL, OS.dosBas * 12); }
  if (o.drap || L.h) { m.push().t(0, D.th * 0.02, D.td * 0.5).rx(-va * 0.25 - Math.abs(jb) * 0.35 - flechi * 0.5 - (Q ? Q.x * 0.8 : 0)); os(OS.pagne, 0, j + D.th * 0.02, D.td * 0.5); m.pop(); } else sortie.set(NUL, OS.pagne * 12);
  const dist = ['baton', 'batonSoleil', 'batonFeuille', 'cor'].includes(L.a), aD = p.garde ? -1.35 : dist ? -0.75 - jb * 0.12 : -0.35 + jb * 0.5, aG = p.garde ? -1.45 : L.g ? -0.55 - jb * 0.4 : -0.15 - jb * 0.6, mix = (v, q) => (Q ? v * (1 - Q.p) + q : v);
  const membre = (s, a, z) => { const [A, B, C] = s > 0 ? [OS.brasD, OS.avantD, OS.armeD] : [OS.brasG, OS.avantG, OS.armeG], f = (p.garde ? 0.75 : L.g || s > 0 ? 0.62 : 0.42) * (Q ? 1 - Q.p : 1) + (!Q ? 0 : Q.duel ? (s > 0 ? Q.e : Q.eg) : Q.a * 0.75 + Q.b * 0.1);
    m.push().t(s * ax, by, 0).rz(s * z).rx(a + f * 0.45); os(A, s * ax, j + by, 0); m.t(0, -D.br * 0.46, 0).rx(-f); os(B, s * ax, j + by - D.br * 0.46, 0); m.t(0, -D.br * 0.42, 0.02).rx(-0.35 + (Q && s > 0 ? Q.w : 0) + f * 0.55); if (Q?.duel && s < 0) m.rx(Q.wg).ry(Q.cg); m.s(gros); os(C); m.pop(); };
  const sonner = (a, z) => { // le cor monte aux lèvres et tient la note à l'instant exact du contact ; avant et après, le bras suit la pose commune
    const k = Q.b, f0 = 0.62 * (1 - Q.p) + Q.a * 0.75 + Q.b * 0.1, L1 = D.br * 0.46, L2 = D.br * 0.42, x = -ax + 0.05, y = D.th + D.hd * 0.1 - by, zz = D.hd * 0.5 + 0.3 * gros, d = Math.min((L1 + L2) * 0.99, Math.hypot(x, y, zz)), th = Math.acos(-y / Math.hypot(x, y, zz)), psi = Math.atan2(x, zz) * k, pli = Math.PI - Math.acos((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2)), al = Math.asin(L2 * Math.sin(pli) / d), v = (p0, p1) => p0 + (p1 - p0) * k, h = v(a + f0 * 0.45, -th + al), f = v(f0, pli);
    m.push().t(ax, by, 0).ry(psi).rz(z * (1 - k)).rx(h); os(OS.brasD, ax, j + by, 0); m.t(0, -L1, 0).rx(-f); os(OS.avantD, ax, j + by - L1, 0); m.t(0, -L2, 0.02).rx(v(-0.35 + Q.w + f0 * 0.55, th - al + pli + 0.15)).ry(-psi).s(gros); os(OS.armeD); m.pop(); };
  if (L.a === 'cor' && p.q?.g === 'cri') { sonner(mix(aD, Q.d), 0.1 + Q.z); membre(-1, mix(aG, Q.g), 0.12 + Q.z); } else if (L.d === 'mortier' && !Q) { membre(1, -0.5 + jb * 0.4, 0.16); membre(-1, -0.5 - jb * 0.4, 0.16); } else { membre(1, mix(aD, Q?.d), 0.1 + (p.garde ? -0.4 : 0) + (Q ? Q.z : 0)); membre(-1, mix(aG, Q?.g), 0.12 + (p.garde ? -0.45 : 0) + (Q ? Q.duel ? Q.zg : ['cri', 'tourne', 'leve', 'saut'].includes(p.q.g) ? Q.z : 0 : 0)); }
}
/** Pose : p = { t, marche (phase), va (0-1), arme (0-1), coup (0-1), garde, sonne, roule (0-1), geste, chute (0-1) } */
function dessinerFigurine(m, id, p, o = {}) {
  const d = FICHES[id], L = ALLURE[id], D = { ...RACE[d.race], peau: rgb(id === 'thornbark' ? '#7a5836' : id === 'bulmog' ? '#67808c' : RACE[d.race].p) }, T = rgb(o.ton || d.color), X = rgb(L.x), T2 = fonce(T, 0.62), c = o.camp ?? 0, e = (L.e || 1) * (L.h ? 1.12 : 1), t = p.t;
  m.push();
  if (o.socle !== false) { // socle peint aux couleurs du camp, comme une vraie figurine de plateau
    const l = L.h ? 1.3 : 1.06; if (!o.plat) m.c(0, 0.07, 0, l, 0.14, l, SOCLE[c]).c(0, 0.15, 0, l * 0.84, 0.02, l * 0.84, DESSUS[c]);
    m.push().t(0, 0.15, 0).f(ANNEAU, l * 1.1, 1, l * 1.1, CAMP[c], 0.75).pop(); m.t(0, 0.15, 0); }
  m.s(e); const Q = p.q ? p.q.v ? poseDuel(p.q.v) : poseGeste(p.q.g, p.q.f, p.q.i) : null;
  if (p.choc) { const c = p.choc; m.rx(c.z * c.f).rz(-c.x * c.f).s(1 + 0.12 * Math.abs(c.f), 1 - 0.2 * Math.abs(c.f), 1 + 0.12 * Math.abs(c.f)); } // le corps accuse le coup, les pieds restent ancrés
  if (p.lx || p.lz) m.rx((p.lz || 0) * 0.12).rz(-(p.lx || 0) * 0.14); if (p.dort) m.rz(0.16 + Math.sin(t * 1.6) * 0.05).s(1, 0.86, 1);
  if (p.chute) { m.rx(-1.5 * Math.min(1, p.chute * 1.6)); m.s(1, 1 - p.chute * 0.3, 1); }
  const va = p.va, ph = p.marche, saut = Math.abs(Math.sin(ph)) * 0.09 * va + Math.sin(t * 2.4 + (o.g || 0)) * 0.012, bas = p.garde ? 0.1 : 0; m.t(0, saut - bas, 0);
  if (p.roule) { const k = p.roule * p.roule * (3 - 2 * p.roule) * 6.283; m.t(0, 0.55, 0); if (Math.abs(p.rl || 0) > Math.abs(p.ra ?? 1)) m.rz(-Math.sign(p.rl) * k); else m.rx(((p.ra ?? 1) < 0 ? -1 : 1) * k); m.t(0, -0.55, 0).s(1, 0.8, 1); }
  if (p.pas) { const k = Math.sin(p.pas * Math.PI); m.t(0, -0.16 * k, 0).rz(-(p.rl || 0) * 0.5 * k).rx((p.ra || 0) * 0.45 * k); } if (Q) m.t(0, Q.y * 1.2, Q.av || 0).ry(Q.tour); if (p.sonne) m.rz(Math.sin(t * 9) * 0.1);
  const jb = Math.sin(ph) * 0.75 * va, hanche = D.j;
  const S = o.ancien ? null : window.M1_SCULPT?.modele(id, D, o.loin); if (S) { ossature(m, S, D, L, p, o, Q, { t, va, ph, c, jb, bas }); m.pop(); return; }
  if (L.r) { m.push().t(0, hanche * 0.52, 0).rx(va * 0.08).f(CYL, D.tw * 1.25, hanche * 1.02, D.td * 1.9, T2).pop(); m.k(0, hanche * 0.82, 0, D.tw * 1.6, hanche * 1.15, D.td * 2.3, T); }
  else for (const s of [-1, 1]) m.push().t(s * D.tw * 0.26, hanche, 0).rx(jb * s).b(0, -hanche * 0.45, 0, D.tw * 0.36, hanche * 0.9, D.td * 0.62, id === 'thornbark' || id === 'ossuar' ? D.peau : T2).b(0, -hanche + 0.06, 0.05, D.tw * 0.4, 0.13, D.td * 0.95, id === 'ossuar' ? OS : CUIR).pop();
  const arm = p.arme || 0, cp = p.coup || 0, elan = arm > 0 ? arm : 0, frap = cp > 0 ? Math.sin(Math.min(1, cp * 1.4) * Math.PI) : 0;
  m.t(0, hanche, 0).rx(0.06 * va + (p.court ? 0.22 : 0) + frap * 0.28 - elan * 0.16 + (Q ? Q.x : 0)).ry(elan * 0.5 - frap * 0.6 + (Q ? Q.r : 0));
  if (id === 'thornbark') { m.c(0, D.th * 0.5, 0, D.tw * 1.5, D.th * 1.15, D.td * 2, D.peau); m.b(0, D.th * 0.5, D.td * 0.95, 0.2, 0.3, 0.05, fonce(D.peau, 0.5)); }
  else if (id === 'ossuar') { m.b(0, D.th * 0.5, 0, 0.12, D.th, 0.12, OS); for (let i = 0; i < 3; i++) m.b(0, D.th * (0.45 + i * 0.2), 0.03, D.tw * (0.9 + i * 0.12), 0.09, D.td, OS); m.b(0, 0.06, 0, D.tw, 0.16, D.td, T); }
  else { m.b(0, D.th * 0.3, 0, D.tw * 0.86, D.th * 0.6, D.td * 0.92, T2); m.b(0, D.th * 0.68, 0.01, D.tw, D.th * 0.62, D.td, T); m.b(0, D.th * 0.06, 0, D.tw * 0.92, 0.11, D.td * 1.02, CUIR); m.b(0, D.th * 0.06, D.td * 0.53, 0.13, 0.12, 0.03, X, L.h ? 0.6 : 0.15); }
  if (L.d) { m.push().t(0, D.th * 0.6, L.d === 'baril' || L.d === 'tambour' || L.d === 'orbes' ? 0 : -D.td * 0.5); DOS[L.d](m, X, t); m.pop(); }
  if (L.t.includes('epaulieres')) for (const s of [-1, 1]) { m.o(s * D.tw * 0.56, D.th * 0.94, 0, 0.36, 0.28, 0.38, FERS); m.push().t(s * D.tw * 0.66, D.th * 1.05, 0).rz(-s * 0.6).f(CONE, 0.12, 0.26, 0.12, X).pop(); }
  if (o.drap && !L.h) { // étoffe de camp : dos et taille, là où la caméra regarde
    const E = DRAP[c], F = CAMP[c]; m.b(0, D.th * 0.02, D.td * 0.58, D.tw * 0.36, 0.3, 0.05, E);
    if (!L.d) { m.push().t(0, D.th * 0.98, -D.td * (L.r ? 0.8 : 0.58)).rx(0.1 + va * 0.3 + Math.sin(t * 4) * 0.04 * va); m.b(0, -D.th * 0.5, 0, D.tw * 0.8, D.th * 1.08, 0.06, E).b(0, -D.th * 1, 0, D.tw * 0.82, 0.07, 0.08, F).push().t(0, -D.th * 0.46, -0.04).rz(0.785).f(BOITE, D.tw * 0.24, D.tw * 0.24, 0.03, F, 0.2).pop(); m.pop(); }
    else for (const k of [-1, 1]) m.b(k * D.tw * 0.58, D.th * 0.98, 0, 0.26, 0.12, D.td * 1.05, E).b(k * D.tw * 0.58, D.th * 0.98 + 0.07, 0, 0.27, 0.04, D.td * 1.07, F);
  }
  if(L.t.includes('cape')){
    const marine=rgb('#123363'),azur=rgb('#227acc');
    m.push().t(0,D.th*.96,-D.td*.62).rx(.16+va*.45+Math.sin(t*5)*.05*(.4+va));
    for(const side of [-1,1]){
      m.push().t(side*D.tw*.31,0,0).ry(side*.23).rx(.06*side*Math.sin(t*6)*va)
        .b(0,-.42,0,D.tw*.66,.88,.07,azur)
        .b(0,-.83,-.01,D.tw*.68,.06,.09,X)
        .b(side*D.tw*.29,-.41,-.044,.038,.85,.03,X).pop()
    }
    m.b(0,-.44,-.045,D.tw*.54,.98,.075,marine);
    m.push().t(0,-.41,-.097).rz(.7854).b(0,0,0,.255,.255,.04,X)
      .b(0,0,-.025,.145,.145,.04,marine).pop();
    m.b(0,-.59,-.12,.045,.29,.035,X);m.pop()
  }
  if(L.h){
    for(const side of [-1,1]){
      m.push().t(side*D.tw*.61,D.th*.92,0).rz(-side*.23)
        .b(0,0,0,.32,.29,.52,rgb('#24314e'))
        .b(0,.06,0,.35,.15,.54,rgb('#e69a34'))
        .b(0,.15,0,.29,.1,.48,X).pop()
    }
  }
  if(id==='raider'||id==='brute'){
    for(const side of [-1,1]){
      m.push().t(side*D.tw*.61,D.th,.02).rz(-side*.5)
        .b(0,0,0,.35,.25,.48,rgb('#8c1420'))
        .b(0,.12,0,.32,.06,.49,rgb('#d93a34'))
        .f(CONE,.16,.65,.16,OS).pop()
    }
  }
  // tête
  m.push().t(0, D.th + D.hd * 0.52, 0.03).rx(-0.05 * va + (p.sonne ? 0.3 : 0)); const h = D.hd;
  if (!L.t.includes('capuche') && !L.t.includes('voile')) { m.f(BOULE, h * 1.08, h * 1.08, h * 1.02, D.peau); m.b(0, -h * 0.2, h * 0.12, h * 0.72, h * 0.5, h * 0.72, D.peau); for (const s of [-1, 1]) m.b(s * h * 0.2, h * 0.04, h * 0.49, h * 0.15, h * 0.17, 0.03, d.race === 'Mort-vivant' ? X : NOIR, d.race === 'Mort-vivant' ? 1 : 0); }
  if (['Elfe', 'Haut-Elfe'].includes(d.race) && id !== 'thornbark') for (const s of [-1, 1]) m.push().t(s * h * 0.62, h * 0.08, 0).rz(-s * 1.15).f(CONE, 0.09, 0.34, 0.07, D.peau).pop(); if (d.race === 'Gobelin') for (const s of [-1, 1]) m.push().t(s * h * 0.78, h * 0.05, 0).rz(-s * 1.4).f(CONE, 0.2, 0.52, 0.08, D.peau).pop(); if (d.race === 'Orc') { m.b(0, -h * 0.34, h * 0.36, h * 0.8, h * 0.3, h * 0.42, D.peau); for (const s of [-1, 1]) m.k(s * h * 0.26, -h * 0.12, h * 0.56, 0.07, 0.16, 0.07, OS); }
  for (const k of L.t) tete(m, k, D, T, X, id, c);
  if(id==='raider'||id==='brute'){
    m.b(0,.08,h*.48,h*.94,.14,.065,NOIR);
    for(const side of [-1,1])m.push().t(side*h*.21,.07,h*.55).rz(side*.23)
      .b(0,0,0,.16,.053,.046,rgb('#ff9638'),.95).pop()
  } m.pop();
  // bras : armement, frappe, garde, marche
  const by = D.th * 0.88, ax = D.tw * 0.5 + D.tw * 0.14, ep = D.tw * 0.24, mix = (v, q) => (Q ? v * (1 - Q.p) + q : v), bras = (s, a, z, arme) => { m.push().t(s * ax, by, 0).rz(s * z).rx(a).b(0, -D.br * 0.45, 0, ep, D.br * 0.9, ep, id === 'ossuar' ? OS : L.r ? T : D.peau).b(0, -D.br * 0.86, 0, ep * 1.15, ep * 1.1, ep * 1.15, CUIR); if (arme) { m.t(0, -D.br * 0.9, 0.02).rx(-0.35 + (Q && s > 0 ? Q.w : 0)); ARMES[arme](m, X); } m.pop(); };
  const dist = ['arc', 'baton', 'batonSoleil', 'batonFeuille', 'batonAile', 'livre', 'fuseau', 'cor', 'longuevue'].includes(L.a);
  const aD = p.garde ? -1.35 : p.geste ? -2.6 : dist ? -0.75 - elan * 0.8 - frap * 0.9 - jb * 0.12 : -0.35 + jb * 0.5 - elan * 2.3 - frap * 1.1, aG = p.garde ? -1.45 : p.geste ? -2.4 : L.g ? -0.55 - jb * 0.4 - (['hache', 'dague', 'piolet', 'mailloche', 'cymbale', 'poing'].includes(L.g) ? elan * 1.9 + frap * 1.3 : 0) : -0.15 - jb * 0.6 - elan * 0.5;
  if (L.d === 'mortier') { bras(1, -2.4, 0.2); bras(-1, -2.4, 0.2); } else { bras(1, mix(aD, Q?.d), 0.1 + (p.garde ? -0.4 : 0) + (Q ? Q.z : 0), L.a); bras(-1, mix(aG, Q?.g), 0.12 + (p.garde ? -0.45 : 0) + (Q && ['cri', 'tourne', 'leve', 'saut'].includes(p.q.g) ? Q.z : 0), L.g); }
  m.pop();
}
const hauteurFigurine = (id) => { const d = FICHES[id], D = RACE[d.race], L = ALLURE[id]; return (D.j + D.th + D.hd * 1.1) * (L.e || 1) * (L.h ? 1.12 : 1) + 0.1; };
const couleurAccent = (id) => rgb(ALLURE[id]?.x || '#ffffff');

window.M1_FIG = { Pile, rgb, dessinerFigurine, hauteurFigurine, couleurAccent, duel: DUEL, fiches: (f) => { FICHES = f; } };
})();
