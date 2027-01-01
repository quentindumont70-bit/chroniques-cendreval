// Photographie chaque globe avec le vrai rendu du cockpit et range les portraits dans src/vignettes.webp.
// node build.mjs && node outils/vignettes.cjs && node build.mjs --publier
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => {
  const ordre = JSON.parse(fs.readFileSync(path.join(__dirname, '../src/vignettes.ts'), 'utf8').match(/PORTRAITS = (\[.*?\])/s)[1].replaceAll("'", '"'));
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'] });
  const p = await b.newPage({ viewport: { width: 400, height: 400 } }); await p.goto('file://' + path.resolve(__dirname, '../dist/index.html')); await p.waitForFunction('window.cockpit', null, { timeout: 60000 });
  const url = await p.evaluate(async (ordre) => {
    window.requestAnimationFrame = () => 0; const c = cockpit, N = 96, cv = document.createElement('canvas'); cv.width = N * ordre.length; cv.height = N; const x = cv.getContext('2d');
    c.fantomes = true; c.atelierOuvert = true; c.composer(); c.aller('cabine'); c.lieu = 'cabine'; c.passer('cabine');
    for (const [i, id] of ordre.entries()) {
      c.vise = id; const rendre = c.px.rendre; c.px.rendre = () => {}; for (let k = 0; k < 60; k++) c.avancer(0.05); c.px.rendre = rendre;
      const n = c.pieces.find((q) => q.mode.id === id); for (const q of c.pieces) q.nacelle.visible = q === n; c.cabine.groupe.visible = c.abysse.groupe.visible = false; const repere = c.repere.groupe.visible; c.repere.groupe.visible = false; if (n.tent) n.tent.groupe.visible = false; if (n.ch) n.ch.groupe.visible = false; n.globe.aura.visible = false;
      n.nacelle.position.set(0, 0, -3.75); n.nacelle.rotation.set(0, 0, 0); n.globe.monde.rotation.set(0.16, 0, 0); c.cam.position.set(0, 0, 0); c.cam.rotation.set(0, 0, 0); c.cam.aspect = 1; c.cam.fov = 40.5; c.cam.updateProjectionMatrix(); c.cam.updateMatrixWorld(true);
      c.px.dimensionner(N, N, 1, N); c.px.mat.uniforms.uIris.value = 99; c.px.rendre(c.scene, c.cam);
      x.save(); x.beginPath(); x.arc(N * i + N / 2, N / 2, N / 2 - 1.5, 0, 7); x.clip(); x.drawImage(c.r.domElement, 0, 0, N, N, N * i, 0, N, N); x.restore();
      c.repere.groupe.visible = repere; c.cabine.groupe.visible = c.abysse.groupe.visible = true; if (n.tent) n.tent.groupe.visible = true; if (n.ch) n.ch.groupe.visible = true;
    }
    return cv.toDataURL('image/webp', 0.86);
  }, ordre);
  const f = path.join(__dirname, '../src/vignettes.webp'); fs.writeFileSync(f, Buffer.from(url.split(',')[1], 'base64')); console.log(ordre.length + ' portraits, ' + Math.round(fs.statSync(f).size / 1024) + ' Ko'); await b.close();
})();
