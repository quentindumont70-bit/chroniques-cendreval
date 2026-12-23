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

## Du bilan à la prochaine session

Depuis le carnet, **Prochaine session** ouvre le bilan du personnage actif. Depuis **Avant / après ma session**, le bouton **Préparer ma file depuis les derniers imports** rejoint le même panneau. Le point de départ manuel, utile pour comparer l’équipement et les sacs sur une période choisie, reste indépendant.

Le bilan automatique utilise les dates de capture WoW des deux derniers imports comparables du même personnage et du même royaume. Il affiche les gains de niveau ou d’XP au même niveau, le changement de zone et les mouvements observés dans le journal. Une quête qui disparaît peut avoir été abandonnée ou ne plus être visible. Une quête prête à rendre ne prouve pas sa remise. Un journal absent ou invalide ne vaut jamais un journal vide. La première capture sert de référence.

Coche les quêtes encore en cours et les objectifs personnels ouverts, puis choisis **Ajouter à la file**. L’ordre des coches devient celui des nouvelles lignes. Avec un clavier, utilise Tab et Espace pour cocher, puis Entrée sur le bouton. Les entrées déjà présentes, même marquées « Fait » localement, restent inchangées. Si les sources ou la file ont changé, relis le bilan avant de confirmer. L’ajout manuel classique reste disponible sous le bilan.

### Données locales

Le résumé et les identifiants des changements sont stockés avec la capture existante dans `grimoire.bridge.last`. Un changement de personnage demande confirmation. La capture précédente datée reste sur le navigateur dans `grimoire.bridge.parked.v1.` avec une clé par nom et royaume. Elle sert de référence au retour du personnage. Un nouvel import de la même capture conserve le bilan. Les captures non datées existantes restent consultables, mais un nouvel import doit porter une date de jeu valide. Les anciens identifiants des objectifs et métiers ne contiennent pas le royaume : pour éviter tout mélange, un homonyme sur un autre royaume est refusé même après avoir changé de personnage. La race/classe et les métiers de chaque nouvelle capture sont mémorisés avec elle ; une capture de même date mais différente est refusée. Une erreur de stockage entraîne une tentative d’annulation des écritures de cet import. Le stockage local ne garantit pas de transaction entre plusieurs clés.

L’export de la file garde son format et ses limites. Les captures WoW, y compris celles conservées lors d’un changement de personnage, restent hors de l’export. Aucune nouvelle communication réseau.

### Validation locale

- `node --test tests/binch-bilan.test.mjs tests/binch-queue.test.cjs tests/binch-capture-age.test.mjs tests/binch-command-session-chronology.test.mjs tests/binch-quest-turn-ins-identity.test.mjs tests/binch-ultimate-journey.test.mjs`
- `python tests/binch-bilan.py` utilise Chromium et Playwright avec interception locale des requêtes. Le scénario charge deux fichiers Lua synthétiques dans le sélecteur réel puis vérifie le refus d’un fichier invalide et d’un changement annulé, la sélection tactile à 375 px, le paysage à 844 px et le clavier à 1280 px.
