# Claude : trois jeux au cockpit Outbinched (31 décembre 2026)

Base : `847946f`. Demande de l'utilisateur : publier les jeux de la nuit sans rien casser.

Périmètre : `public/outbinched/modes/{raid-dernier-tableau,fosse,donjons}/` (builds, nouvelles) et quatre points de `public/outbinched/index.html` : l'entrée et le globe du nouveau raid, l'état des modes `fosse` et `donjons`, les globes montrés à la première visite, l'effacement du bouton « Remonter » dans les deux modes qui ont leur propre sortie.
Greffé sur la page de main : les Options, la Carte, le Journal et le globe Brawls sont conservés tels quels. L'ancien raid n'est pas touché.
Clés locales : `outbinched-raid-mercredi-v1`, `outbinched-fosse-v1`, `outbinched-donjons-v1`. Aucune sauvegarde `cendreval-*`.
