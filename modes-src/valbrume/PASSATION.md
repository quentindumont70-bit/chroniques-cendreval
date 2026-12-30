# Valbrume, monde ouvert : passation (30/12/2026)

Pour Dot, et pour quiconque reprend. Tout est ici : code, modèles, tests. Rien d'autre n'est nécessaire.

## Ce que c'est maintenant
Un mode complet, du titre à la fin : le seuil de nuit, puis une vallée ouverte où midi est resté coincé. Trois éclats de l'anneau (lac, bois des Sonneurs, tour du Guet), dans l'ordre qu'on veut. Chaque éclat fait avancer l'heure : midi, or, couchant, nuit. À la nuit, le dernier Veilleur se lève devant la citadelle.

- On marche, court, saute, nage, plane (après la tour), esquive, frappe. Clavier et souris, manette, tactile.
- 4 Veilleurs, 18 traqueurs (6 seulement la nuit), 5 braises (repos, reprise, voyage depuis la carte), 8 lieux nommés.
- Carte peinte depuis le vrai relief, boussole, objectif, sauvegarde automatique, musique et sons synthétisés.
- Quatre accès cachés. Ils ne figurent ni sur la carte, ni sur la boussole, ni dans les objectifs.

## Commandes
`npm install`, puis `npm run build` (sort `out/valbrume.html`, un seul fichier), `npm test`, `npm run types`, `npm run bake` (recuit `src/monde.glb`, environ 5 s). `node tests/navigateur/partie-complete.cjs` joue toute l'aventure dans Chromium (Playwright requis).

## Où changer quoi
| Fichier | Contenu |
|---|---|
| `demo/aventure.ts` | textes, objectifs, répliques, ordre de l'histoire, sauvegarde, table `SECRETS` |
| `demo/bete.ts` | comportement des traqueurs |
| `demo/jeu.ts` | boucle, combat, commandes, actions, menus, lien avec le cockpit |
| `src/monde.ts`, `src/relief-vallee.ts` | places, collisions, eau, relief (fonctions pures) |
| `src/rampes.ts` | couleurs, et couleurs de chaque heure |
| `src/vallee.ts`, `src/sol-vivant.ts`, `src/meute.ts` | rendu |
| `bake/monde.ts` | modèles des lieux, 100 % code |

## Accès cachés (SPOILER, table `SECRETS`)
| Accès | Mode annoncé au cockpit |
|---|---|
| Descendre au puits, dès un éclat, jusqu'au fond de la galerie | `cryptes` |
| Écouter trois fois l'arbre creux du bois | `willow` |
| S'asseoir sur la chaise de la cabane, le soir | `role-critique` |
| Rester assis 12 s sur le banc d'en haut | `accalmie` |

Le mode envoie `{type:'outbinched:decouvrir', id}`. Le reste du contrat est inchangé (`BRANCHER-UN-MODE.md`). Le cockpit décide seul de ce qu'il en fait.

## Règles à respecter
- Clé de sauvegarde : `outbinched-valbrume-v1`. Aucune clé `cendreval-*` n'est lue ni écrite.
- Le repli sans WebGL 2 (tes points DOT-01 à 03) est désormais dans la source, au début de `demo/jeu.ts`.
- Après un changement, copier `out/valbrume.html` vers `public/outbinched/modes/valbrume/index.html` en ajoutant `<meta name="robots" content="noindex">` dans `<head>`, et vers le cockpit privé.
- Les 34 héros de la bibliothèque 3D n'ont pas été touchés ni intégrés.

## Vérifié, et pas vérifié
Vérifié : 16 tests (tout est atteignable à pied, rien n'enferme, sauvegarde abîmée, cloches, bêtes, secrets jamais nommés), partie entière jouée automatiquement sans erreur (avec des sauts d'un lieu à l'autre), vraie boucle au clavier dans un cadre, écrans tactiles paysage et portrait, repli sans WebGL. Dessin : 60 à 120 appels, 180 000 à 520 000 triangles, ombre comprise.
Pas vérifié : images par seconde sur un vrai téléphone ou PC, vraie manette, oreille humaine sur la musique, difficulté ressentie.

## Ce que Dot peut reprendre
1. L'intérieur de la citadelle : l'escalier derrière la porte est posé, la fin s'arrête à son pied (`P0.fini` dans `demo/jeu.ts`).
2. Des héros de sa bibliothèque comme habitants, un par un, si Bobinch donne son accord.
3. Dans le cockpit, ce que déclenchent `cryptes` et `willow`, qui n'ont pas encore de mode jouable.
4. La version v18i du jeu complet garde sa vallée d'avant : le monde ouvert n'y est pas branché, volontairement.

Noms, textes et table des accès sont des propositions, à valider ou changer par Bobinch.
