// Passation Tournée : lien autoporteur vers la vraie Tournée, en lecture seule.
// La période (passages, fiches complètes des patients concernés, notes, ordonnances
// en cours, photos d'entrée choisies) est compressée puis chiffré (AES-GCM 256) sur le
// téléphone du titulaire, avec une clé aléatoire propre à chaque lien. Clé et données
// voyagent après le « # » : ce fragment n'est jamais envoyé à GitHub Pages ni à un serveur.
// Pas de code à saisir : qui a le lien voit cette tranche, jusqu'à l'expiration.
// Ce module ne fait aucune requête et n'écrit aucun stockage.

export const LINK_PREFIX = "t3";
export const MAX_LINK_LENGTH = 60_000;
export const MAX_DAYS = 14;
const AAD_TEXT = "TOURNEE-PASSATION-PERIODE-v3";
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const ID = /^[A-Za-z0-9_-]{1,60}$/;
const B64U = /^[A-Za-z0-9_-]+$/;
const PHOTO = /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/;
const MAX_STATE_CHARS = 3_000_000;
const MAX_SPAN = (MAX_DAYS + 2) * 24 * 3600_000;

// Clés du coffre qu'une invitée peut recevoir. Tout le reste est refusé à l'ouverture
// (facturation, ardoise, journal des modifications, pense-bête, autres jours, autres patients…).
export const PER_DAY = Object.freeze(["ord_", "hx_", "memo_", "done_", "dt_", "cs_", "abs_"]);
export const PER_PATIENT = Object.freeze(["pn_", "rdv_", "nais_", "tk_"]);
const GLOBAL = new Set(["tidel_Pl", "tidel_ordos", "tidel_who"]);
// Champs de fiche transmis : tout ce qui sert sur le terrain. Restent chez le titulaire :
// cotation (facturation) et règles de rythme (le planning de la période est calculé chez lui).
const TEXT_FIELDS = Object.freeze({n: 200, a: 300, lieu: 300, h: 40, etage: 200, acces: 4000, soins: 6000, alerte: 1000,
  telNote: 500, all: 1000, med: 300, medtel: 40, atcd: 6000, hab: 6000, pil: 4000, labo: 200, nais: 10, exc: 1000});
const LIST_FIELDS = Object.freeze({tel: 10, trt: 100, taches: 50, hosp: 50});
export const PATIENT_FIELDS = Object.freeze(["id", ...Object.keys(TEXT_FIELDS), ...Object.keys(LIST_FIELDS), "sj"]);
// Réductions successives des photos jusqu'à ce que le lien tienne dans un message.
export const MAX_PHOTOS_PER_PATIENT = 12;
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

// ---------- Nettoyage ----------
// Neutralise tout balisage : seules quelques balises nues de mise en forme de
// la Tournée survivent (code d'accès, gras, retour à la ligne). Guillemets,
// chevrons et esperluettes deviennent des signes typographiques inoffensifs,
// pour qu'aucun texte reçu ne puisse sortir d'un attribut ou d'un gestionnaire.
const SAFE_TAGS = /<(?:br\s*\/?|\/?b|\/?i|\/?u|\/?strong|\/?em|span class="code"|\/span)>/gi;
const ENTITIES = {amp: "&", lt: "<", gt: ">", quot: "\"", apos: "'", nbsp: " "};
export function cleanText(s) {
  if (typeof s !== "string") return s;
  const kept = [];
  let out = s.replace(/[\u0000]/g, "")
    .replace(SAFE_TAGS, tag => { kept.push(tag.toLowerCase().replace(/\s+/g, " ")); return "" + (kept.length - 1) + ""; });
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
  return out.replace(/(\d+)/g, (_, i) => kept[Number(i)] ?? "");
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

// ---------- Périmètre ----------
function taskPeriod(day,frequency){
  const [y,m,d]=day.split("-").map(Number);
  if(frequency==="mensuel")return y+"M"+m;
  if(frequency!=="hebdo")return null;
  const x=new Date(Date.UTC(y,m-1,d)),n=x.getUTCDay()||7;
  x.setUTCDate(x.getUTCDate()+4-n);
  const year=x.getUTCFullYear(),start=new Date(Date.UTC(year,0,1));
  return year+"W"+Math.ceil(((x-start)/864e5+1)/7);
}
function allowedTaskKeys(patients,days,ids){
  const keys=new Set();
  for(const p of patients){
    // Historical composite key is not escaped. Reject ambiguous underscores
    // in either id or task key rather than guessing ownership.
    if(!p||typeof p.id!=="string"||!ids.has(p.id)||!ID.test(p.id)||p.id.includes("_"))continue;
    const tasks=Array.isArray(p.taches)?p.taches.filter(t=>t&&typeof t==="object"):[];
    const candidates=[...tasks];
    if(typeof p.pil==="string"&&p.pil&&!tasks.some(t=>/pilulier/i.test(t.txt||"")))candidates.push({k:"pil",f:"hebdo"});
    const seen=new Set(),duplicates=new Set();
    for(const t of candidates){
      if(typeof t.k!=="string"||!/^[A-Za-z0-9-]{1,80}$/.test(t.k))continue;
      if(seen.has(t.k))duplicates.add(t.k);seen.add(t.k);
    }
    for(const t of candidates){
      if(typeof t.k!=="string"||!/^[A-Za-z0-9-]{1,80}$/.test(t.k)||duplicates.has(t.k))continue;
      for(const day of days){const period=taskPeriod(day,t.f);if(period)keys.add("tidel_tk_"+p.id+"_"+t.k+"_"+period);}
    }
  }
  return keys;
}
function allowedKey(key, days, ids, taskKeys=new Set()) {
  if (GLOBAL.has(key)) return true;
  if (!key.startsWith("tidel_")) return false;
  const rest = key.slice(6);
  for (const p of PER_DAY) if (rest.startsWith(p) && days.has(rest.slice(p.length))) return true;
  if(rest.startsWith("tk_"))return taskKeys.has(key);
  for (const p of ["pn_","rdv_","nais_"])if(rest.startsWith(p))return ids.has(rest.slice(p.length));
  return false;
}

// Do not transmit journal maps for other patients even when their date is selected.
// Use union of selected patients (not only on[d]): an absence / order may precede
// or follow a scheduled visit during the authorized period.
function scopedDayValue(key, value, ids) {
  const part=PER_DAY.find(prefix=>key.startsWith("tidel_"+prefix));
  if(!part)return value;
  let parsed;
  try { parsed=JSON.parse(value); } catch (_) { throw new TypeError("Journal du jour invalide"); }
  if(part==="memo_"){
    if(!Array.isArray(parsed)||parsed.some(x=>!x||typeof x!=="object"||Array.isArray(x)))throw new TypeError("Journal du jour invalide");
    return JSON.stringify(parsed.filter(x=>typeof x.p==="string"&&ids.has(x.p)));
  }
  if(part==="ord_"||part==="done_"||part==="abs_"){
    // null is the historic "no order" default, never a payload with per-patient data.
    if(part==="ord_"&&parsed===null)return "null";
    if(!Array.isArray(parsed)||parsed.some(x=>typeof x!=="string"))throw new TypeError("Journal du jour invalide");
    return JSON.stringify(parsed.filter(x=>ids.has(x)));
  }
  if(!parsed||typeof parsed!=="object"||Array.isArray(parsed))throw new TypeError("Journal du jour invalide");
  const kept=Object.create(null);
  for(const [id,x] of Object.entries(parsed)){
    if(!ids.has(id))continue;
    if(part==="hx_"||part==="dt_"){
      if(typeof x!=="string")throw new TypeError("Journal du jour invalide");
    }else if(!Array.isArray(x)||x.some(e=>!e||typeof e!=="object"||Array.isArray(e)))throw new TypeError("Journal du jour invalide");
    kept[id]=x;
  }
  return JSON.stringify(kept);
}

// Côté titulaire : ne garde que les clés et valeurs des patients concernés.
export function pickState(source, days, ids) {
  const daySet = new Set(days), idSet = new Set(ids), out = {};
  let list=[];try{const raw=JSON.parse(source.tidel_Pl||"[]");if(Array.isArray(raw))list=raw;}catch(_){}
  const tasks=allowedTaskKeys(list,daySet,idSet);
  for (const [k, v] of Object.entries(source)) {
    if (typeof v !== "string" || GLOBAL.has(k) || !allowedKey(k, daySet, idSet,tasks)) continue;
    if(k.startsWith("tidel_tk_")&&!/^(true|false|0|1)$/.test(v))continue;
    const scoped=scopedDayValue(k,v,idSet);
    if(k.startsWith("tidel_memo_")&&scoped==="[]")continue;
    out[k]=scoped;
  }
  return out;
}

// Fiche transmise : tous les champs utiles. soinsByDay = {jour: soins ce jour-là} ;
// si le texte varie (cycle), il est conservé jour par jour dans « sj ».
export function pickPatient(p, soinsByDay = {}) {
  const out = {id: p.id};
  for (const [k, max] of Object.entries(TEXT_FIELDS)) if (typeof p[k] === "string" && p[k]) out[k] = p[k].slice(0, max);
  for (const [k, max] of Object.entries(LIST_FIELDS)) if (Array.isArray(p[k]) && p[k].length) out[k] = p[k].slice(0, max);
  for (const k of ["n", "a", "h"]) if (typeof out[k] !== "string") out[k] = "";
  const days = Object.keys(soinsByDay).filter(validDay).sort();
  const texts = days.map(d => String(soinsByDay[d] ?? "").slice(0, TEXT_FIELDS.soins));
  out.soins = texts[0] ?? (out.soins || "");
  if (new Set(texts).size > 1) out.sj = Object.fromEntries(days.map((d, i) => [d, texts[i]]));
  return out;
}

function checkPatient(x) {
  if (!x || typeof x !== "object" || Array.isArray(x) || !ID.test(x.id)) throw new TypeError("Fiches invalides");
  const out = {id: x.id};
  for (const [k, max] of Object.entries(TEXT_FIELDS)) {
    if (x[k] === undefined) continue;
    if (typeof x[k] !== "string" || x[k].length > max) throw new TypeError("Fiche invalide");
    out[k] = x[k];
  }
  for (const k of ["n", "a", "h", "soins"]) if (typeof out[k] !== "string") throw new TypeError("Fiche invalide");
  for (const [k, max] of Object.entries(LIST_FIELDS)) {
    if (x[k] === undefined) continue;
    const v = x[k];
    const itemOk = k === "tel" ? (t => typeof t === "string" && t.length <= 40) : (o => o && typeof o === "object" && !Array.isArray(o));
    if (!Array.isArray(v) || v.length > max || !v.every(itemOk)) throw new TypeError("Fiche invalide");
    out[k] = v;
  }
  if (x.sj !== undefined) {
    if (!x.sj || typeof x.sj !== "object" || Array.isArray(x.sj) || Object.keys(x.sj).length > MAX_DAYS) throw new TypeError("Fiche invalide");
    out.sj = {};
    for (const [d, v] of Object.entries(x.sj)) {
      if (!validDay(d) || typeof v !== "string" || v.length > TEXT_FIELDS.soins) throw new TypeError("Fiche invalide");
      out.sj[d] = v;
    }
  }
  return out; // tout autre champ est ignoré
}

// Validation + nettoyage d'un paquet reçu. Retourne un état prêt pour Tournée.
export function checkPassation(p) {
  if (!p || typeof p !== "object" || Object.keys(p).sort().join() !== "days,exp,on,photos,state,version" || p.version !== 3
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
  let rawPatients;
  try { rawPatients = JSON.parse(p.state.tidel_Pl); } catch (_) { throw new TypeError("Fiches invalides"); }
  if (!Array.isArray(rawPatients) || rawPatients.length > 300) throw new TypeError("Fiches invalides");
  const patients = rawPatients.map(checkPatient);
  const ids = new Set(patients.map(x => x.id));
  if (ids.size !== patients.length) throw new TypeError("Fiche en double");
  const daySet = new Set(p.days),tasks=allowedTaskKeys(patients,daySet,ids);
  if(patients.some(x=>x.sj&&Object.keys(x.sj).some(d=>!daySet.has(d))))throw new TypeError("Soins hors période");
  // Unknown task status in historical links is omitted. Never accept an
  // ambiguous patient prefix as authorization for notes or appointments.
  if (Object.keys(p.state).some(k => !k.startsWith("tidel_tk_")&&!allowedKey(k, daySet, ids,tasks))) throw new TypeError("Donnée hors période");
  if (Object.hasOwn(p.state, "tidel_ordos")) {
    let ord; try { ord = JSON.parse(p.state.tidel_ordos); } catch (_) { ord = null; }
    if (!Array.isArray(ord) || ord.some(o => !o || typeof o !== "object" || !ids.has(o.pid))) throw new TypeError("Ordonnance hors fiches");
  }
  if (!p.on || typeof p.on !== "object" || Array.isArray(p.on) || Object.keys(p.on).some(d => !daySet.has(d))) throw new TypeError("Planning invalide");
  const on = {};
  for (const d of p.days) {
    const row = p.on[d] ?? [];
    if (!Array.isArray(row) || row.some(id => !ids.has(id))) throw new TypeError("Passage hors fiches");
    on[d] = [...new Set(row)];
  }
  const planned=new Set(Object.values(on).flat());
  if(planned.size!==ids.size||[...ids].some(id=>!planned.has(id)))throw new TypeError("Fiche sans passage dans cette période");
  if (!p.photos || typeof p.photos !== "object" || Array.isArray(p.photos)) throw new TypeError("Photos invalides");
  const photos = {};
  for (const [id, value] of Object.entries(p.photos)) {
    // Une photo (ancien format) ou une liste de photos par patient.
    const list = Array.isArray(value) ? value : [value];
    if (!ids.has(id) || !list.length || list.length > MAX_PHOTOS_PER_PATIENT
      || list.some(url => typeof url !== "string" || url.length > 400_000 || !PHOTO.test(url))) throw new TypeError("Photo invalide");
    photos[id] = list;
  }
  // Date de naissance unique dans la copie : privilégier la valeur saisie sur l'appareil.
  // Une suppression explicite ou une valeur invalide ne doit jamais ressusciter une ancienne date.
  // Les deux sources étaient autorisées dans les anciens liens : normaliser avant chiffrement,
  // après ouverture, et avant génération du PDF. Aucun changement dans le coffre titulaire.
  for(const patient of patients){
    const key="tidel_nais_"+patient.id;
    let birth=patient.nais;
    if(Object.hasOwn(p.state,key)){
      try{birth=JSON.parse(p.state[key]);}catch(_){birth=undefined;}
    }
    if(validDay(birth))patient.nais=birth;
    else delete patient.nais;
  }
  // Nettoyage de chaque valeur : JSON nettoyé en profondeur, texte brut nettoyé tel quel.
  const state = Object.create(null);
  for (const [k, v] of Object.entries(p.state)) {
    if (k === "tidel_Pl") { state[k] = JSON.stringify(cleanDeep(patients)); continue; }
    if(k.startsWith("tidel_nais_"))continue; // déjà canonique dans la fiche autorisée
    if(k.startsWith("tidel_tk_")&&(!tasks.has(k)||!/^(true|false|0|1)$/.test(v)))continue;
    const scoped=scopedDayValue(k,v,ids);
    let parsed, isJson = true;
    try { parsed = JSON.parse(scoped); } catch (_) { isJson = false; }
    state[k] = isJson ? JSON.stringify(cleanDeep(parsed)) : cleanText(scoped);
  }
  return {days: [...p.days], exp: p.exp, on, photos, state};
}

const AAD = new TextEncoder().encode(AAD_TEXT);
export async function sealPassation(passation, cryptoApi = globalThis.crypto) {
  const checked=checkPassation(passation);
  // Encrypt only sanitized, scoped contents: open-time filtering alone is too late
  // because the recipient of a t3 link has the key and can decrypt the raw payload.
  const canonical={version:3,...checked};
  const plain = await pipe(new TextEncoder().encode(JSON.stringify(canonical)), CompressionStream);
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
  const m = /(?:^|#|\s)(t3\.[A-Za-z0-9_-]{43}\.[A-Za-z0-9_-]{40,})(?![A-Za-z0-9_-])/.exec(text.trim());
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
  const asList = v => (Array.isArray(v) ? v : [v]).filter(url => typeof url === "string" && url.startsWith("data:image/")).slice(0, MAX_PHOTOS_PER_PATIENT);
  const entries = Object.entries(photos).map(([id, v]) => [id, asList(v)]).filter(([, list]) => list.length);
  const total = entries.reduce((n, [, list]) => n + list.length, 0);
  // D'abord toutes les photos, de plus en plus petites ; si ça ne tient toujours pas, on retire les dernières de chaque patient.
  const last = PHOTO_STEPS[PHOTO_STEPS.length - 1];
  const plans = entries.length ? PHOTO_STEPS.map(step => [step, MAX_PHOTOS_PER_PATIENT]) : [[null, 0]];
  if (entries.length) for (let keep = MAX_PHOTOS_PER_PATIENT - 1; keep >= 1; keep--) plans.push([last, keep]);
  const cache = new Map();
  const shrunk = async (step, id, index, url) => {
    const key = step[0] + ":" + step[1] + ":" + id + ":" + index;
    if (!cache.has(key)) cache.set(key, await shrinkPhoto(url, step[0], step[1]));
    return cache.get(key);
  };
  for (const [step, keep] of plans) {
    const small = {};
    let count = 0;
    if (step) for (const [id, list] of entries) {
      const done = [];
      for (const [index, url] of list.slice(0, keep).entries()) {
        const out = await shrunk(step, id, index, url);
        if (typeof out === "string" && PHOTO.test(out)) done.push(out);
      }
      if (done.length) { small[id] = done; count += done.length; }
    }
    const link = target.href + "#" + await sealPassation({version: 3, days, exp, on, state, photos: small}, cryptoApi);
    if (link.length <= maxLength) return {link, photos: count, dropped: total - count, length: link.length};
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
