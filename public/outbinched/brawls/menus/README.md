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

## Difficultés

Cinq paliers du jeu d’origine : Facile, Normal, Difficile, Cauchemar (rang 6), Mythique (rang 10). Les chiffres vivent dans `play.html` ; `outils/extraire-donnees.mjs` les recopie ici.
Une prime se touche une seule fois, multipliée par le palier joué ce jour-là. `p.paliers` note les paliers gagnés ; une ancienne sauvegarde ne l’a pas et reste valable.
Mission 1 : vagues jamais accélérées et dégâts ennemis plafonnés à ×2, comme dans le jeu d’origine.
Seul chiffre sans source : le mana maximum en Mythique, repris du Cauchemar (9).

## Objets du Bazar

Trois objets du jeu d’origine : Fiole de Willowhaze, Totem de Rage, Fiole de Givre. Achat unique, trois niveaux, prix et effets d’`Economie_pack`. Ils s’achètent dans l’Intendance de `play.html` ; la page Forge les montre en lecture seule.
En bataille : `useItem` dans `play.html`, recharge gardée dans `s.sac`. Recharges (32, 38 et 34 s) sans source : valeurs de réglage reprises de la passe 3.
Les six objets de l’extension (Sablier, Fanion, Cloche, Braise, Encre, Métronome) ne sont pas faits : chacun demande une mécanique de combat nouvelle, et quatre n’ont pas de chiffres.
