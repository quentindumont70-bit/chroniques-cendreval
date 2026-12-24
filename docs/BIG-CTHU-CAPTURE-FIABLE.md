# Capture quotidienne : de l'idée au véritable enregistrement

L'accueil Quotidien local donne accès à Capture rapide. Les catégories qui ne disposent pas d'un vrai transfert sont des classements de la boîte d'entrée, pas des créations de dossier, recette ou séance.

Priorités et Agenda gardent leurs propres enregistrements. Le transfert réutilise la clé de capture existante, valide la destination sur sa vraie structure et relit le résultat avant d'annoncer un envoi. Un titre de plus de 120 caractères ou des notes de plus de 800 caractères restent dans Capture si la destination est Agenda : rien n'est tronqué. Pour les priorités, le titre est transféré, et les notes/échéance restent clairement dans la capture. Une date de calendrier invalide est à corriger. Une destination illisible n'est jamais écrasée ; la capture reste à traiter. Les liens de confirmation ouvrent la priorité ou l'événement précis quand le record est retrouvé.

Le stockage de captures ne filtre ou ne tronque plus silencieusement les enregistrements illisibles. Les onglets relisent la valeur attendue avant de modifier et vérifient l'écriture ; les conflits préservent la saisie et demandent un rechargement explicite. Ce sont des contrôles optimistes locaux, pas une transaction distribuée atomique. Si la destination est confirmée mais la capture ne l'est pas, la reprise réutilise la référence de transfert sans recréer un doublon. Le cockpit complet et les anciens champs restent présents. Aucun compte ni service externe.

## Vérification
- `npm run test:big-cthu`, `npm run build:pages`, `node scripts/stage-big-cthu-beta.mjs`.
- `CHROMIUM_PATH=/chemin/chromium python tests/big-cthu-capture-fiable.py` : vrai parcours trois formats, uniquement fixtures locales, médias et trafic externe bloqués.

La reprise d'un transfert partiel confirme seulement le contenu réellement projeté : titre pour Priorités ; titre, date et notes pour Agenda. Les modifications indépendantes du module de destination ne sont pas écrasées. Si un autre transfert existe, ou si date/titre/notes diffèrent du record lié, la capture reste à traiter et propose l'ancien lien sans refaire l'envoi. La reprise d'un Agenda sans date propose la date déjà liée.
