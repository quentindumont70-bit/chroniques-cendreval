# Pack MJ Libre (prototype du 28/12/2026)

Le joueur écrit ce qu'il veut, Verrou répond. Tout tourne sur la machine du joueur : ni clé, ni compte, ni serveur, ni abonnement. Une fois les 5 Go téléchargés, la connexion ne sert plus.

## Essayer sur un PC (Windows, Mac, Linux)
1. Installer llama.cpp. Windows : `winget install llama.cpp`. Mac : `brew install llama.cpp`. Ou poser `llama-server` dans un dossier `moteur/` à côté de ce fichier.
2. Lancer `lancer-mj-libre.bat` (ou `.sh`) et laisser la fenêtre ouverte. Le premier lancement télécharge le modèle.
3. Ouvrir `role-critique.html` depuis le disque, choisir « Libre » sous les aventures, jouer l'aventure I et entrer dans l'auberge.
Ces scripts de lancement n'ont pas été essayés sur Windows ni Mac. Le même moteur, avec les mêmes réglages, a été essayé sous Linux.

## Licences
- Modèle : Gemma 4 E4B de Google, Apache 2.0 : utilisable et redistribuable dans un jeu vendu, avec le texte de la licence.
- Moteur : llama.cpp, MIT. Mêmes droits, même obligation.
- Le ton choisi par Bobinch : plutôt drôle, sérieux quand il faut. Le code donne le ton de chaque tour (grave sur une découverte, drôle sinon), une voix par personnage, et un compagnon rebondit sur chaque dialogue.
- Un objet impossible est refusé par construction : la réponse doit commencer par un refus.
- Lecture des intentions : 26 phrases sur 27 à l'auberge, 9 sur 9 à la forge, 8 sur 9 dans les ruelles. Les deux ratés sont rattrapés ensuite par le code.
- Aucun entraînement n'a été nécessaire. La personnalité de Verrou tient dans des consignes de `source/src/libre.js`.

## Qui décide de quoi
| Le code | Le modèle |
|---|---|
| Dés, difficultés, réussite ou échec | Comprendre la phrase du joueur (une fiche à cases fermées) |
| Indices, conséquences, fin de scène | Raconter le geste, faire parler Oseille et les compagnons |
| Secrets : jamais envoyés au modèle | Ne peut donc pas les trahir, même si on insiste |
| Filtre des mots interdits, réplique de secours | |

Si le moteur manque, le jeu reste sur le Conteur. S'il tombe en pleine scène, Verrou reprend les cartes.
Si la personne écrit qu'elle va très mal dans sa vraie vie, le jeu sort de l'histoire et l'oriente vers de l'aide.

## Mesuré ici (4 cœurs de serveur, aucune carte graphique)
- 24 phrases sur 24 bien comprises après réglage sur cette même liste (22 au premier passage), avec fautes, abréviations, triche et tentatives de lui arracher les secrets.
- Vitesse sur processeur seul : 7 à 8 morceaux de mots par seconde, soit 13 à 40 secondes avant la première réplique. Trop lent pour jouer. Il faut une carte graphique.
- Mémoire : environ 9 Go sur processeur, dont 5 Go de modèle.
- Ministral 3 8B (Mistral, Apache 2.0) essayé aussi : il confond plus souvent les intentions et invente des objets quand le joueur triche. Écarté.

## Pas vérifié
- La vitesse sur une carte graphique, donc le confort réel. Aucun GPU ici.
- La qualité sur une longue séance : les essais font 3 à 12 répliques.
- Le ton. Des petites maladresses de français restent possibles, à juger en jouant.

## Suite possible
Étendre à la forge et aux ruelles, puis aux deux autres actes. Essayer Gemma 4 12B sur une grosse carte. Dicter à la voix.
Pour Steam : l'usage d'une IA qui écrit en direct doit être déclaré, avec les garde-fous. À prévoir sur la page du jeu.
