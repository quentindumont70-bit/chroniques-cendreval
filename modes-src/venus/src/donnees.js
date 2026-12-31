// Chiffres et textes. [CANON] : repris des documents du mode. [PROPOSITION] : écrit pour cette tranche, à valider.

export const VENUS = {
  pv: 300, vitesse: 6.2, marche: 3.4, rayon: 0.42, // [PROPOSITION]
  coups: [{ d: 14, impact: 0.12, fin: 0.3, portee: 2.7, ouv: 1.05 }, { d: 14, impact: 0.12, fin: 0.3, portee: 2.7, ouv: 1.05 }, { d: 24, impact: 0.2, fin: 0.46, portee: 3, ouv: 3.2 }],
  esquive: { duree: 0.34, intouchable: 0.27, recharge: 0.75, vitesse: 13.5 },
  garde: { reduit: 0.7, parade: 0.2 },
  // Le kit : noms et principes [CANON], valeurs [PROPOSITION] (les documents ne le chiffrent pas).
  miroir: { part: 0.3, max: 90 },
  respiration: { duree: 7, recharge: 11, parCoup: 0.06, max: 8, silence: 1.6 },
  refuse: { duree: 2, recharge: 9 },
  reste: { duree: 5, bonus: 0.6, portee: 5.2, charge: 100 },
};

export const BOSS = {
  reflet: {
    nom: 'Le Reflet Qui Compare', pv: 2300, rayon: 0.55, vitesse: 3.1, repos: [1.5, 2.3],
    // [CANON]
    cycle: 10, reflets: 3, rayonMin: 5, rayonMax: 20, montee: 6, interruption: 0.15, fenetre: 4, ouvertureBonus: 0.5,
    ouverture: 5, barreReflet: 200, // [PROPOSITION]
  },
  jamais: {
    nom: 'Le Jamais-Assez', pv: 3600, rayon: 0.6, vitesse: 2.5, repos: [1.3, 2.1],
    mensonge: 0.02, silence: 3, rythme: 20, cede: 0.4, // [CANON]
  },
  beaute: {
    nom: 'Celui Qui Ne Voit Que la Beauté', pv: 2800, rayon: 0.55, vitesse: 3, repos: [1.3, 2.1],
    compliment: 12, malus: 0.25, malusDuree: 8, // [CANON]
    invite: 5, cadeau: 40, // [PROPOSITION]
  },
};

export const POINTS_REFLETS = [[-5.6, -2.3], [5.6, -2.3], [0, 3.1]];

// La Voix du Doute. La première phrase de chaque pièce est [CANON] ; le reste est [PROPOSITION].
export const VOIX = {
  reflet: {
    entree: 'Regarde-la. Regarde-la donc. Tu crois vraiment rivaliser ?',
    fil: ['Celle-ci se tient mieux.', 'Et celle-là, tu l’as vue ?', 'Une de vous est de trop.'],
    bascule: 'À son âge, tu étais plus jolie. Elle t’entendait, tu sais.',
  },
  jamais: {
    entree: 'Encore un effort. Non, encore un. Tu n’es toujours pas à la hauteur.',
    fil: ['Encore un.', 'Tu ralentis.', 'C’est tout ?'],
    bascule: 'Tu n’as jamais été à la hauteur, petite.', // [CANON]
  },
  beaute: {
    entree: 'Si parfaite. Pourquoi voudrais-tu être autre chose que ça ?',
    fil: ['Ne bouge plus. Voilà.', 'On ne regarde que toi.', 'Souris.'],
    bascule: 'Tu rentrais tard. Quelqu’un laissait toujours la lumière du couloir.',
  },
};
export const COMPLIMENTS = [ // [PROPOSITION]
  ['Tu es ravissante, ce soir.', 'Merci'], ['Tu n’as pas pris une ride.', 'Vraiment ?'], ['Tout le monde t’attendait.', 'Je suis là'], ['Reste comme ça. Juste comme ça.', 'D’accord'],
];

// La visite en crise : dialogue [CANON], mot pour mot. `geste` pilote la mise en scène.
export const VISITE = [
  { geste: 'entre' },
  { geste: 'tasses' },
  { q: 'Vénus', t: 'Un an.' }, { geste: 'temps' },
  { q: 'Vénus', t: 'Un an aujourd’hui, exactement.' },
  { q: 'Willowhaze', t: 'Je sais quel jour on est, Vé.' },
  { q: 'Vénus', t: 'J’ai tout compris, tu sais. Ma mère. Mon père. Pourquoi je choisis qui je choisis, pourquoi je pars avant qu’on me quitte, pourquoi le regard des autres me nourrit et m’affame en même temps.' },
  { q: 'Vénus', t: 'Tout. J’ai des années d’avance sur tous mes mécanismes.' }, { geste: 'rire' },
  { q: 'Vénus', t: 'Et ma fille a quand même eu peur de moi. Comprendre, c’est la seule chose que je sache faire. Ça ne DÉFAIT rien.' },
  { geste: 'remplit' },
  { q: 'Willowhaze', t: 'Tu as disséqué la plante jusqu’à la racine. Tu connais chaque fibre.' }, { geste: 'temps' },
  { q: 'Willowhaze', t: 'Mais tu ne l’as jamais laissée pousser dans le noir, là où tu ne regardes pas.' },
  { q: 'Vénus', t: 'Si je fais ça… elle revient ?' },
  { q: 'Willowhaze', t: 'Je n’en sais rien. Personne n’en sait rien.' },
  { geste: 'boite' },
  { q: 'Willowhaze', t: 'Ce n’est pas une raison de ne pas y aller. C’en est juste une mauvaise.' },
  { q: 'Vénus', t: '… Tu viens avec moi ?' },
  { q: 'Willowhaze', t: 'Non.' },
  { q: 'Willowhaze', t: 'Celle-là, je ne peux pas la faire à ta place. Je serai là quand tu reviendras.' },
  { geste: 'pousse' },
  { q: 'Willowhaze', t: 'Vas-y en entier. Reviens-moi en entier. Dans n’importe quel ordre.' },
];

// Quand Vénus tombe : on rappelle le comptoir, jamais une mort.
export const CHUTE = 'Reviens-moi en entier. Dans n’importe quel ordre.'; // [CANON]
export const CONSEILS = {
  reflet: ['N’en regarde pas qu’une.', 'Les trois miroirs, dans le même souffle. Après, elle est seule.'], // [PROPOSITION]
  jamais: ['Tu ne l’as jamais laissée pousser dans le noir, là où tu ne regardes pas.', 'Oublie la barre. Garde le rythme, même petit.'], // 1 [CANON]
  beaute: ['Tu n’es pas obligée de répondre.', 'Laisse passer les compliments. Continue.'], // [PROPOSITION]
};

export const COMPETENCES = {
  attaque: ['Frapper', 'Trois gestes de liane. Le dernier balaie tout autour.'],
  garde: ['Parer', 'Réduit les coups. Juste avant l’impact, les annule.'],
  esquive: ['Esquiver', 'Une glissade. Rien ne touche pendant ce temps.'],
  respire: ['Respiration Comptée', 'Chaque coup sans interruption frappe un peu plus fort. Le compte est vrai.'],
  refuse: ['Je Refuse', 'Efface ce qu’on a posé sur toi, et rien ne te retient pendant un instant.'],
  reste: ['Je Reste', 'Tes pieds ne bougent plus. Tes coups portent loin et plus fort.'],
};
