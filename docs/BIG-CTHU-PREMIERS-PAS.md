# Premiers pas dans le quotidien local

Un guide facultatif propose trois étapes, sans compte, sans service supplémentaire ni données de démonstration :
1. Confirmer les familles proposées via le sélecteur déjà existant, ou choisir d'autres tentacules.
2. Ouvrir directement un véritable outil pour noter une priorité, ajouter un rendez-vous, ajouter un article aux courses ou utiliser une séance Spartiate (selon les tentacules actives).
3. Retrouver les **enregistrements effectivement présents** sur ce navigateur. Les compteurs ne distinguent pas les données anciennes de nouvelles : ils ne constituent ni score, ni preuve qu'un utilisateur a terminé le guide. Les données illisibles sont signalées ; les records sportifs du mode calendrier sont consultés dans Spartiate, pas extrapolés.

L'affichage est ouvert par défaut sur un quotidien local non encore configuré. Le guide peut être rangé à tout moment. Un utilisateur ayant déjà configuré ses tentacules sans préférence de guide le retrouve fermé. L'ouverture explicite est conservée au retour des modules ; aucune donnée métier n'est modifiée par le guide. La vue complète n'est pas touchée. Le coffre V27 inclut facultativement la préférence d'affichage ; les anciens fichiers sans ce champ conservent le réglage courant.

## Vérification
- `npm run test:big-cthu`, `npm run build:pages`, `node scripts/stage-big-cthu-beta.mjs`.
- `CHROMIUM_PATH=/chemin/chromium python tests/big-cthu-premiers-pas.py` : quatre outils réellement utilisés, seulement des fixtures synthétiques, aucune connexion externe ni média.
- `BASELINE=1 BASELINE_ROOT=/chemin/base/big-cthu-beta` relève l'absence du guide dans le cockpit précédent.
