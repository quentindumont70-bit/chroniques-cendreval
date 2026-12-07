# V31 — Contrat d'association (laboratoire, non déployé)

Ce prototype ne se connecte à aucun compte, appareil ou serveur. Il ne contient aucun secret réel. Il ne donne aucun droit de lire ou écrire des données sportives.

1. Le backend authentifie le propriétaire via une identité vérifiée par la plateforme, puis émet un ticket aléatoire de 256 bits (5 minutes). Il conserve uniquement son empreinte SHA-256 ; le ticket n'est ni loggé ni placé dans une URL.
2. L'appareil présente ce ticket via un canal HTTPS authentifié et un identifiant de session appareil généré côté serveur. Un claim atomique consomme l'empreinte et crée une demande en attente (5 minutes). Le ticket n'est pas un jeton d'accès.
3. Le propriétaire authentifié consulte et confirme ou refuse la demande exacte (appareil, identifiant, révision). L'approbation crée uniquement l'état associé, avec zéro permission. Le propriétaire peut révoquer à tout moment. Aucune proposition sportive ne s'applique automatiquement.
4. Toute autorisation de partage fera l'objet d'un consentement distinct, avec aperçu, rubriques, période, expiration et révocation. Photos, coffre et autres tentacules restent exclus.

## Intégration requise avant production

- Vérification serveur de l'identité Sites (ne jamais faire confiance à des en-têtes arbitraires du navigateur) ; vérifier l'origine et protéger contre CSRF. Aucun secret serveur dans GitHub Pages.
- Stockage transactionnel : mise à jour CAS sur id/révision/état, unicité des tickets, limites de tentatives, expiration et suppression des demandes expirées. Le module pur ne fournit PAS cette atomicité.
- Authentification et liaison cryptographique d'une session appareil (preuve de possession), confirmation propriétaire sur interface authentifiée, révocation des sessions. L'identifiant de démonstration n'est PAS une preuve d'identité.
- Pas de ticket dans URL, analytics, console ou stockage durable navigateur. Séparer les données et le schéma de Dot ; pas d'endpoint de transfert réel avant contrôle des autorisations, des limites, de l'isolation et des tests de bout en bout.

Test : node --test labs/spartiate-private-preview/pairing.test.mjs. 24 assertions d'état exécutées avec valeurs fictives ; les tests Node de génération aléatoire et empreinte restent à exécuter en CI.
