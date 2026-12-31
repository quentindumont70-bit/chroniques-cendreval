// Joueur simulé : parties entières dans la vraie page, uniquement par évènements clavier et souris. Sert de preuve de victoire et de mesure.
// node test/joueur.mjs [parties par case] [difficulte] [heros]    Colonnes : sans possession, avec possession.
import { createRequire } from 'node:module'; import { resolve } from 'node:path';
const { chromium } = createRequire(process.env.PLAYWRIGHT_DIR || '/opt/npm-tools/node_modules/')('playwright'), [N = 4, diff = 'normal', heros = 'sevan_leader', cartes = 'sentiers,goulet,boucle,hauteurs,tambour'] = process.argv.slice(2);
/** Le robot voit ce qu'un joueur voit (annonces au sol, distances) avec un temps de réaction et des erreurs. */
export const ROBOT = ({ carte, diff, heros, poss, reflexe = 0.2, rate = 0.25 }) => {
  const B = __brawls, P = B.P, $ = (s) => document.querySelector(s), touche = (t, c) => dispatchEvent(new KeyboardEvent(t, { code: c, bubbles: true })), coup = (b, t = 'pointerdown') => $('#scene').dispatchEvent(new PointerEvent(t, { button: b, pointerType: 'mouse', bubbles: true }));
  P.heros[heros] = P.heros[heros] || { xp: 0 }; P.chef = heros; P.butin = null; if (B.mode !== 'accueil') $('[data-a=accueil]')?.click(); $('[data-a=escarmouche]').click(); $(`[data-c=${carte}]`).click(); $(`[data-d=${diff}]`).click(); $('[data-o=carte]')?.click(); $('[data-a=autre]').click(); $('[data-a=jouer]').click();
  const S = B.S, M = B.M, H = Math.hypot, tenues = new Set(), tenir = (c, b) => { if (b && !tenues.has(c)) { tenues.add(c); touche('keydown', c); } if (!b && tenues.has(c)) { tenues.delete(c); touche('keyup', c); } }; let i = 0, vu = '', agir = 0, garde = false, tPoss = 0;
  while (!S.fini && i < 60 * 300) {
    i++; const u = S.unites.find((x) => x.poss && x.camp === 0);
    if (!u) { for (const c of [...tenues]) tenir(c, false); if (garde) { garde = false; coup(2, 'pointerup'); }
      if (i % 40 === 0) { const K = S.camps[0], pay = K.main.map((n, k) => [k, K.unites[n].id]).filter(([k]) => !document.querySelectorAll('.fig')[k] || true); if (K.mana > 4.5) { const [k] = pay[(i / 40) % pay.length | 0]; touche('keydown', 'Digit' + (k + 1)); const n = (i / 40 | 0) % 4; for (let q = 0; q < n; q++) touche('keydown', 'ArrowRight'); touche('keydown', 'Enter'); if (B.Rn.V.options) touche('keydown', 'Escape'); } }
      const h = M.herosDe(S, 0); if (h && i % 600 === 90) { touche('keydown', 'KeyH'); if (S.obj.k === 'convoi') { const O = B.Rn.V.options; for (let q = 0; q < O.length && !B.Rn.V.vise.pts.some((p) => H(p[0] - 10, p[1] + 11) < 2); q++) touche('keydown', 'ArrowRight'); } touche('keydown', 'Enter'); }
      if (poss && h && !(S.camps[0].posseder > 0) && i % 20 === 0 && S.unites.some((o) => o.camp === 1 && H(o.x - h.x, o.z - h.z) < 6)) { touche('keydown', 'KeyF'); tPoss = S.t; }
    } else {
      if (i % 50 === 0 && S.camps[0].mana > 4.5) { const k = 'Digit' + ((i / 50 | 0) % 4 + 1); touche('keydown', k); touche('keyup', k); }
      const E = S.unites.filter((o) => o.camp === 1).sort((a, b) => H(a.x - u.x, a.z - u.z) - H(b.x - u.x, b.z - u.z)), e = E[0], d = e ? H(e.x - u.x, e.z - u.z) : 99;
      if (!e || d > 9 || S.t - tPoss > 45) { touche('keydown', 'KeyF'); touche('keyup', 'KeyF'); B.vitesse = 1; continue; } B.Rn.V.yaw = Math.atan2(e.x - u.x, e.z - u.z);
      const m = S.unites.filter((o) => o.camp === 1 && o.etat === 'arme' && o.men && (o.boss ? H(o.x - u.x, o.z - u.z) < o.coupB.r + 0.6 : o.cible === u.n)).sort((a, b) => a.te - b.te)[0], cle = m ? m.n + ':' + Math.round((S.t + m.te) * 10) : '';
      if (m && cle !== vu) { vu = cle; agir = Math.random() < rate ? 9 : (m.boss ? m.coupB.rouge : ['lourd', 'sort'].includes(m.men)) ? 0.2 : 0.13; agir += (Math.random() - 0.5) * 0.09; if (m.te < reflexe) agir = 9; }
      if (m && agir < 9 && m.te <= agir) { const rouge = m.boss ? m.coupB.rouge : ['lourd', 'sort'].includes(m.men); if (rouge) { touche('keydown', i % 2 ? 'KeyA' : 'KeyD'); touche('keydown', 'Space'); B.vitesse = 1; touche('keyup', 'Space'); touche('keyup', 'KeyA'); touche('keyup', 'KeyD'); } else { coup(2); garde = true; } agir = 9; }
      else if (garde && !m) { garde = false; coup(2, 'pointerup'); } if (m && m.te < 0.4) { tenir('KeyW', false); } else { tenir('KeyW', d > (u.dist ? 4.4 : 1.9)); if (d < (u.dist ? 5 : 2.6) && i % 9 === 0 && u.end > 35) coup(0); if (i % 45 === 0) for (const k of ['KeyQ', 'KeyE', 'KeyR']) { touche('keydown', k); touche('keyup', k); } }
    } B.vitesse = 1;
  } for (const c of [...tenues]) tenir(c, false); if (garde) coup(2, 'pointerup');
  return { g: S.fini?.gagnant, par: S.fini?.par, t: Math.round(S.fini?.t ?? S.t), parades: S.camps[0].stats.parades, totem: Math.round(S.camps[0].pv) };
};
if (import.meta.filename === resolve(process.argv[1])) {
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), err = [];
  for (const carte of cartes.split(',')) for (const poss of [false, true]) { const p = await b.newPage({ viewport: { width: 320, height: 240 }, locale: 'fr-FR' }); p.on('pageerror', (e) => err.push(e.message)); await p.goto('file://' + resolve(import.meta.dirname, '../dist/index.html') + '?essai=1'); await p.waitForSelector('[data-a=escarmouche]'); const R = []; for (let k = 0; k < +N; k++) { R.push(await p.evaluate(ROBOT, { carte, diff, heros, poss })); await p.waitForSelector('.fin', { timeout: 60000 }); } console.log(carte.padEnd(9), poss ? 'possession' : 'tactique  ', `${R.filter((r) => r.g === 0).length}/${N} gagnées`, '| durée', R.map((r) => r.t).join(' '), '| parades', R.map((r) => r.parades).join(' '), '| fins', R.map((r) => (r.g === 0 ? '+' : '-') + r.par).join(' ')); await p.close(); }
  console.log(err.length ? 'ERREURS ' + [...new Set(err)].join(' | ').slice(0, 600) : 'aucune erreur de page'); await b.close(); if (err.length) process.exitCode = 1;
}
