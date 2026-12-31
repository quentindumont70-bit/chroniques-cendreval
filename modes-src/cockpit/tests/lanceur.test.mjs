import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

const { outputFiles } = await build({ entryPoints: ['src/lanceur.ts'], bundle: true, write: false, format: 'esm' });
const { Lanceur } = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'));

test('un montage tardif ne reprend pas la main après un retour', async t => {
  const cadres = new Set();
  globalThis.document = { createElement: () => ({ remove() { cadres.delete(this); } }) };
  t.after(() => { delete globalThis.document; });
  const l = new Lanceur({ dataset: {}, append: el => cadres.add(el) });
  let prets = 0, fins = 0;
  const lancer = mount => l.lancer({ entree: { type: 'module', load: async () => ({ default: { mount } }) } },
    undefined, {}, { pret: () => prets++ });
  const instance = { demonter() { fins++; } };
  let finir, signal;
  const debut = new Promise(resolve => { signal = resolve; });
  const premier = lancer(() => new Promise(resolve => { finir = resolve; signal(); }));
  await debut;
  await lancer(() => instance);
  finir(instance);
  await premier;
  assert.equal(prets, 1);
  assert.equal(fins, 1);
  assert.equal(cadres.size, 1);
  l.fermer();
  l.fermer();
  assert.equal(fins, 2);
  assert.equal(cadres.size, 0);
  assert.equal(l.actif, false);
  const annule = lancer(async () => { l.fermer(); throw new Error('montage interrompu'); });
  await annule;
  assert.equal(cadres.size, 0);
  assert.equal(prets, 1);
});
