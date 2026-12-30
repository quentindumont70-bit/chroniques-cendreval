// Tournée partagée : fusion des deux coffres, sans réseau, sans stockage, sans horloge cachée.
//
// Le coffre est découpé en petits morceaux (« atomes ») : un champ de fiche, un passage validé, un pense-bête…
// Chaque atome porte [n° titulaire, n° remplaçant] : le numéro de la dernière modification connue de chaque côté.
// - un côté connaît déjà la modification de l'autre : la plus récente s'applique ;
// - les deux ont modifié sans se voir : la plus récente gagne, l'autre valeur part au journal, jamais en silence ;
// - notes et transmissions : les lignes des deux côtés sont gardées ;
// - fiche supprimée d'un côté mais modifiée de l'autre : elle est conservée.
export const SEP = "\u0001";
export const PHOTO_PREFIX = "ph" + SEP;
export const META_KEY = "tidel_partage_v1";
// Réglages propres à chaque téléphone : jamais partagés.
const LOCAL = new Set(["partage_v1", "theme", "fs", "fx", "snd", "pin", "edit", "swhint", "lastbk", "bk0", "guided", "news", "vigopen", "pseudo", "who", "lecture_v1"]);
const SETS = /^(done_|abs_|fac_|memod_)/;
const NOTES = /^(pn_|notes_gen$)/;
const RULES = "roster_command_rules_v1"; // {version: nombre de règles, rules: [...]} : découpé par règle
const KEY = /^tidel_[A-Za-z0-9_-]{1,160}$/;
const NAME = /^[^<>"'`&\\\u0000-\u001f]{1,160}$/;
const FORBIDDEN = new Set(["__proto__", "constructor", "prototype"]);
const okName = s => typeof s === "string" && NAME.test(s) && !FORBIDDEN.has(s);

export const isShared = key => KEY.test(key) && !LOCAL.has(key.slice(6));
export function hash(s) {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}
const plain = v => v && typeof v === "object" && !Array.isArray(v);
function listField(rows) {
  if (!rows.length || !rows.every(plain)) return null;
  const week = r => r.pid + "|" + r.week;
  if (rows.every(r => typeof r.pid === "string" && typeof r.week === "string" && okName(week(r))) && new Set(rows.map(week)).size === rows.length) return "week";
  return ["id", "k", "at"].find(f => rows.every(r => ["string", "number"].includes(typeof r[f]) && okName(String(r[f]))) && new Set(rows.map(r => String(r[f]))).size === rows.length) || null;
}

// ---------- Découpage ----------
export function atomizeKey(key, raw, out = new Map()) {
  const k = key.slice(6), put = (kind, name, value) => out.set(k + SEP + kind + SEP + name, value);
  let v;
  try { v = JSON.parse(raw); } catch (_) { put("w", "", raw); return out; }
  if (k === RULES && plain(v) && Array.isArray(v.rules) && (!v.rules.length || listField(v.rules) === "id")) v = v.rules;
  if (Array.isArray(v)) {
    if (!v.length) { put("e", "", "[]"); return out; }
    if (SETS.test(k) && v.every(okName)) { put("e", "", "[]"); for (const x of v) put("s", x, "1"); return out; }
    const f = k.startsWith("ord_") ? null : listField(v);
    if (f) {
      const idOf = r => f === "week" ? r.pid + "|" + r.week : String(r[f]);
      put("e", "", "[]"); put("#", "", JSON.stringify(v.map(idOf)));
      for (const r of v) {
        if (k === "Pl") { put("p", r.id + SEP, "1"); for (const [n, x] of Object.entries(r)) if (n !== "id" && okName(n) && x !== undefined) put("p", r.id + SEP + n, JSON.stringify(x)); }
        else put("l" + f, idOf(r), JSON.stringify(r));
      }
      return out;
    }
  } else if (plain(v) && Object.keys(v).every(okName)) {
    put("e", "", "{}");
    for (const [n, x] of Object.entries(v)) put("o", n, JSON.stringify(x));
    return out;
  }
  put("w", "", raw);
  return out;
}
export function atomize(state, photos = []) {
  const out = new Map();
  for (const [key, raw] of Object.entries(state)) if (isShared(key) && typeof raw === "string") atomizeKey(key, raw, out);
  for (const p of photos) out.set(PHOTO_PREFIX + p, "1");
  return out;
}
const keyOf = path => path.slice(0, path.indexOf(SEP));

// Reconstruit une rubrique. `parts` : Map(kind+SEP+name -> valeur), `before` : valeur actuelle (garde l'ordre des ensembles).
function rebuildKey(k, parts, before) {
  const by = {};
  for (const [p, value] of parts) { const i = p.indexOf(SEP); (by[p.slice(0, i)] ||= new Map()).set(p.slice(i + 1), value); }
  if (by.p) {
    const rows = new Map();
    for (const [name, value] of by.p) {
      const i = name.indexOf(SEP), id = name.slice(0, i), f = name.slice(i + 1);
      if (!rows.has(id)) rows.set(id, {id, n: "", a: "", h: "", soins: ""});
      if (f) rows.get(id)[f] = JSON.parse(value);
    }
    return JSON.stringify(ordered([...rows.keys()], by["#"]).map(id => rows.get(id)));
  }
  const list = Object.keys(by).find(x => x[0] === "l");
  const rows = list ? ordered([...by[list].keys()], by["#"]).map(id => JSON.parse(by[list].get(id))) : null;
  if (k === RULES && (rows || !by.w)) return JSON.stringify({version: rows?.length || 0, rules: rows || []});
  if (rows) return JSON.stringify(rows);
  if (by.s) {
    let old = []; try { old = JSON.parse(before || "[]"); } catch (_) { /* illisible : ordre par défaut */ }
    old = Array.isArray(old) ? old.filter(x => by.s.has(x)) : [];
    return JSON.stringify([...old, ...[...by.s.keys()].filter(x => !old.includes(x)).sort()]);
  }
  if (by.o) return JSON.stringify(Object.fromEntries([...by.o].map(([n, x]) => [n, JSON.parse(x)])));
  if (by.w) return by.w.get("");
  return by.e ? by.e.get("") : undefined;
}
function ordered(ids, order) {
  let want = []; try { want = JSON.parse(order?.get("") || "[]"); } catch (_) { /* ordre par défaut */ }
  const live = new Set(ids), kept = [...new Set(want)].filter(x => live.has(x)), seen = new Set(kept);
  return [...kept, ...ids.filter(x => !seen.has(x)).sort()];
}

// ---------- Nettoyage de ce qui arrive ----------
// Seules les balises nues déjà utilisées par Tournée passent ; toute autre balise devient du texte.
export function safeText(s) {
  return s.replace(/\u0000/g, "").replace(/<(?!(?:br\s*\/?|\/?(?:b|i|u|strong|em)|span class="code"|\/span)>)(?=[a-z/!?])/gi, "‹");
}
function deep(v, d = 0) {
  if (d > 12) throw new TypeError("Données trop imbriquées");
  if (typeof v === "string") return safeText(v);
  if (Array.isArray(v)) return v.map(x => deep(x, d + 1));
  if (plain(v)) {
    const out = {};
    for (const [k, x] of Object.entries(v)) {
      if (FORBIDDEN.has(k)) continue;
      if (["id", "k", "p", "pid", "patientId"].includes(k) && typeof x === "string" && x && !okName(x)) throw new TypeError("Identifiant invalide");
      out[safeText(k)] = deep(x, d + 1);
    }
    return out;
  }
  return v;
}
function cleanAtom(path, value) {
  const parts = path.split(SEP), kind = parts[1];
  if (value === null) return null;
  if (kind === "w") { try { return JSON.stringify(deep(JSON.parse(value))); } catch (e) { if (e instanceof SyntaxError) return safeText(value); throw e; } }
  return JSON.stringify(deep(JSON.parse(value)));
}
const int = n => Number.isSafeInteger(n) && n >= 0;
export function checkAtoms(rows) {
  if (!Array.isArray(rows) || rows.length > 400_000) throw new TypeError("Synchronisation invalide");
  return rows.map(row => {
    if (!Array.isArray(row) || row.length !== 5) throw new TypeError("Synchronisation invalide");
    const [path, a, b, t, value] = row;
    if (typeof path !== "string" || !int(a) || !int(b) || !int(t) || !(value === null || typeof value === "string")) throw new TypeError("Synchronisation invalide");
    const parts = path.split(SEP);
    if (path.startsWith(PHOTO_PREFIX)) {
      if (parts.length !== 3 || !parts.slice(1).every(okName)) throw new TypeError("Photo invalide");
      return [path, a, b, t, value === null ? null : "1"];
    }
    const [k, kind, ...names] = parts;
    if (!isShared("tidel_" + k) || !/^(w|e|s|o|p|#|lid|lk|lat|lweek)$/.test(kind || "") || names.length !== (kind === "p" ? 2 : 1)
      || (kind === "p" && (k !== "Pl" || !okName(names[0]) || (names[1] && (!okName(names[1]) || names[1] === "id"))))
      || (["s", "o", "lid", "lk", "lat", "lweek"].includes(kind) && !okName(names[0]))) throw new TypeError("Rubrique inconnue");
    return [path, a, b, t, cleanAtom(path, value)];
  });
}

// ---------- Suivi ----------
// meta = {me: 0|1, seq: [n, n], peer: [n, n], atoms: {path: [a, b, t, h]}, want: {photo: [a, b, t]}}
// h = null : supprimé. seq = tout ce que ce téléphone connaît ; peer = ce que l'autre a confirmé connaître.
export const newMeta = me => ({me, seq: [0, 0], peer: [0, 0], atoms: {}, want: {}});

// Repère ce qui a changé ici depuis la dernière fois. deletedPhotos : suppressions explicites seulement
// (une photo disparue du stockage n'est jamais comprise comme une suppression).
export function track(meta, state, {photos = [], deletedPhotos = [], now = Date.now()} = {}) {
  const current = atomize(state, photos), atoms = meta.atoms, me = meta.me, gone = new Set(deletedPhotos.map(p => PHOTO_PREFIX + p));
  let seq = meta.seq[me], count = 0;
  const stamp = (path, h) => {
    const old = atoms[path] || [0, 0, 0, null], next = [old[0], old[1], Math.max(now, old[2] + 1), h];
    next[me] = seq + 1; atoms[path] = next; count++;
  };
  for (const [path, value] of current) { const h = hash(value); if (!atoms[path] || atoms[path][3] !== h) stamp(path, h); }
  for (const path of Object.keys(atoms)) {
    if (atoms[path][3] === null || current.has(path)) continue;
    if (path.startsWith(PHOTO_PREFIX) && !gone.has(path)) { const [a, b, t] = atoms[path]; meta.want[path] = [a, b, t]; delete atoms[path]; continue; }
    stamp(path, null);
  }
  if (count) meta.seq[me] = seq + 1;
  return count;
}
// Fiches qui disparaîtraient chez l'autre au prochain envoi (garde-fou contre un effacement massif).
export function patientDeletions(meta) {
  let gone = 0, live = 0;
  for (const [p, [a, b, , h]] of Object.entries(meta.atoms)) {
    if (!p.startsWith("Pl" + SEP + "p" + SEP) || !p.endsWith(SEP)) continue;
    if (h !== null) live++; else if ([a, b][meta.me] > meta.peer[meta.me]) gone++;
  }
  return {gone, live};
}

// Tout ce que l'autre n'a pas encore : [path, a, b, t, valeur | null].
export function delta(meta, state, known = meta.peer) {
  const current = atomize(state), rows = [];
  for (const [path, [a, b, t, h]] of Object.entries(meta.atoms)) {
    if (a <= known[0] && b <= known[1]) continue;
    const value = h === null ? null : path.startsWith(PHOTO_PREFIX) ? "1" : current.get(path);
    if (value === undefined) throw new Error("Suivi à rafraîchir avant l’envoi");
    rows.push([path, a, b, t, value]);
  }
  return rows;
}
export const pending = meta => Object.values(meta.atoms).filter(x => x[meta.me] > meta.peer[meta.me]).length;

const order = (x, y) => x[0] === y[0] && x[1] === y[1] ? "=" : x[0] >= y[0] && x[1] >= y[1] ? ">" : x[0] <= y[0] && x[1] <= y[1] ? "<" : "|";
function unionLines(first, second) {
  try {
    const a = JSON.parse(first), b = JSON.parse(second);
    if (typeof a !== "string" || typeof b !== "string") return null;
    const have = new Set(a.split("\n").map(x => x.trim()));
    const extra = b.split("\n").filter(x => x.trim() && !have.has(x.trim()));
    return JSON.stringify(extra.length ? (a ? a + "\n" : "") + extra.join("\n") : a);
  } catch (_) { return null; }
}

// Fusionne ce qui arrive. Ne modifie ni meta ni state : retourne de nouvelles versions, ou lève une erreur.
// journal : [{path, before, after, conflict}] ; dropPhotos : photos supprimées par l'autre.
export function merge(meta, state, rows, known) {
  rows = checkAtoms(rows);
  if (!Array.isArray(known) || known.length !== 2 || !known.every(int)) throw new TypeError("Synchronisation invalide");
  const next = {me: meta.me, seq: [Math.max(meta.seq[0], known[0]), Math.max(meta.seq[1], known[1])], peer: [...meta.peer], atoms: {...meta.atoms}, want: {...meta.want}};
  const current = atomize(state), touched = new Set(), journal = [], dropPhotos = [], changes = new Map();
  const local = path => { const m = meta.atoms[path]; return m && {v: m, t: m[2], value: m[3] === null ? null : path.startsWith(PHOTO_PREFIX) ? "1" : current.get(path) ?? null}; };
  let bumped = false;
  const accept = (path, v, t, value, conflict, bump) => {
    const before = local(path)?.value ?? null, vv = [v[0], v[1], t, value === null ? null : hash(value)];
    if (bump) { bumped = true; vv[meta.me] = next.seq[meta.me] + 1; }
    next.atoms[path] = vv;
    if (before !== value) { changes.set(path, value); touched.add(keyOf(path)); }
    if ((before !== value || conflict) && !/^(e|#)$/.test(path.split(SEP)[1])) journal.push({path, before, after: value, ...(conflict ? {conflict: true, other: conflict.other} : {})});
  };
  const join = (x, y) => [Math.max(x[0], y[0]), Math.max(x[1], y[1])];

  // Fiche supprimée d'un côté, modifiée de l'autre : on garde toute la fiche.
  const incoming = new Map(rows.map(r => [r[0], r])), kept = new Set(), patientRoot = "Pl" + SEP + "p" + SEP;
  const pids = new Set(rows.filter(r => r[0].startsWith(patientRoot)).map(r => r[0].split(SEP)[2]));
  if (pids.size) {
    const localPaths = new Map();
    for (const p of Object.keys(meta.atoms)) if (p.startsWith(patientRoot)) { const id = p.split(SEP)[2]; if (pids.has(id)) (localPaths.get(id) || localPaths.set(id, []).get(id)).push(p); }
    const remotePaths = new Map();
    for (const p of incoming.keys()) if (p.startsWith(patientRoot)) { const id = p.split(SEP)[2]; (remotePaths.get(id) || remotePaths.set(id, []).get(id)).push(p); }
    for (const id of pids) {
      const root = patientRoot + id + SEP, L = local(root), R = incoming.get(root);
      if (!L) continue;
      const localLive = L.value !== null;
      if (localLive && R && R[4] === null) {
        if (order(L.v, R.slice(1, 3)) === ">") continue;
        // Supprimée là-bas. Une modification d'ici qu'ils n'avaient pas vue la conserve.
        const mine = localPaths.get(id).filter(p => { const x = local(p), y = incoming.get(p); return x.value !== null && (!y || ["|", ">"].includes(order(x.v, y.slice(1, 3)))); });
        if (!mine.length) continue;
        for (const p of localPaths.get(id)) { const x = local(p), y = incoming.get(p); kept.add(p); accept(p, y ? join(x.v, y.slice(1, 3)) : x.v, x.t, x.value, null, !!y); }
        journal.push({path: root, before: "1", after: "1", conflict: true, other: null});
      } else if (!localLive && (!R || R[4] !== null)) {
        // Supprimée ici, modifiée là-bas sans l'avoir vu : l'autre téléphone la conserve et la renverra entière.
        const theirs = remotePaths.get(id).filter(p => { const y = incoming.get(p), x = local(p); return y[4] !== null && (!x || ["|", "<"].includes(order(x.v, y.slice(1, 3)))); });
        const complete = R && R[4] !== null;
        if (theirs.length && !complete) for (const p of remotePaths.get(id)) kept.add(p);
      }
    }
  }

  for (const [path, a, b, t, value] of rows) {
    if (kept.has(path)) continue;
    const v = [a, b], mine = local(path);
    if (path.startsWith(PHOTO_PREFIX)) {
      const id = path.slice(PHOTO_PREFIX.length), rel = mine ? order(mine.v, v) : "<";
      if (value === null) { if (rel === "<" || rel === "|") { next.atoms[path] = [a, b, t, null]; delete next.want[path]; if (mine && mine.value !== null) dropPhotos.push(id); } }
      else if (!mine || (rel === "<" && mine.value === null)) next.want[path] = [a, b, t];
      continue;
    }
    if (!mine) { accept(path, v, t, value); continue; }
    const rel = order(mine.v, v);
    if (rel === ">") continue;
    if (rel === "<") { accept(path, v, t, value); continue; }
    if (mine.value === value) { next.atoms[path] = [...join(mine.v, v), Math.max(mine.t, t), mine.v[3]]; continue; }
    // Les deux côtés ont modifié sans se voir. Même règle sur les deux téléphones.
    const joined = join(mine.v, v), when = Math.max(mine.t, t);
    const mineWins = mine.value === null ? false : value === null ? true : mine.t !== t ? mine.t > t : hash(mine.value) > hash(value);
    const win = mineWins ? mine.value : value, lose = mineWins ? value : mine.value, k = keyOf(path);
    if (NOTES.test(k) && win !== null && lose !== null) { const both = unionLines(win, lose); if (both !== null) { accept(path, joined, when, both); continue; } }
    accept(path, joined, when, win, rel === "|" ? {other: lose} : null);
  }
  if (bumped) next.seq[meta.me]++;

  const nextState = {...state};
  const grouped = new Map([...touched].map(k => [k, new Map()]));
  for (const [path, value] of current) { const k = keyOf(path); if (grouped.has(k) && !changes.has(path)) grouped.get(k).set(path.slice(k.length + 1), value); }
  for (const [path, value] of changes) if (value !== null) grouped.get(keyOf(path)).set(path.slice(keyOf(path).length + 1), value);
  for (const [k, parts] of grouped) {
    const key = "tidel_" + k, content = [...parts.keys()].some(p => !/^[e#]\u0001/.test(p));
    const raw = content || [...parts.keys()].some(p => p[0] === "e") ? rebuildKey(k, parts, state[key]) : undefined;
    if (raw === undefined) delete nextState[key]; else nextState[key] = raw;
    // L'ordre et le contenant découlent du reste : on les aligne sans en faire une nouvelle modification.
    const real = raw === undefined ? new Map() : atomizeKey(key, raw);
    for (const kind of ["#", "e", "w"]) {
      const path = k + SEP + kind + SEP, m = next.atoms[path], h = real.has(path) ? hash(real.get(path)) : null;
      if (m && m[3] !== h) next.atoms[path] = [m[0], m[1], m[2], h];
    }
  }
  if (nextState.tidel_Pl === undefined) nextState.tidel_Pl = "[]";
  return {meta: next, state: nextState, journal, dropPhotos};
}
// Remet une valeur du journal (null = retirer). Retourne un nouvel état.
export function withAtom(state, path, value) {
  const k = keyOf(path), key = "tidel_" + k, parts = new Map([...(state[key] === undefined ? [] : atomizeKey(key, state[key]))].map(([p, v]) => [p.slice(k.length + 1), v]));
  const name = path.slice(k.length + 1);
  if (value === null) parts.delete(name); else { parts.set(name, value); if (name[0] === "p" && !parts.has("p" + SEP + name.split(SEP)[1] + SEP)) throw new Error("Cette fiche n’existe plus."); }
  const raw = rebuildKey(k, parts, state[key]), next = {...state};
  if (raw === undefined) delete next[key]; else next[key] = raw;
  return next;
}
// L'autre téléphone confirme ce qu'il connaît.
export function confirm(meta, known) {
  if (Array.isArray(known) && known.length === 2 && known.every(int)) meta.peer = [Math.max(meta.peer[0], Math.min(known[0], meta.seq[0])), Math.max(meta.peer[1], Math.min(known[1], meta.seq[1]))];
}
// Une photo demandée est arrivée et rangée.
export function photoStored(meta, path) {
  const w = meta.want[path]; if (!w) return;
  meta.atoms[path] = [w[0], w[1], w[2], hash("1")]; delete meta.want[path];
}

// ---------- Étiquettes lisibles ----------
const FIELD = {n: "nom", a: "adresse", acces: "accès et codes", etage: "étage", h: "horaire", soins: "soins", alerte: "alerte", tel: "téléphone", med: "médecin", all: "allergies", atcd: "antécédents", hab: "habitudes", pil: "pilulier", trt: "traitements", labo: "laboratoire", j: "jours de passage", cyc: "cycle", susp: "suspension", cot: "cotation", deb: "début", fin: "fin", nais: "date de naissance"};
const RUB = [["pn_", "notes"], ["done_", "passages faits"], ["dt_", "heures de passage"], ["hx_", "horaire du jour"], ["abs_", "absences"], ["fac_", "facturation"], ["memo_", "pense-bête du jour"], ["memod_", "pense-bête coché"], ["cs_", "constantes"], ["ord_", "ordre de la tournée"], ["rdv_", "rendez-vous"], ["ard_", "ardoise"], ["nais_", "date de naissance"], ["fh_", "historique de fiche"], ["tk_", "rappel de soin"], ["planning_v1", "planning"], ["planning_inf", "noms et couleurs du planning"], ["ordos", "ordonnances"], ["remps", "remplacements"], ["contacts", "contacts"], ["pb", "pense-bête"], ["stock", "stock"], ["notes_gen", "transmissions générales"], ["absences_journal", "journal des absences"]];
export function describe(path, names = new Map()) {
  const [k, kind, a, b] = path.split(SEP);
  if (k === "ph") return {who: names.get(kind) || "", what: "photo"};
  if (k === "Pl") return {who: names.get(a) || "", what: kind !== "p" ? "ordre des fiches" : b ? FIELD[b] || b : "fiche"};
  const rub = RUB.find(([p]) => k.startsWith(p)), rest = rub ? k.slice(rub[0].length) : "", day = /^\d{4}-\d{2}-\d{2}$/.test(rest) ? rest : "";
  return {who: names.get(rest) || names.get(a) || "", what: (rub ? rub[1] : "réglage de tournée") + (day ? " du " + day.split("-").reverse().join("/") : "")};
}
