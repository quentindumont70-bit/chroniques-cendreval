// Animation par poses clés. Chaque geste a une anticipation (A) et un contact (B) ; l'instant B tombe exactement quand la simulation frappe.
// r torsion, p inclinaison, d/g bras droit et gauche, z écart du bras droit, y hauteur du bassin, s rotation complète.
const P = (r = 0, p = 0, d = null, g = null, z = 0, y = 0) => ({ r, p, d, g, z, y });
export const GESTE = {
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
export function poseGeste(g, f, i) {
  const G = GESTE[g]; if (!G) return null; const pre = i * 0.62; let a = 0, b = 0;
  if (f < pre) a = doux(f / pre); else if (f < i) { b = b01((f - pre) / (i - pre)) ** 2; a = 1 - b; } else { const q = (f - i) / (1 - i); b = q < 0.3 ? 1 : 1 - doux((q - 0.3) / 0.7); }
  const m = (k, d) => (G[0][k] ?? d) * a + (G[1][k] ?? d) * b; const w = POIGNET[g] || [0, 0]; return { w: w[0] * a + w[1] * b, p: a + b, r: m('r', 0), x: m('p', 0), d: m('d', 0), g: m('g', 0), z: m('z', 0), y: m('y', 0), tour: g === 'tourne' ? doux(b01((f - pre) / (1 - pre) * 1.35)) * -6.283 : 0 };
}
