// Le Sentier des Maraudeurs (M1) en relief. Vue seulement : lit l'état du moteur de play.html, ne le modifie jamais.
// Repère : X court de ton Totem (gauche) au Totem rouge (droite), Z du haut (Crête) vers le bas (Racines).
(() => { 'use strict';
const { creerGL, Lot, M4, nor, sub, cro, BOITE, CYL, CONE, BOULE, ANNEAU } = window.M1_3D, { Pile, rgb, dessinerFigurine, hauteurFigurine, couleurAccent, fiches } = window.M1_FIG;
const lerp = (a, b, t) => a + (b - a) * t, borne = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), doux = (x) => { x = borne(x); return x * x * (3 - 2 * x); };
const angle = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;
const KX = 0.083, KZ = 0.066, monde = (a, b) => [(256.5 - b) * KX, (a - 200) * KZ], LARGE = 1.22;
const BLEU = rgb('#3fb6ff'), ROUGE = rgb('#ff4b3a'), OR = rgb('#ffd45a'), CAMPS = [BLEU, ROUGE], BLANC = [1, 1, 1];
const AMB = { sol: [0.5, 0.78, 0.5], solC: [1.32, 1.12, 0.82], ciel: [0.56, 0.68, 0.84], brume: rgb('#86b7ae') };
const DISTANCE = { fizzwick: 'lance', cinderpocket: 'tir', marrow: 'tir', maribel: 'leve', willow: 'tir', widesky: 'lance', lysander: 'leve', tumba: 'tir', brenna: 'leve', fenwick: 'cri', korrin: 'tir', yuna: 'tir', sylve: 'leve', mc_krash: 'tir', brann: 'leve', veranne: 'leve', archer: 'tir', wraith: 'tir' };
const MELEE = { brute: ['ecrase'], gorlok: ['taille', 'ecu'], bramm: ['ecrase', 'taille'], kevin: ['estoc', 'revers', 'taille'], sevan_leader: ['taille', 'revers', 'estoc'] }, FEU = ['fizzwick', 'cinderpocket'];
/** Ce que lance chaque figurine à distance, d'après l'arme déjà sculptée. Vue seulement : ni portée, ni dégâts, ni temps de vol. */
const TIR = { fizzwick: 'fiole', cinderpocket: 'boulet', marrow: 'arcane', korrin: 'arcane', lysander: 'arcane', veranne: 'arcane', wraith: 'arcane', willow: 'feuille', sylve: 'feuille', maribel: 'rayon', brenna: 'rayon', brann: 'rayon', yuna: 'fleche', archer: 'fleche', widesky: 'lame', mc_krash: 'lame', tumba: 'son', fenwick: 'son' };
/** Courbe du vol, hauteur en unités : la fiole est lancée en cloche, le boulet tendu, les sorts presque droits. */
const VOL = { fiole: 2.4, boulet: 0.9, arcane: 0.7, feuille: 0.9, rayon: 0.25, fleche: 0.6, lame: 0.8, son: 0.3 };
const hz = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
const bruit = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = doux(x - i), v = doux(z - j), a = hz(i, j), b = hz(i + 1, j), c = hz(i, j + 1), d = hz(i + 1, j + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };

let pertes = 0, R = null; // rendu unique : une seule toile WebGL pour toutes les parties de la page

function construire(champ,soft) {
  // ---------- tracés ----------
  const voies = [0, 1, 2].map((k) => { const L = []; for (let d = 0; d <= champ.distances[k]; d += 4) { const [a, b] = champ.point(k, d), [x, z] = monde(a, b); L.push({ d, x, z }); } return L; });
  const riviereX = (z) => { const a = z / KZ + 200, P = [[-420, 215], [-75, 225], [16, 240], [102, 257], [173, 249], [220, 252], [300, 229], [395, 220], [800, 196]]; let i = 0; while (i < P.length - 2 && P[i + 1][0] < a) i++; const f = borne((a - P[i][0]) / (P[i + 1][0] - P[i][0])); return (256.5 - lerp(P[i][1], P[i + 1][1], f)) * KX + Math.sin(z * 0.7) * 0.25; };
  const profil = [(f) => 0.55 + 1.75 * doux((f - 0.1) / 0.2) * doux((0.9 - f) / 0.2), (f) => 0.55 + 0.35 * doux((f - 0.12) / 0.2) * doux((0.88 - f) / 0.2), (f) => 0.55 - 0.2 * doux((f - 0.12) / 0.2) * doux((0.88 - f) / 0.2)];
  voies.forEach((L, k) => L.forEach((p) => { p.y = profil[k](p.d / champ.distances[k]); p.eau = Math.abs(p.x - riviereX(p.z)) < 1.75; }));
  const tous = voies.flatMap((L, k) => L.map((p) => ({ ...p, k })));
  const pres = (x, z) => { let d2 = 1e9, q = null, s = 0, w = 0; for (const p of tous) { const e = (p.x - x) ** 2 + (p.z - z) ** 2; if (e < d2) { d2 = e; q = p; } const v = 1 / (e * e + 0.02); s += p.y * v; w += v; } return { d: Math.sqrt(d2), q, y: s / w }; };
  const NX = 171, NZ = 141, P0 = 0.4, X0 = -34, Z0 = -30, H = new Float32Array(NX * NZ), D = new Float32Array(NX * NZ), KV = new Uint8Array(NX * NZ);
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const x = X0 + i * P0, z = Z0 + j * P0, q = pres(x, z), n = bruit(x * 0.22 + 5, z * 0.22), m = bruit(x * 0.8, z * 0.8), r = Math.abs(x - riviereX(z)), hors = Math.max(0, Math.abs(x) - 18, z - 11), nord = Math.max(0, -z - 11.5);
    let y = q.y + doux((q.d - LARGE) / 1.3) * (-0.12 + n * 1.05 + m * 0.3) + hors * 0.12 * n + Math.min(5.2, nord * (0.55 + n * 0.8));
    if (q.d > LARGE && q.k === 0 && z > q.q.z) y -= doux((q.d - LARGE) / 1.1) * 0.6; // la Crête tombe à pic côté vallée
    y = lerp(-1.7, y, doux((r - 1.35) / 1.15)); H[j * NX + i] = y; D[j * NX + i] = q.d; KV[j * NX + i] = q.q.k;
  }
  const ij = (x, z) => { const u = borne((x - X0) / P0, 0, NX - 1.001), v = borne((z - Z0) / P0, 0, NZ - 1.001); return [Math.floor(u), Math.floor(v), u % 1, v % 1]; };
  const h = (x, z) => { const [i, j, u, v] = ij(x, z), k = j * NX + i; return lerp(lerp(H[k], H[k + 1], u), lerp(H[k + NX], H[k + NX + 1], u), v); }, dist = (x, z) => { const [i, j] = ij(x, z); return D[j * NX + i]; };
  /** Point d'une voie du moteur : position, hauteur de marche et direction. */
  const pt = (k, d, cote = 0) => { d = borne(d, 0, champ.distances[k]); const [a, b] = champ.point(k, d), [a1, b1] = champ.point(k, Math.max(0, d - 5)), [a2, b2] = champ.point(k, Math.min(champ.distances[k], d + 5)), [x, z] = monde(a, b), dx = (b1 - b2) * KX, dz = (a2 - a1) * KZ, l = Math.hypot(dx, dz) || 1; return { x: x - dz / l * cote, z: z + dx / l * cote, y: profil[k](d / champ.distances[k]) + 0.05, dir: Math.atan2(dx, dz) }; };

  // ---------- terrain ----------
  const T = [], C = { roc: rgb('#7f8796'), roc2: rgb('#5a6078'), rocR: rgb('#94705f'), rocR2: rgb('#614555'), sable: rgb('#b9a273'), lit: rgb('#31565c') };
  const PRE = ['#1f5c46', '#3c8444', '#7fae48'].map(rgb), FEU = ['#4a3438', '#7d553a', '#a98248'].map(rgb), LISIERE = [rgb('#1c4548'), rgb('#432632')];
  const mel = (a, b, t) => a.map((v, i) => v + (b[i] - v) * borne(t));
  // Couleur du pré en un sommet : le pinceau passe ensuite dans le shader, en grappes de pixels.
  const peindre = (x, y, z, d) => {
    const q = bruit(x * 0.5, z * 0.5), g = bruit(x * 1.3 + 3, z * 1.3), R = doux((x - 1 + q * 5) / 11), ton = (L) => mel(mel(L[0], L[1], q * 1.9), L[2], (q - 0.5) * 1.5 + g * 0.35 + doux((3 - d) / 2.4) * 0.3);
    let c = mel(ton(PRE), ton(FEU), R); c = mel(c, mel(...LISIERE, R), doux((d - 2.8) / 6) * 0.62);
    const r = Math.abs(x - riviereX(z)); if (r < 2.5 && y < 0.7 && d > LARGE) c = mel(C.sable, c, (r - 1.7) * 1.4); return y < -0.9 ? C.lit : c;
  };
  const NS = new Float32Array(NX * NZ * 3), CS = new Float32Array(NX * NZ * 3); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i, e = (u, v) => H[borne(v, 0, NZ - 1) * NX + borne(u, 0, NX - 1)]; NS.set(nor([e(i - 1, j) - e(i + 1, j), 2 * P0, e(i, j - 1) - e(i, j + 1)]), k * 3); CS.set(peindre(X0 + i * P0, H[k], Z0 + j * P0, D[k]), k * 3); }
  const tri = (...S) => { const P = S.map(([u, v]) => [X0 + u * P0, H[v * NX + u], Z0 + v * P0]), n = nor(cro(sub(P[1], P[0]), sub(P[2], P[0]))), raide = n[1] < 0.72; let pr = 1e9, kv = 0; for (const [u, v] of S) if (D[v * NX + u] < pr) { pr = D[v * NX + u]; kv = KV[v * NX + u]; } S.forEach(([u, v], i) => { const k = v * NX + u, dv = borne(1 - D[k] / 2.44); T.push(...P[i], ...(raide ? n : NS.subarray(k * 3, k * 3 + 3)), ...CS.subarray(k * 3, k * 3 + 3), pr < 2.44 ? -(kv * 2 + Math.max(0.002, dv * 0.999)) : 0); }); };
  for (let j = 0; j < NZ - 1; j++) for (let i = 0; i < NX - 1; i++) { const a = [i, j], b = [i, j + 1], c = [i + 1, j + 1], d = [i + 1, j]; if ((i + j) % 2) { tri(a, b, c); tri(a, c, d); } else { tri(a, b, d); tri(b, c, d); } }
  // rivière en quatre paliers : grande chute au nord, puis deux sauts entre les ponts. Rouge = distance à la rive, vert = nappe qui tombe, alpha = écume.
  const SAUTS = [[-13.7, 1.5, 3.5, 0.2], [-5.2, 1.1, 0.2, -0.42], [3.7, 1, -0.42, -0.86]];
  const eauY = (z) => { let y = SAUTS[0][2]; for (const [z0, l, , bas] of SAUTS) if (z > z0) { const haut = y; y = lerp(haut, bas, doux((z - z0) / l)); } return y; };
  const PILES = voies.map((L) => L.filter((p) => p.eau).map((p) => p.z)), PAS = 0.25;
  for (let j = 0; j < 190; j++) { const z = -14.4 + j * PAS, mi = z + PAS / 2, saut = SAUTS.find(([z0, l]) => mi > z0 && mi < z0 + l), pied = SAUTS.find(([z0, l]) => mi >= z0 + l - 0.1 && mi < z0 + l + 1.5), pile = Math.min(...PILES.flat().map((v) => Math.abs(v - mi))), e = pied ? 0.9 * (1 - (mi - pied[0] - pied[1]) / 1.9) : pile < 1.5 && pile > 1.15 ? 0.3 : 0, n = nor([0, PAS, eauY(z) - eauY(z + PAS)]);
    for (let i = 0; i < 12; i++) { const f = (u) => -1 + u / 6, q = (u, v) => [riviereX(z + v * PAS) + f(u) * 2.5, eauY(z + v * PAS), z + v * PAS, Math.abs(f(u))]; for (const p of [q(i, 0), q(i, 1), q(i + 1, 1), q(i, 0), q(i + 1, 1), q(i + 1, 0)]) T.push(p[0], p[1], p[2], ...n, p[3], saut ? 1 : 0, 0, 2 + borne(e, 0, 1) * 0.95); } }

  // ---------- décor fixe ----------
  const lot = new Lot(), m = new Pile(lot); let g = 11; const al = () => { g = (g * 16807) % 2147483647; return g / 2147483647; }, choix = (L) => L[Math.floor(al() * L.length)], ton = (c, v = 0.12) => { const n = 1 - v + al() * v * 2; return c.map((q) => q * n); };
  const FEUILLES = [['#2a6a4c', '#357a47', '#4b8c45', '#205649'], ['#8b3d2e', '#a3532d', '#6c2d36', '#7a3a30']].map((L) => L.map(rgb)), VIVES = [['#93b04a', '#6ea24a'], ['#d29a41', '#c4702f']].map((L) => L.map(rgb));
  const teinte = (c) => (al() < 0.1 ? choix(VIVES[c]) : choix(FEUILLES[c])), BOIS = rgb('#5d4030'), BOIS2 = rgb('#7b563a'), FER = rgb('#4b4550');
  const roche = (x) => (al() < doux((x - 1) / 9) ? choix([C.rocR, C.rocR2]) : choix([C.roc, C.roc2])), MOUSSE = [rgb('#67883f'), rgb('#8a6a35')];
  // six arbres : sapin étagé, sapin élancé, chêne, bouleau, arbre mort, souche
  const sapin = (s, v, fin) => { m.s(s * (fin ? 0.8 : 1), s * (fin ? 1.35 : 1), s * (fin ? 0.8 : 1)); m.c(0, 0.4, 0, 0.26, 0.8, 0.26, BOIS); const r = al() * 2; for (let i = 0; i < 4; i++) m.push().t(0, 0.95 + i * 0.58, 0).ry(r + i * 0.7).rx(al() * 0.1 - 0.05).f(CONE, 1.9 - i * 0.42, 1.05, 1.9 - i * 0.42, v.map((q) => q * (0.74 + i * 0.17)), -0.025 * i).pop(); };
  const chene = (s, v) => { m.s(s); m.push().rz(al() * 0.2 - 0.1).f(CYL, 0.3, 1.4, 0.3, BOIS).pop(); m.o(0, 1.55, 0, 1.75, 1.15, 1.65, v.map((q) => q * 0.72), -0.03); for (let i = 0; i < 3; i++) m.push().ry(i * 2.1 + al()).o(0.5, 1.75 + i * 0.16, 0, 1, 0.85, 1, v.map((q) => q * (0.86 + i * 0.12)), -0.04).pop(); m.o(0, 2.3, 0, 0.85, 0.6, 0.85, v.map((q) => q * 1.25), -0.06); };
  const bouleau = (s, v) => { m.s(s).rz(al() * 0.14 - 0.07); m.c(0, 1.1, 0, 0.17, 2.2, 0.17, rgb('#d8d2c0')); for (const y of [0.6, 1.1, 1.5]) m.b(0.03, y, 0.03, 0.17, 0.06, 0.16, FER); for (let i = 0; i < 3; i++) m.o(Math.sin(i * 2.2) * 0.3, 1.8 + i * 0.36, Math.cos(i * 2.2) * 0.3, 0.95 - i * 0.17, 0.62, 0.95 - i * 0.17, v.map((q) => q * (0.85 + i * 0.16)), -0.05); };
  const mort = (s) => { const c = rgb('#54424a'); m.s(s); m.push().rz(al() * 0.3 - 0.15).c(0, 0.9, 0, 0.24, 1.9, 0.24, c); for (let i = 0; i < 4; i++) m.push().ry(i * 1.7 + al()).t(0.3, 1 + i * 0.3, 0).rz(-0.9).f(CONE, 0.14, 1.1 - i * 0.15, 0.14, c).pop(); m.pop(); };
  const souche = (s) => { m.s(s); m.c(0, 0.2, 0, 0.6, 0.45, 0.6, BOIS).c(0, 0.43, 0, 0.5, 0.05, 0.5, rgb('#b98d5c')); for (let i = 0; i < 4; i++) m.push().ry(i * 1.6).t(0.35, 0.05, 0).rz(0.35).f(BOITE, 0.5, 0.14, 0.18, BOIS).pop(); };
  // cinq roches : bloc taillé, dalles feuilletées, orgue de basalte, galets, menhir moussu
  const rocher = (s, x, k = Math.floor(al() * 5)) => {
    const c = roche(x), sombre = c.map((q) => q * 0.78), clair = c.map((q) => q * 1.18), mo = MOUSSE[x > 4 ? 1 : 0]; m.s(s);
    if (k === 0) { m.push().rz(al() * 0.4 - 0.2).rx(al() * 0.3).f(BOITE, 1, 0.85, 0.8, c).t(0.08, 0.44, 0).f(BOITE, 0.72, 0.12, 0.62, clair).pop(); m.push().t(0.55, -0.1, 0.25).ry(al() * 3).rz(0.3).f(BOITE, 0.6, 0.5, 0.55, sombre).pop(); }
    else if (k === 1) for (let i = 0; i < 4; i++) m.push().t(al() * 0.16, -0.1 + i * 0.22, al() * 0.16).ry(al() * 0.7).f(BOITE, 1.25 - i * 0.2, 0.2, 0.95 - i * 0.13, i % 2 ? c : i > 2 ? clair : sombre).pop();
    else if (k === 2) for (let i = 0; i < 5; i++) { const a = i * 1.3, r = i ? 0.33 : 0, l = 0.65 + al() * 0.9; m.c(Math.sin(a) * r, l * 0.5 - 0.15, Math.cos(a) * r, 0.36, l, 0.36, i % 2 ? c : sombre).c(Math.sin(a) * r, l - 0.13, Math.cos(a) * r, 0.34, 0.06, 0.34, clair); }
    else if (k === 3) for (let i = 0; i < 4; i++) m.o(Math.sin(i * 2) * 0.42, 0, Math.cos(i * 2.3) * 0.38, 0.65 - i * 0.09, 0.42 - i * 0.05, 0.55, i % 2 ? c : clair);
    else m.push().rz(al() * 0.3 - 0.15).b(0, 0.35, 0, 0.55, 1.2, 0.42, c).b(0.02, 0.98, 0, 0.44, 0.14, 0.36, clair).b(-0.1, 0.5, 0.2, 0.3, 0.4, 0.06, mo).pop();
    if (k < 2) m.push().t(-0.1, k ? 0.68 : 0.5, 0.05).f(BOITE, 0.5, 0.07, 0.45, mo).pop();
  };
  const buisson = (v, s) => { m.s(s); m.o(0, 0.22, 0, 1, 0.66, 0.9, v.map((q) => q * 0.8), -0.03); m.o(0.34, 0.2, 0.2, 0.6, 0.5, 0.6, v, -0.03); m.o(-0.2, 0.42, 0.05, 0.5, 0.36, 0.5, v.map((q) => q * 1.24), -0.04); };
  const fougere = (v) => { for (let i = 0; i < 5; i++) m.push().ry(i * 1.257).t(0, 0.16, 0.2).rx(0.75).f(CONE, 0.16, 0.6, 0.06, v, -0.05).pop(); };
  const devant = (x, z, r) => tous.some((p) => (Math.abs(p.x - x) < 1.5 && z > p.z && z - p.z < r) || (Math.abs(p.z - z) < 1.3 && x < p.x && p.x - x < r * 0.75)); // ne jamais cacher une route, ni en paysage ni en portrait
  const reserves = [[...monde(124, 172), 3.6], [...monde(266, 318), 2.4], ...[0, 2].map((k) => { const p = pt(k, champ.relays[k], k ? -3 : 3); return [p.x, p.z, 2.2]; })]; // rien ne pousse devant les ruines, la source et les sanctuaires
  for (let n = 0; n < (soft ? 820 : 2300); n++) {
    const x = X0 + 1.5 + al() * 65, z = Z0 + 1.5 + al() * 53, d = dist(x, z); if (d < LARGE + 0.5 || Math.abs(x - riviereX(z)) < 2.5 || Math.hypot(x - 16.4, z) < 5 || Math.hypot(x + 16.4, z) < 5 || reserves.some(([a, b, r]) => Math.hypot(x - a, z - b) < r)) continue; const y = h(x, z), c = al() < doux((x - 2) / 9) ? 1 : 0, u = al(), dense = bruit(x * 0.33 + 9, z * 0.33), loin = d > 3.6 && !devant(x, z, 3.6), fond = Math.abs(x) > 20 || Math.abs(z) > 11.5;
    m.push().t(x, y - 0.05, z).ry(al() * 6.28);
    if (loin && (fond || dense > 0.36) && u < 0.8) { const s = 0.74 + al() * 0.5 + (fond ? 0.3 : 0), w = al(); if (z < -6 || x > 7 || fond ? w < 0.62 : w < 0.25) sapin(s, teinte(c), al() < 0.35); else if (w < 0.84 || fond) chene(s * 0.95, teinte(c)); else if (c) mort(s); else bouleau(s, choix(VIVES[0])); }
    else if (u < 0.42 && !fond) { if (al() < 0.6) buisson(teinte(c), 0.5 + al() * 0.45); else fougere(teinte(c)); } else if (u < 0.56 && !fond) { m.t(0, 0.14, 0); rocher(0.35 + al() * 0.55 + (loin ? 0.3 : 0), x); } else if (u < 0.6 && loin && !fond) souche(0.9);
    m.pop();
  }
  // herbes et fleurs en bouquets, plus denses au bord des chemins
  for (let n = 0; n < (soft ? 450 : 1500); n++) { const x = -20 + al() * 40, z = -13 + al() * 25, d = dist(x, z); if (d < LARGE + 0.12 || d > 5 || Math.abs(x - riviereX(z)) < 2.2 || bruit(x * 0.7, z * 0.7 + 4) < 0.42) continue; m.push().t(x, h(x, z), z).ry(al() * 6); const u = al(), r = x > 4; if (u < 0.84) for (let i = 0; i < 3; i++) m.push().t(i * 0.09 - 0.09, 0.12, 0).rz(i * 0.4 - 0.4).f(BOITE, 0.05, 0.26 + al() * 0.16, 0.05, rgb(r ? choix(['#a87838', '#7f4f2c']) : choix(['#8fbf52', '#4f9446'])), -0.07).pop(); else m.c(0, 0.12, 0, 0.03, 0.24, 0.03, rgb('#4f7a3a')).o(0, 0.27, 0, 0.15, 0.1, 0.15, rgb(choix(r ? ['#e0a04a', '#c85a4a'] : ['#efe6c0', '#e58aa0', '#a890e0'])), 0.15); m.pop(); }

  // ---------- les trois voies ----------
  const surEau = (p, r) => Math.abs(p.x - riviereX(p.z)) < r, LD = champ.distances;
  const borde = (k, pas, cote, marge, r, f) => { for (let d = marge; d < LD[k] - marge; d += pas * (0.9 + al() * 0.2)) { const p = pt(k, d, cote); if (!surEau(p, r)) { m.push().t(p.x, p.y, p.z).ry(p.dir); f(d); m.pop(); } } };
  // Crête : chemin de sable, murets de pierre sèche côté montagne, garde-corps côté vide, cairns
  borde(0, 6.6, -1.5, 34, 2.5, () => { if (al() < 0.13) return; const c = ton(rgb('#a79d8d')); m.push().ry(al() * 0.16 - 0.08).b(0, 0.1, 0, 0.4, 0.34, 0.52, c).b(0.02, 0.33, 0.05, 0.34, 0.14, 0.4, c.map((q) => q * 1.16)).pop(); });
  for (let d = 46; d < LD[0] - 46; d += 13) { const p = pt(0, d, 1.5), q = pt(0, d + 13, 1.5); if (surEau(p, 2.7)) continue; m.push().t(p.x, p.y + 0.2, p.z).ry(p.dir).rz(al() * 0.12 - 0.06).b(0, 0.15, 0, 0.14, 0.75, 0.14, BOIS).b(0, 0.55, 0, 0.18, 0.06, 0.18, BOIS2).pop(); if (surEau(q, 2.7) || al() < 0.12) continue; const l = Math.hypot(q.x - p.x, q.z - p.z); for (const y of [0.24, 0.48]) m.push().t((p.x + q.x) / 2, (p.y + q.y) / 2 + y, (p.z + q.z) / 2).ry(Math.atan2(q.x - p.x, q.z - p.z)).f(BOITE, 0.06, 0.06, l, BOIS2).pop(); }
  borde(0, 74, -2.05, 92, 3, () => { for (let i = 0; i < 4; i++) m.push().ry(al() * 3).b(0, 0.14 + i * 0.22, 0, 0.62 - i * 0.13, 0.2, 0.56 - i * 0.12, ton(rgb('#b3a894'))).pop(); });
  // Chaussée : dalles usées et bordures taillées, bornes gravées aux couleurs du camp tenu au départ
  const DALLES = ['#a59b85', '#968f80', '#afa48c', '#8b8680'].map(rgb);
  for (let d = 26; d < LD[1] - 24; d += 6.2) { const p = pt(1, d); if (surEau(p, 1.9)) continue; const dec = al() * 0.7 - 0.35; for (const [a, b] of [[-1.05, dec - 0.35], [dec - 0.35, dec + 0.35], [dec + 0.35, 1.05]]) { if (al() < 0.06) continue; m.push().t(p.x, p.y - 0.035 + al() * 0.03, p.z).ry(p.dir).t((a + b) / 2, 0, 0).ry(al() * 0.08 - 0.04).rz(al() * 0.03 - 0.015).f(BOITE, b - a - 0.07, 0.1, 0.43, ton(choix(DALLES), 0.07)).pop(); } }
  for (const s of [-1, 1]) borde(1, 7.4, s * 1.3, 30, 2.3, () => { if (al() > 0.12) m.push().rz(s * al() * 0.12).b(0, 0.02, 0, 0.26, 0.26, 0.56, ton(rgb('#8d8a92'))).pop(); });
  for (const s of [-1, 1]) borde(1, 82, s * 1.75, s < 0 ? 64 : 104, 3.2, (d) => { const c = CAMPS[d > LD[1] / 2 ? 1 : 0]; m.b(0, 0.05, 0, 0.56, 0.2, 0.56, rgb('#6c6a76')).b(0, 0.42, 0, 0.36, 0.66, 0.36, rgb('#a29c98')).k(0, 0.86, 0, 0.46, 0.26, 0.46, rgb('#c3bbab')).b(0, 0.46, 0, 0.14, 0.24, 0.38, c, 0.55).b(0, 0.46, 0, 0.38, 0.24, 0.14, c, 0.55); });
  // Racines : humus moussu, grosses racines qui longent et traversent, rondins, champignons en grappes
  for (const s of [-1, 1]) borde(2, 5.6, s * 1.5, 34, 2.4, (d) => { const o = Math.sin(d * 0.11 + s) * 0.16, r = 0.2 + 0.1 * Math.sin(d * 0.045 + s * 2); if (r < 0.14) return; m.t(o, 0.02, 0).ry(Math.cos(d * 0.11 + s) * 0.35).rz(al()).b(0, 0, 0, r * 1.5, r * 1.3, 0.66, ton(rgb('#6a4632'))); if (al() < 0.25) m.b(0, r * 0.6, 0, r * 1.1, 0.06, 0.4, MOUSSE[0]); });
  borde(2, 33, 0, 50, 2.3, (d) => { m.ry(0.55 * Math.sin(d * 3)); const c = ton(rgb('#6f4934'), 0.08); for (let i = -4; i <= 4; i++) { const r = 0.24 - Math.abs(i + 1) * 0.022, a = i * 0.8 + d; m.push().t(i * 0.33, -0.03, Math.sin(a) * 0.2).ry(-Math.cos(a) * 0.42).rx(0.78).f(BOITE, 0.44, r, r, c).pop(); } });
  for (let n = 0; n < 15; n++) { const p = pt(2, 44 + al() * (LD[2] - 88), (al() < 0.5 ? -1 : 1) * (1.9 + al() * 0.7)), c = rgb(choix(['#ff8f52', '#5fe3c4', '#f0c65a'])); if (surEau(p, 2.7)) continue; for (let i = 0; i < 4; i++) { const x = p.x + (al() - 0.5) * 0.9, z = p.z + (al() - 0.5) * 0.9, s = (i ? 0.45 : 0.95) + al() * 0.25; if (dist(x, z) < LARGE + 0.1) continue; m.push().t(x, h(x, z), z).s(s).c(0, 0.2, 0, 0.14, 0.4, 0.14, rgb('#d9ccb4')).o(0, 0.43, 0, 0.6, 0.32, 0.6, c, 0.34).o(0.1, 0.52, 0.1, 0.16, 0.1, 0.16, rgb('#fff3d8'), 0.3).pop(); } }

  // ---------- rivière : berges, rochers des sauts, roseaux ----------
  for (const s of [-1, 1]) for (let z = -12; z < 15; z += 0.42) { const x = riviereX(z) + s * (2.15 + al() * 0.5), d = dist(x, z); if (d < LARGE + 0.45) continue; const y = h(x, z), u = bruit(z * 0.5 + s * 9, 4); if (u > 0.5) { const r = riviereX(z) + s * (1.72 + al() * 0.34), l = Math.max(0.5, h(riviereX(z) + s * 2.5, z) + 1.1 - al() * 0.7), c = s > 0 ? C.rocR2 : C.roc2; m.push().t(r, l / 2 - 1.3, z).ry(al()).c(0, 0, 0, 0.5, l, 0.5, ton(c)).c(0, l / 2, 0, 0.47, 0.08, 0.47, al() < 0.4 ? MOUSSE[x > 3 ? 1 : 0] : c.map((q) => q * 1.35)).pop(); } else if (al() < 0.4) { m.push().t(x - s * 0.25, eauY(z) + 0.05, z).ry(al() * 6); rocher(0.5 + al() * 0.35, x, 3); m.pop(); } else if (al() < 0.5) { m.push().t(x - s * 0.35, eauY(z), z); for (let i = 0; i < 4; i++) m.push().t((al() - 0.5) * 0.4, 0.3, (al() - 0.5) * 0.4).rz(al() * 0.3 - 0.15).b(0, 0, 0, 0.04, 0.75, 0.04, rgb('#6f9a4a'), -0.05).b(0, 0.36, 0, 0.07, 0.18, 0.07, rgb('#7a4e33')).pop(); m.pop(); } }
  for (const [z0, l, haut] of SAUTS.slice(1)) for (let i = 0; i < 5; i++) { const u = -1.7 + i * 0.85 + al() * 0.2, z = z0 + (i % 2 ? 0.1 : l * 0.9), x = riviereX(z) + u; m.push().t(x, (i % 2 ? haut : eauY(z + 0.2)) - 0.02, z).ry(al() * 6); rocher(0.42 + al() * 0.22 + (Math.abs(u) > 1.5 ? 0.25 : 0), x, i % 2 ? 0 : 3); m.pop(); }
  // ---------- ponts ----------
  const lanterne = (y) => m.b(0, y, 0, 0.3, 0.07, 0.3, FER).b(0, y + 0.18, 0, 0.2, 0.28, 0.2, rgb('#ffc56a'), 0.85).k(0, y + 0.42, 0, 0.38, 0.2, 0.38, FER);
  const pont = (k, bois) => {
    const E = voies[k].filter((p) => p.eau), d0 = E[0].d - 12, d1 = E.at(-1).d + 12, B = rgb(bois ? '#9a6a40' : '#b5ad9f'), F = rgb(bois ? '#53382a' : '#77727a');
    for (let d = d0, i = 0; d <= d1; d += 4.4, i++) { const p = pt(k, d), bord = bois ? al() * 0.14 : 0; m.push().t(p.x, p.y - 0.06, p.z).ry(p.dir); if (bois) m.push().ry(al() * 0.05 - 0.025).f(BOITE, LARGE * 2 + 0.2 + bord, 0.15, 0.33, ton(B, 0.16)).b(1.05, 0.085, 0, 0.07, 0.03, 0.07, FER).b(-1.05, 0.085, 0, 0.07, 0.03, 0.07, FER).pop(); else { const c = i % 2 ? 0.4 : -0.4; m.b((c - LARGE) / 2, 0, 0, LARGE + c - 0.04, 0.16, 0.34, ton(B, 0.1)).b((c + LARGE) / 2, 0, 0, LARGE - c - 0.04, 0.16, 0.34, ton(B, 0.1)); m.b(0, -0.25, 0, LARGE * 2 - 0.1, 0.36, 0.38, F); } m.pop(); }
    for (const s of [-1, 1]) for (let d = d0, i = 0; d <= d1; d += 11, i++) { const c = s * (LARGE + 0.08), p = pt(k, d, c), q = pt(k, Math.min(d1, d + 11), c), l = Math.hypot(q.x - p.x, q.z - p.z), bout = i === 0 || d + 11 > d1;
      m.push().t(p.x, p.y, p.z).ry(p.dir); if (bois) { m.b(0, -0.6, 0, 0.2, 2.1, 0.2, F).b(0, 0.47, 0, 0.26, 0.1, 0.26, FER); if (!bout) m.push().t(-s * 0.35, -0.55, 0).rz(s * 0.8).f(BOITE, 0.12, 1.1, 0.12, F).pop(); } else m.b(0, -0.7, 0, 0.42, 2.3, 0.5, F).b(0, 0.5, 0, 0.5, 0.14, 0.58, B); if (bout) lanterne(0.6); m.pop();
      if (l > 0.1) { m.push().t((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2).ry(p.dir); if (bois) m.b(0, 0.36, 0, 0.1, 0.1, l, B).b(0, 0.12, 0, 0.06, 0.06, l, F); else m.b(0, 0.17, 0, 0.24, 0.3, l, ton(B, 0.06)).b(0, 0.35, 0, 0.32, 0.08, l, B.map((v) => v * 1.12)); m.pop(); } }
  };
  pont(0, true); pont(1, false); pont(2, true);
  // passages de Ranulf : passerelles de planches et de corde entre deux voies
  const passages = champ.gates.map(([A, B]) => { const a = pt(...A), b = pt(...B), l = Math.hypot(b.x - a.x, b.z - a.z), dir = Math.atan2(b.x - a.x, b.z - a.z), n = Math.round(l / 0.42); for (let i = 3; i <= n - 3; i++) { const f = i / n, y = Math.max(lerp(a.y, b.y, f) + 0.12, h(lerp(a.x, b.x, f), lerp(a.z, b.z, f)) + 0.08); m.push().t(lerp(a.x, b.x, f), y, lerp(a.z, b.z, f)).ry(dir).rz(al() * 0.08 - 0.04).f(BOITE, 0.95 + al() * 0.1, 0.09, 0.33, ton(rgb('#a5743f'), 0.18)); for (const s of [-1, 1]) { if (i % 4 === 0) m.b(s * 0.52, 0.16, 0, 0.1, 0.56, 0.1, BOIS); m.b(s * 0.52, 0.34 - Math.abs((i % 4) - 2) * -0.03, 0, 0.045, 0.045, 0.44, rgb('#c9ad78')); } m.pop(); } return [a, b]; });
  // grande chute et falaise au nord
  { const z = -13.2, x = riviereX(z); for (let i = 0; i < 12; i++) { const s = i < 6 ? -1 : 1, k = i % 6, l = 5.2 - k * 0.5 + al(); m.push().t(x + s * (2.4 + k * 0.95 + al() * 0.3), l / 2 - 1.1, z - 0.3 - k * 0.3).rz(al() * 0.1 - 0.05).ry(al() * 0.6).f(BOITE, 1.15, l, 1.3, ton(k % 2 ? C.roc : C.roc2)).t(0, l / 2, 0).f(BOITE, 1.2, 0.16, 1.35, MOUSSE[0]).pop(); } m.b(x, 1.2, z - 1.6, 4.6, 4.2, 1.2, C.roc2); }
  // guetteur de pierre entre la Crête et la Chaussée
  { const [x, z] = monde(124, 172), y = h(x, z) - 0.1, S = rgb('#a69e90'), S2 = rgb('#7b7570'); m.push().t(x, y, z).ry(0.5).s(1.12); m.b(0, 0.25, 0, 2.6, 0.5, 2.2, S2); m.b(0, 0.6, 0, 2.1, 0.3, 1.8, S); m.b(0, 1.6, 0, 1.3, 1.8, 0.95, S); m.b(0, 1.3, 0.5, 0.9, 1.1, 0.2, S2); for (const s of [-1, 1]) m.push().t(s * 0.9, 1.7, 0).rz(-s * 0.12).b(0, 0, 0, 0.45, 1.5, 0.6, S2).b(0, 0.85, 0, 0.6, 0.35, 0.75, S).pop(); m.b(0, 2.95, 0.02, 0.85, 0.85, 0.8, S); m.b(0, 3.4, 0, 1.05, 0.18, 0.95, S2); m.b(0, 2.98, 0.42, 0.62, 0.14, 0.05, rgb('#7affe8'), 1); m.k(0, 3.75, 0, 0.5, 0.6, 0.5, S); m.push().t(0.2, 2.2, 0.5).rz(0.4).f(BOITE, 0.7, 0.1, 0.12, rgb('#7fa04a')).pop(); m.pop(); for (const [a, b, l] of [[96, 196, 1.5], [152, 150, 2.4], [156, 192, 0.9], [104, 146, 2.1]]) { const [u, v] = monde(a, b); m.push().t(u, h(u, v), v).c(0, 0.15, 0, 0.95, 0.35, 0.95, S2).c(0, l * 0.5, 0, 0.6, l, 0.6, S).c(0, l, 0, 0.85, 0.22, 0.85, S2).pop(); } }
  // source de cristal entre la Chaussée et les Racines
  const [cx, cz] = monde(266, 318), cy = h(cx, cz); { m.push().t(cx, cy, cz).c(0, 0.02, 0, 3, 0.24, 2.6, rgb('#6f7a80')).c(0, 0.13, 0, 2.6, 0.08, 2.2, rgb('#1f8f8c'), 0.3).c(0.1, 0.16, 0.05, 1.7, 0.05, 1.4, rgb('#3cc4b8'), 0.4); for (let i = 0; i < 9; i++) { const a = i * 0.7, r = i < 5 ? 0.45 : 1.25, l = i < 5 ? 1.5 + al() * 0.9 : 0.7 + al() * 0.5; m.push().ry(a).t(0, l * 0.4, r).rx(0.18 + r * 0.16).f(CONE, 0.34, l, 0.34, rgb(i % 2 ? '#7ffbea' : '#48c8e8'), 0.6).pop(); } m.pop(); }
  // racines géantes et champignons, côté sud
  for (const [a, b, s, o] of [[372, 372, 1.25, 0.4], [268, 392, 0.8, 2.2], [382, 262, 1.1, -0.4], [296, 160, 0.95, 1.4], [386, 150, 1, 0]]) { const [x, z] = monde(a, b); if (dist(x, z) < 1.7) continue; m.push().t(x, h(x, z), z).ry(o).s(s); for (let i = 0; i < 7; i++) { const f = i / 6 * Math.PI; m.push().t(Math.cos(f) * 1.5, Math.sin(f) * 1.25, 0).rz(f + Math.PI / 2).f(BOITE, 0.42 - Math.sin(f) * 0.08, 0.95, 0.46, rgb('#7a4d30').map((v) => v * (0.85 + (i % 2) * 0.2))).pop(); } m.o(0, 1.45, 0, 1.4, 0.4, 0.9, rgb('#6da043')); m.pop(); }
  // camp des Maraudeurs et camp allié
  const tente = (x, z, r, c, s = 1) => { m.push().t(x, h(x, z), z).ry(r).s(s); for (const k of [-1, 1]) m.push().t(k * 0.5, 0.62, 0).rz(k * 0.72).f(BOITE, 0.1, 1.7, 1.9, c).pop(); m.b(0, 0.45, 0.8, 0.7, 0.9, 0.06, rgb('#2c2028')); m.b(0, 1.28, 0, 0.12, 0.12, 2.2, rgb('#6b4527')); m.pop(); };
  tente(17.6, -5.2, 2.3, rgb('#b23a2c'), 1.3); tente(18.4, 4.9, 0.9, rgb('#8f2f2a'), 1.2); tente(20.6, 0.4, 1.6, rgb('#c5482f'), 1.5); tente(-17.8, -5, 0.9, rgb('#3a76b8'), 1.25); tente(-18.2, 4.6, 2.2, rgb('#2f5f9c'), 1.25); tente(-20.4, 0.3, 1.6, rgb('#4a8ccb'), 1.4);
  // parvis des deux Totems : dalles en couronne, puis un cercle qui dit le camp. Pierres levées et runes chez nous, défenses et pieux chez eux.
  for (const camp of [0, 1]) {
    const X = camp ? 16.4 : -16.4, P = camp ? ['#6a5558', '#5a4850', '#776260'] : ['#8b8d90', '#7d828c', '#999689'];
    for (const [r, n] of [[2.42, 14], [3.08, 18]]) for (let i = 0; i < n; i++) { const a = i / n * 6.283 + r, x = X + Math.sin(a) * r, z = Math.cos(a) * r; if (al() < (r - 2.3) * 0.16) continue; m.push().t(x, Math.max(h(x, z), dist(x, z) < LARGE ? 0.56 : 0) + 0.01, z).ry(a).f(BOITE, 6.283 * r / n - 0.07, 0.1, 0.6, ton(rgb(choix(P)), 0.08)).pop(); }
    const S = camp ? 1 : -1; for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.36, x = X + S * Math.cos(a) * 5.3, z = Math.sin(a) * 6.2; if (dist(x, z) < LARGE + 0.7) continue; m.push().t(x, h(x, z), z).ry(Math.atan2(x - X, z));
      if (camp) { const q = rgb('#e2d2ae'); m.o(0, 0.1, 0, 0.9, 0.4, 0.8, rgb('#5f4a50')).push().rx(-0.15).c(0, 0.65, 0, 0.36, 1.2, 0.36, q.map((v) => v * 0.82)).t(0, 1.2, 0).rx(-0.4).t(0, 0.45, 0).f(CYL, 0.27, 1, 0.27, q.map((v) => v * 0.94)).t(0, 0.45, 0).rx(-0.45).t(0, 0.4, 0).f(CONE, 0.24, 0.95, 0.24, q).pop().b(0, 0.55, 0, 0.44, 0.1, 0.44, rgb('#7d2f2a')); }
      else { const v = 1.5 + (4 - Math.abs(i - 4)) * 0.12; m.b(0, 0.08, 0, 1, 0.24, 0.8, rgb('#6c7280')).b(0, v / 2, 0, 0.66, v, 0.42, ton(rgb('#a3a29f'), 0.07)).b(0, v + 0.06, 0, 0.76, 0.14, 0.5, rgb('#96938c')); for (const e of [-1, 1]) m.b(0, v * 0.6, e * 0.22, 0.12, 0.5, 0.04, BLEU, 0.7).b(0, v * 0.6 + 0.12, e * 0.22, 0.34, 0.1, 0.04, BLEU, 0.7); } m.pop(); }
  }
  for (let i = 0; i < 26; i++) { const a = -1.45 + i / 25 * 2.9, x = 15.6 + Math.cos(a) * 8, z = Math.sin(a) * 9; m.push().t(x, h(x, z) + 0.75, z).ry(-a).rz(-0.18).c(0, 0, 0, 0.34, 2 + al() * 0.5, 0.34, ton(rgb('#5b3b30'))).k(0, 1.3, 0, 0.36, 0.6, 0.36, rgb('#a58a68')).b(0, 0.5, 0, 0.42, 0.1, 0.42, FER).pop(); }
  for (let i = 0; i < 18; i++) { const a = Math.PI - 1.3 + i / 17 * 2.6, x = -15.6 + Math.cos(a) * 8, z = Math.sin(a) * 9; m.push().t(x, h(x, z) + 0.4, z).ry(-a).b(0, 0, 0, 0.7, 0.9, 1.15, ton(rgb('#8d929c'))).b(0, 0.55, i % 2 ? 0.3 : -0.3, 0.74, 0.35, 0.44, rgb('#aeaaa0')).pop(); }
  const feux = [[12.8, -3.2, 1], [12.9, 3.4, 1], [18.2, -2.6, 1.3], [-12.8, -3.2, 0.9], [-12.9, 3.4, 0.9]].map(([x, z, s]) => ({ x, z, s, y: h(x, z) })); for (const f of feux) m.push().t(f.x, f.y, f.z).c(0, 0.35, 0, 0.16, 0.8, 0.16, rgb('#4a3a38')).c(0, 0.8, 0, 0.62 * f.s, 0.24, 0.62 * f.s, rgb('#5d5462')).pop();
  for (const [x, z] of [[14, -5.4], [13.6, 5.5]]) m.push().t(x, h(x, z), z).b(0, 0.8, 0, 0.12, 1.7, 0.12, rgb('#5b3a25')).o(0, 1.8, 0, 0.5, 0.5, 0.45, rgb('#efe7cc')).b(-0.13, 1.8, 0.22, 0.13, 0.13, 0.05, ROUGE, 0.8).b(0.13, 1.8, 0.22, 0.13, 0.13, 0.05, ROUGE, 0.8).pop();
  const bannieres = [[0, 60, -1.75, 0], [2, 60, 1.75, 0], [0, champ.distances[0] - 58, -1.75, 1], [2, champ.distances[2] - 58, 1.75, 1], [1, champ.distances[1] - 60, 1.8, 1]].map(([k, d, c, camp]) => { const p = pt(k, d, c); return { x: p.x, z: p.z, y: h(p.x, p.z), camp }; });
  const relais = [0, 1, 2].map((k) => { const c = k===0 ? 1 : -1, p = pt(k, champ.relays[k], c * (k===1?2.35:2.15)), q = pt(k, champ.relays[k]); return { x: p.x, z: p.z, y: k===1?q.y:h(p.x, p.z), rx: q.x, rz: q.z, ry: q.y, dir: q.dir }; });
  // Keep silhouettes clear of the capture rings and the walkable path.
  const sanctuaires=relais.map(({x,z,rx,rz})=>{
    x+=(x-rx)*.42;z+=(z-rz)*.42;
    return {x,y:h(x,z),z}
  });
  return { sanctuaires,terrain: new Float32Array(T), decor: lot, h, pt, voies, riviereX, sauts: SAUTS, eauY, passages, feux, bannieres, relais, source: { x: cx, y: cy, z: cz }, champ };
}

// ---------- éléments vivants du décor ----------
function totem(m, camp, f, t, choc, chute) {
  const c = CAMPS[camp], b1 = rgb(camp ? '#8a4a34' : '#7c6a58'), b2 = rgb(camp ? '#5a2b28' : '#524a4c'), OS = rgb('#efe3c2'), pul = 0.65 + 0.35 * Math.sin(t * (f < 0.34 ? 8 : 2.4));
  m.c(0, 0.18, 0, 4, 0.36, 4, rgb('#7d776f')); m.c(0, 0.48, 0, 3.1, 0.3, 3.1, rgb('#a39c90')); for (let i = 0; i < 8; i++) m.push().ry(i * 0.785 + 0.39).t(0, 0.66, 1.35).f(BOITE, 0.3, 0.16, 0.12, c, 0.85).pop();
  if (chute > 0) m.t(0, -chute * 1.2, 0).rz(-chute * 1.35).rx(chute * 0.25);
  const s = choc * 0.13; m.t(Math.sin(t * 70) * s, 0, Math.cos(t * 57) * s).s(1.12); m.ry(camp ? -Math.PI / 2 : Math.PI / 2);
  m.b(0, 1.4, 0, 1.35, 1.55, 1.25, b1); m.b(0, 1.55, 0.65, 1, 0.32, 0.12, b2); for (const e of [-1, 1]) { m.b(e * 0.31, 1.58, 0.73, 0.26, 0.18, 0.05, c, pul); m.push().t(e * 0.78, 1.15, 0.1).rz(e * 0.25).f(CONE, 0.3, 0.9, 0.3, OS).pop(); } for (let i = -2; i <= 2; i++) m.k(i * 0.17, 1.04, 0.69, 0.13, 0.22, 0.08, OS);
  if (f > 0.33) { m.b(0, 2.72, 0, 1.55, 1.08, 1.35, b2); for (const e of [-1, 1]) { m.push().t(e * 1.35, 3, 0).rz(-e * (0.35 + Math.sin(t * 1.7) * 0.05)).b(0, 0, 0, 1.45, 0.52, 0.18, c).b(e * 0.22, -0.36, 0, 0.95, 0.24, 0.13, b1).b(e * 0.45, 0.3, 0, 0.5, 0.18, 0.13, OS).pop(); m.b(e * 0.36, 2.85, 0.71, 0.32, 0.24, 0.06, c, pul); } m.push().t(0, 2.5, 0.85).rx(1.75).f(CONE, 0.36, 0.7, 0.36, rgb('#e8b450')).pop(); }
  if (f > 0.66) { m.b(0, 3.7, 0, 1.12, 0.84, 1.02, b1); m.b(0, 3.75, 0.54, 0.8, 0.2, 0.08, c, pul); for (const e of [-1, 1]) m.push().t(e * 0.66, 4.2, 0).rz(-e * 0.55).f(CONE, 0.3, 1.05, 0.3, OS).pop(); }
  if (!chute) { const y = (f > 0.66 ? 4.95 : f > 0.33 ? 3.95 : 2.8) + Math.sin(t * 1.8) * 0.1; m.push().t(0, y, 0).ry(t).f(BOULE, 0.6, 0.9, 0.6, c, 1).pop(); for (let i = 0; i < 3; i++) m.push().t(0, y, 0).ry(t * 1.6 + i * 2.09).t(0, Math.sin(t * 2 + i) * 0.15, 0.75).f(BOITE, 0.14, 0.24, 0.14, c, 0.9).pop(); }
}
function banniere(m, x, y, z, c, t, haut = 2.7) { m.push().t(x, y, z).b(0, haut / 2, 0, 0.1, haut, 0.1, rgb('#5b3a25')).o(0, haut + 0.05, 0, 0.2, 0.2, 0.2, OR, 0.3); for (let i = 0; i < 4; i++) m.push().t(0.17 + i * 0.27, haut - 0.45 + Math.sin(t * 4 - i * 0.9 + x) * 0.05 * i, Math.sin(t * 4.4 - i * 0.9 + x) * 0.1 * i).f(BOITE, 0.29, 0.8 - i * 0.1, 0.05, c.map((v) => v * (i % 2 ? 0.95 : 0.78)), 0.12).pop(); m.b(0.3, haut - 0.45, 0.05, 0.22, 0.22, 0.04, rgb('#fff1cf'), 0.2); m.pop(); }

function creer(champ, options) {
  const cv = document.createElement('canvas'), sur = document.createElement('canvas'); cv.id = 'battle'; sur.className = 'surcouche'; const G = creerGL(cv); if (!G) return null; const cx = sur.getContext('2d'), M = construire(champ,G.soft), lot = new Lot(), m = new Pile(lot); G.terrain(M.terrain); G.decor(M.decor); if (window.M1_TOTEM) for (const c of [0, 1]) for (const e of [0, 1, 2]) window.M1_TOTEM.volume(c, e, true); // taillés d'avance : aucun à-coup quand un Totem change d'état
  // Sol autour d'un Totem, dalles du parvis comprises, pour poser ses débris. Vu depuis son socle.
  const solTotem = [-16.4, 16.4].map((X) => (x, z) => { const y = M.h(X + x, z); return (Math.hypot(x, z) < 3.42 ? Math.max(y, 0.56) + 0.07 : y) - 0.5; });
  for (const c of [0, 1]) for (const calme of [false, true]) window.M1_TOTEM?.preparer?.(c, calme, solTotem[c]);
  let W = 1, Hh = 1, ratio = 1, iw = 1, ih = 1, qualite = G.soft?370:700, vp = null, oeil = [0, 9, 9], lent = 0, rapide = 0, cam = null, melange = 0, cale = '', tactique = null, portraits = {};
  const V = { trois: true, zoom: 1, pan: 0, ips: 60, anim: new Map(), fx: [], txt: [], morts: [], traits: [], choc: [0, 0], cumul: [0, 0], secousse: 0, t: 0, finale: null, signes: [], ombres: [], leger: false, scelle: false, etat: null, efface: [0, 0], cache: [false, false], marge: { h: 50, b: 130 }, perdu: false };
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); V.perdu = true; R = null; pertes++; });
  const petit = () => Math.min(W, Hh) < 520, fig = () => paysage() ? (petit() ? 2.15 : 1.85) : 2;
  const paysage = () => W > Hh * 1.05; V.paysage = paysage;
  function taille() { const w = cv.clientWidth || cv.parentElement?.clientWidth || 1, hh = cv.clientHeight || 1, r = Math.min(2, window.devicePixelRatio || 1); if (w === W && hh === Hh && r === ratio && cv.width===iw&&cv.height===ih) return; W = w; Hh = hh; ratio = r; sur.width = Math.round(W * r); sur.height = Math.round(Hh * r); definir(); cale = ''; }
  const definir = () => {
    const k=Math.min(ratio,qualite/Math.min(W,Hh),Math.sqrt(1100000/(W*Hh)));
    iw=Math.max(2,Math.round(W*k));ih=Math.max(2,Math.round(Hh*k));
    if(cv.width!==iw||cv.height!==ih){cv.width=iw;cv.height=ih}
  };

  // ---------- caméras ----------
  const REP = M.voies.flatMap((L) => L.filter((_, i) => i % 5 === 0).flatMap((p) => [-1, 1].map((e) => [p.x + e * 0.5, p.y + (e < 0 ? 2.6 : 0.2), p.z + e * 1.15, e < 0]))).concat([[-16.5, 5.4, 0], [16.5, 5.4, 0], [-18, 0.5, 0], [18, 0.5, 0]]);
  function cadrer() {
    const cle = [W, Hh, V.marge.h, V.marge.b].join(); if (cle === cale) return tactique; cale = cle; const P = paysage(), f = P ? [0, 0, -1] : [1, 0, 0], p = P ? (petit() ? 0.76 : 0.9) : 0.98, dir = [f[0] * Math.cos(p), -Math.sin(p), f[2] * Math.cos(p)], dr = P ? [1, 0, 0] : [0, 0, 1], fov = 0.5; let c = [0, 0, 0], D = 50;
    const x0 = -0.98, x1 = 0.98, y1 = 1 - 2 * (V.marge.h - 4) / Hh, y0 = -1 + 2 * (V.marge.b + (petit() ? 2 : 8)) / Hh;
    for (let n = 0; n < 24; n++) { const e = c.map((v, i) => v - dir[i] * D), v = M4.mul(M4.persp(fov, W / Hh, 1, 200), M4.vue(e, c)); let a0 = 9, a1 = -9, b0 = 9, b1 = -9; for (const q of REP) { const s = M4.proj(v, q[0], q[1] + (q[3] && P && petit() ? 1.1 : 0), q[2]); a0 = Math.min(a0, s[0]); a1 = Math.max(a1, s[0]); b0 = Math.min(b0, s[1]); b1 = Math.max(b1, s[1]); } const k = Math.max((a1 - a0) / (x1 - x0), (b1 - b0) / (y1 - y0)), dh = D * Math.tan(fov / 2); c = c.map((q, i) => q + dr[i] * ((a0 + a1) / 2 - (x0 + x1) / 2) * dh * W / Hh + f[i] * ((b0 + b1) / 2 - (y0 + y1) / 2) * dh / Math.sin(p)); D = lerp(D, D * k, 0.8); }
    return (tactique = { c, D, dir, f, dr, fov });
  }
  function viser(s, heros, dt) {
    const T=cadrer(),port=paysage()?-10:9;
    const approche=(a,b,s)=>Math.abs(a-b)<.0001?b:lerp(a,b,Math.min(1,dt*s));
    const z=V.zoomV=approche(V.zoomV||1,V.zoom>1?.64:1,7);
    const pa=V.panV=approche(V.panV||0,V.pan,12);
    const k = (1 - z) / 0.36, c = T.c.map((v, i) => v + (paysage() ? T.dr[i] : T.f[i]) * pa * port * k), D = T.D * z; let but = { e: c.map((v, i) => v - T.dir[i] * D), c, fov: T.fov };
    // Fin : cadrage haut et fixe sur le Totem tombé (il bascule vers +x), sans orbite. Effets légers : plan direct.
    if (V.finale) { const X = V.finale.camp ? 16.4 : -16.4, fov = 0.6, D = borne(3.4 / (Math.tan(fov / 2) * W / Hh), 14, 25), lacet = V.finale.camp ? -0.28 : 0.28, haut = 0.72, f = [X + 1.4, 2.2, 0], e = [f[0] + Math.sin(lacet) * Math.cos(haut) * D, f[1] + Math.sin(haut) * D, f[2] + Math.cos(lacet) * Math.cos(haut) * D], q = V.leger ? 1 : doux(V.finale.t / 0.5); but = { e: but.e.map((v, i) => lerp(v, e[i], q)), c: but.c.map((v, i) => lerp(v, f[i], q)), fov: lerp(but.fov, fov, q) }; }
    melange = lerp(melange, heros ? 1 : 0, Math.min(1, dt * 5)); if (!heros && melange < 0.004) melange = 0;
    if (melange > 0) { if (heros) { const a = heros, chef=s.troops.find(u=>u.hero&&u.hp>0);
      // Move over the shoulder before melee. Ease back as the lane clears.
      const gap=chef?s.troops.reduce((d,u)=>u.red&&u.hp>0&&u.k===chef.k?Math.min(d,Math.abs(u.pos-chef.pos)):d,Infinity):Infinity;
      const duel=V.duel=lerp(V.duel||0,borne((98-gap)/55),1-Math.exp(-dt*5));
      const offset=1.45+duel*(paysage()?3.2:3.4);
      const dir = V.yaw = angle(V.yaw ?? a.route, a.route, Math.min(1, dt * 3.5)), F = [Math.sin(dir), 0, Math.cos(dir)], S = [Math.cos(dir), 0, -Math.sin(dir)], h = paysage() ? 1 : 1.35, e = [a.x - F[0] * 7.4 * h - S[0] * offset, a.y + 4.5 * h + duel*.86, a.z - F[2] * 7.4 * h - S[2] * offset]; // Maintain clearance on the whole boom, including the shoulder after a crossing.
      for(let i=1;i<=6;i++){const f=i/6,ground=M.h(lerp(a.x,e[0],f),lerp(a.z,e[2],f));
        e[1]=Math.max(e[1],a.y+1.4+(ground-a.y)/f)}
      V.pc = { e, c: [a.x + F[0] * (4.2-duel*2.8), a.y + (paysage() ? 0.1 : -0.9) + duel*.95, a.z + F[2] * (4.2-duel*2.8)], fov: 0.86 }; } const q = doux(melange); if (V.pc) but = { e: but.e.map((v, i) => lerp(v, V.pc.e[i], q)), c: but.c.map((v, i) => lerp(v, V.pc.c[i], q)), fov: lerp(but.fov, V.pc.fov, q) }; } else V.yaw = undefined; if(!melange)V.duel=0;
    const u = V.leger ? 0 : V.secousse * V.secousse; // effets légers : l'image ne tremble pas
    // Apply tactical camera kick at composition time to retain the depth cache.
    V.chocEcran=!melange&&!V.finale?[Math.sin(V.t*48)*u*.022,Math.cos(V.t*62)*u*.022]:[0,0];
    if (u > 0.0001 && (melange||V.finale)) { const q = V.t * 48; but.e = [but.e[0] + Math.sin(q) * u * 1.3, but.e[1] + Math.cos(q * 1.3) * u * 0.9, but.e[2] + Math.sin(q * 0.8 + 2) * u * 1.3]; }
    oeil = but.e; vp = M4.mul(M4.persp(but.fov, W / Hh, 0.5, 200), M4.vue(but.e, but.c)); return but;
  }
  /** Ellipse à l'écran (pixels de la scène, origine en bas) et distance sous laquelle les pièces d'un Totem s'effacent. Suit Ranulf image par image. */
  function fenetre(a, oeil) {
    const H = hauteurFigurine(a.id) * lerp(fig(), 1.12, melange), bas = M4.proj(vp, a.x, a.y, a.z), haut = M4.proj(vp, a.x, a.y + H, a.z), y = (a.y + H * 0.55);
    const c = M4.proj(vp, a.x, y, a.z); if (c[2] <= 0.2) return null;
    const h = Math.abs(haut[1] - bas[1]) * 0.5 * ih * 0.5 * doux(melange); // demi-hauteur de Ranulf à l'écran
    return { e: [(c[0] * 0.5 + 0.5) * iw, (c[1] * 0.5 + 0.5) * ih, h * 1.9, h * 1.65], d: Math.hypot(a.x - oeil[0], y - oeil[1], a.z - oeil[2]) + 0.2 };
  }
  /** Corps d'un Totem à retirer quand il passe entre la caméra et Ranulf : 0 entier, 1 socle seul. Fondu d'un quart de seconde, jamais d'état intermédiaire durable. Ombre, socle et PV restent. */
  function efface(a, dt) {
    const H = hauteurFigurine(a.id) * lerp(fig(), 1.12, melange), bas = M4.proj(vp, a.x, a.y, a.z), haut = M4.proj(vp, a.x, a.y + H, a.z), u = (haut[1] - bas[1]) / H; // u : une unité du monde à l'écran, à la profondeur de Ranulf
    return V.efface = [0, 1].map((i) => {
      const X = i ? 16.4 : -16.4, pied = M4.proj(vp, X, 1, 0), tete = M4.proj(vp, X, 6.2, 0), avant = V.cache[i]; let cache = false;
      if (bas[2] > 0.2 && pied[2] > 0.2) cache = Math.abs(pied[0] - bas[0]) * iw / ih < (2.1 * bas[2] / pied[2] + (avant ? 1.3 : 0.9)) * u && bas[2] - pied[2] > (avant ? -0.7 : -0.5) && (tete[2] < 0.2 || tete[1] > bas[1]);
      V.cache[i] = cache && melange > 0.3; return borne(V.efface[i] + (V.cache[i] ? dt : -dt) * 4);
    });
  }
  const ecran = (x, y, z) => { const p = M4.proj(vp, x, y, z); return p[2] > 0.2 ? [(p[0] * 0.5 + 0.5) * W, (0.5 - p[1] * 0.5) * Hh, p[2]] : null; };

  // ---------- effets ----------
  const etinc = (x, y, z, c, n, v = 4, e = 1, s = 0.15, d = 0.5) => { if (V.leger) n = Math.ceil(n * 0.35); for (let i = 0; i < n && V.fx.length < 460; i++) { const a = Math.random() * 6.28, b = 0.3 + Math.random() * 0.7; V.fx.push({ k: 'p', x, y, z, vx: Math.sin(a) * v * b, vy: 1.2 + Math.random() * v * 0.85, vz: Math.cos(a) * v * b, t: 0, d: d * (0.7 + Math.random() * 0.7), c, e, s: s * (0.6 + Math.random() * 0.8), g: 14 }); } };
  const fumee = (x, y, z, c, n, s = 0.5) => { for (let i = 0; i < n && V.fx.length < 460; i++) V.fx.push({ k: 'p', x: x + (Math.random() - 0.5) * 0.8, y, z: z + (Math.random() - 0.5) * 0.8, vx: (Math.random() - 0.5) * 1.6, vy: 0.8 + Math.random() * 1.2, vz: (Math.random() - 0.5) * 1.6, t: 0, d: 0.6 + Math.random() * 0.4, c, e: 0, s: s * (0.7 + Math.random() * 0.6), g: -0.5, b: 1 }); };
  const onde = (x, y, z, r, c, d = 0.45) => V.fx.push({ k: 'o', x, y, z, r, c, t: 0, d }), plus = (dans, f) => V.fx.push({ k: 'x', t: 0, d: dans, f });
  const texte = (x, y, z, s, c, g = 1) => { if (V.txt.length > 34) V.txt.shift(); V.txt.push({ x: x + (Math.random() - 0.5) * 0.6, y, z, s, c, g, t: 0 }); };
  /** Signe bref au-dessus de la mêlée, seulement quand le moteur déclenche le fait. Un même signe ne s'empile pas sur une même figurine. */
  const signe = (nom, x, y, z, qui = 0, d = 0.45, gros = 0) => { if (V.signes.some((q) => q.nom === nom && q.qui === qui && q.t < 0.16)) return; if (V.signes.length > 11) V.signes.shift(); V.signes.push({ nom, x, y, z, qui, d, gros, t: 0 }); };
  const pris3 = () => melange > 0.5, taille3 = () => lerp(fig(), 1.12, melange), tete = (a) => a.y + (hauteurFigurine(a.id) + 0.2) * taille3(), corps = (a) => a.y + hauteurFigurine(a.id) * 0.55 * taille3();
  const A = (u) => { let a = V.anim.get(u.uid); if (!a) { const p = M.pt(u.k, u.pos); V.anim.set(u.uid, (a = { uid: u.uid, id: u.id, red: u.red, hero: u.hero, x: p.x, y: p.y, z: p.z, route: p.dir, dir: p.dir + (u.red ? Math.PI : 0), ph: Math.random() * 6, va: 0, cote: 0, nait: 0, pv: 1, trace: 1, gel: 0, flash: 0, n: 0, reste: 0 })); } return a; };
  const geste = (a, g, d, i) => { a.q = { g, d, i, t: 0 }; };
  const suivant = (a) => { const L = DISTANCE[a.id] ? [DISTANCE[a.id]] : MELEE[a.id] || ['taille', 'revers']; return L[a.n++ % L.length]; };
  const lieu = (o) => { if (o.uid) { const a = V.anim.get(o.uid) || A(o); return a; } const p = M.pt(o.k ?? 1, o.pos ?? 0); return p; };
  /** Un tir déjà réglé par le moteur : il part de l'arme et s'arrête devant la cible. `nat` vide : rien ne vole, le contact seul est attendu. */
  const trait = (b, vers, nat, c, d, arrivee) => {
    const x = vers[0] - b.x, z = vers[2] - b.z, l = Math.hypot(x, z) || 1, k = taille3(), r = Math.min(0.35 * k, l * 0.25), q = { de: [b.x + x / l * r, b.y + hauteurFigurine(b.id) * (nat === 'boulet' ? 0.95 : 0.8) * k, b.z + z / l * r], vers: [vers[0] - x / l * r, vers[1], vers[2] - z / l * r], nat, c, t: 0, d, arrivee: [arrivee], k: k / 2, arc: (VOL[nat] || 0) * borne(l / 5) };
    V.traits.push(q); if (nat === 'boulet') fumee(...q.de, rgb('#8a7a74'), V.leger ? 1 : 3, 0.45 * q.k); return q;
  };
  const TEINTE = { marrow: rgb('#9a3dff'), maribel: rgb('#ffc02e') }, couleurTir = (id) => TEINTE[id] || couleurAccent(id); // plus soutenu que l'accent : en plein vol, lilas et crème viraient au blanc
  const SOMBRE = rgb('#2a2430'), BRAISE = rgb('#ff7a1e'), VERT = rgb('#2f7a2c');
  /** Le projectile en vol : une silhouette par arme, et une traînée courte lue sur sa propre courbe. Effets légers : mêmes formes, sans rotation. */
  function vol(q, f) {
    const ou = (g) => { const p = q.de.map((v, i) => lerp(v, q.vers[i], g)); p[1] += Math.sin(g * Math.PI) * q.arc; return p; }, n = q.nat, tour = V.leger ? 0 : q.t, p = ou(f), a = ou(Math.max(0, f - 0.06)), b = ou(Math.min(1, f + 0.06)), l = Math.hypot(b[0] - a[0], b[2] - a[2]), c = q.c;
    const queue = { fiole: ['#fff0a0', 0.2, 3], boulet: ['#ff8a2a', 0.36, 4], arcane: [null, 0.3, 4], feuille: [null, 0.15, 3], rayon: [null, 0, 0], fleche: ['#fff4d8', 0.07, 4], lame: [null, 0.14, 3], son: [null, 0, 0] }[n], cq = queue[0] ? rgb(queue[0]) : c;
    for (let i = 1; i <= queue[2]; i++) { const g = f - i * 0.085; if (g < 0) break; const e = queue[1] * q.k * (1 - i / (queue[2] + 1)) * 1.3; m.push().t(...ou(g)).f(n === 'arcane' ? BOITE : BOULE, e, e, e, cq, 1).pop(); }
    m.push().t(...p).ry(Math.atan2(b[0] - a[0], b[2] - a[2])).rx(-Math.atan2(b[1] - a[1], l)).s(q.k);
    if (n === 'fiole') m.rx(tour * 22 + 0.6).f(BOULE, 0.74, 0.74, 0.74, rgb('#ff9a14'), 0.75).o(0.12, 0.1, 0.2, 0.3, 0.3, 0.3, rgb('#fff2a8'), 1).c(0, 0.44, 0, 0.26, 0.34, 0.26, rgb('#ffe9b8'), 0.5).b(0, 0.66, 0, 0.3, 0.18, 0.3, SOMBRE, 0);
    else if (n === 'boulet') m.f(BOULE, 0.86, 0.86, 0.86, SOMBRE, 0).o(0, 0, -0.3, 0.56, 0.56, 0.62, BRAISE, 1).o(0, 0.02, 0.2, 0.66, 0.66, 0.62, SOMBRE, 0);
    else if (n === 'arcane') { m.push().rz(tour * 9).rx(0.78).ry(0.78).f(BOITE, 0.58, 0.58, 0.58, c, 1).pop().o(0, 0, 0, 0.42, 0.42, 0.42, BLANC, 1); for (let i = 0; i < 3; i++) m.push().rz(tour * 14 + i * 2.09).t(0, 0.66, -0.1).rz(0.78).f(BOITE, 0.24, 0.24, 0.24, c, 1).pop(); }
    else if (n === 'feuille') for (let i = 0; i < 3; i++) m.push().rz(tour * 11 + i * 2.09).t(0, 0.3, -i * 0.3).rx(1.3).f(CONE, 0.5, 1.05, 0.14, i % 2 ? VERT : c, i % 2 ? 0.35 : 0.9).pop();
    else if (n === 'rayon') m.f(BOITE, 0.17, 0.17, 2.1, c, 1).b(0, 0, 0.5, 0.1, 0.72, 0.1, BLANC, 1).b(0, 0, 0.5, 0.72, 0.1, 0.1, BLANC, 1);
    else if (n === 'fleche') { m.f(BOITE, 0.1, 0.1, 1.5, rgb('#8a5a30'), 0.35).push().t(0, 0, 0.9).rx(Math.PI / 2).f(CONE, 0.34, 0.5, 0.34, rgb('#f2f4ff'), 0.6).pop(); for (const s of [0, 1.571]) m.push().rz(s).b(0, 0, -0.66, 0.42, 0.05, 0.38, c, 0.8).pop(); }
    else if (n === 'lame') m.ry(tour * 26).f(BOITE, 1.05, 0.1, 0.26, c, 0.8).f(BOITE, 0.26, 0.1, 1.05, BLANC, 0.8);
    else if (n === 'son') for (let i = 0; i < 3; i++) m.push().t(0, 0, -i * 0.42).rx(Math.PI / 2).f(ANNEAU, 1.15 - i * 0.28, 1, 1.15 - i * 0.28, c, 1).pop();
    m.pop();
  }
  /** L'impact d'un tir, 0,3 s, tourné vers la caméra et posé devant la cible : on lit ce qui a touché, même en pleine mêlée. */
  function touche(q, f) {
    const x = oeil[0] - q.x, y = oeil[1] - q.y, z = oeil[2] - q.z, l = Math.hypot(x, y, z) || 1, o = 1.5 * q.s, g = 1 - (1 - f) ** 3, r = 1 - f, c = q.c, n = q.nat, N = V.leger ? 5 : 8; // g : ouverture, r : ce qui reste
    m.push().t(q.x + x / l * o, q.y + y / l * o, q.z + z / l * o).ry(Math.atan2(x, z)).rx(-Math.asin(y / l)).s(q.s);
    const pointes = (nb, d0, d1, w, h, c1, c2, e = 1, a0 = 0) => { for (let i = 0; i < nb; i++) m.push().rz(a0 + i * 6.283 / nb).t(0, lerp(d0, d1, g), 0).f(CONE, w * r, h * (0.4 + r * 0.6), w * r, i % 2 ? c2 : c1, e).pop(); };
    if (n === 'fiole') { for (let i = 0; i < N; i++) { const e = (i % 2 ? 0.34 : 0.56) * (0.25 + r * 0.75); m.push().rz(i * 6.283 / N + 0.2).t(0, (i % 2 ? 1.75 : 1.25) * g, 0).f(BOULE, e, e * 1.5, e, rgb(i % 2 ? '#ffc42e' : '#f08a10'), 0.9).pop(); } for (let i = 0; i < (V.leger ? 3 : 5); i++) m.push().rz(0.5 + i * 1.257).t(0, 0.4 + g * 1.5, 0.2).rz(i + g * 3).f(BOITE, 0.26 * r, 0.34 * r, 0.06, rgb('#fff3c0'), 0.9).pop(); m.o(0, 0, 0, 1.5 * r, 1.3 * r, 0.3, rgb('#f08a10'), 0.9).o(0, 0, 0.16, 0.8 * r, 0.7 * r, 0.3, rgb('#fff0a0'), 1); }
    else if (n === 'boulet') { pointes(N, 0.5, 1.45, 0.66, 1.05, BRAISE, rgb('#ffc23a'), 1, 0.3); m.o(0, 0, 0, 1.9 * (0.5 + g * 0.5) * (r + 0.15), 1.9 * (0.5 + g * 0.5) * (r + 0.15), 0.3, SOMBRE, 0).o(0, 0, 0.16, 1.35 * r, 1.35 * r, 0.3, rgb('#ffdf7a'), 1); }
    else if (n === 'arcane') { for (const [k, w] of [[2.6, 1], [1.7, 0.85]]) m.push().rx(Math.PI / 2).f(ANNEAU, k * (0.35 + 0.65 * g), 1, k * (0.35 + 0.65 * g), c.map((v) => v * lerp(1, 0.6, f) * w), 1).pop(); for (let i = 0; i < 4; i++) m.push().rz(i * 1.571 + (V.leger ? 0 : g * 0.9)).t(0, 0.35 + g * 0.95, 0.1).rz(0.785).f(BOITE, 0.42 * r + 0.06, 0.42 * r + 0.06, 0.1, i % 2 ? BLANC : c, 1).pop(); m.push().rz(0.785).f(BOITE, 0.7 * r, 0.7 * r, 0.12, BLANC, 1).pop(); }
    else if (n === 'feuille') { const e = 0.45 + r * 0.55; for (let i = 0; i < 6; i++) m.push().rz(i * 1.047 + (V.leger ? 0 : g * 1.1)).t(0, 0.35 + g * 0.75, i * 0.03).rz(-0.7).f(CONE, 0.68 * e, 1.35 * e, 0.14, i % 2 ? VERT : c, i % 2 ? 0.4 : 0.95).pop(); m.o(0, 0, 0, 1.1 * r, 1.1 * r, 0.3, VERT, 0.5).o(0, 0, 0.16, 0.7 * r, 0.7 * r, 0.3, rgb('#e4ffb0'), 1); }
    else if (n === 'rayon') { for (let i = 0; i < 4; i++) m.push().rz(i * 0.785).f(BOITE, 0.15 * r + 0.02, (i % 2 ? 1.5 : 2.7) * (0.45 + g * 0.55), 0.08, i % 2 ? BLANC : c, 1).pop(); }
    else if (n === 'fleche') { pointes(5, 0.3, 1.0, 0.2, 0.6, rgb('#f2f4ff'), c, 0.9, 0.3); }
    else if (n === 'lame') for (const s of [-1, 1]) m.push().rz(s * 0.785).f(BOITE, 0.2 * r, 2.3 * (0.4 + g * 0.6), 0.08, s > 0 ? BLANC : c, 1).pop();
    else if (n === 'son') for (const k of [1, 0.6]) m.push().rx(Math.PI / 2).f(ANNEAU, 2.3 * k * (0.3 + 0.7 * g), 1, 2.3 * k * (0.3 + 0.7 * g), c.map((v) => v * (1 - f * 0.5)), 1).pop();
    m.pop();
  }
  // ---------- duel en possession ----------
  /** Poses du duel (figurines.js). Absentes d'un fichier plus ancien en cache : les gestes d'origine restent, ils tournent toujours dessous. */
  const DUEL = window.M1_FIG.duel;
  const jouer = (a, n) => { a.piste = { n, t: 0 }; }, enDuel = (s) => DUEL && s.control && !V.finale;
  /** Pose voulue maintenant, lue sur l'état du moteur : [clef, vecteur, fondu en secondes]. */
  function poseVoulue(a, u, s) {
    const P = a.piste;
    if (u.red) {
      if (u.stun > 0) return P?.n === 'brise' ? ['brise', DUEL.piste('brise', P.t), 0.03] : (a.piste = null);
      if (u.wind > 0) { const moi = enDuel(s) && DUEL.connait(u.id) && s.troops.some((h) => h.hero && h.uid === u.target); if (!moi) return (a.piste = null); a.piste = { n: 'arme', t: 0 }; return ['arme', DUEL.armer(u.id, u.wind, u.total), 0.05]; }
      if (P?.n === 'arme') { P.n = 'apres'; P.t = 0; } // le minuteur vient de tomber à zéro : c'est l'instant du contact
      if (P?.n === 'apres' && P.t < DUEL.finApres(u.id)) return ['apres', DUEL.apres(u.id, P.t), 0.03];
      return (a.piste = null);
    }
    if (!enDuel(s)) return (a.piste = null);
    if (a.esq) return (a.piste = null);
    if (P && (P.t >= DUEL.duree(P.n) || (P.n === 'choc' && !u.block) || (P.n === 'coup' && (u.block || u.intent)) || (P.n === 'parade' && u.intent))) a.piste = null;
    if (a.piste) return [P.n, DUEL.piste(P.n, P.t), 0.03];
    if (a.q) return ['geste' + a.n, DUEL.geste(a.q.g, a.q.t / a.q.d, a.q.i), 0.05];
    if (u.block) return ['garde', DUEL.piste('garde', 0), 0.06];
    return u.riposte > 0 ? ['prete', DUEL.piste('prete', 0), 0.12] : null;
  }
  /** Fond une pose dans la suivante. Le temps des pistes s'arrête avec l'image figée de l'impact, comme le moteur. */
  function duel(a, u, s, dt) {
    if (!DUEL || !(u.hero || u.red)) return null;
    if (a.piste && !a.gel) a.piste.t += dt;
    const q = poseVoulue(a, u, s), clef = q ? q[0] : ''; if (!q && !a.vec) return null;
    if (clef !== a.clef) { a.clef = clef; a.de = a.vec || DUEL.zero; a.fondu = 0; } a.fondu += dt;
    const k = Math.min(1, a.fondu / (q ? q[2] : 0.12)); a.vec = DUEL.entre(a.de, q ? q[1] : DUEL.zero, k);
    if (!q && k === 1) { a.vec = null; return null; } return { g: 'duel', v: a.vec };
  }
  /** L'ennemi que la parade vient d'arrêter : le moteur l'a sonné dans le même instant. */
  const arrete = (u) => V.etat?.s.troops.filter((o) => o.red && o.hp > 0 && o.stun >= 1.5 && o.target === u.uid && o.k === u.k).map((o) => V.anim.get(o.uid)).find(Boolean);

  /** Un coup vient de porter dans le moteur : on montre l'arme arriver, puis l'impact. */
  function impact(v, n, u, coup) {
    const loin = u && DISTANCE[u.id] && u.id, b = u?.uid && V.anim.get(u.uid); if (b && !(b.q && b.q.t < b.q.d * b.q.i + 0.12)) geste(b, suivant(b), 0.46, 0.16);
    const nat = loin && b ? TIR[loin] : '', zone = nat && v.uid && !!V.etat?.run.active[loin]?.splash, renvoi = nat && u.thorns > 0 && u.cd > 0; // renvoi : les épines de l'emblème répondent, personne n'a tiré
    const meme = nat && !renvoi && b.tir?.ne === V.t ? b.tir : null; // même tir, même instant du moteur : une autre figurine prise dans la zone, pas un second projectile
    const src = meme ? meme.cible : u && lieu(u), dx = v.x - (src ? src.x : v.x), dz = v.z - (src ? src.z : v.z), l = Math.hypot(dx, dz) || 1, haut = v.uid ? corps(v) : v.y + 2.2;
    const crit = b?.crit === V.t, fort = crit || n >= 28; // CRIT et ses coups arrivent dans la même image : on le retient avant le trajet du projectile
    const riposte = !!b?.riposte, recu = v.hero && !!V.etat?.s.control; if (b) b.riposte = false; // un coup gardé a déjà sonné avec GARDE
    const porte = () => { coup(crit); if (!nat || renvoi || fort) signe(fort ? 'fort' : 'frappe', v.x - dx / l * 0.7, haut, v.z - dz / l * 0.7, v.uid || -1, 0.17, fort ? 1 : 0); if (nat && !renvoi) V.fx.push({ k: 'touche', nat, c: couleurTir(loin), x: v.x - dx / l * 0.5, y: haut, z: v.z - dz / l * 0.5, s: taille3() / 2 * (meme ? 0.7 : 1), t: 0, d: 0.3 }); if (!(recu && v.bloc === V.t)) V.bruit(recu ? 'recu' : riposte ? 'riposte' : FEU.includes(loin) ? 'eclat' : n > 18 ? 'fort' : loin ? 'tir' : 'coup'); etinc(v.x - dx / l * 0.4, haut, v.z - dz / l * 0.4, loin ? couleurAccent(u.id) : rgb('#fff0c8'), n > 18 ? 12 : 7, n > 18 ? 6 : 4.2); if (zone && !meme && !renvoi) { const p = V.etat.s.troops.find((o) => o.uid === v.uid); if (p) { const A = M.pt(p.k, p.pos), B = M.pt(p.k, p.pos + (p.pos > 60 ? -38 : 38)); V.fx.push({ k: 'zone', x: v.x, y: v.y + 0.2, z: v.z, r: 2 * Math.hypot(A.x - B.x, A.z - B.z), c: couleurAccent(loin), t: 0, d: 0.32 }); } } if (FEU.includes(loin) && !meme && !renvoi) { etinc(v.x, v.y + 0.6, v.z, rgb('#ff8a30'), 8, 6, 1, 0.24); if (nat === 'boulet') fumee(v.x, v.y + 0.5, v.z, rgb('#5a4a4a'), 4, 0.6); V.secousse = Math.max(V.secousse, 0.2); } if (v.uid && b) { const c = Math.cos(v.dir), s = Math.sin(v.dir); v.choc = { x: (dx * c - dz * s) / l, z: (dx * s + dz * c) / l, f: Math.min(0.6, 0.2 + n * 0.012), t: 0 }; const E = V.etat?.s, bloque = v.hero && v.bloc === V.t; if (v.hero && E && enDuel(E)) jouer(v, bloque ? 'choc' : 'coup'); v.flash = V.leger ? 0.4 : nat ? 0.6 : 1; if (bloque && DUEL) v.flash = 0.25; v.gel = 0.05; v.rx = dx / l * 0.28; v.rz = dz / l * 0.28; } };
    if (loin && b) { const d = Math.min(0.24, 0.07 + l * 0.016); if (meme) meme.arrivee.push(porte); else { const q = trait(b, [v.x, haut - 0.2, v.z], renvoi ? '' : nat, couleurTir(loin), d, porte); if (!renvoi) { q.ne = V.t; q.cible = { x: v.x, z: v.z }; b.tir = q; } } } else { if (b) { b.gel = Math.max(b.gel, 0.045); V.fx.push({ k: 'arc', a: b, r: b.hero ? 2.5 : 2.1, c: b.red ? rgb('#ff9a6a') : b.hero ? OR : couleurAccent(b.id), t: 0, d: 0.24, s: b.n % 2 ? 1 : -1 }); } porte(); }
  }
  V.fxAdd = (type, u, n, w) => {
    const p = lieu(u), a = u.uid ? p : null;
    switch (type) {
      case 'deploy': { a.nait = 0.001; const c = BLEU; plus(0.24, () => { onde(p.x, p.y + 0.1, p.z, 3.4, c, 0.5); fumee(p.x, p.y + 0.2, p.z, rgb('#d9c7a0'), 9, 0.55); etinc(p.x, p.y + 0.3, p.z, c, 12, 5); V.secousse = Math.max(V.secousse, u.hero ? 0.42 : 0.24); }); break; }
      case 'spawn': a.nait = 0.4; onde(p.x, p.y + 0.1, p.z, 3.6, ROUGE, 0.6); fumee(p.x, p.y + 0.2, p.z, rgb('#7a3a34'), 7, 0.6); break;
      case 'hit': impact(p, n || 0, w, (crit) => { if (n >= 1) {
        const side=u.red?1:-1;
        texte(p.x,a?tete(a)-.5:p.y+2.8,p.z,(u.red?'':'−')+Math.round(n)+(crit?' !':''),crit?'#ffc23a':u.red?'#ffed9b':'#ff9282',crit?1.65:n>=28?1.4:1);
        const q=V.txt[V.txt.length-1];q.side=side;
      } }); break;
      case 'seal': onde(16.4,1,0,5,rgb('#cc96ff'),.45);signe('sceau',15.4,3.4,0,-2,.6,1);break;
      case 'base': { const i = u.red ? 1 : 0, T = { x: i ? 15.4 : -15.4, y: 0.6, z: p.z * 0.35 }; impact(T, n, w, () => { V.choc[i] = 1; V.cumul[i] += n; V.secousse = Math.max(V.secousse, i ? 0.16 : 0.3); etinc(T.x, 2.2, T.z, rgb(i ? '#c87a54' : '#a99c88'), 6, 4.5, 0, 0.26); etinc(T.x, 2.6, T.z, CAMPS[i], 5, 5); }); break; }
      case 'heal': { const b = w && V.anim.get(w.uid); if (b) { geste(b, 'leve', 0.6, 0.3); V.fx.push({ k: 'lien', de: b, a: p, t: 0, d: 0.5 }); } onde(p.x, p.y + 0.15, p.z, 3.2, rgb('#7dff9a'), 0.5); etinc(p.x, p.y + 0.4, p.z, rgb('#8dffa0'), 8, 2.4, 1, 0.16, 0.7); a.soin = { n: n + (a.soin?.t < 0.1 ? a.soin.n : 0), t: 0 }; if (u.hero && V.etat?.s.control) { signe('soin', p.x, corps(a), p.z, u.uid, 0.7); texte(p.x, tete(a) + 0.5, p.z, '+' + Math.round(a.soin.n), '#8dffa0', 1.15); } break; } // ailleurs, croix et chiffre se posent contre la jauge de l'allié (surcouche)
      case 'wind': { // la provocation ne se montre que si elle détourne vraiment le coup d'une autre cible
        const E = V.etat, v = E && window.M1_UI?.detourne?.(E.s, E.run, u), b = v && V.anim.get(v.uid); if (b && v.hero && E.s.control) signe('defi', b.x, tete(b) + 0.9, b.z, v.uid, 0.6); else if (b) b.attire = u.total;
        geste(a, a.id === 'brute' ? 'ecrase' : DISTANCE[a.id] || 'taille', u.total / 0.6, 0.6); break; }
      case 'swing': geste(a, suivant(a), 0.42, 0.33); a.riposte = u.intent?.dmg > u.atk * 2; if (V.etat && enDuel(V.etat.s)) a.piste = null, u.intent?.dmg > u.atk * 2 && jouer(a, 'riposte'); plus(0.14, () => V.fx.push({ k: 'arc', a, r: 2.6, c: OR, t: 0, d: 0.2, s: a.n % 2 ? 1 : -1 })); break;
      case 'miss': if (a) a.riposte = false; texte(p.x, p.y + 2.7, p.z, 'dans le vide', '#cfd8e6', 0.8); break;
      case 'CRIT': a.crit = V.t; V.secousse = Math.max(V.secousse, 0.2); break;
      case 'death': { V.morts.push({ a: { ...a }, t: 0, vx: (u.red ? 1 : -1) * 2.6, vz: (Math.random() - 0.5) * 2 }); V.anim.delete(u.uid); onde(p.x, p.y + 0.1, p.z, 2.8, u.red ? OR : BLEU, 0.4); etinc(p.x, p.y + 1, p.z, CAMPS[u.red ? 1 : 0], 14, 6); if (u.id === 'brute' || u.hero) V.secousse = Math.max(V.secousse, 0.42); break; }
      case 'PARADE': signe('parade', p.x, corps(a) + 0.3, p.z, u.uid, 0.55, 1); texte(p.x, p.y + 0.3, p.z, 'PARADE', '#ffd45a', 1.6); { const b = DUEL && arrete(u), E = b ? { x: lerp(p.x, b.x, 0.45), y: p.y + 1.7, z: lerp(p.z, b.z, 0.45) } : { x: p.x, y: p.y + 1.4, z: p.z }; // l'éclat naît où l'arme rencontre l'écu, sans couvrir Ranulf
          if (b) { const l = Math.hypot(b.x - p.x, b.z - p.z) || 1; jouer(a, 'parade'); jouer(b, 'brise'); a.gel = b.gel = 0.08; b.rx = (b.x - p.x) / l * 0.5; b.rz = (b.z - p.z) / l * 0.5; }
          V.fx.push({ k: 'eclair', ...E, t: 0, d: 0.3, l: b ? 0.55 : 1 }); etinc(E.x, E.y, E.z, OR, b ? 16 : 28, b ? 7 : 9); } V.secousse = Math.max(V.secousse, 0.5); break;
      case 'GARDE': a.bloc = V.t; signe('garde', p.x, corps(a), p.z, u.uid, 0.5, 1); onde(p.x, p.y + 1, p.z, 2, rgb('#9ad4ff'), 0.25); etinc(p.x, p.y + 1.2, p.z, BLANC, 6, 3); break; case 'MISS': texte(p.x, p.y + 3, p.z, 'ÉVITÉ', '#bfe9ff', 1.3); break;
      case 'ESQUIVE': a.esq = { t: 0, d: 0.5, x: a.x, y: a.y, z: a.z }; fumee(p.x, p.y + 0.2, p.z, rgb('#cfc0a0'), 6, 0.4); break; case 'DÉFI': texte(p.x, p.y + (pris3() ? 0.3 : 3.2), p.z, 'DÉFI', '#ff9a4a', 1.3); signe('defi', p.x, tete(a) + 0.5, p.z, u.uid, 0.7, 1); geste(a, 'cri', 0.7, 0.35); onde(p.x, p.y + 0.2, p.z, lerp(7, 4.2, melange), rgb('#ff7a3a'), 0.4); break;
      case 'LIEN': texte(p.x, p.y + 3.2, p.z, 'LIÉ', '#ffd45a', 1.3); onde(p.x, p.y + 0.2, p.z, 2.6, OR, 0.5); break; case 'SAUVÉ': texte(p.x, p.y + 3.4, p.z, 'SAUVÉ', '#ffd45a', 1.6); etinc(p.x, p.y + 1, p.z, OR, 24, 6); break;
      case 'rope': if (w) { const b = lieu(w); geste(a, 'lance', 0.5, 0.2); V.fx.push({ k: 'corde', a, b, t: 0, d: 0.34 }); } break;
      case 'PASSAGE': fumee(p.x, p.y + 0.2, p.z, rgb('#ffe0a0'), 8, 0.4); onde(p.x, p.y + 0.1, p.z, 2.6, OR, 0.5); break;
      default: if (/^RELAIS/.test(type)) { const r = M.relais[u.k], bleu = type.includes('+'), c = bleu ? BLEU : ROUGE; if (r) { onde(r.rx, r.ry + 0.1, r.rz, 5.4, c, 0.8); etinc(r.x, r.y + 2, r.z, c, 30, 8); texte(r.rx - (pris3() || paysage() ? 0 : 3.4), r.ry + (pris3() ? 3 : 0.2), r.rz + (!pris3() && paysage() ? 3.2 : 0), bleu ? 'RELAIS PRIS' : 'RELAIS PERDU', bleu ? '#8fe0ff' : '#ff8a7a', 1.15); } }
    }
  };

  // ---------- image ----------
  const voieSol = (k, d0, d1, c, e, larg, pas = 9, flux = 0) => { for (let d = d0 + (flux ? (V.t * flux) % pas : 0); d < d1; d += pas) { const p = M.pt(k, d); m.push().t(p.x, p.y + 0.09, p.z).ry(p.dir); for (const s of [-1, 1]) m.push().t(s * larg * 0.32, 0, 0).ry(s * 0.75).f(BOITE, larg * 0.82, 0.05, 0.2, c, e).pop(); m.pop(); } };
  function decorVivant(s, t, run) {
    if(s.guardianSeal&&!s.end){
      const ward=rgb('#c586ff');let count=0;const avant=V.scelle;
      for(const u of s.troops)if(u.red&&u.hp>0){
        count++;const a=V.anim.get(u.uid);
        if(a)m.push().t(a.x,a.y+.1,a.z).f(ANNEAU,lerp(3.2,2.1,melange),1,lerp(3.2,2.1,melange),ward,.72).pop()
      }
      V.scelle=count>0;if(avant&&!count){onde(16.4,1,0,6.5,ward,.6);etinc(16.4,1.6,0,ward,18,6,1,.24,.7)} // le dernier gardien tombe : le sceau éclate
      if(count){
        const y=1.35+.23*Math.sin(t*3);
        m.push().t(16.4,y,0).f(ANNEAU,5,1,5,ward,.8).pop();
        for(let i=0;i<6;i++)m.push().t(16.4,y,0).ry(i*Math.PI/3+t*.6).t(2.5,0,0).rz(Math.PI/4).f(BOITE,.36,.36,.36,ward,.95).pop()
      }
    }
    for (const i of [0, 1]) { const f = s.hp[i] / (i ? run.enemyTotemHp : 260), ch = V.finale?.camp === i ? doux(V.finale.t / 1.1) : 0; m.push().t(i ? 16.4 : -16.4, 0.5, 0); if (window.M1_TOTEM) M1_TOTEM.totem(m, i, f, t, V.choc[i], ch, { leger: V.leger, loin: melange < 0.3 && !V.finale, retrait: V.efface[i], sol: solTotem[i], fin: V.finale?.camp === i ? V.finale.t : undefined }); else { lot.marque = 4; totem(m, i, f, t, V.choc[i], ch); lot.marque = 0; } m.pop(); if (f < 0.5 && Math.random() < 0.09 && !V.cache[i] && !(V.finale?.camp === i && window.M1_TOTEM?.preparer)) fumee((i ? 16.4 : -16.4), 2.4, 0, rgb('#4a4048'), 1, 0.7); }
    if (window.M1_TOTEM?.preparer && !V.finale) { // palier franchi : l'étage perdu s'écroule dans un peu de poussière, sous les pièces qui tombent
      const P = s.hp.map((v, i) => { const f = v / (i ? run.enemyTotemHp : 260); return f > 0.66 ? 0 : f > 0.33 ? 1 : 2; });
      if (V.palier) P.forEach((n, i) => { if (n <= V.palier[i] || V.cache[i]) return; const X = i ? 16.4 : -16.4; fumee(X, n > 1 ? 3.1 : 4.3, 0, rgb(i ? '#6e5448' : '#b9b5a8'), V.leger ? 2 : 6, 0.6); if (!V.leger) plus(0.5, () => fumee(X, 1.1, 1.4, rgb('#8a7a6c'), 3, 0.4)); }); V.palier = P;
    }
    for (const b of M.bannieres) banniere(m, b.x, b.y, b.z, CAMPS[b.camp], t);
    for(const k of [0,1,2]){
      const r=M.relais[k],p=s.posts?.[k],progress=p?.progress||0,held=s.captured[k],enemy=p?.owner===-1;
      const c=held?BLEU:enemy?ROUGE:OR, tint=p?.side===2?OR:progress<0?ROUGE:BLEU;
      const amount=Math.round(12*Math.abs(progress)), rise=(V.hisse||=[0,0,0])[k]=lerp(V.hisse[k],held||enemy?1:0,.08);
      m.push().t(r.rx,r.ry+.13,r.rz).f(ANNEAU,4.5,1,4.5,c,.38).pop();
      for(let i=0;i<12;i++){
        const lit=i<amount;
        m.push().t(r.rx,r.ry+.17,r.rz).ry(i*Math.PI/6).t(0,0,2.08).f(BOITE,.68,.10,.24,lit?tint:rgb('#55465a'),lit?.93:.04).pop()
      }
      if(k!==1&&G.sanctuaires){
        const a=M.sanctuaires[k];
        if(held||enemy)banniere(m,a.x,a.y+3,a.z,c,t,1.6+rise*.8);
        continue
      }
      m.push().t(r.x,r.y,r.z).ry(r.dir);
      const stone=rgb(k===2?'#714128':'#54556b');
      if(k===1)m.b(0,-1.45,0,1.25,3,1.25,stone);
      m.c(0,.16,0,1.8,.38,1.8,stone).c(0,.41,0,1.45,.18,1.45,rgb('#dbb572')).c(0,.59,0,1.15,.23,1.15,stone);
      for(const j of [-1,1])m.push().t(.63*j,.73,0).rz(j*(k===2?-.43:.12)).b(0,0,0,.34,1.1,.45,stone).f(BOITE,.36,.14,.48,c,.84).pop();
      m.push().t(0,1.35+Math.sin(t*2+k)*.14,0).ry(t).rz(.785).f(BOITE,.63,.63,.63,c,1).pop();m.pop();
      if(held||enemy)banniere(m,r.x,r.y+1.7,r.z,c,t,1.6+rise*.8)
    }
    for (const f of M.feux) { m.push().t(f.x, f.y + 0.95, f.z); for (let i = 0; i < 4; i++) { const q = (t * 1.7 + i / 4) % 1; m.push().t(Math.sin(i * 2 + t * 3) * 0.12, q * 0.75 * f.s, Math.cos(i * 2.6) * 0.1).ry(t * 3 + i).f(BOITE, 0.4 * f.s * (1 - q), 0.42 * f.s * (1 - q), 0.4 * f.s * (1 - q), i % 2 ? rgb('#ffcf4a') : rgb('#ff7a2a'), 1).pop(); } m.pop(); if (Math.random() < 0.03) V.fx.push({ k: 'p', x: f.x, y: f.y + 1.4, z: f.z, vx: 0.3, vy: 1.6, vz: (Math.random() - 0.5), t: 0, d: 1.2, c: rgb('#ffb04a'), e: 1, s: 0.09, g: -0.6 }); }
    if (!V.leger) for (const [z0, l] of M.sauts) { const z = z0 + l, grand = l > 1.2, x = M.riviereX(z); for (let i = 0; i < (grand ? 6 : 4); i++) { const q = (t * 0.55 + i * 0.37) % 1, s = (grand ? 0.34 : 0.2) * (1 - q); m.push().t(x + ((i * 0.77) % 1 - 0.5) * 3, M.eauY(z) + 0.1 + q * (grand ? 1.1 : 0.55), z + 0.2 + q * 0.5).ry(i + t).f(BOITE, s, s, s, rgb('#e4fbf6'), 0.5).pop(); } }
    for (let i = 0; i < 16; i++) { const a = i * 2.4 + t * 0.12, r = 5 + (i * 7) % 13, x = Math.sin(a) * r, z = Math.cos(a * 0.8 + i) * 8.5; m.push().t(x, 1.6 + Math.sin(t * 0.8 + i) * 0.8 + (i % 3), z).ry(t + i).rx(t * 1.3 + i).f(BOITE, 0.13, 0.03, 0.13, x > 4 ? rgb('#ff9a4a') : rgb('#d8ff8a'), 0.7).pop(); }
    { const q = M.source; for (let i = 0; i < 4; i++) { const f = (t * 0.35 + i / 4) % 1; m.push().t(q.x + Math.sin(i * 2 + t) * 0.8, q.y + 0.4 + f * 2.6, q.z + Math.cos(i * 2.7 + t) * 0.7).f(BOULE, 0.15 * (1 - f), 0.15 * (1 - f), 0.15 * (1 - f), rgb('#8affea'), 1).pop(); } }
  }
  /** Ombre couchée à l'opposé du soleil, sur la pente de la voie. Elle se resserre quand la figurine est en l'air. */
  const SOLEIL = nor(AMB.sol), SX = -SOLEIL[0] / Math.hypot(SOLEIL[0], SOLEIL[2]), SZ = -SOLEIL[2] / Math.hypot(SOLEIL[0], SOLEIL[2]);
  function ombre(a, u, e, chute) {
    const f = 1 / (1 + chute * 0.5), H = hauteurFigurine(u.id) * e * 0.9, p = M.pt(u.k, u.pos - 8), q = M.pt(u.k, u.pos + 8), dx = q.x - p.x, dz = q.z - p.z, l2 = dx * dx + dz * dz || 1;
    V.ombres.push(a.x, a.y + 0.07, a.z, (u.hero ? 0.7 : 0.58) * e * f, H * f, borne((q.y - p.y) * (dx * SX + dz * SZ) / l2, -0.5, 0.5) * H * f, f, 0);
  }
  /** Bouclier : on suit la réserve du moteur et on signale le coup absorbé, puis la rupture. */
  function etats(a, u) {
    const g = u.guardHP || 0; if (a.bouclier > g + 0.01) signe(g > 0 ? 'garde' : 'bris', a.x, corps(a), a.z, u.uid, 0.45); a.bouclier = g; a.reserve = Math.max(a.reserve || 0, g);
  }
  function image(s, run, dt, choix, vise) {
    taille(); V.t += dt; const t = V.t; V.etat = { s, run }; V.ombres.length = 0; if (!(V.releve > t)) { V.releve = t + 1; V.leger = !!window.M1_UI?.leger?.(); V.buts = rectButs(); } const bat = (v) => V.leger ? 0 : Math.sin(t * v); lot.vider(); m.flash = m.fantome = 0; V.secousse = Math.max(0, V.secousse - dt * 1.7); V.choc = V.choc.map((x) => Math.max(0, x - dt * 5)); if (V.finale) V.finale.t += dt;
    const h = s.troops.find((u) => u.hero && u.hp > 0), pris = s.control && h && !V.finale; decorVivant(s, t, run);
    // voies : aperçu du déploiement, menaces annoncées, passages
    const cible = (k) => { const d = choix === 4 ? 14 : s.captured[k] ? champ.behind(k) : 22; return d; }, cout = choix != null && choix < 4 ? run.active[s.deck[choix]].cost : 0, pret = s.mana >= cout;
    if (choix != null && !s.control) for (let k = 0; k < 3; k++) { const on = vise === k, d = cible(k), p = M.pt(k, d), c = !pret ? rgb('#ff9a6a') : on ? OR : BLEU; if(on)voieSol(k,d+120,d+177,c,.7,1.1,15,26); m.push().t(p.x, p.y + 0.12, p.z).f(ANNEAU, on ? 3.2 : 2.6 + Math.sin(t * 5) * 0.14, 1, on ? 3.2 : 2.6 + Math.sin(t * 5) * 0.14, c, 1).pop(); if (on) { const id = choix === 4 ? run.leader : s.deck[choix]; m.push().t(p.x, p.y + 0.15 + Math.abs(Math.sin(t * 3)) * 0.12, p.z).ry(p.dir).s(fig()); m.fantome = pret ? 0.45 : 0.15; dessinerFigurine(m, id, { t, marche: 0, va: 0 }, { camp: 0, plat: true, loin: true }); m.fantome = 0; m.pop(); } }
    if (V.attente && !s.control) { const p = M.pt(V.attente.k, cible(V.attente.k)); m.push().t(p.x, p.y + 0.1, p.z).f(ANNEAU, 2.8, 1, 2.8, OR, 0.6).ry(p.dir).s(fig()); m.fantome = 0.2 + 0.15 * Math.sin(t * 5); dessinerFigurine(m, V.attente.id, { t, marche: 0, va: 0 }, { camp: 0, plat: true, loin: true }); m.fantome = 0; m.pop(); }
    for (const w of prochaines(s, run)) if (w.dans < 4) voieSol(w.lane, champ.distances[w.lane] - 120, champ.distances[w.lane] - 24, ROUGE.map((v) => v * (0.8 + 0.2 * bat(6))), 0.85, 1.25, 15, -20);
    if (pris) for (const [a, b] of M.passages) for (const p of [a, b]) m.push().t(p.x, p.y + 0.12, p.z).f(ANNEAU, 2 + Math.sin(t * 4) * 0.15, 1, 2, OR, 1).pop();
    // figurines
    const vus = new Set(), L = s.troops.filter((u) => u.hp > 0); for (const u of L) {
      vus.add(u.uid); const a = A(u), voisins = L.filter((o) => o !== u && o.k === u.k && o.red === u.red && Math.abs(o.pos - u.pos) < 17); const but = voisins.length ? (voisins.filter((o) => o.uid < u.uid).length % 2 ? -0.62 : 0.62) : 0; a.cote = lerp(a.cote, u.hero && pris ? 0 : but, Math.min(1, dt * 5)); a.gel = Math.max(0, a.gel - dt); a.flash = Math.max(0, a.flash - dt * 7); if (a.soin) a.soin.t += dt; if (a.attire > 0) a.attire -= dt;
      const colle = L.reduce((g, o) => o.red !== u.red && o.k === u.k && Math.abs(o.pos - u.pos) < Math.abs(g) ? (o.pos - u.pos) || 0.01 : g, 99), ecart = fig() * lerp(12, 6, melange); // deux adversaires au contact restent lisibles, sans toucher au moteur
      const p = M.pt(u.k, u.pos + (Math.abs(colle) < ecart ? (ecart - Math.abs(colle)) / 2 * (u.red ? 1 : -1) : 0), a.cote), saute = Math.hypot(p.x - a.x, p.z - a.z) > 3.5, q = saute ? Math.min(1, dt * 10) : Math.min(1, dt * 18), E = a.esq, es = E && 1 - (1 - borne(E.t / E.d)) ** 3, nx = E ? lerp(E.x, p.x, es) : lerp(a.x, p.x, q), nz = E ? lerp(E.z, p.z, es) : lerp(a.z, p.z, q), v = Math.hypot(nx - a.x, nz - a.z) / Math.max(dt, 0.001); a.x = nx; a.z = nz; a.y = lerp(a.y, p.y, q); a.route = p.dir; a.va = lerp(a.va, borne(v / 1.1), Math.min(1, dt * 9)); a.ph += Math.min(v, 7) * dt * 3.3;
      let regard = p.dir + (u.red ? Math.PI : 0); const ennemi = L.filter((o) => o.red !== u.red && o.k === u.k && Math.abs(o.pos - u.pos) <= u.reach + 6).sort((x, y) => Math.abs(x.pos - u.pos) - Math.abs(y.pos - u.pos))[0], bout = u.red ? u.pos <= u.reach + 4 : champ.distances[u.k] - u.pos <= u.reach + 4;
      if (ennemi) { const e = V.anim.get(ennemi.uid); if (e) regard = Math.atan2(e.x - a.x, e.z - a.z); } else if (bout) regard = Math.atan2((u.red ? -16.4 : 16.4) - a.x, -a.z); a.dir = angle(a.dir, regard, Math.min(1, dt * 11));
      if (!u.red && !a.q && u.cd > 0 && u.cd < 0.17 && (ennemi || bout) && !(run.active[u.id]?.heal) && !(u.hero && pris)) geste(a, suivant(a), 0.5, 0.34); // l'élan part avant le coup pour tomber juste
      if (a.q && !a.gel) { a.q.t += dt; if (a.q.t >= a.q.d) a.q = null; } if (u.stun > 0) a.q = null; if (a.choc) { a.choc.t += dt * 5; if (a.choc.t >= 1) a.choc = null; } if (a.esq) { a.esq.t += dt; if (a.esq.t > a.esq.d) a.esq = null; } if (a.nait && a.nait < 1) a.nait = Math.min(1, a.nait + dt * 3.6); a.rx = (a.rx || 0) * Math.max(0, 1 - dt * 14); a.rz = (a.rz || 0) * Math.max(0, 1 - dt * 14); etats(a, u); a.pv = u.hp / u.max; a.trace = Math.max(a.pv, a.trace - dt * 0.6);
      const n = a.nait || 1, chute = (1 - Math.min(1, n * 1.35)) ** 2 * 6, tasse = n < 1 && n > 0.74 ? 1 - Math.sin((n - 0.74) / 0.26 * Math.PI) * 0.28 : 1, e = lerp(fig(), 1.12, melange); m.push().t(a.x + a.rx, a.y + chute, a.z + a.rz).ry(a.dir).s(e * (2 - tasse), e * tasse, e * (2 - tasse)); m.flash = a.flash * 0.75;
      const D = duel(a, u, s, dt), part = trameFin(a); if (part === 1) { m.pop(); continue; } if (part < 0.5) ombre(a, u, e, chute);
      m.fantome = -part; dessinerFigurine(m, u.id, { t: t + u.uid, marche: a.ph, va: a.va, q: D || (a.q ? { g: a.q.g, f: a.q.t / a.q.d, i: a.q.i } : null), choc: a.choc ? { x: a.choc.x, z: a.choc.z, f: a.choc.f * Math.sin(Math.min(1, a.choc.t * 1.5) * Math.PI) } : null, garde: !!u.block && !D, sonne: u.stun > 0, roule: a.esq ? a.esq.t / a.esq.d : 0, ra: -1 }, { camp: u.red ? 1 : 0, g: u.uid, socle: part < 0.5, drap: true, loin: melange < 0.3 || (!u.hero && (a.x - oeil[0]) ** 2 + (a.z - oeil[2]) ** 2 > 130) }); m.fantome = 0; m.flash = 0; const H = hauteurFigurine(u.id);
      if (u.stun > 0) for (let i = 0; i < 3; i++) m.push().t(0, H + 0.25, 0).ry(t * 5 + i * 2.09).t(0, 0, 0.45).f(BOITE, 0.15, 0.15, 0.15, OR, 1).pop(); if (u.venom > 0 && Math.random() < 0.14) etinc(a.x, a.y + 1, a.z, rgb('#8ae04a'), 1, 1.2); if (u.slow > 0) m.push().t(0, 0.14, 0).f(ANNEAU, 1.7, 1, 1.7, rgb('#8fd0ff'), 1).pop();
      if (u.taunt > 0) m.push().t(0, 0.2, 0).f(ANNEAU, 1.9 + bat(5) * 0.08, 1, 1.9, rgb('#ff7a3a'), 1).pop(); if (u.tether > 0) for (let i = 0; i < 4; i++) m.push().ry(t * 1.6 + i * 1.571).t(0, H * 0.5, 0.85).f(BOITE, 0.3, 0.42, 0.05, OR, 0.8).pop(); if (u.hero && u.riposte > 0) for (let i = 0; i < 5; i++) m.push().ry(-t * 5 + i * 1.256).t(0, 0.4 + i * 0.22, 0.7).f(BOITE, 0.12, 0.3, 0.12, OR, 1).pop(); m.pop();
      if (u.hero && part < 0.5) m.push().t(a.x, a.y + 0.14, a.z).ry(t * 0.7).f(ANNEAU, lerp(3.7, 2.1, melange), 1, lerp(3.7, 2.1, melange), OR, lerp(0.9, 0.5, melange)).pop();
      if (u.wind > 0) { const f = 1 - u.wind / u.total, o = L.find((x) => x.uid === u.target), b = o && V.anim.get(o.uid), bx = b ? b.x : -15.4, bz = b ? b.z : a.z, by = b ? b.y : 0.6, l = Math.hypot(bx - a.x, bz - a.z), dir = Math.atan2(bx - a.x, bz - a.z), tard = u.wind < 0.24, c = tard ? rgb('#fff08a') : rgb('#ff3a2a'); m.push().t(a.x, a.y + 0.13, a.z).ry(dir); m.b(0, 0, l * 0.5, 0.95, 0.03, l, rgb('#8a1c18'), 0.55); m.b(0, 0.03, l * f * 0.5, 0.95, 0.04, Math.max(0.05, l * f), c, 1); m.pop(); m.push().t(bx, by + 0.15, bz).f(ANNEAU, 3 - f * 1.2, 1, 3 - f * 1.2, c, 1).pop(); }
    }
    for (const k of V.anim.keys()) if (!vus.has(k)) V.anim.delete(k);
    V.morts = V.morts.filter((q) => { q.t += dt * 1.55; if (q.t > 1) { fumee(q.a.x, q.a.y + 0.3, q.a.z, rgb('#cfc4b8'), 5, 0.5); return false; } q.a.x += q.vx * dt * (1 - q.t); q.a.z += q.vz * dt * (1 - q.t); m.push().t(q.a.x, q.a.y + Math.sin(Math.min(1, q.t * 2) * Math.PI) * 0.8 - Math.max(0, q.t - 0.7) * 1.6, q.a.z).ry(q.a.dir).s(lerp(fig(), 1.12, melange)); m.flash = Math.max(0, 0.7 - q.t * 3); dessinerFigurine(m, q.a.id, { t, marche: 0, va: 0, chute: q.t }, { camp: q.a.red ? 1 : 0, socle: false, drap: true, loin: melange < 0.3 }); m.flash = 0; m.pop(); return true; });
    V.traits = V.traits.filter((q) => { q.t += dt; const f = q.t / q.d; if (f >= 1) { for (const g of q.arrivee) g(); return false; } if (q.nat) vol(q, f); return true; });
    V.fx = V.fx.filter((q) => {
      q.t += dt; const f = q.t / q.d; if (f >= 1) { if (q.k === 'x') q.f(); return false; }
      if (q.k === 'p') { q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.vy -= q.g * dt; if (q.g > 0) { const y = M.h(q.x, q.z); if (q.y < y + 0.05) { q.y = y + 0.05; q.vy *= -0.4; q.vx *= 0.7; q.vz *= 0.7; } } const s = q.s * (q.b ? 0.5 + f * 0.9 : 1 - f) * (q.b && f > 0.6 ? (1 - f) / 0.4 : 1); m.push().t(q.x, q.y, q.z).ry(q.t * 8).f(q.b ? BOULE : BOITE, s, s, s, q.c, q.e).pop(); }
      else if (q.k === 'o') { const r = q.r * (0.25 + 0.75 * (1 - (1 - f) ** 3)); for (let i = 0; i < 3; i++) m.push().t(q.x, q.y + i * 0.04, q.z).f(ANNEAU, r * (1 - i * 0.1), 1, r * (1 - i * 0.1), q.c.map((v) => v * (1 - f * 0.6)), 1).pop(); }
      else if (q.k === 'arc') { const g = lerp(1.3, 1, melange); m.push().t(q.a.x, q.a.y + lerp(1.9, 1.15, melange), q.a.z).ry(q.a.dir).s(g); for (let i = 0; i < 12; i++) { const k = i / 11; if (k > f * 2.4 || k < f * 2.4 - 1.4) continue; const l = (1 - f) * (0.4 + 0.6 * k); m.push().ry(q.s * (1.15 - 2.3 * k)).t(0, 0, q.r * 0.85).f(BOITE, 0.46, 0.1, 0.74 * l, q.c, 1).t(0, 0.06, 0.2 * l).f(BOITE, 0.46, 0.06, 0.26 * l, BLANC, 1).pop(); } m.pop(); }
      else if (q.k === 'lien') { // du bâton au bénéficiaire : la tête part de qui soigne, puis la queue la rejoint. Entier et fixe en effets légers
        const N = 8, t0 = V.leger ? 0 : borne((f - 0.5) * 2), t1 = V.leger ? 1 : borne(f * 3.5), h = taille3(), pt = (i) => { const k = lerp(t0, t1, i / N); return [lerp(q.de.x, q.a.x, k), lerp(q.de.y + 2.3 * h, q.a.y + 1.3 * h, k) + Math.sin(k * Math.PI) * 1.1, lerp(q.de.z, q.a.z, k)]; };
        for (let i = 0; i < N; i++) { const A = pt(i), B = pt(i + 1), x = B[0] - A[0], y = B[1] - A[1], z = B[2] - A[2], l = Math.hypot(x, z); m.push().t((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2).ry(Math.atan2(x, z)).rx(-Math.atan2(y, l)).f(BOITE, 0.16, 0.16, Math.hypot(l, y) + 0.06, rgb('#2fe07a'), 0.75).pop(); } }
      else if (q.k === 'zone') { const r = q.r * (V.leger ? 1 : 0.45 + 0.55 * (1 - (1 - f) ** 3)); m.push().t(q.x, q.y, q.z).f(ANNEAU, r, 1, r, q.c.map((v) => v * (1 - f * 0.45)), 1).pop(); } // la vraie portée de la zone du moteur (38), autour de la figurine visée
      else if (q.k === 'touche') touche(q, f);
      else if (q.k === 'eclair') for (let i = 0; i < 6; i++) m.push().t(q.x, q.y, q.z).ry(i * 1.3).rz(i * 1.05 + 0.3).f(BOITE, 0.1 * (1 - f), 5 * (q.l || 1) * (0.3 + f), 0.1 * (1 - f), OR, 1).pop();
      else if (q.k === 'corde') { const { a, b } = q, dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz); m.push().t(a.x + dx / 2, a.y + 1.3, a.z + dz / 2).ry(Math.atan2(dx, dz)).f(BOITE, 0.08, 0.08, l, rgb('#f0d08a'), 0.7).pop(); } return true;
    });
    const a0 = pris ? V.anim.get(h.uid) : null, C = viser(s, a0, dt), q = melange, pc = pris && a0 ? [a0.x, 0, a0.z] : [0, 0, 0];
    const voile = a0 && q > 0.02 ? fenetre(a0, C.e) : null; // en possession, le Totem ne cache pas Ranulf
    const fondu = a0 && q > 0.02 && window.M1_TOTEM ? efface(a0, dt) : (V.cache = [false, false], V.efface = [0, 0]);
    G.rendre({ lot, vp, voile, efface: [fondu[0], fondu[1], 1.02], ombres: V.ombres, relais:M.sanctuaires, fixe: !q&&!V.finale, rapide:qualite<600, choc:V.chocEcran, libre: doux(q)* (paysage()?6.1:9.1), oeil: C.e, near: 0.5, far: 200, amb: AMB, w: iw, h: ih, ombre: { centre: [pc[0] * q, pc[2] * q], demi: lerp(24, 13, q) }, t, tension: s.hp[0] < 78 ? 0.6 : 0, brumeDist: q > 0.5 ? [24, 58] : [tactique.D + 12, tactique.D + 46] });
    surcouche(s, run, dt, choix, vise, pris);
    // définition adaptative : on mesure, on ne promet pas
    V.ips = 1 / lerp(1/V.ips, Math.max(dt, 0.004), 0.05); if (V.t > 2) { lent = V.ips < 40 ? lent + dt : 0; rapide = V.ips > 57 ? rapide + dt : 0; const plancher=G.soft?288:330;
      if(lent>1.5&&qualite>plancher){qualite=Math.max(plancher,Math.round(qualite*.8));definir();lent=0;V.ips=50}
      else if(rapide>7&&qualite<(G.soft?370:700)){qualite=Math.min(G.soft?370:700,Math.round(qualite*1.12));definir();rapide=0} }
  }
  const prochaines = (s, run) => { const w0 = run.waves[s.wave]; return w0 ? run.waves.slice(s.wave, s.wave + 3).filter((w) => w.at === w0.at).map((w) => ({ lane: w.lane, type: w.type, dans: Math.max(0, options.quand(w, s) - s.time) })) : []; };

  // ---------- surcouche : vies, chiffres, repères ----------
  function mot(s, x, y, g, c, fond) { cx.font = `800 ${g}px "Alegreya Sans",system-ui`; if (fond) { const w = cx.measureText(s).width + g * 0.9; cx.fillStyle = fond; cx.fillRect(Math.round(x - w / 2), Math.round(y - g * 0.92), Math.round(w), Math.round(g * 1.3)); } else { cx.lineWidth = Math.max(3, g * 0.24); cx.strokeStyle = '#160f1cee'; cx.strokeText(s, x, y); } cx.fillStyle = c; cx.fillText(s, x, y); }
  /** Rectangle écran d'un Totem debout, du socle au cristal. */
  function empriseTotem(i) { const X = i ? 16.4 : -16.4, c = ecran(X, 3.5, 0); if (!c) return null; const k = ecran(X, 6.5, -0.5); if (!k) return null;
    const r = { cx: c[0], cime: k[1], g: 1e9, d: -1e9, t: 1e9, b: -1e9 };
    for (const dx of [-1.5, 1.5]) for (const dz of [-0.8, 0.8]) for (const y of [0.5, 6.5]) { const p = ecran(X + dx, y, dz); if (!p) return null; r.g = Math.min(r.g, p[0]); r.d = Math.max(r.d, p[0]); r.t = Math.min(r.t, p[1]); r.b = Math.max(r.b, p[1]); } return r; }
  /** Pendant la fin, une figurine qui couvrirait les morceaux du Totem se retire en entier, socle compris : 0 visible, 1 partie. Les autres restent pleines. Décidé une fois par figurine, d'après l'angle fixe du plan de fin (av : vers la caméra, où elle couvre davantage). */
  const trameFin = (a) => { if (!V.finale) return 0; const e = V.finale.camp, lacet = e ? -0.28 : 0.28; if (a.gene == null) { const x = a.x - (e ? 17.2 : -15.6), S = Math.sin(lacet), C = Math.cos(lacet), av = x * S + a.z * C; a.gene = Math.hypot(x * C - a.z * S, av > 0 ? av * 0.55 : av * 1.3) < 4.9; } return a.gene ? (V.leger ? 1 : doux(V.finale.t / 0.6)) : 0; };
  /** Un nom de voie qui tomberait sur une jauge de Totem passe juste dessous. */
  const sousJauges = (x, y, posees) => { for (const o of posees) if (Math.abs(o.x - x) < o.w / 2 + 40 && y + 8 > o.y - o.h && y - 20 < o.y) return o.y + 22; return y; };
  /** Place des objectifs affichés en haut à gauche (page HTML), en pixels de la scène : une jauge ne doit pas passer dessous. */
  const rectButs = () => { const el = cv.closest('#fight')?.querySelector('.m1buts'); if (!el || !el.offsetHeight) return null; const a = el.getBoundingClientRect(), o = cv.getBoundingClientRect(); return { l: a.left - o.left, r: a.right - o.left, t: a.top - o.top, b: a.bottom - o.top }; };
  function jauge(x, y, w, h, f, tr, c, crans) { x = Math.round(x - w / 2); y = Math.round(y); cx.fillStyle = '#120d18e6'; cx.fillRect(x - 2, y - 2, w + 4, h + 4); cx.fillStyle = '#c9a05a'; cx.fillRect(x, y, w * borne(tr), h); cx.fillStyle = c; cx.fillRect(x, y, w * borne(f), h); cx.fillStyle = '#ffffff40'; cx.fillRect(x, y, w * borne(f), Math.max(1, h * 0.35)); if (crans) { cx.fillStyle = '#120d18cc'; for (let i = 1; i < crans; i++) cx.fillRect(x + Math.round(w * i / crans), y, 1.5, h); } }
  // Keep capture information beside the fight. Reserve the projected bodies
  // and health bars first. The lane panel remains available at extreme zoom.
  function captureBadge(q,p,k,occupied) {
    const vertical=!paysage(), side=k===2?-1:1;
    const dx=88*side, dy=49*side;
    const offsets=vertical?[[dx,0],[-dx,0],[dx,35],[-dx,35]]:[[0,dy],[0,-dy],[dx,dy],[-dx,dy]];
    for(const [ox,oy] of offsets){
      const x=Math.round(q[0]+ox),y=Math.round(q[1]+oy);
      if(x<54||x>W-54||y<V.marge.h+18||y>Hh-V.marge.b-18)continue;
      if(occupied.some(b=>x+56>b.left&&x-56<b.right&&y+19>b.top&&y-19<b.bottom))continue;
      occupied.push({left:x-50,right:x+50,top:y-13,bottom:y+13});
      const contested=p.side===2,hue=contested?'#ffdb82':p.side===1?'#72f6ff':'#ff9476';
      cx.save();cx.translate(x,y);
      cx.fillStyle='#101529e8';cx.strokeStyle=hue;cx.lineWidth=1.4;
      cx.beginPath();cx.roundRect(-50,-13,100,26,8);cx.fill();cx.stroke();
      cx.save();
      if(!ox)cx.rotate(oy>0?Math.PI/2:-Math.PI/2);
      else if(ox<0)cx.rotate(Math.PI);
      const edge=ox?-50:-13;
      cx.fillStyle=hue;cx.beginPath();cx.moveTo(edge-6,0);cx.lineTo(edge,-5);cx.lineTo(edge,5);cx.fill();
      cx.restore();
      if(!contested){
        // Same signed -1..1 scale as postStatus, including recaptures.
        const fill=borne((1+p.side*p.progress)/2),start=-Math.PI/2;
        cx.lineWidth=3;cx.strokeStyle='#536078';cx.beginPath();cx.arc(-35,0,7,0,2*Math.PI);cx.stroke();
        cx.strokeStyle=hue;cx.beginPath();cx.arc(-35,0,7,start,start+fill*2*Math.PI);cx.stroke()
      }
      mot(champ.postStatus(p),contested?0:11,4,13,hue);
      cx.restore();return
    }
  }
  /** Barre de menace : qui frappe, d'où, quand parer, puis l'ouverture. Lecture seule des minuteurs du moteur. */
  function menace(s,mini) {
    const h=s.troops.find(u=>u.hero&&u.hp>0);if(!h)return;
    const v=s.troops.filter(u=>u.red&&u.hp>0&&u.wind>0&&u.target===h.uid&&u.k===h.k&&!(u.stun>0)).sort((a,b)=>a.wind-b.wind)[0];
    const proche=s.troops.filter(u=>u.red&&u.hp>0&&u.k===h.k&&Math.abs(u.pos-h.pos)<=126).sort((a,b)=>Math.abs(a.pos-h.pos)-Math.abs(b.pos-h.pos))[0];
    if((s.breathe||0)>(V.souffle||0)+.01)V.souffleMax=s.breathe;V.souffle=s.breathe||0;
    const calme=!v&&V.souffle>.05&&(proche||V.souffleMax>1);
    if(!v&&!calme)return;
    const cible=V.anim.get((v||proche)?.uid),q=cible&&ecran(cible.x,cible.y+hauteurFigurine(cible.id)*1.12+.5,cible.z);
    const w=mini?172:216,hh=mini?40:46,x=Math.round(borne(q?q[0]:W/2,w/2+8,W-w/2-8)),y=Math.round(borne(q?q[1]-hh-16:V.marge.h+20,V.marge.h+(Hh<500?34:8),Hh-V.marge.b-hh-(Hh<500?40:90)));
    let nom,etat,c,part,zone=0;
    if(v){
      const derriere=v.pos<h.pos,pare=h.parry>=v.wind&&h.stamina>=8,evite=h.inv>=v.wind;
      part=1-v.wind/v.total;zone=Math.min(1,.24/v.total);nom=(v.id==='brute'?'Brute':'Maraudeur')+(derriere?' ↓ derrière':' ↑ devant');
      const pret=v.wind<=.24&&h.stamina>=8&&!h.block&&!(h.stun>0);
      etat=evite?'Esquive':pare?'Parade':h.block?h.stamina>=12?'Garde':'À bout de souffle':pret?'PARE !':'Attends';
      c=evite||pare?'#7dffb0':h.block?'#8fdcff':pret?'#fff08a':'#ff8468'
    }else{
      const debut=V.souffleMax>1;part=V.souffle/(V.souffleMax||.8);nom=debut?'Prise en main':'Ouverture';etat=debut?'Observe':h.riposte>0?'Riposte !':'Frappe';c='#7dffb0'
    }
    cx.save();cx.fillStyle='#0d1326ee';cx.strokeStyle=c;cx.lineWidth=2;cx.beginPath();cx.roundRect(x-w/2,y,w,hh,7);cx.fill();cx.stroke();
    cx.font=`800 ${mini?13:15}px "Alegreya Sans",system-ui`;cx.textAlign='left';cx.fillStyle='#fff1cf';cx.fillText(nom,x-w/2+9,y+(mini?16:18));cx.textAlign='right';cx.fillStyle=c;cx.fillText(etat,x+w/2-9,y+(mini?16:18));cx.textAlign='center';
    const bx=x-w/2+9,bw=w-18,by=y+hh-(mini?16:18),bh=mini?9:10;cx.fillStyle='#2b3350';cx.fillRect(bx,by,bw,bh);
    if(zone){cx.fillStyle='#8a6a1f';cx.fillRect(bx+bw*(1-zone),by,bw*zone,bh)}
    cx.fillStyle=c;cx.fillRect(bx,by,bw*borne(part),bh);if(zone){cx.fillStyle='#fff3b0';cx.fillRect(Math.round(bx+bw*(1-zone))-1,by-3,2,bh+6)}
    cx.restore()
  }
  function surcouche(s, run, dt, choix, vise, pris) {
    cx.setTransform(ratio, 0, 0, ratio, 0, 0); cx.clearRect(0, 0, W, Hh); cx.textAlign = 'center'; cx.lineJoin = 'round'; if (V.finale) return; const mini = petit(), g0 = mini ? 13 : 17, e = lerp(fig(), 1.12, melange);
    const posees = []; // place prise par les jauges des Totems : les barres des unités s'en écartent
    if (!pris || melange < 0.5) for (const i of [0, 1]) { const mx = i ? run.enemyTotemHp : 260, r = empriseTotem(i); const f = s.hp[i] / mx; V.tt ||= [1, 1]; V.tt[i] = Math.max(f, V.tt[i] - dt * 0.35); const w = mini ? 66 : 104, h = mini ? 7 : 10, teinte = i ? '#ff5a48' : '#4fd0ff';
      // Totem hors champ : pas de jauge collée au bord, celles du bandeau suffisent.
      if (r && r.cx >= 0 && r.cx <= W && r.b > V.marge.h + 4 && r.t < Hh - V.marge.b) {
        let x = borne(r.cx, w / 2 + 6, W - w / 2 - 6), y = r.cime - h - 5;
        const B = V.buts, libre = (x, y) => !B || x - w / 2 > B.r + 3 || x + w / 2 < B.l - 3 || y > B.b + 3 || y + h < B.t - 3;
        if (y < V.marge.h + 8 || !libre(x, y)) { // pas de place au-dessus du cristal : à côté du Totem, reliée par un trait de sa couleur
          const droite = r.d + 9 + w <= W - 6; x = droite ? r.d + 9 + w / 2 : r.g - 9 - w / 2; y = Math.max(V.marge.h + 8, r.t + (r.b - r.t) * 0.3); if (!libre(x, y)) y = B.b + 5;
          cx.fillStyle = teinte; cx.fillRect(droite ? r.d : r.g - 9, Math.round(y + h / 2) - 1, 9, 2); }
        y = Math.min(y, Hh - V.marge.b - h - 6); jauge(x, y, w, h, f, V.tt[i], teinte, 3); posees.push({ x, y: y + h + 2, w, h: h + 4 }); }
      if (V.cumul[i] > 0.5) { V.cumulT = (V.cumulT || [0, 0]); V.cumulT[i] += dt; if (V.cumulT[i] > 0.3) { texte(i ? 15.6 : -15.6, 5.2, 1, '-' + Math.round(V.cumul[i]), i ? '#ffd45a' : '#ff7a6a', V.cumul[i] > 24 ? 1.7 : 1.3); V.cumul[i] = 0; V.cumulT[i] = 0; } }}
    const occupied=!pris&&choix==null&&s.active&&s.posts?.some(p=>p.side&&p.side!==p.owner)?[]:null;
    const aides = [], barres = posees.slice(); // les barres de deux adversaires au contact s'écartent au lieu de se recouvrir
    const rang = s.troops.map((u) => { const a = V.anim.get(u.uid); return a && !(pris && u.hero) && { u, a, p: ecran(a.x, a.y + (hauteurFigurine(u.id) + 0.35) * e, a.z) }; }).filter((q) => q && q.p).sort((x, y) => y.p[1] - x.p[1]);
    for (const { u, a, p } of rang) { const w = (u.hero ? 40 : u.id === 'brute' ? 44 : 30) * (mini ? 0.85 : 1), haut = u.hero || u.wind > 0 ? g0 + 9 : 9;
      p[1] = Math.max(V.marge.h + 4, p[1]); for (let n = 0; n < 3; n++) { const o = barres.find((b) => Math.abs(b.x - p[0]) < (b.w + w) / 2 + 5 && p[1] + 8 > b.y - b.h && p[1] - haut < b.y + 8); if (!o || p[1] - (o.y - o.h - 8) > 34) break; p[1] = o.y - o.h - 8; } barres.push({ x: p[0], y: p[1], w, h: haut - 9 });
      if(occupied){
        const foot=ecran(a.x,a.y,a.z);
        occupied.push({left:p[0]-w*.7,right:p[0]+w*.7,top:p[1]-(u.hero||u.wind?20:3),bottom:foot?foot[1]+5:p[1]+30})
      }
      jauge(p[0], p[1], w, u.hero || u.id === 'brute' ? 6 : 4.5, a.pv, a.trace, u.red ? '#ff5a48' : '#56d7ff');
      if (u.guardHP > 0) { cx.fillStyle = '#120d18e6'; cx.fillRect(Math.round(p[0] - w / 2) - 2, Math.round(p[1]) - 6, w + 4, 5); cx.fillStyle = '#d8f3ff'; cx.fillRect(Math.round(p[0] - w / 2), Math.round(p[1]) - 5, w * borne(u.guardHP / (a.reserve || u.guardHP)), 3); }
      { const attire = a.attire > 0 && s.troops.some((r) => r.red && r.hp > 0 && r.wind > 0 && r.target === u.uid), S = window.M1_UI?.signe, px = mini ? 1.5 : 2, L = [u.red && s.guardianSeal && 'sceau', (u.taunt > 0 || attire) && 'defi', u.hero && u.riposte > 0 && 'parade'].filter(Boolean); if (S) L.forEach((n, i) => S(cx, n, p[0] - w / 2 - 9 - i * 15, p[1] + 2, n === 'defi' && attire ? px * 1.4 : px));
        if (a.soin?.t < 0.85 && S) aides.push({ S, px, n: Math.round(a.soin.n), k: a.soin.t, x: p[0], y: p[1], d: w / 2, g: 9 + L.length * 15, h: u.hero ? g0 + 13 : u.guardHP > 0 ? 17 : 13 }); }
      if (u.hero) mot('♛', p[0], p[1] - 5, g0, '#ffd45a'); if (u.wind > 0) mot('!', p[0], p[1] - 6, mini ? 18 : 24, u.wind < 0.24 ? '#fff08a' : '#ff5a48'); }
    // Soin reçu : croix et PV rendus collés à la jauge de l'allié, à la première place qui ne touche aucune autre jauge. Dessinés en dernier, jamais recouverts.
    for (const q of aides) { const g = mini ? 15 : 19, l = mini ? 46 : 54, D = [q.x + q.d + 4, q.y + 2], G = [q.x - q.d - q.g - l, q.y + 2], H = [q.x - l / 2, q.y - q.h], libre = ([x, y]) => x > 2 && x + l < W - 2 && !barres.some((b) => b.x + b.w / 2 > x && b.x - b.w / 2 < x + l && b.y + 7 > y - 8 && b.y - b.h < y + 8 && !(b.x === q.x && b.y === q.y)), [x, y] = (paysage() ? [H, D, G] : [D, G, H]).find(libre) || (D[0] + l < W ? D : G);
      cx.globalAlpha = Math.min(1, (0.85 - q.k) * 5); q.S(cx, 'soin', x + 8, y, q.px * 1.2); mot('+' + q.n, x + l / 2 + 9, y + 5, g, '#8dffa0'); cx.globalAlpha = 1; }
    if(pris&&melange>.65){
      const h=s.troops.find(u=>u.hero&&u.hp>0);
      if(h){
        // Personal health stays visible when the tactical crown fades.
        const actor=V.anim.get(h.uid);
        if(actor&&h.hp<h.max){
          const foot=ecran(actor.x,actor.y+.2,actor.z);
          if(foot&&foot[1]<Hh-V.marge.b-24)
            jauge(foot[0],foot[1]+18,mini?54:72,6,actor.pv,actor.trace,h.hp/h.max<.3?'#ff805b':'#6ff0ff')
        }
        const target=s.troops.filter(u=>u.red&&u.hp>0&&u.k===h.k)
          .sort((a,b)=>Math.abs(a.pos-h.pos)-Math.abs(b.pos-h.pos))[0];
        const a=target&&V.anim.get(target.uid),gap=target?Math.abs(target.pos-h.pos):Infinity;
        if(a&&(gap<=h.reach||target.wind>0||(!h.q&&gap<=126))){
          const pt=ecran(a.x,a.y+hauteurFigurine(target.id)*e*.74,a.z);
          if(pt){
            const hit=gap<=h.reach,wind=target.wind>0&&target.target===h.uid;
            const hue=wind?(target.wind<=.24?'#fff294':'#ff7354'):hit?'#ffda80':'#91e4ff';
            const r=mini?37:42;
            cx.save();cx.translate(pt[0],pt[1]);cx.lineWidth=3;cx.strokeStyle=hue;
            cx.shadowColor='#281729';cx.shadowBlur=3;
            for(const side of [-1,1]){
              cx.beginPath();cx.moveTo(side*(r+6),-9);cx.lineTo(side*r,0);cx.lineTo(side*(r+6),9);cx.stroke()
            }
            if(wind){cx.beginPath();cx.arc(0,0,r+4,-Math.PI/2,Math.PI*(1.5-2*target.wind/target.total));cx.stroke()}
            cx.restore();
          }
        }
      }
    }
    if (!pris) {
      const vu=V.vu&&s.troops.find(u=>u.uid===V.vu.uid&&u.hp>0),va=vu&&V.anim.get(vu.uid);
      if(V.vu&&(!va||choix!=null||V.t>V.vu.t))V.vu=null;
      else if(va){const q=ecran(va.x,va.y+.2,va.z);if(q){cx.lineWidth=2.5;cx.strokeStyle=vu.red?'#ffb09a':'#c9f6ff';cx.setLineDash([7,5]);cx.lineDashOffset=-V.t*22;cx.beginPath();cx.ellipse(q[0],q[1],mini?20:27,mini?11:14,0,0,7);cx.stroke();cx.setLineDash([])}}
      const selected=choix!=null?choix:V.attente?s.deck.indexOf(V.attente.id):-1;
      if(selected>=0&&selected<=4){
        const def=selected===4?run.chiefStats:run.active[s.deck[selected]];
        if(def){
          const cost=selected===4?0:def.cost,ready=s.mana>=cost;
          const hue=ready?'#79f9ff':'#ffb463';
          for(let k=0;k<3;k++){
            if(choix==null&&V.attente.k!==k)continue;
            const d=selected===4?14:s.captured[k]?champ.behind(k):22;
            const path=new Path2D(),tint=vise===k&&ready?'#ffe693':hue;
            let first,last;
            // Project the reachable interval along the curved lane, including elevated bridges.
            for(let i=0;i<=10;i++){
              const pt=M.pt(k,Math.min(champ.distances[k],d+def.range*i/10));
              const q=ecran(pt.x,pt.y+.18,pt.z);if(!q)continue;
              if(!first){first=q;path.moveTo(q[0],q[1])}else path.lineTo(q[0],q[1]);
              last=q
            }
            if(!last)continue;
            cx.save();cx.lineCap='round';cx.lineJoin='round';
            cx.strokeStyle='#07172fc9';cx.lineWidth=7;cx.stroke(path);
            cx.strokeStyle=tint;cx.lineWidth=3;cx.stroke(path);
            const dir=Math.atan2(last[1]-first[1],last[0]-first[0]);
            cx.translate(last[0],last[1]);cx.rotate(dir);
            cx.beginPath();cx.moveTo(-3,-8);cx.lineTo(0,0);cx.lineTo(-3,8);
            cx.lineWidth=6;cx.strokeStyle='#101d32';cx.stroke();cx.lineWidth=3;cx.strokeStyle=tint;cx.stroke();
            cx.restore();
            const radius=vise===k?11:8;
            cx.save();cx.translate(first[0],first[1]);cx.fillStyle='#0c2034';cx.strokeStyle=tint;cx.lineWidth=2;
            cx.beginPath();cx.arc(0,0,radius,0,Math.PI*2);cx.fill();cx.stroke();
            cx.fillStyle=tint;cx.rotate(Math.PI/4);cx.fillRect(-3,-3,6,6);cx.restore();
            if(choix!=null){
              const at=M.pt(k,Math.max(80,d+def.range+24)),pos=ecran(at.x,at.y+.5,at.z);
              const key=options.clavier&&paysage()?['↑ ','→ ','↓ '][k]:'';
              if(pos&&pos[1]>V.marge.h+18&&pos[1]<Hh-V.marge.b-4)
                mot(key+champ.names[k],borne(pos[0],44,W-44),sousJauges(pos[0],pos[1],posees),mini?12:15,tint,'#09172bea')
            }
          }
        }
      }
      if(!s.active&&choix==null)for(let k=0;k<3;k++){
        const p=M.pt(k,83),q=ecran(p.x,p.y+.4,p.z);
        if(q)mot(champ.names[k],borne(q[0],44,W-44),sousJauges(q[0],q[1],posees),g0+1,'#fff1cf','#1a1426d9')
      }
      for (const w of prochaines(s, run)) { if (!s.active || w.dans > 7) continue; const p = M.pt(w.lane, champ.distances[w.lane] - 74), q = ecran(p.x, p.y + 1.2, p.z), r = mini ? 17 : 24; if (!q) continue; const f = borne(1 - w.dans / 7), vif = w.dans < 3; cx.beginPath(); cx.arc(q[0], q[1], r + (vif ? Math.sin(V.t * 10) * 1.5 : 0), 0, 7); cx.fillStyle = '#2a0f18ee'; cx.fill(); const I = V.images?.[w.type]; if (I) { cx.save(); cx.clip(); cx.imageSmoothingEnabled = false; cx.drawImage(I, q[0] - r, q[1] - r, r * 2, r * 2); cx.restore(); } cx.beginPath(); cx.arc(q[0], q[1], r, -1.571, -1.571 + 6.283 * f); cx.lineWidth = mini ? 3 : 4; cx.strokeStyle = vif ? '#ffd45a' : '#ff5a48'; cx.stroke(); mot(Math.ceil(w.dans) + ' s', q[0], q[1] + r + g0, g0, vif ? '#ffd45a' : '#ffb0a0'); }
      for(const k of [0,1,2]){
        const r=M.relais[k],p=s.posts?.[k],q=ecran(r.rx,r.ry+.3,r.rz);
        if(!q)continue;
        if(choix!=null||s.active&&(!p?.side||p.side===p.owner))continue;
        if(s.active){
          if(occupied)captureBadge(q,p,k,occupied);
          continue
        }
        const x=borne(q[0],39,W-39),y=Math.min(Hh-V.marge.b-28,q[1]+g0*1.65);
        const hue=p?.side===1?'#72f6ff':p?.side===-1?'#ff9476':'#ffdb82';
        cx.save();cx.translate(x,y);cx.fillStyle='#101529e8';cx.strokeStyle=hue;cx.lineWidth=1.2;
        cx.beginPath();cx.roundRect(-37,-10,74,21,7);cx.fill();cx.stroke();
        cx.beginPath();cx.moveTo(0,-17);cx.lineTo(5,-11);cx.lineTo(0,-6);cx.lineTo(-5,-11);cx.closePath();cx.fillStyle=hue;cx.fill();cx.restore();

        const txt=['Pierres','Porte','Racines'][k];
        mot(txt,x,y+4,mini?12:13,hue);
      }
    }
    V.signes = V.signes.filter((q) => { q.t += dt; if (q.t > q.d) return false; const p = ecran(q.x, q.y + q.t * 0.7, q.z), S = window.M1_UI?.signe; if (p && S) { const px = (mini ? 2 : 3) + (q.gros || q.nom === 'frappe' ? 1 : 0) + (pris ? 1 : 0) - (q.t < 0.05 ? 1 : 0); cx.globalAlpha = Math.min(1, (q.d - q.t) / q.d * 3); S(cx, q.nom, p[0], Math.max(V.marge.h + 14, p[1]), px); cx.globalAlpha = 1; } return true; });
    V.txt = V.txt.filter((q) => { q.t += dt; if (q.t > 0.85) return false; const p = ecran(q.x, q.y + q.t * (q.side&&pris?.86:1.7) - (q.side&&pris?.7:0), q.z); if (p) { const z = (mini ? 14 : 19) * q.g * (q.t < 0.1 ? 0.6 + q.t * 7 : 1.3 - Math.min(0.3, (q.t - 0.1) * 2)); cx.globalAlpha = Math.min(1, (0.85 - q.t) * 4); const side=q.side||0,shift=side*(pris?28:12)*(1+q.t*.7);
      const x=borne(p[0]+shift,18,W-18),y=Math.max(V.marge.h+z,p[1]+(side<0?12:-4));
      if(side&&q.t<.22){
        cx.save();cx.translate(x,y-z*.38);cx.strokeStyle=q.c;cx.lineWidth=2;
        for(let i=0;i<6;i++){cx.rotate(Math.PI/3);cx.beginPath();cx.moveTo(z*.77+q.t*26,0);cx.lineTo(z*.77+6+q.t*9,0);cx.stroke()}
        cx.restore()
      }
      mot(q.s,x,y,z,q.c); cx.globalAlpha = 1; } return true; });
    if(pris&&melange>.65)menace(s,mini); // au-dessus des chiffres : le signal de parade prime
  }

  /** Portraits des cartes, rendus par le même moteur : ce que tu poses est ce que tu vois. */
  function portrait(id, camp = 0) {
    const cle = id + camp; if (portraits[cle]) return portraits[cle]; const n = 176, w0 = cv.width, h0 = cv.height; cv.width = cv.height = n; lot.vider(); m.flash = m.fantome = 0; const H = hauteurFigurine(id); m.push().ry(0.55); dessinerFigurine(m, id, { t: 0.6, marche: 0.5, va: 0.25 }, { camp, socle: false }); m.pop(); const hy = H * 0.72, d = H * 1.28 + 0.42, e = [0, hy + d * 0.14, d], f = rgb(camp ? '#5a2028' : id === options.chef ? '#874121' : ({tank:'#1c4a72',dps_physical:'#6b3a26',dps_magical:'#46296b',healer:'#1f5a3f',support:'#64511f'}[options.unites[id]?.role]||'#263858'));
    G.rendre({ lot, vp: M4.mul(M4.persp(0.5, 1, 0.1, 40), M4.vue(e, [0, hy, 0])), oeil: e, near: 0.1, far: 40, amb: { sol: [0.5, 0.8, 0.7], solC: [1.3, 1.15, 0.9], brume: f, ciel: [0.66, 0.72, 0.9] }, w: n, h: n, decor: false, ombre: { centre: [0, 0], demi: 4 }, t: 0, brumeDist: [90, 99] });
    const c = document.createElement('canvas'); c.width = c.height = n; c.getContext('2d').drawImage(cv, 0, 0); cv.width = w0; cv.height = h0; return (portraits[cle] = c);
  }
  /** Voie la plus proche du doigt, à l'écran. */
  V.nearest = (a, b) => { if (!vp || b < V.marge.h - 4 || b > Hh - V.marge.b + 4) return -1; let r = -1, bd = Infinity; for (let k = 0; k < 3; k++) for (const p of M.voies[k]) { const q = ecran(p.x, p.y, p.z); if (!q) continue; const d = Math.hypot(q[0] - a, q[1] - b) - (p.d < 30 || p.d > champ.distances[k] - 30 ? -14 : 0); if (d < bd) { bd = d; r = k; } } return bd < Math.max(74, Math.min(W, Hh) * 0.17) ? r : -1; };
  /** Unité sous le doigt ou la souris, pour sa fiche. Renvoie vrai si une figurine est visée. */
  V.examiner = (s, x, y, duree) => { let r = null, bd = petit() ? 30 : 36; if (vp) for (const u of s.troops) { const a = u.hp > 0 && V.anim.get(u.uid); if (!a) continue; const q = ecran(a.x, a.y + 1.2, a.z); if (!q) continue; const d = Math.hypot(q[0] - x, q[1] - y); if (d < bd) { bd = d; r = u; } } if (r) V.vu = { uid: r.uid, t: V.t + duree }; return !!r; };
  V.draw = (s, run, now, dt, choix, vise) => { if (V.perdu) return; if (!cv.clientWidth) return; image(s, run, Math.min(dt, 0.1), choix, vise); };
  V.fin = (camp) => { if (!V.finale) { cv.closest('#fight')?.classList.add('fini'); V.finale = { camp, t: 0 }; V.choc[camp] = 1; V.secousse = 1; const x = camp ? 16.4 : -16.4, R = window.M1_TOTEM?.preparer?.(camp, V.leger, solTotem[camp]); V.bruit('ruine', camp);
    // trois chutes au plus, prises sur les vrais contacts au sol des plus gros chocs, finies avant le bilan
    if (R) for (const q of Object.values(R).map((o) => o.chocs[0]).filter((q) => q && q[0] > 0.35 && q[0] < 1.7).sort((p, q) => q[3] - p[3]).filter((q, i, l) => l.findIndex((o) => Math.abs(o[0] - q[0]) < 0.15) === i).slice(0, 3)) plus(q[0], () => V.bruit('debris', camp));
    if (R) { // destruction sculptée : une gerbe au départ, puis un peu de poussière là où tombent les gros morceaux. Effets légers : une seule bouffée.
      if (V.leger) plus(0.05, () => fumee(x, 0.9, 0, rgb('#6a5a58'), 3, 0.5));
      else { plus(0.22, () => { onde(x, 0.9, 0, 6, CAMPS[camp], 0.7); etinc(x, 2.2, 0, OR, 14, 8, 1, 0.2, 0.7); etinc(x, 2.2, 0, CAMPS[camp], 20, 9, 1, 0.22, 0.8); fumee(x, 1, 0, rgb('#6a5a58'), 5, 0.6); }); for (const k in R) if (k < 9) for (const [t, a, b, force] of R[k].chocs.slice(0, 1)) plus(t, () => { const y = solTotem[camp](a, b) + 0.6; fumee(x + a, y, b, rgb('#8a7a6c'), 2, 0.22 + force * 0.16); }); }
    } else for (let i = 0; i < 4; i++) plus(i * 0.16 + 0.01, () => { onde(x, 0.9, 0, 5 + i * 4, CAMPS[camp], 0.8); etinc(x, 2.6, 0, i % 2 ? OR : CAMPS[camp], 34, 11, 1, 0.3, 0.9); fumee(x, 1.4, 0, rgb('#6a5a58'), 10, 1.1); V.secousse = 0.75; }); } return V.finale.t; };
  V.neuf = () => { V.duel=0; V.signes = []; V.scelle = false; V.releve = 0; V.anim.clear(); V.fx = []; V.txt = []; V.morts = []; V.traits = []; V.finale = null; V.attente = null; V.zoom = 1; V.pan = 0; V.hisse = [0, 0, 0]; V.palier = null; V.tt = null; V.cumul = [0, 0]; melange = 0; cale = ''; };
  // ---------- son : les impacts sonnent au contact, le reste à l'ordre du moteur ----------
  const SONS = { deploy: 'deploie', heal: 'soin', wind: 'elan', win: 'gagne', lose: 'perdu', click: 'choisir', attente: 'refuser', PARADE: 'parade', GARDE: 'garde', ESQUIVE: 'roulade', death: 'mort', rope: 'capacite', 'DÉFI': 'capacite', LIEN: 'capacite', PASSAGE: 'capacite', 'SAUVÉ': 'sursaut', 'RELAIS +': 'capture', 'RELAIS −': 'perdu' };
  V.son = window.M1_SON?.() || null; V.muet = true; V.bruit = (n, detail) => { if (!V.muet) V.son?.jouer(n, detail); }; V.sonne = (type) => { if (SONS[type]) V.bruit(SONS[type]); };
  V.img = (id) => { const q = portrait(id); return (q.url ||= q.toDataURL('image/webp', 0.9)); };
  V.images = {}; V.portrait = portrait; V.sur = sur; V.cv = cv; V.info = () => ({ ips: Math.round(V.ips), definition: iw + 'x' + ih, formes: lot.d.reduce((a, d) => a + d.n, 0), figurines: lot.nf }); return V;
}

/** Ouvre la vue sur la zone de jeu. Renvoie null si WebGL2 manque : play.html garde alors sa vue 2D. */
function ouvrir(o) {
  if (pertes > 1) return null; // la carte graphique lâche à répétition : vue 2D
  try {
    fiches({ ...o.unites, ...o.heros, ...Object.fromEntries(Object.entries(o.ennemis).map(([id, e]) => [id, { ...e, id, race: { raider: 'Orc', brute: 'Orc' }[id] || 'Mort-vivant', color: { raider: '#7a3b2c', brute: '#5e2c2a' }[id] || '#5a5068' }])) });
    if (!R || R.perdu) { R = creer(o.champ, o); if (!R) return null; for (const id of ['raider', 'brute', 'archer']) R.images[id] = R.portrait(id, 1); }
    R.neuf(); o.toile.replaceWith(R.cv); R.cv.after(R.sur); return R;
  } catch (e) { console.warn('Vue 3D indisponible, vue 2D conservée.', e); R = null; return null; }
}
window.M1 = { ouvrir };
})();
