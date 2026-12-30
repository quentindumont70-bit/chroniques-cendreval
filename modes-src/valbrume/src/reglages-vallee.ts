/**
 * Tous les choix artistiques de la vallée qui se changent sans toucher au moteur : lumière, densités, noms, habitants, répliques.
 * Les couleurs, elles, sont dans rampes.ts. Aucun import three : ce fichier est lu aussi par les tests.
 */
export const REGLAGES_VALLEE = {
  /** Proposition de nom, à valider : le lieu où la journée n'a jamais fini. */
  nom: 'Le Jour retenu',
  /** Direction VERS le soleil (x est, y haut, z sud). */
  soleil: [.62, .7, -.28] as [number, number, number],
  couleurSoleil: '#ffeec0', forceSoleil: 2.6,
  /** Vitesse des nuages et du vent : 1 = réglage livré, 0 = journée figée. */
  vent: 1,
  /** Lignes de pixels peints à l'écran : 270 = très gros pixels, 540 = fin. */
  lignes: 370,
  /** Damier entre deux teintes voisines, 0 = aplats nets, 1 = réglage livré. */
  tramage: 1,
  /** Trait sombre autour des formes proches, 0 à 1. */
  contour: 1,
  /** Part de fleurs dans l'herbe, 0 à 1. */
  fleurs: .5,
  habitants: true,
};
/** Gestes : que fait la personne ? */
export const GESTE = {debout: 0, balai: 1, hache: 2, marche: 3, assis: 4, houe: 5, course: 6, linge: 7} as const;
export const OUTIL = {rien: 0, balai: 6, hache: 7, houe: 8, panier: 9, canne: 10} as const;
export type Corps = 'femme' | 'homme' | 'ancien' | 'enfant';
export type Teinte = 'bleu' | 'moutarde' | 'prune' | 'sauge' | 'crepi' | 'laine' | 'bois' | 'tuile';
export type Habitant = {id: string; nom?: string; corps: Corps; /** écart au chemin, puis z */ x: number; z: number; cap: number; geste: keyof typeof GESTE; outil?: keyof typeof OUTIL; habit: Teinte; second: Teinte; cheveux: 'bois' | 'laine' | 'moutarde' | 'tuile';
  /** Répliques, dites dans l'ordre puis en boucle. Sans réplique, la personne ne se laisse pas interrompre. */ dit?: string[]; /** marche : va jusqu'à ce z puis revient */ vers?: number; /** course : rayon de la ronde */ ronde?: number; /** ajouté au sol, en mètres */ hauteur?: number};
const PI = Math.PI;
/** Le ton : personne ne s'étonne de la journée qui dure. On remarque plutôt la torche allumée en plein midi. */
export const HABITANTS: Habitant[] = [
  {id: 'lavandiere', nom: 'Ysolde · lavandière', corps: 'femme', x: 6.1, z: -117.2, cap: PI, geste: 'linge', habit: 'bleu', second: 'crepi', cheveux: 'tuile', dit: ['« Une torche, en plein midi ? D’où sortez-vous, vous ? »', '« Le linge ne sèche jamais tout à fait. On s’y fait. Il sent le soleil. »']},
  {id: 'balayeuse', nom: 'Berthe · devant sa porte', corps: 'femme', x: -4.7, z: -114.8, cap: .6, geste: 'balai', outil: 'balai', habit: 'prune', second: 'moutarde', cheveux: 'laine', dit: ['« Je balaie ce seuil depuis ce matin. Ça fait long, un matin. »', '« Le gardien du pont ne vous a rien fait ? Il saluait, avant. »']},
  {id: 'bucheron', nom: 'Colin · bûcheron', corps: 'homme', x: 4.85, z: -136.4, cap: -PI / 2, geste: 'hache', outil: 'hache', habit: 'sauge', second: 'bois', cheveux: 'bois', dit: ['« Du bois pour l’hiver. Il finira bien par venir, l’hiver. »', '« Ma pile ne descend pas. Elle ne monte pas non plus, remarquez. »']},
  {id: 'commere-1', nom: 'Aude · au puits', corps: 'femme', x: 5.6, z: -153.1, cap: 0, geste: 'debout', outil: 'panier', habit: 'moutarde', second: 'laine', cheveux: 'bois', dit: ['« Plus personne ne tire l’eau du puits. Elle remonte toute seule. »', '« Penchez-vous, si ça vous chante. Moi, je n’écoute plus. »']},
  {id: 'commere-2', corps: 'femme', x: 5.9, z: -154.9, cap: PI, geste: 'debout', habit: 'sauge', second: 'prune', cheveux: 'moutarde'},
  {id: 'pecheur', nom: 'Le vieux Garin', corps: 'ancien', x: 8.2, z: -92.1, cap: 0, geste: 'assis', outil: 'canne', habit: 'bleu', second: 'bois', cheveux: 'laine', hauteur: -.35, dit: ['« Chut. Il va mordre. Il va mordre depuis tout à l’heure. »', '« De l’autre côté de la porte, il fait nuit, non ? Je m’en doutais. »']},
  {id: 'paysan-1', corps: 'homme', x: 22, z: -116, cap: .4, geste: 'houe', outil: 'houe', habit: 'crepi', second: 'bleu', cheveux: 'moutarde'},
  {id: 'paysan-2', corps: 'homme', x: 26, z: -119, cap: .9, geste: 'houe', outil: 'houe', habit: 'moutarde', second: 'bois', cheveux: 'bois'},
  {id: 'paysan-3', corps: 'femme', x: -21, z: -113, cap: 2.4, geste: 'houe', outil: 'houe', habit: 'prune', second: 'laine', cheveux: 'bois'},
  {id: 'enfant-1', corps: 'enfant', x: -6.6, z: -149.5, cap: 0, geste: 'course', ronde: 1.9, habit: 'tuile', second: 'bois', cheveux: 'moutarde'},
  {id: 'enfant-2', corps: 'enfant', x: -6.6, z: -149.5, cap: 2.1, geste: 'course', ronde: 1.9, habit: 'bleu', second: 'bois', cheveux: 'bois'},
  {id: 'enfant-3', nom: 'La ronde des enfants', corps: 'enfant', x: -6.6, z: -149.5, cap: 4.2, geste: 'course', ronde: 1.9, habit: 'moutarde', second: 'sauge', cheveux: 'tuile', dit: ['« Mille quatre cent douze ! Mille quatre cent treize ! On compte les tours. »', '« Tu peux jouer aussi, mais on ne s’arrête pas. »']},
  {id: 'marcheur-1', corps: 'homme', x: 1.2, z: -108, vers: -160, cap: 0, geste: 'marche', outil: 'panier', habit: 'bleu', second: 'moutarde', cheveux: 'bois'},
  {id: 'marcheuse-2', corps: 'femme', x: -1.2, z: -158, vers: -112, cap: 0, geste: 'marche', outil: 'panier', habit: 'sauge', second: 'crepi', cheveux: 'moutarde'},
  {id: 'ancien', nom: 'Doyen Anselme', corps: 'ancien', x: -5.3, z: -131.4, cap: -PI / 2, geste: 'assis', habit: 'prune', second: 'laine', cheveux: 'laine', hauteur: -.2, dit: ['« Quel jour sommes-nous ? Le même, je crois. C’était un beau jour. Alors on l’a gardé. »', '« L’anneau s’est brisé, là-haut, et le château a poussé dedans. Ou l’inverse. J’étais jeune. »', '« Éteignez donc cette torche, vous allez nous faire venir le soir. »']},
  {id: 'marchande', nom: 'Perrine · étal de pommes', corps: 'femme', x: 9.6, z: -121.6, cap: PI / 2, geste: 'debout', habit: 'tuile', second: 'crepi', cheveux: 'bois', dit: ['« Des pommes ? Elles sont mûres depuis toujours. »', '« Gardez votre or. Je ne saurais pas quand le dépenser. »']},
];
export type Bete = {espece: 'mouton' | 'poule' | 'chien' | 'chat'; x: number; z: number; r: number; hauteur?: number};
/** r : rayon où la bête vagabonde. */
export const BETES: Bete[] = [
  ...([[17, -106], [20, -109], [23, -105.5], [19, -112.5], [25, -110], [15.5, -110], [28, -107], [22, -113.5]] as const).map(([x, z]) => ({espece: 'mouton' as const, x, z, r: 1.6})),
  ...([[-15, -111], [-18, -108], [-13.5, -107.5]] as const).map(([x, z]) => ({espece: 'mouton' as const, x, z, r: 1.4})),
  ...([[-5.2, -124.6], [-6.1, -126], [-4.4, -126.4], [-6.8, -124.4], [5.9, -141], [6.8, -140], [5.2, -139.6]] as const).map(([x, z]) => ({espece: 'poule' as const, x, z, r: 1.1})),
  {espece: 'chien', x: -4.3, z: -133.2, r: 0}, {espece: 'chat', x: 5.9, z: -124.7, r: 0, hauteur: .86},
];
