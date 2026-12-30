import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';

// Browser-less smoke tests for the public, dummy-data-only Big Cthu beta.
// The fake localStorage deliberately throws to simulate a full/private browser.
async function boot(page, initial = {}) {
  const html = await readFile(new URL('../big-cthu-beta/' + page, import.meta.url), 'utf8');
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((match) => match[1]);
  const source = page === 'maison.html' ? scripts.find((script) => script.includes("const KEY='big-cthu-v2-maison-v1'")) : scripts[0];
  assert.ok(source, page + ' must have a script');
  const nodes = new Map();
  const memory = new Map(Object.entries(initial));
  const alerts = [], reads=[], writes=[], downloads=[];
  let full = false, failedKey = null, failNextReadback = null, failedReadback = null, seq = 0;
  const windowEvents = {}, navigator = { onLine: true };
  const node = (id) => ({
    id, children: [], value: '', checked: false, hidden: false, textContent: '',
    className: '', dataset: {}, listeners: {}, style: {},
    append(...children) { this.children.push(...children); },
    replaceChildren(...children) { this.children = children; },
    contains(target) { return this === target || this.children.some((child) => child?.contains?.(target)); },
    setAttribute() {}, focus() {}, reset() {}, scrollIntoView() {}, click() {},
    addEventListener(type, fn) { (this.listeners[type] ??= []).push(fn); },
    async fire(type, override = {}) {
      for (const fn of this.listeners[type] ?? []) {
        await fn({ preventDefault() {}, target: this, ...override });
      }
    },
  });
  function get(id) {
    if (!nodes.has(id)) nodes.set(id, node(id));
    return nodes.get(id);
  }
  const document = {
    body: { dataset: {} },
    createElement: node,
    getElementById: (id) => id ? get(id) : null,
    querySelector: (s) => get(s.startsWith('#') ? s.slice(1) : s),
    querySelectorAll() { return []; },
    addEventListener() {},
  };
  get('filter').value = 'all';
  const localStorage = {
    getItem(k) { reads.push(k); if(failedReadback===k){failedReadback=null;throw new Error('Readback unavailable')} return memory.get(k) ?? null; },
    setItem(k, v) { writes.push(k); if (full || failedKey === k) throw new Error('QuotaExceededError'); memory.set(k, String(v)); if(failNextReadback===k){failedReadback=k;failNextReadback=null} },
    removeItem: (k) => {writes.push(k);return memory.delete(k)},
  };
  runInNewContext(source, {
    document, localStorage, window: { addEventListener(type, fn) { (windowEvents[type] ??= []).push(fn); } }, navigator,
    location: { protocol: 'http:', hostname: 'test.invalid' },
    crypto: { randomUUID: () => 'sample-' + ++seq },
    confirm: () => true, alert: (msg) => alerts.push(msg),
    URL: { createObjectURL: blob => {downloads.push(blob.value);return 'blob:mock'}, revokeObjectURL() {} },
    Blob: class {constructor(parts){this.value=parts.join('');this.size=Buffer.byteLength(this.value)}}, setTimeout() {},
  }, { filename: page, timeout: 1500 });
  return { get, memory, alerts, reads, writes, downloads, enableLocks: (locked=false) => {navigator.locks={request:(_name,_options,fn)=>Promise.resolve(fn(locked?null:{}))}}, setFull: (value) => { full = value; }, setFailedKey: (value) => { failedKey = value; }, setUncertainKey: (key) => { failNextReadback=key; },
    setNetwork: (online) => { navigator.onLine = online; for (const fn of windowEvents[online ? 'online' : 'offline'] ?? []) fn(); } };
}

test('Budget: no phantom add/delete/settings when browser storage fails', async () => {
  const b = await boot('budget.html');
  const key = 'big-cthu-v2-budget-v1';
  b.get('label').value = 'Facture exemple';
  b.get('amount').value = '48';
  b.get('type').value = 'fixed';
  b.setFull(true);
  await b.get('form').fire('submit');
  assert.equal(b.memory.has(key), false);
  assert.equal(b.get('entries').children.length, 1);
  b.setFull(false);
  await b.get('form').fire('submit');
  assert.equal(JSON.parse(b.memory.get(key)).items.length, 1);
  const deleteButton = b.get('entries').children[0].children[2].children[0];
  b.setFull(true);
  await deleteButton.fire('click');
  assert.equal(JSON.parse(b.memory.get(key)).items.length, 1);
  b.get('balance').value = '999';
  await b.get('saveSettings').fire('click');
  assert.equal(JSON.parse(b.memory.get(key)).balance, 0);
  assert.equal(Number(b.get('balance').value), 0);
  assert.ok(b.alerts.length >= 2);
});

test('Cockpit: no phantom tasks or checkbox changes when storage fails', async () => {
  const h = await boot('index.html');
  const key = 'big-cthu-v2-demo-tasks';
  h.get('newtask').value = 'Priorité exemple';
  h.setFull(true);
  await h.get('taskform').fire('submit');
  assert.equal(h.memory.has(key), false);
  h.setFull(false);
  await h.get('taskform').fire('submit');
  assert.equal(JSON.parse(h.memory.get(key)).length, 1);
  const row = h.get('tasklist').children[0];
  const checkbox = row.children[0].children[0];
  h.setFull(true);
  checkbox.checked = true;
  await checkbox.fire('change');
  assert.equal(checkbox.checked, false);
  assert.equal(JSON.parse(h.memory.get(key))[0].done, false);
  await row.children[1].fire('click');
  assert.equal(JSON.parse(h.memory.get(key)).length, 1);
  assert.ok(h.alerts.length >= 2);
});

test('Cockpit: reject invalid task imports before overwriting local tasks', async () => {
  const h = await boot('index.html');
  const key = 'big-cthu-v2-demo-tasks';
  h.get('newtask').value = 'Tâche conservée';
  await h.get('taskform').fire('submit');
  const file = { size: 250, text: async () => JSON.stringify({ version: 1, tasks: [
    { id: 'duplicate', text: 'A' }, { id: 'duplicate', text: 'B' },
  ] }) };
  await h.get('importfile').fire('change', { target: { files: [file], value: '' } });
  assert.equal(JSON.parse(h.memory.get(key))[0].text, 'Tâche conservée');
  assert.match(h.alerts.at(-1), /Import impossible/);
});

test('Capture: initial write failure is retryable; automatic send stays idempotent', async () => {
  const box = await boot('capture.html');
  const inboxKey = 'big-cthu-v2-inbox-v1';
  const tasksKey = 'big-cthu-v2-demo-tasks';
  box.get('title').value = 'Note fictive';
  box.get('target').value = 'task';
  box.get('due').value = '';
  box.get('notes').value = '';
  box.setFull(true);
  await box.get('form').fire('submit');
  assert.equal(box.memory.has(inboxKey), false);
  assert.equal(box.memory.has(tasksKey), false);
  box.setFull(false);
  await box.get('form').fire('submit');
  assert.equal(JSON.parse(box.memory.get(inboxKey)).length, 1);
  assert.equal(JSON.parse(box.memory.get(tasksKey)).length, 1);
  assert.equal(JSON.parse(box.memory.get(inboxKey))[0].status, 'sent');

  // Simulate a recovered pending inbox entry after a partially written send.
  const pending = JSON.parse(box.memory.get(inboxKey));
  pending[0].status = 'new';
  const retry = await boot('capture.html', {
    [inboxKey]: JSON.stringify(pending), [tasksKey]: box.memory.get(tasksKey),
  });
  retry.setFailedKey(inboxKey);
  let send = retry.get('list').children[0].children[1].children[0];
  await send.fire('click');
  assert.equal(JSON.parse(retry.memory.get(tasksKey)).length, 1);
  assert.equal(JSON.parse(retry.memory.get(inboxKey))[0].status, 'new');
  retry.setFailedKey(null);
  send = retry.get('list').children[0].children[1].children[0];
  await send.fire('click');
  assert.equal(JSON.parse(retry.memory.get(tasksKey)).length, 1);
  assert.equal(JSON.parse(retry.memory.get(inboxKey))[0].status, 'sent');
});

test('Cockpit: report navigator connectivity without claiming cloud synchronization', async () => {
  const h = await boot('index.html');
  assert.match(h.get('networkState').textContent, /Connexion détectée/);
  h.setNetwork(false);
  assert.match(h.get('networkState').textContent, /Réseau absent/);
  h.setNetwork(true);
  assert.match(h.get('networkState').textContent, /sans synchronisation/);
});


test('Coffre V28 : export partiel indépendant quand une préférence est illisible, sans clé professionnelle', async () => {
 const eventsKey='big-cthu-v2-agenda-v1',rpgKey='big-cthu-v2-rpg-v1', excluded='big-cthu-anniversaires-v1',secret='tidel_fixture';
 const events=Array.from({length:5},(_,i)=>({id:String(i),title:'Exemple '+i,date:'2026-12-24',category:'perso'}));
 const initial={[eventsKey]:JSON.stringify(events),[rpgKey]:'invalide',[excluded]:'[]',[secret]:'NE PAS LIRE'};
 const b=await boot('sauvegardes.html',initial);b.reads.length=0;
 await b.get('export').fire('click');
 assert.deepEqual(Object.fromEntries(b.memory),initial);
 assert.ok(!b.reads.includes(excluded)&&!b.reads.includes(secret));
 const a=JSON.parse(b.downloads.at(-1));assert.equal(a.version,28);assert.equal(a.app,'big-cthu-v2-partial-backup');
 assert.deepEqual(Object.keys(a.modules),['events']);assert.deepEqual(a.modules.events,events);
 assert.equal(a.coverage.events,'included');assert.equal(a.coverage.rpg,'invalid');assert.equal(a.coverage.tasks,'absent');
 assert.match(b.get('exportStatus').textContent,/Fichier partiel préparé/);
 const file={size:300,text:async()=>JSON.stringify(a)};
 await b.get('file').fire('change',{target:{files:[file]}});
 assert.match(b.get('preview').textContent,/Fichier valide · V28 · 1 module/);
 assert.equal(b.writes.length,0);
});
test('Coffre V28 : chaque module peut être exporté séparément, les autres explicitement omis',async()=>{
 const b=await boot('sauvegardes.html',{'big-cthu-v2-demo-tasks':'[]','big-cthu-v2-agenda-v1':'[]'});
 b.get('exportSelect').value='tasks';await b.get('export').fire('click');
 const a=JSON.parse(b.downloads.at(-1));assert.deepEqual(Object.keys(a.modules),['tasks']);assert.equal(a.coverage.events,'notSelected');
 assert.equal(a.coverage.rpg,'absent');assert.equal(b.writes.length,0);
});
test('Coffre V28 : un ancien fichier compare 5→0 sans aucune écriture; fichier partiel ou ancien malformé rejeté',async()=>{
 const eventsKey='big-cthu-v2-agenda-v1',tasksKey='big-cthu-v2-demo-tasks';
 const events=Array.from({length:5},(_,i)=>({id:String(i),title:'Exemple '+i,date:'2026-12-24',category:'perso'}));
 const initial={[eventsKey]:JSON.stringify(events),[tasksKey]:'[]'};
 const b=await boot('sauvegardes.html',initial);
 const file=data=>({size:300,text:async()=>JSON.stringify(data)});
 const legacy={app:'big-cthu-v2-backup',version:2,tasks:[],jobs:[],events:[]};
 await b.get('file').fire('change',{target:{files:[file(legacy)]}});
 assert.match(b.get('preview').textContent,/Fichier valide · V2/);
 assert.match(b.get('preview').textContent,/Restauration bloquée/);
 const row=b.get('previewList').children.find(e=>e.children[0].textContent==='Agenda · rendez-vous');
 assert.match(row.children[1].textContent,/5 entrée\(s\) → 0 entrée\(s\)/);assert.match(row.children[2].textContent,/remplacement bloqué/);
 assert.equal(b.writes.length,0);assert.deepEqual(Object.fromEntries(b.memory),initial);
 b.memory.set(eventsKey,JSON.stringify(events.slice(0,4)));
 await b.get('refreshPreview').fire('click');
 assert.match(b.get('previewList').children.find(e=>e.children[0].textContent==='Agenda · rendez-vous').children[1].textContent,/4 entrée\(s\)/);
 await b.get('file').fire('change',{target:{files:[file({...legacy,unknown:[]})]}});
 assert.match(b.get('preview').textContent,/Import impossible.*Rubrique inconnue/);assert.equal(b.get('previewList').children.length,0);
 await b.get('export').fire('click');const a=JSON.parse(b.downloads.at(-1));
 a.coverage.events='absent';await b.get('file').fire('change',{target:{files:[file(a)]}});
 assert.match(b.get('preview').textContent,/Import impossible.*Module invalide/);assert.equal(b.writes.length,0);
});
test('Coffre V28 : sélection de fichier concurrente ne ressuscite pas une ancienne prévisualisation',async()=>{
 const b=await boot('sauvegardes.html');let done;
 const slow={size:100,text:()=>new Promise(resolve=>{done=resolve})};
 const reading=b.get('file').fire('change',{target:{files:[slow]}});
 await b.get('file').fire('change',{target:{files:[]}});
 done(JSON.stringify({app:'big-cthu-v2-backup',version:1,tasks:[],jobs:[]}));await reading;
 assert.match(b.get('preview').textContent,/Aucun fichier sélectionné/);assert.equal(b.writes.length,0);
});
test('Coffre: invalid backup leaves local data unchanged', async () => {
  const b = await boot('sauvegardes.html');
  const key = 'big-cthu-v2-demo-tasks';
  b.memory.set(key, JSON.stringify([{ id: 'old', text: 'Garder', done: false }]));
  const file = { size: 150, text: async () => JSON.stringify({
    app: 'big-cthu-v2-backup', version: 1,
    tasks: [{ id: 'dupe', text: 'A', done: false }, { id: 'dupe', text: 'B', done: false }], jobs: [],
  }) };
  await b.get('file').fire('change', { target: { files: [file] } });
  assert.match(b.get('preview').textContent, /Import impossible/);
  assert.equal(b.writes.length,0);
  assert.equal(JSON.parse(b.memory.get(key))[0].text, 'Garder');
});

test('Agenda V381 : repères du jour, résultat exact hors filtre, données inchangées hors ajout volontaire',async()=>{
 const key='big-cthu-v2-agenda-v1',now=new Date(),date=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
 const old={id:'a',title:'Fictif antérieur',date,time:'',category:'perso',notes:'',extra:'kept'};
 const a=await boot('agenda.html',{[key]:JSON.stringify([old])});
 assert.match(a.get('agendaQuickSummary').textContent,/Aujourd’hui : 1 · À venir : 1/);
 a.get('filter').value='today';await a.get('filter').fire('change');
 a.get('title').value='Fictif historique';a.get('date').value='2026-01-01';a.get('time').value='';a.get('category').value='perso';a.get('notes').value='';
 await a.get('form').fire('submit');
 const result=JSON.parse(a.memory.get(key));assert.deepEqual(result[0],old);assert.equal(result.length,2);assert.equal(a.get('filter').value,'today');
 assert.equal(a.get('eventResult').hidden,false);assert.equal(a.get('events').children.length,1);const writes=a.writes.length;
 await a.get('eventResult').fire('click');assert.equal(a.get('filter').value,'all');assert.equal(a.get('events').children.length,2);assert.equal(a.get('events').children.filter(e=>e.className.includes('is-focused')).length,1);assert.equal(a.writes.length,writes);
 const broken=await boot('agenda.html',{[key]:'bad'});assert.match(broken.get('agendaQuickSummary').textContent,/pas de total fiable/);assert.equal(broken.get('upcoming').textContent,'—');assert.equal(broken.memory.get(key),'bad');
});
test('Agenda: failed saves cannot create or remove ghost events', async () => {
  const a = await boot('agenda.html');
  const key = 'big-cthu-v2-agenda-v1';
  a.get('title').value = 'Rendez-vous fictif';
  a.get('date').value = '2026-12-01';
  a.get('time').value = '08:30';
  a.get('category').value = 'perso';
  a.get('notes').value = 'Sans donnée sensible';
  a.setFull(true);
  await a.get('form').fire('submit');
  assert.equal(a.memory.has(key), false);
  assert.equal(a.get('title').value, 'Rendez-vous fictif');
  a.setFull(false);
  await a.get('form').fire('submit');
  assert.equal(JSON.parse(a.memory.get(key)).length, 1);
  const article = a.get('events').children[0];
  const deleteButton = article.children.at(-1).children[0];
  a.setFull(true);
  await deleteButton.fire('click');
  assert.equal(JSON.parse(a.memory.get(key)).length, 1);
  a.setFull(false);
  await deleteButton.fire('click');
  assert.equal(JSON.parse(a.memory.get(key)).length, 0);
  assert.ok(a.alerts.length >= 2);
});

test('Maison: reject quota, restore status selection and preserve data on invalid import', async () => {
  const m = await boot('maison.html');
  const key = 'big-cthu-v2-maison-v1';
  m.get('name').value = 'Réparer une fenêtre';
  m.get('amount').value = '120';
  m.get('room').value = 'Salon';
  m.get('priority').value = 'normale';
  m.get('due').value = '';
  m.get('notes').value = '';
  m.setFull(true);
  await m.get('form').fire('submit');
  assert.equal(m.memory.has(key), false);
  m.setFull(false);
  await m.get('form').fire('submit');
  assert.equal(JSON.parse(m.memory.get(key)).length, 1);
  const article = m.get('jobs').children[0];
  const status = article.children.at(-1).children[0];
  status.value = 'doing';
  m.setFull(true);
  await status.fire('change');
  assert.equal(status.value, 'todo');
  assert.equal(JSON.parse(m.memory.get(key))[0].status, 'todo');
  m.setFull(false);
  const file = { size: 300, text: async () => JSON.stringify({ app: 'big-cthu-maison', version: 1, jobs: [
    { id: 'dupe', name: 'Un', amount: 30, status: 'todo' },
    { id: 'dupe', name: 'Deux', amount: 40, status: 'todo' },
  ] }) };
  await m.get('file').fire('change', { target: { files: [file], value: '' } });
  assert.equal(JSON.parse(m.memory.get(key)).length, 1);
  assert.match(m.alerts.at(-1), /Import impossible/);
  m.setFull(true);
  const remove = article.children.at(-1).children.find((child) => child.textContent === 'Supprimer');
  assert.ok(remove, 'le bouton Supprimer doit rester présent');
  await remove.fire('click');
  assert.equal(JSON.parse(m.memory.get(key)).length, 1);
  assert.ok(m.alerts.length >= 3);
});

test('Équipements: no phantom additions or deletions after quota failure', async () => {
  const e = await boot('equipements.html');
  const key = 'big-cthu-v2-equipments-v1';
  e.get('name').value = 'Équipement fictif';
  e.get('room').value = 'Atelier';
  e.get('ref').value = '';
  e.get('warranty').value = '';
  e.get('maintenance').value = '';
  e.get('notes').value = '';
  e.setFull(true);
  await e.get('form').fire('submit');
  assert.equal(e.memory.has(key), false);
  e.setFull(false);
  await e.get('form').fire('submit');
  assert.equal(JSON.parse(e.memory.get(key)).length, 1);
  const card = e.get('list').children[0];
  e.setFull(true);
  await card.children.at(-1).children[0].fire('click');
  assert.equal(JSON.parse(e.memory.get(key)).length, 1);
  assert.ok(e.alerts.length >= 2);
});

test('Entretiens: completion is not recorded when storage fails; imported duplicates are deduplicated', async () => {
  const m = await boot('entretiens.html');
  const key = 'big-cthu-v2-maintenance-v1';
  m.get('title').value = 'Révision fictive';
  m.get('category').value = 'Maison';
  m.get('interval').value = '12';
  m.get('next').value = '2026-12-01';
  m.setFull(true);
  await m.get('form').fire('submit');
  assert.equal(m.memory.has(key), false);
  m.setFull(false);
  await m.get('form').fire('submit');
  assert.equal(JSON.parse(m.memory.get(key)).length, 1);
  const item = m.get('list').children[0];
  const done = item.children.find(x => x.id === 'details' && x.children[0].textContent.includes('Déclarer un entretien')).children[1];
  m.setFull(true);
  await done.fire('submit');
  assert.deepEqual(JSON.parse(m.memory.get(key))[0].history, []);
  assert.match(m.get('maintenanceStatus').textContent, /non confirmé/);
  m.setFull(false);
  await done.fire('submit');
  assert.equal(JSON.parse(m.memory.get(key))[0].history.length, 1);
  const file = { size: 300, text: async () => JSON.stringify({ rec: [
    { t: 'Fenêtres', cat: 'Maison', every: 12, next: '2026-12-01' },
    { t: 'Fenêtres', cat: 'Maison', every: 12, next: '2026-12-01' },
  ] }) };
  await m.get('file').fire('change', { target: { files: [file] } });
  assert.match(m.get('preview').textContent, /1 à ajouter/);
  assert.equal(m.memory.has(key), true);
});

test('Dépenses Maison: do not alter the ledger if a write is refused', async () => {
  const d = await boot('depenses-maison.html');
  const key = 'big-cthu-v2-house-expenses-v1';
  d.get('date').value = new Date().toISOString().slice(0, 10);
  d.get('amount').value = '25.50';
  d.get('category').value = 'Travaux';
  d.get('note').value = 'Achat fictif';
  d.setFull(true);
  await d.get('form').fire('submit');
  assert.equal(d.memory.has(key), false);
  d.setFull(false);
  await d.get('form').fire('submit');
  assert.equal(JSON.parse(d.memory.get(key)).length, 1);
  const card = d.get('list').children[0];
  d.setFull(true);
  await card.children.at(-1).fire('click');
  assert.equal(JSON.parse(d.memory.get(key)).length, 1);
  assert.ok(d.alerts.length >= 2);
});

test('Cockpit: find tentacules without accents and respect current profile', async () => {
  const h = await boot('index.html',{'big-cthu-cockpit-view-v1':'"full"'});
  const lookup = h.get('tentacleSearch');
  assert.match(h.get('tentacleCount').textContent, /essentiels/);
  lookup.value = 'musique';
  await lookup.fire('input');
  assert.equal(h.get('tiles').children.length, 1);
  assert.match(h.get('tiles').children[0].children[1].textContent, /Musique/);
  lookup.value = 'infirmiere';
  await lookup.fire('input');
  assert.equal(h.get('tiles').children.length, 1);
  assert.match(h.get('tiles').children[0].textContent, /Aucun outil trouvé/);
  lookup.value = 'tournee';
  await lookup.fire('input');
  const protectedTile = () => h.get('tiles').children.some((tile) => tile.href?.startsWith('./tournee-complete.html'));
  assert.equal(protectedTile(), true);
  await h.get('profile').fire('click');
  assert.equal(protectedTile(), false);
  await h.get('tentacleReset').fire('click');
  assert.match(h.get('tentacleCount').textContent, /essentiels/);
});

test('Registre Maison: preserve records after quota errors and deduplicate historical IDs', async () => {
  const key = 'big-cthu-v2-house-register-v1';
  const old = { id: 'existing', kind: 'history', title: 'Travaux antérieurs', category: 'Maison', note: '', reference: '', unit: '', date: '2026-10-01', cost: 50, reading: 0 };
  const m = await boot('registre-maison.html', { [key]: JSON.stringify([old]) });
  assert.equal(m.get('list').children.length, 1);
  const del = m.get('list').children[0].children.at(-1);
  m.setFull(true);
  await del.fire('click');
  assert.equal(JSON.parse(m.memory.get(key)).length, 1);
  m.setFull(false);
  const file = { size: 300, text: async () => JSON.stringify({ hist: [
    { id: 'repeat', type: 'Toiture', date: '2026-10-01', cout: 12 },
    { id: 'repeat', type: 'Toiture', date: '2026-10-01', cout: 12 },
  ] }) };
  await m.get('file').fire('change', { target: { files: [file] } });
  assert.match(m.get('preview').textContent, /1 nouvelle/);
  assert.ok(m.alerts.length >= 1);
});

test('Contrats: reject phantom add/delete when storage is full', async () => {
  const c = await boot('contrats.html');
  const key = 'big-cthu-v2-contracts-v1';
  c.get('title').value = 'Contrat fictif';
  c.get('category').value = 'Assurance';
  c.get('provider').value = '';
  c.get('due').value = '2026-12-01';
  c.get('amount').value = '35';
  c.get('status').value = 'Actif';
  c.get('notes').value = '';
  c.setFull(true);
  await c.get('form').fire('submit');
  assert.equal(c.memory.has(key), false);
  c.setFull(false);
  await c.get('form').fire('submit');
  assert.equal(JSON.parse(c.memory.get(key)).length, 1);
  c.setFull(true);
  await c.get('list').children[0].children.at(-1).fire('click');
  assert.equal(JSON.parse(c.memory.get(key)).length, 1);
  assert.ok(c.alerts.length >= 2);
});

test('Consommations: cannot lose a meter reading on failed local write', async () => {
  const c = await boot('consommations.html');
  const key = 'big-cthu-v2-meter-trends-v1';
  c.get('meter').value = 'Électricité';
  c.get('date').value = '2026-12-01';
  c.get('reading').value = '234';
  c.get('unit').value = 'kWh';
  c.get('note').value = '';
  c.setFull(true);
  await c.get('form').fire('submit');
  assert.equal(c.memory.has(key), false);
  c.setFull(false);
  await c.get('form').fire('submit');
  assert.equal(JSON.parse(c.memory.get(key)).length, 1);
  c.setFull(true);
  await c.get('list').children[0].children.at(-1).fire('click');
  assert.equal(JSON.parse(c.memory.get(key)).length, 1);
  assert.ok(c.alerts.length >= 2);
});

test('Cockpit: accès rapides persistants et isolation des données métier', async () => {
  const h=await boot('index.html',{'big-cthu-cockpit-view-v1':'"full"'});
  const key='big-cthu-v2-favorites-v1';
  assert.equal(h.get('favoriteLinks').children.length,3);
  assert.equal(h.get('favoriteLinks').children[0].href,'./tournee-complete.html');
  h.get('favoriteSelect').value='voyages';
  await h.get('favoriteAdd').fire('click');
  assert.deepEqual(JSON.parse(h.memory.get(key)),['tour','agenda','budget','voyages']);
  assert.equal(h.get('favoriteLinks').children.length,4);
  assert.equal(h.memory.has('tidel_Pl'),false,'Favoris ne touchent pas au stockage clinique');
  const fresh=await boot('index.html',{[key]:h.memory.get(key),'big-cthu-cockpit-view-v1':'"full"'});
  assert.equal(fresh.get('favoriteLinks').children.length,4);
  assert.equal(fresh.get('favoriteLinks').children[3].href,'./voyages.html');
  const remove=fresh.get('favoriteRemovals').children[3];
  await remove.fire('click');
  assert.equal(JSON.parse(fresh.memory.get(key)).includes('voyages'),false);
});

test('Cockpit: échec de stockage conserve les favoris visibles', async () => {
  const h=await boot('index.html',{'big-cthu-cockpit-view-v1':'"full"'});
  h.setFull(true);
  h.get('favoriteSelect').value='cantine';
  await h.get('favoriteAdd').fire('click');
  assert.equal(h.get('favoriteLinks').children.length,3);
  assert.match(h.get('favoriteStatus').textContent,/impossible/);
  assert.equal(h.memory.has('big-cthu-v2-favorites-v1'),false);
});

test('Tournée: les deux versions locales restent distinctes et sans promesse de synchronisation', async () => {
  const base=new URL('../big-cthu-beta/',import.meta.url);
  const [home,original,complete]=await Promise.all(['index.html','tournee.html','tournee-complete.html'].map(x=>readFile(new URL(x,base),'utf8')));
   assert.match(home,/b\.href='\.\/tournee-complete\.html'/);
   assert.match(home,/\['tour','Tournée \(chiffrée\)','tournee-complete\.html'\]/);
  for(const code of [original,complete]){
    assert.match(code,/Aucune synchronisation automatique entre appareils/);
    assert.doesNotMatch(code,/se synchroniseront au retour du réseau/);
  }
  assert.match(complete,/AES-GCM/);
  assert.match(complete,/id="tour-import"/);
  assert.match(original,/function importAll\(/);
});

test('Coffre V25: compte les favoris du cockpit sans accéder aux données Tournée',async()=>{
 const key='big-cthu-v2-favorites-v1';
 const c=await boot('sauvegardes.html',{[key]:JSON.stringify(['tour','tourfull','coffre'])});
 const row=c.get('coverageList').children.find(e=>e.children[0].textContent==='Favoris du cockpit');
 assert.match(row.children[1].textContent,/3 entrée/);
 assert.equal(c.memory.has('tidel_Pl'),false);
 const broken=await boot('sauvegardes.html',{[key]:JSON.stringify(['tour','tour','other'])});
 assert.match(broken.get('counts').textContent,/1 illisible/);
 assert.match(broken.get('coverageList').children.find(e=>e.children[0].textContent==='Favoris du cockpit').children[1].textContent,/Illisible/);
});
test('Coffre V28 : favoris et versions antérieures conservés, aucune restauration générale',async()=>{
 const html=await readFile(new URL('../big-cthu-beta/sauvegardes.html',import.meta.url),'utf8');
 assert.match(html,/Schéma V28 partiel/);
 assert.match(html,/version:28/);
 assert.match(html,/if\(data.version>=25\)/);
 assert.match(html,/validFavorites\(data.favorites\)/);
 assert.match(html,/field:'favorites',key:FAVORITES,valid:validFavorites/);
 assert.match(html,/field:'actionFavorites',key:ACTION_PINS,valid:validActionPins/);
 assert.match(html,/20,21,22,23,24,25,26,27/);
 assert.doesNotMatch(html,/localStorage\.(setItem|removeItem|clear)\(/);
});

test('Cockpit: un accès principal sécurisé et une passerelle pour exporter l ancienne version',async()=>{
 const html=await readFile(new URL('../big-cthu-beta/index.html',import.meta.url),'utf8');
 const legacy=html.match(/<a href="\.\/tournee\.html" id="tourneeLegacyExport"[^>]*>([\s\S]*?)<\/a>/);
 const secure=html.match(/<a href="\.\/tournee-complete\.html" id="openTourneeSecure">([\s\S]*?)<\/a>/);
 assert.ok(legacy,'Ancienne version accessible pour exporter');
 assert.ok(secure,'Tournée chiffrée est le seul accès principal');
 assert.doesNotMatch(html,/id="openTourneeCurrent"/);
 assert.match(legacy[1],/exporter/);
 assert.match(secure[1],/Version complète chiffrée/);
 assert.match(html,/Aucun transfert automatique/);
 assert.doesNotMatch(html,/autoImportTournee|syncTourneePatients/);
});

test('V183: Maison follows only open jobs by default, with completed jobs safely retrievable',async()=>{
 const key='big-cthu-v2-maison-v1';
 const rows=[
  {id:'done',name:'Archive fictive',room:'',notes:'',priority:'haute',amount:0,status:'done',due:''},
  {id:'doing',name:'Chantier en cours',room:'',notes:'',priority:'normale',amount:0,status:'doing',due:''},
  {id:'todo',name:'À démarrer',room:'',notes:'',priority:'normale',amount:0,status:'todo',due:''}
 ];
 const raw=JSON.stringify(rows);
 const h=await boot('maison.html',{[key]:raw});
 h.get('filter').value='open';
 await h.get('filter').fire('change');
 assert.equal(h.get('jobs').children.length,2);
 assert.equal(h.get('jobs').children[0].children[0].children[0].children[0].textContent,'Chantier en cours');
 assert.equal(h.get('total').textContent,3);
 h.get('filter').value='all';
 await h.get('filter').fire('change');
 assert.equal(h.get('jobs').children.length,3);
 h.get('filter').value='done';
 await h.get('filter').fire('change');
 assert.equal(h.get('jobs').children.length,1);
 assert.equal(h.memory.get(key),raw);
});

const eqKey='big-cthu-v2-equipments-v1';
const eqRow=(id,fields={})=>({id,name:'Équipement '+id,room:'Cuisine',ref:'Ref 42',warranty:'',maintenance:'',notes:'Valeur fictive',...fields});
function eqDate(offset){
 const d=new Date();d.setDate(d.getDate()+offset);
 return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
}
test('Équipements : corriger une fiche sans modifier son ID, les champs inconnus ou les autres fiches',async()=>{
 const original=eqRow('a',{unknown:{carton:'à conserver'}}),other=eqRow('b');
 const e=await boot('equipements.html',{[eqKey]:JSON.stringify([original,other])});
 const edit=e.get('list').children[0].children.at(-1).children[1];
 await edit.fire('click');assert.equal(e.get('name').value,original.name);
 e.get('ref').value='Nouvelle référence';e.get('notes').value='56 × 58 × 56 cm';
 e.setFull(true);await e.get('form').fire('submit');
 assert.deepEqual(JSON.parse(e.memory.get(eqKey)),[original,other]);assert.equal(e.get('notes').value,'56 × 58 × 56 cm');
 e.setFull(false);await e.get('form').fire('submit');
 assert.deepEqual(JSON.parse(e.memory.get(eqKey)),[{...original,ref:'Nouvelle référence',notes:'56 × 58 × 56 cm'},other]);
 assert.equal(e.get('form-heading').textContent,'Nouvel équipement');assert.equal(e.get('name').value,'');
});
test('Équipements : échéances locales, recherche avec accents et termes multiples, fiche à copier',async()=>{
 const a=eqRow('a',{name:'Chaudière fictive',maintenance:eqDate(-1),notes:'Sous-sol'});
 const b=eqRow('b',{name:'Four fictif',maintenance:eqDate(1),warranty:eqDate(30),notes:'Dimensions 55 cm'});
 const c=eqRow('c',{name:'Écran fictif',warranty:eqDate(-2)});
 const e=await boot('equipements.html',{[eqKey]:JSON.stringify([a,b,c])});
 assert.match(e.get('deadlines').textContent,/1 entretien\(s\) en retard · 1 à faire dans les 30 jours · 1 garantie/);
 const names=()=>e.get('list').children.filter(x=>x.className==='entry').map(x=>x.children[0].textContent);
 for(const [filter,want] of [['late',[a.name]],['maint',[b.name]],['warranty',[b.name]],['expired',[c.name]],['all',[a.name,b.name,c.name]]]){
  e.get('filter').value=filter;await e.get('filter').fire('change');assert.deepEqual(names(),want)
 }
 e.get('query').value='chaudiere sous-sol';await e.get('query').fire('input');assert.deepEqual(names(),[a.name]);
 await e.get('list').children[0].children.at(-1).children[2].fire('click');
 assert.match(e.get('copy-text').value,/Chaudière fictive\nPièce : Cuisine\nRéférence : Ref 42/);assert.match(e.get('copy-text').value,/Sous-sol/);
 assert.equal(e.get('copy-panel').hidden,false);assert.deepEqual(JSON.parse(e.memory.get(eqKey)),[a,b,c]);
});
test('Équipements : ne jamais écraser une fiche concurrente, garder le brouillon et les nouvelles fiches ailleurs',async()=>{
 const a=eqRow('a'),e=await boot('equipements.html',{[eqKey]:JSON.stringify([a])});
 await e.get('list').children[0].children.at(-1).children[1].fire('click');
 e.get('name').value='Mon brouillon';
 const external={...a,name:'Autre onglet'},newRow=eqRow('b');
 e.memory.set(eqKey,JSON.stringify([external,newRow]));
 await e.get('form').fire('submit');assert.equal(e.get('name').value,'Mon brouillon');
 assert.match(e.get('status').textContent,/changé ailleurs/);assert.deepEqual(JSON.parse(e.memory.get(eqKey)),[external,newRow]);
 await e.get('cancel').fire('click');assert.equal(e.get('name').value,'');
 const card=e.get('list').children.find(x=>x.children[0].textContent===external.name);
 await card.children.at(-1).children[1].fire('click');e.get('ref').value='Correction vérifiée';
 const extra=eqRow('c');e.memory.set(eqKey,JSON.stringify([external,newRow,extra]));
 await e.get('form').fire('submit');assert.deepEqual(JSON.parse(e.memory.get(eqKey)),[{...external,ref:'Correction vérifiée'},newRow,extra]);
});
test('Équipements : doublons, stockage corrompu et fiche changée avant suppression ne perdent aucun octet',async()=>{
 const a=eqRow('a');
 for(const seed of ['{corrompu',JSON.stringify([a,a]),JSON.stringify([a,{invalid:1}])]){
  const e=await boot('equipements.html',{[eqKey]:seed});e.get('name').value='Nouvelle fiche';
  await e.get('form').fire('submit');assert.equal(e.memory.get(eqKey),seed);assert.match(e.get('status').textContent,/Aucune modification autorisée/);
 }
 const e=await boot('equipements.html',{[eqKey]:JSON.stringify([a])});
 const del=e.get('list').children[0].children.at(-1).children[0];
 const changed={...a,notes:'Modifié ailleurs'};e.memory.set(eqKey,JSON.stringify([changed]));
 await del.fire('click');assert.deepEqual(JSON.parse(e.memory.get(eqKey)),[changed]);assert.match(e.get('status').textContent,/aucune suppression/);
});
test('Équipements : une date invalide ancienne n’est pas effacée par une correction sans rapport',async()=>{
 const original=eqRow('a',{maintenance:'2026-02-31'});
 const e=await boot('equipements.html',{[eqKey]:JSON.stringify([original])});
 await e.get('list').children[0].children.at(-1).children[1].fire('click');
 assert.match(e.get('status').textContent,/date ancienne est illisible/);
 // Native date inputs render invalid legacy calendar dates as blank.
 e.get('maintenance').value='';e.get('ref').value='Modèle retrouvé';await e.get('form').fire('submit');
 assert.deepEqual(JSON.parse(e.memory.get(eqKey)),[{...original,ref:'Modèle retrouvé'}]);
 await e.get('list').children[0].children.at(-1).children[1].fire('click');
 e.get('maintenance').value='2027-01-15';await e.get('form').fire('submit');
 assert.deepEqual(JSON.parse(e.memory.get(eqKey)),[{...original,ref:'Modèle retrouvé',maintenance:'2027-01-15'}]);
});

const mealKey='big-cthu-v2-meals-v1';
function mealDay(offset){
 const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()-(d.getDay()+6)%7+offset);
 return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
}
const mealRow=(id,fields={})=>({id,date:mealDay(0),meal:'Dîner',recipe:'Repas fictif '+id,portions:'2',ingredients:'Oignons 2',status:'Prévu',...fields});
const mealCards=e=>e.get('entries').children.filter(x=>x.className==='item');
const mealNames=e=>mealCards(e).map(x=>x.children[0].textContent);
const mealShopping=e=>e.get('shopping').children.filter(x=>x.className==='shoppingItem').map(x=>x.textContent);
test('Repas : courses limitées à la semaine choisie, même depuis la recherche ou l’historique',async()=>{
 const current=mealRow('current',{ingredients:'Œufs 6\nTomate 2'}),last=mealRow('last',{date:mealDay(-1),ingredients:'Ancienne pomme'}),next=mealRow('next',{date:mealDay(7),ingredients:'Futur concombre'}),same=mealRow('sun',{date:mealDay(6),ingredients:'Œufs 6\nTomate 4'}),prepared=mealRow('done',{status:'Préparé',ingredients:'Non nécessaire'});
 const e=await boot('repas.html',{[mealKey]:JSON.stringify([last,next,current,same,prepared])});
 assert.deepEqual(mealShopping(e),['Œufs 6','Tomate 2','Tomate 4']);
 e.get('search').value='Fictif current';await e.get('search').fire('input');
 assert.deepEqual(mealNames(e),[current.recipe]);assert.deepEqual(mealShopping(e),['Œufs 6','Tomate 2','Tomate 4']);
 e.get('search').value='';await e.get('search').fire('input');await e.get('history-mode').fire('click');
 assert.equal(mealCards(e).length,5);assert.deepEqual(mealShopping(e),['Œufs 6','Tomate 2','Tomate 4']);
 await e.get('next-week').fire('click');assert.deepEqual(mealNames(e),[next.recipe]);assert.deepEqual(mealShopping(e),['Futur concombre']);
 await e.get('copyShopping').fire('click');assert.equal(e.get('shopping-text').value,'Futur concombre');
 await e.get('prev-week').fire('click');assert.deepEqual(mealShopping(e),['Œufs 6','Tomate 2','Tomate 4']);assert.match(e.get('shopping-message').textContent,/actualisée/);
 await e.get('prev-week').fire('click');assert.deepEqual(mealShopping(e),['Ancienne pomme']);
 await e.get('current-week').fire('click');assert.deepEqual(mealShopping(e),['Œufs 6','Tomate 2','Tomate 4']);
 assert.deepEqual(JSON.parse(e.memory.get(mealKey)),[last,next,current,same,prepared]);
});
test('Repas : préparer et remettre en prévu changent seulement le statut, sans fausse écriture après quota',async()=>{
 const row=mealRow('a',{unknown:{safe:true},ingredients:'Œufs 6'}),other=mealRow('b',{date:mealDay(7)});
 const seed=JSON.stringify([row,other]),e=await boot('repas.html',{[mealKey]:seed});
 const action=()=>mealCards(e)[0].children.at(-1).children[0];
 e.setFull(true);await action().fire('click');assert.equal(e.memory.get(mealKey),seed);assert.deepEqual(mealShopping(e),['Œufs 6']);
 e.setFull(false);await action().fire('click');assert.deepEqual(JSON.parse(e.memory.get(mealKey)),[{...row,status:'Préparé'},other]);assert.deepEqual(mealShopping(e),[]);
 await action().fire('click');assert.deepEqual(JSON.parse(e.memory.get(mealKey)),[row,other]);assert.deepEqual(mealShopping(e),['Œufs 6']);
});
test('Repas : correction du plat et report de semaine préservent les autres champs et repas concurrent ajoutés',async()=>{
 const base=mealRow('a',{oldField:55}),other=mealRow('b',{date:mealDay(8)});
 const e=await boot('repas.html',{[mealKey]:JSON.stringify([base,other])});
 await mealCards(e)[0].children.at(-1).children[1].fire('click');
 e.get('date').value=mealDay(7);e.get('recipe').value='Soupe à corriger';
 const newRow=mealRow('c',{date:mealDay(8)});e.memory.set(mealKey,JSON.stringify([base,other,newRow]));
 e.setFull(true);await e.get('form').fire('submit');assert.equal(e.get('recipe').value,'Soupe à corriger');assert.deepEqual(JSON.parse(e.memory.get(mealKey)),[base,other,newRow]);
 e.setFull(false);await e.get('form').fire('submit');
 assert.deepEqual(JSON.parse(e.memory.get(mealKey)),[{...base,date:mealDay(7),recipe:'Soupe à corriger'},other,newRow]);
 assert.equal(e.get('meal-form-heading').textContent,'Nouvelle entrée');assert.ok(mealNames(e).includes('Soupe à corriger'));
});
test('Repas : conflit ou stock corrompu ne détruit ni brouillon ni données',async()=>{
 const a=mealRow('a'),e=await boot('repas.html',{[mealKey]:JSON.stringify([a])});
 await mealCards(e)[0].children.at(-1).children[1].fire('click');
 e.get('recipe').value='Mon brouillon';
 const ext={...a,recipe:'Autre onglet'};e.memory.set(mealKey,JSON.stringify([ext]));
 await e.get('form').fire('submit');assert.equal(e.get('recipe').value,'Mon brouillon');assert.deepEqual(JSON.parse(e.memory.get(mealKey)),[ext]);assert.match(e.get('meal-status').textContent,/brouillon est conservé/);
 await e.get('cancel-meal').fire('click');
 const del=mealCards(e)[0].children.at(-1).children[2];
 const newer={...ext,portions:'4'};e.memory.set(mealKey,JSON.stringify([newer]));await del.fire('click');assert.deepEqual(JSON.parse(e.memory.get(mealKey)),[newer]);
 for(const malformed of ['{corrompu',JSON.stringify([a,a]),JSON.stringify([a,{invalid:1}])]){
  const m=await boot('repas.html',{[mealKey]:malformed});m.get('recipe').value='Nouvelle recette';
  await m.get('form').fire('submit');assert.equal(m.memory.get(mealKey),malformed);assert.match(m.get('meal-status').textContent,/Aucune modification autorisée/);
 }
});

test('Cockpit V379: préférence absente ou corrompue ne révèle pas les anciens raccourcis et ne change aucune donnée',async()=>{
 const V='big-cthu-cockpit-view-v1', F='big-cthu-v2-favorites-v1', other='big-cthu-v2-agenda-v1', initial={[F]:'["tour","agenda","academy"]',[other]:'[]','other-app':'{}'};
 const h=await boot('index.html',initial);
 assert.equal(h.get('cockpitIntro').hidden,false);assert.equal(h.get('cockpitLocalDock').hidden,true);
 assert.ok(h.get('favoriteLinks').children.every(x=>!String(x.href).includes('tournee')&&!String(x.href).includes('chatgpt.site')));
 assert.deepEqual(Object.fromEntries(h.memory),initial);assert.equal(h.writes.length,0);
 await h.get('cockpitViewLocal').fire('click');
 assert.equal(h.get('cockpitIntro').hidden,true);assert.equal(h.memory.get(V),'"local"');
 assert.deepEqual(h.writes,[V]);assert.deepEqual(Object.fromEntries(h.memory),{...initial,[V]:'"local"'});
 await h.get('cockpitViewFull').fire('click');assert.equal(h.memory.get(V),'"full"');assert.equal(h.get('favoriteLinks').children.length,3);assert.deepEqual(h.writes,[V,V]);
 const broken=await boot('index.html',{...initial,[V]:'broken'});
 assert.equal(broken.get('cockpitViewFull').disabled,true);await broken.get('cockpitViewFull').fire('click');
 assert.equal(broken.get('cockpitIntro').hidden,true);assert.equal(broken.get('cockpitLocalWelcome').hidden,false);assert.equal(broken.memory.get(V),'broken');assert.equal(broken.writes.length,0);
});
test('Cockpit: choix guidé sans écriture au brouillon, enregistrement explicite et retrait sans perte', async()=>{
 const key='big-cthu-v2-favorites-v1',other='big-cthu-v2-agenda-v1',initial=JSON.stringify(['discobinch','tourfull','agenda']);
 const h=await boot('index.html',{[key]:initial,[other]:'[{"id":"fictif","title":"Événement fictif"}]','big-cthu-cockpit-view-v1':'"full"'});
 const panel=h.get('favoriteSettings');panel.open=true;await panel.fire('toggle');
 const card=id=>h.get('favoriteGuideCards').children.find(x=>x.dataset.favorite===id);
 assert.equal(card('agenda').children[0].checked,true);
 card('maison').children[0].checked=true;await card('maison').children[0].fire('change');
 assert.equal(h.memory.get(key),initial);assert.equal(h.get('favoriteLinks').children.length,3);
 await h.get('favoriteGuideCancel').fire('click');
 assert.equal(h.memory.get(key),initial);
 panel.open=true;await panel.fire('toggle');
 card('agenda').children[0].checked=false;await card('agenda').children[0].fire('change');
 card('maison').children[0].checked=true;await card('maison').children[0].fire('change');
 await h.get('favoriteGuideSave').fire('click');
 assert.deepEqual(JSON.parse(h.memory.get(key)),['discobinch','tour','maison']);
 assert.equal(h.memory.get(other),'[{"id":"fictif","title":"Événement fictif"}]');
});
test('Cockpit: choix guidé périmé ou inconnu ne remplace jamais les préférences', async()=>{
 const key='big-cthu-v2-favorites-v1';
 const h=await boot('index.html',{[key]:'["agenda"]'});
 h.get('favoriteSettings').open=true;await h.get('favoriteSettings').fire('toggle');
 const card=h.get('favoriteGuideCards').children.find(x=>x.dataset.favorite==='maison');card.children[0].checked=true;await card.children[0].fire('change');
 h.memory.set(key,'["budget"]');
 await h.get('favoriteGuideSave').fire('click');assert.equal(h.memory.get(key),'["budget"]');assert.equal(h.get('favoriteGuideSave').disabled,true);
 await h.get('favoriteGuideReset').fire('click');assert.equal(h.get('favoriteGuideSave').disabled,false);
 const broken=await boot('index.html',{[key]:'["future-unknown"]'});
 broken.get('favoriteSettings').open=true;await broken.get('favoriteSettings').fire('toggle');
 assert.equal(broken.get('favoriteGuideSave').disabled,true);await broken.get('favoriteGuideSave').fire('click');assert.equal(broken.memory.get(key),'["future-unknown"]');
});

test('Coffre V27: accepte les vingt raccourcis réels dont Discobinch, Kitchen et WoW',async()=>{
 const key='big-cthu-v2-favorites-v1';const c=await boot('sauvegardes.html',{[key]:JSON.stringify(['discobinch','kitchen','spartiate','academy','anniversaires','wow-companion','wow-librevent','wow-cuir-moyen'])});
 assert.match(c.get('coverageList').children.find(e=>e.children[0].textContent==='Favoris du cockpit').children[1].textContent,/8 entrée/);
});


test('Priorités : une édition garde ID, coche, champs nouveaux et bloque un instantané périmé',async()=>{
 const key='big-cthu-v2-demo-tasks',a={id:'a',text:'Fictive',done:false,extra:'keep'},other={id:'b',text:'Autre',done:false};
 const h=await boot('index.html',{[key]:JSON.stringify([a])});await h.get('tasklist').children[0].children[2].fire('click');h.get('newtask').value='Corrigée';h.memory.set(key,JSON.stringify([a,other]));await h.get('taskform').fire('submit');assert.equal(h.get('newtask').value,'Corrigée');assert.deepEqual(JSON.parse(h.memory.get(key)),[a,other]);await h.get('priorityReload').fire('click');await h.get('taskform').fire('submit');assert.deepEqual(JSON.parse(h.memory.get(key)),[{...a,text:'Corrigée'},other]);
});
test('Agenda : modifier sans recréer, conflit sur événement cible garde brouillon et donnée externe',async()=>{
 const key='big-cthu-v2-agenda-v1',a={id:'a',title:'Fictive',date:'2026-12-24',time:'09:00',category:'perso',notes:'test',extra:'keep'};const h=await boot('agenda.html',{[key]:JSON.stringify([a])});await h.get('events').children[0].children.at(-1).children[1].fire('click');h.get('date').value='2026-12-27';await h.get('form').fire('submit');assert.deepEqual(JSON.parse(h.memory.get(key)),[{...a,date:'2026-12-27'}]);await h.get('events').children[0].children.at(-1).children[1].fire('click');h.get('title').value='Brouillon';const elsewhere={...a,date:'2026-12-27',title:'Autre onglet'};h.memory.set(key,JSON.stringify([elsewhere]));await h.get('form').fire('submit');await h.get('eventReload').fire('click');assert.deepEqual(JSON.parse(h.memory.get(key)),[elsewhere]);assert.equal(h.get('title').value,'Brouillon');assert.match(h.get('eventFeedback').textContent,/a changé ailleurs/);
});
test('Maison : actualiser après ajout distinct sans perdre un brouillon, refuser stockage illisible',async()=>{
 const key='big-cthu-v2-maison-v1',a={id:'a',name:'Fictive',status:'todo',amount:3,priority:'normale',extra:'keep'},other={id:'b',name:'Autre',status:'todo',amount:0};const h=await boot('maison.html',{[key]:JSON.stringify([a])});await h.get('jobs').children[0].children.at(-1).children[1].fire('click');h.get('name').value='Corrigée';h.memory.set(key,JSON.stringify([a,other]));await h.get('form').fire('submit');assert.deepEqual(JSON.parse(h.memory.get(key)),[a,other]);await h.get('jobReload').fire('click');await h.get('form').fire('submit');assert.equal(JSON.parse(h.memory.get(key))[0].extra,'keep');assert.equal(JSON.parse(h.memory.get(key))[0].name,'Corrigée');assert.deepEqual(JSON.parse(h.memory.get(key))[1],other);const broken=await boot('maison.html',{[key]:'broken'});broken.get('name').value='Nouvelle';await broken.get('form').fire('submit');assert.equal(broken.memory.get(key),'broken');assert.match(broken.get('jobConflict').textContent,/illisible/);
});

test('Capture : un onglet périmé ne réécrit pas les entrées ajoutées ailleurs', async()=>{
 const key='big-cthu-v2-inbox-v1',box=await boot('capture.html');
 const other={id:'other',title:'Autre capture fictive',target:'inbox',due:'',notes:'',status:'new'};
 box.memory.set(key,JSON.stringify([other]));
 box.get('title').value='Brouillon fictif';box.get('target').value='inbox';
 await box.get('form').fire('submit');
 assert.deepEqual(JSON.parse(box.memory.get(key)),[other]);
 assert.equal(box.get('title').value,'Brouillon fictif');
 await box.get('capture-reload').fire('click');
 await box.get('form').fire('submit');
 assert.equal(JSON.parse(box.memory.get(key)).length,2);
});
test('Capture : Agenda refuse un titre au-delà de sa capacité et une destination invalide', async()=>{
 const key='big-cthu-v2-inbox-v1',agenda='big-cthu-v2-agenda-v1',box=await boot('capture.html');
 box.get('target').value='agenda';box.get('title').value='x'.repeat(130);box.get('due').value='2026-12-29';
 await box.get('form').fire('submit');
 assert.equal(box.memory.has(agenda),false);
 assert.equal(JSON.parse(box.memory.get(key))[0].status,'new');
 const invalid=[{id:'bad',title:'x'.repeat(121),date:'2026-12-29',category:'perso'}];
 box.memory.set(agenda,JSON.stringify(invalid));box.get('title').value='Capture valide fictive';
 await box.get('form').fire('submit');
 assert.deepEqual(JSON.parse(box.memory.get(agenda)),invalid);
 assert.equal(JSON.parse(box.memory.get(key))[0].status,'new');
});

test('Capture : reprise Agenda refuse une date divergente après écriture partielle, confirme seulement le contenu lié exact',async()=>{
 const key='big-cthu-v2-inbox-v1',agenda='big-cthu-v2-agenda-v1',source={id:'cap-fictive',title:'Rendez-vous fictif',target:'agenda',due:'2026-12-28',notes:'',status:'new'};
 const linked={id:'evt-fictif',title:source.title,date:'2026-12-27',time:'',category:'perso',notes:'',captureId:source.id};
 const box=await boot('capture.html',{[key]:JSON.stringify([source]),[agenda]:JSON.stringify([linked])});
 let send=box.get('list').children[0].children[1].children[0];
 await send.fire('click');assert.deepEqual(JSON.parse(box.memory.get(key)),[source]);assert.deepEqual(JSON.parse(box.memory.get(agenda)),[linked]);
 const exact={...source,due:linked.date},retry=await boot('capture.html',{[key]:JSON.stringify([exact]),[agenda]:JSON.stringify([linked])});
 send=retry.get('list').children[0].children[1].children[0];await send.fire('click');assert.equal(JSON.parse(retry.memory.get(key))[0].status,'sent');assert.deepEqual(JSON.parse(retry.memory.get(agenda)),[linked]);
});
test('Capture : une référence liée dans une autre destination ne crée pas une deuxième destination',async()=>{
 const key='big-cthu-v2-inbox-v1',agenda='big-cthu-v2-agenda-v1',tasks='big-cthu-v2-demo-tasks',source={id:'cap-fictive2',title:'Titre modifié fictif',target:'task',due:'',notes:'',status:'new'};
 const linked={id:'evt-fictif2',title:'Ancien titre fictif',date:'2026-12-27',time:'',category:'perso',notes:'',captureId:source.id};
 const box=await boot('capture.html',{[key]:JSON.stringify([source]),[agenda]:JSON.stringify([linked])});
 await box.get('list').children[0].children[1].children[0].fire('click');
 assert.deepEqual(JSON.parse(box.memory.get(key)),[source]);assert.deepEqual(JSON.parse(box.memory.get(agenda)),[linked]);assert.equal(box.memory.has(tasks),false);
});

test('Local: first quick priority uses the same list, confirmed only after actual write, old form remains available',async()=>{
 const view='big-cthu-cockpit-view-v1',key='big-cthu-v2-demo-tasks';const h=await boot('index.html',{[view]:'"local"'});
 h.get('quickPriorityText').value='Appeler le garage fictif';await h.get('quickPriorityForm').fire('submit');
 const first=JSON.parse(h.memory.get(key));assert.equal(first.length,1);assert.equal(first[0].text,'Appeler le garage fictif');
 assert.equal(h.get('quickPriorityText').value,'');assert.equal(h.get('quickPriorityResult').hidden,false);assert.equal(h.get('quickPriorityResult').href,'#priority-'+first[0].id);
 assert.match(h.get('quickPriorityStatus').textContent,/enregistrée/);assert.equal(h.memory.has('big-cthu-cockpit-active-v1'),false);
 h.get('newtask').value='Autre priorité fictive';await h.get('taskform').fire('submit');assert.equal(JSON.parse(h.memory.get(key)).length,2);
});
test('Local: stale quick draft is not discarded, no overwrite and no write on retry before refresh',async()=>{
 const key='big-cthu-v2-demo-tasks',h=await boot('index.html',{'big-cthu-cockpit-view-v1':'"local"'});
 const other=[{id:'other',text:'Fictive ailleurs',done:false}];h.memory.set(key,JSON.stringify(other));
 h.get('quickPriorityText').value='Fictive ici';await h.get('quickPriorityForm').fire('submit');assert.equal(h.get('quickPriorityText').value,'Fictive ici');assert.deepEqual(JSON.parse(h.memory.get(key)),other);assert.equal(h.get('quickPrioritySubmit').disabled,true);
 await h.get('quickPriorityForm').fire('submit');assert.deepEqual(JSON.parse(h.memory.get(key)),other);
 await h.get('quickPriorityReload').fire('click');assert.equal(h.get('quickPriorityText').value,'Fictive ici');assert.equal(h.get('quickPrioritySubmit').disabled,false);
 await h.get('quickPriorityForm').fire('submit');assert.equal(JSON.parse(h.memory.get(key)).length,2);
});
test('Local: unconfirmed readback is reconciled by exact ID, no second addition, new draft kept',async()=>{
 const key='big-cthu-v2-demo-tasks',h=await boot('index.html',{'big-cthu-cockpit-view-v1':'"local"'});
 h.get('quickPriorityText').value='Première fictive';h.setUncertainKey(key);await h.get('quickPriorityForm').fire('submit');
 const stored=JSON.parse(h.memory.get(key));assert.equal(stored.length,1);assert.equal(h.get('quickPriorityText').value,'Première fictive');assert.equal(h.get('quickPriorityResult').hidden,true);assert.equal(h.get('quickPrioritySubmit').disabled,true);
 assert.equal(h.alerts.length,0);assert.match(h.get('quickPriorityStatus').textContent,/Actualiser les priorités ici/);assert.equal(h.get('priorityReload').hidden,false);
 await h.get('quickPriorityForm').fire('submit');assert.deepEqual(JSON.parse(h.memory.get(key)),stored);
 h.get('quickPriorityText').value='Nouvelle saisie fictive';await h.get('quickPriorityReload').fire('click');
 assert.deepEqual(JSON.parse(h.memory.get(key)),stored);assert.equal(h.get('quickPriorityText').value,'Nouvelle saisie fictive');assert.equal(h.get('quickPriorityResult').href,'#priority-'+stored[0].id);assert.equal(h.get('quickPrioritySubmit').disabled,false);
});
test('Local: write denied keeps draft and cannot create phantom; complete view cannot invoke quick submit',async()=>{
 const key='big-cthu-v2-demo-tasks',h=await boot('index.html',{'big-cthu-cockpit-view-v1':'"local"'});
 h.get('quickPriorityText').value='Action refusée';h.setFull(true);await h.get('quickPriorityForm').fire('submit');assert.equal(h.memory.has(key),false);assert.equal(h.get('quickPriorityText').value,'Action refusée');assert.equal(h.get('quickPrioritySubmit').disabled,true);
 h.setFull(false);await h.get('quickPriorityReload').fire('click');assert.equal(h.get('quickPriorityText').value,'Action refusée');assert.equal(h.get('quickPrioritySubmit').disabled,false);
 const full=await boot('index.html',{'big-cthu-cockpit-view-v1':'"full"'});full.get('quickPriorityText').value='Pas automatique';await full.get('quickPriorityForm').fire('submit');assert.equal(full.memory.has(key),false);
});

test('Local: unconfirmed quick result can be reconciled in the historic detailed view without a reload alert',async()=>{
 const key='big-cthu-v2-demo-tasks',h=await boot('index.html',{'big-cthu-cockpit-view-v1':'"local"'});
 h.get('quickPriorityText').value='Action incertaine fictive';h.setUncertainKey(key);await h.get('quickPriorityForm').fire('submit');
 const stored=JSON.parse(h.memory.get(key));assert.equal(h.alerts.length,0);assert.equal(h.get('quickPrioritySubmit').disabled,true);
 await h.get('cockpitViewFull').fire('click');await h.get('priorityReload').fire('click');assert.deepEqual(JSON.parse(h.memory.get(key)),stored);assert.equal(h.get('quickPriorityText').value,'');
 await h.get('cockpitViewLocal').fire('click');assert.equal(h.get('quickPriorityResult').href,'#priority-'+stored[0].id);assert.equal(h.get('quickPrioritySubmit').disabled,false);
});

test('Local: complete and reopen a priority in short view, retaining fields and drafts without extra storage',async()=>{
 const key='big-cthu-v2-demo-tasks';const original=[{id:'one',text:'Fictive',done:false,extra:'keep'},{id:'two',text:'Autre',done:true}];const h=await boot('index.html',{'big-cthu-cockpit-view-v1':'"local"',[key]:JSON.stringify(original)});
 h.get('quickPriorityText').value='Brouillon fictif';await h.get('localCycleTodo').children[0].children[1].fire('click');
 assert.equal(JSON.parse(h.memory.get(key))[0].done,true);assert.equal(JSON.parse(h.memory.get(key))[0].extra,'keep');assert.equal(h.get('quickPriorityText').value,'Brouillon fictif');assert.ok(h.get('localCycleCount').textContent.includes('0 à faire'));assert.equal(h.get('localCycleDoneWrap').open,true);
 await h.get('localCycleDone').children[0].children[1].fire('click');assert.deepEqual(JSON.parse(h.memory.get(key)),original);assert.equal(h.alerts.length,0);
});
test('Local: stale completion cannot overwrite a concurrent change; refresh does not pretend success',async()=>{
 const key='big-cthu-v2-demo-tasks',old=[{id:'one',text:'Fictive',done:false}],external=[{id:'one',text:'Modifiée ailleurs',done:false},{id:'two',text:'Autre',done:false}];const h=await boot('index.html',{'big-cthu-cockpit-view-v1':'"local"',[key]:JSON.stringify(old)});
 h.memory.set(key,JSON.stringify(external));await h.get('localCycleTodo').children[0].children[1].fire('click');assert.deepEqual(JSON.parse(h.memory.get(key)),external);assert.equal(h.get('quickPriorityReload').hidden,false);assert.equal(h.get('localCycleTodo').children.length,0);
 await h.get('quickPriorityReload').fire('click');assert.deepEqual(JSON.parse(h.memory.get(key)),external);assert.match(h.get('localCycleStatus').textContent,/n’est pas confirmée/);
});
test('Local: uncertain completion reconciles exact state, without alerts or second write from full view',async()=>{
 const key='big-cthu-v2-demo-tasks',old=[{id:'one',text:'Fictive',done:false}];const h=await boot('index.html',{'big-cthu-cockpit-view-v1':'"local"',[key]:JSON.stringify(old)});
 h.setUncertainKey(key);await h.get('localCycleTodo').children[0].children[1].fire('click');assert.equal(JSON.parse(h.memory.get(key))[0].done,true);assert.equal(h.get('localCycleTodo').children.length,0);assert.equal(h.alerts.length,0);
 h.get('newtask').value='Saisie détaillée fictive';await h.get('cockpitViewFull').fire('click');await h.get('taskform').fire('submit');assert.equal(JSON.parse(h.memory.get(key)).length,1);assert.equal(h.get('newtask').value,'Saisie détaillée fictive');
 await h.get('priorityReload').fire('click');await h.get('cockpitViewLocal').fire('click');assert.equal(h.get('localCycleDone').children[0].children[0].textContent,'Fictive');assert.match(h.get('localCycleStatus').textContent,/sauvegarde confirmée/);assert.equal(h.alerts.length,0);
});

test('Capture V380 : Maison et Agenda inactifs ne sont ni lus ni écrits, le brouillon enregistré subsiste',async()=>{
 const V='big-cthu-cockpit-view-v1',K='big-cthu-cockpit-active-v1',C='big-cthu-v2-inbox-v1',A='big-cthu-v2-agenda-v1',M='big-cthu-v2-maison-v1';
 const initial={[V]:'"local"',[K]:'[]',[A]:'[]',[M]:'[]'};
 for(const target of ['maison','agenda']){
  const h=await boot('capture.html',initial);h.get('title').value='Fictif';h.get('target').value=target;h.get('due').value='2026-12-25';h.get('notes').value='Notes fictives';
  h.reads.length=0;await h.get('form').fire('submit');
  const saved=JSON.parse(h.memory.get(C));assert.equal(saved[0].status,'new');assert.equal(saved[0].due,'2026-12-25');
  assert.equal(h.memory.get(A),initial[A]);assert.equal(h.memory.get(M),initial[M]);assert.equal(h.memory.get(K),initial[K]);assert.deepEqual(h.writes,[C]);
  assert.ok(!h.reads.includes(A)&&!h.reads.includes(M));
  assert.match(h.get('capture-form-status').children[0].textContent,/Aucun transfert/);
  const actions=h.get('list').children[0].children[1].children;assert.ok(actions.some(x=>x.href==='./index.html#localTentacles'));assert.ok(!actions.some(x=>/Créer le chantier|Ajouter à Agenda/.test(x.textContent)));
 }
});
test('Capture V380 : seuls les choix explicites et valides ouvrent la destination, sans repli full',async()=>{
 const V='big-cthu-cockpit-view-v1',K='big-cthu-cockpit-active-v1',F='big-cthu-v2-favorites-v1',C='big-cthu-v2-inbox-v1',A='big-cthu-v2-agenda-v1',M='big-cthu-v2-maison-v1';
 const source={id:'fic',title:'Fictif',target:'maison',due:'2026-12-25',notes:'',status:'new'};
 for(const [prefs,allowed] of [[{},false],[{[V]:'"full"',[K]:'broken'},true],[{[V]:'broken',[K]:'[]'},false],[{[K]:'["maison"]'},true],[{[K]:'["maison","maison"]'},false],[{[F]:'["tourfull","maison"]'},true],[{[F]:'["maison","unknown"]'},false]]){
  const h=await boot('capture.html',{[C]:JSON.stringify([source]),[A]:'[]',[M]:'[]',...prefs});
  assert.equal(h.get('list').children[0].children[1].children.some(x=>x.textContent==='Créer le chantier Maison'),allowed);
  assert.equal(h.writes.length,0);assert.ok(!h.reads.includes(A)&&!h.reads.includes(M));
 }
});
test('Capture V380 : désactivation concurrente ou choix invalide bloque un ancien bouton avant les lectures métier',async()=>{
 const K='big-cthu-cockpit-active-v1',C='big-cthu-v2-inbox-v1',A='big-cthu-v2-agenda-v1',M='big-cthu-v2-maison-v1';
 for(const target of ['maison','agenda']){
  const source={id:'fic',title:'Fictif',target,due:'2026-12-25',notes:'',status:'new'},initial={[K]:JSON.stringify([target]),[C]:JSON.stringify([source]),[A]:'[]',[M]:'[]'};
  const h=await boot('capture.html',initial);h.enableLocks();const button=h.get('list').children[0].children[1].children[0];h.memory.set(K,'broken');
  h.reads.length=0;await button.fire('click');assert.equal(h.memory.get(C),initial[C]);assert.deepEqual(h.writes,[]);assert.ok(!h.reads.includes(A)&&!h.reads.includes(M));assert.match(h.get('capture-form-status').children[0].textContent,/Choix des tentacules illisible/);
  h.memory.set(K,JSON.stringify([target]));await h.get('capture-reload').fire('click');assert.equal(h.memory.get(C),initial[C]);
  await h.get('list').children[0].children[1].children[0].fire('click');assert.equal(JSON.parse(h.memory.get(C))[0].status,'sent');assert.equal(JSON.parse(h.memory.get(target==='agenda'?A:M)).length,1);
 }
});
test('Capture→Maison : action explicite, absence de verrou et verrou occupé refusent, transfert exact unique',async()=>{
 const cap='big-cthu-v2-inbox-v1',maison='big-cthu-v2-maison-v1';const h=await boot('capture.html',{'big-cthu-cockpit-active-v1':'["maison"]'});h.get('title').value='Filtre fictif';h.get('target').value='maison';h.get('due').value='2026-12-25';h.get('notes').value='Note fictive';await h.get('form').fire('submit');
 const pending=JSON.parse(h.memory.get(cap))[0];assert.equal(pending.status,'new');assert.equal(h.memory.has(maison),false);
 const button=()=>h.get('list').children[0].children[1].children[0];await button().fire('click');assert.equal(h.memory.has(maison),false);assert.match(h.get('capture-storage-status').textContent,/ne permet pas de sécuriser/);
 h.enableLocks(true);await button().fire('click');assert.equal(h.memory.has(maison),false);assert.equal(JSON.parse(h.memory.get(cap))[0].status,'new');
 await h.get('capture-reload').fire('click');h.enableLocks();await button().fire('click');const row=JSON.parse(h.memory.get(maison))[0];assert.equal(row.id,'capture-maison-'+pending.id);assert.equal(row.due,'2026-12-25');assert.equal(row.notes,'Note fictive');assert.equal(JSON.parse(h.memory.get(cap))[0].status,'sent');
 const recovered=await boot('capture.html',{[cap]:h.memory.get(cap),[maison]:h.memory.get(maison),'big-cthu-cockpit-active-v1':'["maison"]'});assert.equal(recovered.get('list').children[0].children[1].children.some(x=>x.textContent==='Créer le chantier Maison'),false);assert.equal(JSON.parse(recovered.memory.get(maison)).length,1);
});
test('Capture→Maison : statut source non confirmé, relecture puis reprise du même chantier sans doublon',async()=>{
 const cap='big-cthu-v2-inbox-v1',maison='big-cthu-v2-maison-v1',h=await boot('capture.html',{'big-cthu-cockpit-active-v1':'["maison"]'});h.enableLocks();h.get('title').value='Chantier fictif';h.get('target').value='maison';h.get('due').value='';h.get('notes').value='Note fictive';await h.get('form').fire('submit');
 h.setFailedKey(cap);const button=()=>h.get('list').children[0].children[1].children[0];await button().fire('click');const stored=h.memory.get(maison);assert.equal(JSON.parse(stored).length,1);assert.equal(JSON.parse(h.memory.get(cap))[0].status,'new');
 h.setFailedKey(null);await h.get('capture-reload').fire('click');await button().fire('click');assert.equal(h.memory.get(maison),stored);assert.equal(JSON.parse(h.memory.get(cap))[0].status,'sent');
});

test('Maison: premier écran réordonne le même formulaire, le repère ne réécrit pas les données', async()=>{
 const html=await readFile(new URL('../big-cthu-beta/maison.html',import.meta.url),'utf8');
 assert.ok(html.indexOf('id="chantier"')<html.indexOf('id="maisonPulse"')&&html.indexOf('id="maisonPulse"')<html.indexOf('id="collectes"'));
 assert.equal((html.match(/<form id="form"/g)||[]).length,1);
 const key='big-cthu-v2-maison-v1',old={id:'old',name:'Historique',status:'done',amount:3,extra:'preserved'};
 const h=await boot('maison.html',{[key]:JSON.stringify([old])});h.get('name').value='Chantier fictif';h.get('filter').value='done';
 await h.get('form').fire('submit');assert.equal(h.get('jobResult').hidden,false);const after=h.memory.get(key);assert.deepEqual(JSON.parse(after)[1],old);
 const writes=h.writes.length;await h.get('jobResult').fire('click');assert.equal(h.get('filter').value,'all');assert.equal(h.writes.length,writes);assert.equal(h.memory.get(key),after);
 h.memory.set(key,JSON.stringify([old]));await h.get('jobResult').fire('click');assert.match(h.get('jobConflict').textContent,/changé ailleurs/);assert.equal(h.writes.length,writes);
});

test('Capture: compteurs, ordre des échéances et accès à traiter restent en lecture seule',async()=>{
 const cap='big-cthu-v2-inbox-v1',items=[{id:'later',title:'Plus tard',target:'inbox',status:'new',due:'2026-12-30'},{id:'early',title:'Plus tôt',target:'inbox',status:'new',due:'2026-12-25'},{id:'nodate',title:'Sans date',target:'inbox',status:'new',due:''},{id:'old',title:'Archive',target:'inbox',status:'done',due:''}];
 const raw=JSON.stringify(items),h=await boot('capture.html',{[cap]:raw});assert.equal(h.get('capture-pending').textContent,'3 à traiter');
 h.get('capture-sort').value='due';await h.get('capture-pending').fire('click');
 assert.equal(h.get('filter').value,'inbox');assert.match(h.get('capture-list-count').textContent,/3 captures affichées/);
 assert.equal(h.get('list').children[0].children[0].children[0].textContent,'Plus tôt');assert.equal(h.get('list').children[2].children[0].children[0].textContent,'Sans date');assert.equal(h.memory.get(cap),raw);assert.deepEqual(h.writes,[]);
 h.get('target').value='task';await h.get('target').fire('change');assert.equal(h.get('capture-submit').textContent,'Capturer et envoyer');
 h.get('target').value='maison';await h.get('target').fire('change');assert.match(h.get('capture-choice').textContent,/Aucun transfert/);assert.deepEqual(h.writes,[]);
});
test('Capture: annuler une édition restaure l’intention du brouillon sans envoi',async()=>{
 const cap='big-cthu-v2-inbox-v1',raw=JSON.stringify([{id:'edit',title:'À éditer',target:'inbox',due:'',notes:'',status:'new'}]),h=await boot('capture.html',{[cap]:raw,'big-cthu-cockpit-active-v1':'["agenda"]'});
 h.get('target').value='agenda';h.get('due').value='2026-12-25';h.get('title').value='Brouillon';await h.get('target').fire('change');assert.equal(h.get('capture-submit').textContent,'Capturer et envoyer');
 const edit=h.get('list').children[0].children[1].children.find(x=>x.textContent==='Modifier');await edit.fire('click');assert.match(h.get('capture-choice').textContent,/rien ne sera envoyé/);
 await h.get('clear').fire('click');assert.equal(h.get('title').value,'Brouillon');assert.equal(h.get('capture-submit').textContent,'Capturer et envoyer');assert.equal(h.memory.get(cap),raw);assert.deepEqual(h.writes,[]);
});
test('Capture: compteurs invalide et destination Agenda masquée ne prétendent pas un envoi',async()=>{
 const cap='big-cthu-v2-inbox-v1',h=await boot('capture.html',{[cap]:'bad','big-cthu-cockpit-active-v1':'[]'});
 assert.match(h.get('capture-pending').textContent,/actualiser/);assert.equal(h.get('capture-submit').disabled,true);
 h.get('target').value='agenda';h.get('due').value='2026-12-25';await h.get('target').fire('change');assert.match(h.get('capture-choice').textContent,/Aucun transfert/);
 assert.deepEqual(h.writes,[]);assert.equal(h.memory.get(cap),'bad');
});

test('Maison matériel : ancien chantier intact, ajout/edit/état, préparation et archive sans perte',async()=>{
 const K='big-cthu-v2-maison-v1',legacy={id:'a',name:'Atelier fictif',status:'todo',amount:3,room:'Zone fictive',extra:'préservé'},archived={id:'z',name:'Historique fictif',status:'done',amount:0,materials:[{id:'z1',label:'Ancien outil',quantity:'1',ready:false}]},invalid={id:'bad',name:'Liste à vérifier',status:'todo',amount:0,materials:{old:'opaque'}};
 const original=[legacy,archived,invalid],h=await boot('maison.html',{[K]:JSON.stringify(original)});
 const rows=()=>JSON.parse(h.memory.get(K)),job=()=>h.get('jobs').children.find(x=>x.children?.some(c=>c.className==='job-material'&&c.id==='material-job-a'));
 const panel=()=>job().children.find(x=>x.className==='job-material'),form=()=>panel().children.find(x=>x.className==='material-form'),list=()=>panel().children.find(x=>x.className==='material-items');
 const fill=(label,quantity)=>{const f=form();f.children[0].children[0].value=label;f.children[1].children[0].value=quantity;return f};
 assert.deepEqual(rows(),original);assert.equal(h.writes.length,0);assert.match(h.get('materialPrepCount').textContent,/liste partielle/);assert.match(h.get('materialPrepList').children[0].textContent,/à vérifier/);
 await fill('Peinture fictive','2 pots').fire('submit');
 assert.equal(rows()[0].materials.length,1);const first=rows()[0].materials[0];assert.deepEqual(first,{id:'sample-1',label:'Peinture fictive',quantity:'2 pots',ready:false});assert.equal(rows()[0].extra,'préservé');assert.deepEqual(rows()[1],archived);assert.deepEqual(rows()[2],invalid);assert.match(h.get('materialPrepCount').textContent,/1 manquant/);
 await fill('Bâche fictive','1 rouleau').fire('submit');assert.equal(rows()[0].materials.length,2);
 const stored=h.memory.get(K);await fill('  peinture   fictive ','2 pots').fire('submit');assert.equal(h.memory.get(K),stored);assert.match(panel().children.at(-1).textContent,/existent déjà/);
 // Explicit edit of first line retains ID and readiness.
 await list().children[0].children[1].children[0].fire('click');await fill('Peinture fictive','3 pots').fire('submit');assert.deepEqual(rows()[0].materials[0],{...first,quantity:'3 pots'});assert.equal(rows()[0].materials.length,2);
 const check=list().children[0].children[0].children[0];check.checked=true;await check.fire('change');assert.equal(rows()[0].materials[0].ready,true);assert.match(h.get('materialPrepCount').textContent,/1 manquant/);
 await h.get('materialPrepCopy').fire('click');const text=h.get('materialCopyText').value;assert.match(text,/Atelier fictif/);assert.match(text,/Bâche fictive · 1 rouleau/);assert.doesNotMatch(text,/Peinture fictive|Ancien outil/);assert.match(text,/partielle/);
 const status=job().children.at(-1).children[0];status.value='done';await status.fire('change');assert.equal(rows()[0].status,'done');assert.equal(rows()[0].materials.length,2);assert.match(h.get('materialPrepCount').textContent,/0 manquant/);assert.equal(h.get('materialCopyText').hidden,true);assert.equal(h.get('materialCopyText').value,'');
 // Boot defaults all in fake; explicitly reopen preserved chantier.
 const archivedStatus=job().children.at(-1).children[0];archivedStatus.value='todo';await archivedStatus.fire('change');assert.equal(rows()[0].materials[0].ready,true);assert.match(h.get('materialPrepCount').textContent,/1 manquant/);
 await list().children[1].children[1].children[1].fire('click');assert.equal(rows()[0].materials.length,1);assert.equal(rows()[0].materials[0].id,first.id);assert.equal(rows()[0].materials[0].ready,true);assert.deepEqual(rows()[1],archived);assert.deepEqual(rows()[2],invalid);
});

test('Maison matériel : quota/verrou/concurrence, brouillon conservé et aucune autre source écrasée',async()=>{
 const K='big-cthu-v2-maison-v1',a={id:'a',name:'Chantier fictif',status:'todo',amount:0},b={id:'b',name:'Autre chantier',status:'todo',amount:0,extra:'conserver'},h=await boot('maison.html',{[K]:JSON.stringify([a,b])});
 const job=()=>h.get('jobs').children[0],panel=()=>job().children.find(x=>x.className==='job-material'),form=()=>panel().children.find(x=>x.className==='material-form'),fill=()=>{const f=form();f.children[0].children[0].value='Gants fictifs';f.children[1].children[0].value='2 paires';return f};
 const before=h.memory.get(K);h.setFull(true);await fill().fire('submit');assert.equal(h.memory.get(K),before);assert.equal(form().children[0].children[0].value,'Gants fictifs');assert.equal(form().children[1].children[0].value,'2 paires');
 h.setFull(false);h.enableLocks(true);await form().fire('submit');assert.equal(h.memory.get(K),before);assert.equal(form().children[0].children[0].value,'Gants fictifs');h.enableLocks(false);
 const changed={...b,extra:'concurrent fictif'};h.memory.set(K,JSON.stringify([a,changed]));await form().fire('submit');assert.deepEqual(JSON.parse(h.memory.get(K)),[a,changed]);assert.equal(form().children[0].children[0].value,'Gants fictifs');
 await h.get('jobReload').fire('click');await form().fire('submit');const saved=JSON.parse(h.memory.get(K));assert.deepEqual(saved[1],changed);assert.equal(saved[0].materials.length,1);assert.equal(saved[0].materials[0].label,'Gants fictifs');
 const reload=await boot('maison.html',{[K]:h.memory.get(K)});assert.deepEqual(JSON.parse(reload.memory.get(K)),saved);assert.match(reload.get('materialPrepCount').textContent,/1 manquant/);assert.equal(reload.writes.length,0);
});

test('Maison matériel : export/import v1 conserve lignes et état, ancien absent et altération refusée',async()=>{
 const K='big-cthu-v2-maison-v1',a={id:'a',name:'Chantier fictif',status:'todo',amount:3,room:'Zone',priority:'normale',due:'2026-12-30',notes:'',materials:[{id:'m1',label:'Matériel fictif',quantity:'100 cm',ready:true},{id:'m2',label:'Autre matériel fictif',quantity:'',ready:false}]},b={id:'b',name:'Ancien chantier',status:'done',amount:0,room:'',priority:'normale',due:'',notes:''};
 const h=await boot('maison.html',{[K]:JSON.stringify([a,b])});await h.get('export').fire('click');const raw=h.downloads[0],saved=JSON.parse(raw);assert.equal(saved.version,1);assert.deepEqual(saved.jobs,[a,b]);
 const dest=await boot('maison.html');await dest.get('file').fire('change',{target:{files:[{size:raw.length,text:async()=>raw}],value:''}});assert.deepEqual(JSON.parse(dest.memory.get(K)),[a,b]);assert.equal(Object.hasOwn(JSON.parse(dest.memory.get(K))[1],'materials'),false);
 const before=dest.memory.get(K);const malformed={...saved,jobs:[{...a,materials:[a.materials[0],a.materials[0]]}]};const bad=JSON.stringify(malformed);await dest.get('file').fire('change',{target:{files:[{size:bad.length,text:async()=>bad}],value:''}});assert.equal(dest.memory.get(K),before);assert.match(dest.alerts.at(-1),/Import impossible/);
 const malformed2=JSON.stringify({...saved,jobs:[{...a,materials:[{...a.materials[0],ready:'oui'}]}]});await dest.get('file').fire('change',{target:{files:[{size:malformed2.length,text:async()=>malformed2}],value:''}});assert.equal(dest.memory.get(K),before);
});

test('Maison matériel : domaine borné 40, ID/texte/état et budget de sauvegarde sans mutation source',async()=>{
 const html=await readFile(new URL('../big-cthu-beta/maison.html',import.meta.url),'utf8'),start=html.indexOf('function materialValid('),end=html.indexOf('function jobRead(){',start),source=html.slice(start,end)+'\nglobalThis.M={materialRows,materialCandidate,materialProjection,materialText,materialBackupFits,materialBackupAllowed,materialImportFields};';
 const ctx={MATERIAL_LIMIT:40,MATERIAL_EXPORT_LIMIT:2000000,Blob:class{constructor(parts){this.size=Buffer.byteLength(parts.join(''))}},Date};runInNewContext(source,ctx);const M=ctx.M;
 const all=[{id:'a',name:'Chantier',status:'todo',amount:0},{id:'b',name:'Fermé',status:'done',amount:0,materials:[{id:'x',label:'X',quantity:'',ready:false}]}],before=JSON.stringify(all);const add=(id,label,quantity='')=>({kind:'add',id,label,quantity});
 const next=M.materialCandidate(all,'a',[],add('m1','Éponge','2 paquets'));assert.equal(JSON.stringify(all),before);assert.equal(next[0].materials[0].ready,false);assert.equal(M.materialProjection(next).missing,1);assert.doesNotMatch(M.materialText(M.materialProjection(next)),/Fermé|• X/);
 assert.throws(()=>M.materialCandidate(next,'a',[],add('m2','Autre')));assert.throws(()=>M.materialCandidate(all,'b',all[1].materials,add('m2','Autre')));assert.throws(()=>M.materialCandidate(all,'a',[],add('x?','Autre')));assert.throws(()=>M.materialCandidate(all,'a',[],add('m2','A\nB')));assert.throws(()=>M.materialCandidate(all,'a',[],add('m2','V','x'.repeat(61))));
 let full=all;for(let i=0;i<40;i++)full=M.materialCandidate(full,'a',M.materialRows(full[0]),add('id'+i,'Matériel '+i));assert.equal(full[0].materials.length,40);assert.throws(()=>M.materialCandidate(full,'a',M.materialRows(full[0]),add('extra','Limite')));
 assert.equal(M.materialRows({materials:[{id:'x',label:'X',quantity:'',ready:false},{id:'x',label:'Y',quantity:'',ready:false}]}),null);assert.equal(M.materialProjection([{id:'a',status:'todo',materials:'bad'}]).invalid,1);assert.throws(()=>M.materialImportFields({materials:'bad'}));assert.equal(M.materialBackupFits(next),true);assert.equal(M.materialBackupFits([{name:'x'.repeat(2000001)}]),false);assert.equal(M.materialBackupAllowed([{name:'x'.repeat(2000002)}],[{name:'x'.repeat(2000001)}]),true);assert.equal(M.materialBackupAllowed([{name:'x'.repeat(2000001)}],[{name:'x'.repeat(2000002)}]),false);assert.equal(JSON.stringify(all),before);
});
