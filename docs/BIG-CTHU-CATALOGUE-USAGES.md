# Découvrir un usage, le garder dans son accueil

En vue Quotidien local uniquement, le catalogue permet de parcourir les familles de tentacules et indique lesquelles sont actives. Une recherche de texte reste globale parmi les outils locaux ; un résultat appartenant à une seule famille affiche son état et permet de l'ajouter ou la retirer directement de l'accueil, sans épinglage forcé. Une famille inactive reste consultable, les données ne sont ni déplacées ni effacées. Les actions transversales demeurent accessibles. Le lien direct #catalogue ouvre effectivement le catalogue en mode local. Aucune réorganisation de la vue historique complète, aucun compte ni contrôle d'accès.

L'état dérive exclusivement du réglage local déjà utilisé, et la même sauvegarde conserve ce réglage. Un formulaire de familles ouvert doit être terminé ou annulé avant une action du catalogue. Un changement depuis une autre vue ou un autre onglet déclenche une relecture et interdit l'écrasement du choix ; stockage illisible conservé. Relecture optimiste locale, pas une transaction distribuée.

## Contrôles
- `node --test tests/big-cthu-cockpit-tool-finder.test.mjs`, `npm run test:big-cthu`, `npm run build:pages`, `node scripts/stage-big-cthu-beta.mjs`.
- `CHROMIUM_PATH=/chemin/chromium python tests/big-cthu-catalog-usages.py`, profils vierges et données fictives, formats 320/390/1280, URLs locales et aucun média ni réseau externe.
