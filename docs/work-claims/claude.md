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
