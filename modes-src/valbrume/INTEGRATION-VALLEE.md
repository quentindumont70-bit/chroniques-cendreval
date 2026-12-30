# La vallée peinte : note d'intégration (28/12/2026)

Suite du seuil de Valbrume. Rien n'est déployé ni poussé. Le seuil reste branchable dans la v18h comme avant (voir `INTEGRATION-SEUIL.md`). **La vallée est un module jouable dans la démo, pas encore branché dans la v18h.**

## Direction

La référence donnée par Bobinch sert de cible d'ambiance : grain pixel net, couleurs franches, plans successifs du vert au bleu cobalt, torche chaude contre monde froid. Aucun élément n'en est repris. Ce qui est à nous : la nuit et le jour séparés par une porte, l'anneau brisé, la citadelle qui a poussé dedans, les Veilleurs.

## Nouveaux fichiers

| Chemin | Rôle |
|---|---|
| `src/rampes.ts` | la palette commune : 15 rampes de 6 couleurs. **Changer l'ambiance du jeu se fait ici.** |
| `src/peinture.ts` | `creerPeinture(renderer)` : rendu basse définition, contour, palette, tramage |
| `src/relief-vallee.ts` | fonctions pures : relief, chemin, sol marchable, limites, maisons, puits |
| `src/vallee.ts` + `vallee.glb` | `creerVallee(matieres, nuages, {qualite})` : terrain, forêt, village, ciel, ruisseau |
| `src/flore.ts`, `src/torche.ts` | arbres et flamme dessinés par le code |
| `bake/vallee.ts`, `bake/cuire-vallee.ts` | générateur des modèles (1,5 Mo) |

## Brancher la vallée dans le jeu

1. La déclarer comme une nouvelle zone. Le sol est `solVallee(x, z)`, les limites sont `bornerVallee(x, z)`.
2. À l'entrée de zone : `creerVallee(...)`, puis `update(dt, camera, torche)` à chaque image.
3. Remplacer `depth-grade.ts` par `creerPeinture` dans cette zone, avec `LinearToneMapping`. Garder les deux passes à la fois salirait les couleurs.
4. Pour un Veilleur en plein jour, donner aux uniformes du seuil les valeurs de `JOUR`. L'exemple complet est `habiller()` dans `demo/jeu.ts`.

`ambiance.ts` a changé : le seuil passe en indigo et violet, y compris dans la v18h avec `?seuil=1`. Typecheck sans erreur, 290 tests `expedition*` sur 290.

## Mesures

Passe d'ombre comprise, comptées par `renderer.info`.

| Démo | Appels, seuil | Triangles, seuil | Appels, vallée | Triangles, vallée |
|---|---|---|---|---|
| Détaillée | 30 | 521 k | 28 | 602 k |
| Équilibrée | 27 | 246 k | 27 | 365 k |
| Fluide | 21 | 154 k | 24 | 237 k |

En image « Pixel peint », la scène est calculée en 370 lignes environ, quelle que soit la taille de l'écran. Un pixel peint couvre toujours un nombre entier de pixels de l'écran.

## Limites connues

- **Images par seconde sur iPhone toujours non mesurées.** La démo les affiche dans son menu.
- Les deux lieux sont chargés ensemble dans la démo. Dans le jeu, charger la vallée à l'approche de la porte.
- Les arbres lointains et les feuillus sont des cartes tournées vers l'œil : de très près, cela se voit. Ils sont tenus hors de la zone marchable.
- La zone jouable s'arrête à la sortie du village. La citadelle est un décor, sans accès.
- Les maisons sont fermées et il n'y a pas d'habitants.
- La démo n'est pas équilibrée : le second Veilleur est identique au premier.

## Accès secret

`PUITS` (`relief-vallee.ts`) est une accroche prête : quand on s'approche du puits, l'eau remue et un message s'affiche. Rien d'autre n'est câblé.
