# Brawls : mode de déploiement tactique (non classé)

Prototype navigateur autonome. Ni Ladder, ni Fosse. Une page, aucune dépendance, aucun achat, aucun tirage payant.
Branche `claude/brawls-deploiement`, base `7f678b83`. `main`, le cockpit et l'artifact privé de la première passe n'ont pas été modifiés.
Passe 2 (30 et 31 décembre 2026) : possession, douze héros, objectifs. Rien n'a été fusionné ni publié.

## Lancer, construire, tester

- `node build.mjs` : écrit `dist/index.html` (à ouvrir directement). Avec un chemin en argument, écrit la build ailleurs.
- `node --test test/sim.test.mjs` : 55 tests de règles.
- `node test/navigateur.mjs [captures] [filtre]` : 10 parcours dans Chrome, vrais clics, touches et doigts (Playwright déjà installé requis).
- `node test/joueur.mjs [parties] [facile|normal|difficile] [héros] [cartes]` : joueur simulé, parties entières par évènements clavier et souris, avec et sans possession.
- `node outils/duels.mjs [parties] [carte|toutes] [miroir] [graine] [assaut|carte]` : IA contre IA, en Assaut ou avec l'objectif de la carte.

## Ce que cette passe ajoute

**Possession PC.** Inertie selon le poids, course (Espace maintenu), recul plus lent, élan engagé dans la direction du clic. Pas latéral pour les légers, roulade pour les autres, courbe lente-rapide-lente, invulnérabilité au cœur seulement. Garde de face : coûte de l'endurance, pas de vie ; le dos reste ouvert. Parade 0,22 s, pieds ancrés 0,16 s, puis riposte dédiée x2. Se faire toucher en plein armement casse ton coup ; un coup assez fort casse celui d'en face. Verrou (Tab) qui change de cible.

**Lecture.** Jaune se pare, rouge s'esquive. La zone est peinte au sol, la barre de menace montre qui, d'où et quand. Un seul adversaire de mêlée arme à la fois, puis un répit. Cinq gestes adverses : vif, double, lourd, flèche, sort.

**Renforts en possession.** Touches 1 à 4 ou pouce : la figurine part sur la ligne du héros. Ajouté après mesure, car posséder faisait perdre le mana.

**Mobile.** Le héros suit sa ligne ; on choisit la bifurcation, la cible (toucher l'ennemi), Tenir ou avancer, parade, esquive, capacités, renforts. Boutons de 60 à 132 px, pictogramme et nom.

**Douze héros.** Chacun sa chaîne de coups, son poids et trois capacités à effet propre, qui partent au contact du geste. Une capacité sans cible valable est refusée sans recharge.

**Cinq objectifs**, un par carte, l'Assaut restant proposé partout :

| Carte | Objectif | Canon | Victoire | Défaite |
|---|---|---|---|---|
| Les Trois Sentiers | Assaut | m1 | Totem adverse détruit | Totem perdu, ou temps |
| Le Goulet | La Veillée | m2 | Tenir 100 s, trois poussées | Totem perdu |
| La Boucle Noyée | L'Escorte | m4 | Convoi passé par trois carrefours tenus | Convoi ou Totem perdu, ou temps |
| La Crête aux Veines | Le Chevalier Déchu | m6 | Chevalier vaincu, puis son Totem | Totem perdu, ou temps |
| Le Cœur du Tambour | Le Tambour de guerre | m8 | Rythme essoufflé | Totem perdu |

## Interfaces stables pour Codex (collection, économie, progression, équipes)

`src/sim/progression.js` n'a pas été touché. Ce qu'il peut tenir pour acquis :

- `M.creer({ carteId, graine, camps, objectif })`. `objectif` est facultatif, `assaut` par défaut. `camps[i] = { unites: [{ id, niv, talents }], heros: { id, niv }, regen }`. Toute taille d'équipe convient : 8 unités plus un héros est testé. Il reste à changer `R.taille` et l'écran d'équipe.
- `S.fini = { gagnant, par, t }`. `par` vaut `totem`, `temps`, `veillee`, `convoi` ou `tambour`. `S.camps[0].stats` garde ses champs ; le convoi, le Chevalier et les spectres n'y entrent pas.
- `KITS[id]` garde `pv, atk, vit, repos` et `q/e/r = [nom, texte, recharge, …]` ; les éléments suivants sont pour l'animation.
- `KITS` compte maintenant 12 héros : ils apparaissent seuls dans la collection. `HEROS` porte `rarity: 'mythic'` et `unlockCost: 2000` pour Grum, Sevan le Montagnard et Flo (valeur confirmée le 22/07 dans l'original). La voie « +3 % par victoire de Raid » n'est pas faite.
- `partie.objectif` vaut `carte` ou `assaut`. Les victoires restent comptées par `carte:difficulté`, sans distinguer l'objectif. À décider côté progression.
- Les talents et leurs noms viennent de la passe 1 : ils sont inventés, pas du canon. Je n'en ai ajouté aucun.

## Architecture

- `src/sim/` : règles pures, pas fixe 1/60 s, hasard semé, état JSON. `moteur.js` (bataille), `possession.js` (contrôle direct), `kits.js` (capacités), `objectifs.js`, `styles.js` (tous les réglages de ressenti, chacun marqué [doc] ou [calage]), `cartes.js`, `ia.js`.
- `src/vue/` : rendu WebGL2. `gestes.js` contient les poses clés ; le contact affiché tombe à l'instant où la simulation frappe.
- Sauvegarde : `outbinched-brawls-v1`. Une bataille enregistrée avant cette passe se recharge en Assaut. Aucune clé `cendreval-*` touchée.

## Mesures (rendu logiciel, sans joueur humain)

- Joueur simulé, niveau normal, Ranulf, 6 parties par case, sans possession puis avec : Sentiers 3 puis 6, Goulet 4 puis 5, Boucle 3 puis 5, Crête 3 puis 5, Tambour 4 puis 4. Soit 17/30 puis 25/30. Petit échantillon.
- Les onze autres héros : 57 victoires sur 66 parties en possession (Sentiers et Crête), aucune erreur de page.
- IA contre IA en Assaut, 600 duels : 290 à 309 et une égalité, médianes de 102 à 131 s selon la carte.
- IA contre IA avec objectif, 80 duels par carte, camp du joueur : Goulet 50 %, Boucle 68 %, Crête 56 %, Tambour 61 %.
- Pas de simulation : 0,04 ms en médiane, 0,24 ms au 99e centile, 27 unités au plus, sur la machine de test.

## Sources

Archive : `CONTEXTE_COMPLET_pour_Claude_Code_v2.md`, `9_Legendaires_Signature_2eCapacite.md`, `Ultimes_9_Heros_Legendaires.md`, `Heros_Mythiques.md`, `Idees_Futures.md` (#10), `aethelgard_brawls_roster_pack_v2.json`, `Missions_Progression.json`, et les sources de la passe 1 (roster, lore, conversations, teintes, audits).
Compléments déposés sur Drive le 30/12 : `Brief_Ressenti_Souls_Diagnostic.md`, `Brief_Fix_Esquive_Souls.md`, `PLAYTEST_M1_SOULS`, `PROTOCOLE_PLAYTEST_M1_SOULS`, briefings Codex du 3 au 6 août (en partie), et dans `BRIEFING_CODEX_2026-07-28.md` (9 900 lignes) les seules sections utiles à la possession et aux kits.

**Toujours inaccessibles, donc non lus :** la version finale de `aethelgard_brawls.html` (seul son premier jet l'a été), la piste V5, `118_Ladder_Table` V67/V69, le dépôt Godot (`GameData.gd`, `TacticalBattle.gd`). Les chiffres « Godot » cités viennent des comptes rendus, pas du code.

## À arbitrer par Bobinch

1. **Chiffres absents du canon, posés ici :** stats des trois Mythiques, Ébriété (+7 % de dégâts, +4,5 % d'esquive par palier, 6 paliers), Réaction en Chaîne (35 %, 26 dégâts), Horizon Sans Fin (+9 % par changement de voie, 4 paliers), recharges non documentées. Tout est dans `regles.js` et `styles.js`.
2. **Dégâts des capacités :** x1,5 par rapport au Godot, car les unités ont ici environ deux fois plus de vie que les ennemis de M1. Le Silence de Sanchez est réduit à 44 (60 dans le Godot).
3. **Saut de Sevan :** le canon dit que seul un saut adverse l'évite. Personne d'autre ne saute : l'esquive au bon moment l'évite et ouvre un contre.
4. **Ennemis de possession :** un seul armement de mêlée à la fois. Plus juste, mais moins de pression de foule.
5. **Le Tambour de guerre et la Veillée** sont joués sur des cartes d'un autre biome que m8 et m2. Seule la règle est reprise.
6. **Renforts pendant la possession :** ma proposition, absente du canon.
7. **Chevalier Déchu :** ses quatre gestes, ses trois phases et ses spectres sont une proposition ; le canon ne donne que son rôle, ses gardes et son Totem.
8. Équipe de 5 pour l'instant ; le canon dit 8 plus un héros. Codex réconcilie.

## Pas fait, pas prouvé

- Aucun essai sur vraie carte graphique ni téléphone : images par seconde inconnues (8 à 9 en rendu logiciel). Son jamais écouté.
- **Le ressenti n'a été jugé par personne.** Les tests prouvent des règles et des délais, pas du plaisir.
- Le robot lit l'état du jeu, avec un temps de réaction et 25 % d'oublis : il ne remplace pas un joueur.
- L'Escorte est la plus facile en IA contre IA ; les parties y durent environ 70 s.
- Figurines procédurales : les modèles de la bibliothèque privée ne sont pas utilisés.

## Suite conseillée

1. Jouer la Crête avec Ranulf puis Sevan le Montagnard et noter : trop rapide, glissade, caméra, retour, autre. 2. Mesurer sur un iPhone et un PC. 3. Codex branche équipe de 8, coûts mythiques et victoires par objectif. 4. Régler `styles.js` d'après les notes, une variable à la fois.
