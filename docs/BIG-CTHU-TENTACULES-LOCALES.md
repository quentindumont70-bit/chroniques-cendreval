# Big Cthu : les tentacules actives dans le quotidien local

Le choix **Quotidien local** (accueil réversible) distingue maintenant une famille de tentacules visible sur l'accueil d'un outil épinglé individuellement. Dix familles décrites par leur usage, chacune ouverte vers un vrai module. Sans réglage, les familles correspondant aux raccourcis existants sont proposées sans écriture ; après choix explicite, l'ordre et même le choix vide sont conservés.

Retirer une famille masque ses accès sur cet accueil sans retirer les épingles ni supprimer ses données. Le catalogue local reste consultable, marque les familles inactives et permet une ouverture ponctuelle. Les outils transversaux (priorités, capture, coffre, relevé global de reprise) restent disponibles ; les compteurs transversaux ne filtrent ni ne déplacent les données. Le cockpit complet retrouve ses accès et épingles habituels. Ce paramètre de navigation ne constitue ni une inscription, ni un rôle, ni un contrôle d'accès, ni une séparation des bases.

Le coffre V27 mémorise le nouveau champ facultatif; un ancien fichier sans ce champ préserve le choix existant. Les onglets détectent les changements et refusent les brouillons devenus obsolètes, y compris si la proposition issue des épingles a changé. Il s'agit de relecture et contrôle optimiste local, pas d'une transaction backend atomique. Un tableau invalide ou dupliqué est refusé.

## Tests locaux
- `npm run test:big-cthu`, `npm run build:pages`, `node scripts/stage-big-cthu-beta.mjs`.
- `CHROMIUM_PATH=/chemin/chromium python tests/big-cthu-tentacules-local.py`, données fictives, trafic externe et médias bloqués.
- `BASELINE=1 BASELINE_ROOT=/chemin/base/big-cthu-beta` relève l'absence de choix de familles dans le cockpit précédent.
