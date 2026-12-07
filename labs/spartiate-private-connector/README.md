# Bobinch Spartiate — connecteur privé, démo uniquement

Branche isolée basée sur V27 Definitive Edition (commit fe2e794). Aucun fichier applicatif ni stockage existant ne change. Le Worker ne lit ni IndexedDB, ni localStorage, ni la galerie, ni le coffre, et n'accepte aucun fichier, média ou texte libre. Les seuls rapports sont des objets fictifs statiques ; la base séparée ne conserve que l'identité opaque du propriétaire et l'état d'une proposition fictive.

## Contrat du connecteur
- Lire `programme` (programme et séances personnalisées), `performances` (charges, séries, répétitions), `recuperation` (bilans et mensurations), `full_metal_merguez` (journal) et `progression` (talents, hauts faits, statistiques).
- Proposer sur une révision donnée : `seance`, `programme`, ou un des trois thèmes prédéfinis `coach_technique`, `coach_recuperation`, `coach_progression`. Les thèmes ne sont **pas** transmis au coach réel. Une proposition à la fois, expiration après 15 minutes. Aucune application réelle depuis ce connecteur.
- L'accès outil exige l'identité Sites authentifiée du propriétaire. La publication doit rester propriétaire uniquement ; pas de route publique d'export.

## Vérification
`node labs/spartiate-private-connector/test.mjs` (Node 22.18+). Vérifie les cinq lectures, la file, la concurrence et les révisions, l'expiration, le refus des autres comptes et des champs média.

## Pour le développeur ChatGPT de Spartiate
Reprendre les cinq vues comme projections explicitement autorisées à partir de V27 ; séparer les clés/données de Spartiate des autres tentacules. Ne jamais connecter la galerie Renaissance, les photos, le coffre ou ses exports bruts. Projeter les seules valeurs numériques/textuelles autorisées pour récupération et mensurations, avant tout envoi. Ensuite intégrer une association à usage unique et un aperçu local: le propriétaire choisit les périmètres, voit la proposition, valide/refuse dans Spartiate. Pour une consigne au coach, ajouter un schéma borné et un aperçu local avant l'enregistrement. Pas de modification de stockage ni de migration avant audit et validation distincte. Ne pas fusionner Kitchen ni Tournée dans cette branche.
