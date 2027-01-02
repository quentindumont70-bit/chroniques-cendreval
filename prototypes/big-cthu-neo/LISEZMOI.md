# Big Cthu Néo, prototype isolé

Audit : `docs/BIG-CTHU-NEO-AUDIT.md`. Rien ici n'est déployé : GitHub Pages ne publie que `big-cthu-beta/` depuis `main`.

```
node prototypes/big-cthu-neo/outils/assembler.mjs             # crée dist/index.html, une page autonome (non suivie par git)
node --test prototypes/big-cthu-neo/tests/noyau.test.mjs
node prototypes/big-cthu-neo/tests/parcours.mjs prototypes/big-cthu-neo/dist/index.html [dossier-captures]   # demande Playwright
node prototypes/big-cthu-neo/outils/sculpter.mjs ../img 1     # refait les images de la créature
```

| Fichier | Rôle |
|---|---|
| `src/noyau.js` | Données, sans écran. Actions groupées, annulables, refusées en cas de conflit. |
| `src/scene.js` | Créature animée, en pause hors écran, définition réduite si l'appareil peine. |
| `src/contenu.js` | Icônes, catalogue des 13 tentacules, pensées originales, exemple fictif. |
| `src/app.js`, `style.css`, `index.html` | Pages, gestes, aperçus, cuisson, personnalisation. |

## Données

Mêmes clés et formats que la version en service, précédés de `cthu-neo-essai:`. Le prototype ne lit ni n'écrit les vraies clés. Champs ajoutés aux tâches : `due`, `doneAt`. Une liste illisible est signalée et jamais réécrite.

Réglages d'affichage (`big-cthu-neo-reglages-v1`, `v:2`) : `bras` (les trois premiers sont les grands), `blocs`, `masques`, `teinte`, `ambiance`, `texte`, `main`. Une version sans `v` est complétée à la lecture.

## Pour Codex

- Migrations, sauvegarde et restauration ne sont pas traitées ici. `importer` dans `noyau.js` ne sert qu'à essayer une copie et peut être remplacé.

- Ne pas fusionner tel quel dans `big-cthu-beta/` : reprendre par étapes, dans l'ordre de l'audit.
- `personal-routine.js`, `maison-collectes.js` et `kitchen-shared.js` sont lus au moment d'assembler. Si leur API change, relancer les tests.
- Retirer le préfixe `cthu-neo-essai:` brancherait le prototype sur les vraies données : pas avant une sauvegarde complète.
