// Les douze combattants. PV, portées, dégâts et recharges : pack chiffré du roster « Arène ».
// cap[0] = signature, cap[1..2] = secondaires (null = emplacement vide dans le pack), cap[3] = ultime.
// vise : 'tir' (réticule), 'sol' (point au sol), 'soi', 'charge' (maintenir puis relâcher), 'allie' (tir sur un allié).
const c = (nom, cd, vise, resume, p = {}) => ({ nom, cd, vise, resume, ...p });
export const HEROS = {
  grunda: { nom: 'Grunda', titre: 'le Bouclier de Forge', role: 'tank', famille: 'libre', pv: 400, vit: 1, ech: 1.02, coul: '#e08a3c', phrase: 'La mine s\'est effondrée sur moi une fois. Ça ne se reproduira pas.',
    arme: { nom: 'Marteau de Forge', type: 'melee', por: 4, deg: 70, cad: 1 },
    cap: [c('Frappe de Bouclier', 10, 'tir', 'Charge courte. De face, repousse et étourdit.', { por: 10, deg: 40, pousse: 6, etourdi: 0.8 }), c('Mur de Forge', 16, 'sol', 'Dresse un mur qui arrête les tirs et les corps ennemis.', { por: 9, l: 6, h: 3, pv: 700, duree: 8 }), c('Encaisse', 14, 'soi', 'Réduit de 40 % les dégâts reçus.', { reduc: 0.4, duree: 4 }), c('Séisme de Forge', 110, 'soi', 'Le sol tremble, puis étourdit tout le monde autour.', { r: 12, tele: 0.8, etourdi: 2.5, deg: 60 })] },
  cassian: { nom: 'Cassian', titre: 'Garde-Serment', role: 'tank', famille: 'mandate', pv: 400, vit: 1, ech: 1.04, coul: '#4d7fd6', phrase: 'Je t\'ai vu. À partir de maintenant, c\'est moi que tu regardes.',
    arme: { nom: 'Lame de Serment', type: 'melee', por: 3.5, deg: 50, cad: 1.5 },
    cap: [c('Marque du Serment', 14, 'tir', 'Marque un ennemi : Cassian encaisse une part de ce qu\'il inflige aux siens.', { por: 22, duree: 6, redir: 0.4, r: 15, vproj: 34 }), c('Ligne de Défense', 12, 'soi', 'Zone où les alliés subissent 30 % de dégâts en moins.', { r: 7, reduc: 0.3, duree: 5 }), c('Avancée Assurée', 10, 'soi', 'Bouclier devant soi, en avançant plus vite.', { pv: 400, duree: 3, vit: 0.25 }), c('Serment Inébranlable', 120, 'soi', 'Presque increvable, il ralentit tout autour de lui mais frappe moins fort.', { duree: 8, reduc: 0.7, malus: 0.6, lent: 0.35, r: 10 })] },
  kessit: { nom: 'Kessit', titre: 'le Roc qui Marche', role: 'tank', famille: 'mandate', pv: 450, vit: 0.9, ech: 1.2, coul: '#9aa27e', phrase: 'Tu peux courir. Ça retarde juste le moment.',
    arme: { nom: 'Éclats de Roc', type: 'proj', por: 13, deg: 65, cad: 1, v: 19, grav: 9, r: 1.8 },
    cap: [c('Charge Écrasante', 12, 'tir', 'Longue charge. Dans le vide, il reste planté là.', { por: 16, deg: 70, pousse: 5, rate: 1.5 }), c('Pas Écrasant', 11, 'soi', 'Ses pas laissent une trace qui ralentit.', { duree: 5, r: 1.6, reste: 3, lent: 0.4 }), c('Peau de Pierre', 13, 'soi', 'Réduit de 45 % les dégâts reçus.', { reduc: 0.45, duree: 4 }), c('Avalanche', 100, 'sol', 'Une grande zone ralentit et broie ceux qui y restent.', { por: 18, r: 8, duree: 6, dps: 45, lent: 0.5 })] },
  vorga: { nom: 'Vorga', titre: 'Poing de Fer', role: 'tank', famille: 'endette', pv: 375, vit: 1, ech: 1.14, coul: '#c9452f', phrase: 'Un plan, c\'est bien. Un poing, c\'est plus rapide.',
    arme: { nom: 'Poings Cerclés', type: 'melee', por: 3, deg: 40, cad: 2 },
    cap: [c('Saisie Brutale', 13, 'tir', 'Attrape un ennemi tout droit et le ramène à soi.', { por: 9, deg: 30, etourdi: 0.6 }), c('Bond en Avant', 9, 'soi', 'S\'élance dans la direction du regard.', { por: 10 }), c('Rugissement', 12, 'soi', 'Frappe 35 % plus fort.', { deg: 0.35, duree: 5 }), c('Terrain de Chasse', 100, 'soi', 'Marque un terrain où lui et les siens frappent plus fort et courent plus vite.', { r: 12, duree: 10, deg: 0.4, vit: 0.25, degA: 0.15, vitA: 0.1 })] },
  isendra: { nom: 'Isendra', titre: 'l\'Œil de Spires', role: 'dps', famille: 'mandate', pv: 200, vit: 1, ech: 1.02, coul: '#b9a2ff', phrase: 'Une flèche, une leçon. Vous n\'en aurez besoin que d\'une.',
    arme: { nom: 'Arc de Spires', type: 'scan', por: 30, deg: 63, cad: 1.5, trait: 'fleche' },
    cap: [c('Flèche Perce-Lumière', 12, 'charge', 'Tir chargé qui traverse toute une ligne d\'ennemis.', { por: 33, deg: 120, charge: 1.2 }), c('Position Ancrée', 10, 'soi', 'Ne bouge plus, mais charge presque deux fois plus vite. Rappuyer pour lâcher.', { mult: 0.55, por: 36 }), c('Voile Arcanique', 14, 'soi', 'Disparaît un instant. Tirer rompt le voile.', { duree: 3 }), c('Jugement de Spires', 90, 'tir', 'Marque une cible : visible à travers les murs, elle prend 50 % de plus d\'Isendra.', { por: 36, duree: 10, deg: 0.5 })] },
  renn: { nom: 'Renn', titre: 'Court-Vent', role: 'dps', famille: 'endette', pv: 200, vit: 1.1, ech: 0.94, coul: '#e6c24a', phrase: 'Tu regardais devant toi. Mauvaise direction.',
    arme: { nom: 'Lames Jumelles', type: 'melee', por: 3, deg: 50, cad: 2, jet: { por: 12, deg: 28, v: 30 } },
    cap: [c('Estoc Furtif', 10, 'tir', 'Dévastateur dans le dos, médiocre de face.', { por: 4, dos: 160, face: 45 }), c('Bond', 8, 'soi', 'Déplacement rapide dans le sens de la course.', { por: 12 }), c('Fumée des Plaines', 13, 'soi', 'Un écran de fumée où l\'on ne vise plus.', { r: 5, duree: 4 }), c('Vent Debout', 95, 'soi', 'Bien plus vite, bien plus fort, et des Bonds à répétition.', { duree: 8, vit: 0.5, deg: 0.4, bond: 3 })] },
  wrenna: { nom: 'Wrenna', titre: 'Tube-Éclair', role: 'dps', famille: 'endette', pv: 225, vit: 1, ech: 0.8, coul: '#3fd0c4', phrase: 'Attends... non, ça, ça va vraiment exploser.',
    arme: { nom: 'Rafale de Boulons', type: 'proj', por: 18, deg: 18, cad: 5, v: 42 },
    cap: [c('Tir en Cloche', 8, 'tir', 'Grenade lobée. Vise où ils seront, pas où ils sont. Deux charges.', { por: 16, r: 3.5, deg: 90, bord: 45, v: 17, grav: 14, charges: 2 }), c('Mine Collante', 12, 'sol', 'Se pose à terre et saute au contact. Rappuyer la déclenche.', { por: 10, deg: 100, r: 4, duree: 20 }), null, c('Pluie de Ferraille', 100, 'sol', 'Un barrage tombe sur toute une place.', { por: 24, r: 7, duree: 4, dps: 55 })] },
  thraka: { nom: 'Thraka', titre: 'Canon-Sûr', role: 'dps', famille: 'endette', pv: 250, vit: 0.95, ech: 0.9, coul: '#d9704a', phrase: 'Je ne lance rien. Je pose, et je sais.',
    arme: { nom: 'Canon Sûr', type: 'proj', por: 26, deg: 85, cad: 1, v: 26, r: 0.8 },
    cap: [c('Charge Minière', 10, 'sol', 'Pose une charge à mèche courte.', { por: 14, meche: 1.5, r: 5, deg: 130, bord: 60 }), c('Tourelle de Forge', 15, 'sol', 'Installe une tourelle qui tire toute seule.', { por: 7, pv: 250, dps: 45, port: 17, duree: 12 }), null, c('Barrage de Forge', 100, 'soi', 'Plantée au sol, elle crache le feu devant elle.', { por: 15, cone: 40, dps: 110, duree: 5 })] },
  aveline: { nom: 'Aveline', titre: 'Trait-Sûr', role: 'dps', famille: 'libre', pv: 225, vit: 1, ech: 1, coul: '#f0b45a', phrase: 'Je ne rate pas. Je prends juste le temps qu\'il faut.',
    arme: { nom: 'Arbalète Trait-Sûr', type: 'scan', por: 22, deg: 40, cad: 2, trait: 'carreau' },
    cap: [c('Tir du Serment', 9, 'charge', 'Relâche pile dans l\'éclat doré : le tir est dévastateur.', { por: 30, charge: 1.4, fenetre: 0.25, deg: 200, hors: 70 }), c('Œil du Serment', 12, 'tir', 'Révèle le point faible d\'une cible : le prochain tir y fait 60 % de plus.', { por: 30, duree: 4, bonus: 0.6 }), null, c('Ligne de Front', 110, 'sol', 'Plante une bannière : les siens frappent 30 % plus fort. On peut l\'abattre.', { por: 6, r: 12, duree: 12, deg: 0.3, pv: 300 })] },
  sylwen: { nom: 'Sylwen', titre: 'Sève du Bosquet', role: 'support', famille: 'libre', pv: 250, vit: 1, ech: 1, coul: '#7bd66a', phrase: 'Reste debout encore une seconde. Une seule.',
    arme: { nom: 'Semences de Sève', type: 'proj', por: 18, deg: 30, cad: 2, v: 32, soin: 24 },
    cap: [c('Ronce Guidée', 9, 'allie', 'À lancer sur un allié : gros soin, puis régénération.', { por: 20, soin: 90, hot: 60, duree: 5, vproj: 28 }), c('Pluie Bienveillante', 12, 'sol', 'Une averse qui soigne ceux qui s\'y tiennent.', { por: 18, r: 6, duree: 8, hps: 35 }), c('Racines Protectrices', 14, 'allie', 'S\'enracine pour soigner et protéger un allié.', { por: 18, duree: 3, hps: 70, reduc: 0.3 }), c('Éveil du Bosquet', 110, 'soi', 'Toute l\'équipe proche se relève d\'un coup, et tient mieux.', { r: 15, soin: 200, reduc: 0.35, duree: 6 })] },
  nyxara: { nom: 'Nyxara', titre: 'Tisseuse d\'Âmes', role: 'support', famille: 'libre', pv: 225, vit: 1, ech: 1.02, coul: '#a86bff', phrase: 'Je ne guéris personne. Je fais juste les comptes.',
    arme: { nom: 'Fil d\'Âme', type: 'fil', por: 18, deg: 8, cad: 8, vol: 0.35 },
    cap: [c('Lien Spectral', 10, 'allie', 'Accroche un allié : la moitié des dégâts de Nyxara le soigne.', { por: 20, duree: 8, part: 0.5, mini: 20, vproj: 40 }), c('Brume Nécrotique', 12, 'sol', 'Un nuage qui ronge.', { por: 18, r: 5, duree: 6, dps: 40 }), c('Marche des Morts', 13, 'soi', 'Plus vite, et moins fragile.', { vit: 0.4, reduc: 0.25, duree: 4 }), c('Le Grand Registre', 110, 'soi', 'La moitié des dégâts de l\'équipe soigne le plus blessé.', { duree: 8, part: 0.5 })] },
  solenne: { nom: 'Solenne', titre: 'Voile-de-Spires', role: 'support', famille: 'mandate', pv: 225, vit: 1, ech: 1.02, coul: '#f2a7d8', phrase: 'Un bouclier, ça se brise. Un lien, ça se partage.',
    arme: { nom: 'Trait de Soie', type: 'proj', por: 20, deg: 30, cad: 2, v: 40, soin: 16 },
    cap: [c('Voile Partagé', 10, 'allie', 'Lie un allié au plus proche : ils partagent les coups, et en prennent moins.', { por: 20, duree: 8, reduc: 0.25, vproj: 40 }), c('Bouclier Léger', 11, 'allie', 'Un bouclier sur l\'allié visé, ou sur soi.', { por: 22, pv: 150, duree: 6 }), c('Pas Éthéré', 12, 'soi', 'Courte téléportation dans le sens de la course.', { por: 8 }), c('La Toile de Spires', 120, 'soi', 'Tous liés : chaque coup reçu se partage dans l\'équipe.', { duree: 6 })] },
};
export const ORDRE = ['grunda', 'cassian', 'kessit', 'vorga', 'isendra', 'renn', 'wrenna', 'thraka', 'aveline', 'sylwen', 'nyxara', 'solenne'];
for (const id of ORDRE) HEROS[id].id = id;
export const ROLES = { tank: 'Rempart', dps: 'Lame', support: 'Soutien' };
export const FAMILLES = { endette: 'Endettés', mandate: 'Mandatés', libre: 'Libres' };
export const DEPART = ['grunda', 'cassian', 'renn', 'sylwen'];
/** Objets de l'étal : ceux de l'extension du Bazar, adaptés à la vue première personne. Un seul par match, prêté. */
export const OBJETS = {
  sablier: { nom: 'Sablier Fêlé', cd: 40, coul: '#ffd98a', dit: 'Le temps ne s\'arrête jamais vraiment. Il fait juste semblant, un instant.', effet: 'Fige une petite zone : les ennemis dedans sont suspendus 1,5 s.', por: 16, r: 3.5, duree: 1.5 },
  fanion: { nom: 'Fanion d\'Appât', cd: 35, coul: '#ff8a5a', dit: 'Il ne ment pas très bien. C\'est bien pour ça qu\'on le croit.', effet: 'Planté au sol, il attire les coups des adversaires proches.', por: 10, r: 11, duree: 5, pv: 260 },
  cloche: { nom: 'Cloche de Brume', cd: 38, coul: '#a9c4e8', dit: 'Elle ne cache rien. Elle fait juste regarder ailleurs.', effet: 'Les ennemis de la zone ne voient plus que ce qui est tout près d\'eux.', por: 18, r: 8, duree: 5 },
  braise: { nom: 'Braise Partagée', cd: 32, coul: '#ff6a3a', dit: 'Une seule flamme, partagée entre deux mains.', effet: 'Lie un allié à toi : les dégâts de l\'un brûlent aussi autour de l\'autre.', por: 24, duree: 6, part: 0.35, r: 4 },
  encre: { nom: 'Encre de Vérité', cd: 28, coul: '#6f8cff', dit: 'Elle ne ment jamais sur ce qu\'elle révèle.', effet: 'Marque un ennemi : il prend 12 % de dégâts en plus, de tout le monde.', por: 30, duree: 4, v: 0.12 },
  metronome: { nom: 'Métronome de Guerre', cd: 36, coul: '#8affc8', dit: 'On ne demande jamais de frapper fort. Juste de frapper ensemble.', effet: 'Pendant 6 s, un temps fort toutes les 2 s : le premier coup de chaque allié proche y porte bien plus.', r: 12, duree: 6, bat: 2, bonus: 0.8 },
};
/** Cotes : la difficulté est un pari sur soi. Rien n'est jamais misé ni perdu. */
export const COTES = [
  { nom: 'Favori', gain: 1, niveau: 0, dit: 'Les parieurs te voient gagner.' },
  { nom: 'Serré', gain: 1.4, niveau: 1, dit: 'Personne ne sait. C\'est là qu\'on crie le plus.' },
  { nom: 'Outsider', gain: 2, niveau: 2, dit: 'On te donne perdant. À haute voix.' },
];
export const MODES = {
  melee: { nom: 'La Criée', court: 'Mêlée générale', regle: '6 contre 6. Première équipe à 40 éliminations.', but: 40, duree: 300, renait: 4, carte: 'cour' },
  duel: { nom: 'Chacun sa Dette', court: 'Chacun pour soi', regle: '6 combattants, aucun allié. Premier à 12 éliminations.', but: 12, duree: 300, renait: 3.5, carte: 'cour' },
  bannieres: { nom: 'Les Deux Bannières', court: 'Capture', regle: 'Vole la bannière adverse et ramène-la chez toi, où la tienne doit se trouver. 3 captures.', but: 3, duree: 420, renait: 5, carte: 'cour' },
  escorte: { nom: 'La Charrette', court: 'Escorte', regle: 'Fais avancer la charrette en restant près d\'elle. Puis défends. Le plus loin l\'emporte.', but: 1, duree: 160, plus: 45, renait: 5, carte: 'rue' },
};
