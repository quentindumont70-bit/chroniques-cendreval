import test from 'node:test';
import assert from 'node:assert/strict';
import { MODES, optionsPour, parId } from '../src/registry.ts';
import { CENTRE, CITADELLE as c, place, PLACES, relief } from '../src/lieux.ts';
import { lignes, lireVallee } from '../src/recit.ts';
import { CLE_CONFORT, CONFORT, ecrireConfort, lireConfort, limiteur } from '../src/confort.ts';
import { PORTRAITS } from '../src/vignettes.ts';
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
test('portraits : un par mode, bande à jour', async () => {
  for (const m of MODES) assert.ok(PORTRAITS.includes(m.id), m.id + ' n’a pas de portrait : outils/vignettes.cjs');
  assert.equal(new Set(PORTRAITS).size, PORTRAITS.length);
  // Largeur lue dans l'en-tête WebP (VP8 ou VP8X) : 96 px par portrait.
  const { readFile } = await import('node:fs/promises'), b = await readFile(new URL('../src/vignettes.webp', import.meta.url)), x = b.toString('latin1', 12, 16);
  assert.equal(x === 'VP8X' ? b.readUIntLE(24, 3) + 1 : b.readUInt16LE(26) & 0x3fff, 96 * PORTRAITS.length);
});
test('confort : relu valeur par valeur, une seule clé, cadence tenue', () => {
  assert.deepEqual(lireConfort(boite()), CONFORT); assert.deepEqual(lireConfort(undefined), CONFORT);
  for (const x of ['{oups', '3', '[]', '{"effets":"__proto__","cadence":12}']) assert.deepEqual(lireConfort(boite({ [CLE_CONFORT]: x })), CONFORT, x);
  assert.deepEqual(lireConfort(boite({ [CLE_CONFORT]: '{"cadence":"30","effets":"x"}' })), { ...CONFORT, cadence: '30' });
  const b = boite({ 'cendreval-x': 'garde' }); assert.equal(ecrireConfort({ ...CONFORT, effets: 'legers' }, b), true); assert.deepEqual(Object.keys(b.x), ['cendreval-x', CLE_CONFORT]); assert.equal(lireConfort(b).effets, 'legers');
  assert.equal(ecrireConfort(CONFORT, { setItem() { throw 1; } }), false);
});
test('la cadence tient le plafond même quand la fréquence écran n’est pas un multiple', () => {
  for (const hz of [60, 75, 90, 100, 120, 144, 165, 240]) {
    for (const max of ['30', '60']) {
      const sauter = limiteur();
      let images = 0;
      for (let i = 0; i < 10 * hz; i++) {
        if (!sauter(max, i * 1000 / hz)) images++;
        assert.ok(images <= Math.floor(i * Number(max) / hz) + 1, hz + ' Hz / ' + max);
      }
      assert.equal(images, 10 * Number(max), hz + ' Hz / ' + max);
    }
  }
  const arrondi = limiteur();
  for (let i = 0; i < 600; i++) assert.equal(arrondi('60', Math.round(i * 1000 / 60)), false);
  const sauter = limiteur();
  assert.deepEqual([sauter('60', 0), sauter('60', 8), sauter('60', 17), sauter('60', 3000),
    sauter('60', 3005), sauter('30', 3010), sauter('30', 3020), sauter('30', 3021, true)],
    [false, true, false, false, true, false, true, false]);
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
  const m = new Magasin(boite()); m.changer((s) => { s.porte = 'campagne'; }); assert.equal(m.visibles()[0].id, 'brawls', 'Brawls a pris la place de la campagne historique');
  assert.ok(!m.visibles().some((x) => x.id === 'campagne'));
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
test('carte : chaque mode a sa place, dans l’eau, sans chevauchement', () => {
  const ids = MODES.map((m) => m.id).filter((id) => id !== 'valbrume');
  for (const id of ids) { assert.ok(PLACES[id], id + ' n’a pas de place'); const [x, z] = place(id); assert.ok(relief(x - CENTRE[0], z - CENTRE[1]) < -1, id + ' touche Valbrume');
    for (const o of ids) if (o !== id) assert.ok(Math.hypot(x - place(o)[0], z - place(o)[1]) > 4.6, id + ' chevauche ' + o); }
  assert.deepEqual(place('mode-futur'), place('mode-futur')); assert.ok(place('mode-futur').every(Number.isFinite));
});
test('journal : ne raconte que ce qui a eu lieu, sans jamais écrire', () => {
  const m = new Magasin(boite()), v = parId.get('valbrume'), rien = lireVallee(boite());
  assert.deepEqual(rien, { commence: false, eclats: [], sait: false, fini: false }); assert.deepEqual(lignes(v, m, rien), ['Pas encore exploré.']);
  const b = boite({ 'outbinched-valbrume-v1': JSON.stringify({ v: 1, commence: true, eclats: ['tour', 'faux', 'lac'] }) }); b.setItem = () => assert.fail('écriture interdite');
  const p = lireVallee(b); assert.deepEqual(p.eclats, ['lac', 'tour']); assert.match(lignes(v, m, p).join(' '), /2 sur 3/);
  assert.deepEqual(lireVallee(boite({ 'outbinched-valbrume-v1': '{abîmé' })), rien); assert.deepEqual(lireVallee(undefined), rien);
  assert.match(lignes(parId.get('ladder'), m, rien).join(' '), /Pas encore ouvert/); m.s.decouverts = ['fosse']; assert.match(lignes(parId.get('fosse'), m, rien)[0], /profondeurs/);
});

test('libre accès développeur sans découverte, écriture ni gabarit', () => {
  const stockage = boite(), mag = new Magasin(stockage), avant = JSON.stringify(mag.s);
  const liste = mag.catalogue(true);
  assert.deepEqual(liste.filter(m => m.etat === 'jouable').map(m=>m.id),
    ['valbrume','brawls','fosse','donjons','role-critique','raid-nefarian','raid-dernier-tableau','accalmie']);
  assert.equal(liste.length, 17);
  assert.deepEqual(mag.catalogue(false), mag.visibles());
  assert.ok(liste.every(m => !m.outil && m.id !== 'campagne'));
  assert.equal(JSON.stringify(mag.s), avant);
  assert.deepEqual(stockage.x, {});
  assert.deepEqual(lignes(parId.get('fosse'), mag, lireVallee(stockage)), ['Pas encore exploré.']);
});
test('citadelle : toute son emprise pose sur la roche',  () => {
  for (const dx of [-1.7, 0, 1.7]) for (const dz of [-1.4, 0, 1.3]) assert.equal(relief(c.x + dx, c.z + dz), c.y);
  assert.ok(relief(c.x + 2.8, c.z) < c.y - 1.5, 'la falaise tombe vraiment');
});
