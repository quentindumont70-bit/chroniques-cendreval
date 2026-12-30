# Tournée · lecture seule pour la remplaçante

Sens unique, par lien à toucher. La Tournée à deux, le PDF, le dossier chiffré et le lien remplaçant restent inchangés.

## Gestes
- Titulaire : Remplas → « 👁 Lecture seule · envoyer mes fiches » → « 🔗 Envoyer la mise à jour ». Choix « Ses jours du Planning » (défaut) ou « Toute la Tournée, 14 jours ».
- Remplaçante : toucher le lien. Le code (20 signes, dit de vive voix) n'est demandé que la première fois. « Mettre à jour » → « 📋 Coller la mise à jour » si la messagerie coupe le lien.

## Fonctionnement
- `tournee-lecture.html#m1.<longueur>.<données>` : gzip puis AES-GCM 256, clé dérivée du code (HKDF). La partie après `#` n'est pas envoyée au site, et le lien seul est illisible sans le code.
- Chaque envoi contient tous les textes ; un envoi manqué est donc rattrapé par le suivant. Un envoi plus ancien est refusé.
- Photos citées par empreinte. Seules les nouvelles partent, réduites jusqu'à tenir dans 60 000 caractères ; sinon fichier « Tournee-photos-… ». Une photo citée mais absente est signalée par patient.
- Même filtre que la passation : ni cotation, ni ardoise, ni pense-bête. Patients ayant un passage dans les 14 jours seulement. Effacement après la période, à l'ouverture suivante.
- Côté lecture : IndexedDB `bigcthu_tournee_lecture_v1`, tout chiffré, clé non extractible, aucun coffre Tournée créé. Affichage : la vraie page Tournée en mode invité, dans un cadre.
- Code de lecture : `tidel_lecture_v1` dans le coffre du titulaire, exclu de la Tournée à deux.

## Limites
- Un seul endroit : Safari, là où le lien s'ouvre. Une icône d'écran d'accueil aurait son propre rangement et ne verrait pas les liens touchés.
- Safari peut effacer le rangement après 7 jours sans visite : le code est redemandé et les photos sont à renvoyer.
- Pas de révocation à distance. « Changer le code » coupe seulement les envois suivants.
- Aucun essai sur iPhone physique ni dans WhatsApp ; WebKit de Playwright seulement, mode avion testé en Chromium seulement.
