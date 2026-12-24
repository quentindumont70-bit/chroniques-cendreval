# Premier geste : enregistrer une priorité depuis Mon quotidien

Un nouvel utilisateur peut maintenant saisir une action personnelle directement sur l'accueil local, sans devoir ouvrir le panneau de gestion de la liste. Il s’agit du même objet et du même moteur de sauvegarde que la liste historique : aucun nouvel espace de données, aucune génération automatique. La confirmation affiche le lien précis vers la priorité seulement lorsque l'écriture a été confirmée.

En cas de conflit, de stockage bloqué ou de résultat d’écriture inconnu, la saisie est conservée. Aucun rechargement du navigateur n’est demandé dans le chemin rapide. Le bouton d'actualisation (également accessible depuis la liste détaillée) relit le stockage sans écraser un brouillon ; un identifiant déjà enregistré confirme l'action précédente au lieu d’en créer une deuxième. La nouvelle saisie éventuellement différente reste disponible. Le fil de l'accueil est actualisé immédiatement après une relecture confirmée. Le conflit d'une édition détaillée garde son garde-fou d'origine. Le cockpit complet et les choix de tentacules restent inchangés.

Vérifications : `node --test tests/big-cthu-local-persistence.test.mjs`, `npm run test:big-cthu`, build et staging ; test navigateur fictif : `ROOT=/chemin/big-cthu-beta OUT=/chemin/sortie CHROMIUM_PATH=/chemin/chromium python tests/big-cthu-premiere-action.py`.
