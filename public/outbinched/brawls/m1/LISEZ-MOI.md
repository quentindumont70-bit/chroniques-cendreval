# Brawls, M1 en relief : passation

`play.html` garde le moteur, les règles, la sauvegarde `outbinched.sentier.v1` et les missions M2 à M4. Ce dossier remplace seulement le dessin, l'habillage et le son du **M1, Le Sentier**. Scripts classiques, sans compilation ni dépendance.

| Fichier | Rôle |
|---|---|
| `moteur3d.js` | rendu WebGL2 (formes instanciées, ombres, eau, contours) |
| `sculptures.js` | les onze miniatures sculptées du M1 : un maillage par personnage, en géométrie originale |
| `totems.js` | les deux Totems sculptés, trois états chacun ; absent, ou si `moteur3d.js` (capacité `M1_3D.totems`) ou `sculptures.js` (`Argile`) datent d'avant, les anciens Totems en blocs et leur ellipse reviennent |
| `figurines.js` | gestes et ossature ; anciennes silhouettes pour les héros pas encore sculptés |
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
| étoile, étoile à rayons | `hit`, `base` au corps à corps (en relief, un tir ordinaire a son propre impact, voir « Les tirs ») ; rayons dès 28 dégâts, ou sur tout coup critique (`CRIT`), en relief comme en 2D |
| croix verte et « +n » contre la jauge de l'allié, trait vert depuis qui soigne | `heal` ; n = PV vraiment rendus |
| écu bleu, écu brisé | `GARDE`, ou `guardHP` qui baisse ; brisé quand il tombe à zéro |
| écu doré | `PARADE`, puis tant que `riposte` est prête |
| pastille « ! » orange, à gauche de la jauge de qui provoque | `DÉFI` tant que `taunt` court ; sur un coup annoncé, seulement si la cible provocatrice n'est pas celle que le classement du moteur aurait prise sans provocation (`M1_UI.detourne`) |
| losange violet | `seal`, et gardiens vivants tant que le Totem est scellé |

- **Soutiens** : en M1, `tick` transmet à `heal` les PV rendus, pas le soin maximal (M2 à M4 gardent l'ancien montant). Croix et chiffre se posent sur la première place libre autour de la jauge du bénéficiaire, après toutes les jauges : ils ne désignent jamais un voisin. Deux soins du même instant s'additionnent, un plus récent remplace l'ancien. Le trait part du bâton et rejoint l'allié (0,5 s), entier et fixe en effets légers. En 2D, tout suit la figurine dessinée (`places`), même écartée d'une mêlée. Ranulf possédé garde la croix et le chiffre sur lui, faute de jauge flottante. L'aura de Fenwick n'a pas d'événement dans le moteur : rien ne l'annonce.
- **Effets légers** : `M1_UI.leger` lit le confort du cockpit (`outbinched-cockpit-confort-v1`, jamais écrit) ou les mouvements réduits du système. L'image ne tremble plus, trois fois moins d'étincelles, éclats et pulsations adoucis. Plus d'embruns animés au pied des chutes.
- **Effets légers, repli 2D du M1** (relu chaque seconde) : 3 particules au lieu de 9 pour `hit`, `base` et `death`, 3 traits au lieu de 8 pour `deploy` et `spawn`, ni flash blanc ni sursaut de figurine, ni éclair sur un Totem touché, ni secousse. Restent entiers : chiffres, barres, socles, traits d'attaque, cercles de garde et d'esquive, et tous les signes (garde, parade, soin, sceau, provocation, étoiles).

## Les tirs
Vue en relief seulement. Le moteur décide du coup à l'instant même ; le trajet (0,07 à 0,24 s) reste une illustration, de durée inchangée, et le contact affiché, le chiffre et le son de la cible tombent au même moment qu'avant.

- **Une forme par arme** (`TIR`, `VOL`, `vol`, `touche` dans `sentier.js`) : Fizzwick, fiole en cloche puis éclaboussure et verre ; Cinderpocket, boulet sombre à culot de braise, fumée au départ, puis éclatement à pointes ; Marrow, losange violet et trois éclats, puis deux cercles ; Willow, trois feuilles vrillées, puis corolle ; Maribel quand elle attaque, rayon d'or, puis croix. Jamais de vert clair ni de croix pleine pour un dégât de Maribel : c'est le langage du soin. Les recrues ont aussi la leur (flèche, lame, onde sonore…). **Aucun archer dans le M1** : la flèche ne sert qu'à Yuna.
- **Impact** : posé devant la cible, face à la caméra, 0,3 s. Il remplace l'étoile blanche, sauf coup critique ou 28 dégâts et plus, où l'étoile à rayons reste. L'éclair blanc de la figurine touchée par un tir passe de 1 à 0,6, sinon il cachait l'impact.
- **Zone** : un anneau, seulement si l'unité a `splash` et vise une figurine. Son rayon est celui du moteur (38, converti sur la voie). Rien sur un Totem, qui n'a pas de zone. Une seconde figurine prise dans le même tir reçoit son impact au même instant, sans second projectile.
- **Épines** (emblème) : un tireur frappé qui renvoie des dégâts ne lance rien ; l'étoile seule s'affiche.
- **Effets légers** : mêmes formes, sans rotation, moins de gouttes et d'éclats, anneau posé d'emblée à sa taille.
- **Repli 2D** : inchangé, trait commun.

## Le volume du cockpit
Dans le cockpit, `play.html` envoie `outbinched:pret` et reçoit `contexte.volume` (0 si la cabine est muette). Ce nombre multiplie la sortie du M1 : un gain après le compresseur de `son.js` (`cabine`), et un gain après chaque note du repli 2D. 100 % = le niveau d'origine, 70 % (réglage de départ de la cabine) = 0,7 fois ce niveau. En accès direct, 1. Le bouton son de Brawls garde la priorité. Les notes, la musique, M2 à M4 et les clics hors bataille ne changent pas.

## Les bruitages
Un fait du moteur, un son. Aucune musique, aucun niveau de volume ni réglage n'en dépend.
- **En relief** (`FX` dans `son.js`, choix dans `impact` de `sentier.js`) : `coup` et `tir` portent au-dessus de la musique dans la bande d'un téléphone. Ranulf possédé qui encaisse joue `recu`, sourd et descendant ; un coup gardé joue `garde` seul ; une parade joue `parade` seule. `riposte` ne sonne que si la frappe renforcée touche, jamais dans le vide.
- **Chute d'un Totem** : `ruine` au premier instant de `V.fin`, puis trois `debris` au plus, aux contacts au sol calculés par `totems.js`. Effets légers : pas de chocs calculés, donc `ruine` seule.
- **Sans WebGL** (`notesM1` dans `play.html`) : une note par fait, même niveau. Garde, esquive, relais pris, relais perdu, provocation et coup dans le vide partageaient la même note. Une frappe dans le vide est désormais muette, comme en relief.
- Mesurer avant de retoucher : `coup` est le son le plus fréquent, un pic plus haut fatigue vite.

## Les Totems
Vue seulement : place, rayon au sol (2 unités), hauteur, repère des barres (`6.6`), seuils (66 %, 33 %), tremblement, chute et rythme de la lumière sont ceux des anciens Totems.

- **Chez nous** : pierres taillées à facettes, gardien de pierre, aigle à bec d'or, ailes et queue peintes en bleu, heaume, cristal clair. **Chez eux** : pieux cerclés de fer, gueule à crocs, masque rapiécé, peaux rouges, crâne à cornes, braise. Ces motifs prolongent les anciens Totems et les parvis ; les entailles lumineuses sont abstraites, sans sens caché.
- **Trois volumes par camp**, un par état : entier ; étage du haut tombé, une aile ou un pieu brisé, fissures ; premier bloc seul, penché et fendu. Les débris restent sur le socle.
- **Pièces perdues** (`TOMBEES` dans `totems.js`) : au palier où elle se détache, la pièce tombe (0,55 s) et reste au pied du Totem, fendue, lueurs éteintes. Chez nous : heaume à 66 %, puis les deux ailes et le bec à 33 %. Chez eux : crâne à cornes à 66 %, puis masque et pieux à 33 %. Places hors de l'arrivée de la Chaussée ; rien ne change pour les coups ni les déplacements. Changer une pose : `haut`, `cap`, `au`, puis `contrat.test.mjs`. En effets légers, la pièce est posée d'emblée.
- **Même tracé que les figurines** : un maillage, quelques os (socle, corps, deux ailes, cœur, trois éclats). Matière 6 = pierre et bois taillés. `uTotem` porte l'éclat du cœur, et vaut 0 pour toute figurine.
- **Effets légers** : lumière fixe, ailes immobiles, cœur sans va-et-vient, orbite lente.

## Le Totem en possession
La caméra ne bouge pas. Quand un Totem passe entre la caméra et Ranulf (`efface` dans `sentier.js`, `uEfface` dans `moteur3d.js`), tout son corps se retire d'une coupe nette, du cristal au socle, en un quart de seconde, et son socle s'aligne au ras de la voie. Ne pas revenir à un effacement tiré au hasard : le contour noir cerclait chaque éclat et le dos de Ranulf partait en miettes à l'entrée en possession. Il revient dès que Ranulf s'éloigne. Les pièces tombées se retirent avec lui. Plus de morceau coupé qui flotte. Ombre, PV et règles restent ; signes, étincelles, arcs de frappe et figurines ne sont jamais coupés. Sans `M1_TOTEM` (fichier absent, ou cache mélangé), l'ancienne fenêtre en ellipse (`fenetre`, `uVoile`, `lot.marque = 4`) s'applique toujours aux anciens Totems.

## Jauges des Totems et fin de partie
- **Jauge** : posée au-dessus du cristal. Si la place manque (portrait, zoom, objectifs en haut à gauche), elle passe à côté du Totem, reliée par un trait de sa couleur. Totem hors champ : pas de jauge collée au bord, le bandeau du haut donne déjà les deux. Les barres d'unités et les noms de voie s'en écartent.
- **Fin** : plan haut et fixe sur le Totem tombé (`viser`), direct en effets légers, bilan à 2,1 s au lieu de 1,75. Les figurines qui couvriraient les morceaux se retirent en entier, socle compris, en 0,6 s (`trameFin`) ; les autres restent pleines. Le moteur n'en sait rien.
- **Destruction** (`totems.js`, « la fin ») : le corps critique est découpé là où il est, en 17 morceaux au plus, sans retoucher les sculptures. Chez nous : visage, couronne, heaume, ailes, bec, cristal. Chez eux : gueule, masque, crâne, cornes, pieux, cercles de fer, braise. Les pièces déjà perdues partent de l'endroit exact où elles gisaient ; après un coup fatal avant leur chute, de leur place d'origine. Plus rien ne grandit ni ne surgit : les quatre pierres du cœur sont à leur taille dès le départ.
- **Trajets** : calculés une fois au chargement, toujours les mêmes (gravité, un ou deux rebonds, assise la plus basse sur le socle ou le sol réel), immobiles avant le bilan. Changer une place : `SCENES`, puis `contrat.test.mjs`. Les morceaux ne se heurtent pas entre eux : leurs places sont choisies pour ne pas se recouvrir.
- **Effets légers** : ni élan, ni rebond, ni étincelles, une seule bouffée de poussière, et exactement les mêmes places à la fin.
- **Cache** : `sentier.js` plus ancien : ancienne chute. `totems.js` absent ou d'avant la destruction : ancienne chute et anciennes gerbes. `totems.js` de la PR 642 : ses morceaux sortent encore du corps.

## Les figurines
Vue seulement : gestes, instants de contact, tailles et vitesses viennent toujours du moteur.

- **Sculptées** : Ranulf, Gorlok, Bramm, Kevin, Fizzwick, Cinderpocket, Maribel, Willow, Marrow, Maraudeur et Brute, puis les deux premières recrues, MC Ossuar et Fenwick. Costumes et accessoires suivent les fiches visuelles déjà écrites du projet. Les autres héros à débloquer gardent l'ancienne silhouette en blocs, portrait compris.
- **Un personnage = un maillage**, 18 os, un seul tracé par passe. Les coudes, genoux, capes et pagnes se plient (`lisse`) ; les pièces dures restent rigides. Matières : peau, tissu, métal à facettes, étoffe de camp, liseré.
- **Mêmes gestes** (hors duel en possession) : `ossature()` reprend `poseGeste`. L'arme a la même direction que sur l'ancienne figurine à chaque instant. Seule exception, voulue : sur `cri`, Fenwick porte son cor aux lèvres (`sonner`), au même instant de contact ; l'ancien pavillon finissait contre son visage.
- **Deux finesses** : `modele(id, D, loin)`. De près et en portrait, 2 900 à 4 600 triangles (environ 5 700 pour Ossuar et Fenwick). En vue tactique, environ moitié moins, petits détails retirés, tête et arme grossies de 20 %, couleurs un peu relevées. L'os d'Ossuar y est au contraire assombri : clair, il se perdait sur la Chaussée.
- **Maraudeur et Brute** : lisibles d'en haut, à leur vraie taille (40 à 70 px). Casque du Maraudeur relevé de 0,3 rad, sinon son bord cache le regard ; cuir presque noir barré d'un baudrier rouge, fer chaud. Plaques, sangles et bottes de la Brute en fer brun : l'ancien gris reflétait le ciel et prenait le bleu de nos armures. Yeux, crocs et pointes grossis en vue tactique seulement. Même gabarit, même arme, mêmes instants. Ne pas leur rendre de fourrure claire (Gorlok) ni d'armure bleutée (alliés).
- **Portraits des cartes** : même maillage que la bataille, sans étoffe de camp.
- **Bandeau du repli 2D** (`#fight.plat`, M1 seulement, styles dans `play.html`) : `M1_UI.front` et `M1_UI.maj` servent aussi sans relief (voies, prochaine arrivée à 10 s ou moins, coût, manque). Rangée sous le terrain en portrait, à côté des cartes dès 700 px de large ou en paysage. Chiffres en Alegreya Sans : la police pixel confond 2, 3, 5 et 8. En 2D, la pause affiche les objectifs ★ et, si une carte est sélectionnée, sa fiche détaillée. En relief, ces informations apparaissent directement sur le terrain.
- **Repli 2D** : sprites inchangés. `sprite()` sert aussi à M2, M3, M4 et à l'écran-titre, le modifier aurait débordé du M1.
- **Pièges** : dans `tour`, `q` est l'arrondi de la section et `e` la lumière émise. Les faces arrière ne sont pas dessinées : garder l'ordre des sommets, ou passer par les fabriques d'`Argile`.

## Le duel en possession
Vue seulement. Quand Ranulf est contrôlé, lui et l'ennemi qui le vise quittent les gestes communs pour des poses choisies d'après l'état du moteur (`poseVoulue` dans `sentier.js`, `DUEL` dans `figurines.js`). Hors contrôle, rien ne change.

| État ou fait du moteur | Ce qu'on voit |
|---|---|
| `wind` d'un ennemi qui vise Ranulf | l'arme monte, est au plus haut quand la parade s'ouvre (0,24 s), puis tombe et touche à `wind = 0` |
| coup porté ou esquivé | l'ennemi finit son geste : hache emportée (0,5 s), massue au sol puis relevée (0,75 s) |
| `block` | écu dressé devant, épée basse en arrière, appuis ouverts |
| `GARDE` | l'écu rentre, le corps recule et plie ; éclair blanc réduit au quart |
| `PARADE` | l'écu balaie vers le dehors ; l'ennemi est ouvert, bras jetés, puis s'affaisse jusqu'à la fin de `stun` |
| `riposte` prête | épée armée à l'épaule |
| `swing` avec `intent.dmg` de riposte | fente et estoc, pointe tendue à 0,14 s |
| coup encaissé sans garde | buste rejeté, bras ouverts ; s'efface dès que le joueur garde ou frappe |

- **Un vecteur par pose**, des pistes datées (`PISTES`, `ARMER`), un fondu de 0,03 à 0,12 s entre deux états. L'armement n'a pas d'horloge : il lit `wind / total`.
- **Image figée** : `gel` arrête les pistes pendant le temps d'arrêt d'une parade, comme le moteur.
- **Parade** : l'éclat naît entre l'écu et l'arme, plus court, 16 étincelles au lieu de 28.
- **Cache** : sans `M1_FIG.duel` (ancien `figurines.js`), gestes et éclat d'origine. L'ancien `sentier.js` ignore les nouvelles poses.
- **Retoucher une pose** : garder les instants, puis `contrat.test.mjs`. L'esquive n'a pas été touchée.

## Le décor
Vue seulement : tracés, distances, relais et passages viennent toujours du moteur, et rien ici ne bloque une figurine.

- **Hiérarchie** : clairière lumineuse, lisière assombrie, matin frais côté allié, braise côté Maraudeurs. Ce réglage (`uDecor` dans `moteur3d.js`) ne touche ni les figurines, ni les socles, ni les portraits.
- **Voies** : Crête en sable avec ornières, muret de pierre sèche, garde-corps et cairns ; Chaussée en dalles et bordures taillées, bornes aux couleurs des camps ; Racines en humus moussu, racines qui longent et traversent, champignons en grappes. Le bord est tracé au pixel dans le shader : l'alpha du sol code la voie et la distance à son axe.
- **Eau** : quatre paliers (`SAUTS` dans `sentier.js`), trois chutes, écume au pied et contre les piles. Rouge = distance à l'axe, vert = nappe, alpha = écume.
- **Végétation et roches** : six silhouettes et cinq roches, posées par bosquets. `devant` et `reserves` empêchent de cacher une voie, les ruines, la source ou les sanctuaires.
- **Camps** : parvis dallé autour de chaque Totem, pierres levées à runes chez nous, défenses et pieux chez les Maraudeurs.
- **Budget** : en vue tactique, le décor est gardé en mémoire et ne coûte presque rien. En possession, les formes passent avant le sol et les brindilles lointaines ne sont pas envoyées.
- **Repli 2D** : `terrain()` dans `play.html` reprend les mêmes idées. Cette image ne sert qu'au M1.

## Choix ouverts, non tranchés ici
- **Synergies** : la table du jeu est vide. Les cartes affichent les seuls effets que le moteur applique (zone, poison, soin, provocation, critique…).
- **Rejeu** : +8 XP et aucun ◆ après les premières primes ; talents et reliques absents du combat M1.

## Vérifié et non vérifié
Chromium, rendu logiciel, 1280×720, 390×844, 844×390 et 667×375 : victoire, défaite, rejeu, reprise, clavier, doigt, glisser-déposer, garde maintenue, perte de WebGL, M2 à M4. Pas essayé sur un vrai iPhone, sous Safari, sur une vraie carte graphique, ni écouté.
