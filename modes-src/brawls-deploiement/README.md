# Brawls : mode de déploiement tactique (non classé)

Prototype navigateur autonome, 30 décembre 2026. Ni Ladder, ni Fosse. Une page, aucune dépendance, aucun achat, aucun tirage payant.
Branche `claude/brawls-deploiement`, base `7f678b83`. `main` et le cockpit ne sont pas modifiés.

## Lancer, construire, tester

- `node build.mjs` : écrit `dist/index.html`. `node build.mjs ../../public/outbinched/modes/brawls/index.html` : met à jour la build à brancher.
- `node --test test/sim.test.mjs` : 23 tests de règles.
- `node test/navigateur.mjs [captures]` : 7 parcours dans Chrome avec vrais clics, touches et doigts (Playwright déjà installé requis).
- `node outils/duels.mjs [parties] [carte|toutes] [miroir] [graine]` : équilibrage IA contre IA.
- `python3 -I outils/extraire-donnees.py <originaux> src/data/roster.js` : régénère les données depuis l'archive.

## Ce qui se joue

- Cinq cartes, cinq graphes de routes : trois sentiers, goulet, boucle noyée, crête, tambour. Le choix de l'anneau de départ fixe la route.
- Camps et tours pris ouvrent un déploiement avancé ; les veines accélèrent le mana ; le Totem se cabre à 66 % et 33 %.
- 27 figurines avec mécanique propre, 6 héros sur 12, talents aux niveaux 5 et 20, teintes, éclats, rangs, carnet de conversations.
- Possession. PC : déplacement libre, endurance, garde, parade 0,22 s, étourdissement 2,2 s, riposte x2, esquive, trois capacités, verrouillage. Tactile : le héros suit sa ligne et frappe seul ; parade, esquive et capacités au pouce.
- Rares et plus possédables : 30 s de bascule libre, deux fois par partie. Repos du héros selon sa puissance.

## Architecture

- `src/sim/` : règles pures. Pas fixe 1/60 s, hasard semé, état JSON. Ni DOM, ni horloge. L'IA utilise les mêmes commandes que le joueur.
- `src/vue/` : rendu WebGL2 écrit pour ce mode. Ne modifie jamais la simulation. L'arrêt sur image est local à la figurine.
- `src/app.js` : écrans et entrées. `src/son.js` : sons et musique synthétisés, intensité CALME / TENDU / CLIMAX.
- Sauvegarde : clé `outbinched-brawls-v1`, somme de contrôle, copie de secours. Aucune clé `cendreval-*` touchée.
- Contrat cockpit respecté : `pret`, `bienvenue`, `pause`, `quitter`.

## Sources

Données : `aethelgard_brawls_roster_pack_v2.json`, `Missions_Progression.json`, `Ladder_IA.md` (profils seulement, aucun classement), `Lore_Capacites_Repliques_v2.md`, `Conversations_Deploiement.md`, `Catalogue_Teintes.md`.
Règles : `Refonte_Kits_Roster_Tactique.md`, `Tactique_Audit_Equilibrage.md`, `CONTEXTE_COMPLET_pour_Claude_Code_v2.md`, `9_Legendaires_Signature_2eCapacite.md`, `Ultimes_9_Heros_Legendaires.md`, `Pool_Biomes.md`, `Ecran_Defaite.md`, `Accessibilite.md`, `Modernisation_Gameplay.md`, `Recalibrage_Economique.md`.

Non lus, car inaccessibles : la version finale (plus de 3 000 lignes) de `aethelgard_brawls.html` (seul son premier jet, retrouvé dans la conversation Brawls 1, a été lu), la piste V5 (roster SVG, équipes de 5), `118_Ladder_Table` V67/V69 et le dépôt Godot.

## Écarts et décisions à valider par Bobinch

1. Topologies variées : la règle de juillet gardait trois voies partout ; la vision du 30/12 demande l'inverse. La seconde est suivie.
2. Équipe de 5 plus un héros, comme la V5. L'archive disait 8 plus un héros (`R.taille`).
3. `atkSpd` : attaques par seconde, selon le glossaire et l'audit validé du 25/07. Le premier prototype l'utilisait comme un délai entre deux coups.
4. `CALAGE` dans `regles.js` : coefficients d'équilibrage par-dessus les fiches, qui restent intactes (soins, PV des tanks, quelques unités).
5. Inventés ici : noms des cartes, talents, gestes des Rares possédés, chiffres des capacités, couleurs des teintes, sursaut du Totem, pulsation du tambour.
6. Coûts de Sylve, MC Krash, Brann et Véranne : ceux du fichier, jamais passés au recalibrage de juillet (180 à 340 contre environ 100 ailleurs).
7. Ranulf est offert au départ, car un héros est obligatoire.

## Pas fait, pas prouvé

- Aucun essai sur carte graphique réelle ni iPhone : images par seconde inconnues. Chrome testé en rendu logiciel. Son jamais écouté.
- Équilibrage : IA contre IA, pas de joueurs. Six héros restent à brancher (Grindlewick, Elowen, Ruumba, Grum, Sevan le Montagnard, Flo).
- Pas de campagne, Bazar, reliques, rotations ni classement.
- La figurine 3D est procédurale : les modèles de la bibliothèque privée ne sont pas utilisés.

## Suite conseillée

1. Bobinch joue trois parties par carte et note où il s'ennuie. 2. Rapprocher avec la V5 : importer son profil et ses talents dans `progression.js` si elle fait foi. 3. Brancher les héros manquants. 4. Ensuite seulement, missions de campagne sur ces cartes.
