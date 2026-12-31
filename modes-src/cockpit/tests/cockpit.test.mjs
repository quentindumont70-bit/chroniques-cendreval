import test from 'node:test';
import assert from 'node:assert/strict';
import { MODES, optionsPour, parId } from '../src/registry.ts';
import { CLE, lire, Magasin, neuve, nettoyer, urlSure } from '../src/store.ts';
const boite = (x = {}) => ({ x, getItem: (k) => x[k] ?? null, setItem: (k, v) => { x[k] = v; } });

test('registre : identifiants uniques, défauts valides, décors existants', async () => {
  assert.equal(new Set(MODES.map((m) => m.id)).size, MODES.length);
  const { readFile } = await import('node:fs/promises'); const globes = await readFile(new URL('../src/globes.ts', import.meta.url), 'utf8');
  for (const m of MODES) {
    assert.match(globes, new RegExp(`\\n  ${m.decor}: \\{`), m.id);
    for (const o of m.options ?? []) assert.ok(o.choix.some((c) => c.id === o.defaut), m.id + '.' + o.id);
    if (m.etat === 'jouable') assert.ok(m.entree, m.id);
  }
});
test('un joueur neuf ne voit aucun secret, ni leur nombre', () => {
  const v = new Magasin(boite()).visibles();
  assert.equal(v[0].id, 'valbrume'); assert.ok(v.every((m) => m.acces === 'connu'));
});
test('découverte : signalée en partie, révélée ensuite, une seule fois', () => {
  const m = new Magasin(boite());
  assert.equal(m.signaler('bazar'), true); assert.equal(m.signaler('bazar'), false);
  assert.ok(!m.visibles().some((x) => x.id === 'bazar'));
  assert.equal(m.reveler(), 'bazar'); assert.equal(m.visibles().at(-1).id, 'bazar'); assert.equal(m.reveler(), undefined);
  for (const id of ['bazar', 'valbrume', 'gabarit', 'rien', '__proto__']) assert.equal(m.signaler(id), false, id);
});
test('la porte d’entrée se change et reste en tête', () => {
  const m = new Magasin(boite()); m.changer((s) => { s.porte = 'campagne'; }); assert.equal(m.visibles()[0].id, 'campagne');
  assert.equal(lire({ porte: 'bazar' }).porte, 'valbrume');
});
test('sauvegarde : relue, et n’écrit que sa clé', () => {
  const b = boite({ 'cendreval-x': 'garde', 'outbinched-expedition3d-v1': 'garde' }); new Magasin(b).signaler('fosse');
  assert.deepEqual(new Magasin(b).s.enAttente, ['fosse']); assert.deepEqual(Object.keys(b.x).sort(), ['cendreval-x', CLE, 'outbinched-expedition3d-v1'].sort()); assert.equal(b.x['cendreval-x'], 'garde');
});
test('sauvegarde abîmée ou stockage refusé : on repart à neuf sans planter', () => {
  for (const x of [null, 3, [], 'a', { decouverts: 'x', visites: { valbrume: 'x' }, volume: 9 }]) assert.deepEqual(lire(x), neuve());
  assert.deepEqual(new Magasin(boite({ [CLE]: '{oups' })).s, neuve());
  const m = new Magasin({ getItem() { throw 1; }, setItem() { throw 1; } }); assert.equal(m.signaler('fosse'), true);
});
test('options : réglages d’atelier ignorés en vue joueur', () => {
  const v = parId.get('ascension'), c = { palier: 'sansfond', invincible: 'aucun' };
  assert.deepEqual(optionsPour(v, c, false), { palier: 'sansfond', invincible: 'normaux' }); assert.deepEqual(optionsPour(v, c, true), c);
  assert.equal(optionsPour(v, { palier: 'triche' }, true).palier, 'classique');
});
test('résultats et adresses filtrés', () => {
  assert.deepEqual(nettoyer({ titre: 'a'.repeat(99), score: NaN, autre: 1 }), { titre: 'a'.repeat(60) }); assert.equal(nettoyer('x'), undefined);
  for (const u of ['javascript:alert(1)', ' JAVASCRIPT:1', 'data:text/html,x', '']) assert.equal(urlSure(u), false, u);
  for (const u of ['modes/a/index.html', 'https://a.fr/x', 'http://localhost:3000']) assert.equal(urlSure(u), true, u);
});
