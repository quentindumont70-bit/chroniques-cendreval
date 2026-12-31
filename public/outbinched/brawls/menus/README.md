# Menus de Brawls

Ces écrans lisent le profil du jeu (`outbinched.sentier.v1`, puis `.bak`) et n’écrivent jamais. Recruter, s’équiper, réclamer ou se battre se fait dans `../play.html`.

- `donnees.js` est généré depuis `play.html` : `node outils/extraire-donnees.mjs` après tout changement de règle du moteur.
- `node --test outils/contrat.test.mjs` compare les menus aux règles réelles du moteur. À relancer si `play.html` change.
- `NODE_PATH=$(npm root -g) node outils/navigateur.mjs [captures]` parcourt les écrans dans Chromium sur un profil fictif.
- `histoires.js` et `succes()` (`profil.js`) reprennent les documents d’origine. Seuls les succès prouvables par la sauvegarde sont listés.
- `#preparer` affiche l’ordre de bataille M1 avec le chef, la main, la réserve et les primes restantes. L’accès rapide `play.html#m1` reste disponible.
- `gestion.js` ouvre le jeu de même origine dans une fenêtre de gestion. Les commandes de navigation existantes `team`, `progress`, `data-info` et `#preset` positionnent l’écran. Seul un geste dans le moteur effectue un recrutement, une permutation, un chargement, une dépense ou une réclamation. Fermer relit le profil. Si les commandes changent, le lien Jeu complet ouvre `play.html` directement.
- Depuis la Forge, la comparaison applique `stats` avec une copie de l’équipement. Elle ne consomme rien et ne modifie aucun emplacement.
