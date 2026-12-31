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
    let done=false;const finish=(error,db)=>{if(done){db?.close();return}done=true;clearTimeout(timer);if(error)reject(error);else resolve(db)};
    const timer=setTimeout(()=>finish(photoReadError('PHOTO_STORAGE')),5000);
    req.onsuccess=()=>finish(null,req.result);
    req.onerror=()=>finish(photoReadError('PHOTO_STORAGE'));
    req.onblocked=()=>finish(photoReadError('PHOTO_STORAGE'));
  }).catch(e=>{opened=undefined;throw e});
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
    // Recheck inside the same transaction as delete. No asynchronous crypto here.
    deleteIfCurrent: (key, expected, valid) => run("readwrite", s => {
      const req = s.get(key);
      req.onsuccess = () => {
        if (!valid() || !req.result || JSON.stringify(req.result) !== expected) {
          s.transaction.abort();
          return;
        }
        s.delete(key);
      };
      return req;
    }),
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

// Safari : attendre onload, pas uniquement img.decode(). Respecter la limite chiffrée.
function photoReadError(code){return Object.assign(new Error('Préparation de photo impossible'),{code})}
export async function fileToJpegDataUrl(file, maxSide = 1100, quality = .72) {
 if(!file||!Number.isFinite(file.size)||file.size<=0)throw photoReadError('PHOTO_EMPTY');
 const url=URL.createObjectURL(file),img=new Image();let canvas;
 try {
  await new Promise((resolve,reject)=>{
   let finished=false,timer;
   const finish=error=>{if(finished)return;finished=true;clearTimeout(timer);img.onload=null;img.onerror=null;error?reject(error):resolve()};
   timer=setTimeout(()=>finish(photoReadError('PHOTO_DECODE_TIMEOUT')),15000);
   img.onload=()=>img.naturalWidth&&img.naturalHeight?finish():finish(photoReadError('PHOTO_FORMAT'));
   img.onerror=()=>finish(photoReadError('PHOTO_FORMAT'));img.src=url;
   if(img.complete&&img.naturalWidth&&img.naturalHeight)finish();
  });
  if(!Number.isFinite(img.naturalWidth)||!Number.isFinite(img.naturalHeight)||img.naturalWidth<=0||img.naturalHeight<=0)throw photoReadError('PHOTO_FORMAT');
  canvas=document.createElement("canvas");
  for(const [side,q] of [[maxSide,quality],[Math.min(maxSide,1000),Math.min(quality,.60)],[Math.min(maxSide,850),Math.min(quality,.52)],[Math.min(maxSide,640),Math.min(quality,.46)],[Math.min(maxSide,480),Math.min(quality,.40)]]){
   const ratio=Math.min(1,side/Math.max(img.naturalWidth,img.naturalHeight));
   canvas.width=Math.max(1,Math.round(img.naturalWidth*ratio));
   canvas.height=Math.max(1,Math.round(img.naturalHeight*ratio));
   const ctx=canvas.getContext("2d");if(!ctx)throw photoReadError('PHOTO_FORMAT');
   ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
   const jpeg=canvas.toDataURL("image/jpeg",q);
   if(jpeg.length<=MAX_PHOTO_CHARS&&JPEG.test(jpeg))return jpeg;
  }
  throw photoReadError('PHOTO_SIZE');
 }catch(e){if(e?.code)throw e;throw photoReadError('PHOTO_FORMAT')}
 finally{if(canvas){canvas.width=1;canvas.height=1}URL.revokeObjectURL(url)}
}

// Owner UI only. Fail closed if a cached backend lacks conditional deletion.
export async function removeVerifiedLocalPhoto(backend, cryptoKey, patient, photo, valid) {
  const {readVerifiedPhoto} = await import("./tournee-photo-identity.mjs");
  if (!valid()) throw Error("Fiche modifiée");
  const key = keyOf(patient.id, photo.id), record = await backend.get(key);
  const read = await readVerifiedPhoto(record, key, cryptoKey, patient);
  if (read.status !== "verified" || read.id !== photo.id || read.at !== photo.at ||
      read.url !== photo.url || !valid()) throw Error("Photo non vérifiée");
  await backend.deleteIfCurrent(key, JSON.stringify(record), valid);
}

// A legacy record proves only its local key and image, never patient identity.
// Pin the exact encrypted record before display. Recheck it again under the IDB write lock.
export async function prepareLegacyRemoval(backend, cryptoKey, pid, photo) {
  if (![pid,photo.id].every(v => typeof v === "string" && v && !v.includes(SEP))) throw Error("Référence invalide");
  const key = keyOf(pid,photo.id), record = await backend.get(key);
  if (!record || Object.keys(record).sort().join(",") !== "at,cipher,iv" ||
      !Number.isSafeInteger(record.at) || record.at < 0 || record.at !== photo.at ||
      typeof record.iv !== "string" || typeof record.cipher !== "string" ||
      !JPEG.test(photo.url) || photo.url.length > MAX_PHOTO_CHARS ||
      await unseal(cryptoKey,key,record,crypto) !== photo.url) throw Error("Ancienne photo non vérifiable");
  const fingerprint = item => crypto.subtle.digest("SHA-256",enc.encode(JSON.stringify([key,item]))).then(buf => to64(new Uint8Array(buf)));
  const digest = await fingerprint(record);
  return async valid => {
    if (!valid()) throw Error("Contexte modifié");
    const current = await backend.get(key);
    if (!current || await fingerprint(current) !== digest || !valid()) throw Error("Photo modifiée");
    await backend.deleteIfCurrent(key,JSON.stringify(current),valid);
  };
}
