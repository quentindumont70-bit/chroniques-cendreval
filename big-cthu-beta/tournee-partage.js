// Tournée partagée : stockage du partage, déroulé de la synchro et écran « Partage ».
// La fusion est dans tournee-partage-core.js, la liaison dans tournee-partage-lien.js.
import * as C from "./tournee-partage-core.js";
import * as L from "./tournee-partage-lien.js";
import {indexedDbBackend} from "./tournee-photo-store.js";
import {classifyPhotoProvenance, makeVerifiedPhotoRecord, readVerifiedPhoto} from "./tournee-photo-identity.mjs";

const H = window.TOURNEE_PARTAGE_HOST;
const DB = "bigcthu_tournee_partage_v1", END_FLAG = "bigcthu_tournee_partage_fin", NUL = "\0", DAY = 864e5;
const JPEG = /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/;
// Coches, heures de passage et ordre : trop fréquents pour le journal, sauf désaccord.
const QUIET = /^(done_|dt_|memod_|fac_|ord_|fh_|tk_|planning_v1)/;
const MAX_FILE_PHOTOS = 40 * 1024 * 1024, MAX_JOURNAL = 300;
const enc = new TextEncoder(), dec = new TextDecoder();
const $ = id => document.getElementById(id);
let pair = null, meta = null, journal = [], rev = 0, link = null, channel = null, status = {relays: 0, connected: false};
let notice = "", lastGen = -1, inflight = false, incoming = [], working = Promise.resolve(), photoWait = null, skipPhotos = new Set(), massOk = false, prepared = null, fileBox = null, checked = new Map(), stranger = false, turn = null, turnText = "", refused = false, partSent = new Set();

// ---------- Rangement ----------
let opened;
const base = () => opened ||= new Promise((ok, ko) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore("x"); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); r.onblocked = () => ko(new Error("Stockage occupé")); });
async function idb(mode, make) {
  const db = await base();
  return new Promise((ok, ko) => { const tx = db.transaction("x", mode), r = make(tx.objectStore("x")); tx.oncomplete = () => ok(r?.result); tx.onerror = tx.onabort = () => ko(tx.error || new Error("Partage non enregistré")); });
}
const get = k => idb("readonly", s => s.get(k)), put = (k, v) => idb("readwrite", s => s.put(v, k)), del = k => idb("readwrite", s => s.delete(k));
const savePair = () => put("pair", pair);
// Le suivi est chiffré avec la clé du coffre. Le coffre porte le numéro de version du suivi qui lui correspond :
// un arrêt brutal entre les deux écritures ne peut donc pas passer pour une modification.
async function saveMeta(n = rev) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const box = await crypto.subtle.encrypt({name: "AES-GCM", iv, additionalData: enc.encode("partage-suivi")}, H.key(), enc.encode(JSON.stringify({pair: pair.id, meta, journal})));
  await put("meta:" + n, {iv, box});
}
async function loadMeta(n) {
  const r = await get("meta:" + n); if (!r) return null;
  try { const x = JSON.parse(dec.decode(await crypto.subtle.decrypt({name: "AES-GCM", iv: r.iv, additionalData: enc.encode("partage-suivi")}, H.key(), r.box))); return x.pair === pair.id ? x : null; } catch (_) { return null; }
}
// Une seule opération à la fois.
const run = job => working = working.catch(() => {}).then(job);
const pause = ms => new Promise(r => setTimeout(r, ms));
async function calm() { for (let i = 0; H.busy() && i < 1200; i++) { say("Des modifications t’attendent : elles arriveront quand tu auras fini ta saisie."); await pause(700); } }

// ---------- Photos ----------
const photos = indexedDbBackend();
const people = () => new Map(H.patients().map(p => [p.id, p]));
const photoPath = key => key.replace(NUL, C.SEP), photoKey = p => p.replace(C.SEP, NUL);
async function shareablePhotos() {
  const out = [], list = people(); let kept = 0;
  for (const key of await photos.keys("")) {
    const path = photoPath(key), patient = list.get(key.split(NUL)[0]);
    if (meta.atoms[C.PHOTO_PREFIX + path]?.[3]) { out.push(path); continue; }
    if (!patient) continue;
    const id = key + patient.n + patient.a;
    if (!checked.has(id)) checked.set(id, await classifyPhotoProvenance(await photos.get(key), key, H.key(), patient) === "verified");
    if (checked.get(id)) out.push(path); else kept++;
  }
  pair.oldPhotos = kept;
  return out;
}
async function storePhoto({id, at, url}) {
  const path = C.PHOTO_PREFIX + id, patient = people().get(String(id).split(C.SEP)[0]);
  if (!meta.want[path]) return;
  if (!patient) { delete meta.want[path]; return; }
  if (typeof url !== "string" || url.length > 400_000 || !JPEG.test(url) || !Number.isSafeInteger(at)) throw new Error("Photo reçue invalide");
  const key = photoKey(id), there = await photos.keys(patient.id + NUL);
  if (!there.includes(key)) {
    if (there.length >= 24) { skipPhotos.add(path); return; }
    await photos.put(key, await makeVerifiedPhotoRecord({cryptoKey: H.key(), patient, id: key.split(NUL)[1], at, url, kind: "restored"}));
    if ((await readVerifiedPhoto(await photos.get(key), key, H.key(), patient)).url !== url) throw new Error("Photo non enregistrée");
  }
  C.photoStored(meta, path);
}
async function loadPhoto(id) {
  const key = photoKey(id), patient = people().get(id.split(C.SEP)[0]);
  const r = patient && await photos.get(key), v = r ? await readVerifiedPhoto(r, key, H.key(), patient) : null;
  return v?.status === "verified" ? {id, at: v.at, url: v.url} : null;
}

// ---------- Suivi et fusion ----------
async function follow(deleted = []) {
  await H.saved();
  const found = await shareablePhotos(), gen = H.gen();
  const n = C.track(meta, H.state(), {photos: found, deletedPhotos: deleted});
  lastGen = gen;
  if (n) await saveMeta();
  return n;
}
function remember(rows, silent) {
  const names = people(), now = Date.now(), fresh = new Set(), gone = new Map();
  for (const x of rows) { const [k, , id, f] = x.path.split(C.SEP); if (k === "Pl" && f === "") { if (x.before === null) fresh.add(id); if (x.after === null) gone.set(id, {}); } }
  const out = [];
  for (const x of rows) {
    const [k, , id, f] = x.path.split(C.SEP);
    if (k === "Pl" && gone.has(id)) { if (f && x.before !== null) gone.get(id)[f] = JSON.parse(x.before); continue; }
    if (k === "Pl" && fresh.has(id) && f) continue;
    if (!x.conflict && (silent || QUIET.test(k))) continue;
    const d = C.describe(x.path, new Map([...names].map(([i, p]) => [i, p.n])));
    out.push({t: now, by: pair.peerName, path: x.path, before: x.before, after: x.after, conflict: !!x.conflict, other: x.other ?? null, ...d});
  }
  for (const [id, fields] of gone) if (!silent) out.push({t: now, by: pair.peerName, gone: {id, ...fields}, who: fields.n || "", what: "fiche supprimée"});
  journal = [...out.reverse(), ...journal].slice(0, MAX_JOURNAL);
  return out;
}
// Applique ce que l'autre a envoyé. Coffre et suivi avancent ensemble, ou rien ne change.
async function absorb(rows, known) {
  await calm();
  await follow();
  const gen = H.gen(), state = H.state(), first = pair.role === "remplacant" && !meta.seq[0];
  const r = C.merge(meta, state, rows, known);
  const oldPeople = people(), before = {meta, journal, rev};
  const next = {...r.state, [C.META_KEY]: JSON.stringify({pair: pair.id, rev: rev + 1})};
  if (!H.valid(next)) throw new Error("Données reçues incohérentes. Rien n’a été modifié.");
  if (H.gen() !== gen) throw new Error("Saisie en cours : la synchro va reprendre.");
  meta = r.meta; C.confirm(meta, known); remember(r.journal, first);
  try { await saveMeta(rev + 1); if (H.gen() !== gen) throw new Error("Saisie en cours : la synchro va reprendre."); await H.commit(next); }
  catch (e) { ({meta, journal} = before); await del("meta:" + (rev + 1)).catch(() => {}); throw e; }
  rev++; lastGen = H.gen(); del("meta:" + (rev - 1)).catch(() => {});
  for (const id of r.dropPhotos) await photos.delete(photoKey(id));
  // Nom ou adresse changés par l'autre : les photos déjà vérifiées suivent la fiche.
  for (const [id, p] of people()) {
    const o = oldPeople.get(id); if (!o || (o.n === p.n && o.a === p.a)) continue;
    for (const key of await photos.keys(id + NUL)) { const v = await readVerifiedPhoto(await photos.get(key), key, H.key(), o); if (v.status === "verified") await photos.put(key, await makeVerifiedPhotoRecord({cryptoKey: H.key(), patient: p, id: v.id, at: v.at, url: v.url, kind: "restored"})); }
  }
  if (r.journal.length || r.dropPhotos.length) H.refresh();
}
function massDeletion() { const d = C.patientDeletions(meta); return !massOk && d.gone >= 3 && d.gone > d.live; }
async function done() { pair.lastSync = Date.now(); notice = ""; await savePair(); }

// ---------- Échange en direct ----------
async function push() {
  if (!channel || inflight || closed()) return;
  await follow();
  if (massDeletion()) { notice = "mass"; paint(); await channel.send({t: "accuse", known: meta.seq}); return; }
  const rows = C.delta(meta, H.state());
  if (rows.length) { inflight = true; await channel.send({t: "maj", rows, known: meta.seq}); }
  else await channel.send({t: "accuse", known: meta.seq});
}
async function askPhoto() {
  if (!channel || photoWait) return;
  const path = Object.keys(meta.want).find(p => !skipPhotos.has(p)); if (!path) return;
  photoWait = path; await channel.send({t: "photo?", id: path.slice(C.PHOTO_PREFIX.length)});
}
async function onData(m) {
  if (!m || typeof m !== "object") return;
  if (m.t === "bonjour") {
    if (m.v !== 1) { say("Les deux téléphones n’ont pas la même version de Tournée. Ferme et rouvre l’appli des deux côtés."); return; }
    if (!pair.peer) { pair.peer = channel.peer; link.setPeer(pair.peer); delete pair.code; }
    if (pair.role === "remplacant") { pair.peerName = String(m.name || "").slice(0, 40); setUntil(m.until); }
    if (Array.isArray(m.known) && m.known.length === 2 && m.known.every(Number.isSafeInteger)) { meta.peer = [0, 0]; C.confirm(meta, m.known); }
    meta.peerPhotos = Object.fromEntries((Array.isArray(m.photos) ? m.photos : []).slice(0, 5000).map(p => [String(p), 1]));
    await savePair(); await saveMeta(); await push();
  } else if (m.t === "maj") {
    await absorb(m.rows, m.known); await done();
    // Si notre propre envoi n'est pas encore confirmé, on accuse seulement réception ; sinon on répond avec la suite.
    if (!C.pending(meta)) inflight = false;
    if (inflight) await channel?.send({t: "accuse", known: meta.seq}); else await push();
    await askPhoto(); toast();
  } else if (m.t === "accuse") {
    inflight = false; C.confirm(meta, m.known); await saveMeta(); await done();
    if (C.pending(meta)) await push(); await askPhoto();
  } else if (m.t === "photo?" && typeof m.id === "string") {
    const p = await loadPhoto(m.id); await channel?.send(p ? {t: "photo", ...p} : {t: "photo", id: m.id, url: null});
    if (p) meta.peerPhotos = {...meta.peerPhotos, [m.id]: 1};
  } else if (m.t === "photo" && C.PHOTO_PREFIX + m.id === photoWait) {
    if (m.url) await storePhoto(m); else skipPhotos.add(photoWait);
    photoWait = null; await saveMeta();
    if (wanted()) await askPhoto(); else H.refreshPhotos();
  }
  paint();
}
const wanted = () => Object.keys(meta?.want || {}).filter(p => !skipPhotos.has(p)).length;
function toast() { if (!H.busy()) H.toast("Synchro avec " + (pair.peerName || "l’autre téléphone") + " faite"); }
const failed = e => { console.warn("Partage Tournée :", e?.name || "Erreur"); say(e?.message || "Synchro interrompue."); channel?.close(); };
function say(text) { notice = text; paint(); }

const ended = () => pair && (pair.status === "ferme" || Date.now() > pair.until);
const closed = () => !pair || ended();
function setUntil(t) { if (Number.isSafeInteger(t) && t > 0) { pair.until = t; try { localStorage.setItem(END_FLAG, String(t)); } catch (_) { /* contrôle aussi fait plus bas */ } } }
function start() {
  if (!pair || link || document.hidden || !H.ready()) return;
  if (pair.role === "remplacant" && ended()) { finish(); return; }
  inflight = false; photoWait = null; skipPhotos = new Set(); stranger = false; linkEnded = ended();
  link = L.openLink({topic: pair.topic, key: pair.key, device: pair.device, role: pair.role, peer: pair.peer, ended: ended(), turn,
    onStatus: s => { status = s; if (s.blocked) refused = true; if (s.connected) refused = false; paint(); },
    onChannel: c => { channel = c; inflight = false; photoWait = null; run(async () => { await follow(); await c.send({t: "bonjour", v: 1, name: pair.myName, until: pair.until, known: meta.seq, photos: await shareablePhotos()}); }).catch(failed); },
    onData: m => run(() => onData(m)).catch(failed),
    onDown: () => { channel = null; inflight = false; photoWait = null; paint(); },
    onStranger: () => { if (!stranger) { stranger = true; say("Un autre téléphone essaie d’utiliser ce code. Il a été refusé."); } },
    onEnd: () => { pair.until = 1; savePair().finally(finish); }});
  paint();
}
function stop() { link?.close(); link = null; channel = null; status = {relays: 0, connected: false}; }
function restart() { stop(); start(); }

// ---------- Début, fin ----------
async function createShare(myName, peerName, until) {
  await run(async () => {
    const old = await get("pair"); if (old?.status === "ferme" || old && Date.now() > old.until) await put("ancien", {topic: old.topic, key: old.key, device: old.device, at: Date.now()});
    const code = L.makeCode(), d = await L.deriveLink(L.readCode(code));
    await begin({role: "titulaire", code, ...d, myName, peerName, until});
    H.namePlanning(myName, peerName);
    await follow();
  });
  restart();
}
async function begin({role, code, topic, key, myName, peerName, until}) {
  stop();
  pair = {v: 1, id: topic, role, code, topic, key, device: L.randomId(), peer: null, myName, peerName, until, status: "ouvert", created: Date.now(), lastSync: 0};
  meta = C.newMeta(role === "titulaire" ? 0 : 1); journal = []; massOk = false; checked = new Map();
  rev = Date.now(); await saveMeta(rev);
  await H.commit({...H.state(), [C.META_KEY]: JSON.stringify({pair: pair.id, rev})});
  await savePair();
  document.body.classList.toggle("tournee-remplacant", role === "remplacant");
}
async function join(text, myName) {
  const code = L.readCode(text); if (!code) throw new Error("Ce code n’est pas bon. Vérifie les 20 signes.");
  if (H.patients().length) throw new Error("Cette appli contient déjà des patients. Pour ne rien mélanger, le partage se rejoint depuis une Tournée vide.");
  await run(async () => {
    const d = await L.deriveLink(code);
    await H.commit(Object.fromEntries(Object.entries(H.state()).filter(([k]) => !C.isShared(k)).concat([["tidel_Pl", "[]"]])));
    await begin({role: "remplacant", ...d, myName, peerName: "", until: Date.now() + 366 * DAY});
    H.welcome(myName);
  });
  restart();
}
async function cut() { stop(); pair.status = "ferme"; pair.closed = Date.now(); delete pair.code; await savePair(); start(); }
let finishing = false;
async function finish() {
  if (finishing) return; finishing = true;
  stop(); document.body.classList.add("tournee-fin");
  let left = 0; try { await run(() => follow()); left = C.pending(meta); } catch (_) { /* rien à sauver */ }
  if (!left || Date.now() > Math.max(pair.until, pair.lastSync) + 30 * DAY) return erase();
  paint();
}
async function erase() {
  stop();
  for (const key of await photos.keys("")) await photos.delete(key);
  await H.commit(Object.fromEntries(Object.entries(H.state()).filter(([k]) => !C.isShared(k) && k !== C.META_KEY).concat([["tidel_Pl", "[]"]])));
  await idb("readwrite", s => s.clear()); try { localStorage.removeItem(END_FLAG); } catch (_) { /* sans effet */ }
  pair = null; meta = null; journal = [];
  document.body.classList.add("tournee-fin"); paint("fini");
}

// ---------- Fichier ----------
async function prepareFile() {
  prepared = null;
  return run(async () => {
    await follow(); if (massDeletion()) { notice = "mass"; return; }
    const gen = H.gen(), have = await shareablePhotos();
    const rows = C.delta(meta, H.state()), list = []; let size = 0, more = 0;
    for (const id of have) {
      if (meta.peerPhotos?.[id] || partSent.has(id)) continue;
      if (size > MAX_FILE_PHOTOS) { more++; continue; }
      const p = await loadPhoto(id); if (p) { list.push(p); size += p.url.length; }
    }
    const text = await L.sealFile(pair.key, {v: 1, role: pair.role, name: pair.myName, until: pair.until, known: meta.seq, rows, photos: list, have, device: pair.device});
    const now = new Date(), stamp = now.toLocaleDateString("sv-SE") + "-" + now.toTimeString().slice(0, 5).replace(":", "h");
    prepared = {file: new File([text], "Tournee-mise-a-jour-" + stamp + ".txt", {type: "text/plain"}), photos: list.length, more, gen, ids: list.map(x => x.id)};
  });
}
// Un seul bouton : prépare puis ouvre la feuille de partage. Si la préparation a été trop longue pour le téléphone
// (il exige un geste récent), le fichier est gardé et un second appui suffit.
async function sendUpdate() {
  if (!prepared?.wait || prepared.gen !== H.gen()) { say("Préparation du fichier…"); await prepareFile(); }
  if (!prepared) return;
  const {file, photos: n, more} = prepared;
  if (navigator.canShare?.({files: [file]})) {
    try { await navigator.share({files: [file]}); }
    catch (e) {
      if (e.name === "AbortError") { notice = ""; return; }
      if (e.name !== "NotAllowedError") throw e;
      prepared.wait = true; notice = "Le fichier est prêt. Touche encore le bouton pour l’envoyer."; return;
    }
  } else { const a = document.createElement("a"), url = URL.createObjectURL(file); a.href = url; a.download = file.name; document.body.append(a); a.click(); setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 30_000); }
  prepared.wait = false; prepared.sent = true;
  // Trop de photos pour un seul fichier : le prochain contient la suite.
  if (more) prepared.ids.forEach(id => partSent.add(id)); else partSent = new Set();
  notice = "Fichier prêt" + (n ? ", avec " + n + " photo(s)" : "") + ". Une fois reçu, " + other() + " touche « Ouvrir une mise à jour reçue »." + (more ? " Il reste " + more + " photo(s) : touche encore le bouton pour envoyer un second fichier." : "");
}
async function readFile(file) {
  if (file.size > 90 * 1024 * 1024) throw new Error("Fichier trop volumineux.");
  const x = await L.openFile(pair.key, await file.text());
  if (x.v !== 1 || x.role === pair.role) throw new Error("Ce fichier vient de ce téléphone : c’est à l’autre de l’ouvrir.");
  if (typeof x.device === "string" && pair.peer && x.device !== pair.peer) throw new Error("Ce fichier vient d’un autre téléphone que celui relié. Rien n’a été modifié.");
  await run(async () => {
    if (!pair.peer && typeof x.device === "string" && /^[\w-]{8,80}$/.test(x.device)) { pair.peer = x.device; link?.setPeer(pair.peer); delete pair.code; }
    if (pair.role === "remplacant") { pair.peerName ||= String(x.name || "").slice(0, 40); if (Number.isSafeInteger(x.until)) setUntil(x.until); delete pair.code; }
    const first = pair.role === "remplacant" && !meta.seq[0];
    await absorb(x.rows, x.known);
    if (Array.isArray(x.have)) meta.peerPhotos = Object.fromEntries(x.have.slice(0, 5000).map(p => [String(p), 1]));
    let n = 0; for (const p of Array.isArray(x.photos) ? x.photos : []) if (typeof p?.id === "string") { await storePhoto(p); n++; }
    await saveMeta(); await done(); if (n) H.refreshPhotos();
    const left = C.pending(meta);
    notice = "✓ Mise à jour de " + (pair.peerName || "l’autre téléphone") + " reçue" + (n ? ", avec " + n + " photo(s)" : "") + "." + (left && !first ? " Tu as aussi des changements à lui envoyer." : "");
  });
}

// ---------- Écran ----------
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(k => k !== null && k !== undefined && k !== false)); return e; };
const p = (text, className = "tp-sub") => el("p", {className, textContent: text});
const button = (text, action, className = "btn") => { const b = el("button", {type: "button", className, textContent: text}); b.onclick = async () => { if (b.disabled) return; b.disabled = true; try { await action(b); } catch (e) { say(e?.message || "Action impossible. Rien n’a été modifié."); } finally { b.disabled = false; paint(); } }; return b; };
const twice = (text, sure, action) => button(text, b => { if (!b.dataset.sure) { b.dataset.sure = "1"; b.textContent = sure; keep = true; return; } return action(); }, "btn ghost tp-danger");
const field = (label, props) => { const i = el("input", props); return [i, el("label", {className: "fl"}, label, i)]; };
const when = t => { const d = new Date(t), today = new Date().toDateString() === d.toDateString(); return (today ? "aujourd’hui à " : "le " + d.toLocaleDateString("fr-FR", {day: "numeric", month: "long"}) + " à ") + d.toLocaleTimeString("fr-FR", {hour: "2-digit", minute: "2-digit"}); };
const dayEnd = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d, 23, 59, 59).getTime(); };
const isoDay = t => new Date(t).toLocaleDateString("sv-SE");
const other = () => pair.peerName || (pair.role === "titulaire" ? "ton ou ta remplaçant·e" : "le ou la titulaire");
const address = () => new URL("./tournee-rejoindre.html", location.href).href;
let keep = false, form = "", journalBox = null, linkEnded = false;

function stateLine() {
  const n = wanted();
  if (channel) return ["ok", n ? "Relié à " + other() + " · " + n + " photo(s) en route" : inflight ? "Relié à " + other() + " · envoi en cours" : "Relié à " + other() + " · à jour"];
  if (!navigator.onLine) return ["off", "Hors ligne · tes changements partiront plus tard"];
  if (!status.relays) return ["wait", "Connexion…"];
  if (refused) return ["off", "Votre réseau bloque la liaison directe · " + (turn ? "nouvel essai par le relais" : pair.role === "titulaire" ? "envoie un fichier, ou règle la 4G" : "passe par un fichier")];
  return ["wait", "En attente de " + other()];
}
function paint(final) {
  const chip = $("tour-partage-chip");
  if (chip) {
    chip.hidden = !pair || !!final;
    if (pair) {
      const [s, text] = pair.status === "ferme" ? ["off", "Accès de " + other() + " coupé"] : ended() ? ["off", "Partage terminé"] : stateLine(); chip.dataset.state = s;
      const old = pair.lastSync && Date.now() - pair.lastSync > DAY;
      chip.textContent = "🔄 " + (s !== "ok" && !ended() ? "Tournée à deux avec " + other() : text) + (s !== "ok" && !ended() ? pair.lastSync ? " · mise à jour reçue " + when(pair.lastSync) : "" : "") + (old && !channel ? " ⚠" : "");
    }
  }
  const box = $("tour-partage"), end = document.body.classList.contains("tournee-fin");
  if (!box || (box.hidden && !end)) return;
  if (keep) { keep = false; return; }
  if (box.contains(document.activeElement) && /INPUT/.test(document.activeElement.tagName) && document.activeElement.type !== "file" && !end) { const n = $("tp-notice"); if (n) n.textContent = notice === "mass" ? "" : notice; return; }
  box.hidden = false;
  // Formulaire déjà affiché : ne changer que le message, pour garder ce qui est tapé.
  const view = !pair && !end ? "form:" + form + (form === "guide" ? guideStep() : "") + (turn ? "+" : "") + location.search : "";
  if (view && box.dataset.view === view) { $("tp-notice").textContent = notice; return; }
  box.dataset.view = view;
  const body = end ? endView(final) : form === "guide" && (!pair || (pair.role === "titulaire" && !ended())) ? guideView() : form === "reseau" && pair?.role !== "remplacant" ? [head("Régler la 4G"), el("div", {className: "tp-code tp-guide"}, ...relayPanel())] : !pair ? startView() : mainView();
  box.replaceChildren(el("div", {className: "tp-in"}, ...body.flat().filter(Boolean)));
}
const noticeLine = () => el("p", {id: "tp-notice", className: "tp-notice", role: "status", textContent: notice === "mass" ? "" : notice});
const head = title => [el("div", {className: "tp-head"}, el("h2", {textContent: title}), button("Fermer", () => { $("tour-partage").hidden = true; delete $("tour-partage").dataset.view; form = ""; notice = notice === "mass" ? notice : ""; }, "btn ghost"))];

function createForm(after) {
  const rem = H.replacement();
  const [me, l1] = field("Ton prénom", {value: H.me(), maxLength: 40, autocomplete: "off"}), [peer, l2] = field("Prénom de la personne", {value: rem?.qui || "", maxLength: 40, autocomplete: "off"});
  const [until, l3] = field("Accès jusqu’au (inclus)", {type: "date", value: rem && dayEnd(rem.z) > Date.now() ? rem.z : isoDay(Date.now() + 30 * DAY), min: isoDay(Date.now()), max: isoDay(Date.now() + 365 * DAY)});
  return [l1, l2, l3, p("Tu pourras prolonger la date ou couper l’accès à tout moment."), noticeLine(),
    button("Créer le code d’accès", async () => { const a = me.value.trim(), b = peer.value.trim(); if (!a || !b) throw new Error("Il manque un prénom."); if (!until.value || dayEnd(until.value) < Date.now()) throw new Error("Choisis une date à venir."); document.activeElement?.blur(); await createShare(a, b, dayEnd(until.value)); form = after; notice = ""; })];
}
// Guide pas à pas, côté titulaire. L'étape est gardée : on peut quitter l'appli pour envoyer le lien et revenir.
const GUIDE_KEY = "tournee_partage_guide_etape_4", GUIDE_LAST = 6;
const guideStep = () => { try { return Math.min(GUIDE_LAST, Math.max(0, Number(localStorage.getItem(GUIDE_KEY)) || 0)); } catch (_) { return 0; } };
const guideGo = n => { try { localStorage.setItem(GUIDE_KEY, String(n)); } catch (_) { /* stockage refusé */ } notice = ""; form = "guide"; delete $("tour-partage").dataset.view; $("tour-partage").scrollTop = 0; };
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch (_) { /* repli ci-dessous */ }
  const t = el("textarea", {value: text, readOnly: true}); t.style.cssText = "position:fixed;top:0;opacity:0;font-size:16px";
  document.body.append(t); t.select(); t.setSelectionRange(0, text.length);
  try { return document.execCommand("copy"); } catch (_) { return false; } finally { t.remove(); }
}
const copyLink = () => button("📋 Copier le lien", async () => { say(await copyText(address()) ? "✓ Lien copié. Colle-le dans ton message." : "La copie est bloquée. Appuie longtemps sur le lien pour le copier."); });
const guideButton = () => button("📖 Guide étape par étape", () => guideGo(guideStep()), "btn ghost");
const list = (...items) => el("ol", {className: "tp-steps"}, ...items.map(textContent => el("li", {textContent})));
const openRelay = () => { form = "reseau"; notice = ""; };
function relayPanel() {
  if (turn) return [p("✓ La 4G est réglée.", "tp-state"), p("Si les deux téléphones n’arrivent pas à se joindre directement, un relais fait passer les données chiffrées. Il ne peut pas les lire."), noticeLine(),
    twice("Retirer ce relais", "Confirmer : retirer", async () => { await del("relais"); turn = null; notice = ""; if (pair) restart(); })];
  const [box, label] = field("2. Colle ici ce que tu as copié", {id: "tp-turn", value: turnText, autocomplete: "off", spellcheck: false, autocapitalize: "off"});
  box.oninput = () => { turnText = box.value; };
  return [p("À faire seulement si la liaison ne se fait pas en 4G. Une seule fois, sur ce téléphone. Un relais gratuit, Metered, fera passer les données chiffrées sans pouvoir les lire."),
    list("Touche « Ouvrir Metered » et crée un compte gratuit, sans carte bancaire.", "Touche « TURN Server », puis « Credentials », puis « Create Credential ».", "Sur la ligne créée, touche « Get credential », puis « Show ICE Servers Array ».", "Copie tout le texte affiché, reviens ici et colle-le."),
    el("a", {className: "btn ghost", href: "https://dashboard.metered.ca/signup", target: "_blank", rel: "noopener noreferrer", textContent: "1. Ouvrir Metered"}), label,
    button("3. Vérifier et activer", async () => {
      const t = L.readTurn(box.value); if (!t) throw new Error("Il manque une partie. Copie tout le texte, avec « username » et « credential ».");
      box.blur(); say("Vérification… (12 secondes au plus)");
      if (!await L.checkTurn(t)) throw new Error("Le relais n’a pas répondu. Vérifie le texte copié et ton réseau, puis réessaie.");
      await put("relais", t); turn = t; turnText = ""; notice = ""; if (pair) restart();
    }), noticeLine(), p("Cet accès n’est donné, chiffré, qu’au téléphone relié. L’autre téléphone n’a rien à régler.")];
}
function guideView() {
  const n = guideStep(), who = pair ? other() : "ton ou ta remplaçant·e", linked = !!pair?.lastSync || !!channel, code = pair?.code;
  const steps = [
    ["Avant de commencer", () => [p("Il te faut :"), list("ton téléphone, avec Tournée ouverte", "le téléphone de " + who, "du réseau, 4G ou wifi, peu importe"), p("Tu vas créer un code, envoyer un lien, donner le code, puis envoyer un fichier. Ensuite, chaque mise à jour se fait avec un seul bouton.")]],
    ["Crée le code", () => pair ? [p(code || linked ? "✓ C’est fait. Passe à la suite." : "Le code a déjà servi. Passe à la suite.", "tp-state")] : [p("Remplis ces trois lignes, puis touche le bouton."), createForm("guide")]],
    ["Envoie le lien", () => [p("Touche « Copier le lien », ouvre tes messages, colle, envoie à " + who + "."), el("code", {className: "tp-link", id: "tp-guide-link", textContent: address()}), copyLink(), noticeLine(), p("Ce lien ne contient aucun patient. N’écris pas le code dans le même message.")]],
    ["Sur l’autre téléphone", () => [p("À faire par " + who + " sur iPhone :"), list("Ouvrir le lien dans Safari.", "Toucher les trois points ··· en bas, puis « Partager ». Sur un iPhone plus ancien, toucher directement le carré avec une flèche.", "Choisir « Sur l’écran d’accueil », puis « Ajouter ».", "Fermer Safari et ouvrir la nouvelle icône Tournée."), p("Sur Android : ouvrir le lien dans Chrome, menu ⋮, « Ajouter à l’écran d’accueil », puis ouvrir l’icône.")]],
    ["Donne le code", () => !pair ? [p("Il n’y a pas encore de code.", "tp-state"), button("Créer le code", () => guideGo(1))] : code ? [p("Lis ce code à " + who + ", de vive voix :"), el("code", {className: "tp-big", textContent: code}), p("Il se tape dans l’icône Tournée, avec le prénom, puis « Rejoindre ». Il ne sert qu’à un seul téléphone.")] : [p("✓ Le code a servi. Passe à la suite.", "tp-state")]],
    ["Envoie le fichier", () => !pair ? [p("Il n’y a pas encore de code.", "tp-state"), button("Créer le code", () => guideGo(1))] : [p("Touche le bouton. Côte à côte, choisis AirDrop. À distance, passe par une messagerie sécurisée de santé."), sendButton(), p("À faire par " + who + " :"), list("Enregistrer le fichier reçu dans « Fichiers ».", "Ouvrir l’icône Tournée.", "Toucher « Ouvrir une mise à jour reçue » et choisir le fichier.")]],
    ["Et ensuite ?", () => !pair ? [p("Il n’y a pas encore de code.", "tp-state"), button("Créer le code", () => guideGo(1))] : [p("Tu as changé quelque chose : envoie une mise à jour. " + who[0].toUpperCase() + who.slice(1) + " l’ouvre, c’est tout. Un fichier oublié n’est pas grave, le suivant le remplace."), sendButton(), p("Dans l’autre sens, c’est pareil : " + who + " t’envoie son fichier, et tu l’ouvres ici."), fileInput(), p("Le bouton est toujours dans « Remplas », « Tournée à deux ».")]]
  ];
  const [title, content] = steps[n], need = n === 1 && !pair;
  return [head("Guide : Tournée à deux"),
    el("div", {className: "tp-code tp-guide"}, p("Étape " + (n + 1) + " sur " + steps.length, "tp-count"), el("h3", {textContent: title}), ...content().flat(), n === 2 || need ? "" : noticeLine()),
    el("div", {className: "tp-nav"}, n ? button("Retour", () => guideGo(n - 1), "btn ghost") : "", n < GUIDE_LAST ? button(need ? "Plus tard" : "Suivant", () => guideGo(n + 1), need ? "btn ghost" : "btn") : button("Terminé", () => { guideGo(0); form = ""; }))];
}

function startView() {
  const params = !H.patients().length && new URLSearchParams(location.search).get("partage") === "1";
  if (form === "create") return [head("Partager Tournée"), createForm("")];
  if (form === "join" || params) {
    const [code, l1] = field("Code d’accès", {id: "tp-code", placeholder: "XXXX-XXXX-XXXX-XXXX-XXXX", maxLength: 40, autocomplete: "off", spellcheck: false, autocapitalize: "characters"}), [me, l2] = field("Ton prénom", {id: "tp-me", maxLength: 40, autocomplete: "given-name"});
    return [head("Rejoindre une Tournée"), p("Le code s’affiche sur le téléphone de la personne qui partage sa tournée. Il ne sert que pour un seul téléphone."), l1, l2, noticeLine(),
      button("Rejoindre", async () => { if (!me.value.trim()) throw new Error("Il manque ton prénom."); const a = code.value, b = me.value.trim(); document.activeElement?.blur(); await join(a, b); form = ""; notice = "✓ Code accepté. Ouvre maintenant le fichier reçu."; })];
  }
  return [head("Tournée à deux"), p("Une autre personne a la même Tournée que toi sur son téléphone : fiches, codes, photos, passages, transmissions et planning. Ce que l’un change arrive chez l’autre."), noticeLine(),
    guideButton(), button("Partager ma Tournée", () => { form = "create"; notice = ""; }), button("J’ai reçu un code", () => { form = "join"; notice = ""; }, "btn ghost")];
}
function mainView() {
  const [s, text] = stateLine(), owner = pair.role === "titulaire", out = [head("Tournée à deux")], over = ended();
  if (over) out.push(p(pair.status === "ferme" ? "L’accès de " + other() + " est coupé depuis " + when(pair.closed) + "." : "Le partage avec " + other() + " s’est terminé " + when(pair.until) + ".", "tp-state"), p("Son téléphone efface Tournée dès qu’il l’ouvre avec du réseau, ou à la date de fin même sans réseau. Ce qui a déjà été lu ou recopié ne peut pas être repris. Pense à changer les codes sensibles si besoin."));
  else out.push(el("p", {className: "tp-state", textContent: channel ? text : "Avec " + other()}), p(pair.lastSync ? "Dernière mise à jour reçue " + when(pair.lastSync) + "." : owner ? "Rien reçu pour l’instant." : "Il manque les fiches : ouvre le fichier reçu."));
  if (stranger && !over) out.push(p("Un autre téléphone a essayé d’utiliser ce code. Il a été refusé.", "tp-warn"));
  if (notice === "mass") { const d = C.patientDeletions(meta); out.push(p("La synchro attend ton accord : elle supprimerait " + d.gone + " fiches chez " + other() + ".", "tp-warn"), twice("Oui, supprimer aussi là-bas", "Confirmer la suppression", async () => { massOk = true; notice = ""; await run(push); })); }
  else out.push(noticeLine());
  if (!over) out.push(el("div", {className: "tp-code"}, !owner && !meta.seq[0] ? "" : sendButton(), fileInput(), p("Le fichier est chiffré : seuls vos deux téléphones peuvent l’ouvrir. Il contient tout ce qui a changé, photos comprises.")));
  else out.push(fileInput());
  if (pair.code && !over) out.push(el("div", {className: "tp-code"}, el("b", {textContent: "1. Envoie ce lien à " + other()}), el("code", {textContent: address()}), copyLink(), button("Envoyer le lien", async () => { const text2 = "Tournée partagée : ouvre ce lien et suis les étapes. Je te donne le code à part."; if (navigator.share) { try { await navigator.share({title: "Tournée", text: text2, url: address()}); } catch (e) { if (e.name !== "AbortError") throw e; } } else { await copyText(address()); say("Lien copié."); } }, "btn ghost"),
    el("b", {textContent: "2. Donne ce code de vive voix"}), el("code", {className: "tp-big", id: "tp-show-code", textContent: pair.code}), p("Pas dans le même message que le lien. Il ouvre toute ta Tournée et ne sert qu’à un seul téléphone.")));
  if (owner && !over) out.push(guideButton());
  if (!over) {
    const live = el("details", {className: "hst", open: fileBox ?? refused}, el("summary", {textContent: "Sans fichier : synchro directe"}));
    live.ontoggle = () => { fileBox = live.open; };
    live.append(channel ? "" : p(text, "tp-state"), p("Quand Tournée est ouverte sur les deux téléphones en même temps, tout passe tout seul, si le réseau le permet."),
      button("🔄 Synchroniser maintenant", async () => { if (channel) { await run(push); await pause(600); if (notice !== "mass") notice = "C’est à jour."; return; } if (!link) start(); link?.knock(); say("Recherche de " + other() + "…"); for (let i = 0; i < 40 && !channel; i++) await pause(500); if (channel) { notice = ""; return; } notice = "Pas trouvé. Envoie plutôt un fichier."; }, "btn ghost"));
    if (owner) live.append(button(turn ? "📶 4G réglée" : "📶 Régler la 4G", openRelay, "btn ghost"));
    out.push(live);
  }
  if (pair.oldPhotos) out.push(p(pair.oldPhotos + " ancienne(s) photo(s) restent sur ce téléphone : Tournée ne peut pas vérifier à quelle fiche elles appartiennent. Reprends-les depuis la fiche pour les partager."));
  if (Object.keys(meta.want).length && skipPhotos.size) out.push(p(skipPhotos.size + " photo(s) ne sont pas passées. Nouvel essai à la prochaine synchro."));
  out.push(journalView());
  if (owner) {
    if (!over) { const [until, l] = field("Accès jusqu’au (inclus)", {type: "date", value: isoDay(pair.until), min: isoDay(Date.now()), max: isoDay(Date.now() + 365 * DAY)}); until.onchange = async () => { if (until.value && dayEnd(until.value) > Date.now()) { pair.until = dayEnd(until.value); await savePair(); until.blur(); say("Date changée. Le téléphone de " + other() + " la recevra à la prochaine synchro."); if (channel) channel.send({t: "bonjour", v: 1, name: pair.myName, until: pair.until, known: meta.seq, photos: Object.keys(meta.atoms).filter(x => x.startsWith(C.PHOTO_PREFIX) && meta.atoms[x][3]).map(x => x.slice(C.PHOTO_PREFIX.length))}).catch(failed); } }; out.push(l, twice("Couper l’accès de " + other(), "Confirmer : couper l’accès", cut)); }
    else out.push(button("Nouveau partage", async () => { await put("ancien", {topic: pair.topic, key: pair.key, device: pair.device, at: Date.now()}); stop(); await del("pair"); pair = null; form = "create"; notice = ""; }));
  } else out.push(p("Accès ouvert jusqu’au " + new Date(pair.until).toLocaleDateString("fr-FR", {day: "numeric", month: "long", year: "numeric"}) + ". Ensuite, Tournée s’efface de ce téléphone."));
  return out;
}
const sendButton = () => button("📤 Envoyer la mise à jour" + (pair.peerName ? " à " + pair.peerName : ""), sendUpdate);
function fileInput() {
  const i = el("input", {type: "file", id: "tp-file", accept: ".txt,text/plain"});
  i.onchange = async () => { const f = i.files[0]; if (!f) return; say("Lecture du fichier…"); try { await readFile(f); } catch (e) { notice = e?.message || "Fichier illisible. Rien n’a été modifié."; } i.value = ""; paint(); };
  return el("label", {className: "btn tp-open" + (pair.role === "remplacant" && !meta.seq[0] ? "" : " ghost")}, "📥 Ouvrir une mise à jour reçue", i);
}
const human = v => { if (v === null || v === undefined) return "(vide)"; let x; try { x = JSON.parse(v); } catch (_) { x = v; } if (x && typeof x === "object") x = x.t || x.txt || x.n || JSON.stringify(x); return String(x).replace(/<br\s*\/?>/g, "\n").replace(/<[^>]+>/g, "").slice(0, 400) || "(vide)"; };
function journalView() {
  const box = el("details", {className: "hst", open: journalBox ?? journal.some(x => x.conflict && !x.seen)}, el("summary", {textContent: "Changements reçus · " + journal.length}));
  box.ontoggle = () => { journalBox = box.open; };
  if (!journal.length) box.append(p("Rien pour l’instant."));
  journal.slice(0, 60).forEach(x => {
    const row = el("div", {className: "tp-row" + (x.conflict ? " tp-conflict" : "")}, el("b", {textContent: [x.who, x.what].filter(Boolean).join(" · ")}), p(when(x.t) + " · " + (x.by || "")));
    const back = (label, value) => button(label, () => run(async () => { await H.commit(C.withAtom(H.state(), x.path, value)); x.seen = true; x.back = true; await saveMeta(); H.refresh(); await push(); }), "btn ghost");
    if (x.gone) row.append(x.back ? p("Fiche remise.") : button("Remettre la fiche", () => run(async () => { const state = H.state(), list = JSON.parse(state.tidel_Pl); if (!list.some(q => q.id === x.gone.id)) await H.commit({...state, tidel_Pl: JSON.stringify([...list, x.gone])}); x.back = true; await saveMeta(); H.refresh(); await push(); }), "btn ghost"));
    else if (x.conflict && x.other === null && x.before === x.after) row.append(p("Supprimée d’un côté et modifiée de l’autre : la fiche est gardée."));
    else if (x.conflict) { row.append(p("Modifié des deux côtés. Gardé : " + human(x.after)), p("Autre version : " + human(x.other))); if (!x.back && !x.seen) row.append(back("Prendre l’autre version", x.other), button("Garder", async () => { x.seen = true; await run(() => saveMeta()); }, "btn ghost")); }
    else { row.append(p(x.before === null ? "Ajouté : " + human(x.after) : x.after === null ? "Retiré : " + human(x.before) : human(x.before) + " → " + human(x.after))); if (x.before !== null && !x.back) row.append(back("Remettre l’ancienne valeur", x.before)); }
    box.append(row);
  });
  return box;
}
function endView(final) {
  if (final === "fini" || !pair) return [el("h2", {textContent: "Accès terminé"}), p("Le partage est fini. Les fiches, les photos et les notes ont été effacées de ce téléphone."), p("Tu peux supprimer l’icône Tournée.")];
  return [el("h2", {textContent: "Accès terminé"}), p("Il reste " + C.pending(meta) + " changement(s) que " + other() + " n’a pas reçus. Envoie-les, puis Tournée s’efface de ce téléphone."), noticeLine(),
    sendButton(), prepared?.sent && button("C’est envoyé, effacer Tournée", erase), twice("Effacer sans envoyer", "Confirmer : ces changements seront perdus", erase)];
}

// ---------- Démarrage ----------
window.TOURNEE_PARTAGE = {
  open(view) { $("pk").classList.remove("on"); $("tour-partage").hidden = false; delete $("tour-partage").dataset.view; form = view || ""; paint(); if (pair && !channel) link?.knock(); $("tour-partage").scrollTop = 0; },
  get paired() { return !!pair && !ended(); },
  photoDeleted(pid, id) { if (pair) run(async () => { await follow([pid + C.SEP + id]); await push(); }).catch(failed); }
};
async function boot() {
  for (let i = 0; !H.ready() && i < 200; i++) await pause(50);
  if (!H.ready()) return;
  pair = await get("pair") || null; turn = await get("relais") || null;
  if (pair) {
    let ref = null; try { ref = JSON.parse(H.state()[C.META_KEY] || "null"); } catch (_) { /* traité ci-dessous */ }
    const saved = ref?.pair === pair.id ? await loadMeta(ref.rev) : null;
    if (saved) { rev = ref.rev; meta = saved.meta; journal = saved.journal; for (const k of await idb("readonly", s => s.getAllKeys())) if (String(k).startsWith("meta:") && k !== "meta:" + rev) await del(k); }
    else if (pair.role === "titulaire") { say("Le suivi du partage est illisible sur ce téléphone. Tes fiches sont intactes. Recrée un partage."); await put("ancien", {topic: pair.topic, key: pair.key, device: pair.device, at: Date.now()}); await del("pair"); pair = null; }
    else { meta = C.newMeta(1); meta.seq[1] = Date.now(); rev = Date.now(); journal = []; }
  }
  const old = await get("ancien");
  if (old && Date.now() - old.at < 60 * DAY) L.openLink({topic: old.topic, key: old.key, device: old.device, role: "titulaire", ended: true}); 
  if (pair?.role === "remplacant") { document.body.classList.add("tournee-remplacant"); if (ended()) { await finish(); return; } }
  else if (!pair && localStorage.getItem(END_FLAG)) localStorage.removeItem(END_FLAG);
  document.body.classList.toggle("tournee-fin", false);
  start(); paint();
  if (!pair && !H.patients().length && new URLSearchParams(location.search).get("partage") === "1") window.TOURNEE_PARTAGE.open("join");
  document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); else restart(); });
  window.addEventListener("pagehide", stop); window.addEventListener("pageshow", e => { if (e.persisted) restart(); });
  window.addEventListener("online", () => { restart(); }); window.addEventListener("offline", () => paint());
  setInterval(() => {
    if (!pair || document.hidden || !H.ready()) return;
    if (pair.role === "remplacant" && ended()) { finish(); return; }
    if (link && ended() !== linkEnded) { restart(); return; }
    if (H.gen() !== lastGen && !H.busy() && !ended()) run(async () => { if (H.gen() !== lastGen) await (channel ? push() : follow()); }).then(() => paint(), failed);
  }, 4000);
}
const go = () => boot().catch(e => { console.warn("Partage Tournée :", e?.name); });
if (navigator.locks?.request) navigator.locks.request("bigcthu-tournee-partage", () => { go(); return new Promise(() => {}); }); else go();
