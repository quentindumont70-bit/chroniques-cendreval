/** Squelette du Veilleur : mêmes noms, mêmes pivots que buildWarden() de characters.ts (relevés dans la v18h), plus les os d'étoffe. */
export type Os = [nom: string, parent: string | null, x: number, y: number, z: number, rx?: number];
/** Positions de repos dans le repère du personnage (m), regard vers -z. */
export const OS: Os[] = [
  ['hips', null, 0, 1.14, 0], ['spine', 'hips', 0, 1.2768, 0], ['chest', 'spine', 0, 1.596, 0], ['neck', 'chest', 0, 1.938, 0], ['head', 'neck', 0, 2.0292, 0],
  ['armL', 'chest', -.3306, 1.8696, 0], ['foreL', 'armL', -.3306, 1.539, 0], ['handL', 'foreL', -.3306, 1.2315, 0], ['armR', 'chest', .3306, 1.8696, 0], ['foreR', 'armR', .3306, 1.539, 0], ['handR', 'foreR', .3306, 1.2315, 0],
  ['legL', 'hips', -.1368, 1.0944, 0], ['shinL', 'legL', -.1368, .5586, 0], ['footL', 'shinL', -.1368, .0456, 0], ['legR', 'hips', .1368, 1.0944, 0], ['shinR', 'legR', .1368, .5586, 0], ['footR', 'shinR', .1368, .0456, 0],
  ['cape', 'chest', 0, 1.8924, .1596], ['grip', 'handR', .3306, 1.1745, 0, -1.2],
  // étoffe : absents du jeu, créés au branchement s'ils manquent
  ...(['A', 'B', 'C'] as const).flatMap((k, i): Os[] => [0, 1, 2, 3].map((j): Os => [`pan${k}${j}`, j ? `pan${k}${j - 1}` : 'cape', [-.42, -.06, .3][i], 1.6 - j * .34, [.02, .26, .2][i]])),
  ['tab0', 'hips', 0, 1.1, -.2], ['tab1', 'tab0', 0, .84, -.22], ['tab2', 'tab1', 0, .58, -.23],
];
export const INDEX = Object.fromEntries(OS.map((o, i) => [o[0], i])) as Record<string, number>;
export const CHAINES = [['panA0', 'panA1', 'panA2', 'panA3'], ['panB0', 'panB1', 'panB2', 'panB3'], ['panC0', 'panC1', 'panC2', 'panC3'], ['tab0', 'tab1', 'tab2']];
