# Fiche patient mobile · revue V414

PR #574 reprise sur V416 a9727e1248a85242421802c4f4715b22361ec321. Garde validateReady de #575 conservée. Version publique de cache V417 dans le SW et le diagnostic, sans changement du mécanisme de cache. Aucun changement des traitements de #571 ou de Mes sauvegardes. Réconcilier le HTML de #571 séparément.

## Parcours

1. Dans Patients, ouvrir une fiche. Le nom, l’adresse, le GPS et les contacts apparaissent en premier. Contrôler le numéro, qui peut appartenir à un proche. Le GPS transmet l’adresse seule à Google Maps à la demande. Le navigateur peut afficher le site si l’application ne prend pas le relais.
2. Choisir SMS · retard ou arrivée, éventuellement une durée, puis Copier le texte. Ouvrir le SMS du destinataire choisi, coller, vérifier et décider de l’envoi. Le modèle de V414 dépendait de 06/07, du nom du cabinet et de paramètres de corps de SMS peu portables. Apple [documente le numéro seul](https://developer.apple.com/library/archive/featuredarticles/iPhoneURLScheme_Reference/SMSLinks/SMSLinks.html). Aucune identité dans le texte. La validation de format ne garantit ni propriété du numéro ni capacité SMS. Les adresses et numéros restent lisibles.
3. Dans Modifier, compléter Équipe de soins puis enregistrer. Les champs med et medtel restent ceux du médecin traitant. Les hôpitaux référents sont distincts des séjours passés. Les contacts facultatifs n’entraînent aucune recherche. Le lien mailto ouvre un brouillon sans objet ni corps. Une adresse saisie ne garantit pas un canal sécurisé.
4. Dans Photos, le bouton sous chaque photo locale vérifiée remplace la seconde galerie cachée. Annuler ou confirmer une photo précise. Nouvelle lecture authentifiée, contrôle de la fiche et de la référence, comparaison de l’enregistrement dans la transaction IndexedDB avant suppression. Le chemin existant signale le changement aux sauvegardes et au partage déjà appairé. Aucun changement des fichiers exportés. Pour une image ancienne, ouvrir « Voir les anciennes photos locales ». Seules les images lisibles, chargées et identifiables par leur référence locale exacte ont un bouton actif. Confirmer individuellement sous l’image. Aucun rattachement ni suppression des images invitées, distantes ou illisibles. Ne pas confondre les photos locales Accès et lieux avec les catégories de l’ancien système distant.
5. Dans Constantes, choisir la durée et le type de mesure. L’axe finit le jour consulté. Dates issues de tidel_cs_AAAA-MM-JJ, heure at, unités du formulaire CST, TA suivant taParse existant. Pas de conversion nouvelle, d’avis clinique ou de modification des saisies. Les valeurs non numériques ou sans heure exploitable ne sont pas tracées. Le tracé s’interrompt si un jour entier manque. Le tableau des points distingue les prises. Les anciens repères colorés du tableau historique restent indépendants.

## Contrat avec #573

Le coffre complet conserve tidel_equipeSoinsV1, liste de {id,n,a,rows}. Correspondance stricte de la fiche. Ce champ est exclu de la vue du module appairé. L’édition locale met à jour le rattachement avec la fiche. Aucune migration automatique des anciennes fiches.

L’appel HTML de mountPassationFileExport ajoute **uniquement en option du PDF** equipeParId, dictionnaire sans prototype filtré sur les patients sélectionnés. Chaque valeur est un tableau de {type,nom,role,tel,email}. type vaut specialiste, hopital ou autre. Les quatre autres valeurs sont des chaînes, vides si absentes. med, medtel, tel et a sont déjà dans pickPatient. Ne pas modifier le paquet, ses liens ou la lecture invitée pour cet ajout.

Le module UI transmet cette option au générateur de PDF classique et Zen. Le générateur ne consulte que les clés des fiches du dossier contrôlé. Le téléphone et l’adresse e-mail valides donnent des liens sans corps ni sujet. Les coordonnées mal formées sont du texte simple. [Rendu fictif](equipe-pdf.png). Aucun ajout au fichier chiffré de passation ou au lien.

## Reproduction sur fixtures exclusives

Depuis la racine, avec Python Playwright et Chromium disponibles, lancer les deux commandes suivantes. PROOF désigne un dossier existant facultatif destiné aux captures.

    PROFILE="iPhone 13" CHROMIUM=/tmp/chromium PROOF=. python tests/tournee-fiche-mobile.py
    PROFILE="Pixel 5" CHROMIUM=/tmp/chromium python tests/tournee-fiche-mobile.py

Essais réussis sur Chromium mobile tactile à 320 et 393 px, avec agents utilisateurs simulés. Toutes les navigations de contact interceptées, aucun POST. Les GET météo préexistants sont bloqués. Profils neufs, SW bloqué. Ouverture réelle de tournee-complete.html puis Patients, édition, rechargement, copie et liens, valeurs absentes ou malformées, quatre intervenants, restauration JSON en mémoire, retrait annulé puis accepté, autre identité, référence modifiée et contexte périmé refusés, autre patient préservé, aperçu de l’ancienne sauvegarde chiffrée, périodes et lacunes des courbes. Pas de test de Safari physique, des applications installées, de messagerie, d’un appareil appairé actif ou de restauration sur les données de l’utilisateur.

104 tests Node ciblés réussis, dont les tests du partage natif, du filtrage des fiches et des coordonnées, la galerie locale, les sauvegardes et la concurrence. Contrôles de refus sur un autre identifiant, une autre fiche courante et une ligne modifiée. Les instantanés avant et après suppression de la photo ancienne sont identiques pour le coffre persistant, l’état local incluant le planning et les noms des caches. Pas de vérification sur appareil physique ni de mise à niveau réelle du cache installé. Aucun envoi, aucune fusion, aucun déploiement.

[320 px](fiche-320.png) · [393 px](fiche-393.png) · [Équipe](equipe.png) · [Photos](photos.png) · [Courbe](courbe.png)

## Ancienne image non prouvée

Le contrôle relit le JPEG authentifié avec la clé du coffre et la référence IndexedDB. Une empreinte SHA-256 de la clé de ligne et de son enregistrement chiffré est calculée avant affichage. Après confirmation, nouvelle comparaison puis relecture et comparaison intégrale dans la transaction de suppression. La provenance reste inconnue. Aucune suppression transmise au partage pour une image ancienne. Les anciens fichiers ne sont pas modifiés. Si le contrôle échoue, rouvrir la fiche et relire les anciennes photos. Ne pas vider le stockage.

Fixture mixte testée avec une ancienne image et une image vérifiée sur la même fiche. Annulation, refus après modification de la ligne, confirmation sur nouvelle lecture, rechargement, contrôle des clés restantes, du compteur, de l’exclusion de passation et de la copie vérifiée antérieure. [Capture fictive](ancienne.png).
