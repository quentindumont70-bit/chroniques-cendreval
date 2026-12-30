# Prototype : Tournée en consultation seule

Non publié, non branché à l'appli en service. Patients et photos fictifs uniquement. Aucun fichier de `big-cthu-beta/` n'est modifié.

- `titulaire.html` : la vraie Tournée dans un cadre, plus « Afficher le code de lecture » et « 📤 Envoyer la mise à jour en lecture seule ». Refuse de tourner hors de `localhost`.
- `consultation.html` : code tapé une fois, « 📥 Ouvrir la mise à jour reçue », « Tournée », « Mes jours ». La dernière copie est rouverte à chaque lancement, avec sa date.

## Ce qui part
Jours travaillés de la personne dans l'onglet Planning (14 jours de calendrier au plus), patients de ces jours, leurs photos. Filtre existant de la passation : ni cotation, ni ardoise, ni pense-bête, ni autres patients. Le calendrier contient ses jours sur deux mois, sans nom de patient.

## Garanties testées
Sens unique ; fichier plus ancien, abîmé ou d'un autre code refusé sans toucher à la copie en place ; copie rangée chiffrée, clé non extractible ; copie effacée à la fin de la période, à la première ouverture qui suit. Un fichier déjà reçu ailleurs (Fichiers, messagerie) n'est pas effacé et il n'y a pas de révocation à distance.

## Limites
- Pas automatique : il faut envoyer puis ouvrir le fichier.
- Pas d'ouverture hors réseau (page absente du cache de l'appli), pas d'essai sur iPhone physique, WebKit de Playwright seulement.
- Avant intégration : ranger le code de lecture dans le coffre du titulaire et l'exclure de la Tournée à deux.

## Lancer
`node --test tests/tournee-consultation.test.mjs` · `MOTEUR=webkit node tests/tournee-consultation-browser.cjs` · `node tests/tournee-existant-lecture-browser.cjs` (constat sur l'appli actuelle)
