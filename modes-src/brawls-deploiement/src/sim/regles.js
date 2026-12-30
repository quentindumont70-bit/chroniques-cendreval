// Réglages. Origine indiquée : [doc] = valeur validée dans l'archive, [calage] = choix de ce prototype, à sentir en jeu.
export const DT = 1 / 60;
export const ECHELLE = 1 / 16;          // [calage] px du prototype HTML -> unités de terrain (rapports entre unités préservés)
export const R = {
  manaMax: 10, manaDepart: 5,           // [doc] prototype HTML : manaMax = 10, manaCur = 5
  manaRegen: 0.62, manaVeine: 0.14,     // [calage] le HTML donnait 0.9/s contre des vagues ; ici l'adversaire a la même économie
  main: 4, taille: 5,                   // [doc] main de 4 ; [V5] équipe de 5
  totemPv: 1000, totemArmure: 0.55, totemAtk: 20, // le Totem encaisse 55 % des coups
  sursaut: [0.66, 0.33], sursautDegats: 40, sursautMana: 3, // à ces seuils, il repousse l'assaut et rend du mana : une partie se renverse
  totemPortee: 6.5,
  tourAtk: 9, tourPortee: 6, tourCadence: 0.9,
  capture: 2.4, plafond: 14,
  finNormale: 180, finMax: 270,         // surtension puis décision aux PV de Totem
  parade: 0.22, etourdi: 2.2, riposte: 2, // [doc] Phase5_Roster : valeurs Souls de Brawls
  endurance: 100, enduranceRegen: 30, coutEsquive: 26, coutFrappe: 9, coutCompetence: 0,
  invulnerable: 0.3, dureeEsquive: 0.42,
  fenetre: 30, fenetres: 2,             // [doc] possession des Rares et plus : 30 s de bascule libre, 1 à 2 fois
  retourHeros: 16,
  dot: 3, ralenti: 2.5,                 // [doc] dot 3 s dans le HTML ; ralenti non chiffré -> [calage]
};
/** Écarts assumés avec les fiches d'origine, mesurés sur des duels d'IA (outils/duels.mjs). Les fiches, elles, ne bougent pas. */
export const CALAGE = {
  soin: 0.52,       // les soigneurs gagnaient 62 à 73 % des duels
  tankPv: 1.27,
  unites: { ossuar: { pv: 1.22, atk: 1.15 }, bulmog: { pv: 1.12, atk: 1.4 }, sevan: { pv: 1.15, atk: 1.25 }, skarn: { pv: 1.24, atk: 1.16 }, grubnak: { atk: 1.3 }, gorlok: { atk: 1.1 }, thornbark: { atk: 1.15 }, kevin: { pv: 1.15, atk: 1.2 }, rooke: { pv: 1.3, atk: 1.6 }, lysander: { pv: 0.9, atk: 0.78 }, fizzwick: { atk: 0.68 }, marrow: { atk: 0.84 }, tumba: { pv: 1.15, atk: 1.25 } },
};
/** Courbes de progression [doc] Missions_Progression.json, exposant 0.059 validé le 25/07. */
export const niveauDepuisXp = (xp) => Math.floor(0.9 * Math.pow(Math.max(0, xp), 0.62)) + 1;
export const xpPourNiveau = (n) => (n <= 1 ? 0 : Math.pow((n - 1) / 0.9, 1 / 0.62));
export const multNiveau = (n) => 1 + 0.6 * (1 - 1 / Math.pow(Math.max(1, n), 0.059));

/** Talents : un choix à chaque palier, repensable à volonté. Noms et valeurs proposés par ce prototype. */
export const PALIERS = [5, 20];
export const TALENTS = {
  tank: [[
    { id: 'peau', nom: 'Peau de tambour', texte: '+18 % de PV.' },
    { id: 'serre', nom: 'Dents serrées', texte: 'Sous la moitié de ses PV, subit 20 % de dégâts en moins.' },
    { id: 'rang', nom: 'Premier rang', texte: 'Arrive avec un bouclier égal à 22 % de ses PV.' }], [
    { id: 'rancune', nom: 'Rancune', texte: 'Renvoie 18 % des coups de mêlée reçus.' },
    { id: 'ancrage', nom: 'Point d’ancrage', texte: 'Capture deux fois plus vite.' },
    { id: 'dernier', nom: 'Dernier service', texte: 'En tombant, soigne de 18 % les alliés proches.' }]],
  dps: [[
    { id: 'lourde', nom: 'Main lourde', texte: '+12 % de dégâts.' },
    { id: 'cadence', nom: 'Main leste', texte: '+13 % de cadence.' },
    { id: 'allonge', nom: 'Allonge', texte: '+15 % de portée, +10 % de vitesse.' }], [
    { id: 'casse', nom: 'Casse-Totem', texte: '+40 % de dégâts aux Totems.' },
    { id: 'finisseur', nom: 'Finisseur', texte: '+30 % sur les cibles sous 35 % de PV.' },
    { id: 'souffle', nom: 'Second souffle', texte: 'Une élimination rend 25 % de ses PV.' }]],
  healer: [[
    { id: 'mains', nom: 'Mains sûres', texte: '+15 % de soin.' },
    { id: 'semelles', nom: 'Semelles souples', texte: '+22 % de vitesse.' },
    { id: 'coeur', nom: 'Cœur solide', texte: '+25 % de PV.' }], [
    { id: 'deborde', nom: 'Trop-plein', texte: '40 % du soin en trop devient un bouclier.' },
    { id: 'deux', nom: 'Deux bols', texte: 'Soigne un second allié à 45 %.' },
    { id: 'purge', nom: 'Mains propres', texte: 'Son soin retire poison et ralentissement.' }]],
  support: [[
    { id: 'voix', nom: 'Portée de voix', texte: '+30 % de rayon d’effet.' },
    { id: 'coeur', nom: 'Cœur solide', texte: '+25 % de PV.' },
    { id: 'cadence', nom: 'Main leste', texte: '+13 % de cadence.' }], [
    { id: 'crescendo', nom: 'Crescendo', texte: 'Son effet (aura, ralenti ou voile) gagne 30 %.' },
    { id: 'marche', nom: 'Pas de marche', texte: 'Les alliés proches avancent 12 % plus vite.' },
    { id: 'casse', nom: 'Casse-Totem', texte: '+40 % de dégâts aux Totems.' }]],
};
export const famille = (role) => (role.startsWith('dps') ? 'dps' : role);

/** Mécanique propre à chaque unité [doc] Refonte_Kits_Roster_Tactique.md ; intensités [calage]. */
export const PROPRE = {
  gorlok: 'Provocation : attire les coups.', grumsh: 'Chaque coup reçu l’endurcit (jusqu’à −30 %).', bramm: 'Chaque coup use l’armure de la cible.',
  korrin: 'Marque sa cible : toute l’armée lui inflige +20 %.', kevin: 'Critique 22 %.', fizzwick: 'Chaque fiole a un effet imprévu.',
  cinderpocket: 'Plus il attend, plus le tir suivant cogne.', marrow: 'Vole 25 % des dégâts en vie.', ossuar: 'Sous 40 % de PV, plus rien ne l’arrête.',
  sevan: 'Insensible aux ralentissements.', maribel: 'Soigne l’allié le plus blessé.', willow: 'Empoisonne pendant 3 s.', thornbark: 'Immobile, il s’enracine (jusqu’à −35 %).',
  widesky: 'Critique 14 %.', yuna: 'Critique 18 %, très longue portée.', rooke: 'Aura : +12 % de dégâts.', lysander: 'Tous les 4 coups, une nova.', brenna: 'Le soin le plus puissant.',
  tumba: 'Ralentit de 35 %.', fenwick: 'Aura : +15 % de dégâts.', sylve: 'Soigneuse mobile.', brann: 'Soigne au cœur de la mêlée.', veranne: 'Pose un voile de 25 PV.',
  mc_krash: 'Frappe régulière à distance.', skarn: 'Aucun artifice : il cogne.', grubnak: 'Aucun artifice : il encaisse.', bulmog: 'Le plus lourd. C’est tout.',
};

/** Héros branchés. Stats de possession et kits [doc] : Phase 4 (Ranulf, Grimjaw, Sanchez), roster v2, 9_Legendaires, Ultimes ; chiffres des capacités [calage]. */
export const KITS = {
  sevan_leader: { pv: 140, atk: 18, vit: 1, repos: 16, q: ['Corde d’Assurage', 'Tire un ennemi à portée d’épée.', 7], e: ['Prise Ferme', 'Les ennemis proches n’en ont plus qu’après toi.', 12], r: ['Corde Tendue', 'Le prochain allié qui va tomber est ramené vers toi avec 30 % de PV.', 45] },
  grimjaw_leader: { pv: 190, atk: 14, vit: 0.85, repos: 18, q: ['Frappe Directe', 'Un coup, très fort.', 5], e: ['Rugissement', 'Fige brièvement les ennemis proches.', 14], r: ['Le Douzième Coup', 'Rend tous les coups encaissés depuis 10 s.', 40] },
  sanchez_leader: { pv: 85, atk: 24, vit: 1.2, repos: 20, q: ['Basse Fréquence', 'Soigne les alliés autour de toi.', 8], e: ['Chute de Rythme', 'Ralentit une zone.', 12], r: ['Le Silence Retombe', 'Silence… puis l’onde.', 42] },
  halgrim_leader: { pv: 175, atk: 15, vit: 0.9, repos: 18, q: ['Coup de Bouclier', 'Charge, repousse, étourdit.', 7], e: ['Renforce', 'L’allié le plus blessé subit 40 % de moins.', 12], r: ['Jamais Brisé', 'Six secondes à encaisser sans plier.', 45] },
  kestrel_leader: { pv: 110, atk: 19, vit: 1.25, repos: 20, q: ['Tir Précis', 'Une flèche, longue portée.', 5], e: ['Élan', 'Bond court.', 5], r: ['L’Horizon M’Appelle', 'Traverse la ligne en frappant tout.', 40] },
  isolde_leader: { pv: 100, atk: 21, vit: 1, repos: 20, q: ['Frappe Calculée', 'Vise là où la cible sera.', 5], e: ['Application', 'Marque de magie : Rupture mord plus fort.', 9], r: ['Le Compte Est Fait', 'Marque tous les ennemis alentour.', 42] },
};
/** Geste des unités Rares et plus quand on les possède (une seule capacité, liée au rôle). */
export const GESTES = {
  tank: ['Tenir la ligne', 'Provoque les ennemis proches et réduit les dégâts subis.', 10], dps: ['Coup appuyé', 'Une frappe à 260 %.', 7],
  healer: ['Soin d’urgence', 'Gros soin sur l’allié le plus blessé.', 9], support: ['Relance', 'Les alliés proches frappent et courent plus vite.', 12],
};
export const DIFFICULTES = {
  facile: { nom: 'Facile', regen: 0.8, hesite: [1.6, 3.4], bruit: 5, butin: 0.6 },
  normal: { nom: 'Normal', regen: 1, hesite: [0.5, 1.5], bruit: 2.2, butin: 1 },
  difficile: { nom: 'Difficile', regen: 1.16, hesite: [0.3, 0.7], bruit: 0.6, butin: 1.6 },
};
