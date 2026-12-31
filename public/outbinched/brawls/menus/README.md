# Menus de Brawls

Ces écrans lisent le profil du jeu (`outbinched.sentier.v1`, puis `.bak`) et n’écrivent jamais. Recruter, s’équiper, réclamer ou se battre se fait dans `../play.html`.

- `donnees.js` est généré depuis `play.html` : `node outils/extraire-donnees.mjs` après tout changement de règle du moteur.
- `node --test outils/contrat.test.mjs` compare les menus aux règles réelles du moteur. À relancer si `play.html` change.
- `NODE_PATH=$(npm root -g) node outils/navigateur.mjs [captures]` parcourt les écrans dans Chromium sur un profil fictif.
- `histoires.js` et `succes()` (`profil.js`) reprennent les documents d’origine. Seuls les succès prouvables par la sauvegarde sont listés.
- Liens préparés, ignorés par le moteur actuel : `play.html#equipe` et `play.html#intendance`.
