/**
 * Seuil de Valbrume : TOUS les réglages d'ambiance sont ici, et seulement ici.
 * Règle de lecture (codex, « Les couleurs de la mémoire ») : le chaud est vivant ou refuge, le froid est juré et figé.
 */
export const AMBIANCE = {
  /** Direction VERS l'astre (contre-jour : il est derrière la porte, dans la brèche du grand anneau). */
  astre: [0.1, 0.62, -1] as [number, number, number],
  soleil: {couleur: '#b9b4ff', force: 3.7},
  ciel: {zenith: '#0d1048', haut: '#2a2a8c', milieu: '#5b4fc0', horizon: '#f0a9a0', halo: '#ffd59a'},
  hemi: {ciel: '#7f84ff', sol: '#2f5870', force: 1.7},
  brume: {couleur: '#5a55c4', astre: '#b48fe0', densite: 0.0125, base: 1.5, hauteur: 15, plancher: .3},
  /** Lumières cuites dans les sommets (aucune lampe dynamique) : canal chaud et canal froid. */
  braise: {couleur: '#ff8a3a', force: 8.5},
  serment: {couleur: '#5ec2ff', force: 5},
  herbe: {pied: '#062a30', corps: '#0f6a5c', pointe: '#8fd88a'},
  /** Yeux et tranchant du Veilleur : froid au repos, puis le signal d'attaque ambre → blanc déjà appris en jeu. */
  signal: {repos: '#5fb2e6', arme: '#ffb85c', impact: '#fff5c3'},
  exposition: 1.05,
} as const;

/** Préréglage pour la passe pixel existante (depth-grade.ts, même forme que GRADE_PRESETS). */
export const SEUIL_GRADE = {farColor: '#a9b6d2', farStart: 60, farEnd: 320, farAmount: .25, shadowTint: '#3f4a78', lightTint: '#ffdcb0', grade: .12, saturation: 1, shadowSaturation: .72, contrast: .3, maxChroma: .55, lift: '#0a0e22', outline: '#0b0d1c', outlineStrength: .45, outlineFar: 45, glowThreshold: .8, glow: .4, vignette: .24, levels: 22, dither: .3} as const;

export type Qualite = 'fluide' | 'equilibre' | 'detaille';
export const QUALITE: Record<Qualite, {/** décor allégé (sans chanfreins) : même silhouette, trois fois moins de triangles */ leger: boolean; herbe: number; brume: number; ombre: number; braises: number; texture: number; aniso: number}> = {
  fluide: {leger: true, herbe: 1500, brume: 4, ombre: 0, braises: 40, texture: 128, aniso: 1},
  equilibre: {leger: true, herbe: 2400, brume: 7, ombre: 1024, braises: 70, texture: 256, aniso: 4},
  detaille: {leger: false, herbe: 6000, brume: 10, ombre: 2048, braises: 120, texture: 256, aniso: 8},
};
