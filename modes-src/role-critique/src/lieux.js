// Les lieux où l'on parle librement au MJ Libre. libre.js fait tourner la scène, ici on n'écrit que son contenu.
// « sujet » est tout ce que le modèle voit d'un indice. « gagne » et « rates » sont dits mot pour mot par Verrou, après le dé.
// rate : ce que dit Verrou quand cet indice-là échappe, à la place de la conséquence commune.
// carnet : ce qui s'inscrit au carnet dès qu'un indice du lieu est trouvé (même identifiant qu'avec les cartes).
// voir : le regarder de près suffit à lancer le dé. parole : l'indice s'obtient en parlant à l'hôte.
const COMMUN = 'archiviste|chèvre|crypte|fiole|\\bpuits\\b|immort|ne (?:meur|vieilli)|souvenirs? (?:vol|effac|collect)|efface[rz]? (?:l|v|n)?[ae]?s? ?(?:mémoire|souvenir)|dungeons|donjons? (?:et|&) dragons|\\bd ?20\\b|intelligence artificielle|modèle de langage';
const interdits = (plus = '') => new RegExp(COMMUN + plus, 'i');

export const AUBERGE = {
  hote: { id: 'oseille', mini: 'oseille', nom: 'Madame Oseille', voix: 220, qui: `Madame Oseille, l'aubergiste. Phrases courtes et enjouées, s'exclame, répond avant la fin de la question, devine les goûts de chacun avec trop de précision. Joviale, ronde, elle rit trop vite et trop tôt. Elle connaît déjà le nom de chacun alors que personne ne s'est présenté. Quand une question la gêne, elle rit, ressert de la soupe et parle d'autre chose. Elle n'explique jamais comment elle sait les choses.` },
  lieu: `L'auberge du Tonneau Percé, au crépuscule. Au mur, le tonneau en question, avec la flèche encore plantée dedans. Un comptoir de chêne. Dessus : cinq clés, une par voyageur, et le registre de l'auberge, ouvert, à l'envers pour le groupe. Une marmite de soupe, des bols, une louche. Un escalier vers les chambres. Aucun autre client.`,
  esquive: 'Si on cherche une explication, Madame Oseille détourne la conversation.',
  indices: {
    registre: { sujet: 'lire, voler, consulter ou se faire montrer le registre de l’auberge', stat: 'Sag', dd: 12, titre: 'Lire le registre', gagne: 'Vos cinq noms y sont. L’encre est sèche depuis longtemps. Et dessous, sur quarante ans de pages, pas une seule ligne au chapitre des décès.' },
    passe: { parole: 1, sujet: 'faire parler Madame Oseille : qui est venu avant, comment elle connaît les noms, ce qui se passe au village', stat: 'Cha', dd: 12, titre: 'Faire parler Madame Oseille', gagne: 'Elle répond « des héros », et la louche s’arrête au-dessus du bol. « Des héros comme vous. Avec la même lettre. » Puis elle rit.' },
    cles: { voir: 1, sujet: 'examiner de près les clés posées sur le comptoir', stat: 'Int', dd: 11, titre: 'Examiner la clé', gagne: 'La clé est usée. Un creux dans le laiton, à l’endroit exact où votre pouce vient de se poser.' },
    tonneau: { voir: 1, sujet: 'examiner de près le tonneau percé ou sa flèche', stat: 'Sag', dd: 11, titre: 'Examiner le tonneau', gagne: 'Le tonneau goutte encore. Dessous, les gouttes ont creusé la pierre. Il devrait être vide depuis des années. Il est plein.' },
  },
  rates: ['Et pendant que ça rate, Madame Oseille vous rend votre bourse. « Vous alliez l’oublier demain matin, sur la table de nuit. » Il est encore ce soir.', 'La louche tombe. Elle la ramasse avant qu’elle ait fini de rebondir, comme si elle attendait le bruit.', '« Il se fait tard », dit Madame Oseille. Elle souffle la première bougie. Elle ne vous a pas demandé si vous aviez fini.'],
  interdits: interdits(),
  secours: { libre: 'Madame Oseille remue la soupe. La question reste au-dessus de la marmite, avec la vapeur.', invention: 'J’ai cherché ça dans ma mallette. Ce n’y est pas. En revanche, il y a toujours cinq clés sur ce comptoir.', hors_jeu: 'Ça, c’est une question pour une autre table. À celle-ci, la soupe refroidit.', question_au_meneur: 'Ici, vous dites, vous tentez, et je m’arrange. Il y a un registre à l’envers, cinq clés, un tonneau qui a mal fini. Et une dame qui rit trop vite.' },
  carnet: ['registre', 'À l’auberge : Madame Oseille en sait trop, et le registre n’a pas de décès.'], sortie: 'Quitter l’auberge', exemple: 'Je me penche sur le registre… / Grimjaw, t’en penses quoi ?', ouvert: 'Elle regarde ailleurs. C’est le moment.',
  tard: 'Elle souffle la dernière bougie. L’auberge vous met dehors avec beaucoup de gentillesse.', tout: 'Cette salle vous a tout dit. Le reste est dehors.',
};

// T vient de tablee.js : si Halgrim n'est pas de la partie, c'est l'ouvrage d'un autre compagnon qu'Aubin a refait
export const forge = T => ({
  hote: { id: 'aubin', mini: 'forgeron', nom: 'Aubin', voix: 120, qui: `Aubin, le forgeron. Homme fait, massif, très doux. Parle peu, d'une voix posée, en phrases de deux à dix mots. Il tend l'outil avant qu'on le demande et répare ce qui n'est pas encore cassé. Il parle de l'avenir de vos affaires comme d'un fait. Quand une question le gêne, il revient au métal. Il n'explique jamais comment il sait les choses.` },
  lieu: `La forge de Mireval, au crépuscule. Un foyer rouge, une enclume. Dessus, l'équipement du groupe, déjà réparé, alors qu'il n'est pas encore sorti des sacs. L'ouvrage ressemble trait pour trait à celui ${T.de('halgrim')}, qui ne l'a pas fait, ne connaît pas Aubin et en est troublé${T.fem('halgrim') ? 'e' : ''}. Un râtelier de lames neuves. Des pinces, des marteaux, un seau d'eau. Au fond, un rideau de cuir ferme l'arrière-boutique. Aubin travaille, le dos souvent tourné.`,
  esquive: 'Si on cherche une explication, Aubin revient à son métal.',
  indices: {
    geste: { voir: 1, sujet: `examiner de près l’équipement réparé, le rivet, l’ouvrage, la façon dont la réparation est faite`, stat: 'Int', dd: 12, titre: 'Comprendre la réparation', gagne: `Le geste est celui ${T.de('halgrim')}, ${T.pris('halgrim') ? 'à l’hésitation près' : 'au coup de lime près'}. Aubin ne l’a pas imité. Aubin s’en souvient.` },
    etabli: { voir: 1, sujet: 'passer derrière le rideau, fouiller ou regarder l’arrière-boutique', stat: 'Dex', dd: 13, titre: 'Se glisser derrière la forge', rate: 'Mais le bruit que ça fait, lui, réussit très bien. Aubin se retourne et tient le rideau ouvert. « Il y a une marche », dit-il. Puis il le referme.', gagne: 'Derrière la forge, un établi d’enfant. Des outils à la taille d’une petite main. La poussière dessus a quarante ans, et personne ne l’a chassée.' },
    maitre: { parole: 1, sujet: 'faire parler Aubin : comment il savait pour l’équipement, qui lui a appris ce geste, ce qui se passe au village', stat: 'Cha', dd: 12, titre: 'Faire parler Aubin', gagne: '« On me l’a montré », dit Aubin. Il regarde ses propres mains comme on regarde celles d’un autre. « Quelqu’un de pressé. »' },
    lames: { voir: 1, sujet: 'examiner de près les lames neuves du râtelier', stat: 'Sag', dd: 11, titre: 'Examiner le râtelier', gagne: 'Un mot est gravé sous chaque garde, tout petit. Le même partout. Jeudi. Il y a quarante lames.' },
  },
  rates: ['Aubin vous tend une lame, sans lever les yeux. « Celle que vous casserez jeudi. »', 'Aubin vous rattrape par le coude. « Attention à la marche. » Vous n’aviez pas encore trébuché.', 'Aubin couvre le feu. « Vous repasserez », dit-il. Il range déjà vos affaires dans vos sacs, dans le bon ordre.'],
  interdits: interdits('|\\benfan|\\bgamin|quarante'),
  secours: { libre: 'Aubin pose son marteau, regarde le feu, reprend son marteau. C’est une réponse. C’est la sienne.', invention: 'J’ai cherché ça dans ma mallette. Ce n’y est pas. En revanche, il y a un rideau de cuir au fond, et il bouge un peu.', hors_jeu: 'Ça, c’est une question pour une autre table. À celle-ci, le fer refroidit.', question_au_meneur: 'Ici, vous dites, vous tentez, et je m’arrange. Il y a votre équipement sur l’enclume, des lames au râtelier, un rideau au fond. Et un homme très serviable.' },
  replis: { [T.qui('halgrim')]: 'C’est mon geste. Ce n’est pas ma main. Et je n’ai jamais vu cet homme.' },
  carnet: ['forge', 'À la forge : Aubin répare de mémoire des choses qu’il n’a jamais vues.'], sortie: 'Quitter la forge', exemple: 'Je regarde la réparation de près… / Aubin, qui vous a appris ça ?', ouvert: 'Aubin souffle sur les braises. C’est le moment.', son: 'enclume',
  tard: 'Aubin vous raccompagne à la porte. Il a déjà la main sur la poignée quand vous vous levez.', tout: 'La forge vous a tout dit. Aubin, lui, n’a presque rien dit.',
});

export const RUELLES = {
  hote: null,
  lieu: `Les ruelles de Mireval, au crépuscule. Des rues propres, désertes. Un cerceau appuyé contre un mur. Une niche de chien, vide, avec son écuelle. Un perchoir vide. Des volets clos, sauf une fenêtre entrouverte à l'étage, sans lumière. Des pavés. Personne en vue, aucun habitant ne se montre ni ne répond.`,
  esquive: 'Si on appelle ou si on frappe, personne ne répond et personne ne sort. Aucun habitant ne parle.',
  indices: {
    fenetre: { voir: 1, sujet: 'grimper, se hisser ou regarder par la fenêtre entrouverte, voir dans une maison', stat: 'Dex', dd: 12, titre: 'Atteindre la fenêtre', rate: 'Et quelqu’un tire le rideau de l’intérieur, très doucement, comme on borde un enfant. Pas jusqu’au bout.', gagne: 'Quatre personnes debout dans le noir, face au mur. Elles ne dorment pas. Elles attendent qu’il fasse jour.' },
    bruit: { voir: 1, son: 'fiole', sujet: 'se taire, tendre l’oreille, écouter le village ou le sol', stat: 'Sag', dd: 12, titre: 'Écouter Mireval', gagne: 'Aucun ronflement. Aucune toux. Seulement, sous les pavés, un tintement de verre. Régulier. Comme on range.' },
    cerceau: { voir: 1, sujet: 'examiner, prendre ou faire rouler le cerceau', stat: 'Int', dd: 11, titre: 'Examiner le cerceau', gagne: 'Sur le mur, à la place du cerceau, un cercle clair. Il n’avait pas bougé depuis des années. Et pas un grain de poussière dessus.' },
    niche: { voir: 1, sujet: 'examiner la niche, l’écuelle, ou chercher le chien', stat: 'Sag', dd: 11, titre: 'Examiner la niche', gagne: 'L’écuelle est pleine. L’eau est de ce matin. Dans la niche, pas un poil.' },
  },
  rates: ['Au bout de la rue, un verrou se ferme. Puis le suivant. Puis toutes les portes, une par une, dans l’ordre, sans se presser.', 'Vos pas résonnent encore dans la rue. Vous êtes arrêtés depuis un moment.', 'Au bout de la ruelle, une lanterne s’allume et se lève vers vous. Celui qui la tient reste dans l’ombre. Il attend que vous ayez fini.'],
  interdits: interdits(),
  secours: { libre: 'La ruelle écoute. Elle fait ça très bien.', invention: 'J’ai cherché ça dans ma mallette. Ce n’y est pas. En revanche, il y a toujours une fenêtre entrouverte, là-haut.', hors_jeu: 'Ça, c’est une question pour une autre table. À celle-ci, la nuit tombe.', question_au_meneur: 'Ici, vous dites, vous tentez, et je m’arrange. Il y a un cerceau, une niche, une fenêtre entrouverte. Et un calme dont je me méfierais.' },
  carnet: ['ruelles', 'Dans les ruelles : tout est propre, rien ne vit, et rien n’a bougé depuis des années.'], sortie: 'Quitter les ruelles', exemple: 'Je colle l’oreille au pavé… / Elowen, tu sens quelque chose ?', ouvert: 'La rue ne vous regarde plus. C’est le moment.',
  tard: 'La lanterne vous suit jusqu’à la place. Elle ne se presse pas. Elle connaît le chemin.', tout: 'Les ruelles vous ont tout dit, et sans un mot.',
};
