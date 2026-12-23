# La Binch · Prochaine session

Dans le carnet, appuie sur **Prochaine session**. Choisis une quête de la dernière capture GrimoireSync compatible ou un objectif personnel ouvert. Si tu joues sans addon, crée tes étapes dans **Mes objectifs personnels**. Ajoute les étapes dans l’ordre souhaité. Les flèches changent le rang, la croix retire uniquement la ligne de la file. Au clavier, utilise Tab puis Entrée sur les boutons et les flèches dans les listes.

Le résumé affiche la première ligne qui reste à faire ou en cours. **Fait** est réversible. Il ne valide aucune quête, préparation de donjon, épingle ou progression. Changer de personnage dans ce panneau ne change pas le profil du site. Le sélecteur propose le profil courant et les files déjà enregistrées.

## Conservation et limites

- La page ouverte fonctionne sans réseau. Aucun compte requis. La file dépend du stockage du navigateur. Sur iPhone, utilise le même contexte de navigation pour la retrouver.
- Une clé par personnage sous `binch.queue.v1.` contient une version et jusqu’à 220 références ordonnées avec état. Le nom, le royaume connu, la race et la classe composent la clé. Un ancien profil sans royaume utilise celui de la capture correspondante si disponible. Si le royaume devient connu, la file précédente reste accessible dans le sélecteur.
- Les objectifs personnels conservent leur périmètre historique par nom, race et classe, partagé entre royaumes homonymes. La file ne conserve aucun titre. Quand une capture est remplacée ou un objectif terminé ou supprimé, sa référence reste visible. Une absence ne signifie jamais que la quête est faite.
- La sauvegarde locale inclut les files et objectifs personnels. Elle n’embarque pas la capture du journal. Après restauration, recharge la page et réimporte la capture si nécessaire. Les anciennes sauvegardes sans file restent lisibles.
- Les écritures comparent le contenu affiché au stockage sous verrou Web Locks si disponible. Sans cette API, deux écritures exactement simultanées restent possibles. Un format de file inconnu bloque les modifications. Les autres onglets suivent les événements de stockage.

## Vérification depuis la racine

```sh
node --test tests/binch-queue.test.cjs tests/binch-command-session-chronology.test.mjs tests/binch-ultimate-journey.test.mjs
python tests/binch-queue.py
python tests/binch-queue-tabs.py
```

Les scénarios Python utilisent Playwright et Chromium installé dans /usr/bin/chromium, des profils temporaires et des données fictives. Les requêtes sont interceptées localement. Les largeurs 375 et 1280 px couvrent le tactile émulé et le clavier. Une validation Safari sur appareil reste utile.
