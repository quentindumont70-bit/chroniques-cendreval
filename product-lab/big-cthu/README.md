# Big Cthu · banc du futur espace commercial

**Banc serveur local, non publié, sans trafic réseau externe.** Ce n'est pas une
authentification fonctionnelle. Le site Découverte V2 owner-only reste
entièrement intact, local et sans compte. Rien de ce dossier ne doit
être placé dans `public/` ni intégré au site preview. Aucune
synchronisation, facturation ni donnée réelle ici.

## Exécuter

Node >= 22.18 (module intégré `node:sqlite`, encore expérimental dans
cette génération). Aucune dépendance ou clé supplémentaire.

```sh
node --test tests/big-cthu-workspaces.test.mjs
```

Le test crée des bases temporaires contenant seulement des titres,
identifiants et dates fictifs, les ferme et les retire à la fin.
Le faux vérificateur de sessions est **exclusivement** dans le fichier
de test ; la bibliothèque refuse de démarrer sans un vérificateur
fourni par un serveur de confiance.

## Frontière testée

`createWorkspaceService({store,verifySession})` est une interface
interne de service. Elle ne contient ni écoute HTTP ni faux formulaire
de connexion. Le serveur doit fournir un `verifySession(handle)`
qui valide **réellement** une session opaque et retourne seulement
`{issuer,subject}`, deux identifiants canoniques et stables issus
d'une autorité d'authentification approuvée. Le sujet doit être opaque,
pas l'adresse électronique. Toute session absente, invalide ou
erreur du vérificateur est rejetée. Le client ne choisit jamais
l'espace dans la requête ; un hachage du couple vérifié désigne la
partition de stockage interne, sans exposer l'identité au client.
Le hachage est une pseudonymisation, pas du chiffrement.

`service.run(handle,request)` reçoit des commandes JSON strictes
(données déjà décodées par un futur adaptateur HTTP). Il ne reçoit pas
d'identifiant de compte, de tenant ou de table fourni par le client.
Voici les contrats, **sans accès à une session réelle** :

| Opération | Requête |
| --- | --- |
| Lire | `{op:"read"}` |
| Créer à vide | `{op:"create",expectedRevision:0}` |
| Choisir les outils | `{op:"mutate",expectedRevision:1,change:{kind:"activate",active:["agenda","courses"]}}` |
| Ajouter | `{op:"mutate",expectedRevision:2,change:{kind:"add",tool:"courses",title:"Pommes",date:""}}` |
| Modifier | `{op:"mutate",expectedRevision:3,change:{kind:"edit",id:<ID d'élément du propre espace>,title:"Poires",date:""}}` |
| Cocher/rouvrir | `{op:"mutate",expectedRevision:4,change:{kind:"toggle",id:<ID d'élément du propre espace>}}` |
| Retirer un élément | `{op:"mutate",expectedRevision:5,change:{kind:"remove",id:<ID d'élément du propre espace>}}` |
| Exporter | `{op:"export"}` |
| Importer/Restaurer | `{op:"import",expectedRevision:6,backup:<JSON V1/V2/V3>,replaceExisting:false}` |
| Supprimer le contenu de l'espace | `{op:"delete",expectedRevision:7,confirmation:"DELETE_WORKSPACE"}` |

Les révisions dessinées sont des exemples : utiliser celle renvoyée
par la dernière lecture/écriture. La lecture retourne
`{revision,exists,state}`, sans identifiant d'espace. L'export retourne
`{revision,backup}` ; le fichier portable contient
`{version:1,active,items}` ou `{version:2,active,items,followups}`. Les nouveaux IDs d'éléments sont générés
par le service. Un ID d'élément importé peut être identique dans deux
espaces : toute recherche reste dans la partition de la session.
Un ID d'une autre partition ne révèle rien de plus qu'un ID absent.

## Persistance, migration et suppression

- Une ligne SQLite par espace : clé interne pseudonymisée, révision,
  payload JSON strict. Ni courriel, ni nom de compte, ni token de
  session, ni données d'un autre espace. Les titres, dates et états
  sont limités et validés, sans requête SQL construite à partir d'eux.
- Les révisions sont contrôlées **dans** une transaction SQLite
  `BEGIN IMMEDIATE`. Une écriture périmée renvoie `CONFLICT`.
  La recette lance deux Worker threads avec deux connexions au même
  fichier et la même révision : une seule écriture gagne ; l'autre
  reçoit le conflit et aucune valeur n'est écrasée silencieusement.
  Le vrai client devra recharger et réconcilier, pas réessayer en
  forçant la version courante.
- Le JSON V1/V2 de Découverte reste au schéma version 1. L'import
  préserve les titres, IDs, choix d'outils, ordre, dates, éléments
  cochés et ceux d'outils masqués. Il n'est jamais automatique.
  Une restauration qui remplacerait des données demande un choix
  explicite et une révision actuelle. Les exports étrangers, clés
  inconnues, doublons, JSON malformés et dates invalides sont refusés.
- Masquer un outil ne supprime aucun élément. Ses éléments restent
  dans la sauvegarde et ne sont pas modifiables tant que l'outil est
  masqué.
- Supprimer l'espace efface le payload dans la transaction de cet
  espace uniquement, avec une confirmation explicite. Une pierre
  tombale minimale (clé pseudonymisée/révision) empêche une ancienne
  session ou requête de recréer le contenu par accident. Une
  recréation à vide nécessite une révision actuelle et une commande
  volontaire. SQLite `secure_delete` est activé pour ce banc,
  mais **l'effacement physique des disques, journaux, archives,
  sauvegardes et cette métadonnée ne sont pas démontrés**. Une
  véritable suppression de compte devra également révoquer les
  sessions et définir une politique de rétention/suppression.

Erreurs stables : `AUTH_REQUIRED`, `INVALID_REQUEST`,
`INVALID_BACKUP`, `REPLACE_REQUIRED`, `CONFIRM_REQUIRED`,
`NOT_FOUND`, `ALREADY_EXISTS`, `CONFLICT`, `CAPACITY`,
`CORRUPT_WORKSPACE`, `STORE_UNAVAILABLE`. Le futur adaptateur HTTP
devra les traduire en réponses 4xx/5xx adaptées, sans détails SQL ni
identifiants d'autres espaces.

## Étape suivante réelle

Sites actuel = preview statique propriétaire. Ce banc SQLite =
preuve expérimentale de séparation à la frontière du service, pas
une preuve de sécurité de bout en bout. L'isolation du site propriétaire
et celle du futur produit doivent rester distinctes.

Choix recommandé : une origine HTTPS dédiée au produit, une
authentification gérée offrant une connexion par lien à usage unique
ou passkey, une session serveur contrôlée (cookie HttpOnly,
Secure, SameSite et protection CSRF adaptée), puis un endpoint du
type `/api/me/workspace` ne recevant jamais de tenant client.
Le client se connecte une fois et, s'il souhaite retrouver son essai
local, importe volontairement son fichier JSON. Aucun jeton ni
formulaire administratif à recopier.

Le banc peut être porté vers un stockage SQL géré avec transactions,
contrôles tenant en profondeur (par exemple des règles de ligne
testées), sauvegardes contrôlées et politique de suppression. Ne
pas choisir ni souscrire de fournisseur avant validation du besoin,
du coût et des conditions d'utilisation. La simulation ne prouve
pas un vrai login ou une autorisation à partir d'un navigateur.

Avant la beta commerciale, recette sur **deux vrais comptes** de
test, sans données personnelles ou de santé : connexion, expiration
et révocation automatique des sessions, tentative d'accès croisée via
requêtes HTTP modifiées, CSRF, deux appareils connectés au même compte,
conflit d'écriture visible et sans perte, import/export et suppression
vérifiés côté serveur, restauration des sauvegardes et contrôle des
retentions, sécurité des cookies, logs sans secrets et tests de
charge/quotas. Aucun système de paiement, infrastructure de compte,
sauvegarde gérée ou conformité réglementaire n'a été validé ici.

## Frontière HTTP du banc (lot suivant)

Le module `http-adapter.mjs` adapte le service existant à un objet
requête/réponse Node. Il ne crée ni serveur, ni écoute, ni route de
connexion. Il exige une origine HTTP(S) **loopback explicite** avec
port ; une origine publique ou un chemin dans l'origine est refusé.
Le seul serveur se trouve dans `tests/fixtures/big-cthu-http-bench.mjs`
et écoute sur des ports éphémères locaux. Jamais de diffusion de ce
faux serveur ou de ses sessions.

| Méthode et route | Utilisation |
| --- | --- |
| `GET /api/me/workspace` | Lire l'espace de la session vérifiée. Retour `revision,exists,state`. |
| `GET /api/me/workspace/export` | Récupérer `revision,backup`. Le client devra télécharger uniquement la chaîne JSON portable `backup`. |
| `POST /api/me/workspace` | Commande JSON stricte `create`, `mutate`, `import` ou `delete`, avec révision attendue. |

Le transport admet uniquement une session opaque transmise dans un
cookie nommé `__Host-big-cthu-session`, que le futur fournisseur
devra émettre correctement (Secure, HttpOnly, SameSite, chemin /,
sans Domain). Ce module ne fabrique pas de cookie. Un cookie dupliqué,
un token fourni dans les paramètres, une autre méthode de connexion,
un identifiant de tenant client ou une route contenant un tenant
ne donne pas d'accès à un espace. Le service vérifie la session
à chaque commande. Un lien de compte, expiration réelle, invalidation
globale d'un compte et renouvellement restent à implémenter.

La frontière exige le `Host` configuré, refuse un `Origin` différent
même en lecture, refuse `Sec-Fetch-Site` autre que `same-origin` ou
`none` lorsqu'il est présent et exige l'origine exacte sur chaque
POST. Un autre port du même hôte n'est pas la même origine.
Aucune confiance dans les en-têtes proxy fournis par le client ;
aucune réponse CORS permissive ni préflight accepté. Les réponses
JSON sont privées, non mises en cache, sans reniflage MIME ni
détails d'exception. Les requêtes exigent du JSON UTF-8 strict,
sans compression, enveloppe bornée à 804 096 octets (2 × 400 000 + 4 096 pour
la représentation JSON échappée) et sauvegarde à 400 000 octets,
comme la preview V3. Les corps trop grands ou invalides n'atteignent
pas la mutation. Le serveur réel devra encore appliquer ses délais
de connexion/requête, limites de débit et journalisation expurgée.

Les résultats utilisent des statuts HTTP explicites : création 201,
lecture/écriture 200, absence de session 401, origine/hôte refusé 403,
ressource absente 404, conflit de révision/remplacement 409, corps
trop volumineux 413, type de contenu non admis 415, incapacité 422,
service indisponible 503. Le corps d'erreur est borné à un code et un
message public, jamais une trace, un détail SQL ou une identité.

Recettes de développement :

```sh
node --test tests/big-cthu-http.test.mjs tests/big-cthu-workspaces.test.mjs
python tests/big-cthu-http-browser.py
```

La première démarre un vrai serveur HTTP TCP loopback avec deux
identités fictives, teste les requêtes, les refus et les conflits.
La seconde démarre ce même banc **HTTPS loopback** avec un certificat
auto-signé éphémère, détruit à la fin de la recette. Playwright ignore
uniquement l'erreur de confiance de ce certificat jetable dans ses
contextes de test ; cela ne valide pas un certificat de production.
Les cookies fictifs sont injectés dans des contextes Chromium
séparés, HttpOnly et Secure ; aucune fausse connexion n'est effectuée.
Une écriture et une lecture sont tentées depuis un autre port par
le navigateur (préflight/CORS refusé), puis les données sont
contrôlées intactes. Le vérificateur de la fixture révoque une seule
session ; une deuxième session du même sujet peut toujours lire
l'espace et le supprimer, sans toucher à l'autre sujet. La recette
ne lit pas les données de l'utilisateur et n'ouvre pas le site V2.

**Avant toute authentification réelle :** remplacer le vérificateur
par celui du fournisseur choisi et éprouver vrais comptes, sessions
expirées/révoquées, génération et renouvellement sécurisés de cookies,
TLS avec certificat de confiance, protection CSRF adaptée au
mécanisme de session (en plus de la vérification d'origine), politique
proxy explicite, délais et quotas, stockage et sauvegardes réels,
effacement et audit de logs. Utiliser un hôte dédié pour le produit ;
un cookie est limité par hôte, pas par port. Relier ensuite le client
sans y placer d'ID de tenant ni jeton de fournisseur, et tester
sur deux appareils le conflit visible et le retour à l'espace.
Aucune de ces intégrations, la preview propriétaire ou un site de
paiement n'est modifiée par ce lot.


## Reprise V3 des démarches : preuve de portabilité, pas synchronisation

La preview propriétaire V3 reste intégralement locale et inchangée.
Le banc sait désormais restaurer son export version 2 sans perdre
les actions et réponses indépendantes, y compris les outils masqués.
Les exports version 1 (V1/V2 et V3 sans suivi) restent identiques ;
aucune migration des anciens espaces tant qu'un suivi n'est pas
explicitement créé. Les IDs de réponse importés sont préservés,
les nouveaux sont générés côté serveur. Les commandes de suivi
utilisent la même révision que les autres opérations :

| Kind | Champs supplémentaires | Effet |
|---|---|---|
| track | id, actionTitle, replyLabels (1–2 libellés) | Crée un suivi de tâche Maison ouverte ; aucune réponse ou relance présumée. |
| follow-action | id, done (booléen) | Note explicitement l'action faite ou à faire. |
| follow-remind | id, replyId, date | Note la relance locale, sans message envoyé. |
| follow-receive | id, replyId, date | Note cette réponse reçue, sans modifier l'autre. |
| follow-reopen | id, replyId | Rouvre l'attente de cette réponse uniquement. |
| untrack | id, confirmation:UNTRACK_FOLLOWUP | Retire le suivi volontairement, tâche conservée. |
| remove (tâche suivie) | id, confirmation:REMOVE_TRACKED_TASK | Retire la tâche et son suivi ensemble, pas d'orphelin. |

Les dates civiles sont explicites, sans déduction de fuseau.
La clôture reste interdite tant que l'action et toutes les réponses
ne sont pas terminées ; il faut rouvrir une démarche clôturée
avant de modifier son suivi. Une identité différente ne peut pas
accéder aux IDs d'une autre ; les IDs égaux restent légitimes dans
des espaces distincts, exactement comme les éléments V1. La
désactivation de Maison conserve toutes les données et bloque
les mutations de ses éléments jusqu'à réactivation. Le rollback
du banc vers le code antérieur au format 2 ne peut pas lire une
démarche : conserver l'export complet ; l'export de compatibilité
V1/V2 volontaire de la preview ignore seulement les suivis.

Recettes locales exclusivement fictives :

```sh
node --test tests/big-cthu-v3-service.test.mjs tests/big-cthu-workspaces.test.mjs tests/big-cthu-http.test.mjs
python tests/big-cthu-v3-reprise-browser.py
```

La recette Chromium utilise la véritable interface V3 dans trois
contextes vierges de tailles 375 × 812, 844 × 375 et 1280 × 800.
Elle crée un suivi via les champs réels, télécharge le JSON,
le transmet au banc par une commande explicite du test, le
récupère puis le restaure via le sélecteur de fichier de la
preview dans le second contexte. Deux actions divergentes issues
de la même révision produisent un vrai conflit HTTP 409 ; le
second contexte restaure la copie récente puis réapplique son
geste et conserve la relance A et la réponse B. Une seconde
identité fictive, avec IDs identiques, reste inchangée. Aucun
code du site ne se connecte au banc, et aucun transfert n'est
une fonction offerte au joueur : ces commandes sont un banc
de démonstration, pas une interface de synchronisation réelle.

Avant le pilote connecté, il reste notamment une interface
client de conflit (afficher les modifications, choisir les
actions à conserver sans écraser automatiquement), la connexion
à un véritable fournisseur et des essais sur vrais appareils
avec des comptes de test consentants, jamais des données
personnelles ou médicales. Aucune publication Pages ni compte
réel n'est demandé par ce chantier.
