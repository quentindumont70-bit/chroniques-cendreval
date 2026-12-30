// Téléphone de la personne qui consulte. Garde le dernier fichier reçu tel quel (chiffré) et le rouvre à chaque lancement.
// N'écrit jamais dans une Tournée existante : base séparée, vraie page Tournée affichée en mode invité.
import {readerKey, openUpdate, MAX_FILE} from './consultation-core.mjs';
const $ = id => document.getElementById(id), main = $('main'), DB = 'bigcthu_tournee_consultation_v1';
const db = () => new Promise((ok, ko) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore('s'); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
async function store(mode, f) { const d = await db(); try { return await new Promise((ok, ko) => { const t = d.transaction('s', mode), q = f(t.objectStore('s')); t.oncomplete = () => ok(q?.result); t.onerror = t.onabort = () => ko(t.error); }); } finally { d.close(); } }
const get = k => store('readonly', s => s.get(k)), put = (k, v) => store('readwrite', s => s.put(v, k)), del = k => store('readwrite', s => s.delete(k));
const make = (tag, text, props = {}) => Object.assign(document.createElement(tag), {textContent: text ?? '', ...props});
let quiet = 0;
const say = (t, short) => { clearTimeout(quiet); $('msg').textContent = t; if (short) quiet = setTimeout(() => { $('msg').textContent = ''; }, 6000); };
let key = null, now = null, month = '', view = 'tour';

function age() {
  if (!now) return;
  const d = new Date(now.at), h = (Date.now() - now.at) / 36e5, p = $('age');
  p.textContent = 'Données du ' + d.toLocaleDateString('fr-FR', {weekday: 'long', day: 'numeric', month: 'long'}) + ' à ' + d.toLocaleTimeString('fr-FR', {hour: '2-digit', minute: '2-digit'}) + (h > 24 ? '. Plus de 24 h : demande s’il y a du nouveau.' : '');
  p.classList.toggle('old', h > 24);
}
function askCode() {
  $('bar').hidden = true;
  const pane = make('div', '', {className: 'pane'}), input = make('input', '', {type: 'text', id: 'code', autocomplete: 'off', spellcheck: false, placeholder: 'XXXX-XXXX-XXXX-XXXX-XXXX'}), go = make('button', 'Enregistrer le code', {type: 'button', className: 'main'}), out = make('p', '', {id: 'code-msg'});
  out.setAttribute('role', 'status'); input.setAttribute('aria-label', 'Code de lecture'); input.autocapitalize = 'characters';
  go.onclick = async () => { try { key = await readerKey(input.value); await put('key', key); start(); } catch (e) { out.textContent = e.message; } };
  pane.append(make('h1', 'Tournée en lecture seule'), make('p', 'Tape le code donné de vive voix. Une seule fois sur ce téléphone.'), input, go, out, make('p', 'Tu ne peux rien modifier ni renvoyer. Protège ce téléphone par un code ou Face ID.', {className: 'soft'}));
  main.replaceChildren(pane);
}
function empty(text) { now = null; $('age').textContent = 'Aucune donnée sur ce téléphone'; $('age').classList.remove('old'); const p = make('div', '', {className: 'pane'}); p.append(make('p', text)); main.replaceChildren(p); }

// La vraie page Tournée, en mode invité déjà existant. Rien n'y est modifié : on lui donne les données après son ouverture.
async function showTour() {
  const f = make('iframe', '', {title: 'Tournée en lecture seule', src: '../../big-cthu-beta/tournee-complete.html?passation-fichier=1'}), mine = now;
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
  pane.append(make('h2', new Date(y, m - 1, 1).toLocaleDateString('fr-FR', {month: 'long', year: 'numeric'})), row, grid, make('p', p.n + ' : ' + p.days.filter(d => d.startsWith(month)).length + ' jour(s) ce mois-ci. Les fiches couvrent seulement les jours travaillés des 14 prochains jours.', {className: 'soft'}));
  main.replaceChildren(pane);
}
async function show() { $('v-tour').setAttribute('aria-pressed', view === 'tour'); $('v-plan').setAttribute('aria-pressed', view === 'plan'); if (!now) return; age(); try { view === 'tour' ? await showTour() : showPlan(); } catch (e) { say(e.message); } }
async function start() {
  $('bar').hidden = false;
  const text = await get('file');
  if (!text) return empty('Touche « Ouvrir la mise à jour reçue », puis choisis le fichier que tu as reçu.');
  try { now = await openUpdate(key, text); await show(); }
  catch (e) { if (e.expired) await del('file'); empty(e.message); }
}
$('file').onchange = async () => {
  const f = $('file').files[0]; if (!f) return; say('Vérification…');
  try {
    if (f.size > MAX_FILE) throw Error('Ce fichier est trop gros.');
    const text = await f.text(), next = await openUpdate(key, text, {newerThan: now?.at || 0});
    await put('file', text); // une seule écriture, après contrôle : une mauvaise copie n'efface jamais la bonne
    now = next; month = ''; view = 'tour'; say('✓ Mise à jour ouverte.', true); await show();
  } catch (e) { say(e.message); } finally { $('file').value = ''; }
};
$('v-tour').onclick = () => { view = 'tour'; show(); }; $('v-plan').onclick = () => { view = 'plan'; show(); };
document.addEventListener('visibilitychange', async () => { if (document.hidden || !now) return; age(); if (Date.now() > now.packet.exp) { await del('file'); empty('Cette période est terminée. Demande une nouvelle mise à jour.'); } });
try { key = await get('key'); key ? await start() : askCode(); } catch { main.replaceChildren(make('p', 'Ce navigateur bloque le rangement local. Ferme la navigation privée.', {className: 'pane'})); }
