# Claude : finition du cockpit développeur (31 décembre 2026)

Base : `f7182bab`. Demande de l'utilisateur : finir le vrai cockpit développeur, 17 globes, 8 jeux jouables, 9 à observer.

Périmètre : `modes-src/cockpit/`, `public/outbinched/index.html` (construit par `node build.mjs --publier`) et `public/outbinched/cockpit-options.js`.
Hors périmètre : `public/outbinched/brawls/`, `public/outbinched/modes/`, progression, narration, verrou joueur.
Clés locales existantes inchangées. Une clé ajoutée : `outbinched-cockpit-confort-v1` (effets, cadence, mouvements). Aucune sauvegarde `cendreval-*`.
Statut : proposé en PR brouillon, aucune fusion ni publication par Claude.
