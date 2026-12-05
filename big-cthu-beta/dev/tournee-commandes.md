# Tournée : préparer un changement de rythme depuis le chat

Branche de travail, **aucun déploiement**. Les dossiers, identités, codes d’accès, consignes de soins et clés ne vont jamais dans GitHub ni dans le canal de commandes. Ce module n'est pas chargé par la page Tournée.

Le prototype accepte uniquement une règle de jours qui débute à une date donnée, pour une fiche identifiée localement. Pas de modification rétroactive, de remplacement de fiche en bloc ni de conversion d’un cycle. La préparation ne sauvegarde rien. La confirmation relit la révision et n’annonce la sauvegarde que si le port d’écriture l’a confirmée. Un renvoi identique n’est pas appliqué deux fois.

`node --test big-cthu-beta/dev/tournee-command-core.test.mjs`

## Raccordement à terminer

1. Fournir un canal privé authentifié, limité à une opération, sans fiche médicale en entrée ou en sortie. Résoudre chaque référence opaque dans l'app, après déverrouillage local ; ne pas écrire d'identité dans la file de commandes ou dans les journaux.
2. Implémenter le port de lecture et d’écriture atomique dans le coffre chiffré existant. La révision doit couvrir la fiche et les règles, pas seulement la file. Afficher l’aperçu au titulaire, conserver les exceptions du planning, et bloquer l’écriture si la session ou la sauvegarde a changé (y compris depuis un autre onglet).
3. Raccorder le calcul des passages et la vue du remplaçant dans un environnement de test : accès nominatif, uniquement sur sa période, fermeture de l’accès et vérification sur iPhone. Pas d’accès à Topaze ou au reste du coffre. Ne pas déployer sur des données réelles avant validation de bout en bout.
