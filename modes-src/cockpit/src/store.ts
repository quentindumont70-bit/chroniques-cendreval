import { MODES, parId, type Mode, type Resultat } from './registry.ts';

/** Clé propre au cockpit. Les sauvegardes du jeu (outbinched-*, cendreval-*) ne sont jamais lues ni écrites ici. */
export const CLE = 'outbinched-cockpit-v1';

export interface Sauvegarde {
  v: 1;
  /** Modes secrets découverts, dans l'ordre de découverte. */
  decouverts: string[];
  /** Découverts pendant une partie, pas encore montrés dans le cockpit. */
  enAttente: string[];
  visites: Record<string, number>;
  resultats: Record<string, Resultat>;
  options: Record<string, Record<string, string>>;
  /** Mode qui sert de porte d'entrée. */
  porte: string;
  dernier: string;
  /** Dernier monde vraiment lancé, proposé à l'arrivée. */
  joue: string;
  volume: number;
  muet: boolean;
  /** URL de remplacement posées depuis l'atelier. */
  branchements: Record<string, string>;
}

export const neuve = (): Sauvegarde => ({
  v: 1, decouverts: [], enAttente: [], visites: {}, resultats: {}, options: {},
  porte: 'valbrume', dernier: 'valbrume', joue: '', volume: 0.7, muet: false, branchements: {},
});

const estObjet = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const secret = (id: unknown): id is string => typeof id === 'string' && parId.get(id)?.acces === 'secret' && !parId.get(id)!.outil;

/** Accepte n'importe quoi, garde ce qui est valide, remplace le reste. */
export function lire(brut: unknown): Sauvegarde {
  const s = neuve();
  if (!estObjet(brut)) return s;
  const uniques = (x: unknown) => (Array.isArray(x) ? [...new Set(x.filter(secret))] : []);
  s.decouverts = uniques(brut.decouverts);
  s.enAttente = uniques(brut.enAttente).filter((id) => !s.decouverts.includes(id));
  if (estObjet(brut.visites)) for (const [k, v] of Object.entries(brut.visites)) if (parId.has(k) && Number.isFinite(v)) s.visites[k] = Math.max(0, Math.floor(v as number));
  if (estObjet(brut.resultats)) for (const [k, v] of Object.entries(brut.resultats)) if (parId.has(k)) { const r = nettoyer(v); if (r) s.resultats[k] = r; }
  if (estObjet(brut.options)) for (const [k, v] of Object.entries(brut.options)) if (parId.has(k) && estObjet(v)) {
    s.options[k] = Object.fromEntries(Object.entries(v).filter((e): e is [string, string] => typeof e[1] === 'string'));
  }
  if (estObjet(brut.branchements)) for (const [k, v] of Object.entries(brut.branchements)) if (parId.has(k) && typeof v === 'string' && urlSure(v)) s.branchements[k] = v;
  if (typeof brut.porte === 'string' && parId.get(brut.porte)?.acces === 'connu') s.porte = brut.porte;
  if (typeof brut.dernier === 'string' && parId.has(brut.dernier)) s.dernier = brut.dernier;
  if (typeof brut.joue === 'string' && parId.has(brut.joue)) s.joue = brut.joue;
  if (typeof brut.volume === 'number' && brut.volume >= 0 && brut.volume <= 1) s.volume = brut.volume;
  s.muet = brut.muet === true;
  return s;
}

/** Résultat renvoyé par un mode : texte court, nombres finis, rien d'autre. */
export function nettoyer(x: unknown): Resultat | undefined {
  if (!estObjet(x)) return;
  const r: Resultat = {};
  if (typeof x.titre === 'string') r.titre = x.titre.slice(0, 60);
  if (typeof x.texte === 'string') r.texte = x.texte.slice(0, 160);
  if (typeof x.score === 'number' && Number.isFinite(x.score)) r.score = x.score;
  return Object.keys(r).length ? r : undefined;
}

/** http(s) ou chemin relatif. Bloque javascript:, data: et compagnie. */
export function urlSure(u: string): boolean {
  try { return ['http:', 'https:', 'file:'].includes(new URL(u.trim(), 'https://cockpit.invalid/').protocol) && u.trim() !== ''; } catch { return false; }
}

export class Magasin {
  s: Sauvegarde;
  private suivis = new Set<() => void>();
  private stockage?: Storage;
  constructor(stockage?: Storage) {
    this.stockage = stockage;
    let brut: unknown;
    try { brut = JSON.parse(stockage?.getItem(CLE) ?? 'null'); } catch { /* sauvegarde illisible : on repart à neuf */ }
    this.s = lire(brut);
  }
  suivre(f: () => void) { this.suivis.add(f); }
  changer(f: (s: Sauvegarde) => void) {
    f(this.s);
    try { this.stockage?.setItem(CLE, JSON.stringify(this.s)); } catch { /* stockage refusé : la partie continue en mémoire */ }
    for (const g of this.suivis) g();
  }
  /** Ce que le joueur a le droit de voir, dans l'ordre d'affichage. Aucun vide ne trahit ce qui manque. */
  visibles(): Mode[] {
    // La campagne historique ne vit plus qu'à l'atelier : Brawls a pris sa place, y compris comme porte d'entrée.
    const porte = this.s.porte === 'campagne' ? 'brawls' : this.s.porte;
    const connus = MODES.filter((m) => m.acces === 'connu' && m.id !== 'campagne').sort((a, b) => Number(b.id === porte) - Number(a.id === porte));
    return [...connus, ...this.s.decouverts.map((id) => parId.get(id)!)];
  }
  /** L’inspection développeur n’accorde aucune découverte au joueur. */
  catalogue(ouvert: boolean): Mode[] {
    if (!ouvert) return this.visibles();
    const porte = this.s.porte === 'campagne' ? 'brawls' : this.s.porte;
    return MODES.filter(m => !m.outil && m.id !== 'campagne')
      .sort((a,b) => Number(b.id === porte) - Number(a.id === porte));
  }
  /** Vue atelier : les visibles d'abord, puis tout le reste. */
  tous(): Mode[] {
    const vus = this.visibles();
    return [...vus, ...MODES.filter((m) => !vus.includes(m))];
  }
  /** Note une découverte faite pendant une partie. Renvoie faux si elle n'a pas de sens. */
  signaler(id: string): boolean {
    if (!secret(id) || this.s.decouverts.includes(id) || this.s.enAttente.includes(id)) return false;
    this.changer((s) => s.enAttente.push(id));
    return true;
  }
  /** Sort la prochaine découverte de la file et la rend visible. */
  reveler(): string | undefined {
    const id = this.s.enAttente[0];
    if (id) this.changer((s) => { s.enAttente.shift(); s.decouverts.push(id); });
    return id;
  }
  cacher(id: string) {
    this.changer((s) => { s.decouverts = s.decouverts.filter((x) => x !== id); s.enAttente = s.enAttente.filter((x) => x !== id); });
  }
}
