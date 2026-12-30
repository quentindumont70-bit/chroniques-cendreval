// Côté titulaire : envoi en lecture seule à une personne du Planning, par lien à toucher. Ses jours, ou toute la Tournée sur 14 jours.
// Un fichier ne sert que lorsque les photos ne tiennent pas dans le lien.
// S'appuie sur les fonctions de Tournée (list, P, st…) sans rien écrire d'autre que le code de lecture, rangé dans le coffre.
import {makeCode, readCode, readerKey, makeUpdate, workedDays, nextDays, photoRefs, asFile, asLink, pairLink, MAX_LINK} from './tournee-lecture-core.js';
import {defaultExpiry, pickState, pickPatient, shrinkDataUrl, PHOTO_STEPS} from './tournee-passation-scope-v4.js';
import {guide} from './tournee-lecture-guide.js';
import qrcode from './tournee-qr.js';
/* global P, st, list, who, cyk, TODAY, TOUR_STORE, secureKey, secureBooted, secureConflictDetected, secureGen, equipePeople, equipeData, equipeGo, tqWeeks, tourCommandReadRules, remGuestReadLocalPhotos, tqShareTxRead, tqShareTxScope, tqShareTxProject, TQ_SHARE_TX_KEY, ensureVaultSaved, closePk, CFG */
const SLOT = 'lecture_v1', make = (tag, text, props = {}) => Object.assign(document.createElement(tag), {textContent: text ?? '', ...props});
const codes = () => { const x = st.get(SLOT, {}); return x && typeof x === 'object' && !Array.isArray(x) ? x : {}; };
const address = () => new URL('./tournee-lecture.html', location.href).href.split(/[?#]/)[0];
let chosen = '', ready = null, topic = '', step = 0;

async function saveSlot(id, value) { st.set(SLOT, {...codes(), [id]: value}); await ensureVaultSaved(); }
async function codeFor(person, fresh) {
  const now = codes()[person.id];
  if (!fresh && now && readCode(now.code)) return now;
  const next = {code: makeCode(), sent: 0, photos: [], all: !!now?.all}; await saveSlot(person.id, next); return next;
}
function scope(person) {
  tqWeeks(true); tourCommandReadRules();
  const plan = equipeData(), days = codes()[person.id]?.all ? nextDays(TODAY) : workedDays(plan, person.id, TODAY), on = {}, ids = new Set();
  for (const d of days) { on[d] = list(d, true).map(p => p.id); on[d].forEach(id => ids.add(id)); }
  return {plan, days, on, ids, patients: P.filter(p => ids.has(p.id))};
}
// partial : la personne a accepté de laisser de côté les photos non vérifiées.
async function build(person, partial, file) {
  if (!secureBooted || !secureKey || secureConflictDetected || CFG.ref) throw Error('Coffre indisponible. Vérifie le bandeau de sauvegarde.');
  await ensureVaultSaved();
  const {plan, days, on, ids, patients} = scope(person);
  if (!days.length) throw Error(person.n + ' n’a aucun jour dans les 14 prochains jours du Planning.');
  if (!patients.length) throw Error('Aucun patient prévu ces jours-là.');
  const gen = secureGen, inv = await remGuestReadLocalPhotos(patients, secureKey, () => secureGen === gen);
  if (inv.etat !== 'ok' && inv.etat !== 'illisible') throw Error('Les photos n’ont pas pu être lues. Réessaie dans un instant.');
  const left = inv.illisibles + inv.nonProuvees;
  if (left && !partial) throw Object.assign(Error(left + ' photo(s) non vérifiée(s) ne partiront pas. Les ' + inv.lisibles + ' autres sont prêtes.'), {left});
  const source = {}; for (const k of TOUR_STORE.keys()) if (k.startsWith('tidel_')) source[k] = TOUR_STORE.getItem(k);
  let state = pickState(source, days, [...ids]);
  state = tqShareTxProject(state, (await tqShareTxScope(tqShareTxRead(source[TQ_SHARE_TX_KEY] ?? null), days, on, patients)).included);
  for (const d of days) state['tidel_ord_' + d] = JSON.stringify(on[d]);
  const care = (p, d) => cyk(p, d) === 'gr' && p.soinsG ? p.soinsG : (p.soins || '');
  state.tidel_Pl = JSON.stringify(patients.map(p => pickPatient(p, Object.fromEntries(days.filter(d => on[d].includes(p.id)).map(d => [d, care(p, d)])))));
  const ordos = st.get('ordos', []); state.tidel_ordos = JSON.stringify(Array.isArray(ordos) ? ordos.filter(o => o && ids.has(o.pid) && !o.done) : []);
  state.tidel_who = JSON.stringify(person.n);
  if (secureGen !== gen) throw Error('La Tournée vient de changer. Touche encore le bouton.');
  const {refs, all} = await photoRefs(Object.fromEntries(inv.map)), slot = await codeFor(person), key = await readerKey(slot.code), limit = nextDays(TODAY, 62).at(-1);
  const base = {packet: {version: 3, days, exp: defaultExpiry(days.at(-1)), on, state}, refs, planning: {n: person.n, c: person.c, days: Object.keys(plan).filter(d => d >= TODAY && d <= limit && Array.isArray(plan[d]) && plan[d].includes(person.id))}};
  const count = Object.keys(all).length, fresh = Object.keys(all).filter(h => !slot.photos?.includes(h)), what = days.length + ' jour(s), ' + patients.length + ' patient(s)' + (left ? ', ' + left + ' photo(s) non vérifiée(s) laissée(s) de côté' : '');
  const done = x => ({...x, gen: secureGen, id: person.id, file});
  if (file) {
    const at = new Date(), name = 'Tournee-photos-' + at.toLocaleDateString('sv-SE') + '-' + at.toTimeString().slice(0, 5).replace(':', 'h') + '.txt';
    return done({share: {files: [new File([asFile(await makeUpdate(key, {...base, carry: all}))], name, {type: 'text/plain'})]}, what: what + ', ' + count + ' photo(s)', sentPhotos: Object.keys(all), rest: 0});
  }
  // Lien : d'abord avec les nouvelles photos, de plus en plus réduites ; sinon les textes seuls, et on le dit.
  let link = '', rest = 0;
  for (const [side, quality] of fresh.length ? PHOTO_STEPS : []) {
    const carry = {}; let size = 0;
    for (const h of fresh) { carry[h] = await shrinkDataUrl(all[h], side, quality); size += carry[h].length; if (size > MAX_LINK * 1.2) break; }
    if (size > MAX_LINK * 1.2) continue;
    const x = asLink(await makeUpdate(key, {...base, carry}), address()); if (x.length <= MAX_LINK) { link = x; break; }
  }
  if (!link) { link = asLink(await makeUpdate(key, base), address()); rest = fresh.length; if (link.length > MAX_LINK) throw Error('Trop de fiches pour un lien. Utilise « Envoyer le fichier avec les photos ».'); }
  const at = new Date().toLocaleString('fr-FR', {day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit'});
  return done({share: {text: 'Tournée mise à jour le ' + at + '. Touche le lien :\n' + link}, what: what + (fresh.length && !rest ? ', ' + fresh.length + ' nouvelle(s) photo(s)' : ''), sentPhotos: rest ? slot.photos?.filter(h => all[h]) || [] : Object.keys(all), rest});
}
// iPhone exige un geste récent pour la feuille de partage : si la préparation a été longue, un second appui suffit.
async function deliver(person, partial, file) {
  if (!ready || ready.id !== person.id || ready.gen !== secureGen || ready.file !== file) ready = await build(person, partial, file);
  const {share, what, sentPhotos, rest} = ready; let how = 'Choisis la conversation.';
  if (navigator.share && (!file || navigator.canShare?.(share))) {
    try { await navigator.share(share); }
    catch (e) { if (e.name === 'AbortError') return ''; if (e.name === 'NotAllowedError') return 'C’est prêt : ' + what + '. Touche encore le bouton pour envoyer.'; throw e; }
    how = '';
  } else if (file) { const f = share.files[0], u = URL.createObjectURL(f), a = make('a', '', {href: u, download: f.name}); document.body.append(a); a.click(); setTimeout(() => { a.remove(); URL.revokeObjectURL(u); }, 30000); how = 'Fichier enregistré.'; }
  else { if (!await copy(share.text)) throw Error('La copie est bloquée ici. Réessaie depuis Safari.'); how = 'Message copié : colle-le dans la conversation.'; }
  ready = null; await saveSlot(person.id, {...codes()[person.id], sent: Date.now(), photos: sentPhotos});
  return '✓ ' + what + '. ' + how + (rest ? ' ' + rest + ' nouvelle(s) photo(s) ne tiennent pas dans le lien : envoie aussi le fichier avec les photos.' : '');
}
async function copy(text) { try { await navigator.clipboard.writeText(text); return true; } catch { return false; } }

// QR code dessiné ici, en SVG : le code de lecture ne passe par aucun service.
function qr(text) {
  const q = qrcode(0, 'M'); q.addData(text); q.make();
  const n = q.getModuleCount(), m = 4, svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), path = document.createElementNS(svg.namespaceURI, 'path'); let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x + m} ${y + m}h1v1h-1z`;
  svg.setAttribute('viewBox', `0 0 ${n + 2 * m} ${n + 2 * m}`); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'QR code pour relier le téléphone'); svg.id = 'lec-qr';
  svg.style.cssText = 'display:block;width:min(100%,300px);margin:0 auto;background:#fff;border-radius:14px'; path.setAttribute('d', d); path.setAttribute('fill', '#000'); svg.append(path); return svg;
}

export function open(note = '') {
  const host = document.getElementById('pki'), mine = who(), all = equipePeople(), others = all.filter(p => p.n !== mine), people = others.length ? others : all;
  const btn = (text, run, cls = 'btn') => { const b = make('button', text, {type: 'button', className: cls}); b.style.cssText = 'width:100%;justify-content:center;margin-bottom:10px'; b.onclick = async () => { if (b.disabled) return; b.disabled = true; try { await run(b); } catch (e) { status.textContent = e.message || 'Action impossible.'; } finally { b.disabled = false; } }; return b; };
  const status = make('p', note, {className: 'sub', id: 'lec-msg'}); status.setAttribute('role', 'status');
  const close = btn('Fermer', () => closePk(), 'btn ghost'), title = make('h3', 'Lecture seule', {tabIndex: -1});
  host.replaceChildren(make('div', '', {className: 'grab'}), title);
  document.getElementById('pk').classList.add('on');
  const planning = () => btn('Ouvrir le Planning', () => { closePk(); equipeGo(); });
  if (!people.length) { host.append(make('p', 'D’abord, le Planning. Note les prénoms, puis place les jours de chacun. Reviens ensuite ici : Remplas, « Lecture seule ».'), planning(), close); title.focus(); return; }
  const person = people.find(p => p.id === chosen) || people[0]; chosen = person.id;
  let s; try { s = scope(person); } catch { host.append(make('p', 'Les règles de tournée sont illisibles. Rien ne sera envoyé.'), close); return; }
  const short = d => new Date(d + 'T12:00:00').toLocaleDateString('fr-FR', {weekday: 'short', day: 'numeric', month: 'short'}), saved = codes()[person.id], empty = !s.days.length || !s.patients.length;
  // Qui et quoi.
  const choice = () => {
    const label = make('label', 'Pour qui', {className: 'fl'}), pick = make('select', '', {id: 'lec-who'}); pick.append(...people.map(p => new Option(p.n, p.id, false, p.id === person.id))); pick.onchange = () => { chosen = pick.value; ready = null; topic = ''; open(); }; label.append(pick);
    const what = make('label', 'Quoi', {className: 'fl'}), range = make('select', '', {id: 'lec-what'}); range.append(new Option('Ses jours du Planning (conseillé)', 'jours', false, !saved?.all), new Option('Toute la Tournée, 14 jours', 'tout', false, !!saved?.all)); what.append(range);
    range.onchange = async () => { const all = range.value === 'tout'; await saveSlot(person.id, {...await codeFor(person), all}); ready = null; open(); };
    for (const x of [pick, range]) x.style.cssText = 'width:100%;min-height:46px;padding:8px 10px;font-size:16px;border-radius:12px';
    return [label, what, make('p', !s.days.length ? person.n + ' n’a aucun jour dans les 14 prochains jours du Planning. Place ses jours, puis reviens ici.' : empty ? 'Aucun patient prévu ces jours-là.' : person.n + ' verra ' + s.patients.length + ' patient(s)' + (saved?.all ? ' : tous ceux des 14 prochains jours.' : ', pour : ' + s.days.map(short).join(', ')) + ' Rien ne revient vers toi.', {id: 'lec-scope'}), ...(empty ? [planning()] : [])];
  };
  const go = file => async () => {
    if (empty) throw Error('Rien à envoyer : vérifie ses jours dans le Planning.');
    status.textContent = 'Préparation…'; host.querySelector('#lec-some')?.remove();
    try { status.textContent = await deliver(person, false, file); }
    catch (e) { if (!e.left) throw e; status.textContent = e.message; const some = btn('Envoyer sans ces photos', async () => { status.textContent = 'Préparation…'; status.textContent = await deliver(person, true, file); }, 'btn ghost'); some.id = 'lec-some'; status.after(some); }
  };
  const send = () => btn('🔗 Envoyer la mise à jour', go(false)), big = cls => btn('📷 Envoyer le fichier avec les photos', go(true), cls);
  // Relier à distance : un lien par SMS, à part de la tournée. En secours, code dicté ou QR code.
  const pairing = async () => {
    const slot = await codeFor(person), far = make('details'), code = make('p', slot.code, {id: 'lec-code'}), url = pairLink(slot.code, address()), body = 'Pour relier ton téléphone à ma tournée, touche ce lien une seule fois :\n' + url;
    code.style.cssText = 'font:700 22px ui-monospace,monospace;text-align:center;margin:10px 0';
    const sms = make('a', '💬 Envoyer le lien de liaison par SMS', {className: 'btn', id: 'lec-sms', href: 'sms:?&body=' + encodeURIComponent(body)}); sms.style.cssText = 'display:flex;width:100%;min-height:48px;align-items:center;justify-content:center;box-sizing:border-box;margin-bottom:10px;text-decoration:none';
    const near = make('details', '', {id: 'lec-near'}); near.append(make('summary', 'Vous êtes ensemble ? QR code'), make('p', person.n + ' le vise avec l’appli Appareil photo et touche le bandeau jaune. Pas avec le « lecteur de code » du centre de contrôle.'), qr(url));
    far.append(make('summary', 'Le SMS ne marche pas ? Code à dicter'), make('p', 'Appelle ' + person.n + ' et dicte ces 12 signes. Ils se tapent sous « On t’a dicté un code ? », sur la page ouverte par le lien de la tournée (étape suivante).'), code);
    return [sms, make('p', 'N’envoie pas la tournée dans cette conversation SMS : avec les deux liens, n’importe qui pourrait ouvrir les fiches.', {className: 'warnbox'}), far, near];
  };
  const link = [{t: 'Relie son téléphone', p: ['À faire une seule fois. Touche le bouton, choisis ' + person.n + ' et envoie le SMS.', person.n + ' touche le lien et voit « Téléphone relié ». Rien à taper.'], more: pairing, next: 'SMS envoyé'}];
  const sending = {t: 'Envoie la tournée', p: ['Pas par SMS cette fois : choisis ta messagerie de santé sécurisée si possible, sinon une autre appli que les SMS.', 'Touche le bouton, puis choisis ' + person.n + '. Si l’iPhone ne l’ouvre pas du premier coup, touche encore.'], more: () => [send()]};
  const check = {t: 'Vérifie que c’est arrivé', p: [person.n + ' touche ce second lien. En haut de son écran, « Données du… » doit montrer l’heure de maintenant.', 'Si « Photos manquantes » apparaît, envoie aussi le fichier :'], more: () => [big('btn ghost')]};
  const TOPICS = {
    debut: ['Première fois', () => [{t: 'Choisis quoi montrer', p: [], more: choice}, ...link, sending, check, {t: 'Et ensuite ?', p: ['À chaque changement, reviens ici et touche « Envoyer la mise à jour ». ' + person.n + ' touche le nouveau lien, c’est tout.', 'Un envoi oublié n’est pas grave : le suivant contient tout.']}]],
    photos: ['Photos manquantes', () => [{t: 'Envoie le fichier', p: ['Il contient toutes les photos des fiches envoyées.'], more: () => [big('btn')]}, {t: 'De son côté', p: [person.n + ' enregistre le fichier dans Fichiers, puis touche « Aide » et « Il manque des photos ». Tout y est guidé.']}]],
    vide: ['Téléphone effacé ou nouveau', () => [{t: 'C’est réparable', p: ['Après environ une semaine sans ouverture, Safari peut effacer les données. Tu n’as rien perdu de ton côté.', 'On relie son téléphone, puis on renvoie tout, photos comprises.']}, ...link, {...sending, more: async () => { if (codes()[person.id]?.photos?.length) { await saveSlot(person.id, {...codes()[person.id], photos: []}); ready = null; } return [send()]; }}, check]],
    fin: ['Couper l’accès', () => [{t: 'Change le code', p: ['Les prochains envois ne s’ouvriront plus sur l’ancien téléphone. Ce qui a déjà été reçu y reste jusqu’à la fin de la période, ou jusqu’à ce que ' + person.n + ' touche « Mes jours » puis « Effacer les fiches de ce téléphone ».'], more: () => [btn('Changer le code', async b => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Confirmer : couper l’ancien téléphone'; return; } await codeFor(person, true); ready = null; status.textContent = '✓ Accès coupé pour les prochains envois.'; b.disabled = true; b.hidden = true; }, 'btn ghost')]}]]
  };
  const start = !saved?.sent && topic === '' ? 'debut' : topic, show = id => { topic = id; step = 0; ready = null; open(); };
  if (start && TOPICS[start]) {
    topic = start;
    const [name, steps] = TOPICS[start], g = guide(name, steps(), {step, button: (t, run, quiet) => { const b = btn(t, run, quiet ? 'btn ghost' : 'btn'); b.style.marginBottom = '0'; b.style.flex = '1'; return b; }, onStep: n => { step = n; status.textContent = ''; }, onEnd: () => show('menu')});
    host.append(g.box, status, btn('Toutes les options', () => show('menu'), 'btn ghost'), close);
    g.ready.then(() => { status.textContent = note; });
    const css = make('style', '.lec-guide h2{font-size:21px;margin:4px 0 10px;outline:0}.lec-count{opacity:.75;margin:0}.lec-nav{display:flex;gap:8px;margin:14px 0 10px}.lec-guide summary{min-height:44px;display:flex;align-items:center;font-weight:700}.lec-guide summary::after{content:"▾";margin-left:auto}'); host.append(css);
    title.focus(); return;
  }
  host.append(...choice(), ...(empty ? [] : [send()]), status, make('p', saved?.sent ? 'Dernier envoi : ' + new Date(saved.sent).toLocaleString('fr-FR', {weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit'}) + '.' : '', {className: 'sub', hidden: !saved?.sent}), make('p', '📖 Guides pas à pas', {className: 'lab'}));
  for (const id of Object.keys(TOPICS)) host.append(btn(TOPICS[id][0], () => show(id), 'btn ghost'));
  host.append(close); title.focus();
}
