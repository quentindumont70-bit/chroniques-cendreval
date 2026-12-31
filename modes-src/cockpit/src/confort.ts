// Réglages de confort du cockpit. Clé séparée : la qualité graphique garde son format et les sauvegardes ne bougent pas.
export const CLE_CONFORT = 'outbinched-cockpit-confort-v1';
export interface Confort { effets: 'complets' | 'legers'; cadence: '60' | '30'; mouvements: 'systeme' | 'reduits' }
export const CONFORT: Confort = { effets: 'complets', cadence: '60', mouvements: 'systeme' };
const VALEURS: { [K in keyof Confort]: readonly Confort[K][] } = { effets: ['complets', 'legers'], cadence: ['60', '30'], mouvements: ['systeme', 'reduits'] };

/** Ne garde que les valeurs connues, une par une. */
export function lireConfort(stockage?: Pick<Storage, 'getItem'>): Confort {
  const c = { ...CONFORT };
  try {
    const o = JSON.parse(stockage?.getItem(CLE_CONFORT) ?? 'null') as Record<string, unknown> | null;
    if (o && typeof o === 'object') for (const k of Object.keys(VALEURS) as (keyof Confort)[]) if ((VALEURS[k] as readonly unknown[]).includes(o[k])) (c as Record<string, unknown>)[k] = o[k];
  } catch { /* préférence illisible : valeurs par défaut */ }
  return c;
}
export function ecrireConfort(c: Confort, stockage?: Pick<Storage, 'setItem'>): boolean {
  try { stockage?.setItem(CLE_CONFORT, JSON.stringify(c)); return !!stockage; } catch { return false; }
}
/** Horloge des images en ms. Conserver la phase entre deux rafraîchissements
 * évite de tomber à 37,5 i/s sur un écran 75 Hz ou de dépasser les 60 demandées. */
export function limiteur() {
  let prochaine = 0, periode = 0;
  return (cadence: Confort['cadence'], maintenant: number, reprise = false): boolean => {
    const pas = 1000 / Number(cadence);
    if (reprise || pas !== periode || maintenant >= prochaine + pas) {
      // Pas de rattrapage après une pause, une image lente ou un changement de cadence.
      periode = pas;
      prochaine = maintenant + pas;
      return false;
    }
    // Un horodatage arrondi à la milliseconde peut devancer l’échéance.
    // Cette tolérance ne décale jamais la prochaine échéance.
    if (maintenant + 0.5 < prochaine) return true;
    prochaine += pas;
    return false;
  };
}
