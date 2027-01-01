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
  const T = [], C = { terre: [rgb('#dba566'), rgb('#b7a88c'), rgb('#a9754a')], bord: [rgb('#93a04a'), rgb('#7f9a52'), rgb('#5f8a48')], pre: rgb('#4f9440'), clair: rgb('#8fc24c'), ombre: rgb('#2f6f45'), roc: rgb('#8a7f86'), roc2: rgb('#6a5f74'), neige: rgb('#e9f0f2'), feu: rgb('#a8703a'), feu2: rgb('#7d4630'), sable: rgb('#cdb27a') };
  const mel = (a, b, t) => a.map((v, i) => v + (b[i] - v) * borne(t));
  const tri = (a, b, c) => {
    const n = nor(cro(sub(b, a), sub(c, a))), x = (a[0] + b[0] + c[0]) / 3, y = (a[1] + b[1] + c[1]) / 3, z = (a[2] + b[2] + c[2]) / 3, [i, j] = ij(x, z), d = D[j * NX + i], k = KV[j * NX + i], q = bruit(x * 0.55, z * 0.55), g = bruit(x * 1.6 + 3, z * 1.6), rouge = doux((x - 4 + q * 5) / 11);
    let col = mel(mel(C.ombre, C.pre, q * 1.7), C.clair, (q - 0.45) * 1.8 + g * 0.25); col = mel(col, mel(C.feu2, C.feu, g * 1.3), rouge * 0.72);
    if (d < LARGE + 0.75) col = mel(C.bord[k], col, (d - LARGE) * 1.2); if (d < LARGE - 0.05 + g * 0.22) col = mel(C.terre[k], mel(C.terre[k], C.bord[k], 0.7), (g - 0.58) * 1.6 + (d > LARGE * 0.7 ? 0.25 : 0));
    const r = Math.abs(x - riviereX(z)); if (r < 2.35 && y < 0.35 && d > LARGE - 0.3) col = mel(C.sable, col, (r - 1.6) * 1.4); if (y < -0.75) col = rgb('#3b5f62');
    if (n[1] < 0.74 && d > LARGE * 0.8) col = mel(C.roc, C.roc2, g * 1.4); if (y > 5.4 && n[1] > 0.6) col = C.neige;
    for (const p of [a, b, c]) T.push(...p, ...n, ...col, d<LARGE?-1:0);
  };
  for (let j = 0; j < NZ - 1; j++) for (let i = 0; i < NX - 1; i++) { const S = (u, v) => [X0 + u * P0, H[v * NX + u], Z0 + v * P0], a = S(i, j), b = S(i, j + 1), c = S(i + 1, j + 1), d = S(i + 1, j); if ((i + j) % 2) { tri(a, b, c); tri(a, c, d); } else { tri(a, b, d); tri(b, c, d); } }
  const eauY = (z) => (z < -13 ? 1.2 : -0.42); // rivière : la rouge du sommet code la distance à la rive, le bleu l'écume
  for (let j = 0; j < 150; j++) for (let i = 0; i < 12; i++) { const z = -13 + j * 0.3, f = (u) => -1 + u / 6, q = (u, v) => [riviereX(z + v * 0.3) + f(u) * 2.5, -0.42, z + v * 0.3, Math.abs(f(u))], pile = Math.min(...voies.map((L) => Math.min(...L.filter((p) => p.eau).map((p) => Math.abs(p.z - z))))), e = z < -11.4 ? 0.9 : pile < 1.5 && pile > 1.1 ? 0.35 : 0; for (const p of [q(i, 0), q(i, 1), q(i + 1, 1), q(i, 0), q(i + 1, 1), q(i + 1, 0)]) T.push(p[0], p[1], p[2], 0, 1, 0, p[3], 0, 0, 2 + e * 0.95); }

  // ---------- décor fixe ----------
  const lot = new Lot(), m = new Pile(lot); let g = 11; const al = () => { g = (g * 16807) % 2147483647; return g / 2147483647; }, choix = (L) => L[Math.floor(al() * L.length)];
  const feuillage = [['#3f8f3e', '#2f7d46', '#5ba842', '#83b43c'], ['#c9682e', '#b8432c', '#d99236', '#8f3a34']].map((L) => L.map(rgb));
  const sapin = (s, L) => { m.s(s); m.c(0, 0.4, 0, 0.26, 0.8, 0.26, rgb('#5d3f2c')); const v = choix(L); for (let i = 0; i < 4; i++) m.k(0, 0.95 + i * 0.55, 0, 1.75 - i * 0.38, 1, 1.75 - i * 0.38, v.map((q) => q * (0.8 + i * 0.14)), -0.025 * i); };
  const feuillu = (s, L) => { m.s(s); m.c(0, 0.65, 0, 0.28, 1.3, 0.28, rgb('#6b4a32')); const v = choix(L); m.o(0, 1.65, 0, 1.7, 1.35, 1.7, v.map((q) => q * 0.85), -0.03); m.o(0.35, 2.05, 0.25, 1.15, 0.95, 1.15, v, -0.05); m.o(-0.35, 2.15, -0.1, 0.9, 0.8, 0.9, v.map((q) => q * 1.18), -0.06); };
  const rocher = (s) => { const c = choix([C.roc, C.roc2, rgb('#9c9384')]); m.s(s); m.push().rz(al() * 0.5 - 0.25).rx(al() * 0.4).f(BOITE, 1, 0.9, 0.8, c).pop(); m.push().t(0.45, -0.1, 0.25).ry(al() * 3).f(BOITE, 0.6, 0.55, 0.6, c.map((q) => q * 0.85)).pop(); m.push().t(-0.05, 0.45, 0).rz(al() * 0.3).f(BOITE, 0.75, 0.08, 0.6, rgb('#7fa04a')).pop(); };
  const devant = (x, z, r) => tous.some((p) => (Math.abs(p.x - x) < 1.5 && z > p.z && z - p.z < r) || (Math.abs(p.z - z) < 1.3 && x < p.x && p.x - x < r * 0.75)); // ne jamais cacher une route, ni en paysage ni en portrait
  for (let n = 0; n < (soft?820:2300); n++) {
    const x = X0 + 1.5 + al() * 65, z = Z0 + 1.5 + al() * 53, d = dist(x, z); if (d < LARGE + 0.45 || Math.abs(x - riviereX(z)) < 2.35 || Math.hypot(x - 16, z) < 4.2 || Math.hypot(x + 16, z) < 4.2) continue; const y = h(x, z), L = feuillage[al() < doux((x - 3) / 10) ? 1 : 0], u = al();
    m.push().t(x, y - 0.05, z).ry(al() * 6.28); const loin = d > 3.6 && !devant(x, z, 3.6);
    if (loin && u < 0.72) { if (z < -6 || x > 7 ? al() < 0.75 : al() < 0.4) sapin(0.72 + al() * 0.6 + Math.min(0.45, d * 0.03), L); else feuillu(0.68 + al() * 0.5, L); }
    else if (u < 0.5) { const v = choix(L); m.s(0.55 + al() * 0.5); m.o(0, 0.25, 0, 0.95, 0.7, 0.85, v, -0.03); m.o(0.35, 0.18, 0.2, 0.6, 0.5, 0.6, v.map((q) => q * 1.2), -0.03); } else if (u < 0.66) { m.t(0, 0.15, 0); rocher(0.35 + al() * 0.55); }
    m.pop();
  }
  for (let n = 0; n < (soft?450:1500); n++) { const x = -20 + al() * 40, z = -13 + al() * 25, d = dist(x, z); if (d < LARGE - 0.1 || d > 5 || Math.abs(x - riviereX(z)) < 2) continue; m.push().t(x, h(x, z), z).ry(al() * 6); const u = al(), r = x > 5; if (u < 0.72) for (let i = 0; i < 3; i++) m.push().t(i * 0.09 - 0.09, 0.13, 0).rz(i * 0.35 - 0.35).f(BOITE, 0.05, 0.3 + al() * 0.16, 0.05, rgb(r ? choix(['#c08a3c', '#a8632e']) : choix(['#a8d455', '#74b84a'])), -0.07).pop(); else m.c(0, 0.13, 0, 0.03, 0.26, 0.03, rgb('#5a8a3a')).o(0, 0.29, 0, 0.17, 0.12, 0.17, rgb(choix(['#fff3c8', '#ff8fa8', '#ffd84a', '#b79aff'])), 0.35); m.pop(); }
  // chaussée pavée, terre battue bordée, sentier de racines
  for (let d = 26; d < champ.distances[1] - 24; d += 6.2) { const p = pt(1, d); if (Math.abs(p.x - riviereX(p.z)) < 1.9) continue; const dec = al() * 0.7 - 0.35; for (const [a, b] of [[-1.05, dec - 0.35], [dec - 0.35, dec + 0.35], [dec + 0.35, 1.05]]) { if (al() < 0.07) continue; const v = 0.86 + al() * 0.24; m.push().t(p.x, p.y - 0.03 + al() * 0.03, p.z).ry(p.dir).t((a + b) / 2, 0, 0).ry(al() * 0.06).f(BOITE, b - a - 0.06, 0.1, 0.45, rgb('#c9bfa6').map((q) => q * v)).pop(); } }
  for (const k of [0, 2]) for (let d = 28; d < champ.distances[k] - 26; d += 9 + al() * 4) for (const s of [-1, 1]) { const p = pt(k, d, s * (LARGE - 0.02)); if (Math.abs(p.x - riviereX(p.z)) < 2) continue; m.push().t(p.x, p.y + 0.02, p.z).ry(al() * 6).f(BOITE, 0.3 + al() * 0.2, 0.22, 0.24, k ? rgb('#7d6a52') : rgb('#cbb38c')).pop(); }
  for (let d = 46; d < champ.distances[0] - 46; d += 13) { const p = pt(0, d, 1.5), q = pt(0, d + 13, 1.5); if (Math.abs(p.x - riviereX(p.z)) < 2.7) continue; m.push().t(p.x, p.y + 0.2, p.z).ry(p.dir); m.c(0, 0.15, 0, 0.13, 0.75, 0.13, rgb('#6b4527')); m.pop(); if (Math.abs(q.x - riviereX(q.z)) < 2.7) continue; const l = Math.hypot(q.x - p.x, q.z - p.z); m.push().t((p.x + q.x) / 2, (p.y + q.y) / 2 + 0.42, (p.z + q.z) / 2).ry(Math.atan2(q.x - p.x, q.z - p.z)).f(BOITE, 0.05, 0.05, l, rgb('#e2c07a')).pop(); }
  // ponts
  const pont = (k, bois) => { const E = voies[k].filter((p) => p.eau), d0 = E[0].d - 12, d1 = E.at(-1).d + 12, B = rgb(bois ? '#a8703c' : '#b3aa9b'), F = rgb(bois ? '#5b3a25' : '#7d7468'); for (let d = d0; d <= d1; d += 4.4) { const p = pt(k, d), v = 0.86 + al() * 0.26; m.push().t(p.x, p.y - 0.06, p.z).ry(p.dir).f(BOITE, LARGE * 2 + 0.25, 0.16, 0.33, B.map((q) => q * v)); if (!bois) m.b(0, -0.25, 0, LARGE * 2 - 0.1, 0.36, 0.38, F); m.pop(); } for (const s of [-1, 1]) for (let d = d0, i = 0; d <= d1; d += 11, i++) { const p = pt(k, d, s * (LARGE + 0.08)), q = pt(k, Math.min(d1, d + 11), s * (LARGE + 0.08)), l = Math.hypot(q.x - p.x, q.z - p.z); m.push().t(p.x, p.y, p.z).b(0, -0.6, 0, 0.2, 2.1, 0.2, F).b(0, 0.5, 0, 0.28, 0.12, 0.28, OR.map((v) => v * 0.8)).pop(); if (l > 0.1) m.push().t((p.x + q.x) / 2, (p.y + q.y) / 2 + 0.36, (p.z + q.z) / 2).ry(p.dir).f(BOITE, 0.1, bois ? 0.09 : 0.24, l, B).pop(); } };
  pont(0, true); pont(1, false); pont(2, true);
  // passages de Ranulf : passerelles de planches entre deux voies
  const passages = champ.gates.map(([A, B]) => { const a = pt(...A), b = pt(...B), l = Math.hypot(b.x - a.x, b.z - a.z), dir = Math.atan2(b.x - a.x, b.z - a.z), n = Math.round(l / 0.42); for (let i = 3; i <= n - 3; i++) { const f = i / n, y = Math.max(lerp(a.y, b.y, f) + 0.12, h(lerp(a.x, b.x, f), lerp(a.z, b.z, f)) + 0.08); m.push().t(lerp(a.x, b.x, f), y, lerp(a.z, b.z, f)).ry(dir).rz(al() * 0.06 - 0.03).f(BOITE, 0.95, 0.09, 0.34, rgb('#b07a42').map((v) => v * (0.85 + al() * 0.3))); if (i % 4 === 0) for (const s of [-1, 1]) m.b(s * 0.5, 0.12, 0, 0.1, 0.5, 0.1, rgb('#5b3a25')); m.pop(); } return [a, b]; });
  // cascade et falaise au nord
  { const z = -13.2, x = riviereX(z); for (let i = 0; i < 9; i++) { const s = i < 4 ? -1 : 1, k = i % 4; m.push().t(x + s * (2.7 + k * 1.25 + al() * 0.4), 1.2 + al(), z - 0.5 - k * 0.3).rz(al() * 0.16 - 0.08).ry(al()).f(BOITE, 1.5, 4.6 - k * 0.6 + al(), 1.6, k % 2 ? C.roc : C.roc2).pop(); } m.b(x, 1.4, z - 1.1, 4.6, 4.2, 1.2, C.roc2); }
  // guetteur de pierre entre la Crête et la Chaussée
  { const [x, z] = monde(124, 172), y = h(x, z) - 0.1, S = rgb('#a69e90'), S2 = rgb('#7b7570'); m.push().t(x, y, z).ry(0.5).s(1.12); m.b(0, 0.25, 0, 2.6, 0.5, 2.2, S2); m.b(0, 0.6, 0, 2.1, 0.3, 1.8, S); m.b(0, 1.6, 0, 1.3, 1.8, 0.95, S); m.b(0, 1.3, 0.5, 0.9, 1.1, 0.2, S2); for (const s of [-1, 1]) m.push().t(s * 0.9, 1.7, 0).rz(-s * 0.12).b(0, 0, 0, 0.45, 1.5, 0.6, S2).b(0, 0.85, 0, 0.6, 0.35, 0.75, S).pop(); m.b(0, 2.95, 0.02, 0.85, 0.85, 0.8, S); m.b(0, 3.4, 0, 1.05, 0.18, 0.95, S2); m.b(0, 2.98, 0.42, 0.62, 0.14, 0.05, rgb('#7affe8'), 1); m.k(0, 3.75, 0, 0.5, 0.6, 0.5, S); m.push().t(0.2, 2.2, 0.5).rz(0.4).f(BOITE, 0.7, 0.1, 0.12, rgb('#7fa04a')).pop(); m.pop(); for (const [a, b, l] of [[96, 196, 1.5], [152, 150, 2.4], [156, 192, 0.9], [104, 146, 2.1]]) { const [u, v] = monde(a, b); m.push().t(u, h(u, v), v).c(0, 0.15, 0, 0.95, 0.35, 0.95, S2).c(0, l * 0.5, 0, 0.6, l, 0.6, S).c(0, l, 0, 0.85, 0.22, 0.85, S2).pop(); } }
  // source de cristal entre la Chaussée et les Racines
  const [cx, cz] = monde(266, 318), cy = h(cx, cz); { m.push().t(cx, cy, cz).c(0, 0.02, 0, 3, 0.24, 2.6, rgb('#6f7a80')).c(0, 0.13, 0, 2.6, 0.08, 2.2, rgb('#4fe6d4'), 0.75); for (let i = 0; i < 9; i++) { const a = i * 0.7, r = i < 5 ? 0.45 : 1.25, l = i < 5 ? 1.5 + al() * 0.9 : 0.7 + al() * 0.5; m.push().ry(a).t(0, l * 0.4, r).rx(0.18 + r * 0.16).f(CONE, 0.34, l, 0.34, rgb(i % 2 ? '#7ffbea' : '#48c8e8'), 0.6).pop(); } m.pop(); }
  // racines géantes et champignons, côté sud
  for (const [a, b, s, o] of [[372, 372, 1.25, 0.4], [268, 392, 0.8, 2.2], [382, 262, 1.1, -0.4], [296, 160, 0.95, 1.4], [386, 150, 1, 0]]) { const [x, z] = monde(a, b); if (dist(x, z) < 1.7) continue; m.push().t(x, h(x, z), z).ry(o).s(s); for (let i = 0; i < 7; i++) { const f = i / 6 * Math.PI; m.push().t(Math.cos(f) * 1.5, Math.sin(f) * 1.25, 0).rz(f + Math.PI / 2).f(BOITE, 0.42 - Math.sin(f) * 0.08, 0.95, 0.46, rgb('#7a4d30').map((v) => v * (0.85 + (i % 2) * 0.2))).pop(); } m.o(0, 1.45, 0, 1.4, 0.4, 0.9, rgb('#6da043')); m.pop(); }
  for (let n = 0; n < 90; n++) { const p = pt(2, 40 + al() * (champ.distances[2] - 80), (al() < 0.5 ? -1 : 1) * (1.6 + al() * 1.1)); if (Math.abs(p.x - riviereX(p.z)) < 2.4) continue; const c = rgb(choix(['#ff8a4a', '#6affd8', '#ffd45a'])), s = 0.5 + al() * 0.7; m.push().t(p.x, h(p.x, p.z), p.z).s(s).c(0, 0.2, 0, 0.14, 0.4, 0.14, rgb('#efe3cc')).o(0, 0.43, 0, 0.58, 0.32, 0.58, c, 0.55).pop(); }
  // camp des Maraudeurs et camp allié
  const tente = (x, z, r, c, s = 1) => { m.push().t(x, h(x, z), z).ry(r).s(s); for (const k of [-1, 1]) m.push().t(k * 0.5, 0.62, 0).rz(k * 0.72).f(BOITE, 0.1, 1.7, 1.9, c).pop(); m.b(0, 0.45, 0.8, 0.7, 0.9, 0.06, rgb('#2c2028')); m.b(0, 1.28, 0, 0.12, 0.12, 2.2, rgb('#6b4527')); m.pop(); };
  tente(17.6, -5.2, 2.3, rgb('#b23a2c'), 1.3); tente(18.4, 4.9, 0.9, rgb('#8f2f2a'), 1.2); tente(20.6, 0.4, 1.6, rgb('#c5482f'), 1.5); tente(-17.8, -5, 0.9, rgb('#3a76b8'), 1.25); tente(-18.2, 4.6, 2.2, rgb('#2f5f9c'), 1.25); tente(-20.4, 0.3, 1.6, rgb('#4a8ccb'), 1.4);
  for (let i = 0; i < 26; i++) { const a = -1.45 + i / 25 * 2.9, x = 15.6 + Math.cos(a) * 8, z = Math.sin(a) * 9; m.push().t(x, h(x, z) + 0.75, z).ry(-a).rz(-0.18).c(0, 0, 0, 0.32, 2 + al() * 0.5, 0.32, rgb('#6e452c')).k(0, 1.3, 0, 0.34, 0.6, 0.34, rgb('#e6cfa0')).pop(); }
  for (let i = 0; i < 18; i++) { const a = Math.PI - 1.3 + i / 17 * 2.6, x = -15.6 + Math.cos(a) * 8, z = Math.sin(a) * 9; m.push().t(x, h(x, z) + 0.4, z).ry(-a).b(0, 0, 0, 0.7, 0.9, 1.15, rgb('#a9a196').map((v) => v * (0.85 + al() * 0.25))).b(0, 0.55, i % 2 ? 0.3 : -0.3, 0.72, 0.35, 0.4, rgb('#8d867c')).pop(); }
  const feux = [[12.8, -3.2, 1], [12.9, 3.4, 1], [18.2, -2.6, 1.3], [-12.8, -3.2, 0.9], [-12.9, 3.4, 0.9]].map(([x, z, s]) => ({ x, z, s, y: h(x, z) })); for (const f of feux) m.push().t(f.x, f.y, f.z).c(0, 0.35, 0, 0.16, 0.8, 0.16, rgb('#4a3a38')).c(0, 0.8, 0, 0.62 * f.s, 0.24, 0.62 * f.s, rgb('#5d5462')).pop();
  for (const [x, z] of [[14, -5.4], [13.6, 5.5]]) m.push().t(x, h(x, z), z).b(0, 0.8, 0, 0.12, 1.7, 0.12, rgb('#5b3a25')).o(0, 1.8, 0, 0.5, 0.5, 0.45, rgb('#efe7cc')).b(-0.13, 1.8, 0.22, 0.13, 0.13, 0.05, ROUGE, 0.8).b(0.13, 1.8, 0.22, 0.13, 0.13, 0.05, ROUGE, 0.8).pop();
  const bannieres = [[0, 60, -1.75, 0], [2, 60, 1.75, 0], [0, champ.distances[0] - 58, -1.75, 1], [2, champ.distances[2] - 58, 1.75, 1], [1, champ.distances[1] - 60, 1.8, 1]].map(([k, d, c, camp]) => { const p = pt(k, d, c); return { x: p.x, z: p.z, y: h(p.x, p.z), camp }; });
  const relais = [0, 1, 2].map((k) => { const c = k===0 ? 1 : -1, p = pt(k, champ.relays[k], c * (k===1?2.35:2.15)), q = pt(k, champ.relays[k]); return { x: p.x, z: p.z, y: k===1?q.y:h(p.x, p.z), rx: q.x, rz: q.z, ry: q.y, dir: q.dir }; });
  // Keep silhouettes clear of the capture rings and the walkable path.
  const sanctuaires=relais.map(({x,z,rx,rz})=>{
    x+=(x-rx)*.42;z+=(z-rz)*.42;
    return {x,y:h(x,z),z}
  });
  return { sanctuaires,terrain: new Float32Array(T), decor: lot, h, pt, voies, riviereX, passages, feux, bannieres, relais, source: { x: cx, y: cy, z: cz }, champ };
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
  const cv = document.createElement('canvas'), sur = document.createElement('canvas'); cv.id = 'battle'; sur.className = 'surcouche'; const G = creerGL(cv); if (!G) return null; const cx = sur.getContext('2d'), M = construire(champ,G.soft), lot = new Lot(), m = new Pile(lot); G.terrain(M.terrain); G.decor(M.decor);
  let W = 1, Hh = 1, ratio = 1, iw = 1, ih = 1, qualite = G.soft?370:700, vp = null, oeil = [0, 9, 9], lent = 0, rapide = 0, cam = null, melange = 0, cale = '', tactique = null, portraits = {};
  const V = { trois: true, zoom: 1, pan: 0, ips: 60, anim: new Map(), fx: [], txt: [], morts: [], traits: [], choc: [0, 0], cumul: [0, 0], secousse: 0, t: 0, finale: null, signes: [], ombres: [], leger: false, scelle: false, etat: null, marge: { h: 50, b: 130 }, perdu: false };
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
    if (V.finale) { const g = V.finale.camp, x = g ? 16.4 : -16.4, a = V.finale.t * 0.16 + (g ? 0.35 : -0.35), q = doux(V.finale.t / 0.9), e = [x - Math.sin(a) * 9 * (g ? 1 : -1), 6.4, 12.5], f = [x, 2.2, 0]; but = { e: but.e.map((v, i) => lerp(v, e[i], q)), c: but.c.map((v, i) => lerp(v, f[i], q)), fov: lerp(but.fov, 0.66, q) }; }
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
  const trait = (de, vers, c, d, arrivee, gros = 0.24, arc = 0.6) => V.traits.push({ de: [de.x, de.y + 1.7, de.z], vers, c, t: 0, d, arrivee, gros, arc });
  /** Un coup vient de porter dans le moteur : on montre l'arme arriver, puis l'impact. */
  function impact(v, n, u, coup) {
    const loin = u && DISTANCE[u.id] && u.id, b = u?.uid && V.anim.get(u.uid); if (b && !(b.q && b.q.t < b.q.d * b.q.i + 0.12)) geste(b, suivant(b), 0.46, 0.16);
    const dx = v.x - (u ? lieu(u).x : v.x), dz = v.z - (u ? lieu(u).z : v.z), l = Math.hypot(dx, dz) || 1, haut = v.uid ? corps(v) : v.y + 2.2;
    const porte = () => { coup(); signe(n >= 28 || b?.crit > V.t ? 'fort' : 'frappe', v.x - dx / l * 0.7, haut, v.z - dz / l * 0.7, v.uid || -1, 0.17, n >= 28 || b?.crit > V.t ? 1 : 0); V.bruit(FEU.includes(loin) ? 'eclat' : n > 18 ? 'fort' : loin ? 'tir' : 'coup'); etinc(v.x - dx / l * 0.4, haut, v.z - dz / l * 0.4, loin ? couleurAccent(u.id) : rgb('#fff0c8'), n > 18 ? 12 : 7, n > 18 ? 6 : 4.2); if (FEU.includes(loin)) { onde(v.x, v.y + 0.1, v.z, 3.1, rgb('#ff9a3a'), 0.38); etinc(v.x, v.y + 0.6, v.z, rgb('#ff8a30'), 16, 6, 1, 0.24); fumee(v.x, v.y + 0.5, v.z, rgb('#5a4a4a'), 4, 0.6); V.secousse = Math.max(V.secousse, 0.2); } if (v.uid && b) { const c = Math.cos(v.dir), s = Math.sin(v.dir); v.choc = { x: (dx * c - dz * s) / l, z: (dx * s + dz * c) / l, f: Math.min(0.6, 0.2 + n * 0.012), t: 0 }; v.flash = V.leger ? 0.4 : 1; v.gel = 0.05; v.rx = dx / l * 0.28; v.rz = dz / l * 0.28; } };
    if (loin && b) { const d = Math.min(0.24, 0.07 + l * 0.016); trait(b, [v.x, haut - 0.2, v.z], couleurAccent(loin), d, porte, FEU.includes(loin) ? 0.36 : 0.22, FEU.includes(loin) ? 1.6 : 0.35); } else { if (b) { b.gel = Math.max(b.gel, 0.045); V.fx.push({ k: 'arc', a: b, r: b.hero ? 2.5 : 2.1, c: b.red ? rgb('#ff9a6a') : b.hero ? OR : couleurAccent(b.id), t: 0, d: 0.24, s: b.n % 2 ? 1 : -1 }); } porte(); }
  }
  V.fxAdd = (type, u, n, w) => {
    const p = lieu(u), a = u.uid ? p : null;
    switch (type) {
      case 'deploy': { a.nait = 0.001; const c = BLEU; plus(0.24, () => { onde(p.x, p.y + 0.1, p.z, 3.4, c, 0.5); fumee(p.x, p.y + 0.2, p.z, rgb('#d9c7a0'), 9, 0.55); etinc(p.x, p.y + 0.3, p.z, c, 12, 5); V.secousse = Math.max(V.secousse, u.hero ? 0.42 : 0.24); }); break; }
      case 'spawn': a.nait = 0.4; onde(p.x, p.y + 0.1, p.z, 3.6, ROUGE, 0.6); fumee(p.x, p.y + 0.2, p.z, rgb('#7a3a34'), 7, 0.6); break;
      case 'hit': impact(p, n || 0, w, () => { if (n >= 1) {
        const side=u.red?1:-1;
        const crit=w&&V.anim.get(w.uid)?.crit>V.t;if(crit)V.anim.get(w.uid).crit=0;
        texte(p.x,a?tete(a)-.5:p.y+2.8,p.z,(u.red?'':'−')+Math.round(n)+(crit?' !':''),crit?'#ffc23a':u.red?'#ffed9b':'#ff9282',crit?1.65:n>=28?1.4:1);
        const q=V.txt[V.txt.length-1];q.side=side;
      } }); break;
      case 'seal': onde(16.4,1,0,5,rgb('#cc96ff'),.45);signe('sceau',15.4,3.4,0,-2,.6,1);break;
      case 'base': { const i = u.red ? 1 : 0, T = { x: i ? 15.4 : -15.4, y: 0.6, z: p.z * 0.35 }; impact(T, n, w, () => { V.choc[i] = 1; V.cumul[i] += n; V.secousse = Math.max(V.secousse, i ? 0.16 : 0.3); etinc(T.x, 2.2, T.z, rgb(i ? '#c87a54' : '#a99c88'), 6, 4.5, 0, 0.26); etinc(T.x, 2.6, T.z, CAMPS[i], 5, 5); }); break; }
      case 'heal': { const b = w && V.anim.get(w.uid); if (b) { geste(b, 'leve', 0.6, 0.3); trait(b, [p.x, p.y + 1.4, p.z], rgb('#8dffa0'), 0.2, () => {}, 0.18, 1.2); } onde(p.x, p.y + 0.15, p.z, 3.2, rgb('#7dff9a'), 0.5); etinc(p.x, p.y + 0.4, p.z, rgb('#8dffa0'), 8, 2.4, 1, 0.16, 0.7); if (a) signe('soin', p.x, corps(a), p.z, u.uid, 0.7); texte(p.x, a ? tete(a) + 0.5 : p.y + 2.8, p.z, '+' + Math.round(n), '#8dffa0', 1.15); break; }
      case 'wind': { // la provocation ne se montre que si elle détourne vraiment le coup d'une autre cible
        const E = V.etat, v = E && E.s.troops.find((o) => o.uid === u.target), b = v && V.anim.get(v.uid); if (b && (v.taunt > 0 || E.run.active[v.id]?.taunt) && E.s.troops.some((o) => !o.red && o !== v && o.hp > 0 && o.k === u.k && Math.abs(o.pos - u.pos) <= u.reach)) signe('defi', b.x, tete(b) + 0.9, b.z, v.uid, 0.6);
        geste(a, a.id === 'brute' ? 'ecrase' : DISTANCE[a.id] || 'taille', u.total / 0.6, 0.6); break; }
      case 'swing': geste(a, suivant(a), 0.42, 0.33); plus(0.14, () => V.fx.push({ k: 'arc', a, r: 2.6, c: OR, t: 0, d: 0.2, s: a.n % 2 ? 1 : -1 })); break;
      case 'miss': texte(p.x, p.y + 2.7, p.z, 'dans le vide', '#cfd8e6', 0.8); break;
      case 'CRIT': a.crit = V.t + .5; V.secousse = Math.max(V.secousse, 0.2); break;
      case 'death': { V.morts.push({ a: { ...a }, t: 0, vx: (u.red ? 1 : -1) * 2.6, vz: (Math.random() - 0.5) * 2 }); V.anim.delete(u.uid); onde(p.x, p.y + 0.1, p.z, 2.8, u.red ? OR : BLEU, 0.4); etinc(p.x, p.y + 1, p.z, CAMPS[u.red ? 1 : 0], 14, 6); if (u.id === 'brute' || u.hero) V.secousse = Math.max(V.secousse, 0.42); break; }
      case 'PARADE': signe('parade', p.x, corps(a) + 0.3, p.z, u.uid, 0.55, 1); texte(p.x, p.y + 0.3, p.z, 'PARADE', '#ffd45a', 1.6); V.fx.push({ k: 'eclair', x: p.x, y: p.y + 1.4, z: p.z, t: 0, d: 0.3 }); etinc(p.x, p.y + 1.4, p.z, OR, 28, 9); V.secousse = Math.max(V.secousse, 0.5); break;
      case 'GARDE': signe('garde', p.x, corps(a), p.z, u.uid, 0.5, 1); onde(p.x, p.y + 1, p.z, 2, rgb('#9ad4ff'), 0.25); etinc(p.x, p.y + 1.2, p.z, BLANC, 6, 3); break; case 'MISS': texte(p.x, p.y + 3, p.z, 'ÉVITÉ', '#bfe9ff', 1.3); break;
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
    for (const i of [0, 1]) { const f = s.hp[i] / (i ? run.enemyTotemHp : 260), ch = V.finale?.camp === i ? doux(V.finale.t / 1.1) : 0; m.push().t(i ? 16.4 : -16.4, 0.5, 0); totem(m, i, f, t, V.choc[i], ch); m.pop(); if (f < 0.5 && Math.random() < 0.09) fumee((i ? 16.4 : -16.4), 2.4, 0, rgb('#4a4048'), 1, 0.7); }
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
    { const z = -12.6, x = M.riviereX(z); m.b(x, 1.5, z - 0.34, 3.1, 3.7, 0.1, rgb('#3f9fbe'), 0.3); for (let i = 0; i < 14; i++) { const q = (t * 0.95 + i * 0.37) % 1, u = (i % 7 - 3) * 0.45; m.push().t(x + u, 3 - q * q * 3.3, z - 0.22 + q * 0.7).f(BOITE, 0.2, 0.6 + 0.6 * q, 0.1, i % 3 ? rgb('#7fd6e2') : rgb('#d2f6f6'), 0.45).pop(); } for (const e of [-1, 0, 1]) m.o(x + e * 1.1, -0.3 + Math.sin(t * 5 + e) * 0.08, z + 0.8, 1.3, 0.5, 0.9, rgb('#e8fffb'), 0.6); }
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
    taille(); V.t += dt; const t = V.t; V.etat = { s, run }; V.ombres.length = 0; if (!(V.releve > t)) { V.releve = t + 1; V.leger = !!window.M1_UI?.leger?.(); } const bat = (v) => V.leger ? 0 : Math.sin(t * v); lot.vider(); m.flash = m.fantome = 0; V.secousse = Math.max(0, V.secousse - dt * 1.7); V.choc = V.choc.map((x) => Math.max(0, x - dt * 5)); if (V.finale) V.finale.t += dt;
    const h = s.troops.find((u) => u.hero && u.hp > 0), pris = s.control && h && !V.finale; decorVivant(s, t, run);
    // voies : aperçu du déploiement, menaces annoncées, passages
    const cible = (k) => { const d = choix === 4 ? 14 : s.captured[k] ? champ.behind(k) : 22; return d; }, cout = choix != null && choix < 4 ? run.active[s.deck[choix]].cost : 0, pret = s.mana >= cout;
    if (choix != null && !s.control) for (let k = 0; k < 3; k++) { const on = vise === k, d = cible(k), p = M.pt(k, d), c = !pret ? rgb('#ff9a6a') : on ? OR : BLEU; if(on)voieSol(k,d+120,d+177,c,.7,1.1,15,26); m.push().t(p.x, p.y + 0.12, p.z).f(ANNEAU, on ? 3.2 : 2.6 + Math.sin(t * 5) * 0.14, 1, on ? 3.2 : 2.6 + Math.sin(t * 5) * 0.14, c, 1).pop(); if (on) { const id = choix === 4 ? run.leader : s.deck[choix]; m.push().t(p.x, p.y + 0.15 + Math.abs(Math.sin(t * 3)) * 0.12, p.z).ry(p.dir).s(fig()); m.fantome = pret ? 0.45 : 0.15; dessinerFigurine(m, id, { t, marche: 0, va: 0 }, { camp: 0, plat: true }); m.fantome = 0; m.pop(); } }
    if (V.attente && !s.control) { const p = M.pt(V.attente.k, cible(V.attente.k)); m.push().t(p.x, p.y + 0.1, p.z).f(ANNEAU, 2.8, 1, 2.8, OR, 0.6).ry(p.dir).s(fig()); m.fantome = 0.2 + 0.15 * Math.sin(t * 5); dessinerFigurine(m, V.attente.id, { t, marche: 0, va: 0 }, { camp: 0, plat: true }); m.fantome = 0; m.pop(); }
    for (const w of prochaines(s, run)) if (w.dans < 4) voieSol(w.lane, champ.distances[w.lane] - 120, champ.distances[w.lane] - 24, ROUGE.map((v) => v * (0.8 + 0.2 * bat(6))), 0.85, 1.25, 15, -20);
    if (pris) for (const [a, b] of M.passages) for (const p of [a, b]) m.push().t(p.x, p.y + 0.12, p.z).f(ANNEAU, 2 + Math.sin(t * 4) * 0.15, 1, 2, OR, 1).pop();
    // figurines
    const vus = new Set(), L = s.troops.filter((u) => u.hp > 0); for (const u of L) {
      vus.add(u.uid); const a = A(u), voisins = L.filter((o) => o !== u && o.k === u.k && o.red === u.red && Math.abs(o.pos - u.pos) < 17); const but = voisins.length ? (voisins.filter((o) => o.uid < u.uid).length % 2 ? -0.62 : 0.62) : 0; a.cote = lerp(a.cote, u.hero && pris ? 0 : but, Math.min(1, dt * 5)); a.gel = Math.max(0, a.gel - dt); a.flash = Math.max(0, a.flash - dt * 7);
      const colle = L.reduce((g, o) => o.red !== u.red && o.k === u.k && Math.abs(o.pos - u.pos) < Math.abs(g) ? (o.pos - u.pos) || 0.01 : g, 99), ecart = fig() * lerp(12, 6, melange); // deux adversaires au contact restent lisibles, sans toucher au moteur
      const p = M.pt(u.k, u.pos + (Math.abs(colle) < ecart ? (ecart - Math.abs(colle)) / 2 * (u.red ? 1 : -1) : 0), a.cote), saute = Math.hypot(p.x - a.x, p.z - a.z) > 3.5, q = saute ? Math.min(1, dt * 10) : Math.min(1, dt * 18), E = a.esq, es = E && 1 - (1 - borne(E.t / E.d)) ** 3, nx = E ? lerp(E.x, p.x, es) : lerp(a.x, p.x, q), nz = E ? lerp(E.z, p.z, es) : lerp(a.z, p.z, q), v = Math.hypot(nx - a.x, nz - a.z) / Math.max(dt, 0.001); a.x = nx; a.z = nz; a.y = lerp(a.y, p.y, q); a.route = p.dir; a.va = lerp(a.va, borne(v / 1.1), Math.min(1, dt * 9)); a.ph += Math.min(v, 7) * dt * 3.3;
      let regard = p.dir + (u.red ? Math.PI : 0); const ennemi = L.filter((o) => o.red !== u.red && o.k === u.k && Math.abs(o.pos - u.pos) <= u.reach + 6).sort((x, y) => Math.abs(x.pos - u.pos) - Math.abs(y.pos - u.pos))[0], bout = u.red ? u.pos <= u.reach + 4 : champ.distances[u.k] - u.pos <= u.reach + 4;
      if (ennemi) { const e = V.anim.get(ennemi.uid); if (e) regard = Math.atan2(e.x - a.x, e.z - a.z); } else if (bout) regard = Math.atan2((u.red ? -16.4 : 16.4) - a.x, -a.z); a.dir = angle(a.dir, regard, Math.min(1, dt * 11));
      if (!u.red && !a.q && u.cd > 0 && u.cd < 0.17 && (ennemi || bout) && !(run.active[u.id]?.heal) && !(u.hero && pris)) geste(a, suivant(a), 0.5, 0.34); // l'élan part avant le coup pour tomber juste
      if (a.q && !a.gel) { a.q.t += dt; if (a.q.t >= a.q.d) a.q = null; } if (u.stun > 0) a.q = null; if (a.choc) { a.choc.t += dt * 5; if (a.choc.t >= 1) a.choc = null; } if (a.esq) { a.esq.t += dt; if (a.esq.t > a.esq.d) a.esq = null; } if (a.nait && a.nait < 1) a.nait = Math.min(1, a.nait + dt * 3.6); a.rx = (a.rx || 0) * Math.max(0, 1 - dt * 14); a.rz = (a.rz || 0) * Math.max(0, 1 - dt * 14); etats(a, u); a.pv = u.hp / u.max; a.trace = Math.max(a.pv, a.trace - dt * 0.6);
      const n = a.nait || 1, chute = (1 - Math.min(1, n * 1.35)) ** 2 * 6, tasse = n < 1 && n > 0.74 ? 1 - Math.sin((n - 0.74) / 0.26 * Math.PI) * 0.28 : 1, e = lerp(fig(), 1.12, melange); m.push().t(a.x + a.rx, a.y + chute, a.z + a.rz).ry(a.dir).s(e * (2 - tasse), e * tasse, e * (2 - tasse)); m.flash = a.flash * 0.75;
      ombre(a, u, e, chute);
      dessinerFigurine(m, u.id, { t: t + u.uid, marche: a.ph, va: a.va, q: a.q ? { g: a.q.g, f: a.q.t / a.q.d, i: a.q.i } : null, choc: a.choc ? { x: a.choc.x, z: a.choc.z, f: a.choc.f * Math.sin(Math.min(1, a.choc.t * 1.5) * Math.PI) } : null, garde: !!u.block, sonne: u.stun > 0, roule: a.esq ? a.esq.t / a.esq.d : 0, ra: -1 }, { camp: u.red ? 1 : 0, g: u.uid, drap: true }); m.flash = 0; const H = hauteurFigurine(u.id);
      if (u.stun > 0) for (let i = 0; i < 3; i++) m.push().t(0, H + 0.25, 0).ry(t * 5 + i * 2.09).t(0, 0, 0.45).f(BOITE, 0.15, 0.15, 0.15, OR, 1).pop(); if (u.venom > 0 && Math.random() < 0.14) etinc(a.x, a.y + 1, a.z, rgb('#8ae04a'), 1, 1.2); if (u.slow > 0) m.push().t(0, 0.14, 0).f(ANNEAU, 1.7, 1, 1.7, rgb('#8fd0ff'), 1).pop();
      if (u.taunt > 0) m.push().t(0, 0.2, 0).f(ANNEAU, 1.9 + bat(5) * 0.08, 1, 1.9, rgb('#ff7a3a'), 1).pop(); if (u.tether > 0) for (let i = 0; i < 4; i++) m.push().ry(t * 1.6 + i * 1.571).t(0, H * 0.5, 0.85).f(BOITE, 0.3, 0.42, 0.05, OR, 0.8).pop(); if (u.hero && u.riposte > 0) for (let i = 0; i < 5; i++) m.push().ry(-t * 5 + i * 1.256).t(0, 0.4 + i * 0.22, 0.7).f(BOITE, 0.12, 0.3, 0.12, OR, 1).pop(); m.pop();
      if (u.hero) m.push().t(a.x, a.y + 0.14, a.z).ry(t * 0.7).f(ANNEAU, lerp(3.7, 2.1, melange), 1, lerp(3.7, 2.1, melange), OR, lerp(0.9, 0.5, melange)).pop();
      if (u.wind > 0) { const f = 1 - u.wind / u.total, o = L.find((x) => x.uid === u.target), b = o && V.anim.get(o.uid), bx = b ? b.x : -15.4, bz = b ? b.z : a.z, by = b ? b.y : 0.6, l = Math.hypot(bx - a.x, bz - a.z), dir = Math.atan2(bx - a.x, bz - a.z), tard = u.wind < 0.24, c = tard ? rgb('#fff08a') : rgb('#ff3a2a'); m.push().t(a.x, a.y + 0.13, a.z).ry(dir); m.b(0, 0, l * 0.5, 0.95, 0.03, l, rgb('#8a1c18'), 0.55); m.b(0, 0.03, l * f * 0.5, 0.95, 0.04, Math.max(0.05, l * f), c, 1); m.pop(); m.push().t(bx, by + 0.15, bz).f(ANNEAU, 3 - f * 1.2, 1, 3 - f * 1.2, c, 1).pop(); }
    }
    for (const k of V.anim.keys()) if (!vus.has(k)) V.anim.delete(k);
    V.morts = V.morts.filter((q) => { q.t += dt * 1.55; if (q.t > 1) { fumee(q.a.x, q.a.y + 0.3, q.a.z, rgb('#cfc4b8'), 5, 0.5); return false; } q.a.x += q.vx * dt * (1 - q.t); q.a.z += q.vz * dt * (1 - q.t); m.push().t(q.a.x, q.a.y + Math.sin(Math.min(1, q.t * 2) * Math.PI) * 0.8 - Math.max(0, q.t - 0.7) * 1.6, q.a.z).ry(q.a.dir).s(lerp(fig(), 1.12, melange)); m.flash = Math.max(0, 0.7 - q.t * 3); dessinerFigurine(m, q.a.id, { t, marche: 0, va: 0, chute: q.t }, { camp: q.a.red ? 1 : 0, socle: false, drap: true }); m.flash = 0; m.pop(); return true; });
    V.traits = V.traits.filter((q) => { q.t += dt; const f = q.t / q.d; if (f >= 1) { q.arrivee(); return false; } const p = q.de.map((v, i) => lerp(v, q.vers[i], f)); p[1] += Math.sin(f * Math.PI) * q.arc; m.push().t(...p).ry(Math.atan2(q.vers[0] - q.de[0], q.vers[2] - q.de[2])).f(BOULE, q.gros * 1.5, q.gros * 1.5, q.gros * 2.4, q.c, 1).t(0, 0, -q.gros * 2).f(BOULE, q.gros, q.gros, q.gros * 3, q.c, 0.9).pop(); return true; });
    V.fx = V.fx.filter((q) => {
      q.t += dt; const f = q.t / q.d; if (f >= 1) { if (q.k === 'x') q.f(); return false; }
      if (q.k === 'p') { q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.vy -= q.g * dt; if (q.g > 0) { const y = M.h(q.x, q.z); if (q.y < y + 0.05) { q.y = y + 0.05; q.vy *= -0.4; q.vx *= 0.7; q.vz *= 0.7; } } const s = q.s * (q.b ? 0.5 + f * 0.9 : 1 - f) * (q.b && f > 0.6 ? (1 - f) / 0.4 : 1); m.push().t(q.x, q.y, q.z).ry(q.t * 8).f(q.b ? BOULE : BOITE, s, s, s, q.c, q.e).pop(); }
      else if (q.k === 'o') { const r = q.r * (0.25 + 0.75 * (1 - (1 - f) ** 3)); for (let i = 0; i < 3; i++) m.push().t(q.x, q.y + i * 0.04, q.z).f(ANNEAU, r * (1 - i * 0.1), 1, r * (1 - i * 0.1), q.c.map((v) => v * (1 - f * 0.6)), 1).pop(); }
      else if (q.k === 'arc') { const g = lerp(1.3, 1, melange); m.push().t(q.a.x, q.a.y + lerp(1.9, 1.15, melange), q.a.z).ry(q.a.dir).s(g); for (let i = 0; i < 12; i++) { const k = i / 11; if (k > f * 2.4 || k < f * 2.4 - 1.4) continue; const l = (1 - f) * (0.4 + 0.6 * k); m.push().ry(q.s * (1.15 - 2.3 * k)).t(0, 0, q.r * 0.85).f(BOITE, 0.46, 0.1, 0.74 * l, q.c, 1).t(0, 0.06, 0.2 * l).f(BOITE, 0.46, 0.06, 0.26 * l, BLANC, 1).pop(); } m.pop(); }
      else if (q.k === 'eclair') for (let i = 0; i < 6; i++) m.push().t(q.x, q.y, q.z).ry(i * 1.3).rz(i * 1.05 + 0.3).f(BOITE, 0.1 * (1 - f), 5 * (0.3 + f), 0.1 * (1 - f), OR, 1).pop();
      else if (q.k === 'corde') { const { a, b } = q, dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz); m.push().t(a.x + dx / 2, a.y + 1.3, a.z + dz / 2).ry(Math.atan2(dx, dz)).f(BOITE, 0.08, 0.08, l, rgb('#f0d08a'), 0.7).pop(); } return true;
    });
    const a0 = pris ? V.anim.get(h.uid) : null, C = viser(s, a0, dt), q = melange, pc = pris && a0 ? [a0.x, 0, a0.z] : [0, 0, 0];
    G.rendre({ lot, vp, ombres: V.ombres, relais:M.sanctuaires, fixe: !q&&!V.finale, rapide:qualite<600, choc:V.chocEcran, libre: doux(q)* (paysage()?6.1:9.1), oeil: C.e, near: 0.5, far: 200, amb: AMB, w: iw, h: ih, ombre: { centre: [pc[0] * q, pc[2] * q], demi: lerp(24, 13, q) }, t, tension: s.hp[0] < 78 ? 0.6 : 0, brumeDist: q > 0.5 ? [24, 58] : [tactique.D + 12, tactique.D + 46] });
    surcouche(s, run, dt, choix, vise, pris);
    // définition adaptative : on mesure, on ne promet pas
    V.ips = 1 / lerp(1/V.ips, Math.max(dt, 0.004), 0.05); if (V.t > 2) { lent = V.ips < 40 ? lent + dt : 0; rapide = V.ips > 57 ? rapide + dt : 0; const plancher=G.soft?288:330;
      if(lent>1.5&&qualite>plancher){qualite=Math.max(plancher,Math.round(qualite*.8));definir();lent=0;V.ips=50}
      else if(rapide>7&&qualite<(G.soft?370:700)){qualite=Math.min(G.soft?370:700,Math.round(qualite*1.12));definir();rapide=0} }
  }
  const prochaines = (s, run) => { const w0 = run.waves[s.wave]; return w0 ? run.waves.slice(s.wave, s.wave + 3).filter((w) => w.at === w0.at).map((w) => ({ lane: w.lane, type: w.type, dans: Math.max(0, options.quand(w, s) - s.time) })) : []; };

  // ---------- surcouche : vies, chiffres, repères ----------
  function mot(s, x, y, g, c, fond) { cx.font = `800 ${g}px "Alegreya Sans",system-ui`; if (fond) { const w = cx.measureText(s).width + g * 0.9; cx.fillStyle = fond; cx.fillRect(Math.round(x - w / 2), Math.round(y - g * 0.92), Math.round(w), Math.round(g * 1.3)); } else { cx.lineWidth = Math.max(3, g * 0.24); cx.strokeStyle = '#160f1cee'; cx.strokeText(s, x, y); } cx.fillStyle = c; cx.fillText(s, x, y); }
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
    if (!pris || melange < 0.5) for (const i of [0, 1]) { const mx = i ? run.enemyTotemHp : 260, p = ecran(i ? 16.4 : -16.4, 6.6, 0); if (!p) continue; const f = s.hp[i] / mx; V.tt ||= [1, 1]; V.tt[i] = Math.max(f, V.tt[i] - dt * 0.35); const w = mini ? 66 : 104, x = borne(p[0], w / 2 + 6, W - w / 2 - 6), y = Math.max(V.marge.h + 8, p[1]); jauge(x, y, w, mini ? 7 : 10, f, V.tt[i], i ? '#ff5a48' : '#4fd0ff', 3); if (V.cumul[i] > 0.5) { V.cumulT = (V.cumulT || [0, 0]); V.cumulT[i] += dt; if (V.cumulT[i] > 0.3) { texte(i ? 15.6 : -15.6, 5.2, 1, '-' + Math.round(V.cumul[i]), i ? '#ffd45a' : '#ff7a6a', V.cumul[i] > 24 ? 1.7 : 1.3); V.cumul[i] = 0; V.cumulT[i] = 0; } } }
    const occupied=!pris&&choix==null&&s.active&&s.posts?.some(p=>p.side&&p.side!==p.owner)?[]:null;
    const barres = []; // les barres de deux adversaires au contact s'écartent au lieu de se recouvrir
    const rang = s.troops.map((u) => { const a = V.anim.get(u.uid); return a && !(pris && u.hero) && { u, a, p: ecran(a.x, a.y + (hauteurFigurine(u.id) + 0.35) * e, a.z) }; }).filter((q) => q && q.p).sort((x, y) => y.p[1] - x.p[1]);
    for (const { u, a, p } of rang) { const w = (u.hero ? 40 : u.id === 'brute' ? 44 : 30) * (mini ? 0.85 : 1), haut = u.hero || u.wind > 0 ? g0 + 9 : 9;
      p[1] = Math.max(V.marge.h + 4, p[1]); for (let n = 0; n < 3; n++) { const o = barres.find((b) => Math.abs(b.x - p[0]) < (b.w + w) / 2 + 5 && p[1] + 8 > b.y - b.h && p[1] - haut < b.y + 8); if (!o || p[1] - (o.y - o.h - 8) > 34) break; p[1] = o.y - o.h - 8; } barres.push({ x: p[0], y: p[1], w, h: haut - 9 });
      if(occupied){
        const foot=ecran(a.x,a.y,a.z);
        occupied.push({left:p[0]-w*.7,right:p[0]+w*.7,top:p[1]-(u.hero||u.wind?20:3),bottom:foot?foot[1]+5:p[1]+30})
      }
      jauge(p[0], p[1], w, u.hero || u.id === 'brute' ? 6 : 4.5, a.pv, a.trace, u.red ? '#ff5a48' : '#56d7ff');
      if (u.guardHP > 0) { cx.fillStyle = '#120d18e6'; cx.fillRect(Math.round(p[0] - w / 2) - 2, Math.round(p[1]) - 6, w + 4, 5); cx.fillStyle = '#d8f3ff'; cx.fillRect(Math.round(p[0] - w / 2), Math.round(p[1]) - 5, w * borne(u.guardHP / (a.reserve || u.guardHP)), 3); }
      { const S = window.M1_UI?.signe, px = mini ? 1.5 : 2, L = [u.red && s.guardianSeal && 'sceau', u.taunt > 0 && 'defi', u.hero && u.riposte > 0 && 'parade'].filter(Boolean); if (S) L.forEach((n, i) => S(cx, n, p[0] - w / 2 - 9 - i * 15, p[1] + 2, px)); }
      if (u.hero) mot('♛', p[0], p[1] - 5, g0, '#ffd45a'); if (u.wind > 0) mot('!', p[0], p[1] - 6, mini ? 18 : 24, u.wind < 0.24 ? '#fff08a' : '#ff5a48'); }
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
                mot(key+champ.names[k],borne(pos[0],44,W-44),pos[1],mini?12:15,tint,'#09172bea')
            }
          }
        }
      }
      if(!s.active&&choix==null)for(let k=0;k<3;k++){
        const p=M.pt(k,83),q=ecran(p.x,p.y+.4,p.z);
        if(q)mot(champ.names[k],borne(q[0],44,W-44),q[1],g0+1,'#fff1cf','#1a1426d9')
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
  V.fin = (camp) => { if (!V.finale) { cv.closest('#fight')?.classList.add('fini'); V.finale = { camp, t: 0 }; V.choc[camp] = 1; V.secousse = 1; const x = camp ? 16.4 : -16.4; for (let i = 0; i < 4; i++) plus(i * 0.16 + 0.01, () => { onde(x, 0.9, 0, 5 + i * 4, CAMPS[camp], 0.8); etinc(x, 2.6, 0, i % 2 ? OR : CAMPS[camp], 34, 11, 1, 0.3, 0.9); fumee(x, 1.4, 0, rgb('#6a5a58'), 10, 1.1); V.secousse = 0.75; }); } return V.finale.t; };
  V.neuf = () => { V.duel=0; V.signes = []; V.scelle = false; V.releve = 0; V.anim.clear(); V.fx = []; V.txt = []; V.morts = []; V.traits = []; V.finale = null; V.attente = null; V.zoom = 1; V.pan = 0; V.hisse = [0, 0, 0]; V.tt = null; V.cumul = [0, 0]; melange = 0; cale = ''; };
  // ---------- son : les impacts sonnent au contact, le reste à l'ordre du moteur ----------
  const SONS = { deploy: 'deploie', heal: 'soin', wind: 'elan', win: 'gagne', lose: 'perdu', click: 'choisir', attente: 'refuser', PARADE: 'parade', GARDE: 'garde', ESQUIVE: 'roulade', death: 'mort', rope: 'capacite', 'DÉFI': 'capacite', LIEN: 'capacite', PASSAGE: 'capacite', 'SAUVÉ': 'sursaut', 'RELAIS +': 'capture', 'RELAIS −': 'perdu' };
  V.son = window.M1_SON?.() || null; V.muet = true; V.bruit = (n) => { if (!V.muet) V.son?.jouer(n); }; V.sonne = (type) => { if (SONS[type]) V.bruit(SONS[type]); };
  V.img = (id) => { const q = portrait(id); return (q.url ||= q.toDataURL('image/webp', 0.9)); };
  V.images = {}; V.portrait = portrait; V.sur = sur; V.cv = cv; V.info = () => ({ ips: Math.round(V.ips), definition: iw + 'x' + ih, formes: lot.d.reduce((a, d) => a + d.n, 0) }); return V;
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
