# Claude — La Binch · Assistant Trading (Hôtel des ventes WoW Forever)

Base : 70221a3335f2d01f8972c082afad5437b75fa4fd (main au 16 novembre 2026).
Branche : feature/claude-ah-trading-advisor (nom imposé par l'utilisateur). Aucun push sur main.
Revue prévue : ChatGPT ; intégration : l'utilisateur ou l'intégrateur désigné.

## Périmètre réservé

Nouveaux fichiers, sans réécriture des modules existants :

- `public/binch/ah-trading-core.js` : moteur économique pur, testable sous Node.
- `public/binch/ah-trading.js`, `public/binch/ah-trading.css` : onglet « Assistant Trading ».
- `tests/binch-ah-trading.test.mjs` : tests du moteur.
- `docs/BINCH-TRADING.md` : faisabilité de la collecte AH, architecture, limites.

Fichiers partagés modifiés au strict minimum :

- `public/binch/index.html` : deux balises (CSS + scripts), rien d'autre.
- `.github/workflows/pages.yml` : une ligne pour lancer le test du moteur.

Non modifiés volontairement (PR #129 ouverte dessus) : `ah-market.js`, `ah-craft.js`,
`market-bridge.js`, `addon/GrimoireSync/*`. Aucun changement Big Cthu ni Tournée.

## Statut

Livré en PR (voir `docs/BINCH-TRADING.md`). Périmètre réservé jusqu’à fusion ou abandon de la PR.

---

# Claude — Tournée · passation par lien (12 décembre 2026)

Base : fcda365 (`dot/tournee-passation-jour-unique`). Branche : `claude/tournee-lien-autoporteur`. Aucun push sur main.

Périmètre : `big-cthu-beta/tournee-passation-link.js` (nouveau), mode invitée et feuille « Lien invité » dans
`big-cthu-beta/tournee-complete.html`, `big-cthu-beta/sw.js` (cache v325 + nouveau module), tests
`tests/tournee-passation-*.{mjs,cjs}`, `tests/tournee-guest-preview.test.mjs`, `docs/TOURNEE-PASSATION.md`.

Statut : PR ouverte, en attente de relecture et d’essai sur iPhone.

---

# Claude — Tournée · lien remplaçant : plusieurs photos par patient (13 décembre 2026)

Base : 31af78c (main). Branche : `claude/tournee-lien-toutes-photos`. Aucun push sur main.

Périmètre : `big-cthu-beta/tournee-passation-link.js` (photos en liste), feuille « Lien invité » de
`big-cthu-beta/tournee-complete.html` (sélecteur multiple), `big-cthu-beta/sw.js` (cache v328),
tests `tests/tournee-passation-link.test.mjs`, `tests/tournee-guest-preview.test.mjs`,
`tests/tournee-passation-browser.cjs`, `docs/TOURNEE-PASSATION.md`.

Statut : PR ouverte, en attente d'intégration (lien de Julie du lundi 14 décembre).

---

# Claude — Tournée · photos gardées sur l'appareil (13 décembre 2026)

Base : f131ccc (main). Branche : `claude/tournee-photos-appareil`. Aucun push sur main.

Périmètre : `big-cthu-beta/tournee-photo-store.js` (nouveau), blocs photos de `big-cthu-beta/tournee-complete.html`
(photoAdd, photosBlock, lien remplaçant), `big-cthu-beta/sw.js` (cache v329 + nouveau module),
tests `tests/tournee-photo-store.test.mjs`, `tests/tournee-passation-browser.cjs`, `tests/tournee-guest-preview.test.mjs`,
`docs/TOURNEE-PASSATION.md`.

Statut : PR ouverte, en attente de relecture et d'essai sur iPhone.

---

# Claude — Outbinched · cockpit des modes : Rôle Critique et raid Nefarian (travail du 28 décembre 2026, note du 30 décembre)

Note de suivi pour la reprise (Dot / Codex). Ce travail a été fait **hors de ce dépôt**, dans le cockpit privé des modes :
aucun code ni fichier du jeu publié depuis ce dépôt n'a été modifié. Cette note est le seul ajout ici.

## Fait (état au 28 décembre)

**Rôle Critique** (table de JDR 3D pixel art, mode `role-critique`)
- Aventure VII « Le nom qui refuse » complète : tournoi, tente des cendres, nuit à la rivière, aube devant la guilde, trois fins.
- Aventure I « Le village qui n'oublie rien » : trois fins.
- Gros plans sur les figurines qui parlent, combat plus percutant, indices qui aident aux jets suivants,
  répliques des compagnons dans les nouveaux actes.
- Interface : menu pause, réglages, carnet d'indices, écran de fin, rejouer le dernier choix. Sauvegardes conservées.

**Raid du mercredi** (nouveau mode `raid-nefarian`, visible dès le départ)
- Le joueur est main tank à quarante : 42 drakônides, Nefarian, appels de classe, squelettes (environ 5 minutes).
- 154 répliques doublées en français (voix de synthèse, membres du Discord inventés), musique jusqu'au breakcore.
- Deux difficultés, formats ordinateur et téléphone.

## À valider par l'utilisateur

Ajouts de Rôle Critique absents de ses textes : fouilles de la tente (hache, plaquettes, « crues »), Tisk qui sonne le cor
de la campagne, choix du porteur du nom (Grimjaw / joueur / Bruska), prix de chaque fin, répliques de l'autre chef, Hurga.

Raid : mixage et fluidité. Premier retour le 30 décembre très positif sur le résultat, sans préciser le mode.

## Non testé

- Aucun des deux modes n'a été essayé sur un vrai téléphone (navigateur au format téléphone seulement).
- Rôle Critique : les six fins ont été jouées sans erreur ; le meneur « Libre », modifié en ligne pendant le travail,
  a été conservé mais pas essayé avec son modèle local. Le Verrou IA n'a pas été traité (demande de l'utilisateur).
- Raid : son jamais écouté à l'oreille (niveaux mesurés, paroles vérifiées par transcription).

## Où sont les sources

Dans les fichiers partagés du projet Claude, **pas sur GitHub**. Dot / Codex n'y a pas accès directement :
demander à l'utilisateur de les transmettre si besoin.

- `Role Critique/role-critique-source.zip` (construction : `node build.mjs`). La copie des sources sur Drive est périmée.
- `Raid Nefarian/raid-nefarian-source.zip` (mode d'emploi : `src/LISEZMOI.md`).

## Pièges pour mettre à jour le cockpit

- Le cockpit est aussi modifié hors du projet Claude : **relire la version en ligne juste avant**, fusionner,
  puis ne publier que ses propres fichiers (mode patch). Ne jamais remplacer le cockpit entier avec une copie ancienne.
- Ajout du raid à un cockpit qui ne l'a pas : `python3 src/ajouter-au-cockpit.py live.html sortie.html`
  (entrée et globe dans `index.html`, page dans `modes/raid-nefarian/index.html`).
- En navigateur piloté (`navigator.webdriver`), la boucle d'image du cockpit et du raid ne démarre pas : l'écran noir
  est normal. Lancer Chrome avec `--disable-blink-features=AutomationControlled` ; pour le raid seul,
  `window.raid.image(dt)` fait aussi avancer l'image.

---

# Big Cthu Néo, prototype isolé (30 décembre 2026)

- Branche : `claude/project-thread-b09b2w`. Périmètre réservé : `prototypes/big-cthu-neo/` et `docs/BIG-CTHU-NEO-AUDIT.md`.
- Aucun fichier de `big-cthu-beta/`, `package.json` ou du service worker n'est touché. V404 (PR #559) reste à Codex.
- Prototype non déployé, données fictives, préfixe `cthu-neo-essai:`. Passation : `prototypes/big-cthu-neo/LISEZMOI.md`.

---

# Claude — Tournée à deux et planning (30 décembre 2026)

Branche : `claude/project-thread-2nc4ir`. Périmètre : `big-cthu-beta/tournee-partage*`, `tournee-planning.js`,
`tournee-rejoindre.html`, `tournee.webmanifest`, leurs tests, `docs/TOURNEE-PARTAGE.md`, et les points d'accroche dans
`tournee-complete.html` et `sw.js` (cache v405). Les clés de stockage existantes sont conservées.

Lecture seule (30 décembre) : `big-cthu-beta/tournee-lecture*`, `tests/tournee-lecture*`, `tests/tournee-existant-lecture-browser.cjs`,
`docs/TOURNEE-LECTURE.md`, `tournee-qr.js` (qrcode-generator 2.0.4, MIT), bouton dans Remplas (`tournee-complete.html`), `sw.js` (cache v410).

Partage simplifié (30 décembre, soir, demande de l'utilisateur) : branche `claude/tournee-pdf-lien-simple`. Seuls le lien
remplaçant et le PDF restent proposés. « Tournée à deux » et « Lecture seule » sont retirés de l'écran (fichiers conservés ;
la synchro n'est chargée que sur un téléphone déjà relié, pour couper l'accès). PDF possible sans les photos non vérifiées, sur
choix explicite. Cache v411. Ne pas remettre ces boutons sans demande de l'utilisateur.

- 30/12 (suite) : PDF de passation remis en page (cartes lisibles) et copie du lien réparée sur iPhone ; cache v412.

- 30/12 (soir) : ambiance zen du PDF (désactivable) et feuilles sur la page remplaçant (désactivables) ; cache v413.

- 31/12 : PDF remplaçant zen, un paysage par page, modules `tournee-passation-zen.mjs` et `tournee-passation-zen-scenes.mjs` ; cache v419.
