# Mon quotidien : reprendre une action réelle sans chercher

Le premier écran local affiche deux prochaines actions du fil existant, ordonnées par les mêmes rangs et avec le lien précis vers la source. Il ne crée ni tâche ni échéance ; le résumé ne dépend pas du filtre détaillé. « Tout voir » ouvre le fil complet et enlève son filtre/recherche en mémoire, sans modifier les données.

Le fil et son résumé ne lisent que les familles actives qu'ils savent représenter (Agenda, Maison, Stock, Jeux) et les actions transversales Priorités/Captures. Les éléments Studio privés et les familles inactives ne sont plus remontés dans ce fil local ; les favoris associés sont conservés sans être proposés dans ce contexte. La vue complète historique récupère ses sources comme avant. Une préférence illisible limite la lecture aux actions transversales, avec avertissement. Le radar Agenda/Maison applique les mêmes choix pour ne pas contredire le fil. Les outils restent consultables sur action explicite au catalogue ; il s’agit d’un réglage d'affichage, pas d'un contrôle d’accès.

Vérifications : `node --test tests/big-cthu-quotidien-actions.test.mjs`, `npm run test:big-cthu`, `npm run build:pages`, `node scripts/stage-big-cthu-beta.mjs` et test Chromium fictif `ROOT=/chemin/big-cthu-beta OUT=/chemin/sortie CHROMIUM_PATH=/chemin/chromium python tests/big-cthu-quotidien-actions.py`.
