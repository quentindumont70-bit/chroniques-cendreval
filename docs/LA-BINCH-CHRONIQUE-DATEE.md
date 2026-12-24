# La Binch · chronique datée du personnage

L'ancien historique d'imports v1 reste conservé à l'octet, sans migration automatique : les anciens points ne garantissent pas la date du jeu ni les quatre composantes de l'identité. Le nouveau coffre de chronique v2 observe uniquement un relevé de jeu daté et correspondant au nom normalisé, royaume, race et classe du profil actif. L'heure de transfert est une information secondaire, jamais utilisée pour calculer des écarts. Aucun envoi externe.

Chaque capture est conservée au plus une fois par date de jeu et par identité, dans une limite de 60 relevés. Un réimport identique ne crée pas de progression ; si les agrégats observés d'une même date sont contradictoires, le premier relevé est conservé et cette date marquée à vérifier, exclue des comparaisons ultérieures. Aucun rapprochement de personnages homonymes ni attribution par nom seul. Le tableau n'enregistre pas le contenu brut du sac ou du journal, seulement les agrégats validés ; quantité de cuivre absente, XP non comparable et contradictions de quêtes ne deviennent pas des zéros inventés.

Les comparaisons, exports de texte et affichages sont liés à la même identité et à la version observée. La copie devenue obsolète est refusée et la vue actualisée. Les contrôles d’écriture sont optimistes et vérifiés par relecture ; ce n’est pas une transaction distribuée atomique. Les historiques d'observations sont conservés dans le navigateur, comme auparavant, sans inclusion automatique dans le coffre de planification ; l'ancien v1 et les sauvegardes des autres modules ne sont ni modifiés ni supprimés. Les écarts de sac et journal sont des soldes, pas des gains de jeu ou preuves de quêtes terminées.

## Contrôles locaux
- `node --test tests/binch-command-session-chronology.test.mjs`, `npm run test:big-cthu`, `npm run build:pages`.
- `CHROMIUM_PATH=/chemin/chromium python tests/binch-chronique-fiable.py` : imports GF6 fictifs réellement utilisés, profils et dates fictifs, réseau externe et médias bloqués.
