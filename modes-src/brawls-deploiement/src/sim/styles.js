// Ressenti de la possession. [doc] = mesuré ou validé dans le Godot historique (BRIEFING_CODEX 28/07 au 06/08, Brief_Ressenti_Souls, Brief_Fix_Esquive_Souls).
// [calage] = réglage de ce prototype, à sentir en jeu.

import { ENNEMIS } from '../data/campagne.js';
/** Le poids décide de l'inertie et de l'esquive : pas latéral pour les légers, roulade pour les autres [doc, CONTEXTE V2]. */
export const POIDS = {
  leger: { acc: 26, frein: 24, v: 2.05, geste: 'pas', nom: 'Pas latéral', duree: 0.36, monte: 0.04, inv: 0.22, dist: 2.5, cout: 20 },
  moyen: { acc: 18, frein: 18, v: 1.92, geste: 'roule', nom: 'Roulade', duree: 0.52, monte: 0.08, inv: 0.3, dist: 3, cout: 25 }, // [doc] 0,30 s d'invulnérabilité, 25 d'endurance, montée puis retour
  lourd: { acc: 12, frein: 13, v: 1.74, geste: 'roule', nom: 'Roulade lourde', duree: 0.68, monte: 0.1, inv: 0.3, dist: 2.5, cout: 30 },
};
export const SENS = {
  souffle: 0.55,            // [doc] l'endurance attend 0,55 s après une action
  coutCoup: 16,             // [doc] 16 par coup à cadence normale, de x0,6 à x1,3 selon le geste
  gardeParSeconde: 10,      // [calage] le Godot allait jusqu'à 22
  impactGarde: [10, 45],    // [doc] coût d'un coup bloqué, borné
  appuis: 0.16,             // [doc] pieds ancrés après une parade
  bronche: 0.3, immunite: 1.1, // [doc] 0,2 à 0,4 s, sans enchaînement possible
  respire: 0.55,            // [doc] répit après un coup de mêlée ennemi
  course: 1.42, coutCourse: 13,
  tampon: 0.24,             // [calage] une touche pressée un peu tôt compte quand même
};
// Un coup : g geste, d dégâts, t durée, i instant du contact (part de t), p portée, a ouverture (cosinus), av élan, k ébranlement. tir : projectile.
const C = (g, d, t, i, p, a, av, k = 1, x) => ({ g, d, t, i, p, a, av, k, ...x });
export const STYLES = {
  sevan_leader: { poids: 'moyen', c: [C('taille', 1, 0.6, 0.28, 2.3, 0.25, 0.42), C('revers', 1.05, 0.62, 0.4, 2.3, 0.25, 0.42), C('estoc', 1.55, 0.78, 0.44, 3, 0.72, 0.95, 2.2)] }, // [doc] contacts à 28 % et 40 %
  grimjaw_leader: { poids: 'lourd', c: [C('ecrase', 1.6, 0.92, 0.5, 2.6, 0.4, 0.55, 2.4), C('tourne', 1.75, 1.05, 0.48, 2.7, -1, 0.3, 2.6)] },
  sanchez_leader: { poids: 'leger', c: [C('tir', 0.9, 0.44, 0.42, 5.2, 0, 0, 1, { tir: 20 }), C('tir', 0.9, 0.44, 0.42, 5.2, 0, 0, 1, { tir: 20 }), C('leve', 1.6, 0.74, 0.55, 5.2, 0, 0, 2, { tir: 15, r: 1.8 })] },
  halgrim_leader: { poids: 'lourd', c: [C('ecrase', 1.35, 0.84, 0.48, 2.3, 0.35, 0.4, 2), C('ecu', 0.7, 0.5, 0.4, 2, 0.4, 0.6, 3), C('sol', 1.7, 1.04, 0.56, 2.7, -1, 0.1, 3)] },
  grindlewick_leader: { poids: 'leger', c: [C('lance', 0.85, 0.5, 0.45, 5.6, 0, 0, 1, { tir: 12, r: 1.3 }), C('lance', 0.85, 0.46, 0.45, 5.6, 0, 0, 1, { tir: 12, r: 1.3 }), C('lance', 0.7, 0.66, 0.4, 5.6, 0, 0, 1.5, { tir: 11, r: 1.6, n: 2 })] },
  elowen_leader: { poids: 'moyen', c: [C('tir', 1, 0.52, 0.45, 5.4, 0, 0, 1, { tir: 14 }), C('tir', 1, 0.52, 0.45, 5.4, 0, 0, 1, { tir: 14 }), C('leve', 1.7, 0.8, 0.55, 5.4, 0, 0, 2, { tir: 12, r: 1.5 })] },
  kestrel_leader: { poids: 'leger', c: [C('estoc', 0.8, 0.36, 0.36, 2.8, 0.7, 0.5), C('estoc', 0.8, 0.36, 0.36, 2.8, 0.7, 0.5), C('taille', 0.95, 0.42, 0.4, 2.6, 0, 0.35, 1.3), C('estoc', 1.6, 0.6, 0.42, 3.4, 0.75, 1.3, 2)] },
  isolde_leader: { poids: 'moyen', c: [C('tir', 1, 0.5, 0.44, 6, 0, 0, 1, { tir: 22 }), C('tir', 1, 0.5, 0.44, 6, 0, 0, 1, { tir: 22 }), C('leve', 1.5, 0.76, 0.5, 6, 0, 0, 2, { tir: 26 })] },
  ruumba_leader: { poids: 'lourd', c: [C('sol', 1, 0.7, 0.45, 2.2, -1, 0.2, 1.5), C('sol', 1, 0.7, 0.45, 2.2, -1, 0.2, 1.5), C('sol', 2, 1.05, 0.58, 3.1, -1, 0.1, 3)] },
  grum_mythic: { poids: 'lourd', c: [C('taille', 1, 0.78, 0.42, 2.9, 0, 0.3, 1.6), C('revers', 1.1, 0.78, 0.44, 2.9, 0, 0.3, 1.8)] },
  sevan_mythic: { poids: 'leger', c: [C('taille', 0.7, 0.32, 0.36, 2.2, 0.2, 0.45), C('revers', 0.7, 0.32, 0.36, 2.2, 0.2, 0.45), C('taille', 0.75, 0.32, 0.36, 2.2, 0.2, 0.45), C('ecrase', 1.6, 0.62, 0.45, 2.5, 0.3, 0.9, 2.2)] },
  flo_mythic: { poids: 'moyen', titube: true, c: [C('poing', 0.8, 0.4, 0.36, 2.1, 0.2, 0.5), C('ecrase', 1.1, 0.52, 0.42, 2.2, 0.2, 0.7, 1.6), C('tourne', 1.3, 0.66, 0.42, 2.5, -1, 0.4, 2.2)] },
};
const DEFAUT = {
  lourd: { poids: 'lourd', c: [C('ecrase', 1.1, 0.8, 0.46, 2.3, 0.3, 0.4, 1.8), C('taille', 1.2, 0.78, 0.44, 2.4, 0.1, 0.4, 2)] },
  leger: { poids: 'leger', c: [C('taille', 0.8, 0.36, 0.36, 2.2, 0.2, 0.5), C('revers', 0.85, 0.36, 0.36, 2.2, 0.2, 0.5), C('estoc', 1.3, 0.54, 0.42, 2.7, 0.6, 0.9, 1.8)] },
  tir: { poids: 'leger', c: [C('tir', 0.85, 0.5, 0.42, 6, 0, 0, 1, { tir: 18 }), C('tir', 0.85, 0.5, 0.42, 6, 0, 0, 1, { tir: 18 }), C('leve', 1.4, 0.76, 0.5, 6, 0, 0, 1.8, { tir: 18 })] },
};
export const styleDe = (u) => STYLES[u.id] || (u.dist ? DEFAUT.tir : u.role === 'tank' ? DEFAUT.lourd : DEFAUT.leger);

/** Coups ennemis annoncés face à un joueur. Jaune : se pare. Rouge : s'esquive. t armement, d dégâts. */
export const MENACES = {
  vif: { t: 0.55, d: 1, nom: 'Coup' },
  double: { t: 0.55, d: 0.75, suite: 0.42, nom: 'Double coup' },
  lourd: { t: 0.95, d: 1.75, rouge: true, nom: 'Coup lourd' },
  fleche: { t: 0.5, d: 1, tir: true, nom: 'Tir' },
  sort: { t: 0.62, d: 1, tir: true, rouge: true, nom: 'Sort' }, // [doc] un sort s'esquive, il ne se pare pas
};
/** Points d'ébranlement avant qu'un armement soit cassé. */
export const tenueDe = (u) => (u.boss ? 9 : u.role === 'tank' || u.heros ? 3 : u.role === 'convoi' ? 99 : 1);

/** Objectifs de bataille. Types, conditions et intentions viennent des missions m1, m2, m4, m6 et m8 [doc] ; chiffres [calage]. */
export const OBJECTIFS = {
  assaut: { nom: 'Assaut', but: 'Abats le Totem adverse.', source: 'm1' },
  tenir: { nom: 'Défense', but: 'Ton Totem doit survivre à l’assaut.', regle: 'Les vagues partent des camps ennemis. Reprends-en un : la suivante viendra de plus loin.', source: 'm2' },
  veillee: { nom: 'La Veillée', but: 'Ton Totem doit survivre à l’assaut.', regle: 'Leur Totem est hors d’atteinte. Trois poussées, puis l’aube : tiens les ponts.', source: 'm2', duree: 100, poussees: [22, 48, 74], regen: 1.12 },
  convoi: { nom: 'L’Escorte', but: 'Mène le convoi par les trois carrefours.', regle: 'Le convoi roule si un allié l’accompagne et si la voie est libre. À chaque carrefour, il attend que tu le tiennes.', source: 'm4', duree: 220, vit: 0.8, pv: 760, regen: 1, tenue: 5 },
  dechu: { nom: 'Le Chevalier Déchu', but: 'Fais tomber le Chevalier, puis son Totem.', regle: 'Tant qu’il garde la crête, son Totem ne craint rien. Jaune, ça se pare. Rouge, ça s’esquive.', source: 'm6', duree: 240, pv: 850, regen: 0.5 },
  tambour: { nom: 'Le Tambour de guerre', but: 'Tiens bon jusqu’à ce que le rythme s’essouffle.', regle: 'Chaque pulsation appelle une vague. Si tu tiens le tambour à cet instant, il s’étouffe et s’essouffle deux fois plus vite.', source: 'm8', souffle: 9, periode: 13, regen: 0.8 },
};
export const OBJECTIF_DE = { sentiers: 'assaut', goulet: 'veillee', boucle: 'convoi', hauteurs: 'dechu', tambour: 'tambour' };
/** Personnages d'objectif, hors collection. */
export const FIGURANTS = { convoi: { id: 'convoi', name: 'Le convoi', race: 'Humaine', color: '#a8743c' }, dechu: { id: 'dechu', name: 'Le Chevalier Déchu', race: 'Mort-vivant', color: '#4a4a62' }, spectre: { id: 'spectre', name: 'Spectre Affamé', race: 'Mort-vivant', color: '#6a7ab0' },
  ...Object.fromEntries(Object.values(ENNEMIS).map((e) => [e.id, { ...e, race: { raider: 'Orc', brute: 'Orc', archer: 'Mort-vivant', wraith: 'Mort-vivant', goblin_tinker: 'Gobelin', war_totem_bearer: 'Troll' }[e.id] }])) };
