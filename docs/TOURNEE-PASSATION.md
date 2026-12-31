# Tournée · Passation par lien (lecture seule)

Branche : `claude/tournee-lien-autoporteur`, base `dot/tournee-passation-jour-unique` (fcda365).
Statut : prêt à relire, **non déployé** (aucun push sur main).

## Geste titulaire

Remplas → créer le remplacement (dates, prénom) comme avant → **🔗 Générer un lien
remplaçant** : le lien est prêt tout de suite → **Copier le lien** ou **Partager…**
(WhatsApp). **Voir comme le remplaçant** ouvre l'aperçu. Facultatif : « ＋ Ajouter des
photos » (clés, accès…) : plusieurs photos par patient (12 max), choisies dans la galerie, le lien se recrée tout seul. Période de 1 à 14 jours.

Pas de code ni de compte : le remplaçant ouvre le lien, la tournée s'affiche (choix du
titulaire, 12 décembre 2026). Qui a le lien voit cette tranche jusqu'à l'expiration :
on l'envoie au remplaçant seul, pas dans un groupe.

## Ce que voit le remplaçant

La vraie `tournee-complete.html`, en lecture seule (demande du 12 décembre :
« toutes les infos possibles et utiles ») :

- les passages des jours de la période, et seulement eux ;
- les fiches complètes des patients de ces jours : adresse, étage, accès et codes,
  soins du jour, alerte, téléphones et contact, médecin, allergies, antécédents,
  habitudes, traitements, pilulier, laboratoire, hospitalisations, rappels,
  date de naissance, notes de transmission, rendez-vous, ordonnances en cours,
  pense-bêtes liés à ces patients, photos choisies par le titulaire (plusieurs par patient) ;
- **jamais** : cotation, ardoise et facturation, journal des modifications de fiche,
  pense-bêtes perso, transmissions générales, autres jours, autres patients ;
- aucun champ modifiable ni bouton d'édition ; Remplas, Pense-bête, Transmissions,
  Ordos, ajout de passage, post-it et assistant masqués ;
- les cases de progression restent en mémoire : rien n'est écrit ni envoyé, aucun
  effet sur la facturation.

## Comment ça marche

`big-cthu-beta/tournee-passation-link.js` :

1. `pickState` garde une liste blanche : par jour de la période `ord_ hx_ memo_
   done_ dt_ cs_ abs_` (pense-bêtes filtrés sur les patients concernés), par patient
   concerné `pn_ rdv_ nais_ tk_`. `pickPatient` copie les champs utiles de la fiche
   (liste fermée, sans `cot` ni règles de rythme ; `sj` = soins jour par jour si un
   cycle les fait varier). `tidel_ordos` = ordonnances en cours de ces patients.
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

## Photos : plusieurs par patient (13 décembre 2026)

- La page publiée sur GitHub Pages n'a **pas** accès aux photos rangées dans la version Claude
  (base `base/photos`, absente hors Claude) : les photos du lien sont celles que le titulaire choisit
  dans « ＋ Ajouter des photos ». Le sélecteur accepte plusieurs fichiers d'un coup.
- Format du paquet : `photos` = `{id: [jpeg, …]}` (12 par patient). L'ancien format `{id: jpeg}` reste lu.
- Budget du lien (60 000 caractères) : toutes les photos sont réduites par paliers (560 → 210 px) ;
  si ça ne tient toujours pas, les dernières photos de chaque patient sont retirées et le message
  « N retirée(s) : lien trop long » l'indique. Un lien déjà envoyé ne gagne pas de photos : en recréer un.
- Dans la page ouverte depuis Claude (base de photos disponible), toutes les photos validées du patient
  sont aussi téléchargées puis embarquées ; non testé sur un vrai téléphone.

## Photos gardées sur l'appareil (13 décembre 2026)

Dans la page GitHub Pages, chaque fiche a « 📷 Prendre » et « 🖼 Galerie » : les photos (12 par patient)
sont réduites (1100 px, JPEG), **chiffrées avec la clé du coffre** (AES-GCM, liée au patient et à la photo)
et rangées dans IndexedDB (`bigcthu_tournee_photos_v1`), séparément du coffre JSON qui reste léger.
Module : `big-cthu-beta/tournee-photo-store.js`. Le lien remplaçant les prend **toutes seules** :
rien à rechoisir. Suppression photo par photo dans « Photos de cet appareil ».

Limites connues :
- les photos ne sont **pas** dans l'export/sauvegarde JSON du coffre (elles restent sur l'appareil) ;
- si le coffre est recréé avec une autre clé, les anciennes photos deviennent illisibles (ignorées, pas effacées) ;
- vider les données du site efface aussi les photos ;
- la version ouverte depuis Claude garde son propre système de photos, inchangé.

## Travailler à deux

Le lien de passation reste une copie à sens unique. Pour deux téléphones qui se mettent à jour, voir `TOURNEE-PARTAGE.md`.

Pour des mises à jour successives en lecture seule, voir `TOURNEE-LECTURE.md`.

## PDF remplaçant : immersion lac (cache v414)

Le thème zen optionnel reprend une photographie originale réaliste lac/forêt et une peau éditoriale contemporaine : fond immersif, surface ivoire opaque, cadres organiques variés, accent d’alerte, navigation allégée et cinq polices incorporées (SIL OFL 1.1 ; licences dans `tournee-passation-zen-assets.mjs`). Le prénom existant de la personne de remplacement personnalise le mot manuscrit, avec formule générique si vide. Les fiches courtes ont un en-tête plus immersif ; les jours multiples et fiches denses conservent une mise en page compacte pour protéger les contenus et la navigation. Aucun CDN, donnée médicale publique ou changement de stockage/synchro/droits. Le mode déco désactivée donne les mêmes octets que V413 à source identique. Le plafond de 25 Mo et les contrôles d’intégrité photo sont conservés ; si le décor fait dépasser le plafond, décocher l’ambiance zen, aucune photo ne sera retirée automatiquement.

## PDF remplaçant : un paysage par page (cache v419)

Demande de l'utilisateur (30 décembre 2026) : une photo de fond différente selon les pages, cadres travaillés, lierre, fleurs, papillons, sans kitsch. Le dessin vit dans `tournee-passation-zen.mjs`, les images dans `tournee-passation-zen-scenes.mjs` ; `tournee-passation-pdf.mjs` garde les contenus, le périmètre, les liens et les contrôles photo, plus la version sobre (octets inchangés). Douze paysages tournent page après page ; chaque image n'est écrite qu'une fois, et seulement si elle sert. Le papier des cartes alterne toujours d'un patient à l'autre. Dans l'ambiance zen, alertes et allergies ouvrent la fiche, et lieu et étage rejoignent l'adresse. Le décor ne recouvre jamais une photo d'accès. Crédits : `TOURNEE-PDF-ZEN-CREDITS.md`.
