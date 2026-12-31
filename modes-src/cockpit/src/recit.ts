// Ce que le journal a le droit de raconter : seulement ce qui s'est vraiment passé dans ce navigateur.
import type { Mode } from './registry';
import type { Magasin } from './store';

export interface Vallee { commence: boolean; eclats: string[]; sait: boolean; fini: boolean }
/** Lit la partie de Valbrume sans jamais y écrire. Tout ce qui n'est pas reconnu est ignoré. */
export function lireVallee(stockage?: Pick<Storage, 'getItem'>): Vallee {
  const v: Vallee = { commence: false, eclats: [], sait: false, fini: false };
  try {
    const o = JSON.parse(stockage?.getItem('outbinched-valbrume-v1') ?? 'null') as Record<string, unknown> | null; if (!o || typeof o !== 'object' || o.v !== 1) return v;
    v.commence = o.commence === true; v.eclats = Array.isArray(o.eclats) ? ['lac', 'bois', 'tour'].filter((e) => (o.eclats as unknown[]).includes(e)) : [];
    v.sait = o.appris === true || v.eclats.length > 0; v.fini = o.fini === true && v.eclats.length === 3;
  } catch { /* partie illisible : le journal se tait */ }
  return v;
}
/** Les lignes du journal pour un monde. Rien n'est inventé : pas de trace, pas de ligne. */
export function lignes(m: Mode, mag: Magasin, v: Vallee): string[] {
  const s = mag.s, l: string[] = [], n = s.visites[m.id] ?? 0, r = s.resultats[m.id];
  if (m.acces === 'secret' && s.decouverts.includes(m.id)) l.push('Remonté des profondeurs.');
  if (m.etat !== 'jouable') return [...l, 'Pas encore ouvert. On peut seulement l’observer.'];
  l.push(n ? n + (n > 1 ? ' plongées.' : ' plongée.') : 'Pas encore exploré.');
  if (r) l.push('Dernière fois : ' + [r.titre ?? 'terminé', r.score !== undefined ? r.score.toLocaleString('fr-FR') + ' points' : '', r.texte].filter(Boolean).join(', ') + '.');
  if (m.id === 'valbrume') { if (v.fini) l.push('Le jour est rendu à la vallée.'); else if (v.sait) l.push('Éclats de l’anneau rapportés : ' + v.eclats.length + ' sur 3.'); else if (v.commence) l.push('Une partie est en cours.'); }
  return l;
}
