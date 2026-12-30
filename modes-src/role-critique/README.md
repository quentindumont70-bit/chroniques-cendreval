# Rôle Critique, aventures I, II, III, IV et VII (30/12/2026)

Source de référence. Elle repart de la source originale commentée du 28/12 (retrouvée le 30/12) et y ajoute le MJ Libre dans les trois lieux de Mireval, l'écran sans WebGL 2, et les aventures II et III. Cinq aventures, quinze issues consignables (A4 : deux choix restent volontairement sans suite écrite).

`role-critique.html` : un seul fichier, hors ligne, WebGL 2. Aventures I (enquête), II (course), III (intrigue, aucun combat), IV (exploration, choix) et VII (combat tactique au tour par tour), trois issues chacune. En I, II et III, la troisième issue n'est jamais annoncée : un repère muet sur la maquette, qui s'éclaire après quatorze secondes d'hésitation.

Commandes : clic ou Espace pour avancer, 1 à 4 pour les cartes, V change de vue, molette pour zoomer (vue de dessus), glisser pour regarder, M son, J journal.

## La tablée
Après le choix du héros, « Qui vous accompagne ? » : quatre compagnons parmi les six autres, dans les deux aventures. La dernière tablée est gardée. Quand Ranulf, Kestrel ou Isolde prend la place d'un habitué, ce sont ses propres répliques, ses votes et ses pouvoirs. Celui qui s'assoit à la place de Grimjaw hérite de la fiole pleine et porte le nom sous la tente, avec sa propre histoire.
- Tout est dans `tablee.js`. Pour ajouter un héros : `COMPAGNONS`, `GOUT`, `LINES`, `VOTES`. `node test/repliques.mjs` signale chaque réplique manquante.
- À valider : les répliques des remplaçants, dont les trois aveux de la fiole.

## Le meneur : Conteur ou Libre
Dans les Réglages, le joueur choisit. Conteur : les cartes, partout. Libre (essai, les trois lieux de l'acte I de l'aventure I : auberge, forge, ruelles) : il écrit ce qu'il veut, un modèle local lit l'intention puis raconte. Même histoire, mêmes dés, même sauvegarde. Tout est dans `libre.js`, l'installation et le bilan dans `pack-mj-libre/LISEZ-MOI.md`. Tests avec le moteur lancé : `node test/intentions.mjs`, `node test/libre.mjs 8177 kestrel`, `node test/libre-jeu.cjs 1280 720 dossier`.
- À valider : deux indices inventés pour cette scène, la clé usée par votre pouce et le tonneau qui goutte encore.

## Aventure II, « La grande course de Madame Fulmine »
Écrite dans `course.js`, décors dans `fonderie.js`. Fins : `seule`, `force`, `score` (la trappe de la n°7). Une ardoise d'élégance de 1 à 10 suit toute la partie, et la commissaire la lit à la fin.
- Recasting : la table du texte (Fizzwick, Yuna, Tumba) devient la tablée du joueur. Fizzwick reste un personnage de Verrou.
- Inventés, à valider : la commissaire Rivette, la Baronne Piston, le prénom d'Anselme, l'article deux, les deux tasses, l'apprenti sur la piste et donc le frein que Fulmine a retiré de toutes ses machines.

## Aventure III, « Les sept voix du Conclave »
Écrite dans `conclave.js`, décors dans `fleche.js`. Fins : `exil`, `contre` (débat, puis il faut désigner une voix), `vacant` (le mur de la huitième place). La coupable et la fleur suivent la fiche des Six Voix.
- Isolde est l'accusée : textes et votes changent si elle est jouée ou présente à la table.
- Inventés, à valider : onze heures moins le quart, la petite cuillère, la couverture, la promesse d'Isolde à sa grand-mère, l'invocation sauvée par Théodane.
- Le lien entre le sort d'archivage et la crypte de l'aventure I n'est jamais dit dans le jeu. C'est voulu.

## Aventure IV, « Le Phare des Terres Sèches »
Graphe de 17 scènes, texte, répliques, choix et règles du prototype A4 existant, tiré de `Aethelgard_Role_Critique_Aventures_4_a_6.md` (provenance SHA256 attestée dans la source A4). `phare-data.js` reprend le graphe exact et le D20 brut sans modificateur : les succès/échecs donnent le texte d'origine, pas un trajet inventé. Les trois décisions de fin sont consignées ; les deux issues dont la suite n'a pas été écrite restent ouvertes. Les voix de Kestrel, Ruumba et Grindlewick sont citées par Verrou, sans inventer des portraits ni modifier la tablée choisie.

- `phare.js` joue le même graphe dans le vrai directeur de la table, `phare-scenes.js` fournit quatre maquettes originales. `phare-pixel.js` / `phare-fallback.js` permettent de jouer **A4 uniquement** sans WebGL2 dans un lecteur Canvas2D, avec les mêmes choix et jets, sans simuler la caméra GPU des autres aventures.
- `phare-session.js` ajoute uniquement `v4`, `r4` et les identifiants d'issues IV à la clé Rôle Critique existante. Les autres aventures, le héros, la tablée et les réglages sont conservés. Une sauvegarde illisible n'est pas écrasée ; le lecteur CPU peut rester en mémoire. Reprise au nœud réel, rejeu depuis le choix de l'acte III, issues distinctes sans doublon. Aucune découverte ou récompense externe ajoutée.
- Tests : `npm ci --ignore-scripts --no-audit --no-fund`, `node --test test/phare.test.mjs`, `node test/repliques.mjs`, `node build.mjs`. Le build non minifié est recopié dans `public/outbinched/modes/role-critique/index.html` avec le meta robots noindex, conformément au chemin existant. Tests locaux : graphe exact, trois issues, D20, checkpoints, directeur de table avec présentation simulée, géométries Three.js réelles. Chrome réel sans WebGL2 : route cockpit -> lecteur A4, trois issues, reprise après rechargement, rejeu sans doublon et retour ; parcours complet à 393 px. GPU matériel et iPhone physique restent non qualifiés.

## Le combat (aventure VII)
- Clic sur une case bleue : avancer. Clic sur un ennemi : attaquer, en s'approchant si besoin. Au doigt : toucher une fois pour voir, une seconde pour confirmer.
- 1 à 3 : pouvoirs. E : fin du tour. L : laisser le personnage décider. Échap : annuler. Flèches puis Entrée : jouer sans souris. V : cercle, dessus, siège. Glisser et molette : tourner et zoomer.
- Règles dans `tactics.js`, sans affichage : 91 hexagones, initiative, action, bonus, riposte, tenaille, attaques annoncées, boss en deux phases. `node test/sim.mjs 60 kestrel` simule des combats joués par l'instinct des personnages : 82 à 97 % de victoires avec la tablée par défaut, environ 60 à 100 % selon les 45 tablées possibles. Un joueur qui clique au hasard perd.
- Inventés pour cette tranche, à valider : Hurga Main-Tiède, Tisk le gamin au cor, les répliques, les noms et chiffres des pouvoirs.

## Téléphone
Sur écran tactile, les sculptures sont un peu moins fines. Partout, les figurines et les ombres utilisent une version simplifiée, et les ombres se recalculent une image sur deux (trois sur tactile). En 844 × 390 : village 931 000 triangles par image avant, 254 000 après ; arène 1 226 000 avant, 223 000 après. Si l'appareil rame encore, la définition baisse toute seule. `?qualite=haute` ou `?qualite=legere` force le choix. `node test/perf.cjs 844 390 touch` mesure. Fluidité jamais mesurée sur un vrai téléphone.

## Sources (`source/`)
- `pixel.js` : rendu 3D basse résolution, contours, palette tramée, agrandissement net, halo.
- `sdf.js` : sculpture procédurale des personnages. `cast.js` : héros, mains, expressions.
- `room.js`, `kit.js` : le cabinet. `scenes.js` : maquettes Mireval et crypte, figurines.
- `fx.js` : particules, ondes, foudre, d20. `audio.js` : musique et effets synthétisés.
- `libre.js` : le moteur du MJ Libre. `lieux.js` : ce que contient chaque lieu (indices, ratés, voix de l'hôte), pour en ajouter un sans toucher au moteur.
- `story.js` : le récit et les gestes de Verrou. `ui.js`, `main.js`, `style.css` : interface.
- `tactics.js` : règles. `battle.js` : combat à l'écran. `arena.js` : l'arène. `orcs.js` : Blood & Iron et figurines armées. `tournoi.js` : récit de l'aventure VII. `director.js` : mise en scène commune.
- `troupe.js` : figurines qui entrent, marchent et parlent (II et III). `gens.js` : les dix personnages de II et III. `lignes.js` : répliques et votes des remplaçants pour II et III.
- Aucun asset externe : three.js 0.170, polices Jersey 20 et Jacquard 24 (OFL).

Construire : `npm install`, puis `node build.mjs`. Tests : `node test/run.cjs fast brise|laisse|nego [jet forcé]`, `node test/tournoi.cjs kestrel auto|clics gauche|vorgar|vite`, `node test/aventure.cjs '{"av":"III","voie":["vacant"]}'` (II et III, `ph:1` pour des photos), `node test/menu2.cjs` (quitter, reprendre, rejouer), `node test/cockpit.cjs dist/role-critique.html` (Playwright).
Sauvegarde locale : clé `outbinched-role-critique` (acte, héros, tablée, fins). Elle ne touche pas aux clés `cendreval-*`.

## Intégration au cockpit
La table suit le contrat de `BRANCHER-UN-MODE.md` : elle envoie `pret`, applique le volume et les mouvements réduits, s'arrête sur `pause`, et propose « Remonter » à la fin. Dans l'atelier, les options Aventure 2, 3 et 7 ouvrent directement l'aventure ; la table reconnaît aussi l’option 4 lorsqu’elle est fournie par le cockpit.
Une aventure de plus = une fonction comme `course(S, A, ui, opt)`, ses maquettes, une entrée dans `AV` et trois dans `ENDS` (`main.js`), et ses répliques de remplaçants.

## Aventure V, « La Dernière Tournée du Tonneau Percé »

15 scènes, trois décisions finales du prototype original (source IV–VI SHA256 2460c1d1a8386daf63f2861249e21f95f42f166760d261c2e30f7a35e63e1feb ; graphe SHA256 ddba617574235753c8756cc29d7cbdceb47413dfb7ebce93c2f4bb1c2e85275d). Jet D20 brut avec résultat source, pas de bonus ajouté. Reprise propre à V, journal des jets, rejeu au début du troisième acte; aucune issue écrite au-delà de celles du texte. Quatre nouveaux motifs de décor (auberge, comptoir, souvenirs, médiation) sans nouveau personnage. Repli CPU Canvas2D sur le même graphe si WebGL2 absent. Test : `node --test test/tonneau.test.mjs`.

## Aventure VI, « La Mallette Ouverte »

14 scènes du prototype original (source IV–VI SHA256 2460c1d1a8386daf63f2861249e21f95f42f166760d261c2e30f7a35e63e1feb ; graphe SHA256 01a8fc839d496ce04ec373d9d3a80258b698162ad3bb0525486c04622b80a8d3). Trois réponses explicitement non engageantes, un seul épilogue commun. D20 brut source; reprise et rejeu act IV (`v6/r6`), réponse dédupliquée séparément de l'unique marqueur d'épilogue. Quatre nouveaux motifs de décor; aucun nouveau personnage ni import du roster/portrait de la version privée. Le contexte du prototype est limité à ses quatre ID fictionnels par défaut, sans importer son ancien sélecteur privé; la table publique conserve son propre choix de personnages déjà disponible. Repli CPU Canvas2D sur le même graphe si WebGL2 absent. Test : `node --test test/mallette.test.mjs`.

## Aventure VIII, « La Pièce sans Fin »

20 scènes du prototype original (source VII–X SHA256 c3a09b314ff62ca2e03075ab6c9a29c21268914a15fa8f661ccb407c8afbeaab ; graphe SHA256 1be75445f9f6442e93e6101a1ed756b12a31a187fde3bcb02c0b929a104d23f2). D20 brut avec la bifurcation conditionnelle exacte de la source, trois issues canoniques et un arrêt de maquette explicitement non canonique (jamais compté comme une fin, jamais de récompense). Reprise et rejeu isolés v8/r8 à l'acte III. Quatre nouveaux motifs de décor originaux (théâtre, coulisses, répétition, scène), repli Canvas2D sur le même graphe si WebGL2 absent. Test : `node --test test/piece.test.mjs`.
