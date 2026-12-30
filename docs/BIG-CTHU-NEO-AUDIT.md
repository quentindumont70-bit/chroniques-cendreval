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
| 2 | **Accueil très chargé** : 960 éléments, 56 commandes, plusieurs chemins vers le même outil. | 222 éléments, 34 commandes. Le reste est dans « Tous mes outils », avec recherche. |
| 2 | **Poubelles visibles, mais rien à en faire** une fois le bac dehors. | Bandeau ambre la veille et le matin, bouton « C'est sorti ». |
| 2 | **Une tâche n'a ni échéance ni date de fin**, donc le récap ne peut pas la compter. | Deux champs facultatifs (`due`, `doneAt`), ignorés sans dommage par le format actuel. |
| 2 | **La barre du bas change** selon les pages. | Toujours la même : To-do, Kitchen, la tête, Routines, Ajouter. |
| 3 | **La créature décore**, la navigation est ailleurs. | Chaque tentacule est un vrai bouton et porte l'état de son espace. |
| 3 | Icônes emoji et styles différents selon les modules. | Un seul jeu d'icônes, une palette, des cibles d'au moins 44 px. |

Mesures comparées, 393 × 852 :

| Page | V404 : éléments, hauteur | Néo : éléments, hauteur |
|---|---|---|
| Accueil | 960, 2 écrans | 222, 1,9 écran |
| Kitchen, repas | 18 049, 2,5 écrans | 288, 1,9 écran |

Les deux ne montrent pas exactement le même contenu : Kitchen en service contient aussi le mode cuisson, la cuisine en série et les fiches complètes, que Néo ouvre par lien.

## Choix de conception

- **La créature est le tableau de bord.** Menthe : quelque chose t'attend. Ambre : ça presse aujourd'hui. Éteint : calme.
- **La marée** remplace les scores : routines et tâches du jour déjà faites. À marée haute, les yeux passent à l'or. Aucun jour manqué n'est puni.
- **La tête dans la barre du bas** : toucher ouvre la carte ; maintenir puis glisser vers un tentacule y va directement.
- **La liste** remplace la scène par huit boutons, dans le même ordre. Le mouvement réduit fige l'image et suit le réglage de l'iPhone.
- **La météo** reste coupée tant qu'aucune commune n'est choisie.

## Ce qui n'a pas bougé

Aucun fichier de `big-cthu-beta/` n'est modifié. Les modules non repris restent accessibles par lien. Tournée n'est qu'un lien séparé, sans lecture ni affichage. Le profil de Steph n'est pas concerné.

## Vérifié

- `node --test prototypes/big-cthu-neo/tests/noyau.test.mjs` : 12 tests sur 12.
- `node prototypes/big-cthu-neo/tests/parcours.mjs` : 25 contrôles sur 25, dont 13 pages sur 7 tailles d'écran (320 à 1440 px), clavier, mouvement réduit, rechargement, données abîmées, aucune erreur ni appel réseau.
- Animation : 49 images par seconde sans carte graphique, mesure isolée.

## Limites

- **Jamais essayé sur un vrai iPhone ni dans Safari.** Fluidité, batterie et glisser depuis la tête restent à confirmer en main.
- Safari sur iPhone ne donne pas la vibration aux pages web : le retour tactile y est visuel.
- La météo réelle n'a pas été testée (réseau fermé ici) et ne peut pas marcher dans la page privée Claude.
- Sur un écran de 320 × 568, le bandeau poubelles demande un petit défilement.
- Pas de mode hors ligne installable. L'import d'une copie réelle n'a été essayé avec aucune vraie sauvegarde.
- Les deux carnets de recettes ne sont pas fusionnés : Néo lit les 160 recettes communes, pas les recettes personnelles.

## Ordre conseillé pour la suite

1. Essai de Bobinch sur son iPhone, une semaine si possible.
2. Sauvegarde et restauration complètes dans la version en service.
3. Coche à la source, ajout en une phrase et « C'est sorti » dans l'accueil actuel : gros gain, peu de risque.
4. Kitchen en une entrée, avec reprise des deux menus et des deux carnets.
5. La créature en dernier, une fois les gestes adoptés.
