// Passation Tournée : lien autoporteur vers la vraie Tournée, en lecture seule.
// La tranche du coffre limitée à la période est compressée puis chiffrée
// (AES-GCM 256) sur le téléphone du titulaire. Clé et données voyagent après le
// « # » du lien : ce fragment n'est jamais envoyé à GitHub Pages ni à un serveur.
// Ce module ne fait aucune requête et n'écrit aucun stockage.

export const LINK_PREFIX = "t2";
export const MAX_LINK_LENGTH = 60_000;
export const MAX_DAYS = 14;
const AAD = new TextEncoder().encode("TOURNEE-PASSATION-PERIODE-v2");
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const ID = /^[A-Za-z0-9_-]{1,60}$/;
const B64U = /^[A-Za-z0-9_-]+$/;
const PHOTO = /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/;
const MAX_STATE_CHARS = 3_000_000;
const MAX_SPAN = (MAX_DAYS + 2) * 24 * 3600_000;
// Clés du coffre qu'une invitée peut recevoir. Tout le reste est refusé à l'ouverture.
export const PER_DAY = Object.freeze(["ord_", "hx_", "abs_", "memo_", "memod_", "dt_", "cs_", "done_"]);
export const PER_PATIENT = Object.freeze(["pn_", "ard_", "rdv_", "fh_", "nais_", "tk_"]);
const GLOBAL = new Set(["tidel_Pl", "tidel_ordos", "tidel_theme", "tidel_who"]);
// Réductions successives des photos jusqu'à ce que le lien tienne dans un message.
export const PHOTO_STEPS = Object.freeze([[560, .6], [460, .55], [380, .5], [320, .45], [260, .4], [210, .36]]);

export function b64u(bytes) {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s).replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
}
export function fromB64u(s) {
  if (typeof s !== "string" || !s || !B64U.test(s) || s.length % 4 === 1) throw new TypeError("Lien abîmé");
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
async function pipe(bytes, Stream) {
  const stream = new Blob([bytes]).stream().pipeThrough(new Stream("deflate-raw"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}
export function validDay(day) {
  if (typeof day !== "string" || !DAY.test(day)) return false;
  const t = Date.parse(day + "T00:00:00Z");
  return Number.isFinite(t) && new Date(t).toISOString().slice(0, 10) === day;
}
// Fin de validité : le lendemain du dernier jour, à midi, heure du téléphone du titulaire.
export function defaultExpiry(lastDay) {
  if (!validDay(lastDay)) throw new TypeError("Jour invalide");
  const [y, m, d] = lastDay.split("-").map(Number);
  return new Date(y, m - 1, d + 1, 12, 0, 0).getTime();
}

// Neutralise tout balisage : seules quelques balises nues de mise en forme de
// la Tournée survivent (code d'accès, gras, retour à la ligne). Guillemets,
// chevrons et esperluettes deviennent des signes typographiques inoffensifs,
// pour qu'aucun texte reçu ne puisse sortir d'un attribut ou d'un gestionnaire.
const SAFE_TAGS = /<(?:br\s*\/?|\/?b|\/?i|\/?u|\/?strong|\/?em|span class="code"|\/span)>/gi;
const ENTITIES = {amp: "&", lt: "<", gt: ">", quot: "\"", apos: "'", nbsp: " "};
export function cleanText(s) {
  if (typeof s !== "string") return s;
  const kept = [];
  let out = s.replace(/[\u0000\ue000\ue001]/g, "")
    .replace(SAFE_TAGS, tag => { kept.push(tag.toLowerCase().replace(/\s+/g, " ")); return "\ue000" + (kept.length - 1) + "\ue001"; });
  out = out.replace(/&(#x[0-9a-f]{1,6}|#\d{1,7}|[a-z]{2,6});/gi, (m, e) => {
    if (e[0] === "#") {
      const code = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return code > 31 && code < 0x110000 && (code < 0xd800 || code > 0xdfff) ? String.fromCodePoint(code) : "";
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });
  out = out
    .replace(/</g, "‹").replace(/>/g, "›").replace(/"/g, "”").replace(/'/g, "’").replace(/`/g, "ʼ").replace(/&/g, "＆")
    .replace(/\\/g, "∖");
  return out.replace(/\ue000(\d+)\ue001/g, (_, i) => kept[Number(i)] ?? "");
}
export function cleanDeep(value, depth = 0) {
  if (depth > 12) throw new TypeError("Données trop imbriquées");
  if (typeof value === "string") return cleanText(value);
  if (Array.isArray(value)) return value.map(v => cleanDeep(v, depth + 1));
  if (value && typeof value === "object") {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if (k === "__proto__" || k === "constructor" || k === "prototype") continue;
      out[cleanText(k)] = cleanDeep(v, depth + 1);
    }
    return out;
  }
  return typeof value === "number" || typeof value === "boolean" || value === null ? value : null;
}

function allowedKey(key, days, ids) {
  if (GLOBAL.has(key)) return true;
  if (!key.startsWith("tidel_")) return false;
  const rest = key.slice(6);
  for (const p of PER_DAY) if (rest.startsWith(p) && days.has(rest.slice(p.length))) return true;
  for (const p of PER_PATIENT) {
    if (!rest.startsWith(p)) continue;
    const tail = rest.slice(p.length);
    for (const id of ids) if (tail === id || tail.startsWith(id + "_")) return true;
  }
  return false;
}

// Côté titulaire : ne garde que les clés de la période et des patients concernés.
export function pickState(source, days, ids) {
  const daySet = new Set(days), idSet = new Set(ids), out = {};
  for (const [k, v] of Object.entries(source)) if (typeof v === "string" && allowedKey(k, daySet, idSet)) out[k] = v;
  return out;
}

// Validation + nettoyage d'un paquet reçu. Retourne un état prêt pour Tournée.
export function checkPassation(p) {
  if (!p || typeof p !== "object" || Object.keys(p).sort().join() !== "days,exp,on,photos,state,version" || p.version !== 2
    || !Array.isArray(p.days) || p.days.length < 1 || p.days.length > MAX_DAYS || !p.days.every(validDay)
    || new Set(p.days).size !== p.days.length || p.days.some((d, i) => i && d <= p.days[i - 1]) || !Number.isSafeInteger(p.exp)) {
    throw new TypeError("Passation invalide");
  }
  const start = Date.parse(p.days[0] + "T00:00:00Z");
  if (p.exp <= start || p.exp - Date.parse(p.days.at(-1) + "T00:00:00Z") > 3 * 24 * 3600_000 || p.exp - start > MAX_SPAN) throw new TypeError("Validité incohérente");
  if (!p.state || typeof p.state !== "object" || Array.isArray(p.state) || typeof p.state.tidel_Pl !== "string") throw new TypeError("Tournée absente");
  let size = 0;
  for (const v of Object.values(p.state)) { if (typeof v !== "string") throw new TypeError("Valeur invalide"); size += v.length; }
  if (size > MAX_STATE_CHARS) throw new TypeError("Passation trop volumineuse");
  const patients = JSON.parse(p.state.tidel_Pl);
  if (!Array.isArray(patients) || patients.length > 300 || patients.some(x => !x || typeof x !== "object" || !ID.test(x.id) || typeof x.n !== "string")) throw new TypeError("Fiches invalides");
  const ids = new Set(patients.map(x => x.id));
  if (ids.size !== patients.length) throw new TypeError("Fiche en double");
  const daySet = new Set(p.days);
  if (Object.keys(p.state).some(k => !allowedKey(k, daySet, ids))) throw new TypeError("Donnée hors période");
  if (!p.on || typeof p.on !== "object" || Array.isArray(p.on) || Object.keys(p.on).some(d => !daySet.has(d))) throw new TypeError("Planning invalide");
  const on = {};
  for (const d of p.days) {
    const row = p.on[d] ?? [];
    if (!Array.isArray(row) || row.some(id => !ids.has(id))) throw new TypeError("Passage hors fiches");
    on[d] = [...new Set(row)];
  }
  if (!p.photos || typeof p.photos !== "object" || Array.isArray(p.photos)) throw new TypeError("Photos invalides");
  const photos = {};
  for (const [id, url] of Object.entries(p.photos)) {
    if (!ids.has(id) || typeof url !== "string" || url.length > 400_000 || !PHOTO.test(url)) throw new TypeError("Photo invalide");
    photos[id] = url;
  }
  // Nettoyage de chaque valeur : JSON nettoyé en profondeur, texte brut nettoyé tel quel.
  const state = Object.create(null);
  for (const [k, v] of Object.entries(p.state)) {
    let parsed, isJson = true;
    try { parsed = JSON.parse(v); } catch (_) { isJson = false; }
    state[k] = isJson ? JSON.stringify(cleanDeep(parsed)) : cleanText(v);
  }
  return {days: [...p.days], exp: p.exp, on, photos, state};
}

export async function sealPassation(passation, cryptoApi = globalThis.crypto) {
  checkPassation(passation);
  const plain = await pipe(new TextEncoder().encode(JSON.stringify(passation)), CompressionStream);
  const secret = cryptoApi.getRandomValues(new Uint8Array(32));
  const iv = cryptoApi.getRandomValues(new Uint8Array(12));
  const key = await cryptoApi.subtle.importKey("raw", secret, "AES-GCM", false, ["encrypt"]);
  const cipher = new Uint8Array(await cryptoApi.subtle.encrypt({name: "AES-GCM", iv, additionalData: AAD}, key, plain));
  const box = new Uint8Array(12 + cipher.length);
  box.set(iv);
  box.set(cipher, 12);
  return LINK_PREFIX + "." + b64u(secret) + "." + b64u(box);
}

// Accepte un fragment, un lien complet ou le message WhatsApp collé en entier.
export function extractFragment(text) {
  if (typeof text !== "string") return null;
  const m = /(?:^|#|\s)(t2\.[A-Za-z0-9_-]{43}\.[A-Za-z0-9_-]{40,})(?![A-Za-z0-9_-])/.exec(text.trim());
  return m ? m[1] : null;
}

export async function openPassation(text, {now = Date.now(), cryptoApi = globalThis.crypto} = {}) {
  const found = extractFragment(text);
  if (!found) throw new TypeError("Lien incomplet");
  const [, rawKey, rawBox] = found.split(".");
  const secret = fromB64u(rawKey), box = fromB64u(rawBox);
  if (secret.length !== 32 || box.length < 12 + 16 + 1) throw new TypeError("Lien abîmé");
  const key = await cryptoApi.subtle.importKey("raw", secret, "AES-GCM", false, ["decrypt"]);
  let plain;
  try {
    plain = new Uint8Array(await cryptoApi.subtle.decrypt({name: "AES-GCM", iv: box.subarray(0, 12), additionalData: AAD}, key, box.subarray(12)));
  } catch (_) { throw new TypeError("Lien abîmé ou modifié"); }
  const json = new TextDecoder("utf-8", {fatal: true}).decode(await pipe(plain, DecompressionStream));
  const result = checkPassation(JSON.parse(json));
  if (now > result.exp) {
    const error = new Error("Lien expiré");
    error.expired = true;
    throw error;
  }
  return result;
}

// Construit le lien en réduisant les photos jusqu'à tenir dans le budget d'un message.
export async function buildPassationLink({days, exp, on, state, photos = {}}, {base, shrinkPhoto, maxLength = MAX_LINK_LENGTH, cryptoApi = globalThis.crypto}) {
  const target = new URL(base);
  if (target.protocol !== "https:" && target.hostname !== "localhost" && target.hostname !== "127.0.0.1") throw new TypeError("Adresse HTTPS requise");
  target.hash = "";
  const entries = Object.entries(photos).filter(([, url]) => typeof url === "string" && url.startsWith("data:image/"));
  const steps = entries.length ? PHOTO_STEPS : [null];
  for (const step of steps) {
    const small = {};
    if (step) for (const [id, url] of entries) {
      const out = await shrinkPhoto(url, step[0], step[1]);
      if (typeof out === "string" && PHOTO.test(out)) small[id] = out;
    }
    const link = target.href + "#" + await sealPassation({version: 2, days, exp, on, state, photos: small}, cryptoApi);
    if (link.length <= maxLength) return {link, photos: Object.keys(small).length, length: link.length};
  }
  throw new RangeError(entries.length ? "Lien trop long : retire une ou deux photos, ou raccourcis la période." : "Période trop chargée pour un seul lien : raccourcis-la.");
}

// Réduction navigateur : JPEG, côté le plus long limité, fond blanc.
export async function shrinkDataUrl(dataUrl, maxSide, quality) {
  const img = new Image();
  img.src = dataUrl;
  await img.decode();
  const ratio = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(img.naturalWidth * ratio));
  canvas.height = Math.max(1, Math.round(img.naturalHeight * ratio));
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", quality);
}
