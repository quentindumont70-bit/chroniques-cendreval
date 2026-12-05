# Tournée — port natif des commandes datées (branche de préparation)

Ce changement relie le noyau de modification d'un rythme simple au coffre existant à l'intérieur de Tournée et à son calcul des passages. Aucune session n'est créée par défaut et cette branche n'est pas déployée. Aucun point d'entrée HTTP, listener ou mutation de Topaze n'est ajouté.

L'ouverture locale du coffre **n'établit pas le rôle de titulaire**. Le futur canal privé devra vérifier ce rôle, lier et résoudre une référence opaque exclusivement dans Tournée, puis présenter la modification à l'utilisateur. Le port actuel exige une preuve injectée par cet hôte et vérifie aussi la génération du coffre et qu'aucun autre onglet ne l'a modifié. La sauvegarde suit le même chemin chiffré et la même vérification de persistance que les semaines exceptionnelles. Les absences et exceptions manuelles continuent à l'emporter.

Test sur données fictives : `node --test tests/big-cthu-tournee-native-command.test.mjs`.

À poursuivre sans données réelles : associer un canal privé authentifié, prévoir l'édition locale des règles datées et leur interaction avec le volet édition manuelle, tester le verrouillage/retour de session et la vue du remplaçant sur iPhone avant toute mise en service. Ce port ne synchronise pas une tournée vers un deuxième appareil à lui seul.

## Vérification d’une proposition signée

`scripts/big-cthu-tournee-signed.mjs` est une préparation hors distribution publique. La signature ECDSA P-256 est vérifiée avant de résoudre le jeton opaque dans le coffre. Le contrôle lie la commande à une installation, limite sa durée et vérifie encore le titulaire au moment de confirmer. Une proposition n’est pas une écriture et ne donne aucun droit de lire ou d’exporter les fiches. Le test utilise des clés jetables et des données fictives ; ni ces clés ni les identifiants locaux n’entrent dans le dépôt.

En production, prévoir un service privé authentifié qui conserve la clé de signature hors de GitHub et limite les commandes au titulaire. Associer et révoquer les appareils via ce service, ne jamais mettre de noms, soins, codes, identifiants de fiches ni commandes dans les URLs, Analytics, GitHub ou Agenda. Vérifier la menace de réutilisation et de liaison des références : utiliser des jetons opaques à portée limitée ou par opération, résolus localement. Un broker n’est pas mis en place par ce changement. La vue du remplaçant reste un projet séparé avec accès vérifié et borné aux dates autorisées.

## Test du coffre et réouverture

`node --test tests/big-cthu-tournee-*.test.mjs`

Le test d’intégration exécute les blocs de l’application qui signent ou vérifient la commande, calculent les passages et enregistrent dans le coffre AES-GCM. Il redémarre la session depuis les octets chiffrés sur un stockage simulé. Il vérifie qu’un refus ne change rien, que les exceptions et les autres fiches restent intactes et qu’un deuxième onglet ne peut pas écraser le dernier enregistrement. Données et clés jetables uniquement ; pas de Safari iOS ni de canal de production dans ce test.

Avant d’activer une écriture dans une vraie tournée, vérifier l’identité du titulaire et associer explicitement son appareil par un canal privé adapté. Tester d’abord sur un appareil ou un profil vide, hors du stockage de l’outil quotidien. Le laboratoire de démonstration n’est pas ce canal de production ; aucune donnée de patient ne doit y transiter.
