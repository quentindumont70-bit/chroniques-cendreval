# Big Cthu · chemin vers un produit

## Ce que révèle un premier usage

Le 24 décembre, test de l'entrée réelle `big-cthu-beta/index.html` dans
Chromium, contexte navigateur neuf (375/390 px et bureau 1280 px),
réseau externe bloqué. La première vue montre un profil propriétaire,
des références aux outils IDEL et des collectes d'une commune
prédéfinie, avant toute configuration. Le catalogue regroupe 14 outils
essentiels et 11 autres. Le nouvel utilisateur ne choisit pas ce qu'il
voit sur le cockpit. Kitchen présente 35 articles prédéfinis et des
commerces particuliers dès l'ouverture.

Le test est allé au-delà d'une visite : ajout d'une capture, d'un
rendez-vous et d'une tâche Maison fictifs avec les formulaires existants.
Les trois éléments sont enregistrés ; de retour au cockpit, ils ne sont
pas visibles dans la première vue, leurs espaces de reprise restent à
chercher. Les outils Agenda et Capture sont utilisables dès l'ouverture ;
Maison propose initialement un titre seul, ses autres champs ne sont
visibles qu'une fois les options ouvertes. Cela montre la valeur des
outils, mais expose une arrivée conçue pour un propriétaire, pas un
produit à découvrir.

## Lot candidat : un premier espace à choisir

Le candidat `public/big-cthu-decouverte/` propose un parcours distinct
du cockpit historique. Il n'utilise ni ses clés de stockage, ni ses
services, ni son service worker ; il ne possède aucun accès aux
informations professionnelles ou de santé. La page n'est pas ajoutée
à la navigation du cockpit historique. Le build Pages l'inclurait
néanmoins dans les fichiers publics : **ne pas fusionner ni publier
sur une audience publique sans décision explicite**. Une preview
owner-only servie séparément peut être utilisée pour la validation.

Dans l'espace d'essai, trois outils utiles, Agenda, Courses et Maison,
peuvent être activés, masqués et réactivés à volonté. Il n'y a pas
d'inscription et aucun exemple ou article prérempli. Chaque outil
permet d'ajouter, modifier, cocher, rouvrir, supprimer et retrouver des
éléments réellement enregistrés dans le navigateur. Les dates ouvertes
remontent au cockpit ; les éléments masqués ne sont jamais effacés.
Le fichier JSON de sauvegarde ne contient que la sélection et les
éléments de cet espace. Il n'est pas chiffré. L'import vérifie le
schéma et exige une confirmation de remplacement de l'espace d'essai.
Aucun serveur de compte, paiement, télémétrie, synchronisation ou
notification n'est présenté comme actif.

Les changements d'un autre onglet bloquent les écritures jusqu'au
rechargement ; le contrôle local avant écriture réduit les collisions
mais ne garantit pas une transaction atomique simultanée. Le stockage
dédié n'est pas une isolation de sécurité entre applications partageant
la même origine : avant diffusion commerciale, origine dédiée et
véritable séparation des comptes sont nécessaires. Il ne faut y saisir
ni informations de santé, ni mots de passe, ni autres données sensibles.

### Trois paliers mesurables

1. **Découverte locale (ce candidat).** Comprendre la promesse, choisir
   ses outils, enregistrer un premier élément et le retrouver au cockpit
   en moins de deux minutes sans aide. Cinq débutants volontaires sur
   de vrais appareils : au moins 4/5 y parviennent, aucune perte au
   rechargement, aucun détail personnel prérempli. Les tests Chromium
   couvrent les trois modules et la sauvegarde, mais ne remplacent pas
   ces cinq essais humains.
2. **Bêta privée multiutilisateur.** Définir une identité et une origine
   dédiées, contrôle d'accès et réinitialisation de compte, stockage
   séparé par tenant, export/restauration/suppression, reprise sur deux
   appareils et gestion des conflits. Migrer les fonctions complètes
   des tentacules utiles avec les mêmes composants et règles métier,
   sans recopier les données du cockpit historique. Dix pilotes durant
   sept jours : au moins 8/10 réalisent trois usages seuls, test
   d'isolation entre deux comptes réussi, restauration rejouée, zéro
   perte ou accès croisé connu. Tournée hors de ce périmètre.
3. **Préparation au lancement.** Clarifier la valeur et les limites,
   accessibilité et performance sur iPhone Android/bureau réels,
   politique de confidentialité, conditions d'utilisation, droits
   d'export/suppression, support, journal d'incidents, maîtrise du coût
   et mode de paiement à valider séparément. Audit de sécurité externe,
   zéro défaut critique ouvert, 90 % de succès sur une batterie de
   tâches clés avec 20 testeurs. Beta commerciale limitée : prix et
   facturation seulement après une décision explicite du propriétaire.

## Reproduire les tests

`node --test tests/big-cthu-decouverte.test.mjs`

`python tests/big-cthu-decouverte.py` (Chromium, données fictives,
375 × 812, 844 × 375, 1280 × 800 ; aucun compte réel ou réseau externe).

Le vrai client Safari/iOS, les interactions d'utilisateurs humains,
le contrôle d'accès serveur, la conformité réglementaire et la
facturation ne sont pas validés par ce lot.

## V2 candidate · le cockpit du matin

Une deuxième recette V1, sur un espace neuf et des données fictives,
a ajouté un rendez-vous du jour, un rendez-vous du lendemain, un
chantier Maison en retard et un achat. V1 les conserve, mais le bloc
des dates commence à environ 1 028 px dans le portrait 375 × 812,
après les trois cartes promotionnelles. Cocher ou ajouter oblige à
entrer dans chaque outil.

La V2 fait remonter les vrais éléments ouverts des outils actifs dans
**Aujourd’hui**, **À rattraper**, **Courses à acheter**, **À venir** et
**Maison · sans date**. Les dates sont civiles et locales au navigateur.
Un rendez-vous du lendemain ne devient pas aujourd'hui en raison d'un
passage à minuit UTC. Le calcul se réactualise à la reprise de l'onglet
et à chaque minute visible, sans écrire dans le stockage. La vue
paysage courte place le dock à droite pour libérer la surface de jeu.

Le formulaire direct permet d'ajouter un élément depuis le cockpit
sans navigation, avec aujourd'hui comme date initiale pour Agenda.
La coche rapide confirme une action locale, avec annulation immédiate
si l'état n'a pas changé entre-temps. Les groupes limitent leur
affichage initial à trois éléments, extensibles sur demande.
La sélection des outils, leurs éléments et la sauvegarde restent
strictement au schéma V1 : changer un outil actif n'efface rien et
n'attribue pas silencieusement un brouillon au mauvais outil.
Aucun rappel, synchronisation ou compte n'est introduit.

Recettes automatisées : `node --test tests/big-cthu-decouverte.test.mjs`,
`python tests/big-cthu-decouverte.py` et
`python tests/big-cthu-quotidien.py` (Chrome simulé 375 × 812,
844 × 375, 1280 × 800, clavier et tactile, fuseau Europe/Paris).
Les dates de passage DST printemps/automne sont aussi vérifiées en
UTC et New York. Le test initialise un navigateur neuf, ajoute des
éléments directement au cockpit, les coche puis annule, vérifie les
masquages, les listes longues, une chaîne HTML visible littéralement,
importe et réexporte un fichier V1 exact et laisse un autre espace
local fictif intact. Une seconde recette franchit minuit à Paris
sans recharger ni réécrire les éléments ; une modification de la
même clé dans un autre onglet interdit une écriture périmée.
Le délai du scénario scripté ne constitue pas un temps mesuré auprès
d'un débutant réel. Les critères humains du palier 1 et les limites
de sécurité de l'aperçu local continuent de s'appliquer.

Cette V2 doit rester candidate en PR brouillon au-dessus de la V1,
sans fusion vers la publication Pages ; elle peut être prévisualisée
dans l'espace propriétaire distinct déjà utilisé pour la V1.


## Palier 2, banc de séparation des espaces (hors publication)

Le lot suivant ne rajoute pas de tentacule. Il introduit un banc
serveur SQLite local, sous `product-lab/big-cthu/`, complètement hors
de la preview V2. Une session opaque doit être vérifiée par un
adaptateur serveur injecté ; la simulation de session reste dans les
tests, aucun vrai login ou route HTTP n'est livré. La partition est
déduite de l'identité vérifiée ; aucun ID de compte fourni par le
client n'est accepté. Les révisions transactionnelles, import/export
V1/V2, effacement logique du contenu, tombstone anti-résurrection et
masquage des outils préservant les données sont éprouvés avec deux
identités et deux connexions SQLite concurrentes. L'UI V2 publiée ne
change pas.

La documentation technique, le contrat vérifié et les limites sont
dans `product-lab/big-cthu/README.md`. Une authentification réelle
gérée, une origine produit dédiée, un stockage contrôlé côté serveur
et une recette sur deux vrais comptes restent à choisir et à tester.
Pas de nouvelle infrastructure, de transfert de données, de secret
ou de dépense dans ce chantier.


## Palier 2, frontière HTTP locale éprouvée (hors publication)

Le lot HTTP suivant adapte le service du banc, sans modifier la
preview V2 : `GET /api/me/workspace`, `GET /api/me/workspace/export`
et `POST /api/me/workspace` sur HTTP(S) loopback seulement,
cookie de session opaque obligatoire, origine et hôte contrôlés,
préflight/inter-origine refusés, corps JSON UTF-8 borné, réponses
privées non mises en cache, erreurs expurgées. Le serveur et le faux
vérificateur résident exclusivement dans une fixture de tests.
Aucune connexion réelle ni nouveau fournisseur n'est disponible.

La recette TCP et Chromium HTTPS locale (certificat jetable de
développement) éprouve deux identités distinctes, deuxième session
du même sujet, accès croisés et requêtes falsifiées refusées,
révision en conflit, restauration et export, suppression ciblée et
révocation d'une session. Un vrai fournisseur, TLS de confiance,
émission/renouvellement/révocation de cookies, protections CSRF,
contrôle du proxy, limitation de débit et intégration du client sont
encore à réaliser. Voir le contrat et les recettes reproductibles
dans `product-lab/big-cthu/README.md`. Aucune publication Pages,
donnée réelle, facturation ou dépense.

## V3 candidate · retrouver et suivre une démarche sans s'y perdre

Le chantier UX V3 part de la preview V2 et n'étend pas le banc HTTP
précédent. Le scénario reproductible comporte huit entrées fictives :
trois rendez-vous (passé, aujourd'hui, demain), quatre tâches Maison
(dont un dossier de démarche) et un achat. V2 place le rendez-vous
passé parmi les retards et son lien « Voir » ouvre le module entier.

V3 distingue les rendez-vous passés (historique repliable, sans
obligation de coche) des tâches Maison réellement en retard. Passé
ne signifie pas effectué : le statut éventuel de l'ancien rendez-vous
est conservé, jamais déduit de la date. Les liens **Voir** ouvrent le
bon outil **et la bonne carte**, focalisée et soulignée, même au milieu
d'une longue liste. Le retour contextuel rejoint cette carte dans le
cockpit si elle est encore disponible, y compris dans l'historique.
Une carte inaccessible parce que son outil est masqué ne peut pas
être ouverte en forçant son fragment.

Une tâche Maison peut devenir un dossier suivi sans créer une
nouvelle tentacule. Elle porte une action immédiate et une ou deux
réponses attendues distinctes. Les réponses et l'action sont
indépendantes ; les boutons permettent de noter une relance datée,
une réception ou de rouvrir l'attente de chaque réponse. Ils n'envoient
ni e-mail ni notification et n'appellent aucune IA. Le cockpit précise
la prochaine action ou les réponses encore attendues. La clôture est
explicite et ne s'ouvre que lorsque l'action est faite et toutes les
réponses reçues. Désactiver Maison masque le dossier sans le supprimer ;
le suivi peut être retiré avec confirmation sans effacer la tâche.

### Sauvegardes et périmètre

Les fichiers V1/V2 de Découverte (schéma JSON version 1) restent
importables et exacts, sans conversion à la lecture. Tant que le
suivi de démarche n'est pas utilisé, le stockage et l'export restent
au format 1. Le premier dossier explicitement suivi ajoute
`followups` et crée le **schéma version 2 de l'UI V3**, dans la même
clé locale dédiée, avec une seule écriture contrôlée. Les copies V3
contiennent tout ; l'export de compatibilité V1/V2 est volontaire,
indique clairement qu'il écarte les métadonnées de suivi et ne modifie
pas l'espace actuel. Une restauration V1/V2 qui remplacerait une
copie V3 demande une confirmation spécifique. Les anciennes UI
V1/V2 ne savent pas lire le format 2 : pour un retour arrière,
sauvegarder d'abord la V3 intégrale, puis utiliser seulement si
nécessaire l'export de compatibilité. Le banc serveur #493 restait
au format 1 ; le chantier suivant ajoute le format 2 (voir ci-dessous).
Le banc **n'est pas connecté** à cette preview. Aucun compte réel, paiement,
synchronisation, mail ou donnée personnelle.

### Recette comparable, gestes effectivement exécutés

Chromium, données exclusivement fictives, même fixture portable de
huit entrées importée par le sélecteur. Les gestes comptés pour
retrouver le dossier sont le clic sur Voir et, s'il est hors écran,
un défilement explicite. Pour le configurer : V2, trois nouvelles
tâches manuelles (action, attente A, attente B) ; V3, action et deux
attentes dans le dossier. Les durées ci-dessous sont **scriptées** :
elles ne mesurent ni la recherche mentale ni la lecture d'un humain,
et elles dépendent du moteur et de la charge de la machine.

| Format | Voir V2 | Voir V3 | Setup V2 | Setup V3 |
| --- | --- | --- | --- | --- |
| 375 × 812 | 2 gestes ; 0,283 s ; y initial 1143 | 1 ; 0,105 s ; y 193 | 8 gestes ; 0,282 s | 6 gestes ; 1,279 s |
| 844 × 375 | 2 gestes ; 0,120 s ; y 935 | 1 ; 0,082 s ; y 20 | 8 gestes ; 0,294 s | 6 gestes ; 1,439 s |
| 1280 × 800 | 2 gestes ; 0,140 s ; y 999 | 1 ; 0,103 s ; y 316 | 8 gestes ; 0,274 s | 6 gestes ; 0,253 s |

Le setup automatisé V3 n'est donc pas systématiquement plus rapide
en secondes, surtout sur le tactile : son avantage est deux gestes
de moins, aucune duplication de tâches et un suivi indépendant
des échéances et réponses. Le premier lien exact et le retour
focalisé retirent une recherche/défilement sur les trois formats.
Il reste à faire tester la compréhension à de vrais débutants
et sur de vrais Safari/iPhone.

Reproduire : `node --test tests/big-cthu-decouverte.test.mjs`,
`python tests/big-cthu-v3.py` (définir `V2_ROOT` vers les trois
fichiers statiques du commit #493 pour la comparaison ; sinon seul
V3 est exécuté), plus `python tests/big-cthu-decouverte.py` et
`python tests/big-cthu-quotidien.py` pour les parcours antérieurs.
Le scénario V3 vérifie les réponses A/B indépendantes, relance
locale, clôture/réouverture, sauvegarde V3 et compatibilité V1/V2
dans un navigateur neuf, masquage et autre espace fictif intact,
avec rejet des anomalies et rendu littéral d'un titre contenant
du balisage HTML.

Ne pas fusionner cette pile de preview vers Pages sans décision
explicite. Prévisualisation propriétaire séparée uniquement.


## Socle commercial : reprendre un dossier V3 sur deux appareils (banc uniquement)

Validation locale de la portabilité complète V3 : le service
isolé comprend la nouvelle structure de démarches, applique les
règles de fermeture/réouverture et contrôle la révision sur chaque
écriture. La preuve Chromium transfère volontairement la
sauvegarde JSON issue de l'interface actuelle dans la fixture
HTTP puis la restaure sur un deuxième navigateur. Un conflit
sur deux modifications concurrentes est refusé avec HTTP 409,
avant restauration explicite de la dernière copie et réapplication
du seul geste attendu. Le dossier retrouve action faite, relance
A et réponse B sans écraser de donnée ; un autre espace fictif
reste inchangé. Le frontend statique propriétaire n'a pas
changé et n'est relié à aucun service.

Ce palier est une preuve technique reproductible, pas une
fonction commercialisable ni un essai d'authentification.
Voir `product-lab/big-cthu/README.md`. Étape suivante :
client de reprise et conflit visible, avec fournisseurs et
vrais comptes de test uniquement après décision explicite.
