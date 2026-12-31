// Parcours réel : boucle normale, souris, clavier, tactile, iframe. node outils/parcours.cjs
const { chromium } = require('playwright'); const path = require('path'); const assert = require('assert');
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const err = [];
  const page = async (o, f = 'dist') => { const c = await b.newContext(o); const p = await c.newPage(); p.on('pageerror', (e) => err.push(e.message)); p.on('console', (m) => m.type() === 'error' && err.push(m.text())); await p.goto('file://' + path.resolve(f + '/index.html')); if (f === 'dist') { await p.waitForFunction('window.cockpit'); await p.evaluate('cockpit.demarrer()'); } return p; };
  const etat = (p, e) => p.waitForFunction((x) => cockpit.etat === x, e, { timeout: 30000 }), nom = (p) => p.textContent('#nom');
  let p = await page({ viewport: { width: 640, height: 360 } });
  await etat(p, 'decouverte'); await etat(p, 'cabine'); assert.equal(await nom(p), 'L’Accalmie');
  await p.keyboard.press('ArrowRight'); await p.waitForTimeout(500); assert.equal(await nom(p), 'Valbrume', 'la liste boucle');
  await p.keyboard.press('ArrowRight'); await p.waitForTimeout(500); await p.click('#plonger'); await etat(p, 'approche'); await p.keyboard.press('Escape'); await etat(p, 'cabine');
  await p.keyboard.press('F2'); await p.waitForSelector('#atelier li'); await p.click('#atelier li:last-child button'); await p.waitForTimeout(400); assert.equal(await nom(p), 'Gabarit de branchement');
  await p.click('text=Lancer sans transition'); await etat(p, 'mode'); const f = p.frameLocator('iframe'); await f.locator('text=Branché.').waitFor(); await f.locator('#decouvrir').click(); await f.locator('#quitter').click();
  await etat(p, 'decouverte'); await etat(p, 'cabine'); assert.equal(await nom(p), 'Les Cryptes Muettes');
  const s = JSON.parse(await p.evaluate("localStorage.getItem('outbinched-cockpit-v1')")); assert.equal(s.resultats.gabarit.titre, 'Test réussi'); assert.equal(s.visites.gabarit, 1);
  await p.fill('#at-url', 'javascript:1'); await p.click('#atelier >> text="Brancher"'); assert.match(await p.textContent('#atelier'), /Adresse refusée/);
  await p.click('#atelier >> text="Tout trouvé"'); assert.equal(await p.locator('#pastilles button').count(), 16); await p.click('#atelier >> text="Début"'); await p.keyboard.press('F2'); assert.equal(await p.locator('#pastilles button').count(), 4, 'rien ne trahit les secrets');
  await p.context().close(); console.log('souris, clavier, iframe, atelier : ok');
  for (const v of [{ width: 844, height: 390 }, { width: 390, height: 844 }]) {
    p = await page({ viewport: v, hasTouch: true, isMobile: true }); await etat(p, 'decouverte'); await etat(p, 'cabine');
    const cdp = await p.context().newCDPSession(p), t = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] }), y = v.height * 0.3;
    await t('touchStart', v.width * 0.5, y); await t('touchMove', v.width * 0.6, y); await t('touchMove', v.width * 0.85, y); await t('touchEnd'); await p.waitForTimeout(500); assert.equal(await nom(p), 'L’Ascension des Flèches', 'glisser vers la droite recule');
    await p.tap('#apres'); await p.waitForTimeout(500);
    for (const id of ['plonger', 'reglette', 'logo', 'ouvrir-atelier', 'nom']) { const r = await p.locator('#' + id).boundingBox(); assert.ok(r.x >= 0 && r.y >= 0 && r.x + r.width <= v.width + 0.5 && r.y + r.height <= v.height + 0.5, id + ' sort de l’écran ' + JSON.stringify(r)); }
    await p.tap('#plonger'); await etat(p, 'mode'); await p.waitForSelector('#ac-auto'); await p.tap('#ac-auto'); await p.waitForTimeout(600); assert.equal(await p.getAttribute('#ac-auto', 'aria-pressed'), 'true'); await p.screenshot({ path: '/tmp/s/tel-' + v.width + '.png' }); await p.tap('#remonter'); await etat(p, 'cabine'); await p.context().close(); console.log('tactile ' + v.width + 'x' + v.height + ' : ok');
  }
  p = await page({ viewport: { width: 640, height: 360 } }, 'dist-joueur'); await p.waitForFunction("document.querySelector('#nom').textContent==='Valbrume'"); assert.equal(await p.isVisible('#ouvrir-atelier'), false); await p.keyboard.press('F2'); assert.equal(await p.isVisible('#atelier'), false); assert.equal(await p.locator('#pastilles button').count(), 4); console.log('build joueur : ok');
  await b.close(); assert.deepEqual(err, []); console.log('aucune erreur console');
})().catch((e) => { console.error(e); process.exit(1); });
