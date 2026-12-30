# Le seuil de Valbrume : note d'intégration (27/12/2026)

Module Three.js isolé (three 0.180.0, aucune autre dépendance). Rien n'est déployé ni poussé. Base testée : **v18h**. La v167/v168 en ligne n'a pas été vue : les coordonnées de la vallée sont à recontrôler dessus avant tout branchement.

## Contenu

| Chemin | Rôle |
|---|---|
| `src/seuil.ts` | `creerSeuil(renderer, options)` : décor, ciel, lumières, herbe, brume, flammes |
| `src/veilleur.ts` | `creerVeilleur(seuil, options)` : le Veilleur, autonome ou posé sur le squelette du jeu |
| `src/pont-v18h.ts` | pont d'essai déjà testé dans une copie de la v18h |
| `src/ambiance.ts` | **tous** les réglages (couleurs, lumière, brume, qualités) et `SEUIL_GRADE` pour `depth-grade.ts` |
| `src/collisions-decor.ts` | volumes ajoutés par le décor, facultatifs |
| `src/finition.ts` | passe HD facultative (halo, rais, étalonnage) à la place de `depth-grade.ts` |
| `src/*.glb` | décor complet (2,6 Mo), décor allégé (1,2 Mo), Veilleur (0,3 Mo) |
| `bake/` | générateur des modèles, tout est du code, aucune ressource externe |
| `demo/` | la démo et son assemblage (`npm install`, puis `demo/construire.sh`) |

## Brancher en deux gestes

1. Copier `src/` dans `app/expedition3d/seuil/`.
2. À la toute fin de `loadZone`, dans `game.ts` :

```ts
if(zone==='valley'&&typeof location!=='undefined'&&new URLSearchParams(location.search).has('seuil'))
  void import('./seuil/pont-v18h.ts').then(m=>m.brancherSeuil(this));
```

Avec `?seuil=1`, la vallée est rhabillée. Sans le drapeau, rien ne change et rien n'est téléchargé. Résultat dans la copie v18h : `typecheck:game` sans erreur, 290 tests `expedition*` sur 290.

Le pont **masque** l'ancien décor, il ne le supprime pas. Il garde repères, PNJ, forge, projets, exploration et HUD. Il ne touche ni aux collisions, ni aux PV, ni aux dégâts, ni aux sauvegardes, ni à la Sentinelle du seuil (v4). La herse suit `threshold-portcullis`.

## Le Veilleur sur le squelette existant

`creerVeilleur(seuil, {os: kit.joints, racine: kit.root})` reprend les noms et pivots de `buildWarden()` : hips, spine, chest, neck, head, armL/R, foreL/R, handL/R, legL/R, shinL/R, footL/R, cape, grip. Un os manquant lève une erreur explicite. Les animations, durées et hitbox restent celles du jeu ; seule l'étoffe est simulée en plus. Quatre poids par sommet au maximum. `suivre(dt, kit.anim.glow)` s'appelle après l'animation.

En mode autonome, `piloter({dt, dort, bouge, garde, elan, frappe, chancele, mort})` utilise ses propres animations : l'impact tombe quand `elan` atteint 0.

## Mesures

Comptées par `renderer.info`, passe d'ombre comprise, même caméra au départ de la route.

| Vue | Appels avant | Appels après | Triangles avant | Triangles après |
|---|---|---|---|---|
| Jeu, 1920×1080, Détaillé | 192 | 159 | 176 k | 662 k |
| Jeu, 844×390, Équilibré | 193 | 159 | 176 k | 431 k |
| Démo seule, Détaillée | | 32 | | 517 k |
| Démo seule, Équilibrée | | 31 | | 286 k |
| Démo seule, Fluide | | 24 | | 163 k |

Moins d'appels, mais **2,4 à 3,8 fois plus de triangles**. Le budget iPhone visé (150 appels, 200 k triangles) est tenu par la démo en Fluide ; en jeu il est dépassé. Première économie possible : arrêter de dessiner les objets de la vallée hors du seuil.

## À savoir avant d'intégrer

- **Images par seconde sur iPhone non mesurées** : l'atelier n'a pas de carte graphique. La démo affiche la mesure dans son menu.
- **Collisions.** Contreforts, montants de porte, bornes et arbres dépassent des boîtes du jeu. Sans `COLLISIONS_DECOR`, le joueur les traverse. La liste a été comparée aux ennemis, plantes et coffres de la vallée : aucun n'est recouvert, le foyer (0, -35) mis à part, qui est solide.
- **Ennemi v2** (-14, -18) : son point d'apparition est dans la boîte du mur est de la ruine, déjà en v18h. Avec le clocher, cela se voit davantage. Proposition : x = -11,5.
- **Signaux au sol.** Les dalles dépassent le sol logique de 2 à 13 cm. Le pont remonte l'anneau et la ligne d'attaque à 17 cm pour qu'ils restent visibles.
- **Hors du seuil** (nord z > 3, côtés), le terrain est habillé mais presque nu. C'est une tranche, pas la vallée entière.
- La torche et les bras du jeu restent d'origine.
- Textures peintes au chargement (environ 1 s sur l'atelier), pas de KTX2.

## Accès secrets

Trois endroits se prêtent à une entrée cachée : l'intérieur du clocher, le mur derrière la herse et le grand anneau à l'horizon. Rien n'est câblé.
