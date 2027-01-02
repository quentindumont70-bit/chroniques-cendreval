# Menus de Brawls

Ces écrans lisent le profil du jeu (`outbinched.sentier.v1`, puis `.bak`) et n’écrivent jamais. Recruter, s’équiper, réclamer ou se battre se fait dans `../play.html`.

- `donnees.js` est généré depuis `play.html` : `node outils/extraire-donnees.mjs` après tout changement de règle du moteur.
- `node --test outils/contrat.test.mjs` compare les menus aux règles réelles du moteur. À relancer si `play.html` change.
- `NODE_PATH=$(npm root -g) node outils/navigateur.mjs [captures]` parcourt les écrans dans Chromium sur un profil fictif.
- `histoires.js` et `succes()` (`profil.js`) reprennent les documents d’origine. Seuls les succès prouvables par la sauvegarde sont listés.
- `#preparer` affiche l’ordre de bataille M1 avec le chef, la main, la réserve et les primes restantes. L’accès rapide `play.html#m1` reste disponible.
- `gestion.js` ouvre le jeu de même origine dans une fenêtre de gestion. Les commandes de navigation existantes `team`, `progress`, `data-info` et `#preset` positionnent l’écran. Seul un geste dans le moteur effectue un recrutement, une permutation, un chargement, une dépense ou une réclamation. Fermer relit le profil. Si les commandes changent, le lien Jeu complet ouvre `play.html` directement.
- Depuis la Forge, la comparaison applique `stats` avec une copie de l’équipement. Elle ne consomme rien et ne modifie aucun emplacement.
- Le Sentier présente les trois relais de M1. La durée de 2,4 s concerne un relais neutre sans opposition (fonction `advancePosts`). La carte entière et sa vue agrandie partagent la même sélection.
- Les fanions numérotent la formation active. « À ma portée » filtre les unités absentes dont le coût ne dépasse pas les éclats disponibles. Le volet Progrès recalcule les statistiques avec une copie de l’entraînement au seuil suivant et le même équipement.
- Les textures de la galerie sont celles de M1 (`foret.webp`, `roche.webp`, CC0). Le catalogue reste lisible sans elles.
- `portraits/` contient les figurines sculptées du Sentier, pré-rendues par le moteur du jeu (`../m1/`) : `<id>.webp` en pied (336 × 360) et `<id>-buste.webp` pour les petites cases (168 × 180), fond transparent. Aucun WebGL dans les menus. Seuls Ranulf et les unités du catalogue y figurent, jamais les ennemis.
- Après tout changement d’une figurine, ou pour une nouvelle : `NODE_PATH=$(npm root -g) node outils/portraits.mjs`. Le script écrit aussi `liste.js` (version de chaque modèle, utilisée dans l’adresse de l’image) et `PROVENANCE.json` (sources, pose, angle, empreintes). Le contrat échoue si la géométrie ou la pose d’une figurine ne correspond plus à son portrait ; un changement de lumière ou de contour dans `moteur3d.js` ne se voit que dans l’empreinte des sources.
- `liste.js` est un script classique, chargé avant `app.js` par `index.html` et par `play.html`. Ne jamais l’importer depuis un module : un 404 empêcherait tous les menus de s’ouvrir.
- Une figurine absente de `liste.js`, ou dont l’image ne charge pas, garde sa silhouette dessinée (`figurines.js`) ou son sprite (`play.html`). Dans `play.html`, `vrai()` sert à la compagnie, à la forge et au titre ; `pic()` et `sprite()` restent ceux du combat.
- `plans.js` contient les deux plans indicatifs du Sentier et leur adaptation à l’armée du joueur (même rôle, même portée). Le contrat les rejoue sur le moteur de `play.html` (`chargerCombat` dans `outils/moteur.mjs`) : ils doivent gagner, première victoire puis rejeu. Les arrivées des gardiens (`ARRIVEES_M1`) sont calculées depuis les vagues réelles.
- Le temps de référence n’apparaît que si `situation()` renvoie `pret`, c’est-à-dire les bonnes figurines, en main à temps. Sinon `corriger()` propose le moins de gestes possible, sans jamais modifier l’armée : `gestion.js` présélectionne la place (`data-place`) et le joueur confirme dans le jeu. `#preparer/plans`, `plan-1` et `plan-2` ouvrent directement les plans.
