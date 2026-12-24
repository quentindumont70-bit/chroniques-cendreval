# Une première ouverture pensée pour un nouvel utilisateur

Sur une origine de navigateur **réellement vierge** (aucune clé localStorage et aucun lien profond), l'accueil historique n'est plus imposé. Un écran de bienvenue présente trois usages quotidiens et deux choix explicites. Le mode local n'ouvre que les outils locaux ; le cockpit historique reste disponible. Le choix sauvegarde uniquement le réglage de vue déjà utilisé. L'écran n'est ni une connexion, ni un contrôle d'accès. Aucun compte, essai de données, transfert ou écrasement n'est créé. Une préférence illisible, une origine déjà utilisée ou un lien profond conserve le comportement historique ; une modification concurrente du choix est relue avant toute écriture.

La vue locale dispose également d'une navigation de bureau vers ses propres outils (à reprendre, priorités, capture, catalogue) ; le dock mobile reste inchangé.

Vérification: `node --test tests/big-cthu-premiere-ouverture.test.mjs`, `npm run test:big-cthu`, `npm run build:pages`, `node scripts/stage-big-cthu-beta.mjs`; test Chromium fictif sans médias/accès externe: `ROOT=/chemin/big-cthu-beta OUT=/chemin/sortie CHROMIUM_PATH=/chemin/chromium python tests/big-cthu-premiere-ouverture.py`.
