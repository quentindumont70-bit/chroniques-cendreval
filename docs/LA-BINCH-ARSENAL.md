# La Binch · reprendre son équipement

Dans Équipement, vérifie le nom, le royaume, la race et la classe. L’heure affichée est celle du relevé de jeu. Une archive locale est signalée si un autre personnage occupe le dernier import. Une capture ancienne décrit le passé. Pour actualiser les observations, utilise **Importer un relevé** puis choisis toi-même le fichier GrimoireSync.

Nomme un ensemble, choisis son rôle et utilise **Enregistrer le relevé**. Après un autre import, sélectionne cet ensemble et utilise **Comparer au relevé**. Le clavier arrive sur la cible du comparateur. La checklist est manuelle. Aucune pièce ne bouge dans le jeu. Une pièce manquante dans un export reste inconnue.

Les cibles sont des notes. Seul un ID exact permet de rapprocher une note d’un objet observé. La présence dans un sac ne valide jamais le statut « Obtenu ». Un brouillon ouvert sur un autre profil reste bloqué jusqu’au retour sur le bon profil ou à son annulation.

## Contrat local

- Le lecteur reprend la résolution du Mode jeu et exige un relevé daté avec queueProfile concordant. La date d’écriture locale ne remplace jamais capturedAt. Un sac ambigu est écarté indépendamment des pièces portées.
- La clé des ensembles garde le préfixe autorisé par la sauvegarde locale. Le suffixe scoped suivi du quadruplet JSON la sépare des anciennes clés sans royaume. Le transfert individuel v2 contrôle ce même quadruplet. Les fichiers v1 restent chez leur propriétaire sans import automatique.
- Les cibles historiques à deux champs et les anciens ensembles restent conservés sans attribution. L’historique v2 reste intact. Le cache v3 garde au plus vingt relevés observés dans la vue, hors sauvegarde globale comme le cache précédent. Seuls les emplacements communs sont comparés. Un conflit à date égale ou un retour en arrière suspend la comparaison historique.
- Les écritures d’ensembles passent par Web Locks quand disponible, relisent la version affichée et vérifient l’écriture. Un brouillon de nom de set est conservé si le profil change et reste bloqué jusqu’au retour ou à l’annulation. Le relevé date l’équipement; la date d’enregistrement reste distincte. Un ancien fichier sans date reste non daté. Les copies et exports refusent un affichage périmé. Les cibles et le cache historique utilisent un contrôle optimiste. localStorage seul ne fournit pas de transaction multi-onglet.
- Les relevés actifs et archivés sont lus sans modification par la vue. L’importateur existant garde ses propres restrictions, y compris le refus de deux homonymes de royaumes différents. Le test simule aussi les incohérences d’un ancien stockage sans contourner ces règles dans le produit.

## Vérification locale

Depuis la racine, lancer les commandes suivantes avec Node 22 et Playwright Python avec Chromium dans /usr/bin (ou définir CHROMIUM_PATH).

```sh
node --test tests/binch-gear*.test.*
python tests/binch-armory.py
python tests/binch-armory-review.py
```

Le navigateur intercepte les ressources locales, bloque les requêtes externes et utilise un contexte vierge par taille. Définir BASELINE_ROOT avec le chemin absolu de la base pour relever uniquement les trois scénarios initiaux. Les quatre indicateurs mesurent dans l’ordre la pièce visible, le sac visible, l’ancien ensemble sélectionnable et l’accès à la capture dans le comparateur.
