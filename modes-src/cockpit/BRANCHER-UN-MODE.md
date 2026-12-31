# Brancher un mode dans le cockpit

Prototype autonome : il ne contient pas ton cockpit développeur existant, dont le code n'était pas disponible. Rien n'est poussé sur GitHub ni déployé sur le site du jeu.

## Trois façons, de la plus rapide à la plus propre

1. **Pour essayer, sans toucher au code.** Ouvre l'atelier (bouton ou F2), choisis le mode, colle l'adresse de sa page dans « Brancher une page ». Le lien ne sert que quand l'atelier est ouvert. Dans la version publiée sur claude.ai, les pages d'autres sites sont bloquées : utilise la version téléchargée.
2. **Une build séparée.** Copie-la dans `modes/<id>/index.html`, puis passe `etat` de `'attendu'` à `'jouable'` dans `src/registry.ts`. Lance `npm run build`.
3. **Un module TypeScript.** Donne au mode `entree: { type: 'module', load: () => import('./modes/mon-mode') }`. Exemple complet : `src/modes/accalmie.ts`.

Un nouveau mode demande une entrée dans `src/registry.ts`, un décor miniature dans `src/globes.ts`, une place sur la mer dans `src/lieux.ts` et un portrait : ajouter son id à la fin de `PORTRAITS` (`src/vignettes.ts`), puis `node build.mjs && node outils/vignettes.cjs && node build.mjs --publier`. `npm test` signale un oubli.

Pour vérifier d'un coup que tous les jeux répondent : Atelier, « Vérifier les jeux ». Les erreurs d'un jeu servi sur la même adresse s'écrivent dans le journal de l'Atelier.

## Ce que le mode et le cockpit se disent (iframe)

`modes/gabarit/index.html` montre tout en vingt lignes.

| Sens | Message | Effet |
|---|---|---|
| mode vers cockpit | `{ type: 'outbinched:pret' }` | demande le contexte |
| cockpit vers mode | `{ type: 'outbinched:bienvenue', contexte }` | `mode`, `options`, `atelier`, `volume`, `mouvementReduit` |
| mode vers cockpit | `{ type: 'outbinched:quitter', resultat }` | retour en cabine ; `resultat` accepte `titre`, `texte`, `score` |
| mode vers cockpit | `{ type: 'outbinched:decouvrir', id }` | le mode `id` remontera au retour |
| cockpit vers mode | `outbinched:pause`, `outbinched:reprise` | onglet caché, puis revenu |

Une build qui ignore ces messages fonctionne quand même : le bouton « Remonter » reste affiché par-dessus.

## Cacher un accès secret

Dans n'importe quel mode, par exemple derrière un mur de Valbrume :

```js
parent.postMessage({ type: 'outbinched:decouvrir', id: 'cryptes' }, '*');
```

Le joueur ne voit rien sur le moment. À son retour en cabine, le tentacule remonte.

## Règles tenues par le code

- Un mode caché n'existe ni dans la scène, ni dans la réglette, ni au sonar. Aucun emplacement vide ne trahit combien il en reste (règle de `Carte_Du_Monde.md`).
- Les réglages marqués `atelier: true` gardent leur valeur par défaut en vue joueur.
- Le cockpit n'écrit que la clé `outbinched-cockpit-v1`. Il ne lit ni n'écrit les sauvegardes du jeu.
- La porte d'entrée est un réglage (`porte`), Valbrume par défaut. L'atelier permet d'en changer.

## Commandes

`npm ci`, `npm run typecheck`, `npm test`, `npm run build` (dossier `dist`). `node build.mjs --joueur` produit `dist-joueur`, sans atelier ni notes de découverte. Les noms des modes secrets restent lisibles pour quelqu'un qui fouille le fichier.
`node outils/parcours.cjs` rejoue un parcours complet dans Chromium (Playwright requis, les deux builds faites).

## Provisoire ou à confirmer

- « La Courte Binch » est un titre proposé. « Le Reliquaire des Légendes » est un nom de travail des docs.
- Les accroches des modes sont des propositions, sauf celle de Valbrume, reprise de l'écran titre.
- Vacarme et Ladder sont supposés connus dès le départ ; les docs ne le disent pas noir sur blanc.
- Les docs ne donnent aucune condition de découverte pour les Cryptes Muettes et Willow.
- Quand tous les secrets sont trouvés, une présence apparaît au fond, sans texte.

## Déjà branchés (28/12)

- `modes/valbrume/index.html` : la démo autonome du seuil (`seuil-de-valbrume.html`).
- `modes/role-critique/index.html` : la table autonome (`role-critique.html`), mode secret.

**Remplacer une build** : écraser ce seul fichier, puis `npm run build`. Sur la page claude.ai du cockpit, republier ce seul fichier sous le même chemin suffit. La nouvelle build n'a rien à changer. Si son HUD bouge, vérifier la place du bouton « Remonter » (`#hote[data-mode=valbrume]` dans `src/style.css`).
En jeu sur PC, la souris est capturée : Échap, puis « Remonter ».

## Sur la carte

La surface donne une île à chaque mode visible. Elle reprend le décor du globe (`globes.ts`) : rien de plus à dessiner. Ajouter seulement sa place dans `src/lieux.ts` (`PLACES`, [x, z]) ; un test vérifie qu'elle tombe dans l'eau et ne touche aucune autre île. Un mode caché n'a ni île, ni nom, ni place visible.

`sans3D: true` dans le registre : le mode se joue sans WebGL et passe en tête de la page de repli.

## Construire, vérifier, livrer

- `npm ci`, puis `npm run typecheck`, `npm test`, `node build.mjs --publier` (réécrit seulement `public/outbinched/index.html`).
- `node outils/parcours.cjs` : vrais clics sur la page construite, avec les vrais modes de `public/`, sur PC, téléphone et sans WebGL.
- Ne plus greffer à la main dans `public/outbinched/index.html` : cette page sort maintenant de cette source.
