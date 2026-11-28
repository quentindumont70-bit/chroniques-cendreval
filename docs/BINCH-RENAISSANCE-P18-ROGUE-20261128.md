# La Binch Renaissance — Golipette P18 · Les Toits du Silence

28 novembre 2026 · Branche `feature/binch-visual-renaissance-20261118` · PR #234 **DRAFT** · **aucune fusion main, aucune dépense API**

## Contrat graphique : un monde, pas un recoloring

Le cinquième flagship premium est **Mort-vivant + Voleur — Les Toits du Silence** : un voleur cadavérique encapuchonné sur les ardoises mouillées d'une cité gothique, avec brume froide, pleine lune, lanternes et patrouilles à la torche. Peau et cuir sculptés, lettre volée, corbeaux et toitures en pente créent une véritable narration de furtivité urbaine. Le Démoniste de même race garde sa **nécropole mécanique occulte** — on n'a pas changé simplement sa palette.

Le style interface reprend la coupe des toitures, les nervures de l'ardoise, l'étain vieilli, les clous et sceaux de contrebande, ainsi qu'une légère lumière ambrée de lanterne. Les parties fonctionnelles (objectifs, métier, journal, navigation, niveau et XP réel) restent pilotées par leurs données.

## Golipette P18 — dix chantiers, livrés sur la branche

1. **Artwork original :** `public/binch/forsaken-rogue-rooftops-p18.webp`, 1672 × 941, **215 498 octets**, optimisé WebP sans inline/base64 dans la page.
2. **Gravure unique :** `forsaken-rogue-roof-sigil-p18.svg`, original et léger, figurant corbeau, toit, clefs de passe et poignards. Ni pentagramme ni engrenage du Démoniste.
3. **Activation exacte :** `visual-identity-compositor.js` expose `data-binch-rogue-roofs=true` seulement pour `onboarded=true / race=MortVivant / classe=Voleur`; tous les anciens mondes restent indépendants.
4. **Véritable accueil :** `forsaken-rogue-rooftops-p18.css` habille l'écran actif `#binch-adventure-home` plutôt qu'une vitrine isolée ; zone de texte sombre, personnage à droite, portrait et anneau XP conservés.
5. **Architecture des panneaux :** ardoise, gravures de toit et éclairage de lanterne appliqués aux vrais panneaux d'objectifs, routes, navigation, sections et portails, sans modifier leurs gestionnaires.
6. **Deux métiers sans invention :** les signatures décoratives `--br-job-glyph` et `--br-second-glyph` dérivent toujours de la sélection réelle ; exemple de capture de test `Dépeçage / Travail du cuir`, pas d'objets fictifs ajoutés.
7. **Reforge non destructive :** aperçu brouillon `data-binch-rogue-roofs-preview=true` et `data-binch-preview=rogue-roofs` ; aucun commit automatique de profil en regardant le décor.
8. **Mobile et desktop :** variantes ≤760/390 px et iPhone 320/430, avec nom complet, anneau XP et portrait conservés ; ruban d'onglets desktop sur une rangée et défilement pour ne pas enfouir l'artwork.
9. **Chargement / confort :** préchargement exclusif d'un seul WebP si profil exact enregistré, pas pour les autres ; mode léger, reduced motion, forced colors et focus clavier visibles.
10. **Galerie et régressions :** `premium-sanctuaries-review.html?identity=rogue` compare cinq identités premium sans lire la sauvegarde ; `tests/binch-p18-forsaken-rogue-flagship.test.mjs`, tests anciens réajustés, captures de la **vraie application** desktop, iPhone, 320px, reforge, métiers et galerie en GitHub Actions.

### État de validation

La CI liée au HEAD le plus récent doit réussir avant de dire « validée ». Les captures de Chromium ne remplacent ni un vrai Safari iPhone ni une mesure LCP/CLS en réseau mobile. Les personnages de capture sont **entièrement synthétiques et temporaires** ; aucune donnée de jeu personnelle n'est introduite dans Git.

### Fichiers P18

- `public/binch/forsaken-rogue-rooftops-p18.webp`
- `public/binch/forsaken-rogue-roof-sigil-p18.svg`
- `public/binch/forsaken-rogue-rooftops-p18.css`
- `public/binch/visual-identity-compositor.js` — activation et preview non enregistrée
- `public/binch/index.html` — style versionnée, chargement conditionnel
- `public/binch/premium-sanctuaries-review.html` — comparaison cinq sanctuaires
- `tests/helpers/binch-p14-screenshot-fixtures.mjs` — données fictives
- `tests/binch-p18-forsaken-rogue-flagship.test.mjs`
- `tests/binch-{visual-identity-compositor,shaaby-live,forsaken-premium-live,p16-storm-flagship,p17-gnome-mage-flagship}.test.mjs`
- `.github/workflows/verify.yml`

## Golipette P19 — les dix prochains chantiers

1. Regarder les captures P18 côte à côte (320/430/desktop) et retoucher uniquement les chevauchements observés.
2. Valider physiquement Safari iPhone, le dock Faith, la zone de sécurité et l'orientation paysage.
3. Tester le cycle complet reforge : annuler, appliquer, revenir, fermer, ouvrir, recharger et retrouver le focus.
4. Mesurer LCP, CLS et consommation de mémoire depuis un vrai hébergement représentatif du téléphone ; ajuster les budgets d'images si nécessaire.
5. Donner aux métiers une signature de matières plus vivante, sans surcharge réseau ni inventaire fictif.
6. Perfectionner l'accessibilité des six portails sur clavier, tactile et grand texte.
7. Garder les quêtes, talents, GM et synchronisation cohérents avec l'identité, avec contenus réels seulement.
8. Créer **Guerrier Orc — Le Serment de la Falaise**, sixième vrai tableau cinématique et ses matériaux de guerre brute.
9. Préparer **Paladin Humain — La Veille du Premier Serment**, puis **Chasseur Troll — La Canopée du Dernier Pisteur** et **Prêtre Elfe — La Source d'Elune**, tous artistiquement indépendants.
10. Faire la recette bêta de cinq minutes avec le frère et obtenir accord explicite avant fusion.

**Règle constante :** les cinq mondes ne se croisent jamais dans le profil enregistré ; pas de merge automatique, d'achat, ni de duplication de données WoW.
