# Tournée — port natif des commandes datées (branche de préparation)

Ce changement relie le noyau de modification d'un rythme simple au coffre existant à l'intérieur de Tournée et à son calcul des passages. Aucune session n'est créée par défaut et cette branche n'est pas déployée. Aucun point d'entrée HTTP, listener ou mutation de Topaze n'est ajouté.

L'ouverture locale du coffre **n'établit pas le rôle de titulaire**. Le futur canal privé devra vérifier ce rôle, lier et résoudre une référence opaque exclusivement dans Tournée, puis présenter la modification à l'utilisateur. Le port actuel exige une preuve injectée par cet hôte et vérifie aussi la génération du coffre et qu'aucun autre onglet ne l'a modifié. La sauvegarde suit le même chemin chiffré et la même vérification de persistance que les semaines exceptionnelles. Les absences et exceptions manuelles continuent à l'emporter.

Test sur données fictives : `node --test tests/big-cthu-tournee-native-command.test.mjs`.

À poursuivre sans données réelles : associer un canal privé authentifié, prévoir l'édition locale des règles datées et leur interaction avec le volet édition manuelle, tester le verrouillage/retour de session et la vue du remplaçant sur iPhone avant toute mise en service. Ce port ne synchronise pas une tournée vers un deuxième appareil à lui seul.
