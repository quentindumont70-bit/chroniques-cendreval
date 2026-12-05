# Tournée — essai local d’association d’un appareil
Ce dossier ne déploie rien. Le pilote ne reçoit aucune tournée, aucune référence de fiche, aucun nom. Il associe une clé d'appareil fictif à un titulaire fourni par le test, vérifie la possession de cette clé avec une demande à usage unique et teste la révocation. Les clés des tests sont éphémères. Il n'y a pas d'API HTTP, de session de production, de stockage distant ni de droit d'accès au coffre.

Tester : `node --test tests/big-cthu-tournee-device-pilot.test.mjs tests/big-cthu-tournee-native-command.test.mjs`.

## Avant un essai d’iPhone
Sur un environnement privé séparé, avec les mêmes seules données fictives : mettre en place une vraie connexion titulaire, demander une confirmation explicite sur l’appareil affiché, relier la preuve locale à la session authentifiée, puis délivrer une proposition signée au seul iPhone autorisé. Vérifier depuis Safari et depuis l’icône d’accueil qu’une demande en attente n’écrit rien, qu’un refus préserve la tournée et qu’une révocation coupe les livraisons. Ne pas traiter des données identifiantes ni des informations de soin tant que l’environnement, ses accès et les obligations d’hébergement n’ont pas été validés pour cet usage. Ne pas utiliser GitHub, Drive générique, Agenda ou URL comme transport clinique.

## Décision de mise en service

État actuel : **pas de déploiement**. Le test du coffre est local ; la démonstration privée séparée ne peut ni ouvrir ni modifier ce coffre. Un accès au dépôt ne confère aucun accès aux fiches.

1. Associer une installation de test vide au compte du titulaire, puis vérifier depuis l’icône iPhone que seule cette installation reçoit la proposition. Utiliser uniquement des fixtures.
2. Montrer les dates affectées, les exceptions conservées et les actions Appliquer / Refuser. Vérifier la réouverture hors ligne, l’absence d’écriture sans validation et la révocation entre aperçu et validation.
3. Vérifier le cadre réel avant toute donnée de soin : aucune information patient dans les URLs, outils de test, journaux de transport ou services génériques. Si l’hébergement de données de santé est confié à un tiers, vérifier le périmètre HDS et les habilitations avec le responsable de traitement. Voir https://esante.gouv.fr/labels-certifications/hebergement-des-donnees-de-sante.
4. Mettre la vue remplaçant à part : accès limité aux dates autorisées, révocable, sans ouverture du coffre complet. Pas d’écriture dans Topaze ni Google Agenda.
