# Consigne de rythme dans la vraie Tournée — écriture locale sur confirmation

But : une consigne écrite ici en français (sans identifiant patient), copiée dans Assistant Tournée. L’utilisateur choisit sa fiche, relit la date et confirme sur l’appareil qui possède le coffre. Rien n’est envoyé dans l’autre sens, aucun partage ni accès distant n’est ajouté. Cette première tranche traite un seul jour fixe, pas les cycles, absences ou actes.

Exemple : Rythme : vendredi seulement à partir du 11/12/2026

La date ne peut pas être rétroactive ; les exceptions et les suspensions restent prioritaires. Le rythme habituel initial est conservé dans la fiche. Une session ancienne ou un autre onglet qui a écrit rend l’aperçu caduc.

Les tests automatisés couvrent l’écriture chiffrée, les exceptions, la réouverture et la restauration dans un coffre vide avec des données fictives. Un essai physique iPhone de restauration reste à réaliser. Le test automatisé confirme la conservation du rythme dans « Télécharger la sauvegarde complète » ; la sauvegarde JSON historique ne le contient pas. Le mécanisme de synchronisation hérité n’est pas élargi. La mise à jour n’ajoute aucune règle à un coffre existant ; seule la confirmation locale l’ajoute. Une télécommande entièrement connectée nécessite une voie distincte, authentifiée et adaptée aux données de soins ; une app générique ne reçoit pas de données patient.
