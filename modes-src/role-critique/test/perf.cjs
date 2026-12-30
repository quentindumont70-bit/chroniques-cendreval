// node test/perf.cjs W H [touch] [fichier] : appels, triangles et temps d'une image (rendu logiciel : seule la comparaison compte), table, crypte et arène.
const { chromium } = require('playwright');
(async () => {
  const [, , W = 844, H = 390, touch, file = process.cwd() + '/dist/role-critique.html'] = process.argv; const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), c = await b.newContext({ viewport: { width: +W, height: +H }, deviceScaleFactor: touch === 'touch' ? 2.6 : 1, hasTouch: touch === 'touch', isMobile: touch === 'touch' }), p = await c.newPage(); p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto('file://' + file); await p.waitForFunction('window.__rc', { timeout: 90000 }); console.log('construction', await p.evaluate('window.__hold=1, Math.round(performance.now())'), 'ms');
  console.log(JSON.stringify(await p.evaluate(async () => {
    const { S } = window.__rc, gl = S.px.gl, ctx = gl.getContext(), px = new Uint8Array(4), out = {}; for (const _ of S.buildArena()) { } gl.info.autoReset = false; S.party?.();
    const mes = (n, d) => { if (S.dio) S.dio.g.visible = false; S.dio = d; d.g.visible = true; for (let i = 0; i < 60; i++) S.update(.05); let t = 0, a = 0, tr = 0; const N = 12; S.render(); ctx.readPixels(0, 0, 1, 1, ctx.RGBA, ctx.UNSIGNED_BYTE, px); gl.info.reset(); const t0 = performance.now(); for (let i = 0; i < N; i++) { S.update(.016); S.render(); ctx.readPixels(0, 0, 1, 1, ctx.RGBA, ctx.UNSIGNED_BYTE, px); } t = performance.now() - t0; out[n] = { ms: +(t / N).toFixed(1), appels: Math.round(gl.info.render.calls / N), milliers: Math.round(gl.info.render.triangles / N / 1000) }; };
    S.place(0, .2, true); mes('village', S.mireval); mes('crypte', S.crypt); S.setView('carte'); mes('arene', S.arena); out.taille = [S.px.w, S.px.h]; return out;
  }))); await b.close();
})();
