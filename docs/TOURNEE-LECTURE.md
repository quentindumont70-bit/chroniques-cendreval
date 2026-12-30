# Tournée · lecture seule pour la remplaçante

Sens unique, par lien à toucher. La Tournée à deux, le PDF, le dossier chiffré et le lien remplaçant restent inchangés.

## Gestes
- Liaison, une seule fois : « 💬 Envoyer le lien de liaison par SMS » (`#k1.<code>`), à part de la tournée. En secours, code de 12 signes dicté, ou QR code si les deux sont ensemble.
- Titulaire : Remplas → « 👁 Lecture seule · envoyer mes fiches » → « 🔗 Envoyer la mise à jour ». Choix « Ses jours du Planning » (défaut) ou « Toute la Tournée, 14 jours ».
- Remplaçante : toucher le lien du SMS, puis celui de la tournée (l'ordre n'importe pas). « Aide » guide le reste : message collé si le lien est coupé, photos, données effacées.
- Des deux côtés, guide une étape à la fois (`tournee-lecture-guide.js`).

## Fonctionnement
- `tournee-lecture.html#m1.<longueur>.<données>` : gzip puis AES-GCM 256, clé dérivée du code (PBKDF2, 600 000 tours ; HKDF pour les anciens codes de 20 signes). La partie après `#` n'est pas envoyée au site, et le lien seul est illisible sans le code.
- Chaque envoi contient tous les textes ; un envoi manqué est donc rattrapé par le suivant. Un envoi plus ancien est refusé.
- Photos citées par empreinte. Seules les nouvelles partent, réduites jusqu'à tenir dans 60 000 caractères ; sinon fichier « Tournee-photos-… ». Une photo citée mais absente est signalée par patient.
- Même filtre que la passation : ni cotation, ni ardoise, ni pense-bête. Patients ayant un passage dans les 14 jours seulement. Effacement après la période, à l'ouverture suivante.
- Côté lecture : IndexedDB `bigcthu_tournee_lecture_v1`, tout chiffré, clé non extractible, aucun coffre Tournée créé. Affichage : la vraie page Tournée en mode invité, dans un cadre.
- Code de lecture : `tidel_lecture_v1` dans le coffre du titulaire, exclu de la Tournée à deux.

## Limites
- Le lien de liaison et un lien de tournée, réunis, ouvrent les fiches : jamais dans la même conversation. La clé est retirée de la barre d'adresse à l'ouverture ; l'historique de Safari sur un vrai iPhone n'a pas été vérifié.
- QR code : appli Appareil photo seulement. Le « lecteur de code » du centre de contrôle ouvre une page qui ne partage pas les données de Safari.
- Un seul endroit : Safari, là où le lien s'ouvre. Une icône d'écran d'accueil aurait son propre rangement et ne verrait pas les liens touchés.
- Safari peut effacer le rangement après 7 jours sans visite : il faut renvoyer le SMS de liaison et les photos (« Téléphone effacé ou nouveau »).
- Pas de révocation à distance. « Changer le code » coupe seulement les envois suivants.
- Aucun essai sur iPhone physique ni dans WhatsApp ; WebKit de Playwright seulement, mode avion testé en Chromium seulement.
