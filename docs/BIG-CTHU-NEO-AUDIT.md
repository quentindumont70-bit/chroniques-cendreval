# Big Cthu : audit d'usage et refonte Néo

30 décembre 2026. Base lue : V403 (`main`, 7f678b8) et V404 (PR #559, d195a9d, en lecture seule).
Mesures : navigateur Chromium, écran 393 × 852, données fictives.

## Ce qu'il faut retenir

Big Cthu a de très bons outils et un accueil qui les fait payer trop cher. Il manque surtout trois choses pour qu'il serve chaque jour : agir sur place au lieu d'ouvrir un module, une seule porte pour ajouter, et une boucle Kitchen qui se referme seule. Néo est un prototype séparé, avec des données inventées, qui montre ces trois choses.

## Constats, par priorité

| Priorité | Constat dans la version réelle | Ce que fait Néo |
|---|---|---|
| 1 | **La To-do réunit, mais ne termine pas tout.** Une ligne venue de Maison ou de Capture est un lien : il faut ouvrir le module pour la terminer. | Une coche termine la ligne dans sa source, sans copie. Tout s'annule. |
| 1 | **Plusieurs portes pour ajouter** (priorité, capture, agenda, courses), à choisir avant d'écrire. | Un bouton « Ajouter ». Tu écris « dentiste mardi 14h30 », il propose l'agenda, tu peux corriger. |
| 1 | **Kitchen est éclatée** : deux menus enregistrés à part, deux carnets de recettes, garde-manger sur une autre page. 18 049 éléments sur la page. | Une entrée, quatre onglets. Cocher une course puis « Ranger » remplit le garde-manger, qui trie les recettes, qui complètent les courses. |
| 1 | **La sauvegarde générale est partielle.** Le Coffre V28 exclut notamment les routines, le menu et la liste de Kitchen, les anniversaires et Spartiate. Des exports séparés existent ; la restauration générale est bloquée. | Pas corrigé, car il faut toucher au code en service. À traiter avant toute migration. |
| 2 | **Accueil très chargé** : 960 éléments, 56 commandes, plusieurs chemins vers le même outil. | 222 éléments et 34 commandes en passe 1. Le reste est dans « Tous mes outils », avec recherche. |
| 2 | **Poubelles visibles, mais rien à en faire** une fois le bac dehors. | Bandeau ambre la veille et le matin, bouton « C'est sorti ». |
| 2 | **Une tâche n'a ni échéance ni date de fin**, donc le récap ne peut pas la compter. | Deux champs facultatifs (`due`, `doneAt`), ignorés sans dommage par le format actuel. |
| 2 | **La barre du bas change** selon les pages. | Toujours la même : To-do, Kitchen, la tête, Routines, Ajouter. |
| 3 | **La créature décore**, la navigation est ailleurs. | Chaque tentacule est un vrai bouton et porte l'état de son espace. |
| 3 | Icônes emoji et styles différents selon les modules. | Un seul jeu d'icônes, une palette, des cibles d'au moins 44 px. |

Mesures comparées, 393 × 852 :

| Page | V404 : éléments, hauteur | Néo, passe 1 : éléments, hauteur |
|---|---|---|
| Accueil | 960, 2 écrans | 222, 1,9 écran |
| Kitchen, repas | 18 049, 2,5 écrans | 288, 1,9 écran |

Les deux ne montrent pas exactement le même contenu : Kitchen en service contient aussi un mode cuisson complet, la cuisine en série et les fiches complètes, que Néo ouvre par lien.

## Choix de conception

- **La créature est le tableau de bord.** Menthe : quelque chose t'attend. Ambre : ça presse. Éteint : calme.
- **La marée** remplace les scores : routines et tâches du jour déjà faites. À marée haute, les yeux passent à l'or. Aucun jour manqué n'est puni.
- **La tête dans la barre du bas** : toucher ouvre la carte ; maintenir puis glisser vers un tentacule y va directement.
- **La liste** remplace la scène par huit boutons, dans le même ordre. Le mouvement réduit fige l'image et suit le réglage de l'iPhone.
- **La météo** reste coupée tant qu'aucune commune n'est choisie.

## Ce qui n'a pas bougé

Aucun fichier de `big-cthu-beta/` n'est modifié. Les modules non repris restent accessibles par lien. Tournée n'est qu'un lien séparé, sans lecture ni affichage. Le profil de Steph n'est pas concerné.

## Passe 2 : design et usage quotidien (30 décembre, soir)

| Ce qui gênait dans la passe 1 | Ce qui change |
|---|---|
| Tous les tentacules se valaient, To-do et Routines étaient noyés. | To-do, Kitchen et Routines sont trois grands bras, en bas, près du pouce. Un anneau montre l'avancée du jour. |
| Sur un iPhone avec la barre de Safari, les poubelles passaient sous la barre du bas. | Quand un bac presse, son bandeau suit directement la créature. Contrôlé à 393 × 660. |
| Il fallait ouvrir un espace pour agir. | Appui long sur un tentacule : l'essentiel et ses boutons, sans quitter l'écran. |
| Reporter une tâche passait par sa fiche. | Glisser à gauche : demain. À droite : faite. Le toucher classique marche toujours. |
| La cuisson renvoyait au module en service. | « Cuisiner » : une étape à la fois en grand, un minuteur, puis « qu'est-ce que tu as fini ? » pour le garde-manger. |
| Routines affichait deux listes de la même chose. | Une ligne par habitude : cocher, voir sa semaine, modifier. |
| Accueil identique pour tous, réglages dans une feuille. | Page « Personnaliser » avec aperçu immédiat : échanger deux tentacules en les touchant, ordre et blocs de l'accueil, quatre couleurs, lumière, taille du texte, main gauche ou droite. |

La créature s'ouvre en dépliant ses bras, ses tentacules suivent le doigt et une action faite renvoie de la lumière vers la tête. La mer change avec l'heure : aube, jour, soir, nuit. La nuit, les yeux se ferment à moitié.

Les réglages de la passe 1 sont relus et complétés, jamais refusés. Aucun format de données utile n'a changé, et rien n'a été touché côté migration, sauvegarde ou restauration : c'est le chantier de Codex.

## Vérifié

- `node --test prototypes/big-cthu-neo/tests/noyau.test.mjs` : 13 tests sur 13.
- `node prototypes/big-cthu-neo/tests/parcours.mjs` : 31 contrôles sur 31, dont 14 pages sur 7 tailles d'écran (320 à 1440 px), de 3 à 8 tentacules, grand texte, main gauche, clavier, mouvement réduit, rechargement, données abîmées, aucune erreur ni appel réseau.
- Calcul de la créature : environ 2 ms par image, 8 ms avec un processeur ralenti quatre fois en densité iPhone (le budget est de 16 ms à 60 images par seconde). Mesure du calcul seul, pas de l'affichage réel d'un iPhone.

## Limites

- **Jamais essayé sur un vrai iPhone ni dans Safari.** Fluidité, batterie, appui long et glissement restent à confirmer en main.
- Safari sur iPhone ne donne pas la vibration aux pages web : le retour tactile y est visuel.
- Le minuteur ne sonne pas si l'iPhone est verrouillé ou la page fermée, et un rechargement l'efface. Pour une cuisson importante, garder celui de l'iPhone.
- La météo réelle n'a pas été testée (réseau fermé ici) et ne peut pas marcher dans la page privée Claude.
- Sur un écran de 320 × 568, le bandeau poubelles demande un défilement ; le tentacule Maison l'annonce quand même.
- Pas de mode hors ligne installable. L'import d'une copie réelle n'a été essayé avec aucune vraie sauvegarde.
- Les deux carnets de recettes ne sont pas fusionnés : Néo lit les 160 recettes communes, pas les recettes personnelles. Le mode cuisson complet et la cuisine en série restent dans le module en service.

## Ordre conseillé pour la suite

1. Essai de Bobinch sur son iPhone, une semaine si possible.
2. Sauvegarde et restauration complètes dans la version en service.
3. Coche à la source, ajout en une phrase et « C'est sorti » dans l'accueil actuel : gros gain, peu de risque.
4. Kitchen en une entrée, avec reprise des deux menus et des deux carnets.
5. La créature en dernier, une fois les gestes adoptés.
