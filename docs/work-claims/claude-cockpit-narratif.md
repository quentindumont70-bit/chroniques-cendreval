# Claude : refonte du cockpit narratif (31 décembre 2026)

Base : `86ee9e2`. Demande de l'utilisateur : chantier A, entrée vivante du jeu à la même adresse.

Périmètre : `public/outbinched/index.html`, `cockpit-options.*`, `player-hub.js` et la source `modes-src/cockpit/`.
Hors périmètre : `public/outbinched/brawls/` (chantiers B et C), `public/outbinched/modes/`.
Clés locales : `outbinched-cockpit-v1`, `outbinched-cockpit-volume-v1`, `outbinched-cockpit-render-v1`, inchangées. Aucune sauvegarde `cendreval-*`.
`player-hub.js` est remplacé par la carte en surface et le journal de `modes-src/cockpit/src`. La page publique sort désormais de cette source : `node build.mjs --publier`, plus de greffe à la main.
Statut : proposé en PR, aucune fusion ni publication par Claude.
