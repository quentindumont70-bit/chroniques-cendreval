# Brawls : mode de déploiement tactique (non classé)

Prototype navigateur autonome. Ni Ladder, ni Fosse. Une page, aucune dépendance, aucun achat, aucun tirage payant.
Branche `claude/brawls-deploiement`. Rien n'a été fusionné ni publié, aucun autre mode modifié.
Passe 3 (31 décembre 2026) : la boucle de jeu. Le fil Claude Brawls est seul responsable du mode ; le travail de Codex (collection, équipes, atlas) est réconcilié dedans.

## Lancer, construire, tester

- `node build.mjs` : écrit `dist/index.html` (à ouvrir directement). Avec un chemin en argument, écrit la build ailleurs.
- `node --test test/sim.test.mjs` : 69 tests de règles.
- `node test/navigateur.mjs [captures] [filtre]` : 17 parcours dans Chrome, vrais clics, touches et doigts simulés (Playwright déjà installé requis).
- `node outils/parcours.mjs [parties] [graine]` : une sauvegarde neuve enchaîne N parties. Montre ce que chacune rapporte et quand les recrues arrivent.
- `node outils/missions.mjs [parties] [difficultés] [niveau] [ia] [missions]` : taux de victoire par mission. `EQUIPEE=1` pour une armée au maximum.
- `node outils/extraire-campagne.mjs` : régénère `src/data/campagne.js` depuis les JSON historiques.
- `node test/joueur.mjs`, `node outils/duels.mjs` : voir l'en-tête de chaque fichier.

## La boucle (passe 3)

**Campagne.** Les neuf missions historiques, quatre difficultés, 112 étoiles (victoire et hauts faits du canon), sur une carte du monde. **Escarmouche** : les cinq cartes contre un rival, avec les défis de l'atlas de Codex. **Rotations** du jour, du donjon et du raid. **Trois quêtes par jour.**

**Troupe.** Huit unités et un héros obligatoire, 27 unités et 12 héros, dix formations, recrue épinglée, talents, teintes, un emblème par figurine.

**Récompenses.** Victoire comme défaite donnent XP, éclats, or et un butin au choix parmi trois, visibles avant de choisir. Bazar (trois objets de bataille, cinq emblèmes, effets) en or. Passe gratuite, sans date de fin.

**Suite conseillée.** Le bouton principal mène à la suite de l'histoire, puis à la mission inachevée la moins tentée. Il ne propose jamais deux fois la même d'affilée.

## Combat et possession (passe 2)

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

## Architecture

- `src/sim/` : règles pures, pas fixe 1/60 s, hasard semé, état JSON. `moteur.js` (bataille), `possession.js` (contrôle direct), `kits.js` (capacités), `objectifs.js`, `styles.js` (tous les réglages de ressenti, chacun marqué [doc] ou [calage]), `cartes.js`, `ia.js`.
- `src/sim/progression.js` (compte, équipes, récompenses, sauvegarde), `src/sim/campagne.js` (missions, vagues), `src/ecrans.js` (écrans hors bataille).
- `src/vue/` : rendu WebGL2. `gestes.js` contient les poses clés ; le contact affiché tombe à l'instant où la simulation frappe.
- Sauvegarde : `outbinched-brawls-v1`. Une bataille enregistrée avant cette passe se recharge en Assaut. Une sauvegarde des passes 1 et 2 est reprise avec sa collection. Copie de secours, somme de contrôle, et alerte si un autre onglet a écrit entre-temps. Aucune clé `cendreval-*` touchée.

## Mesures (rendu logiciel, l'IA à la place du joueur, sans possession ni objet)

- Rythme, une sauvegarde neuve, 60 parties soit 67 min de combat : une recrue à presque chaque partie jusqu'à la 13e, puis de plus en plus rare, 27 unités et 5 héros à la fin. Niveau 5 dès la 2e partie, 20 vers la 23e. Les cinq dernières figurines sont des héros, plus chers.
- Avant correction, le même parcours donnait le niveau 83 et proposait 15 fois de suite la mission 3, 26 fois la mission 4.
- Facile et Normal se gagnent presque toujours ; Difficile résiste surtout sur m9 ; Cauchemar, aux valeurs du canon, se perd souvent même bien équipé.
- Fluidité : 8 à 12 images par seconde en rendu logiciel. **Aucune mesure sur vraie carte graphique ni téléphone.**

## Sources

Archive : `CONTEXTE_COMPLET_pour_Claude_Code_v2.md`, `9_Legendaires_Signature_2eCapacite.md`, `Ultimes_9_Heros_Legendaires.md`, `Heros_Mythiques.md`, `Idees_Futures.md` (#10), `aethelgard_brawls_roster_pack_v2.json`, `Missions_Progression.json`, et les sources de la passe 1 (roster, lore, conversations, teintes, audits).
Compléments déposés sur Drive le 30/12 : `Brief_Ressenti_Souls_Diagnostic.md`, `Brief_Fix_Esquive_Souls.md`, `PLAYTEST_M1_SOULS`, `PROTOCOLE_PLAYTEST_M1_SOULS`, briefings Codex du 3 au 6 août (en partie), et dans `BRIEFING_CODEX_2026-07-28.md` (9 900 lignes) les seules sections utiles à la possession et aux kits.
Passe 3, lus : `Missions_Progression.json` et son correctif, `Missions_Lore_Polish`, `Recalibrage_Economique`, `Plaisir_Joueur_Dopamine`, `Economie_pack.json`, `Economie_pour_Claude_Code`, `Rotations_v2.json`, `Reliques`, `Reliques_Enrichies`, `Modernisation_Gameplay`, `Ecran_Defaite`, `Ce_Qui_Manque`, `Tips_Chargement`, `Direction_Artistique_HD2D`, `Catalogue_Cosmetiques` (deux tiers), l'archive et le bilan Codex, 00-DOT-LIRE et les passations de Dot. **La majorité des 185 originaux et des 69 compléments n'a pas été lue.**

**Toujours inaccessibles, donc non lus :** la version finale de `aethelgard_brawls.html` (seul son premier jet l'a été), la piste V5, `118_Ladder_Table` V67/V69, le dépôt Godot (`GameData.gd`, `TacticalBattle.gd`). Les chiffres « Godot » cités viennent des comptes rendus, pas du code.

## À arbitrer par Bobinch

1. **Chiffres absents du canon, posés ici :** stats des trois Mythiques, Ébriété (+7 % de dégâts, +4,5 % d'esquive par palier, 6 paliers), Réaction en Chaîne (35 %, 26 dégâts), Horizon Sans Fin (+9 % par changement de voie, 4 paliers), recharges non documentées. Tout est dans `regles.js` et `styles.js`.
2. **Dégâts des capacités :** x1,5 par rapport au Godot, car les unités ont ici environ deux fois plus de vie que les ennemis de M1. Le Silence de Sanchez est réduit à 44 (60 dans le Godot).
3. **Saut de Sevan :** le canon dit que seul un saut adverse l'évite. Personne d'autre ne saute : l'esquive au bon moment l'évite et ouvre un contre.
4. **Ennemis de possession :** un seul armement de mêlée à la fois. Plus juste, mais moins de pression de foule.
5. **Le Tambour de guerre et la Veillée** sont joués sur des cartes d'un autre biome que m8 et m2. Seule la règle est reprise.
6. **Renforts pendant la possession :** ma proposition, absente du canon.
7. **Chevalier Déchu :** ses quatre gestes, ses trois phases et ses spectres sont une proposition ; le canon ne donne que son rôle, ses gardes et son Totem.
8. **Contradictions du canon, tranchées par défaut :** exposant des niveaux 0,059 plutôt que 0,12 ; huit unités plutôt que cinq (V5) ; dix formations plutôt que trois à cinq ; prix d'un héros 280 ou 320 selon le document, celui du pack Roster est gardé.
9. **Talents :** aucun talent tactique dans le canon. Ceux du jeu sont inventés depuis la passe 1.
10. **Mission 6 :** le Chevalier est présent en personne ; le canon ne demande que d'abattre son Totem de 620 PV.
11. **Un emblème acheté sert à toute la troupe.** Le canon ne le précise pas.
12. **Rotations :** la mission du jour peut montrer un lieu pas encore atteint dans l'histoire, comme le tirage du canon.
13. **Réglages absents du canon, posés ici :** XP par bataille, or des rotations, recharges des objets, gains de défaite et de rejeu, retour des vagues, +4,5 % de vigueur ennemie par mission.
14. **Reliques :** valeurs non confirmées, donc pas intégrées.

## Pas fait, pas prouvé

- **Le plaisir n'a été jugé par personne.** Les tests prouvent des règles, des délais et un rythme de récompenses.
- Son jamais écouté, aucun appareil réel, fluidité réelle inconnue.
- Figurines procédurales : les modèles de la bibliothèque privée ne sont pas utilisés.
- Voie « +3 % par victoire de Raid » vers les Mythiques non faite.

## Prochains jalons

1. Après un premier essai humain : régler `styles.js`, une variable à la fois. 2. Élargir la boucle longue : reliques une fois tranchées, défis hebdomadaires. 3. Mesurer sur un iPhone et un PC. 4. Brancher au cockpit.
