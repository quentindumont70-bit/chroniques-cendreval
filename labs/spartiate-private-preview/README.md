# Spartiate V29 — préparation locale du raccordement privé

Prototype non déployé, indépendant du connecteur fictif de Dot. Aucun appel réseau, accès au stockage, IndexedDB, écriture, association ou transmission. Le module pur reçoit uniquement des objets fournis explicitement par un futur adaptateur local. Test avec données synthétiques : node --test labs/spartiate-private-preview/projection.test.mjs.

## Contrat proposé (à valider avec Dot)

- Aucun périmètre sélectionné implicitement. Une sélection explicite et une période de 28 jours maximum sont requises. Affichage local avant un envoi futur distinct.
- Programme : semaine manuelle et modèles actifs, mouvements du catalogue uniquement ; noms libres et identifiants exclus. Programme standard et talents/hauts faits encore à raccorder.
- Force : dates, exercices du catalogue, groupe, charge externe, séries et répétitions par série ; entrées libres exclues. Progression : agrégats de ces séries seulement.
- Récupération : trois échelles subjectives /5, pas des heures de sommeil. Douleur, notes, mesures issues de la galerie et photos exclues. Mensurations non raccordées.
- Full Metal Merguez : charge, cycles par série, séries, qualité et réserve déclarées. Ne pas convertir en répétitions ou ressenti /10.
- Le contrat de démonstration de Dot utilise des champs différents. Ne pas envoyer ce JSON au connecteur actuel. Version de schéma, négociation et tests de validation côté serveur requis.

## Étapes avant tout envoi réel

1. Dot doit fournir un protocole d'association propriétaire authentifié, à usage unique et expiration, ainsi qu'un endpoint privé pour les projections (aucun secret dans les pages publiques).
2. Adaptateur local en lecture seule et aperçu par périmètre, affichage de la période et des exclusions. L'utilisateur doit autoriser séparément chaque partage réel et pouvoir le révoquer. Pas de partage automatique par défaut.
3. Validation du schéma côté serveur, taille et durée de conservation bornées, tests d'isolation entre propriétaires et refus des médias. Pas d'accès brut aux bases, galerie, coffre ou autres tentacules.
4. Proposition entrante : aperçu, confirmation humaine locale, validation de la révision, expiration, aucune application directe. Les consignes au coach nécessitent un schéma borné et un contrôle de compatibilité.

Ne pas déployer ni fusionner le connecteur de démonstration avec ce prototype sans validation séparée. Aucun fichier applicatif, Kitchen ou Tournée modifié.

## V30 : aperçu local en interface (branche de brouillon uniquement)
Le panneau Spartiate Link est ajouté à spartiate.html sur cette branche non publiée. Aucune rubrique présélectionnée, lecture limitée aux clés choisies, aperçu JSON local, effacement à la mise en arrière-plan, navigation, changement de sélection et événements de stockage. Pas de bouton d'envoi ni de connexion. Test complémentaire : node --test labs/spartiate-private-preview/*.test.mjs. L'intégration et le rendu sur iPhone restent à valider.

## V31
Voir [contrat d'association](PAIRING.md). Prototype serveur sans transport, avec ticket à usage unique et approbation propriétaire. Aucun droit de partage implicite, intégration transactionnelle et authentification réelle à réaliser.
