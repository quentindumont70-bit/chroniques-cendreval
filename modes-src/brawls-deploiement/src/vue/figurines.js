// Figurines procédurales : chaque unité a sa silhouette, son arme, son accessoire. Aucune image importée.
import { UNITES, HEROS, TEINTES } from '../data/roster.js';
import { BOITE, CYL, CONE, BOULE, ANNEAU } from './gl.js';
export const rgb = (h) => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 1.25);
const mel = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), fonce = (a, k) => a.map((v) => v * k);

export class Pile { // matrices 3x4 en lignes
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
  sevan_leader: { a: 'epee', g: 'ecu', t: ['bonnet', 'cape'], d: 'corde', h: 1, x: '#ffd070' }, grimjaw_leader: { a: 'grandeHache', t: ['epaulieres', 'crete', 'cape'], h: 1, e: 1.12, x: '#ff5a3a' }, sanchez_leader: { a: 'baton', t: ['casqueAudio', 'cape'], h: 1, x: '#9a6bff' },
  halgrim_leader: { a: 'marteau', g: 'ecu', t: ['barbeBlanche', 'epaulieres', 'cape'], h: 1, e: 1.12, x: '#ffb84a' }, kestrel_leader: { a: 'lance', t: ['plumes', 'cape'], h: 1, x: '#4ae0c0' }, isolde_leader: { a: 'baton', t: ['tiare', 'cheveuxClairs', 'cape'], r: 1, h: 1, x: '#ff7ad0' },
};
// Couleurs des 45 teintes : les noms viennent du Catalogue_Teintes, les valeurs sont proposées ici.
export const TONS = {
  Orc: ['#7a3a24', '#6a2028', '#e8602a', '#8a7a78', '#241c22'], Nain: ['#a8b4c2', '#b8743c', '#3c4a62', '#d8a834', '#a8d8f0'], Gobelin: ['#4aa088', '#b8b040', '#6ae020', '#a05a28', '#30ff70'], 'Mort-vivant': ['#4a3270', '#c8c2b8', '#c070ff', '#2a2038', '#40e8c8'],
  Humaine: ['#e0a83c', '#8a6244', '#c0c4d0', '#6a2c86', '#ffd850'], Elfe: ['#2c5a3a', '#9ad84a', '#6a5a34', '#d0682c', '#c8f060'], Plainsfolk: ['#b0a48c', '#e8b83c', '#5a7088', '#b04a2c', '#ff9a50'], 'Haut-Elfe': ['#c8d4f0', '#28346a', '#c89a4a', '#98a0b0', '#e8f0ff'], Troll: ['#2a6a5a', '#7a4aa0', '#40c8b0', '#c04a68', '#ff60e0'],
};
export const NOMS_TONS = TEINTES;
const BOIS = rgb('#6b4527'), FER = rgb('#b9c2cc'), FERS = rgb('#5d6672'), OS = rgb('#efe7cc'), CUIR = rgb('#5a3a26'), NOIR = rgb('#1e1a22'), CAMP = [rgb('#3fb6ff'), rgb('#ff4b3a')];

const ARMES = {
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
    case 'casqueAudio': m.push().t(0, h * 0.2, 0).rx(Math.PI / 2).f(ANNEAU, h * 1.7, 0.6, h * 1.7, NOIR).pop(); for (const s of [-1, 1]) m.b(s * h * 0.62, 0, 0, 0.13, 0.24, 0.22, X, 0.75); break;
  }
}
const DOS = {
  sacoche(m, X) { m.b(0, 0, -0.1, 0.5, 0.42, 0.24, CUIR); m.b(0, 0.02, -0.24, 0.1, 0.24, 0.03, rgb('#d83a3a')); m.b(0, 0.02, -0.24, 0.24, 0.1, 0.03, rgb('#d83a3a')); }, fioles(m, X) { m.b(0, 0, -0.08, 0.42, 0.34, 0.16, BOIS); [[-0.13, '#ff5a7a'], [0, '#5affc0'], [0.13, '#ffd23c']].forEach(([x, c]) => m.c(x, 0.2, -0.1, 0.12, 0.26, 0.12, rgb(c), 0.85)); },
  mortier(m, X) { m.push().t(0, 0.34, -0.06).rx(1.05).f(CYL, 0.52, 1.15, 0.52, FERS).t(0, 0.5, 0).f(CYL, 0.6, 0.16, 0.6, X).f(BOULE, 0.36, 0.34, 0.36, rgb('#ffb040'), 1).pop(); }, baril(m, X) { m.c(0, -0.06, 0.18, 0.98, 0.82, 0.86, BOIS); m.c(0, 0.16, 0.18, 1.02, 0.09, 0.9, FERS); m.c(0, -0.28, 0.18, 1.02, 0.09, 0.9, FERS); m.b(0.3, 0.06, 0.6, 0.26, 0.3, 0.05, X); }, corde(m, X) { m.push().t(0, 0, -0.08).rx(Math.PI / 2).f(ANNEAU, 0.62, 2, 0.62, rgb('#e6c884')).t(0, -0.06, 0).f(CYL, 0.4, 0.1, 0.4, rgb('#c8a45c')).pop(); }, carquois(m, X) { m.push().t(0.08, 0.06, -0.1).rz(0.4).f(CYL, 0.18, 0.62, 0.18, CUIR).b(0, 0.4, 0, 0.13, 0.2, 0.13, X).pop(); },
  etendard(m, X) { m.b(0.12, 0.62, -0.1, 0.05, 1.7, 0.05, BOIS); m.b(-0.12, 1.18, -0.1, 0.46, 0.46, 0.04, X); m.b(-0.12, 1.18, -0.13, 0.14, 0.14, 0.03, OS); }, orbes(m, X, t) { for (let i = 0; i < 3; i++) m.push().ry(t * 1.5 + i * 2.09).t(0, 0.32 + Math.sin(t * 2 + i) * 0.08, 0.62).f(BOULE, 0.17, 0.17, 0.17, X, 1).pop(); }, metier(m, X, t) { for (let i = 0; i < 4; i++) m.push().t(0, 0.2, -0.16).rz(i * 0.785 + t * 0.3).f(BOITE, 1.05, 0.03, 0.03, X, 0.8).pop(); }, tambour(m, X) { m.push().t(0, -0.08, 0.5).rx(0.35).f(CYL, 0.72, 0.44, 0.72, BOIS).t(0, 0.24, 0).f(CYL, 0.76, 0.05, 0.76, OS).pop(); m.b(0, -0.08, 0.86, 0.12, 0.3, 0.05, X); },
};
/** Pose : p = { t, marche (phase), va (0-1), arme (0-1), coup (0-1), garde, sonne, roule (0-1), geste, chute (0-1) } */
export function dessinerFigurine(m, id, p, o = {}) {
  const d = UNITES[id] || HEROS[id], L = ALLURE[id], D = { ...RACE[d.race], peau: rgb(id === 'thornbark' ? '#7a5836' : id === 'bulmog' ? '#67808c' : RACE[d.race].p) }, T = rgb(o.ton || d.color), X = rgb(L.x), T2 = fonce(T, 0.62), c = o.camp ?? 0, e = (L.e || 1) * (L.h ? 1.12 : 1), t = p.t;
  m.push();
  if (o.socle !== false) { if (!o.plat) m.c(0, 0.04, 0, L.h ? 1.3 : 1.06, 0.08, L.h ? 1.3 : 1.06, NOIR); m.push().t(0, 0.1, 0).f(ANNEAU, L.h ? 1.42 : 1.14, 1, L.h ? 1.42 : 1.14, CAMP[c], 0.75).pop(); m.t(0, 0.08, 0); }
  m.s(e);
  if (p.chute) { m.rx(-1.5 * Math.min(1, p.chute * 1.6)); m.s(1, 1 - p.chute * 0.3, 1); }
  const va = p.va, ph = p.marche, saut = Math.abs(Math.sin(ph)) * 0.09 * va + Math.sin(t * 2.4 + (o.g || 0)) * 0.012, bas = p.garde ? 0.1 : 0; m.t(0, saut - bas, 0);
  if (p.roule) m.t(0, 0.6, 0).rx(p.roule * 6.28).t(0, -0.6, 0).s(1, 0.86, 1); if (p.sonne) m.rz(Math.sin(t * 9) * 0.1);
  const jb = Math.sin(ph) * 0.75 * va, hanche = D.j;
  if (L.r) { m.push().t(0, hanche * 0.52, 0).rx(va * 0.08).f(CYL, D.tw * 1.25, hanche * 1.02, D.td * 1.9, T2).pop(); m.k(0, hanche * 0.82, 0, D.tw * 1.6, hanche * 1.15, D.td * 2.3, T); }
  else for (const s of [-1, 1]) m.push().t(s * D.tw * 0.26, hanche, 0).rx(jb * s).b(0, -hanche * 0.45, 0, D.tw * 0.36, hanche * 0.9, D.td * 0.62, id === 'thornbark' || id === 'ossuar' ? D.peau : T2).b(0, -hanche + 0.06, 0.05, D.tw * 0.4, 0.13, D.td * 0.95, id === 'ossuar' ? OS : CUIR).pop();
  const arm = p.arme || 0, cp = p.coup || 0, elan = arm > 0 ? arm : 0, frap = cp > 0 ? Math.sin(Math.min(1, cp * 1.4) * Math.PI) : 0;
  m.t(0, hanche, 0).rx(0.06 * va + frap * 0.28 - elan * 0.16).ry(elan * 0.5 - frap * 0.6);
  if (id === 'thornbark') { m.c(0, D.th * 0.5, 0, D.tw * 1.5, D.th * 1.15, D.td * 2, D.peau); m.b(0, D.th * 0.5, D.td * 0.95, 0.2, 0.3, 0.05, fonce(D.peau, 0.5)); }
  else if (id === 'ossuar') { m.b(0, D.th * 0.5, 0, 0.12, D.th, 0.12, OS); for (let i = 0; i < 3; i++) m.b(0, D.th * (0.45 + i * 0.2), 0.03, D.tw * (0.9 + i * 0.12), 0.09, D.td, OS); m.b(0, 0.06, 0, D.tw, 0.16, D.td, T); }
  else { m.b(0, D.th * 0.3, 0, D.tw * 0.86, D.th * 0.6, D.td * 0.92, T2); m.b(0, D.th * 0.68, 0.01, D.tw, D.th * 0.62, D.td, T); m.b(0, D.th * 0.06, 0, D.tw * 0.92, 0.11, D.td * 1.02, CUIR); m.b(0, D.th * 0.06, D.td * 0.53, 0.13, 0.12, 0.03, X, L.h ? 0.6 : 0.15); }
  if (L.d) { m.push().t(0, D.th * 0.6, L.d === 'baril' || L.d === 'tambour' || L.d === 'orbes' ? 0 : -D.td * 0.5); DOS[L.d](m, X, t); m.pop(); }
  if (L.t.includes('epaulieres')) for (const s of [-1, 1]) { m.o(s * D.tw * 0.56, D.th * 0.94, 0, 0.36, 0.28, 0.38, FERS); m.push().t(s * D.tw * 0.66, D.th * 1.05, 0).rz(-s * 0.6).f(CONE, 0.12, 0.26, 0.12, X).pop(); }
  if (L.t.includes('cape')) { m.push().t(0, D.th * 0.95, -D.td * 0.55).rx(0.12 + va * 0.45 + Math.sin(t * 5) * 0.05 * (0.4 + va)); m.b(0, -0.42, 0, D.tw * 1.05, 0.9, 0.06, mel(CAMP[c], T, 0.35)); m.b(0, -0.84, 0, D.tw * 1.1, 0.07, 0.07, X, 0.3); m.pop(); }
  // tête
  m.push().t(0, D.th + D.hd * 0.52, 0.03).rx(-0.05 * va + (p.sonne ? 0.3 : 0)); const h = D.hd;
  if (!L.t.includes('capuche') && !L.t.includes('voile')) { m.f(BOULE, h * 1.08, h * 1.08, h * 1.02, D.peau); m.b(0, -h * 0.2, h * 0.12, h * 0.72, h * 0.5, h * 0.72, D.peau); for (const s of [-1, 1]) m.b(s * h * 0.2, h * 0.04, h * 0.49, h * 0.15, h * 0.17, 0.03, d.race === 'Mort-vivant' ? X : NOIR, d.race === 'Mort-vivant' ? 1 : 0); }
  if (['Elfe', 'Haut-Elfe'].includes(d.race) && id !== 'thornbark') for (const s of [-1, 1]) m.push().t(s * h * 0.62, h * 0.08, 0).rz(-s * 1.15).f(CONE, 0.09, 0.34, 0.07, D.peau).pop(); if (d.race === 'Gobelin') for (const s of [-1, 1]) m.push().t(s * h * 0.78, h * 0.05, 0).rz(-s * 1.4).f(CONE, 0.2, 0.52, 0.08, D.peau).pop(); if (d.race === 'Orc') { m.b(0, -h * 0.34, h * 0.36, h * 0.8, h * 0.3, h * 0.42, D.peau); for (const s of [-1, 1]) m.k(s * h * 0.26, -h * 0.12, h * 0.56, 0.07, 0.16, 0.07, OS); }
  for (const k of L.t) tete(m, k, D, T, X, id, c); m.pop();
  // bras : armement, frappe, garde, marche
  const by = D.th * 0.88, ax = D.tw * 0.5 + D.tw * 0.14, ep = D.tw * 0.24, bras = (s, a, z, arme) => { m.push().t(s * ax, by, 0).rz(s * z).rx(a).b(0, -D.br * 0.45, 0, ep, D.br * 0.9, ep, id === 'ossuar' ? OS : L.r ? T : D.peau).b(0, -D.br * 0.86, 0, ep * 1.15, ep * 1.1, ep * 1.15, CUIR); if (arme) { m.t(0, -D.br * 0.9, 0.02).rx(-0.35); ARMES[arme](m, X); } m.pop(); };
  const dist = ['arc', 'baton', 'batonSoleil', 'batonFeuille', 'batonAile', 'livre', 'fuseau', 'cor', 'longuevue'].includes(L.a);
  const aD = p.garde ? -1.35 : p.geste ? -2.6 : dist ? -0.75 - elan * 0.8 - frap * 0.9 - jb * 0.12 : -0.35 + jb * 0.5 - elan * 2.3 - frap * 1.1, aG = p.garde ? -1.45 : p.geste ? -2.4 : L.g ? -0.55 - jb * 0.4 - (['hache', 'dague', 'piolet', 'mailloche', 'cymbale', 'poing'].includes(L.g) ? elan * 1.9 + frap * 1.3 : 0) : -0.15 - jb * 0.6 - elan * 0.5;
  if (L.d === 'mortier') { bras(1, -2.4, 0.2); bras(-1, -2.4, 0.2); } else { bras(1, aD, 0.1 + (p.garde ? -0.4 : 0), L.a); bras(-1, aG, 0.12 + (p.garde ? -0.45 : 0), L.g); }
  m.pop();
}
export const hauteurFigurine = (id) => { const d = UNITES[id] || HEROS[id], D = RACE[d.race], L = ALLURE[id]; return (D.j + D.th + D.hd * 1.1) * (L.e || 1) * (L.h ? 1.12 : 1) + 0.1; };
export const couleurAccent = (id) => rgb(ALLURE[id]?.x || '#ffffff');
