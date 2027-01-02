// Cinq cartes, cinq topologies. Une carte = des noeuds reliés par des routes. Aucune dépendance au rendu.
// Types de noeud : totem, camp (déploiement), tour (déploiement + tir), veine (mana), tambour (pulsation), passage.
// Chaque carte est symétrique pour les deux camps (miroir ou demi-tour), un test le vérifie.
const lisse = (P) => { // Catmull-Rom échantillonné, pour des sentiers qui serpentent
  const out = [];
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[i - 1] || P[i], b = P[i], c = P[i + 1], d = P[i + 2] || c;
    const n = Math.max(2, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / 0.9));
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      const f = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3);
      out.push([+f(0).toFixed(2), +f(1).toFixed(2)]);
    }
  }
  const z = P[P.length - 1]; out.push([z[0], z[1]]);
  return out;
};

const BRUT = [
  {
    id: 'sentiers', nom: 'Les Trois Sentiers', biome: 'foret', lieu: 'Forêt tranquille',
    decision: 'Trois fronts, une seule armée : où accepter de perdre ?',
    regle: 'Deux veines de mana relient les sentiers. Les tenir accélère tout le reste.',
    noeuds: { T0: ['totem', 0, -20], T1: ['totem', 0, 20], O: ['camp', -10, 0], M: ['tour', 0, 0], E: ['camp', 10, 0], VO: ['veine', -5, 0], VE: ['veine', 5, 0] },
    routes: [['T0', 'O', [-7, -16], [-10.5, -9]], ['T0', 'M', [1.2, -10]], ['T0', 'E', [7, -16], [10.5, -9]], ['O', 'T1', [-10.5, 9], [-7, 16]], ['M', 'T1', [-1.2, 10]], ['E', 'T1', [10.5, 9], [7, 16]], ['O', 'VO'], ['VO', 'M'], ['M', 'VE'], ['VE', 'E']],
  },
  {
    id: 'goulet', nom: 'Le Goulet', biome: 'cendre', lieu: 'Terres brûlées',
    decision: 'Tout passe par un pont. Percer de force ou user l’adversaire ?',
    regle: 'Pont étroit au centre : les dégâts de zone y sont terribles, les tanks y valent de l’or.',
    noeuds: { T0: ['totem', 0, -20], T1: ['totem', 0, 20], A0: ['camp', -9, -9], B0: ['camp', 9, -9], V0: ['veine', 0, -11], P: ['tour', 0, 0], V1: ['veine', 0, 11], A1: ['camp', 9, 9], B1: ['camp', -9, 9] },
    routes: [['T0', 'A0', [-7, -16]], ['T0', 'V0'], ['T0', 'B0', [7, -16]], ['A0', 'P', { w: 1.35 }, [-4, -4.6]], ['V0', 'P', { w: 1.35 }], ['B0', 'P', { w: 1.35 }, [4, -4.6]], ['P', 'A1', { w: 1.35 }, [4, 4.6]], ['P', 'V1', { w: 1.35 }], ['P', 'B1', { w: 1.35 }, [-4, 4.6]], ['A1', 'T1', [7, 16]], ['V1', 'T1'], ['B1', 'T1', [-7, 16]]],
  },
  {
    id: 'boucle', nom: 'La Boucle Noyée', biome: 'marais', lieu: 'Marécage des Ombres',
    decision: 'La brume, courte et aveugle, ou le détour, long et riche ?',
    regle: 'Dans la brume, toutes les portées perdent 35 %. La mêlée y est reine.',
    noeuds: { T0: ['totem', 0, -20], T1: ['totem', 0, 20], S: ['tour', -6, 0], L0: ['camp', 10, -11], V: ['veine', 12, 0], L1: ['camp', 10, 11] },
    routes: [['T0', 'S', { brume: 1 }, [-4.5, -13], [-7, -6]], ['S', 'T1', { brume: 1 }, [-7, 6], [-4.5, 13]], ['T0', 'L0', [6.5, -18], [11, -15.5]], ['L0', 'V'], ['V', 'L1'], ['L1', 'T1', [11, 15.5], [6.5, 18]], ['S', 'V', { brume: 1, w: 1.5 }, [3, 0]]],
  },
  {
    id: 'hauteurs', nom: 'La Crête aux Veines', biome: 'roche', lieu: 'Contreforts rocheux',
    decision: 'La crête domine, les veines paient. Rarement les deux.',
    regle: 'Depuis la crête : +25 % de portée et +15 % de dégâts sur les routes du bas.',
    noeuds: { T0: ['totem', 0, -20], T1: ['totem', 0, 20], H: ['tour', 0, 0], VO: ['veine', -8, 0], VE: ['veine', 8, 0], C0: ['camp', -9, -10], C1: ['camp', 9, 10] },
    routes: [['T0', 'H', { haut: 1, w: 1.6 }, [0, -10]], ['H', 'T1', { haut: 1, w: 1.6 }, [0, 10]], ['T0', 'C0', [-6.5, -17]], ['C0', 'VO'], ['VO', 'T1', [-9.5, 9], [-6.5, 16]], ['T1', 'C1', [6.5, 17]], ['C1', 'VE'], ['VE', 'T0', [9.5, -9], [6.5, -16]]],
  },
  {
    id: 'tambour', nom: 'Le Cœur du Tambour', biome: 'jungle', lieu: 'Jungle bioluminescente',
    decision: 'Au centre, un tambour. Autour, tout le reste de la partie.',
    regle: 'Toutes les 20 s, le tambour donne 7 s de cadence (+25 %) à l’armée qui le tient.',
    noeuds: { T0: ['totem', 0, -20], T1: ['totem', 0, 20], O0: ['camp', -10, -8], E0: ['veine', 10, -8], C: ['tambour', 0, 0], O1: ['veine', -10, 8], E1: ['camp', 10, 8] },
    routes: [['T0', 'O0', [-6.5, -17]], ['T0', 'E0', [6.5, -17]], ['O0', 'C'], ['E0', 'C'], ['O0', 'O1', [-12, 0]], ['E0', 'E1', [12, 0]], ['C', 'O1'], ['C', 'E1'], ['O1', 'T1', [-6.5, 17]], ['E1', 'T1', [6.5, 17]]],
  },
];

export const RAYON = { totem: 3.2, camp: 2.7, tour: 2.7, veine: 2.3, tambour: 4, passage: 1.8 };
export const BORD = { x: 15, z: 24 };
const PAS = 0.5, GX = Math.round(BORD.x * 2 / PAS) + 1, GZ = Math.round(BORD.z * 2 / PAS) + 1;

function prepare(b) {
  const noeuds = Object.entries(b.noeuds).map(([id, [type, x, z]]) => ({ id, type, x, z, r: RAYON[type] }));
  const ix = Object.fromEntries(noeuds.map((n, i) => [n.id, i]));
  const routes = b.routes.map(([a, c, ...reste], i) => {
    const o = reste.find((e) => !Array.isArray(e)) || {}, via = reste.filter(Array.isArray);
    const A = noeuds[ix[a]], C = noeuds[ix[c]], pts = lisse([[A.x, A.z], ...via, [C.x, C.z]]);
    let L = 0; for (let k = 1; k < pts.length; k++) L += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]);
    return { i, a: ix[a], b: ix[c], pts, L, w: o.w || 1.9, haut: !!o.haut, brume: !!o.brume };
  });
  const libre = new Uint8Array(GX * GZ), haut = new Float32Array(GX * GZ), brume = new Uint8Array(GX * GZ);
  for (let j = 0; j < GZ; j++) for (let i = 0; i < GX; i++) {
    const x = -BORD.x + i * PAS, z = -BORD.z + j * PAS, k = j * GX + i;
    for (const n of noeuds) if (Math.hypot(x - n.x, z - n.z) <= n.r) libre[k] = 1;
    const socle = noeuds.some((n) => n.type === 'totem' && Math.hypot(x - n.x, z - n.z) < 1.5);
    for (const r of routes) {
      let d = 1e9; for (let p = 1; p < r.pts.length; p++) d = Math.min(d, distSeg(x, z, r.pts[p - 1], r.pts[p]));
      if (d <= r.w) { libre[k] = 1; if (r.brume) brume[k] = 1; }
      // La crête monte en pente douce depuis les deux Totems, plateau au centre.
      if (r.haut && d <= r.w + 0.6) haut[k] = Math.max(haut[k], 2.1 * Math.min(1, Math.max(0, (16.5 - Math.abs(z)) / 5)));
    }
    if (socle) libre[k] = 0; // le Totem est plein : on le contourne
  }
  const c = { ...b, noeuds, routes, libre, haut, brume, ix };
  c.vers = [distances(c, ix.T0), distances(c, ix.T1)];
  c.options = [0, 1].map((camp) => noeuds.map((_, n) => optionsDepuis(c, camp, n)));
  return c;
}
export function distSeg(x, z, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz || 1e-9;
  const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l));
  return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz);
}
const cell = (x, z) => { const i = Math.round((x + BORD.x) / PAS), j = Math.round((z + BORD.z) / PAS); return i < 0 || j < 0 || i >= GX || j >= GZ ? -1 : j * GX + i; };
export const estLibre = (c, x, z) => { const k = cell(x, z); return k >= 0 && c.libre[k] === 1; };
export const enBrume = (c, x, z) => { const k = cell(x, z); return k >= 0 && c.brume[k] === 1; };
export function altitude(c, x, z) { // bilinéaire
  const fx = Math.max(0, Math.min(GX - 1.001, (x + BORD.x) / PAS)), fz = Math.max(0, Math.min(GZ - 1.001, (z + BORD.z) / PAS));
  const i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, h = c.haut, k = j * GX + i;
  return (h[k] * (1 - u) + h[k + 1] * u) * (1 - v) + (h[k + GX] * (1 - u) + h[k + GX + 1] * u) * v;
}
export function ligneLibre(c, x, z, X, Z) {
  const n = Math.ceil(Math.hypot(X - x, Z - z) / 0.6);
  for (let i = 1; i < n; i++) if (!estLibre(c, x + (X - x) * i / n, z + (Z - z) * i / n)) return false;
  return true;
}
function distances(c, dep, interdit = -1) {
  const D = c.noeuds.map(() => 1e9), vu = new Set(); D[dep] = 0;
  for (;;) {
    let m = -1; D.forEach((d, i) => { if (!vu.has(i) && i !== interdit && d < 1e9 && (m < 0 || d < D[m])) m = i; });
    if (m < 0) return D; vu.add(m);
    for (const r of c.routes) { const o = r.a === m ? r.b : r.b === m ? r.a : -1; if (o >= 0 && o !== interdit) D[o] = Math.min(D[o], D[m] + r.L); }
  }
}
export function troncon(c, r, de) { const p = r.a === de ? r.pts : [...r.pts].reverse(), fin = r.a === de ? r.b : r.a; return p.slice(1).map((q, i, T) => [q[0], q[1], i === T.length - 1 ? fin : -1]); }
/** Chemin le plus court entre deux noeuds, en points [x, z, noeud|-1]. */
export function chemin(c, de, vers, interdit = -1) {
  const D = distances(c, vers, interdit); if (D[de] >= 1e9) return null;
  const pts = []; let n = de;
  while (n !== vers) {
    let best = null; for (const r of c.routes) { const o = r.a === n ? r.b : r.b === n ? r.a : -1; if (o >= 0 && o !== interdit && (!best || r.L + D[o] < best.v)) best = { r, o, v: r.L + D[o] }; }
    pts.push(...troncon(c, best.r, n)); n = best.o; if (pts.length > 500) return null;
  }
  return pts;
}
function optionsDepuis(c, camp, n) {
  const but = c.ix[camp ? 'T0' : 'T1'], moi = c.ix[camp ? 'T1' : 'T0'], ref = c.vers[1 - camp][moi], out = [];
  if (n === but) return out;
  for (const r of c.routes) {
    const m = r.a === n ? r.b : r.b === n ? r.a : -1; if (m < 0 || m === moi) continue;
    const suite = m === but ? [] : chemin(c, m, but, n); if (!suite) continue;
    const pts = [...troncon(c, r, n), ...suite], N = c.noeuds[n]; let L = r.L, q = null;
    for (const p of suite) { if (q) L += Math.hypot(p[0] - q[0], p[1] - q[1]); q = p; }
    if (L > ref * 1.45) continue;
    let s = 0, k = 0, prev = [N.x, N.z]; while (k < pts.length && s < N.r + 0.3) { s += Math.hypot(pts[k][0] - prev[0], pts[k][1] - prev[1]); prev = pts[k]; k++; }
    out.push({ cle: n + ':' + r.i, noeud: n, route: r.i, pts, L, x: prev[0], z: prev[1], debut: k });
  }
  return out;
}
export const CARTES = BRUT.map(prepare);
export const carte = (id) => CARTES.find((c) => c.id === id) || CARTES[0];
export const GRILLE = { PAS, GX, GZ };
