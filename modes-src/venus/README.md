# Le Pèlerinage de Vénus

Mode narratif et combat d'Outbinched : le salon, le chemin, trois pièces, le seuil, la lettre, le retour, puis les soirs. Une dizaine de minutes en allant droit au but.

```
npm ci
npm test                          # règles du combat, sans navigateur
node build.mjs                    # dist/index.html, autonome
node build.mjs --publier          # copie aussi dans public/outbinched/modes/venus/
node outils/parcours.cjs [nom]    # voyage, voyage2, chute, soirs, cockpit, telephone (Playwright)
```

- `src/moteur.js` : règles pures ; `src/donnees.js` : chiffres et textes, marqués `[CANON]` ou `[PROPOSITION]`.
- `src/lieux.js`, `src/pantins.js`, `src/matiere.js`, `src/rendu.js`, `src/son.js` : images et sons, tous générés par le code.
- `src/main.js` : enchaînement, commandes, sauvegarde `outbinched-venus-v1`, contrat du cockpit (id `venus`).

Commandes : ZQSD ou flèches, J frapper, K garder, Espace esquiver, A Respiration, R Le Refus, F Je Reste, E répondre, Échap pause. Au doigt : manche à gauche, boutons à droite.

Le mode ne dépend d'aucun ordre de déblocage. `?atelier=1` ajoute un choix de scène dans la pause. Avant de décrire les scènes de fin dans un texte public, demander à l'auteur.
