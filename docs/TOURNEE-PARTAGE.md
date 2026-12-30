# Tournée à deux : synchronisation et planning (30 décembre 2026)

Deux téléphones, la même Tournée. Aucun patient dans l'adresse, dans ce dépôt ni sur un serveur.

## Fichiers (`big-cthu-beta/`)

- `tournee-partage-core.js` : fusion pure. Chaque champ porte la version de chaque téléphone ; la modification la plus
  récente gagne, la valeur écartée reste dans un journal visible, les notes sont réunies ligne par ligne, une fiche
  modifiée n'est pas effacée par une suppression simultanée. Seules les suppressions explicites se propagent.
- `tournee-partage-lien.js` : code de 20 caractères, chiffrement, rendez-vous, liaison directe, fichier de secours.
- `tournee-partage.js`, `tournee-partage.css` : stockage, déroulé, écran « Tournée à deux ».
- `tournee-planning.js` : onglet Planning (`planning_inf_v1`, `planning_v1`). Prénoms saisis dans l'appareil, jamais ici.
- `tournee-rejoindre.html`, `tournee.webmanifest` : page à envoyer à la personne remplaçante.

## Usage principal : le fichier

Depuis le 30/12 au soir (demande de l'utilisateur), le fichier chiffré est le chemin mis en avant, dès le premier partage
et sans liaison préalable. « Envoyer la mise à jour » contient tout ce que l'autre n'a pas confirmé (fiches, planning,
photos) ; « Ouvrir une mise à jour reçue » fusionne. Un fichier sauté ou rouvert ne fait rien reculer. La liaison directe
reste active en fond quand les deux Tournées sont ouvertes.

## Chemin des données

1. Le code est donné de vive voix. Il produit la clé et le sujet du rendez-vous. Il ne sert qu'à un téléphone.
2. Des relais MQTT publics gratuits portent seulement les messages chiffrés de mise en relation (adresses réseau) et
   l'avis de fin d'accès. Les relais voient l'adresse IP et l'heure, pas le contenu.
3. Patients, codes, notes, planning et photos passent ensuite directement d'un téléphone à l'autre (WebRTC). Si le réseau
   (souvent en 4G/5G) refuse la liaison directe, un relais TURN fait passer le même flux chiffré de bout en bout. Il voit les
   adresses réseau, l'heure et le volume, pas le contenu, et n'a pas la clé. Facultatif et éteint par défaut (choix du 30/12 : rester
   gratuit en direct) : le titulaire peut l'activer avec son propre
   compte gratuit ; l'accès est gardé sur son téléphone et envoyé chiffré au téléphone relié, jamais dans ce dépôt.
   Metered au 30 décembre 2026 : 500 Mo par mois, sans carte, bloqué au-delà sans facturation.
4. Secours : un fichier chiffré avec la clé de l'appairage. Le transmettre par AirDrop ou messagerie sécurisée de santé.

Le guide pas à pas (`guideView`) vit dans l’écran « Tournée à deux » ; il garde seulement le numéro de l’étape.

## Limites

- Liaison directe : les deux Tournées doivent être ouvertes en même temps ; sinon, le fichier.
- L'accès a une date de fin. Couper l'accès efface l'autre téléphone à sa prochaine ouverture en ligne, ou à la date de
  fin ; cela ne reprend pas ce qui a été lu ou copié.
- Les anciennes photos sans provenance vérifiée ne partent pas ; leur nombre est affiché.
- Sur iPhone, Safari et l'icône de l'écran d'accueil ont deux stockages : installer d'abord, taper le code ensuite.
- Ne constitue pas une validation RGPD/HDS. Point non tranché : le relais ne conserve rien à notre connaissance, mais l'ANS
  rappelle que le chiffrement ne dispense pas de la certification HDS. À faire confirmer (DPO, ordre, juriste) si le relais sert.

## Tests

- `node --test tests/tournee-partage-core.test.mjs tests/tournee-planning.test.mjs`
- `node tests/tournee-partage-browser.cjs` : deux navigateurs, relais simulé, patients fictifs.
- `FICHIER=1` : aucune liaison du début à la fin, tout par fichier.
- `RELAI=1` avec un serveur TURN local (voir le workflow) : tout passage direct est retiré, photos comprises.
- `RELAIS=reel` : mêmes étapes avec les relais publics (workflow « Tournée à deux — essai sur Internet »).
