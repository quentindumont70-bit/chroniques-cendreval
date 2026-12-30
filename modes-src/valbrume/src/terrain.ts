/** Relief et collisions du seuil : copie exacte de ground('valley') et des boîtes de world.ts (v18h). Dot : remplacer par les fonctions du jeu. */
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export function sol(x: number, z: number) {
  const path = Math.exp(-Math.pow(x / 8, 2)), hill = clamp((-z - 8) / 38, 0, 1) * 4, wild = (Math.sin(x * .16) * Math.cos(z * .12) * 1.7 + Math.sin(x * .34 + z * .12) * .5) * (1 - path), channel = Math.exp(-Math.pow((z - 4) / 2.6, 2));
  return hill + wild - channel * 1.5;
}
export type Boite = {x: number; z: number; y: number; w: number; d: number; h: number};
export const BOITES: Boite[] = [
  {x: -9, z: -46, y: 4, w: 10, d: 9, h: 12}, {x: 9, z: -46, y: 4, w: 10, d: 9, h: 12}, {x: 0, z: -54, y: 4, w: 28, d: 4, h: 12},
  {x: -14, z: -20, y: 1, w: 1, d: 9, h: 4}, {x: -20, z: -20, y: 1, w: 1, d: 9, h: 4}, {x: -17, z: -24, y: 1, w: 7, d: 1, h: 3},
];
/** Lieux du jeu que le décor met en scène. */
export const LIEUX = {foyer: {x: 0, z: -35}, porte: {x: 0, z: -48.5}, clocher: {x: -17, z: -20}, veilleur: {x: .9, z: -30.5}, depart: {x: 0, z: -4}};
/** Poids de la route (0 herbe → 1 terre), partagé par le terrain cuit et la dispersion de l'herbe. */
export function chemin(x: number, z: number) {
  const c = .37 * Math.sin(z * .61) + .14 * Math.sin(z * 1.41), route = 1 - clamp((Math.abs(x - c) - 1.7) / 1.5, 0, 1), porte = 1 - clamp((Math.hypot(x, (z + 43) * .8) - 4) / 4, 0, 1), foyer = 1 - clamp((Math.hypot(x, z + 35) - 2.6) / 1.6, 0, 1), tour = 1 - clamp((Math.hypot(x + 17, z + 18) - 4.5) / 3, 0, 1);
  const sentier = 1 - clamp((Math.abs(z + 15 + (x + 9) * .12) - .7) / 1.1, 0, 1), dir = x < 0 && x > -17 ? sentier : 0;
  return Math.max(route, porte, foyer, tour * .9, dir * .8);
}
/** Points du jeu (ennemis, plantes, coffres de la vallée v18h) autour desquels aucun rocher ne doit se poser. */
export const LIBRES: [number, number][] = [[4, -11], [-14, -18], [19, -25], [3, -28], [-7, -32], [7, -40], [25, -7], [24, -41], [-7, -8], [-23, -17], [21, -26], [8, -37], [23, -17]];
