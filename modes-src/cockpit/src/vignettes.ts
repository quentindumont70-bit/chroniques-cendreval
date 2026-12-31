// Le portrait de chaque globe : une bande d'images tirée du vrai rendu par outils/vignettes.cjs, posée dans la page par build.mjs.
/** Ordre des portraits dans la bande. Un mode ajouté : l'ajouter ici, puis relancer l'outil. */
export const PORTRAITS = ['valbrume', 'brawls', 'campagne', 'vacarme', 'ladder', 'bazar', 'fosse', 'donjons', 'ascension', 'cryptes', 'role-critique', 'raid-nefarian', 'raid-dernier-tableau', 'willow', 'accalmie', 'venus', 'reliquaire', 'courte-binch', 'gabarit'];
export function vignette(id: string): HTMLSpanElement {
  const v = document.createElement('span'), i = PORTRAITS.indexOf(id);
  v.className = 'vignette'; v.setAttribute('aria-hidden', 'true');
  if (i < 0) v.classList.add('vide'); else v.style.setProperty('--i', String(i));
  return v;
}
