# Tournée · Passation par lien (lecture seule)

Branche : `claude/tournee-lien-autoporteur`, base `dot/tournee-passation-jour-unique` (fcda365).
Statut : prêt à relire, **non déployé** (aucun push sur main).

## Geste titulaire

Remplas → choisir le remplacement (1 à 7 jours) → **Lien invité · lecture seule** →
photos d'entrée facultatives → **Créer le lien** → **Copier le lien** ou **Partager…**
(WhatsApp). **Voir comme l'invitée** ouvre l'aperçu dans un nouvel onglet.

## Ce que voit l'invitée

La vraie `tournee-complete.html`, démarrée en mode invitée :

- uniquement les jours de la période (les autres jours affichent la période) ;
- uniquement les fiches des patients prévus ces jours-là, complètes : accès, codes,
  soins, ardoise, notes, rendez-vous, historique de la fiche, ordonnances liées ;
- bandeau « Lecture seule · … · valable jusqu'au … » ; Remplas, Pense-bête,
  journal des absences, sauvegarde et retour au cockpit masqués ;
- les cases cochées restent en mémoire : rien n'est chiffré, écrit ni envoyé,
  aucun effet sur la facturation (`fac_*` n'est jamais transmis).

## Comment ça marche

`big-cthu-beta/tournee-passation-link.js` :

1. `pickState` garde une liste blanche de clés du coffre : `tidel_Pl` (filtré),
   `ordos` (filtré par patient), `theme`, `who`, clés par jour de la période
   (`ord_ hx_ abs_ memo_ memod_ dt_ cs_ done_`) et par patient concerné
   (`pn_ ard_ rdv_ fh_ nais_ tk_`). Tout le reste est exclu (`fac_`, `pb`,
   `notes_gen`, `remps`, autres jours, autres patients…).
2. Le paquet est compressé (deflate) puis chiffré AES-GCM 256 avec une clé
   aléatoire par lien. Lien : `…/tournee-complete.html#t2.<clé>.<données>`.
   Le fragment après `#` n'est jamais envoyé à GitHub Pages.
3. À l'ouverture, le paquet est revalidé (mêmes règles de liste blanche,
   jours, expiration) et **chaque texte est neutralisé** (`cleanText`) : seules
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

## Plus tard : base en ligne

Direct après envoi, révocation, retour des cases ou des notes : il faudra un
relais. Le code de `src/tournee/` (relais chiffré, D1/SQLite) reste la base de
départ, mais demande un hébergement de données de santé (HDS) à arbitrer.

## Vérifications

- `node --test tests/tournee-passation-link.test.mjs tests/tournee-guest-preview.test.mjs`
- `tests/tournee-passation-browser.cjs` : titulaire Chrome, invitée Firefox,
  données fictives (bon jour, autres jours et fiches refusés, lien altéré,
  expiration, écran de secours, coffre du titulaire inchangé après l'aperçu).
- `npm run test:big-cthu` : 35 échecs déjà présents sur la branche de base,
  identiques avant/après ce correctif.
