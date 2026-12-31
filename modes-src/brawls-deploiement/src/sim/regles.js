// Réglages. Origine indiquée : [doc] = valeur validée dans l'archive, [calage] = choix de ce prototype, à sentir en jeu.
export const DT = 1 / 60;
export const ECHELLE = 1 / 16;          // [calage] px du prototype HTML -> unités de terrain (rapports entre unités préservés)
export const R = {
  manaMax: 10, manaDepart: 5,           // [doc] prototype HTML : manaMax = 10, manaCur = 5
  manaRegen: 0.62, manaVeine: 0.14,     // [calage] le HTML donnait 0.9/s contre des vagues ; ici l'adversaire a la même économie
  main: 4, taille: 8,                   // [doc] main de 4 ; armée de 8 + 1 héros obligatoire (armyRules)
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
  capacite: 1.5,                        // [calage] les fiches historiques visaient des ennemis à 60 PV, ici les unités en ont le double
  ivresseMax: 6, ivresseDegats: 0.07, ivresseEsquive: 0.045, // [calage] Ivresse Martiale, jamais chiffrée dans le canon
  chaine: 0.35, chaineDegats: 26,       // [calage] Réaction en Chaîne, jamais chiffrée dans le canon
  horizon: 0.09, horizonMax: 4,         // [calage] Horizon Sans Fin, jamais chiffré dans le canon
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

/** Les douze héros. Noms, effets et stats [doc] : Phase 4, roster v2, 9_Legendaires, Ultimes, Heros_Mythiques, BRIEFING_CODEX §72 à 198.
 *  Recharges [doc] pour Ranulf q/e, Sanchez, Grimjaw et Ruumba q ; le reste, et les stats des trois Mythiques, [calage].
 *  Format stable : q/e/r = [nom, texte, recharge, geste, durée du geste, instant de l'effet, pictogramme]. */
export const KITS = {
  sevan_leader: { pv: 140, atk: 18, vit: 1, repos: 16, q: ['Corde d’Assurage', 'Accroche un ennemi et le tire jusqu’à toi.', 8, 'lance', 0.52, 0.3, 'corde'], e: ['Prise Ferme', 'Un ennemi choisi ne peut plus frapper que toi, 3 s.', 12, 'garde', 0.58, 0.2, 'cible'], r: ['Corde Tendue', 'Lié à un allié 8 s : s’il va tomber, tu le ramènes avec 30 % de PV.', 45, 'leve', 0.72, 0.3, 'lien'] },
  grimjaw_leader: { pv: 190, atk: 14, vit: 0.85, repos: 18, q: ['Frappe Directe', 'Un coup, très fort. Il peut rater.', 6, 'ecrase', 0.72, 0.4, 'coup'], e: ['Rugissement', 'Effroi : fige les ennemis proches et casse leurs coups.', 12, 'cri', 0.6, 0.22, 'cri'], r: ['Le Douzième Coup', 'Rend chaque coup encaissé depuis 10 s.', 40, 'ecrase', 1.4, 0.98, 'douze'] },
  sanchez_leader: { pv: 85, atk: 24, vit: 1.2, repos: 20, q: ['Basse Fréquence', 'Soigne les alliés autour de toi.', 7, 'leve', 0.5, 0.24, 'soin'], e: ['Chute de Rythme', 'Ralentit une zone de 40 %.', 10, 'lance', 0.46, 0.22, 'onde'], r: ['Le Silence Retombe', 'Silence… puis l’onde.', 45, 'leve', 0.7, 0.3, 'silence'] },
  halgrim_leader: { pv: 175, atk: 15, vit: 0.9, repos: 18, q: ['Coup de Bouclier', 'Charge, repousse, étourdit. Aucun dégât.', 8, 'garde', 0.4, 0.16, 'ecu'], e: ['Renforce', 'Un allié subit 35 % de moins, 5 s.', 12, 'leve', 0.5, 0.24, 'renfort'], r: ['Jamais Brisé', '5 s : moitié moins de dégâts, plus rien ne t’arrête.', 45, 'garde', 0.6, 0.2, 'ecuor'] },
  grindlewick_leader: { pv: 90, atk: 22, vit: 1.1, repos: 19, q: ['Bricole Explosive', 'Une bombe lancée, dégâts de zone.', 6, 'lance', 0.5, 0.28, 'bombe'], e: ['Piège Posé', 'S’arme en 0,8 s, attend 12 s.', 11, 'sol', 0.5, 0.24, 'piege'], r: ['Ça Va Sûrement Marcher', 'Boum, surcharge ou panne : le hasard choisit, toujours pour toi.', 40, 'leve', 0.68, 0.38, 'de'] },
  elowen_leader: { pv: 120, atk: 10, vit: 1, repos: 18, soin: 18, q: ['Soin Ciblé', 'Un gros soin sur l’allié le plus blessé.', 6, 'leve', 0.54, 0.28, 'soin'], e: ['Racines Retenues', 'Cloue un ennemi sur place.', 10, 'lance', 0.48, 0.26, 'racine'], r: ['Racines Profondes', 'Soigne une zone qui grandit tant qu’un allié y reste.', 45, 'sol', 0.7, 0.34, 'foret'] },
  kestrel_leader: { pv: 110, atk: 19, vit: 1.25, repos: 20, q: ['Tir Précis', 'Un trait, longue portée.', 5, 'estoc', 0.38, 0.2, 'trait'], e: ['Élan', 'Bond court et rapide.', 5, 'estoc', 0.1, 0.02, 'elan'], r: ['L’Horizon M’Appelle', 'Traverse la ligne sans s’arrêter et frappe tout.', 40, 'estoc', 0.3, 0.16, 'horizon'] },
  isolde_leader: { pv: 100, atk: 21, vit: 1, repos: 20, q: ['Frappe Calculée', 'Vise là où la cible sera. +50 % si elle bouge.', 5, 'lance', 0.46, 0.24, 'mire'], e: ['Application', 'Un sceau : Rupture mord +25 %.', 9, 'lance', 0.42, 0.2, 'sceau'], r: ['Le Compte Est Fait', 'Scelle tous les ennemis alentour.', 42, 'leve', 0.72, 0.4, 'compte'] },
  ruumba_leader: { pv: 160, atk: 13, vit: 0.9, repos: 18, q: ['Frappe au Sol', 'Onde de choc autour de toi.', 8, 'sol', 0.6, 0.24, 'seisme'], e: ['Battement Continu', 'Les alliés proches frappent 12 % plus fort, 6 s.', 13, 'leve', 0.5, 0.24, 'tambour'], r: ['Trois Cents Ans de Rythme', 'Une zone qui monte, 8 s durant.', 45, 'sol', 0.8, 0.38, 'crescendo'] },
  grum_mythic: { pv: 215, atk: 12, vit: 0.95, repos: 24, soin: 24, mythique: true, q: ['Pluie de Mafé', 'Une flaque qui ralentit l’ennemi et nourrit les tiens.', 9, 'lance', 0.6, 0.32, 'bol'], e: ['Souffle des Rêves', 'Endort devant toi. Un coup réveille.', 14, 'souffle', 0.8, 0.45, 'sommeil'], r: ['Sève Nourricière', 'Tu t’enracines, tout le monde guérit.', 48, 'leve', 0.8, 0.4, 'foret'] },
  sevan_mythic: { pv: 125, atk: 27, vit: 1.32, repos: 25, mythique: true, q: ['Éboulis', 'Une coulée de roches droit devant.', 7, 'ecrase', 0.5, 0.26, 'roches'], e: ['Saut du Chamois', 'Don Mythique : bondit par-dessus tout et retombe en piqué. Une fois par possession.', 22, 'saut', 0.22, 0.16, 'saut'], r: ['Avalanche', 'La neige dévale et ensevelit.', 45, 'leve', 0.8, 0.45, 'neige'] },
  flo_mythic: { pv: 200, atk: 20, vit: 1.05, repos: 25, mythique: true, q: ['Lancer de Chope', 'Trempe : l’ennemi frappe et court moins.', 7, 'lance', 0.44, 0.24, 'chope'], e: ['Cul Sec', 'Trois paliers d’Ébriété et un peu de soin.', 12, 'boit', 0.7, 0.45, 'boire'], r: ['Poing de l’Ivrogne', 'Une rafale de coups que personne ne voit venir.', 42, 'poing', 0.3, 0.12, 'poing'] },
};
/** Geste des unités Rares et plus quand on les possède (une seule capacité, liée au rôle). */
export const GESTES = {
  tank: ['Tenir la ligne', 'Provoque les ennemis proches et réduit les dégâts subis.', 10], dps: ['Coup appuyé', 'Une frappe à 260 %.', 7],
  healer: ['Soin d’urgence', 'Gros soin sur l’allié le plus blessé.', 9], support: ['Relance', 'Les alliés proches frappent et courent plus vite.', 12],
};
/** Nom, butin, mana et PV/dégâts des ennemis de campagne : data/campagne.js [doc]. Le reste règle l'adversaire d'escarmouche [calage]. */
export const DIFFICULTES = {
  facile: { nom: 'Facile', regen: 0.8, hesite: [1.6, 3.4], bruit: 5, butin: 0.6, mana: 2 },
  normal: { nom: 'Normal', regen: 1, hesite: [0.5, 1.5], bruit: 2.2, butin: 1, mana: 0 },
  difficile: { nom: 'Difficile', regen: 1.16, hesite: [0.3, 0.7], bruit: 0.6, butin: 1.6, mana: 0 },
  cauchemar: { nom: 'Cauchemar', regen: 1.32, hesite: [0.2, 0.45], bruit: 0.3, butin: 2.5, mana: -1, rang: 6 },
};
