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

## Ma route · 15, 30 ou 60 minutes

Ouvre **Prochaine session** dans le carnet, puis **Ma route** au-dessus du bilan. Le bouton **Ma route · 15, 30 ou 60 min** du planificateur ouvre la même vue pour le profil actif. Vérifie le personnage et le royaume affichés avant de composer le trajet.

1. Choisis un budget. Le compteur indique les minutes réservées et le temps libre.
2. Choisis une étape et un créneau, puis **Inclure**. **Compléter** utilise le créneau affiché pour autant d’étapes supplémentaires que possible. Il suit d’abord les lignes ouvertes de la file dans leur ordre, ensuite le journal puis les objectifs personnels. Il conserve les choix déjà faits.
3. Ajuste chaque durée, précise une zone si tu la connais et utilise les flèches pour changer l’ordre. **Regrouper par zone** rassemble les destinations dans leur ordre de première apparition et place les inconnues à la fin. La croix retire l’étape de la route seule.
4. Vérifie le résultat après chaque modification. Les étapes sont examinées dans l’ordre. Une étape trop longue reste en réserve et une étape plus courte peut encore entrer. Une source fermée, absente ou devenue prête à rendre reste visible en réserve. La durée réservée est recalculée à chaque lecture.
5. **Vers la file** ajoute les étapes retenues qui manquent, en une seule écriture. Les entrées déjà présentes gardent leur position et leur état. Le transfert laisse la route disponible. Une file trop pleine bloque le lot entier.

Les boutons sont accessibles avec Tab puis Entrée ou Espace. Les listes utilisent les commandes natives du navigateur. Les créneaux de 5 à 60 minutes sont des choix de planification. Ils ne prédisent ni les déplacements, ni la faisabilité en jeu, ni les gains.

### Origine et conservation

- La position du personnage vient de la capture. GrimoireSync ne fournit pas de destination pour chaque quête. La route utilise les zones des objectifs personnels et les choix explicites dans le catalogue local. Aucune destination n’est déduite du nom de la quête ou de la position du personnage. Une zone absente du catalogue actuel reste inconnue et doit être précisée.
- Une capture ancienne reste un relevé daté, jamais une observation actuelle. Les dates invalides ou futures ne permettent pas un transfert de quête. Une quête non datée, non observée, prête à rendre ou déjà validée ne passe pas vers la file depuis cette vue. Sans journal exploitable, seuls les objectifs personnels ouverts sont proposés. Les objectifs personnels gardent leur périmètre historique décrit plus haut.
- La route est une propriété facultative de la file v1 du personnage (nom, royaume, race, classe). Elle contient le budget et au maximum 24 références avec durée et zone choisie. Le format existant de sauvegarde locale inclut cette clé. Une ancienne file sans route commence à 30 minutes sans écriture au chargement. Une ancienne version de l’application qui réécrit la file peut supprimer le champ facultatif.
- Un changement en parallèle déclenche une relecture. Le transfert revérifie le profil, le contenu de la file et les sources sous le même verrou que les modifications ordinaires. Sans Web Locks, la vérification avant écriture ne garantit pas l’exclusion de deux écritures simultanées. Les choix du sélecteur avant **Inclure** restent temporaires.

### Tests complémentaires

Depuis la racine, avec des données synthétiques et interception locale des requêtes Chromium.

```sh
node --test tests/binch-queue.test.cjs tests/binch-bilan.test.mjs tests/binch-capture-age.test.mjs tests/binch-command-session-chronology.test.mjs tests/binch-quest-turn-ins-identity.test.mjs tests/binch-ultimate-journey.test.mjs
python tests/binch-route-minute.py
python tests/binch-queue-tabs.py
python tests/binch-queue.py
python tests/binch-bilan.py
```

### Jouer ma route (suivi local)

Les étapes prévues apparaissent avec un compteur de coches, les étapes en cours et les réserves. La prochaine étape privilégie une activité encore admissible marquée en cours, sinon la première activité admissible dans l'ordre choisi. Pour les étapes déjà transférées vers la file, on peut commencer, terminer ou rouvrir directement depuis la route. Les lignes en réserve ne peuvent pas être démarrées ou achevées depuis ce panneau ; une coche locale existante reste réversible. L'édition vérifie la même identité complète et le même contenu de la file et des sources avant écriture.

Le compteur est dérivé, sans nouveau stockage. Les validations de quête importées ne constituent jamais des coches locales ; les coches locales ne modifient jamais GrimoireSync ni les objectifs personnels. Les durées sont des créneaux choisis, et non le temps réellement joué. Une étape dont le journal disparaît reste visible avec son éventuel état local.

### Reprise immédiate depuis le Mode jeu

Sur l'accueil du carnet, la carte **Ma route locale** affiche les coches et la
prochaine étape du personnage actif (identité complète, royaume compris). Le
bouton **Jouer / Reprendre ma route** ouvre sa route directement, même si tu
consultais auparavant le plan d'un autre personnage. Un plan vide propose de
préparer une route ; une route indisponible ne propose aucune action d'écriture.
La carte est un résumé local des intentions, pas une progression WoW en direct.

Dans **Jouer ma route**, si la première étape disponible n'a pas encore été
transférée, **Ajouter et commencer** crée uniquement cette entrée et la marque
en cours dans la même écriture sous verrou. Le plan, le journal et les objectifs
restent intacts. Les autres étapes ne sont pas ajoutées. Une route modifiée
ailleurs, une source disparue, un changement de personnage ou une file pleine
bloque l'action. **Vers la file** reste disponible pour la préparation en lot.
Les contrôles existants permettent de terminer ou rouvrir cette étape.

Tests : `node --test tests/binch-queue.test.cjs` (dont intégration dans un DOM
minimal) ; `python tests/binch-route-resume.py` (Chromium, 375/844/1280 px,
captures fictives, aucune requête externe). Voir les limites Web Locks ci-dessus.

## Depuis ma dernière session

Dans **Mode jeu**, utilise le lien **Depuis ma dernière session**. Il ouvre le personnage actif. Le sélecteur au-dessus du panneau permet aussi de vérifier une autre file locale. L’ouverture et les filtres ne changent aucune ligne.

Le panneau compare les **deux derniers relevés de jeu compatibles**, sans supposer que le joueur a commencé ou terminé une séance entre ces dates. Il rassemble les étapes de route dans leur ordre, puis les autres lignes de la file sans doublon. Le compteur local inclut les réserves. **Voir la prochaine étape** rejoint la commande existante de la route sans démarrer ni cocher. Une étape réservée ne passe pas devant une étape disponible.

### Lire les écarts

- **Prête à rendre** signifie que le journal contient encore la quête avec le marqueur de préparation. Une quête qui disparaît peut avoir été abandonnée ou simplement ne plus être visible.
- **Signalée validée** signifie que son identifiant apparaît dans la liste de validations de l’export. L’addon peut conserver des indicateurs précédents si son API complète est indisponible. Le format importé ne certifie ni l’heure ni le fait d’une remise pendant la session. Si la quête figure aussi au journal, le panneau signale la contradiction.
- **Journal indisponible** et **absente du journal** sont deux situations différentes. Un journal vide mais lisible reste une observation. L’avertissement d’ancienneté apparaît à partir de 24 heures après le relevé WoW.
- Les objectifs personnels et les états de file restent locaux. Un écart peut correspondre à un choix volontaire. Le filtre **Écarts** rassemble entre autres les quêtes encore visibles malgré une coche locale et les validations signalées sans coche. **À revoir** montre les lignes non cochées, même sans source. **Manuel** isole les intentions personnelles.

### Reprendre et annuler

**Cocher dans la file** et **Rouvrir dans la file** agissent uniquement sur une ligne déjà présente dans la file choisie. Une étape de route seule ne crée aucune entrée ici. Une coche peut libérer du temps et faire apparaître une autre étape éligible. **Annuler ma dernière décision** restaure l’état précédent, y compris « En cours ». L’historique garde au plus 32 décisions prises dans ce panneau. Une modification d’état ou une suppression par les autres commandes invalide l’historique de la ligne concernée. L’annulation ne restaure jamais une capture.

La comparaison exige un nom, un royaume, une race et une classe concordants, ainsi que deux dates de jeu strictement croissantes. Pour les nouveaux imports, le calcul du bilan conserve dans `sessionDelta.reference` l’identité et les seules observations du journal précédent (au plus 100 identifiants, titres courts et états). Il ne chaîne pas les bilans. Une ancienne capture sans cette référence permet d’afficher les informations actuelles fiables, sans inventer d’état antérieur. Si le profil de capture n’est pas confirmé, les faits de jeu ne sont pas attribués.

La pile facultative `decisions` accompagne les lignes de la file v1 dans la sauvegarde locale. Une ancienne file reste inchangée à l’ouverture. Les relevés du jeu restent hors de l’export. Les vérifications de concurrence et la limite sans Web Locks sont celles de la route. Les dates des décisions sont locales et distinctes des dates des captures.

## Remises à vérifier · le journal avant la route

Le **Mode jeu** affiche aussi le nombre de quêtes prêtes à rendre selon le
relevé, et les indicateurs contradictoires. Le lien **Remises à vérifier**
ouvre un panneau de consultation : la route ne les ignore plus, mais elles
ne deviennent pas des étapes éligibles automatiquement. Le même panneau
est accessible depuis **Ma route** ou le sélecteur de personnage du carnet.

- Les quêtes signalées prêtes sont d'abord triées dans l'ordre des étapes
  de route déjà prévues, puis dans l'ordre du journal. Les contradictions
  (identifiant signalé validé mais encore présent au journal, prêt ou non)
  sont isolées ; le nombre principal les exclut.
- Un relevé daté et un nom, royaume, race et classe concordants sont
  nécessaires. Un journal invalide ou absent ne vaut jamais zéro remise.
  Si l'indicateur de validation est indisponible, la disponibilité observée
  reste distincte d'une contradiction vérifiée. Après 24 h, le relevé est
  explicitement ancien.
- Une carte de quête affiche son ID, son éventuelle place dans la route et
  sa coche locale. **Chercher sur Wowhead** utilise la même convention de
  lien Forever que les autres guides ; le lien ne garantit pas que l'ID
  personnalisé est référencé.
- **Voir l'Atlas** est proposé uniquement lorsqu'une zone du catalogue
  a été choisie explicitement dans la route pour cette quête. On ouvre
  cette carte et peut revenir au panneau. Ce n'est pas une localisation
  automatique du PNJ de remise. Les filtres de l'Atlas restent inchangés.
- **Copier ma liste de remises** fournit le relevé, l'identité, les quêtes
  et contradictions avec deux marques distinctes ; en cas de refus du
  presse-papier le texte reste disponible à sélectionner. Aucune case
  cochée, validation de quête, écriture de stockage ni requête réseau
  supplémentaire n'est effectuée par ce panneau. L'ouverture volontaire
  d'une source externe ou d'une carte utilise les liens existants.
- Une sélection ou capture modifiée rend les commandes affichées périmées.
  Le panneau ne crée aucune entrée et la route existante reste inchangée.

Tests depuis la racine :

```sh
node --test tests/binch-turn-ins.test.mjs tests/binch-queue.test.cjs tests/binch-return.test.cjs
python tests/binch-turn-ins.py
```

Le scénario Chromium importe une sauvegarde synthétique via le sélecteur
réel, vérifie les remises, la copie manuelle, le trajet Atlas et son retour,
et les homonymes de royaume, en portrait 375 px, paysage 844 px et bureau
1280 px. Aucun contenu externe n'est chargé durant l'essai. Un vrai client
WoW et Safari sur appareil restent non vérifiés.

## Journal de quêtes du poste de commandement

Le journal distingue maintenant les preuves importées et les intentions
locales. Ouvre **Poste de commandement — 2e écran** depuis le Mode jeu,
puis **Mes quêtes**. Le relevé doit correspondre au nom, royaume, race et
classe du profil actif ; une date de jeu non fiable ou un journal invalide
ne permet plus d'afficher les quêtes. Un relevé de 24 h ou plus est signalé.

Chaque carte affiche sa place éventuelle dans Ma route et l'état de sa
file. Les filtres **À poursuivre · hors route et file** et
**Contradictions** séparent les quêtes non planifiées et celles dont
l'identifiant est signalé validé mais figure toujours au journal.
Les validations sont signalées non vérifiables si les indicateurs
manquent. Les valeurs de file illisibles ne sont pas interprétées comme
des intentions absentes. La copie contient l'identité, la date et les
états observés ou locaux distincts, uniquement pour le filtre actif.
L'import et le journal ne sont jamais modifiés par ces commandes.

**Préparer ma route** et **Remises à vérifier** rejoignent les panneaux
existants sans ajouter, démarrer ou cocher une quête. Les épingles,
actions volontaires et locales, emploient désormais des identifiants
qualifiés par nom, royaume, race et classe. Les anciennes épingles
de quête ambiguës restent dans le stockage, mais ne sont pas attribuées
automatiquement ; il faut réépingler une quête dont le relevé correspond
au profil. Les autres épingles du carnet ne changent pas.

Tests : `node --test tests/binch-command-session-chronology.test.mjs tests/binch-queue.test.cjs tests/binch-turn-ins.test.mjs tests/binch-return.test.cjs` ;
`python tests/binch-command-quest-route.py`.
Le scénario passe par le vrai import GrimoireSync et les commandes
du Mode jeu dans Chromium (portrait 375 px, paysage 844 px et bureau
1280 px), sur données fictives et sans requêtes externes autorisées.
Le vrai client WoW et Safari sur appareil restent non vérifiés.
