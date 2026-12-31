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
/** Vrai quand cette image doit être sautée pour tenir la cadence. La marge absorbe l'irrégularité de l'écran. */
export const sauter = (cadence: Confort['cadence'], ecoule: number) => ecoule < 1 / Number(cadence) - 0.004;
