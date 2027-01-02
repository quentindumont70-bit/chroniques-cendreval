// Parcours réel sur la page publiée : vrais clics, vrai clavier, vrai tactile, vrais modes. Le cockpit ne sait pas qu'il est testé.
// node outils/parcours.cjs [commandes|pc|reprise|carte|ensemble|rotation|chargement|confort|panneaux|atelier|telephone|paysage|pouce|court|horloge|sans3d]   (sans argument : tout, en parallèle)
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert'), { spawn } = require('child_process');
const PUBLIC = path.resolve(__dirname, '../../../public'), CLE = 'outbinched-cockpit-v1', TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const TEMOINS = { 'cendreval-temoin': 'intact', 'outbinched-expedition3d-v1': '{"temoin":1}', 'outbinched-cockpit-render-v1': '[50,180]', 'outbinched-cockpit-volume-v1': '40' };
const S = {};
async function principal() {
  const quoi = process.argv[2];
  if (!quoi) { const r = await Promise.all(Object.keys(S).map((n) => new Promise((ok) => { const p = spawn(process.execPath, [__filename, n], { stdio: 'inherit' }); p.on('exit', ok); }))); process.exit(r.some(Boolean) ? 1 : 0); }
  // Les modes et Brawls viennent de public/ ; le gabarit d'essai et l'accueil sont ceux de cette page.
  const srv = http.createServer((q, r) => { let f = path.join(PUBLIC, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (f.endsWith('/')) f += 'index.html'; if (!f.startsWith(PUBLIC) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok)); const base = `http://127.0.0.1:${srv.address().port}/outbinched/`;
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM, args: quoi === 'sans3d' ? ['--disable-3d-apis'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), err = [];
  const page = async (o, etat, ancre = '') => {
    const c = await b.newContext(o); await c.addInitScript(([e, t]) => { Object.defineProperty(navigator, 'webdriver', { get: () => false }); if (top !== window || sessionStorage.pose) return; sessionStorage.pose = 1; for (const [k, v] of Object.entries(t)) localStorage.setItem(k, v); if (e) localStorage.setItem('outbinched-cockpit-v1', JSON.stringify(e)); }, [etat, TEMOINS]);
    const p = await c.newPage(); p.on('pageerror', (e) => err.push('page : ' + e.message)); p.on('console', (m) => m.type() === 'error' && !/WebGL|Refused|favicon/i.test(m.text()) && err.push(m.text())); await p.goto(base + ancre); return p;
  };
  const lieu = (p, l) => p.waitForFunction((x) => document.body.dataset.lieu === x && !document.querySelector('#interface').classList.contains('efface'), l, { timeout: 40000 });
  const nom = (p, n) => p.waitForFunction((x) => document.querySelector('#nom').textContent === x && !document.querySelector('#fiche').classList.contains('tourne'), n, { timeout: 20000 });
  const sauve = (p) => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), CLE), lancer = async (p, src) => { const f = await p.waitForSelector('#hote:not([hidden]) iframe', { timeout: 40000 }); assert.equal(await f.getAttribute('src'), src); return (await f.contentFrame()); };
  const temoins = async (p) => { for (const [k, v] of Object.entries(TEMOINS)) assert.equal(await p.evaluate((x) => localStorage.getItem(x), k), v, k + ' a bougé'); };
  try { await S[quoi]({ b, page, lieu, nom, sauve, lancer, temoins, base }); assert.deepEqual(err, []); console.log(quoi + ' : ok, aucune erreur console'); } catch (e) { console.error(quoi + ' : ÉCHEC', e); process.exitCode = 1; }
  await b.close(); srv.close(); srv.closeAllConnections();
}
const ETAT = { v: 1, decouverts: ['role-critique', 'fosse', 'donjons', 'accalmie'], visites: { valbrume: 2 }, resultats: { fosse: { titre: 'Victoire', score: 1200 } }, dernier: 'valbrume' }, PETIT = { viewport: { width: 960, height: 540 } };

S.pc = async ({ page, lieu, nom, sauve, lancer, temoins }) => {
  const p = await page(PETIT, ETAT); await lieu(p, 'titre'); assert.equal(await p.textContent('#entrer'), 'Reprendre Valbrume');
  assert.equal(await p.inputValue('#volume-cabine'), '40'); await p.click('#options-cabine'); assert.equal(await p.inputValue('#profil-cabine'), 'eco'); await p.click('#reglages-cabine button:has-text("Fermer")');
  await p.click('#entrer'); const v = await lancer(p, 'modes/valbrume/index.html'); await v.waitForSelector('canvas', { state: 'attached' }); await p.waitForFunction(() => JSON.parse(localStorage.getItem('outbinched-cockpit-v1')).visites.valbrume === 3); await p.click('#remonter'); await lieu(p, 'surface'); assert.equal((await sauve(p)).visites.valbrume, 3);
  // Brawls : depuis son île, vers sa vraie campagne, et retour.
  await p.click('#lieux button:has-text("Brawls")'); await nom(p, 'Brawls'); await p.click('#plonger'); const w = await lancer(p, './brawls/'); await w.waitForFunction(() => document.body.innerText.trim().length > 40); await p.waitForFunction(() => JSON.parse(localStorage.getItem('outbinched-cockpit-v1')).visites.brawls === 1); assert.match(w.url(), /\/outbinched\/brawls\/$/); await p.click('#remonter'); await lieu(p, 'surface'); assert.equal((await sauve(p)).visites.brawls, 1);
  await p.click('#v-cabine'); await lieu(p, 'cabine'); await nom(p, 'Brawls'); await p.click('#apres'); await nom(p, 'Vacarme'); await p.click('#plonger'); await p.waitForSelector('#approche:not([hidden])'); assert.equal(await p.locator('#hote iframe').count(), 0, 'un mode fermé ne se lance pas'); await p.click('#reculer'); await lieu(p, 'cabine');
  await p.click('#v-journal'); await p.click('#carnet .liste button:has-text("La Fosse")'); assert.match(await p.textContent('#carnet .notes'), /Victoire, 1.200 points/); await p.keyboard.press('Escape'); await p.waitForSelector('#carnet', { state: 'hidden' });
  await p.goBack(); await lieu(p, 'surface'); await p.click('#logo'); await lieu(p, 'titre'); assert.equal(await p.textContent('#entrer'), 'Reprendre Brawls', 'le dernier monde joué, pas le dernier regardé');
  await temoins(p);
};
S.carte = async ({ page, lieu, nom, sauve }) => {
  // Une découverte en attente remonte sur la carte, une seule fois, et rien ne la trahit avant.
  let p = await page(PETIT, { v: 1, decouverts: [], enAttente: ['accalmie'] }); await lieu(p, 'titre'); assert.ok(!(await p.evaluate(() => document.body.innerText)).includes('Accalmie')); await p.click('#t-carte'); await nom(p, 'L’Accalmie'); await lieu(p, 'surface'); await p.waitForSelector('#fiche:not([hidden])'); const s = await sauve(p); assert.deepEqual([s.decouverts, s.enAttente], [['accalmie'], []]);
  await p.keyboard.press('ArrowUp'); await nom(p, 'Valbrume'); await p.keyboard.press('KeyJ'); await p.waitForSelector('#carnet[open]'); await p.keyboard.press('ArrowRight'); await p.keyboard.press('Escape'); await nom(p, 'Valbrume'); await p.mouse.move(700, 300); await p.mouse.down(); await p.mouse.move(560, 300, { steps: 4 }); await p.mouse.up(); await nom(p, 'Valbrume'); await p.mouse.wheel(0, 300); await p.keyboard.press('KeyC'); await lieu(p, 'cabine'); await p.keyboard.press('Escape'); await lieu(p, 'titre'); await p.context().close();
  // Catalogue ouvert pour les développeurs sans écrire de découverte.
  p = await page(PETIT, { v: 1 }, '#cabine'); await lieu(p, 'cabine');
  for (const q of ['#pastilles button', '#lieux button']) assert.equal(await p.locator(q).count(), 17);
  await p.click('#v-journal'); assert.equal(await p.locator('#carnet .liste button').count(), 17);
  assert.ok(!(await sauve(p)).decouverts?.length);
  await p.context().close(); p = await page(PETIT, ETAT, '#carte'); await lieu(p, 'surface'); await p.context().close(); p = await page(PETIT, ETAT, '#journal'); await p.waitForSelector('#carnet[open]');
};
S.ensemble = async ({ page, lieu, nom, lancer, temoins }) => {
  // La mer entière : les 17 îles doivent toutes être atteignables, au clic comme au doigt.
  await Promise.all([[1280, 800], [393, 852], [844, 390], [960, 540]].map(async ([width, height]) => {
    const tactile = width < 900, p = await page({ viewport: { width, height }, hasTouch: tactile, isMobile: tactile, reducedMotion: 'reduce' }, ETAT, '#carte'), clic = (q) => (tactile ? p.tap(q) : p.click(q)); await lieu(p, 'surface');
    assert.equal(await p.innerText('#vue-mer'), 'Voir les 17 îles'); await clic('#vue-mer'); await p.waitForTimeout(1200); assert.equal(await p.getAttribute('#vue-mer', 'aria-pressed'), 'true');
    const cibles = await p.locator('#lieux button').evaluateAll((l) => l.filter((b) => getComputedStyle(b).visibility !== 'hidden').map((b) => { const r = b.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2; return { nom: b.getAttribute('aria-label') || b.textContent, w: r.width, h: r.height, dedans: r.x >= 0 && r.y >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, atteint: document.elementFromPoint(x, y) === b }; }));
    if (process.env.PHOTOS) await p.screenshot({ path: `${process.env.PHOTOS}/ensemble-${width}.png` });
    assert.equal(cibles.length, 17, width + ' : ' + cibles.length + ' îles'); for (const c of cibles) assert.ok(c.dedans && c.atteint && c.w >= 44 && c.h >= 40, width + ' ' + JSON.stringify(c));
    if (tactile) {
      // Écarter puis rapprocher deux doigts ne lance rien et ne change pas d'île.
      const t = await p.context().newCDPSession(p), d = (type, e) => t.send('Input.dispatchTouchEvent', { type, touchPoints: e ? [{ x: width / 2 - e, y: height / 2, id: 0 }, { x: width / 2 + e, y: height / 2, id: 1 }] : [] }), avant = await p.innerText('#nom'), place = () => p.locator('#lieux button[aria-current=true]').evaluate((b) => b.style.transform), a = await place();
      await d('touchStart', 40); for (const e of [60, 80, 100]) await d('touchMove', e); await d('touchEnd'); await p.waitForTimeout(700); assert.notEqual(await place(), a, 'le pincement rapproche'); assert.equal(await p.textContent('#nom'), avant || await p.textContent('#nom')); assert.equal(await p.locator('#hote iframe').count(), 0);
    }
    await p.locator('#lieux button[aria-label*="Ascension"], #lieux button:has-text("Ascension")').first()[tactile ? 'tap' : 'click'](); await nom(p, 'L’Ascension des Flèches'); assert.equal(await p.getAttribute('#vue-mer', 'aria-pressed'), 'false'); await p.waitForSelector('#fiche', { state: 'visible' });
    if (!tactile) { await p.keyboard.press('v'); await p.waitForSelector('body.ensemble'); await p.keyboard.press('Escape'); await p.waitForSelector('body:not(.ensemble)'); await lieu(p, 'surface'); await p.keyboard.press('v'); await p.click('#v-cabine'); await lieu(p, 'cabine'); assert.equal(await p.locator('body.ensemble').count(), 0); await p.waitForSelector('#fiche', { state: 'visible' }); await p.waitForSelector('#vue-mer', { state: 'hidden' }); }
    await temoins(p); await p.context().close();
  }));
};
S.rotation = async ({ page, lieu, nom, temoins }) => {
  const p = await page({ viewport: { width: 393, height: 852 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' }, ETAT);
  await p.tap('#t-carte'); await lieu(p, 'surface');
  await p.tap('#vue-mer');
  for (const [width, height, cible] of [[393, 852], [320, 568, 'Brawls'], [568, 320], [320, 568, 'Vacarme'], [360, 740, 'La Fosse'], [852, 393], [393, 852]]) {
    await p.setViewportSize({ width, height });
    await p.waitForSelector('body.ensemble');
    await p.waitForTimeout(700);
    const iles = await p.locator('#lieux button').evaluateAll(boutons => boutons.map(b => {
      const r = b.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2;
      return { nom: b.textContent, x, y, dedans: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight,
        atteint: document.elementFromPoint(x, y) === b };
    }));
    assert.equal(iles.length, 17);
    for (const i of iles) assert.ok(i.dedans && i.atteint, width + ' ' + JSON.stringify(i));
    if (cible) {
      const { x, y } = iles.find(i => i.nom === cible);
      await p.touchscreen.tap(x, y); await nom(p, cible);
      await p.waitForSelector('body:not(.ensemble)');
      await p.tap('#vue-mer');
    }
  }
  await temoins(p);
};
S.chargement = async ({ page, lieu, nom, sauve, lancer, temoins }) => {
  const p = await page({ ...PETIT, reducedMotion: 'reduce' }, ETAT, '#cabine'); await lieu(p, 'cabine'); await p.click('#apres'); await nom(p, 'Brawls'); const avant = await sauve(p); let bloque = true, demandes = 0; const retenues = [];
  await p.route('**/outbinched/brawls/', (r) => { demandes++; if (bloque) retenues.push(r); else void r.continue(); });
  // Le serveur ne répond jamais : l'attente se voit, puis offre deux issues.
  await p.click('#plonger'); await p.waitForSelector('#chargement', { state: 'visible' }); assert.equal(await p.innerText('#chargement-nom'), 'Brawls'); assert.ok(await p.isHidden('#abandonner')); assert.ok(await p.isVisible('#remonter'));
  await p.waitForSelector('#abandonner', { state: 'visible', timeout: 20000 }); if (process.env.PHOTOS) await p.screenshot({ path: process.env.PHOTOS + '/chargement.png' });
  await p.click('#abandonner'); await lieu(p, 'cabine'); assert.equal(await p.locator('#hote iframe').count(), 0); assert.deepEqual((await sauve(p)).visites, avant.visites, 'aucune visite inventée');
  await p.click('#plonger'); await p.waitForSelector('#recharger', { state: 'visible', timeout: 40000 }); bloque = false; await p.click('#recharger'); const f = await lancer(p, './brawls/'); await f.waitForLoadState(); await p.waitForSelector('#chargement', { state: 'hidden' }); await p.waitForFunction((k) => JSON.parse(localStorage.getItem(k)).visites.brawls === 1, CLE); assert.equal(await p.locator('#hote iframe').count(), 1); assert.equal(demandes, 3);
  await p.click('#remonter'); await lieu(p, 'cabine'); await p.unroute('**/outbinched/brawls/');
  // Examiner un globe jouable, puis jouer sans revenir en arrière.
  await p.click('#examiner'); await p.waitForSelector('#approche:not([hidden])'); await p.click('#jouer-approche'); await lancer(p, './brawls/'); await p.waitForFunction((k) => JSON.parse(localStorage.getItem(k)).visites.brawls === 2, CLE); await p.click('#remonter'); await lieu(p, 'cabine'); await nom(p, 'Brawls');
  await p.click('#apres'); await nom(p, 'Vacarme'); await p.click('#plonger'); await p.waitForSelector('#approche:not([hidden])'); assert.ok(await p.isHidden('#jouer-approche'), 'un monde à observer ne propose pas de jouer'); await temoins(p);
};
S.confort = async ({ page, lieu, temoins }) => {
  const p = await page(PETIT, ETAT, '#cabine'), lu = () => p.evaluate(() => JSON.parse(localStorage.getItem('outbinched-cockpit-confort-v1'))); await lieu(p, 'cabine'); assert.equal(await lu(), null, 'rien n’est écrit sans réglage');
  await p.click('#options-cabine'); await p.click('.confort summary'); await p.selectOption('#effets-cabine', 'legers'); await p.selectOption('#cadence-cabine', '30'); await p.selectOption('#mouvements-cabine', 'reduits'); assert.deepEqual(await lu(), { effets: 'legers', cadence: '30', mouvements: 'reduits' }); assert.ok(await p.evaluate(() => document.body.classList.contains('sans-mouvement'))); await temoins(p);
  await p.reload(); await lieu(p, 'cabine'); await p.click('#options-cabine'); await p.click('.confort summary'); assert.deepEqual([await p.inputValue('#effets-cabine'), await p.inputValue('#cadence-cabine'), await p.inputValue('#mouvements-cabine')], ['legers', '30', 'reduits']); assert.ok(await p.evaluate(() => document.body.classList.contains('sans-mouvement')));
  // Le profil graphique entraîne les effets ; « Par défaut » rend tout.
  await p.selectOption('#profil-cabine', { index: 1 }); assert.equal((await lu()).effets, 'complets'); await p.selectOption('#profil-cabine', 'eco'); assert.equal((await lu()).effets, 'legers');
  await p.click('#reglages-cabine >> text="Par défaut"'); assert.deepEqual(await lu(), { effets: 'complets', cadence: '60', mouvements: 'systeme' }); assert.equal(await p.inputValue('#volume-cabine'), '70'); assert.equal(await p.evaluate(() => localStorage.getItem('cendreval-temoin')), 'intact');
};
S.panneaux = async ({ page, lieu }) => {
  for (const [width, height] of [[320,568], [360,740], [393,852], [844,390], [1280,800]]) {
    const p = await page({ viewport: { width, height }, hasTouch: true, reducedMotion: 'reduce' }, ETAT, '#carte');
    await lieu(p, 'surface');
    const cibles = async (q) => {
      const petites = await p.locator(q).evaluateAll(els => els
        .filter(el => el.offsetWidth && (el.offsetHeight < 44 || el.offsetWidth < 44))
        .map(el => el.id || el.textContent));
      assert.deepEqual(petites, [], q + ' à ' + width);
    };
    await p.tap('#v-journal');
    assert.equal(await p.locator('#carnet .liste button').count(), 17);
    assert.ok(await p.evaluate(() => {
      const titre = document.createRange();
      titre.selectNodeContents(document.querySelector('#carnet h2'));
      return titre.getBoundingClientRect().right < document.querySelector('#carnet .ferme').getBoundingClientRect().left;
    }), 'Titre du journal masqué');
    await cibles('#carnet button');
    await p.tap('#carnet .liste li:last-child button');
    assert.equal(await p.innerText('#carnet h3'), await p.innerText('#carnet .liste li:last-child span'));
    await p.tap('#carnet .ferme');
    await p.tap('#options-cabine');
    await cibles('#reglages-cabine :is(button,select,input,summary)');
    assert.ok(await p.locator('#reglages-cabine').evaluate(d => d.scrollWidth <= d.clientWidth && d.scrollHeight <= d.clientHeight + 1));
    await p.tap('#reglages-cabine .actions button:last-child');
    for (const [destination, retour] of [['surface','Retour carte'], ['cabine','Retour cabine']]) {
      if (destination === 'cabine') await p.tap('#v-cabine');
      await lieu(p, destination);
      await p.tap('#ouvrir-atelier');
      await cibles('#atelier :is(button,select,input)');
      assert.equal(await p.innerText('#atelier .tete button'), retour);
      await p.tap('#atelier .tete button');
      await lieu(p, destination);
    }
    await p.context().close();
  }
};
S.atelier = async ({ page, lieu, nom, sauve }) => {
  const p = await page(PETIT, ETAT); await lieu(p, 'titre'); await p.click('#ouvrir-atelier'); await p.waitForSelector('#atelier li');
  await p.click('#atelier >> text="Vérifier les 8 jeux"'); await p.waitForFunction(() => { const l = [...document.querySelectorAll('#at-controle span')]; return l.length === 8 && l.every((x) => x.classList.contains('jouable')); }, null, { timeout: 30000 }); assert.deepEqual((await sauve(p)).visites, ETAT.visites, 'contrôler n’est pas visiter');
  await p.click('#atelier li:last-child button'); await nom(p, 'Gabarit de branchement'); await p.click('text=Lancer sans transition');
  const f = p.frameLocator('#hote iframe'); await f.locator('text=Branché.').waitFor({ timeout: 40000 }); await f.locator('#decouvrir').click(); await f.locator('#quitter').click(); await nom(p, 'Les Cryptes Muettes'); await p.waitForSelector('#atelier:not([hidden]) #at-url', { timeout: 40000 });
  assert.equal((await sauve(p)).resultats.gabarit.titre, 'Test réussi'); await p.fill('#at-url', 'javascript:1'); await p.click('#atelier >> text="Brancher"'); assert.match(await p.textContent('#atelier'), /Adresse refusée/); await p.click('#atelier >> text="Tout trouvé"'); await p.click('#atelier >> text="Retour carte"'); assert.equal(await p.locator('#lieux button').count(), 17); await p.keyboard.press('F2'); await p.click('#atelier >> text="Début"'); await p.keyboard.press('F2'); assert.equal(await p.locator('#lieux button').count(), 17);
};
const tactile = (viewport) => async ({ page, lieu, nom, lancer }) => {
  const p = await page({ viewport, hasTouch: true, isMobile: true }, ETAT); await lieu(p, 'titre'); const dedans = async (ids) => { const l = []; for (const id of ids) { const r = await p.locator('#' + id).boundingBox(); assert.ok(r && r.x >= 0 && r.y >= 0 && r.x + r.width <= viewport.width + 0.5 && r.y + r.height <= viewport.height + 0.5, id + ' sort de l’écran ' + JSON.stringify(r)); l.push([id, r]); } for (const [a, r] of l) for (const [z, q] of l) if (a < z) assert.ok(r.x + r.width <= q.x + 1 || q.x + q.width <= r.x + 1 || r.y + r.height <= q.y + 1 || q.y + q.height <= r.y + 1, a + ' recouvre ' + z); };
  const accueil = viewport.width < viewport.height ? 'accueil' : 'logo';
  await p.waitForTimeout(2600); await dedans(['entrer', 't-carte', 't-cabine', 't-journal', 'ouvrir-atelier', 'options-cabine']); await p.tap('#t-carte'); await lieu(p, 'surface'); await dedans(['plonger', 'v-carte', 'v-cabine', 'v-journal', 'reglette', accueil, 'nom', 'ouvrir-atelier', 'options-cabine']);
  await p.tap('#apres'); await nom(p, 'Brawls'); await p.waitForTimeout(2500); await p.tap('#lieux button:has-text("Brawls")'); await lancer(p, './brawls/'); await p.tap('#remonter'); await lieu(p, 'surface'); await p.tap('#v-journal'); await p.waitForSelector('#carnet[open]'); await p.tap('#carnet .liste button:has-text("Ladder")'); await p.tap('#carnet .ferme'); await p.tap('#v-cabine'); await lieu(p, 'cabine'); await dedans(['plonger', 'v-carte', 'v-cabine', 'v-journal', 'reglette', accueil, 'nom']);
  const t = await p.context().newCDPSession(p), d = (type, x) => t.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: viewport.height * 0.36 }] }); await d('touchStart', viewport.width * 0.8); await d('touchMove', viewport.width * 0.6); await d('touchMove', viewport.width * 0.4); await d('touchEnd'); await nom(p, 'Vacarme');
};
S.telephone = tactile({ width: 390, height: 844 }); S.paysage = tactile({ width: 844, height: 390 });
S.pouce = async ({ page, lieu, nom, temoins }) => {
  // Au pouce : 17 portraits, un seul repère, et l'examen qui garde Jouer et Retour sous le doigt.
  const boite = (p, q) => p.locator(q).boundingBox(), proche = (a, b, quoi) => assert.ok(Math.abs(a.x - b.x) <= 14 && Math.abs(a.y - b.y) <= 14, quoi + ' ' + JSON.stringify([a, b]));
  await Promise.all([[393, 852], [844, 390]].map(async ([width, height]) => {
    const p = await page({ viewport: { width, height }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' }, ETAT, '#cabine'); await lieu(p, 'cabine'); await nom(p, 'Valbrume');
    assert.equal(await p.locator('#pastilles button .vignette').count(), 17);
    await p.tap('#apres'); await nom(p, 'Brawls'); await p.waitForTimeout(500);
    const choisis = await p.locator('#pastilles button[aria-current=true]').evaluateAll((l) => l.map((b) => { const r = b.getBoundingClientRect(), c = b.parentElement.getBoundingClientRect(); return { nom: b.getAttribute('aria-label'), vu: r.left >= c.left - 1 && r.right <= c.right + 1, h: r.height, w: r.width }; }));
    assert.equal(choisis.length, 1); assert.match(choisis[0].nom, /Brawls/); assert.ok(choisis[0].vu && choisis[0].h >= 44 && choisis[0].w >= 44, JSON.stringify(choisis));
    assert.equal(await p.locator('#voyage [aria-current]:not([aria-current=false])').count(), 1, 'un seul onglet choisi');
    const jouer = await boite(p, '#plonger'), examiner = await boite(p, '#examiner');
    await p.tap('#examiner'); await p.waitForSelector('#approche:not([hidden])'); await p.waitForTimeout(400);
    assert.match(await p.innerText('#approche-texte'), /Brawls/);
    for (const q of ['#tour-g', '#tour-d', '#jouer-approche', '#reculer']) { const r = await boite(p, q); assert.ok(r.width >= 44 && r.height >= 44 && r.x >= 0 && r.y >= 0 && r.x + r.width <= width && r.y + r.height <= height, q + JSON.stringify(r)); }
    if (width < height) { proche(await boite(p, '#jouer-approche'), { x: jouer.x, y: (await boite(p, '#reculer')).y }, 'même rangée'); assert.ok(Math.abs((await boite(p, '#reculer')).x - examiner.x) <= 14, 'Retour sous Examiner'); }
    await p.tap('#tour-d'); await p.tap('#tour-g'); await p.tap('#reculer'); await lieu(p, 'cabine'); await nom(p, 'Brawls'); await temoins(p);
    // Le catalogue s'ouvre sur le globe choisi.
    for (let i = 0; i < 9; i++) await p.tap('#apres'); await p.tap('#v-modes'); await p.waitForSelector('#repertoire[open]');
    const c = await p.locator('#repertoire button[aria-current=true]').evaluate((b) => { const r = b.getBoundingClientRect(), d = b.closest('dialog').getBoundingClientRect(); return r.top >= d.top && r.bottom <= d.bottom; }); assert.ok(c, 'globe choisi visible dans le catalogue');
  }));
};
S.court = async ({ page, lieu, nom, temoins }) => {
  const p = await page({ viewport: {width:568,height:320}, hasTouch:true, isMobile:true, reducedMotion:'reduce' }, ETAT, '#cabine');
  await lieu(p, 'cabine');
  const visible = (q) => p.locator(q).evaluate(el => {
    const r = el.getBoundingClientRect();
    return el.contains(document.elementFromPoint(r.x + r.width/2, r.y + r.height/2));
  });
  await p.tap('#pastilles [data-id="accalmie"]');
  await nom(p, 'L’Accalmie');
  assert.ok(await visible('#examiner'));
  await p.tap('#examiner');
  await p.keyboard.press('Escape');
  assert.equal(await p.evaluate(() => document.activeElement.id), 'plonger');
  assert.ok(await visible('#plonger'), 'le retour clavier doit rester visible');
  await p.focus('#lecture-globe');
  await p.keyboard.press('PageDown');
  await p.waitForFunction(() => document.querySelector('#lecture-globe').scrollTop > 0);
  assert.ok(await visible('#plonger'));
  await p.tap('#pastilles [data-id="brawls"]');
  await nom(p, 'Brawls');
  assert.equal(await p.evaluate(() => document.querySelector('#lecture-globe').scrollTop), 0);
  assert.ok(await visible('#examiner'));
  await temoins(p);
};
S.horloge = async ({ b }) => {
  // À cinq images par seconde, une remontée dure le temps prévu, pas quatre fois plus.
  const p = await b.newPage({ viewport: PETIT.viewport }); await p.goto('file://' + path.join(PUBLIC, 'outbinched/index.html')); await p.waitForFunction('window.cockpit');
  const r = await p.evaluate(() => { window.requestAnimationFrame = () => 0; const c = cockpit, duree = (reel) => { c.passer('retour'); let s = 0; while (c.etat === 'retour' && s < 20) { c.avancer(.05, reel); s += reel; } return s; }; c.aller('cabine'); for (let i = 0; i < 80; i++) c.avancer(.05); return [duree(.05), duree(.2)]; });
  assert.ok(r[0] < 3 && Math.abs(r[1] - r[0]) <= .45, JSON.stringify(r)); await p.close();
};
S.sans3d = async ({ page, temoins, base }) => {
  for (const viewport of [{ width: 1100, height: 700 }, { width: 390, height: 844 }]) {
    const p = await page({ viewport }, ETAT); await p.waitForSelector('main#panne'); assert.equal(await p.locator('.plan canvas').count(), 1); assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'pas de défilement de côté'); if (process.env.PHOTOS) await p.screenshot({ path: process.env.PHOTOS + '/sans3d-' + viewport.width + '.png' });
    await p.click('#panne .outils button'); await p.waitForSelector('#carnet[open]'); await p.keyboard.press('Escape'); await temoins(p); await p.click('#panne .outils .go'); await p.waitForURL(base + 'brawls/'); await p.waitForFunction(() => document.body.innerText.trim().length > 40); await p.goto(base + 'brawls/play.html#m1'); await p.waitForSelector('canvas'); await p.context().close();
  }
};
S.reprise = async ({ page, lieu, sauve, lancer, temoins }) => {
  const p = await page({ ...PETIT, reducedMotion: 'reduce' }, { ...ETAT, joue: 'valbrume' }, '#cabine');
  await lieu(p, 'cabine');
  await p.click('#apres');
  const avant = await sauve(p);
  // Une réponse vide déclenche load tout comme un document valide.
  await p.route('**/outbinched/brawls/', r => r.fulfill({ status: 200, contentType: 'text/html', body: '' }));
  await p.click('#plonger');
  await p.waitForSelector('#echec-mode[open]');
  assert.equal(await p.locator('#hote iframe, #hote .cadre').count(), 0);
  assert.deepEqual(await sauve(p), avant);
  await p.keyboard.press('Escape');
  await p.waitForSelector('#echec-mode', { state: 'hidden' });
  assert.equal(await p.innerText('#nom'), 'Brawls');
  await p.click('#plonger');
  await p.waitForSelector('#echec-mode[open]');
  await p.unroute('**/outbinched/brawls/');
  await p.click('#reessayer');
  const cadre = await lancer(p, './brawls/');
  await cadre.waitForLoadState();
  await p.waitForFunction(k => JSON.parse(localStorage.getItem(k)).joue === 'brawls', CLE);
  await p.click('#remonter');
  await lieu(p, 'cabine');
  const apres = await sauve(p);
  assert.deepEqual(apres.visites, { ...avant.visites, brawls: 1 });
  assert.deepEqual(apres.resultats, avant.resultats);
  await temoins(p);
};
S.commandes = async ({ page, lieu, nom, temoins }) => {
  const p = await page({viewport:{width:393,height:852}, hasTouch:true, reducedMotion:'reduce'}, {v:1});
  await lieu(p,'titre');
  await p.tap('#t-cabine');
  await lieu(p,'cabine');
  await p.waitForSelector('#fiche:not([hidden])');
  const noms = new Set();
  for (let n=0;n<17;n++) {
    const titre = await p.innerText('#nom');
    noms.add(titre);
    assert.equal(await p.innerText('#position'), String(n+1).padStart(2,'0')+' / 17');
    const jouable = await p.isVisible('#examiner');
    assert.equal(await p.textContent('#plonger'), jouable ? 'Jouer' : 'Voir le globe');
    const r = await p.locator('#plonger').boundingBox(), v = await p.locator('#voyage').boundingBox();
    assert.ok(r.y+r.height < v.y, titre);
    await p.tap('#apres');
  }
  assert.equal(noms.size,17);
  await nom(p,'Valbrume');
  await p.tap('#examiner'); await p.tap('#tour-d'); await p.tap('#tour-g');
  assert.equal(await p.locator('#hote iframe').count(),0);
  await p.keyboard.press('Escape');
  await p.keyboard.press('g'); await p.keyboard.press('ArrowDown');
  assert.ok(await p.locator('#repertoire .grille button:focus').count());
  await p.keyboard.press('Escape');
  await p.tap('#options-cabine'); await p.tap('#tester-son');
  assert.equal(await p.inputValue('#volume-cabine'),'40');
  await p.click('#reglages-cabine .actions button:last-child');
  await temoins(p);
};
principal();
