# Brawls, M1 en relief : passation

`play.html` garde le moteur, les règles, la sauvegarde `outbinched.sentier.v1` et les missions M2 à M4. Ce dossier remplace seulement le dessin, l'habillage et le son du **M1, Le Sentier**. Scripts classiques, sans compilation ni dépendance.

| Fichier | Rôle |
|---|---|
| `moteur3d.js` | rendu WebGL2 (formes instanciées, ombres, eau, contours) |
| `figurines.js` | silhouettes et gestes des figurines du roster public |
| `sentier.js` | carte, caméras, animations, impacts, télégraphes, repères à l'écran |
| `interface.js`, `m1.css` | objectifs en direct, cartes, bilan étoilé (M1, commun au relief et au repli 2D), retour de défaite `echec()` tiré du seul état final de la bataille |
| `son.js` | sons et musique synthétisés, muets si le son du jeu est coupé |

## Contrat avec le moteur
- `sentier.js` lit l'état `s` et ne l'écrit jamais. Il reçoit les événements de `event()` par `fxAdd`.
- La carte 3D est construite depuis les vrais tracés : distances, relais et passages de `sentier`.
- Si WebGL2 ou un fichier manque, ou si la carte graphique lâche deux fois, la vue 2D d'origine reprend, partie gardée.
- Seul ajout de confort : une figurine posée sans assez de mana attend, puis part au coût normal.
- Flèches au clavier en paysage, M1 seulement : ↑ Crête, → Chaussée, ↓ Racines.

- `view.examiner` pointe une figurine sur le terrain ; `M1_UI.fiche` affiche ses valeurs de la bataille en cours. Lecture seule.
- La barre de menace lit `wind`, `total`, `parry`, `inv`, `stamina` et `breathe`. La zone dorée est la fenêtre de parade du moteur (0,24 s).
- `relance` (play.html) garde 0,2 s une frappe demandée trop tôt, au clavier ou au clic droit, puis la rejoue par `technique`. Garde, pas et sortie l'effacent. L'esquive n'est jamais mise en file.
- Pendant le contrôle, un coup porté par le chef fige l'image 0,060 s, valeur Godot. Le temps simulé ne change pas.
- `M1_UI.releve` montre l'expérience de chaque figurine et ce qui est à portée de bourse. Il n'accorde rien ; les liens ouvrent les menus.

## Lecture du combat
- **Camp** : socle peint bleu ou rouge, étoffe de camp au dos et à la taille (`drap`, bataille seulement, jamais sur les portraits). Ombre couchée à l'opposé du soleil : un seul tracé pour toutes les figurines (`ombres` dans `moteur3d.js`).
- **Signes en pixels** (`M1_UI.signe`, communs au relief et au repli 2D du M1), 0,2 à 0,7 s, chacun lié à un fait :

| Signe | Fait du moteur |
|---|---|
| étoile, étoile à rayons | `hit`, `base` ; rayons dès 28 dégâts, ou sur tout coup critique (`CRIT`), en relief comme en 2D |
| croix verte | `heal` |
| écu bleu, écu brisé | `GARDE`, ou `guardHP` qui baisse ; brisé quand il tombe à zéro |
| écu doré | `PARADE`, puis tant que `riposte` est prête |
| pastille « ! » orange | `DÉFI` tant que `taunt` court ; sur un coup annoncé, seulement si la cible provocatrice n'est pas celle que le classement du moteur aurait prise sans provocation (`M1_UI.detourne`) |
| losange violet | `seal`, et gardiens vivants tant que le Totem est scellé |

- **Effets légers** : `M1_UI.leger` lit le confort du cockpit (`outbinched-cockpit-confort-v1`, jamais écrit) ou les mouvements réduits du système. L'image ne tremble plus, trois fois moins d'étincelles, éclats et pulsations adoucis.

## Choix ouverts, non tranchés ici
- **Synergies** : la table du jeu est vide. Les cartes affichent les seuls effets que le moteur applique (zone, poison, soin, provocation, critique…).
- **Rejeu** : +8 XP et aucun ◆ après les premières primes ; talents et reliques absents du combat M1.

## Vérifié et non vérifié
Chromium, rendu logiciel, 1280×720, 390×844, 844×390 et 667×375 : victoire, défaite, rejeu, reprise, clavier, doigt, glisser-déposer, garde maintenue, perte de WebGL, M2 à M4. Pas essayé sur un vrai iPhone, sous Safari, sur une vraie carte graphique, ni écouté.
