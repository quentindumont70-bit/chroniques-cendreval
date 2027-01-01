// La géographie de la carte, sans image : où est chaque île et le relief de Valbrume. Sert à la surface 3D et à la carte à plat.
// Le placement des îles est une mise en page, pas une géographie officielle du jeu.

/** Centre de l'île de Valbrume sur la mer. */
export const CENTRE: [number, number] = [0, -5];
/** Place de chaque monde sur la mer, [x, z]. Fixe : une découverte ne déplace jamais les autres. */
export const PLACES: Record<string, [number, number]> = {
  brawls: [-12.5, 9.5], 'raid-dernier-tableau': [13.5, 10.5], 'raid-nefarian': [20.5, 0.5], vacarme: [-21.5, 0], ladder: [23.5, -11],
  'role-critique': [-4, 16], accalmie: [5.5, 15], fosse: [-24.5, -11], donjons: [27, 9], ascension: [-29, 5.5], bazar: [-21.5, 16], cryptes: [18.5, 18.5],
  willow: [-12, 21], venus: [31.5, -2.5], reliquaire: [-34, -5], 'courte-binch': [9.5, 24], gabarit: [-1.5, 24], campagne: [-31, 16],
};
/** Un mode ajouté sans place en reçoit une au large, stable pour un même identifiant. */
export function place(id: string): [number, number] {
  if (id === 'valbrume') return CENTRE; if (PLACES[id]) return PLACES[id];
  const n = [...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 997, 7); return [Math.cos(n) * 37, 12 + Math.sin(n) * 15];
}
/** Passage adouci de 0 à 1 entre a et b. */
const doux = (x: number, a: number, b: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
export const vague = (x: number, z: number) => Math.sin(x * 1.7 + z * 0.6) * 0.5 + Math.sin(z * 2.3 - x * 0.9) * 0.3 + Math.sin(x * 4.1 + z * 3.7) * 0.2;
/** Le lit de la rivière, du pied du pic jusqu'au seuil. */
export const lit = (z: number) => Math.sin(z * 0.62) * 0.95 + z * 0.06;
/** Là où pose la citadelle : centre et niveau de sa cour. */
export const CITADELLE = { x: 0.6, z: -5.1, y: 7.46 };
/** Le promontoire qui la porte : une cour plane plus large que les murs, une avancée devant la porte, puis la falaise. */
function promontoire(x: number, z: number): number {
  const dx = Math.max(0, Math.abs(x - CITADELLE.x) - 1.8), derriere = Math.max(0, CITADELLE.z - 1.5 - z), devant = Math.max(0, z - CITADELLE.z - 1.75), d = Math.hypot(dx, derriere);
  if (!dx && !derriere && !devant) return CITADELLE.y;
  return CITADELLE.y - d * (4.9 + vague(x * 1.5, z * 1.5) * 1.9) - devant * 2.9 - Math.abs(vague(x * 1.9, 3)) * 0.5 * Math.min(1, (d + devant) * 1.5);
}
/** Relief de l'île de Valbrume : vallée devant, lac à l'est, bois à l'ouest, citadelle au fond, comme dans le mode. */
export function relief(x: number, z: number): number {
  const n = vague(x * 0.6, z * 0.6), r = Math.hypot(x * 0.92, z), terre = 1 - doux(r + n * 0.9, 8.6, 11.2);
  let h = -1.6 + terre * 2.3 + n * 0.09 * terre;
  const mont = (cx: number, cz: number, ray: number, haut: number) => { const d = Math.hypot(x - cx, z - cz) + vague(x * 1.3, z * 1.3) * 0.3; return Math.max(0, 1 - d / ray) ** 1.35 * haut; };
  h += mont(0.6, -5.2, 5, 7.4) + mont(-5.4, -5.6, 3.6, 3.4) + mont(6, -5.8, 3.4, 3) + mont(-8, 0.4, 2.4, 1.3) + mont(8.2, -2.2, 2.3, 1.1);
  h = Math.max(h, promontoire(x, z)); if (Math.abs(x - CITADELLE.x) <= 1.8 && z >= CITADELLE.z - 1.5 && z <= CITADELLE.z + 1.75) h = CITADELLE.y;
  const lac = Math.hypot((x - 5) / 1.25, z - 0.6); h -= (1 - doux(lac, 1.1, 2.3)) * 1.5;
  if (z > -2.4) h -= (1 - doux(Math.abs(x - lit(z)), 0.12, 0.62)) * 1.15 * doux(z, -2.4, -1);
  if (z > -0.4 && z < 1.4 && x > 0) h -= (1 - doux(Math.abs(z - 0.6 - Math.sin(x) * 0.2), 0.1, 0.42)) * (1 - doux(x, 3.6, 4.4)) * 1.1;
  return h;
}
