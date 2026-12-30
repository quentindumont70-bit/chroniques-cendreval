// Téléphone du titulaire, démonstration. Refuse de tourner ailleurs qu'en local : aucune chance de lire un vrai coffre.
import {makeCode, readerKey, makeUpdate, workedDays} from './consultation-core.mjs';
import {defaultExpiry, pickState, pickPatient} from '../../big-cthu-beta/tournee-passation-scope-v4.js';
const $ = id => document.getElementById(id), say = t => { $('msg').textContent = t; }, KEEP = 'proto_consultation_codes';
if (!['localhost', '127.0.0.1'].includes(location.hostname)) { say('Prototype bloqué hors de l’ordinateur de test.'); $('send').disabled = $('show').disabled = true; }
else {
  const f = Object.assign(document.createElement('iframe'), {title: 'Tournée', src: '../../big-cthu-beta/tournee-complete.html'}); $('main').append(f);
  const app = src => f.contentWindow.eval(src);
  const codeFor = id => { const all = JSON.parse(localStorage.getItem(KEEP) || '{}'); if (!all[id]) { all[id] = makeCode(); localStorage.setItem(KEEP, JSON.stringify(all)); } return all[id]; };
  const people = () => { const L = app('typeof equipePeople==="function"&&typeof secureBooted!=="undefined"&&secureBooted?equipePeople():[]'), s = $('who'), v = s.value; s.replaceChildren(...L.map(p => new Option(p.n, p.id))); if (L.some(p => p.id === v)) s.value = v; return L; };
  $('who').onfocus = people;
  window.refreshPeople = people;
  $('show').onclick = () => { if (!people().length) return say('Note d’abord les prénoms dans l’onglet Planning.'); say('Code de lecture, à dire de vive voix : ' + codeFor($('who').value)); };
  async function build(person) {
    const today = app('TODAY'), plan = app('equipeData()'), days = workedDays(plan, person.id, today);
    if (!days.length) throw Error(person.n + ' n’a aucun jour travaillé dans les 14 prochains jours. Remplis l’onglet Planning.');
    await app('ensureVaultSaved()');
    const on = Object.fromEntries(days.map(d => [d, app(`list(${JSON.stringify(d)},true).map(p=>p.id)`)])), ids = new Set(Object.values(on).flat()), patients = app('P').filter(p => ids.has(p.id));
    f.contentWindow.__ids = [...ids];
    const inv = await app('remGuestReadLocalPhotos(P.filter(p=>__ids.includes(p.id)),secureKey,()=>true)');
    if (inv.etat !== 'ok') throw Error('Une photo n’a pas pu être vérifiée. Aucun fichier créé.');
    const source = app('Object.fromEntries(TOUR_STORE.keys().filter(k=>k.startsWith("tidel_")).map(k=>[k,TOUR_STORE.getItem(k)]))'), state = pickState(source, days, [...ids]);
    for (const d of days) state['tidel_ord_' + d] = JSON.stringify(on[d]);
    state.tidel_Pl = JSON.stringify(patients.map(p => pickPatient(p, Object.fromEntries(days.filter(d => on[d].includes(p.id)).map(d => [d, app('(p,d)=>cyk(p,d)==="gr"&&p.soinsG?p.soinsG:(p.soins||"")')(p, d)])))));
    state.tidel_ordos = JSON.stringify(app('st.get("ordos",[])').filter(o => o && ids.has(o.pid) && !o.done));
    state.tidel_who = JSON.stringify(person.n);
    const photos = Object.fromEntries(inv.map);
    const limit = new Date(Date.parse(today + 'T00:00:00Z') + 62 * 864e5).toISOString().slice(0, 10);
    return {packet: {version: 3, days, exp: defaultExpiry(days.at(-1)), on, state, photos}, planning: {n: person.n, c: person.c, days: Object.keys(plan).filter(d => d >= today && d <= limit && plan[d].includes(person.id))}, patients: patients.length, count: Object.values(photos).flat().length};
  }
  $('send').onclick = async () => {
    const person = people().find(p => p.id === $('who').value); if (!person) return say('Note d’abord les prénoms dans l’onglet Planning.');
    $('send').disabled = true;
    try {
      say('Préparation…'); const b = await build(person), text = await makeUpdate(await readerKey(codeFor(person.id)), b);
      const file = new File([text], 'tournee-lecture-' + new Date().toLocaleString('sv-SE').slice(0, 16).replace(' ', '-').replace(':', 'h') + '.txt', {type: 'text/plain'});
      const u = URL.createObjectURL(file), a = Object.assign(document.createElement('a'), {href: u, download: file.name}); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 1000);
      say(`Fichier prêt : ${b.packet.days.length} jour(s), ${b.patients} patient(s), ${b.count} photo(s), ${(text.length / 1e6).toFixed(1).replace('.', ',')} Mo.`);
    } catch (e) { say(e.message); } finally { $('send').disabled = false; }
  };
}
