# Big Cthu : organiser l'accueil sans perdre ses outils

Sur le cockpit historique, un navigateur vierge affiche d'abord des accès spécialisés et privés, même sans abonnement ou compte. Le choix de raccourcis est une liste locale d'épingles, pas une activation des services.

**Mon accueil** propose une vue « Quotidien local » : agenda, priorités et reprise immédiate, puis catalogue d'outils locaux. Le cockpit complet demeure la vue historique par défaut jusqu'à décision explicite. Le changement de vue ne réécrit ni les favoris, ni les données des modules ; les épingles spécialisées sont seulement masquées et retrouvent leur place lors du retour au cockpit complet. Le choix est mémorisé par navigateur, synchronisé entre ses onglets, avec refus des réglages illisibles. Les collectes ne sont pas affichées dans la vue locale si aucune cadence n'est configurée.

Le coffre V27 exporte le choix lorsqu'il existe ; un ancien fichier sans cette préférence laisse le réglage existant inchangé. Ce réglage ne crée aucun compte, service privé, synchronisation entre appareils, ou contrôle d'accès. Les accès masqués restent disponibles dans le cockpit complet et via leurs pages habituelles. Il ne faut pas présenter cette vue comme une séparation de données ou de droits d'accès.

## Vérification
- `npm run test:big-cthu`, `npm run build:pages`, `node scripts/stage-big-cthu-beta.mjs`.
- `CHROMIUM_PATH=/chemin/chromium python tests/big-cthu-accueil-local.py` ; navigation réelle sur trois tailles avec réseau externe et médias bloqués.
- `BASELINE=1 BASELINE_ROOT=/chemin/base/big-cthu-beta` pour relever les liens spécialisés du cockpit historique.
