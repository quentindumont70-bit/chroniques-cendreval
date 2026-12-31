# Les Nuits du Bazar

Arène de héros en vue première personne, six contre six, dans un marché de nuit. Page HTML autonome (Three.js, esbuild), aucun fichier d'art ou de son importé, aucun appel réseau. Seule police : Jersey 20 (OFL).

## Lancer

```
npm ci
npm run build              # dist/index.html
npm test                   # règles, cartes, capacités, carnet
npm run test:navigateur    # soirées jouées dans Chromium (Playwright)
node tests/essai.mjs melee 12 1 1   # équilibrage, pilotes contre pilotes
```

`src/data/scenes-arc.js` (textes des chapitres 3 et 4) n'est pas dans ce dépôt public. Sans lui, `build.mjs` prend `scenes-arc.defaut.js` et le mode se joue quand même de bout en bout. Ne jamais pousser ce fichier, ni une build faite avec lui.

## Ce qu'il y a

- 12 combattants (4 au départ, 8 contrats à racheter), chiffres du pack « Arène ».
- 4 matchs : La Criée (40 éliminations), Chacun sa Dette (12, sans allié), Les Deux Bannières (3 captures), La Charrette (deux manches).
- 4 chapitres, 8 scènes de rachat, une scène bonus. Un chapitre se termine que l'on gagne ou non.
- Essai libre avec tout ouvert. Clavier et souris, flèches seules, tactile.
- Une seule clé de sauvegarde : `outbinched-bazar-v1`.

## Où regarder

`src/sim/` règles sans affichage, 30 pas par seconde, hasard à graine. `src/vue/` rendu. `src/hud.js`, `src/app.js` écrans. `src/carnet.js` progression et paie. `#essai` dans l'adresse expose `window.__bazar` pour les tests.

## Contrat du cockpit

Conforme à l'iframe : `outbinched:pret`, `bienvenue`, `pause`, `reprise`, `quitter`. L'iframe doit autoriser la capture du pointeur ; sinon la visée passe en mode libre (tourner aux bords de l'écran). L'inscription dans le cockpit n'est pas faite ici.

## Inventions à valider

Noms des quatre matchs, plan des deux lieux, cotes Favori / Serré / Outsider (difficulté mieux payée), objet de l'étal prêté pour un match, prix (100, 160, 220), friteries qui soignent, criée, rythme court de l'histoire (2, 4, 6 victoires ; 10, 25, 50 dans les réglages), geste final.

Écarts avec le pack chiffré : Kessit lance des Éclats de Roc, Avalanche passe de 14 à 8 m et Pluie de Ferraille de 10 à 7 m, Renn lance ses lames à distance, les tirs de Sylwen et Solenne soignent un peu.

## Limites

Adversaires et alliés pilotés par le jeu, aucun multijoueur. Testé en Chromium sans carte graphique ; ni vrai téléphone, ni manette, ni écoute de la musique. Renn reste faible entre les mains des pilotes. Quatre combattants validés plus tard dans le roster ne sont pas là.
