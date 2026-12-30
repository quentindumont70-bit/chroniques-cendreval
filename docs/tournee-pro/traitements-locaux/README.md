# Tournée · traitements par moment et ordonnance locale

**Revue uniquement.** Base main `d67f8a0eded726a9a029d084fc38ec7a0b13ee43`. Changements de la fiche dans tournee-complete.html. Pas de changement du PDF, du décor, de la passation, du service worker, du contrôle de version ou du staging. Coordonner cache et version lors d’une éventuelle livraison distincte. Aucun déploiement ici.

## Parcours de recette

Depuis Patients, ouvrir une fiche locale puis Traitements et ordonnance sous Traitements par moment. Les quatre zones acceptent du texte libre, y compris plusieurs lignes, tirets, barres, accents et zéro. Un champ vide reste vide. Limite de 4 000 caractères par moment. La saisie ne produit ni calcul, ni OCR, ni interprétation clinique. L’agrandissement de la photo permet de la parcourir horizontalement. Vérifier la lisibilité et conserver l’original.

L’ancien tableau trt, ses remarques et le pilulier restent distincts. Aucun remplissage automatique des quatre textes, aucune migration de masse ni réécriture des fiches historiques. Le formulaire historique évite de réinterpréter les séparateurs lorsque le tableau n’a pas été touché. Une fiche neuve doit être enregistrée avant de lui rattacher ces données.

## Stockage et limites à relire

- Nouvelle rubrique `tidel_rx:local_v1` du coffre chiffré sur l’appareil, distincte de tidel_Pl et tidel_ordos. Le deux-points exclut cette rubrique de la grammaire des atomes du partage. L’exception étroite dans validPortableState autorise cette seule clé supplémentaire. **La sauvegarde complète lisible contient les textes et la référence, jamais les octets de l’image.** Les anciennes versions peuvent refuser un fichier contenant cette rubrique. Tester la compatibilité cible avant de livrer. Ne pas diffuser une sauvegarde complète.
- Photo unique dans IndexedDB `bigcthu_tournee_ordonnance_v1`. Réutilisation de la conversion JPEG, du backend local, de la clé du coffre et de la preuve chiffrée vérifiée par tournee-photo-identity. La galerie d’accès, sa sauvegarde et ses destinataires ne reçoivent pas cette image. Pas de récupération garantie après perte du téléphone ou changement de clé. Si seule la référence revient, la vue indique l’absence de l’image.
- Après relecture de la nouvelle photo, les quatre textes et le pointeur basculent ensemble via tqCommitVaultKey. L’ancien fichier n’est retiré qu’après succès. Le test de panne vérifie l’ancien état et le nettoyage du fichier provisoire après rollback. IndexedDB et le coffre ne forment pas une transaction physique commune. Une interruption brutale entre écritures peut laisser du contenu chiffré non référencé. Aucun nettoyage destructif en cas de doute.
- Liaison stricte à l’identifiant, au nom et à l’adresse. Une modification d’identité bloque le rattachement, y compris après correction d’adresse. Les données non rattachables restent conservées. La suppression d’une fiche n’efface pas automatiquement ses éléments séparés. Avant livraison, définir la reprise après changement d’identité, la purge et les conditions de récupération. Pour effacer manuellement, retirer la photo et vider les champs avant de supprimer la fiche.
- **Périmètre de partage inchangé.** Les traitements historiques et ordonnances suivies conservent leurs règles antérieures. Les nouvelles valeurs restent hors des projections pickState et pickPatient, du PDF et du lien. Le générateur PDF n’a pas été exécuté dans cette recette. Toute inclusion ultérieure exigerait un choix distinct du titulaire, un aperçu des informations et une revue dédiée. Ne pas recopier les textes dans un champ partagé pour les tester.

## Vérification reproductible

Fixtures de test uniquement. Node 24, Chromium 143 à 393 × 852, Playwright Python. Exécuter depuis la racine. Répertoire de captures à créer si souhaité.

```sh
node --test tests/big-cthu-tournee-v97-portable-two-device.test.mjs tests/tournee-lecture.test.mjs tests/tournee-partage-core.test.mjs tests/tournee-passation-photos.test.mjs tests/tournee-passation-scope.test.mjs tests/tournee-patients-hours.test.mjs tests/tournee-photo-store.test.mjs tests/tournee-planning.test.mjs tests/tournee-traitements-locaux.test.mjs tests/tournee-v251-backup-roundtrip.test.mjs tests/tournee-v258-concurrent-vault.test.mjs tests/tournee-v259-conflict-freeze.test.mjs tests/tournee-v266-new-patient-start.test.mjs tests/tournee-v267-patient-actions.test.mjs
CHROMIUM=/chemin/vers/chromium RX_PROOFS=/dossier/existant python tests/tournee-traitements-mobile.py
```

96 tests Node réussis sur cette sélection. Le navigateur démarre une origine locale neuve, crée deux fiches fictives dans le coffre via le banc de test puis ouvre la fiche depuis Patients. Les requêtes sortantes sont interceptées. L’appel météo GET préexistant est bloqué. Aucune écriture HTTP. Le service worker est désactivé pour isoler le code en revue.

[Résultats Node](node.txt) · [Résultats navigateur](mobile.txt) · [Quatre moments](01-moments.png) · [Photo distincte](02-ordonnance.png)

Avant fusion, tester physiquement Safari et l’icône installée, l’appareil photo et HEIC, annulation du sélecteur, lisibilité après compression, fermeture en cours d’écriture, saturation, restauration sur autre appareil et parcours hors connexion après mise à jour du cache. Aucune donnée réelle requise.
