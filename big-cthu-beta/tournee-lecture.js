// Téléphone de la personne qui consulte. Un lien touché suffit : il s'applique, la dernière copie (chiffrée) se rouvre à chaque lancement.
// N'écrit jamais dans une Tournée existante : base séparée, vraie page Tournée affichée en mode invité.
import {readerKey, openUpdate, readBox, keepText, keepPhoto, readPhoto, MAX_FILE} from './tournee-lecture-core.js';
const $ = id => document.getElementById(id), main = $('main'), DB = 'bigcthu_tournee_lecture_v1';
const db = () => new Promise((ok, ko) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore('s'); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
const setAll = (puts, dels) => store('readwrite', s => { for (const k of dels) s.delete(k); for (const [k, v] of puts) s.put(v, k); });
const keys = () => store('readonly', s => s.getAllKeys());
async function store(mode, f) { const d = await db(); try { return await new Promise((ok, ko) => { const t = d.transaction('s', mode), q = f(t.objectStore('s')); t.oncomplete = () => ok(q?.result); t.onerror = t.onabort = () => ko(t.error); }); } finally { d.close(); } }
const get = k => store('readonly', s => s.get(k)), put = (k, v) => store('readwrite', s => s.put(v, k));
const make = (tag, text, props = {}) => Object.assign(document.createElement(tag), {textContent: text ?? '', ...props});
let quiet = 0;
const say = (t, short) => { clearTimeout(quiet); $('msg').textContent = t; if (short) quiet = setTimeout(() => { $('msg').textContent = ''; }, 6000); };
let key = null, now = null, pending = null, lost = [], cut = '', month = '', view = 'tour';

function age() {
  if (!now) return;
  const d = new Date(now.at), h = (Date.now() - now.at) / 36e5, p = $('age');
  p.textContent = 'Données du ' + d.toLocaleDateString('fr-FR', {weekday: 'long', day: 'numeric', month: 'long'}) + ' à ' + d.toLocaleTimeString('fr-FR', {hour: '2-digit', minute: '2-digit'}) + (h > 24 ? '. Plus de 24 h : demande s’il y a du nouveau.' : '');
  p.classList.toggle('old', h > 24);
  const names = JSON.parse(now.packet.state.tidel_Pl).filter(x => lost.includes(x.id)).map(x => x.n), n = names.length;
  $('miss').hidden = !n; $('miss').textContent = n ? 'Photos manquantes pour ' + names.slice(0, 3).join(', ') + (n > 3 ? ' et ' + (n - 3) + ' autre(s)' : '') + '. Demande un envoi des photos.' : '';
}
function askCode() {
  $('bar').hidden = true;
  const pane = make('div', '', {className: 'pane'}), input = make('input', '', {type: 'text', id: 'code', autocomplete: 'off', spellcheck: false, placeholder: 'XXXX-XXXX-XXXX-XXXX-XXXX'}), go = make('button', 'Enregistrer le code', {type: 'button', className: 'main'}), out = make('p', '', {id: 'code-msg'});
  out.setAttribute('role', 'status'); input.setAttribute('aria-label', 'Code de lecture'); input.autocapitalize = 'characters';
  go.onclick = async () => { try { const k = await readerKey(input.value); if (pending) await openUpdate(k, pending); key = k; await put('key', key); await start(); } catch (e) { out.textContent = e.message; } };
  if (cut) out.textContent = cut;
  pane.append(make('h1', 'Tournée en lecture seule'), make('p', 'Tape le code qu’on t’a donné de vive voix. Une fois suffit. Après une semaine sans ouverture, Safari peut le redemander.'), input, go, out, make('p', 'Tu ne peux rien modifier ni renvoyer. Protège ce téléphone par un code ou Face ID.', {className: 'soft'}));
  main.replaceChildren(pane);
}
function empty(text) { now = null; $('miss').hidden = true; $('age').textContent = 'Aucune donnée sur ce téléphone'; $('age').classList.remove('old'); const p = make('div', '', {className: 'pane'}); p.append(make('p', text), ...ways()); main.replaceChildren(p); }
const off = () => { for (const [id, v] of [['v-tour', 'tour'], ['v-plan', 'plan'], ['v-maj', 'maj']]) $(id).setAttribute('aria-pressed', view === v); };

// La vraie page Tournée, en mode invité déjà existant. Rien n'y est modifié : on lui donne les données après son ouverture.
async function showTour() {
  const f = make('iframe', '', {title: 'Tournée en lecture seule', src: './tournee-complete.html?passation-fichier=1'}), mine = now;
  main.replaceChildren(f);
  await new Promise(r => { f.onload = r; });
  const w = f.contentWindow, d = f.contentDocument, end = Date.now() + 15000;
  while (!d.querySelector('#tour-guest-file-open h1')) { if (!f.isConnected) return; if (Date.now() > end) throw Error('Tournée ne s’est pas ouverte. Ferme et rouvre.'); await new Promise(r => setTimeout(r, 50)); }
  if (!f.isConnected || mine !== now) return;
  d.getElementById('tour-guest-file-open').remove();
  w.tourneeGuestStart(mine.packet);
  await new Promise(r => w.setTimeout(r, 20)); // laisse passer le réglage différé de l'appli (« demain » après 13 h)
  // Les jours travaillés peuvent ne pas se suivre : la frise et le glissement passent de l'un à l'autre.
  w.eval('CHR=()=>TOURNEE_GUEST.days.slice();goDay=n=>{const L=TOURNEE_GUEST.days,i=L.indexOf(day)+n;if(i>=0&&i<L.length){day=L[i];render()}};' +
    // L'appli passe à demain après 13 h : ici, toujours aujourd'hui ou le prochain jour travaillé.
    '{const base=render,L=TOURNEE_GUEST.days,near=d=>L.find(x=>x>=d)||L[L.length-1];render=function(){if(!L.includes(day))day=near(day);return base.apply(this,arguments)};day=near(TODAY);render()}');
  d.getElementById('tour-guest-banner').textContent = 'Lecture seule. Les cases cochées ici ne sont ni gardées ni envoyées.';
  f.dataset.pret = '1';
}
function showPlan() {
  const p = now.planning, today = new Date().toLocaleDateString('sv-SE'), [y, m] = (month ||= (p.days.find(d => d >= today) || today).slice(0, 7)).split('-').map(Number);
  const pane = make('div', '', {className: 'pane'}), row = make('div', '', {className: 'row'}), grid = make('div', '', {className: 'grid'});
  const nav = (t, label, n) => { const b = make('button', t, {type: 'button'}); b.setAttribute('aria-label', label); b.onclick = () => { month = new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7); showPlan(); }; return b; };
  row.append(nav('‹', 'Mois précédent', -1), nav('›', 'Mois suivant', 1));
  for (const x of ['lun', 'mar', 'mer', 'jeu', 'ven', 'sam', 'dim']) grid.append(make('span', x));
  for (let i = (new Date(y, m - 1, 1).getDay() + 6) % 7; i > 0; i--) grid.append(make('i'));
  for (let n = 1, last = new Date(y, m, 0).getDate(); n <= last; n++) { const d = month + '-' + String(n).padStart(2, '0'), on = p.days.includes(d), b = make('b', n); if (on) { b.style.background = p.c; b.style.color = '#fff'; b.style.fontWeight = '800'; b.dataset.on = d; b.setAttribute('aria-label', n + ', tu travailles'); } if (d === today) b.className = 'today'; grid.append(b); }
  pane.append(make('h2', new Date(y, m - 1, 1).toLocaleDateString('fr-FR', {month: 'long', year: 'numeric'})), row, grid, make('p', p.n + ' : ' + p.days.filter(d => d.startsWith(month)).length + ' jour(s) ce mois-ci. Les fiches couvrent au plus 14 jours.', {className: 'soft'}));
  const wipe = make('button', 'Effacer les fiches de ce téléphone', {type: 'button'});
  wipe.onclick = async () => { if (!wipe.dataset.sure) { wipe.dataset.sure = 1; wipe.textContent = 'Toucher encore pour tout effacer, code compris'; return; } await setAll([], await keys()); location.reload(); };
  pane.append(wipe); main.replaceChildren(pane);
}
// Le geste normal est de toucher le lien. Ces deux boutons servent si le lien ne s'ouvre pas bien, et pour les photos.
function ways() {
  const paste = make('button', '📋 Coller la mise à jour', {type: 'button', className: 'main'}), label = make('label', '📷 Ouvrir le fichier de photos', {className: 'pick'}), file = make('input', '', {type: 'file', id: 'file'});
  const area = make('textarea', '', {rows: 3, hidden: true}); area.setAttribute('aria-label', 'Colle ici le message reçu');
  area.oninput = () => { if (area.value.length > 60) receive(area.value); };
  paste.onclick = async () => { let t = ''; try { t = await navigator.clipboard.readText(); } catch { area.hidden = false; area.focus(); say('Colle le message dans la case.'); return; } receive(t); };
  file.onchange = async () => { const f = file.files[0]; if (!f) return; if (f.size > MAX_FILE) say('Ce fichier est trop gros.'); else await receive(await f.text()); file.value = ''; };
  label.append(file);
  return [make('p', 'Le plus simple : touche le dernier lien reçu, tout se met à jour seul.'), make('p', 'Le lien ne marche pas ? Copie le message entier, puis :', {className: 'soft'}), paste, area, make('p', 'Tu as reçu un fichier de photos ? Enregistre-le dans Fichiers, puis choisis-le ici (regarde dans « Récents »).', {className: 'soft'}), label];
}
async function show() {
  off(); if (!now) return; age();
  try { if (view === 'tour') await showTour(); else if (view === 'plan') showPlan(); else { const p = make('div', '', {className: 'pane'}); p.append(make('h1', 'Mettre à jour'), ...ways()); main.replaceChildren(p); } } catch (e) { say(e.message); }
}
// Remet les photos rangées dans les fiches et note celles qui manquent.
async function dress(u) {
  const photos = {}; lost = [];
  for (const [id, list] of Object.entries(u.refs)) for (const h of list) {
    let url = null; try { const box = await get('ph:' + h); if (box) url = await readPhoto(key, box); } catch { /* photo abîmée : signalée comme manquante */ }
    if (url) (photos[id] ||= []).push(url); else if (!lost.includes(id)) lost.push(id);
  }
  u.packet.photos = photos; now = u; month = '';
}
// Une seule écriture, après contrôle : une mauvaise copie n'efface jamais la bonne.
async function apply(box) {
  const next = await openUpdate(key, box, {newerThan: now?.at || 0}), keep = new Set(Object.values(next.refs).flat().map(h => 'ph:' + h)), have = await keys(), puts = [['text', await keepText(key, next)]];
  for (const [h, url] of Object.entries(next.carry)) puts.push(['ph:' + h, await keepPhoto(key, url)]);
  await setAll(puts, have.filter(k => String(k).startsWith('ph:') && !keep.has(k)));
  await dress(next);
}
async function receive(text) {
  say('Vérification…');
  try { await apply(readBox(text)); view = 'tour'; say('✓ Tournée mise à jour.', true); await show(); }
  catch (e) { say(e.message); }
}
async function start() {
  $('bar').hidden = false;
  const box = await get('text'); let why = '';
  if (box) try { await dress(await openUpdate(key, box)); } catch (e) { why = e.message; if (e.expired) await setAll([], (await keys()).filter(k => k !== 'key')); }
  if (pending) { const p = pending; pending = null; try { await apply(p); view = 'tour'; say('✓ Tournée mise à jour.', true); } catch (e) { say(e.message); } }
  if (cut) { say(cut); if (now) view = 'maj'; }
  if (now) await show(); else empty(why || cut || 'Touche le lien reçu pour afficher ta tournée.');
}
// Le contenu quitte aussitôt la barre d'adresse et l'historique.
function takeLink() {
  if (!/^#m1\./.test(location.hash)) return false;
  const h = location.hash; history.replaceState(null, '', location.pathname);
  try { pending = readBox(h); cut = ''; } catch (e) { cut = e.message; }
  return true;
}
window.addEventListener('hashchange', async () => { if (takeLink() && key) await start(); });
$('v-tour').onclick = () => { view = 'tour'; show(); }; $('v-plan').onclick = () => { view = 'plan'; show(); }; $('v-maj').onclick = () => { view = 'maj'; show(); };
document.addEventListener('visibilitychange', async () => { if (document.hidden || !now) return; age(); if (Date.now() > now.packet.exp) { await setAll([], (await keys()).filter(k => k !== 'key')); empty('Cette période est terminée. Demande une nouvelle mise à jour.'); } });
takeLink();
try { key = await get('key'); if (key) await start(); else askCode(); navigator.storage?.persist?.().catch(() => {}); } catch { main.replaceChildren(make('p', 'Ce navigateur bloque le rangement local. Ferme la navigation privée.', {className: 'pane'})); }
