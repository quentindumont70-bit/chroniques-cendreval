# Tournée · Passation par lien (lecture seule)

Branche : `claude/tournee-lien-autoporteur`, base `dot/tournee-passation-jour-unique` (fcda365).
Statut : prêt à relire, **non déployé** (aucun push sur main).

## Geste titulaire

Remplas → choisir le remplacement (1 à 7 jours) → **Lien invité · lecture seule** →
photos d'entrée facultatives → **Créer le lien** → **Copier le lien** ou **Partager…**
(WhatsApp). **Voir comme l'invitée** ouvre l'aperçu dans un nouvel onglet.

Pas de code ni de compte : l'invitée ouvre le lien, la tournée s'affiche (choix du
titulaire, 12 décembre 2026). Qui a le lien voit cette tranche jusqu'à l'expiration :
on l'envoie à la remplaçante seule, pas dans un groupe.

## Ce que voit l'invitée

La vraie `tournee-complete.html`, démarrée en mode invitée, avec **le strict nécessaire** :

- les passages des jours de la période, et seulement eux ;
- par patient : nom, horaire (y compris l'horaire modifié du jour), adresse
  (bouton Itinéraire), étage, accès / codes, soins du jour, photo d'entrée choisie ;
- **jamais** : téléphone, date de naissance, dossier (médecin, allergies,
  antécédents), traitements, hospitalisations, rendez-vous, ardoise, facturation,
  pense-bêtes / mémos, transmissions générales ;
- **par défaut, ni historique ni ordonnances**. Deux cases facultatives, décochées :
  « ordonnances en cours de ces patients » et « historique de suivi de la période »
  (passages faits, constantes, absences, notes de fiche, modifications de fiche) ;
- une fiche réduite, sans aucun champ modifiable ; bandeau « Lecture seule · … ·
  valable jusqu'au … » ; Remplas, Pense-bête, Transmissions, Ordos, ajout de passage,
  post-it et assistant masqués ;
- les cases de progression restent en mémoire : rien n'est chiffré, écrit ni
  envoyé, aucun effet sur la facturation.

## Comment ça marche

`big-cthu-beta/tournee-passation-link.js` :

1. `pickState` garde une liste blanche de clés du coffre : par défaut seulement
   `ord_` et `hx_` des jours de la période ; avec l'option historique, aussi
   `done_ dt_ cs_ abs_` (jours) et `pn_ fh_` (patients concernés). `pickPatient`
   réduit chaque fiche à `id n a h etage acces soins` (+ `sj`, soins jour par jour
   si un cycle les fait varier). `tidel_ordos` vaut `[]` sauf option cochée.
2. Le paquet est compressé (deflate) puis chiffré AES-GCM 256 avec une clé
   aléatoire par lien. Lien : `…/tournee-complete.html#t3.<clé>.<données>`.
   Le fragment après `#` n'est jamais envoyé à GitHub Pages.
3. À l'ouverture, le paquet est revalidé (mêmes règles de liste blanche,
   jours, expiration ; tout champ de fiche non prévu est ignoré) et **chaque texte est neutralisé** (`cleanText`) : seules
   `<br> <b> <i> <u> <strong> <em> <span class="code">` survivent ; chevrons,
   guillemets, apostrophes et `&` deviennent des signes typographiques. Un lien
   fabriqué par un tiers ne peut donc pas exécuter de code sur l'origine où vit
   le coffre du titulaire.
4. Planning : la liste exacte des passages de chaque jour est calculée chez le
   titulaire (`on`), l'invitée n'exécute aucune règle de cycle.
5. Photos : réduites par paliers (560 px → 210 px) jusqu'à tenir sous
   60 000 caractères.

## Limites assumées

- Pas de révocation : le lien expire le lendemain du dernier jour à midi
  (contrôle à l'affichage). Le message WhatsApp, lui, reste dans la conversation.
- Instantané : une modification faite après l'envoi demande un nouveau lien.
- Taille : 60 000 caractères maximum (quelques photos). Comportement de WhatsApp
  au-delà de 4 096 caractères non vérifié sur un vrai téléphone : écran de
  secours « colle le message » prévu si le lien arrive coupé.
- Un lien sans le fragment (coupé avant `#`) ouvre une Tournée vide.
- Les anciens liens `t2` (version précédente, jamais déployée) sont refusés.
- Les cases cochées par l'invitée ne survivent pas à un rechargement de l'onglet.

## Plus tard : base en ligne

Direct après envoi, révocation, retour des cases ou des notes : il faudra un
relais. Le code de `src/tournee/` (relais chiffré, D1/SQLite) reste la base de
départ, mais demande un hébergement de données de santé (HDS) à arbitrer.

## Vérifications

- `node --test tests/tournee-passation-link.test.mjs tests/tournee-guest-preview.test.mjs`
- `tests/tournee-passation-browser.cjs` : titulaire Chrome, invitée Firefox
  (ou `GUEST_ENGINE=webkit` : moteur Safari, profil iPhone 13),
  données fictives piégées de canaris `SECRET-*` (aucun dans le lien ; bon jour, autres jours et fiches refusés, lien altéré,
  expiration, écran de secours, coffre du titulaire inchangé après l'aperçu).
- `npm run test:big-cthu` : 35 échecs déjà présents sur la branche de base,
  identiques avant/après ce correctif.
