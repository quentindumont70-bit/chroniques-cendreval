// Le registre : la seule liste des modes. Ajouter un mode = ajouter une entrée ici.
// Voir BRANCHER-UN-MODE.md pour le contrat complet.

export type Etat = 'jouable' | 'attendu' | 'concept';

export type Entree =
  /** Module du bundle : import() paresseux d'un objet { mount(host, ctx) }. */
  | { type: 'module'; load: () => Promise<{ default: ModeModule }> }
  /** Build séparée, chargée dans une iframe et pilotée par postMessage. */
  | { type: 'iframe'; src: string };

export interface OptionMode {
  id: string;
  nom: string;
  choix: { id: string; nom: string }[];
  defaut: string;
  /** Réglage réservé à l'atelier : jamais montré au joueur, jamais transmis en vue joueur. */
  atelier?: boolean;
}

export interface Mode {
  id: string;
  nom: string;
  /** Une phrase lue par le joueur. Ne jamais y mettre la condition de découverte. */
  accroche: string;
  genre: string;
  /** 'connu' : suspendu à la surface dès le départ. 'secret' : tenu par un tentacule, invisible avant découverte. */
  acces: 'connu' | 'secret';
  /** Couleur de la lueur du globe et de la fiche. */
  lueur: string;
  /** Clé du décor miniature dans globes.ts. */
  decor: string;
  /** Motif sonore : demi-tons au-dessus de ré, et caractère. */
  motif: { notes: number[]; timbre: 'verre' | 'corde' | 'cuivre' | 'souffle'; rythme?: 'break' | 'tambour' };
  etat: Etat;
  entree?: Entree;
  options?: OptionMode[];
  /** Notes d'atelier : condition de découverte prévue par les docs, et doc source. */
  atelier: { decouverte: string; source: string };
  /** Se joue sans WebGL : proposé en premier quand la 3D est refusée. */
  sans3D?: boolean;
  /** Banc technique : n'existe que dans l'atelier. */
  outil?: boolean;
}

export interface Resultat { titre?: string; texte?: string; score?: number }

export interface ContexteMode {
  mode: { id: string; nom: string };
  options: Record<string, string>;
  /** Faux en vue joueur : un mode ne doit rien débrider tout seul. */
  atelier: boolean;
  /** Volume maître courant, 0 à 1. */
  volume: number;
  mouvementReduit: boolean;
  /** Rend la main au cockpit. */
  quitter(resultat?: Resultat): void;
  /** Fait remonter un autre mode au prochain retour dans le cockpit. */
  decouvrir(id: string): void;
}

export interface ModeMonte { pause?(): void; reprise?(): void; demonter(): void }
export interface ModeModule { mount(hote: HTMLElement, ctx: ContexteMode): ModeMonte | Promise<ModeMonte> }

const DIFFICULTE: OptionMode = {
  id: 'invincible', nom: 'Dégâts reçus', atelier: true, defaut: 'normaux',
  choix: [{ id: 'normaux', nom: 'Normaux' }, { id: 'aucun', nom: 'Aucun' }],
};

export const MODES: Mode[] = [
  {
    id: 'valbrume', nom: 'Valbrume', genre: 'Monde ouvert, première personne', acces: 'connu',
    accroche: 'Les cloches se sont tues. Au-delà du pont, quelque chose veille encore.',
    lueur: '#ffb45a', decor: 'valbrume', motif: { notes: [0, 7, 12], timbre: 'verre' },
    etat: 'jouable', entree: { type: 'iframe', src: 'modes/valbrume/index.html' },
    options: [DIFFICULTE],
    atelier: { decouverte: 'Ouvert dès le départ.', source: 'seuil de Valbrume, 27/12' },
  },
  {
    id: 'brawls', nom: 'Brawls', genre: 'Combat tactique · campagne', acces: 'connu',
    accroche: 'Compose ton armée, explore la carte et joue le Sentier des Maraudeurs.',
    lueur: '#57c9a0', decor: 'brawls', motif: { notes: [0, 5, 9], timbre: 'cuivre' },
    etat: 'jouable', entree: { type: 'iframe', src: './brawls/' },
    atelier: { decouverte: 'Ouvert dès le départ.', source: 'Brawls, campagne et missions' },
    sans3D: true,
  },
  {
    id: 'campagne', nom: 'Chroniques — campagne historique', genre: 'Tactique et possession', acces: 'connu',
    accroche: 'Archive de la campagne historique, conservée pour l’atelier.',
    lueur: '#f0c050', decor: 'campagne', motif: { notes: [0, 5, 9], timbre: 'cuivre' },
    etat: 'attendu', entree: { type: 'iframe', src: 'modes/campagne/index.html' },
    options: [{ id: 'mission', nom: 'Mission de départ', atelier: true, defaut: '1',
      choix: '123456789'.split('').map((n) => ({ id: n, nom: 'Mission ' + n })) }, DIFFICULTE],
    atelier: { decouverte: 'Ouvert dès le départ.', source: 'Missions_Lore_Polish.md' },
  },
  {
    id: 'vacarme', nom: 'Vacarme', genre: 'Survie par vagues et draft', acces: 'connu',
    accroche: 'Vague après vague, une carte à choisir entre chaque, jusqu’à ce que le Totem cède.',
    lueur: '#ff6a4a', decor: 'vacarme', motif: { notes: [0, 3, 10], timbre: 'cuivre', rythme: 'break' },
    etat: 'attendu', entree: { type: 'iframe', src: 'modes/vacarme/index.html' },
    options: [{ id: 'vague', nom: 'Vague de départ', atelier: true, defaut: '1',
      choix: ['1', '5', '10', '20'].map((n) => ({ id: n, nom: 'Vague ' + n })) }, DIFFICULTE],
    atelier: { decouverte: 'Ouvert dès le départ.', source: 'Vacarme_Progression.md' },
  },
  {
    id: 'ladder', nom: 'Ladder', genre: 'Duels classés contre l’IA', acces: 'connu',
    accroche: 'Quinze adversaires, quinze manies. Aucun n’aime perdre.',
    lueur: '#8fc7ff', decor: 'ladder', motif: { notes: [0, 4, 11], timbre: 'corde' },
    etat: 'attendu', entree: { type: 'iframe', src: 'modes/ladder/index.html' },
    atelier: { decouverte: 'Ouvert dès le départ.', source: 'Ladder_IA.md' },
  },
  {
    id: 'bazar', nom: 'Les Nuits du Bazar', genre: 'Arène de héros', acces: 'secret',
    accroche: 'Derrière les étals, le Bazar tient un autre commerce. On y parie sur toi.',
    lueur: '#ff5fb0', decor: 'bazar', motif: { notes: [0, 1, 7], timbre: 'corde' },
    etat: 'attendu', entree: { type: 'iframe', src: 'modes/bazar/index.html' },
    atelier: { decouverte: 'Réussir l’escorte de la mission 4. C’est l’appât : il doit être facile à trouver.', source: 'Deblocage_Tentacules_Secret.md' },
  },
  {
    id: 'fosse', nom: 'La Fosse', genre: 'Bataille de voies à cinq contre cinq', acces: 'secret',
    accroche: 'Un ancien cercle de duellistes. Il restait une place.',
    lueur: '#d64545', decor: 'fosse', motif: { notes: [0, 3, 6], timbre: 'cuivre' },
    etat: 'jouable', entree: { type: 'iframe', src: 'modes/fosse/index.html' },
    atelier: { decouverte: 'Vaincre le Chevalier Déchu (mission 6) sans quitter la possession.', source: 'Deblocage_Tentacules_Secret.md' },
  },
  {
    id: 'donjons', nom: 'Donjons', genre: 'Groupe de cinq', acces: 'secret',
    accroche: 'Rooke cherche quelqu’un pour diriger les quatre autres.',
    lueur: '#ff9440', decor: 'donjons', motif: { notes: [0, 5, 7], timbre: 'verre' },
    etat: 'jouable', entree: { type: 'iframe', src: 'modes/donjons/index.html' },
    atelier: { decouverte: 'Gagner une bataille avec une des cinq paires d’unités en synergie.', source: 'Donjons_Synergie_pack.json' },
  },
  {
    id: 'ascension', nom: 'L’Ascension des Flèches', genre: 'Un boss par palier', acces: 'secret',
    accroche: 'Une flèche qui ne semble jamais s’arrêter. Quelqu’un t’attend à chaque étage.',
    lueur: '#e8d9a0', decor: 'ascension', motif: { notes: [0, 7, 14], timbre: 'souffle' },
    etat: 'attendu', entree: { type: 'iframe', src: 'modes/ascension/index.html' },
    options: [{ id: 'palier', nom: 'Montée', defaut: 'classique',
      choix: [{ id: 'classique', nom: 'Avec haltes' }, { id: 'sansfond', nom: 'Sans repos' }] }, DIFFICULTE],
    atelier: { decouverte: 'Trouver le passage au sommet de la mission 9.', source: 'Tentacule_Ascension.md' },
  },
  {
    id: 'cryptes', nom: 'Les Cryptes Muettes', genre: 'Exploration, première personne', acces: 'secret',
    accroche: 'Des clés, des tombes, et personne pour répondre. Examine tout.',
    lueur: '#6fe0b0', decor: 'cryptes', motif: { notes: [0, 1, 6], timbre: 'souffle' },
    etat: 'attendu', entree: { type: 'iframe', src: 'modes/cryptes/index.html' },
    options: [DIFFICULTE],
    atelier: { decouverte: 'Condition non écrite dans les docs.', source: 'Tentacule_CryptesMuettes.md' },
  },
  {
    id: 'role-critique', nom: 'Rôle Critique', genre: 'Jeu de rôle sur table', acces: 'secret',
    accroche: 'Une chaise vide, une bougie, une mallette de dés. Verrou a déjà commencé à parler.',
    lueur: '#ffc070', decor: 'table', motif: { notes: [0, 4, 7], timbre: 'corde' },
    etat: 'jouable', entree: { type: 'iframe', src: 'modes/role-critique/index.html' },
    options: [{ id: 'aventure', nom: 'Aventure', atelier: true, defaut: '1',
      choix: Array.from({ length: 18 }, (_, i) => ({ id: String(i + 1), nom: 'Aventure ' + (i + 1) })) }],
    atelier: { decouverte: 'Finir la campagne.', source: 'Role_Critique_Vision_Table_Combat.md' },
  },
  {
    id: 'raid-nefarian', nom: 'Raid du mercredi', genre: 'Main tank à quarante, vocal ouvert', acces: 'connu',
    accroche: 'Trente-neuf voix dans le casque, un dragon noir devant. Et c’est toi qui tankes.',
    lueur: '#ff5a3a', decor: 'raid', motif: { notes: [0, 1, 6], timbre: 'cuivre' },
    etat: 'jouable', entree: { type: 'iframe', src: 'modes/raid-nefarian/index.html' },
    options: [DIFFICULTE],
    atelier: { decouverte: 'Ouvert dès le départ.', source: 'Raid Nefarian/src' },
  },
  {
    id: 'raid-dernier-tableau', nom: 'Le Dernier Tableau', genre: 'Raid à vingt, tank principal', acces: 'connu',
    accroche: 'Un théâtre s’est levé cette nuit et il marche vers la ville. Son projecteur te cherche.',
    lueur: '#ffd070', decor: 'theatre', motif: { notes: [0, 6, 11], timbre: 'corde' },
    etat: 'jouable', entree: { type: 'iframe', src: 'modes/raid-dernier-tableau/index.html' },
    atelier: { decouverte: 'Ouvert dès le départ.', source: 'outbinched-raid-dernier-tableau, 30/12' },
  },
  {
    id: 'willow', nom: 'Willow the Dreamer', genre: 'Vol et herboristerie', acces: 'secret',
    accroche: 'Son corps dort dans la clairière. Le reste est sorti prendre l’air.',
    lueur: '#a5e06a', decor: 'willow', motif: { notes: [0, 4, 9], timbre: 'souffle' },
    etat: 'attendu', entree: { type: 'iframe', src: 'modes/willow/index.html' },
    atelier: { decouverte: 'Condition non écrite dans les docs.', source: 'Willow_The_Dreamer.md' },
  },
  {
    id: 'accalmie', nom: 'L’Accalmie', genre: 'Promenade', acces: 'secret',
    accroche: 'Une plaine, du vent, et rien qui te réclame.',
    lueur: '#bfe8ff', decor: 'accalmie', motif: { notes: [0, 7, 9], timbre: 'souffle' },
    etat: 'jouable', entree: { type: 'module', load: () => import('./modes/accalmie') },
    options: [{ id: 'heure', nom: 'Heure', defaut: 'soir',
      choix: [{ id: 'matin', nom: 'Matin' }, { id: 'soir', nom: 'Soir' }, { id: 'nuit', nom: 'Nuit' }] }],
    atelier: { decouverte: 'Finir la campagne normale.', source: 'Accalmie.md' },
  },
  {
    id: 'venus', nom: 'Le Pèlerinage de Vénus', genre: 'Voyage intérieur', acces: 'secret',
    accroche: 'Le chemin est simple. C’est la maison au bout qui ne l’est pas.',
    lueur: '#f3a0c8', decor: 'venus', motif: { notes: [0, 3, 7], timbre: 'verre' },
    etat: 'attendu', entree: { type: 'iframe', src: 'modes/venus/index.html' },
    atelier: { decouverte: 'Première visite du salon après la fin de l’arc de Willow.', source: 'Venus_Pelerinage.md' },
  },
  {
    id: 'reliquaire', nom: 'Le Reliquaire des Légendes', genre: 'Escouade, collection et butin', acces: 'secret',
    accroche: 'Une escouade, un boss, et la pièce que personne n’a encore vue tomber.',
    lueur: '#c07aff', decor: 'reliquaire', motif: { notes: [0, 6, 12], timbre: 'verre' },
    etat: 'concept',
    atelier: { decouverte: 'À trancher. Le nom aussi est provisoire.', source: 'Idees_Futures_V2, idée 18' },
  },
  {
    id: 'courte-binch', nom: 'La Courte Binch', genre: 'Course-poursuite', acces: 'secret',
    accroche: 'Tu as perdu au tirage. Va chercher le T-Rex. À pied.',
    lueur: '#ffd23f', decor: 'binch', motif: { notes: [0, 2, 5], timbre: 'cuivre', rythme: 'tambour' },
    etat: 'concept',
    atelier: { decouverte: 'À trancher. Titre proposé par Claude.', source: 'Le_Chantier_Et_GoodMorningVietnam.md' },
  },
  {
    id: 'gabarit', nom: 'Gabarit de branchement', genre: 'Outil d’atelier', acces: 'secret', outil: true,
    accroche: 'Un mode vide qui parle au cockpit. Il sert de modèle pour brancher les autres.',
    lueur: '#9fb4c8', decor: 'gabarit', motif: { notes: [0, 2, 4], timbre: 'corde' },
    etat: 'jouable', entree: { type: 'iframe', src: 'modes/gabarit/index.html' },
    options: [{ id: 'message', nom: 'Message d’accueil', atelier: true, defaut: 'court',
      choix: [{ id: 'court', nom: 'Court' }, { id: 'long', nom: 'Long' }] }],
    atelier: { decouverte: 'Atelier seulement.', source: 'BRANCHER-UN-MODE.md' },
  },
];

export const parId = new Map(MODES.map((m) => [m.id, m]));

/** Options réellement transmises : les réglages d'atelier restent à leur défaut en vue joueur. */
export function optionsPour(mode: Mode, choisies: Record<string, string>, atelier: boolean): Record<string, string> {
  const out: Record<string, string> = {};
  for (const o of mode.options ?? []) {
    const v = choisies[o.id];
    out[o.id] = (!o.atelier || atelier) && o.choix.some((c) => c.id === v) ? v : o.defaut;
  }
  return out;
}
