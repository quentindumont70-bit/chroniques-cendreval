// Photos des fiches Tournée, gardées sur l'appareil, chiffrées avec la clé du coffre (AES-GCM).
// Rien n'est envoyé ailleurs. Stockage séparé du coffre JSON (qui reste léger) : une entrée par photo.
export const MAX_PHOTOS_PER_PATIENT = 12;
export const MAX_PHOTO_CHARS = 400_000;
export const PHOTO_DB = "bigcthu_tournee_photos_v1";
const JPEG = /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/;
const SEP = "\u0000";
const enc = new TextEncoder(), dec = new TextDecoder();

const to64 = bytes => { let s = ""; for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192)); return btoa(s); };
const from64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const keyOf = (pid, id) => pid + SEP + id;

// Stockage en mémoire (tests) : mêmes quatre gestes que IndexedDB.
export function memoryBackend() {
  const map = new Map();
  return {
    async put(key, value) { map.set(key, structuredClone(value)); },
    async get(key) { return map.has(key) ? structuredClone(map.get(key)) : undefined; },
    async delete(key) { map.delete(key); },
    async keys(prefix) { return [...map.keys()].filter(k => k.startsWith(prefix)).sort(); }
  };
}

// Stockage réel : IndexedDB, base dédiée.
export function indexedDbBackend(idb = globalThis.indexedDB) {
  let opened;
  const open = () => opened ||= new Promise((resolve, reject) => {
    if (!idb) { reject(new Error("Stockage de photos indisponible")); return; }
    const req = idb.open(PHOTO_DB, 1);
    req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains("photos")) req.result.createObjectStore("photos"); };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error("Stockage de photos indisponible"));
  });
  const run = async (mode, make) => {
    const db = await open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction("photos", mode);
      const req = make(tx.objectStore("photos"));
      tx.oncomplete = () => resolve(req.result);
      tx.onerror = () => reject(tx.error || new Error("Photo non enregistrée"));
      tx.onabort = () => reject(tx.error || new Error("Photo non enregistrée"));
    });
  };
  return {
    put: (key, value) => run("readwrite", s => s.put(value, key)),
    get: key => run("readonly", s => s.get(key)),
    delete: key => run("readwrite", s => s.delete(key)),
    keys: prefix => run("readonly", s => s.getAllKeys(IDBKeyRange.bound(prefix, prefix + "￿"))).then(k => (k || []).map(String).sort())
  };
}

async function seal(cryptoKey, key, plain, cryptoApi) {
  const iv = cryptoApi.getRandomValues(new Uint8Array(12));
  const cipher = await cryptoApi.subtle.encrypt({name: "AES-GCM", iv, additionalData: enc.encode(key)}, cryptoKey, enc.encode(plain));
  return {iv: to64(iv), cipher: to64(new Uint8Array(cipher))};
}
async function unseal(cryptoKey, key, record, cryptoApi) {
  const plain = await cryptoApi.subtle.decrypt({name: "AES-GCM", iv: from64(record.iv), additionalData: enc.encode(key)}, cryptoKey, from64(record.cipher));
  return dec.decode(plain);
}

// Ajoute une photo (data URL JPEG déjà réduite) à un patient. Refuse au-delà de 12.
export async function addLocalPhoto(backend, cryptoKey, pid, dataUrl, {now = Date.now, cryptoApi = globalThis.crypto} = {}) {
  if (typeof pid !== "string" || !pid || pid.includes(SEP)) throw new TypeError("Patient invalide");
  if (typeof dataUrl !== "string" || dataUrl.length > MAX_PHOTO_CHARS || !JPEG.test(dataUrl)) throw new TypeError("Photo JPEG invalide ou trop lourde");
  const existing = await backend.keys(pid + SEP);
  if (existing.length >= MAX_PHOTOS_PER_PATIENT) throw new RangeError("Déjà " + MAX_PHOTOS_PER_PATIENT + " photos pour ce patient");
  const at = now();
  const id = at.toString(36) + "-" + to64(cryptoApi.getRandomValues(new Uint8Array(4))).replace(/[^A-Za-z0-9]/g, "");
  const key = keyOf(pid, id);
  await backend.put(key, {at, ...(await seal(cryptoKey, key, dataUrl, cryptoApi))});
  return id;
}

// Photos d'un patient, de la plus ancienne à la plus récente. Une photo illisible (autre clé, donnée abîmée) est ignorée.
export async function listLocalPhotos(backend, cryptoKey, pid, {cryptoApi = globalThis.crypto} = {}) {
  const out = [];
  for (const key of await backend.keys(pid + SEP)) {
    try {
      const record = await backend.get(key);
      const url = await unseal(cryptoKey, key, record, cryptoApi);
      if (JPEG.test(url)) out.push({id: key.slice(pid.length + 1), at: record.at, url});
    } catch (_) { /* illisible : ignorée */ }
  }
  return out.sort((a, b) => a.at - b.at);
}

export async function removeLocalPhoto(backend, pid, id) {
  await backend.delete(keyOf(pid, id));
}

// Réduction navigateur d'un fichier image choisi : JPEG, côté le plus long limité, fond blanc.
export async function fileToJpegDataUrl(file, maxSide = 1100, quality = .72) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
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
  } finally { URL.revokeObjectURL(url); }
}
