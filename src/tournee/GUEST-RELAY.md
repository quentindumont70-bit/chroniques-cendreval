# Passation Tournée — lanceur de revue

Le serveur peut servir la page invitée et API depuis un même domaine HTTPS via
un proxy vérifié. Il écoute uniquement sur 127.0.0.1. Node 24, SQLite local,
deux secrets aléatoires distincts de 32 octets encodés en base64url. Un proxy
TLS n’autorise pas à lui seul un usage clinique ni un hébergement par un tiers.

Le vrai bouton titulaire sur l’origine actuelle de Tournée n’est pas branché.
Ne pas exporter/importer le coffre pour contourner cette étape. Il faut relier
le trajet de l’enveloppe chiffrée depuis le téléphone du titulaire au domaine
du relais et provisionner un accès titulaire. Le PIN et la clé sont exclus des
journaux. L’activation de l’exposition réseau et le choix d’un hébergement
ne font pas partie de cette preuve.

Chaîne vérifiée : démarrer le serveur de test, GET de l’écran, création de
l'invitation fictive, ouverture par deux clients isolés, révocation, accès
refusé. Pas de donnée réelle ni de partage externe.

Statut 12 décembre 2026 : relais non retenu pour lundi (hébergement de données de santé à arbitrer). La passation passe par un lien autoporteur chiffré, voir `docs/TOURNEE-PASSATION.md`. Ce code reste la base d’une future version en direct.
