// Banc : fait avancer le cockpit pas à pas et photographie. node outils/filmer.cjs plan.json
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
(async () => {
  const plan = JSON.parse(fs.readFileSync(process.argv[2])); const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'] });
  for (const v of plan) {
    const c = await b.newContext({ viewport: { width: v.l, height: v.h }, deviceScaleFactor: v.dpr || 1, hasTouch: !!v.tactile, isMobile: !!v.tactile }); const p = await c.newPage();
    p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/GPU stall|swiftshader/i.test(m.text()) && console.log('[' + m.type() + ']', m.text().slice(0, 400))); p.on('pageerror', (e) => console.log('[page]', e.stack.slice(0, 500)));
    if (v.etat !== undefined) await p.addInitScript((s) => s && localStorage.setItem('outbinched-cockpit-v1', JSON.stringify(s)), v.etat);
    await p.goto('file://' + path.resolve(v.page || 'dist/index.html')); await p.waitForFunction('window.cockpit', null, { timeout: 60000 });
    for (const e of v.etapes) {
      if (e.js) console.log('js', await p.evaluate(e.js)); if (e.clic) await p.click(e.clic); if (e.touche) await p.keyboard.press(e.touche); if (e.attendre) await p.waitForTimeout(e.attendre);
      if (e.t) await p.evaluate((t) => { const n = Math.ceil(t * 20), px = cockpit.px, f = px.rendre; px.rendre = () => {}; for (let i = 0; i < n; i++) { if (i === n - 1) px.rendre = f; cockpit.avancer(1 / 20); } px.rendre = f; }, e.t);
      if (e.photo) { await p.evaluate(() => { cockpit.avancer(0.001); }); await p.screenshot({ path: e.photo }); }
    } await c.close();
  } await b.close();
})();
