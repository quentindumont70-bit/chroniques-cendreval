# Bobinch Kitchen V22 — laboratoire de liaison privée

**Non déployé. Données fictives uniquement.** Ce laboratoire ne modifie aucun fichier de l'application, de Tournée ou de Spartiate. Il ne dispose ni d'URL publique, ni de connexion MCP active. Le modèle en mémoire n'est pas un serveur sécurisé : le rôle passé à la fonction doit, en production, être déterminé côté serveur après authentification, jamais fourni par un client non vérifié.

## Architecture retenue
- Appareil : publication volontaire d'un rapport ciblé, lecture d'une proposition, confirmation/refus et révocation.
- Assistant : lecture du dernier rapport autorisé, émission d'une proposition, lecture de son statut. Aucun accès aux clés de stockage du navigateur.
- Une proposition à la fois, expiration de 15 minutes et révisions monotones. L'accusé du laboratoire est une décision fictive, pas une preuve d'écriture.
- Aucun stockage clinique, secret, donnée bancaire ou donnée personnelle réelle dans GitHub. Le préfixe DEMO FICTIVE est un garde de démonstration, pas une protection contre l'envoi de données sensibles.

## Conditions de passage en production
1. Héberger un service privé distinct (pas GitHub Pages) avec stockage isolé par compte et transactions atomiques.
2. Appairer l'appareil via un code à usage unique et une authentification à clés, avec révocation.
3. Distinguer les droits et identités de l'appareil et de l'assistant, vérifier les signatures, l'origine, l'expiration et l'anti-rejeu ; limiter les requêtes. Chiffrer le transport et définir la rétention ; ne pas journaliser les rapports.
4. Exposer un connecteur Kitchen spécifique authentifié (lecture de rapports et propositions seulement), le connecter explicitement au compte ChatGPT. Le connecteur Suivi en direct et le labo Tournée ne sont pas des substituts.
5. Intégrer le client au module Kitchen, proposer les modifications dans le moteur local déjà validé, vérifier le stockage actuel avant exécution. Ne confirmer une écriture qu'après relecture réussie.
6. Tester de bout en bout avec des données entièrement fictives, puis demander un consentement distinct pour activer les scopes réels.
7. Vérifier la révocation, l'expiration, les refus et Safari iPhone avant d'autoriser le partage réel.

Test local : `node --test tests/big-cthu-kitchen-relay-lab.test.mjs`.

Aucun coût d'hébergement engagé, aucune publication de données. Le flux V21 reste utilisable sans relais.
