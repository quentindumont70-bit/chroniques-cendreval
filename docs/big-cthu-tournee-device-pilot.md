# Tournée — essai local d’association d’un appareil
Ce dossier ne déploie rien. Le pilote ne reçoit aucune tournée, aucune référence de fiche, aucun nom. Il associe une clé d'appareil fictif à un titulaire fourni par le test, vérifie la possession de cette clé avec une demande à usage unique et teste la révocation. Les clés des tests sont éphémères. Il n'y a pas d'API HTTP, de session de production, de stockage distant ni de droit d'accès au coffre.
   
Tester : `node --test tests/big-cthu-tournee-device-pilot.test.mjs tests/big-cthu-tournee-native-command.test.mjs`.
   
## Avant un essai d’iPhone
Sur un environnement privé séparé, avec les mêmes seules données fictives : mettre en place une vraie connexion titulaire, demander une confirmation explicite sur l’appareil affiché, relier la preuve locale à la session authentifiée, puis délivrer une proposition signée au seul iPhone autorisé. Vérifier depuis Safari et depuis l’icône d’accueil qu’une demande en attente n’écrit rien, qu’un refus préserve la tournée et qu’une révocation coupe les livraisons. Ne pas traiter des données identifiantes ni des informations de soin tant que l’environnement, ses accès et les obligations d’hébergement n’ont pas été validés pour cet usage. Ne pas utiliser GitHub, Drive générique, Agenda ou URL comme transport clinique.
