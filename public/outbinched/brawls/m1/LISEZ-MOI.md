# Brawls, M1 en relief : passation

`play.html` garde le moteur, les règles, la sauvegarde `outbinched.sentier.v1` et les missions M2 à M4. Ce dossier remplace seulement le dessin, l'habillage et le son du **M1, Le Sentier**. Scripts classiques, sans compilation ni dépendance.

| Fichier | Rôle |
|---|---|
| `moteur3d.js` | rendu WebGL2 (formes instanciées, ombres, eau, contours) |
| `figurines.js` | silhouettes et gestes des figurines du roster public |
| `sentier.js` | carte, caméras, animations, impacts, télégraphes, repères à l'écran |
| `interface.js`, `m1.css` | objectifs en direct, cartes, bilan étoilé (`#fight.trois` seulement) |
| `son.js` | sons et musique synthétisés, muets si le son du jeu est coupé |

## Contrat avec le moteur
- `sentier.js` lit l'état `s` et ne l'écrit jamais. Il reçoit les événements de `event()` par `fxAdd`.
- La carte 3D est construite depuis les vrais tracés : distances, relais et passages de `sentier`.
- Si WebGL2 ou un fichier manque, ou si la carte graphique lâche deux fois, la vue 2D d'origine reprend, partie gardée.
- Seul ajout de confort : une figurine posée sans assez de mana attend, puis part au coût normal.
- Flèches au clavier en paysage, M1 seulement : ↑ Crête, → Chaussée, ↓ Racines.

## Choix ouverts, non tranchés ici
- **Difficulté** : avec les valeurs en place, un robot qui pose des figurines au hasard gagne 100 parties sur 100, en 30 s de moyenne, avec les trois étoiles 95 fois. La mission ne résiste pas encore. Aucune valeur n'a été changée.
- **Synergies** : la table du jeu est vide. Les cartes affichent les seuls effets que le moteur applique (zone, poison, soin, provocation, critique…).
- **Rejeu** : +8 XP et aucun ◆ après les premières primes ; talents et reliques absents du combat M1.

## Vérifié et non vérifié
Chromium, rendu logiciel, 1280×720, 390×844, 844×390 et 667×375 : victoire, défaite, rejeu, reprise, clavier, doigt, glisser-déposer, garde maintenue, perte de WebGL, M2 à M4. Pas essayé sur un vrai iPhone, sous Safari, sur une vraie carte graphique, ni écouté.
