// Lecture seule : copie à sens unique, limitée aux jours travaillés, chiffrée avec un code gardé d'un envoi à l'autre.
// Aucun réseau ici. Réutilise sans les modifier le filtre de la passation et le chiffrement de la Tournée à deux.
import {checkPassation} from './tournee-passation-scope-v4.js';
import {readCode as readLong, seal, unseal, b64, unb64} from './tournee-partage-lien.js';
export const FORMAT = 'bigcthu-tournee-lecture-v1', MAX_FILE = 35 * 1024 * 1024, MAX_LINK = 60000;
const enc = new TextEncoder(), DAY = /^\d{4}-\d{2}-\d{2}$/, HASH = /^[0-9a-f]{24}$/, JPEG = /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/;
const pipe = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());

// Code court (12 signes : 55 bits aléatoires et 1 signe de contrôle), ralenti par PBKDF2 pour rester hors de portée d'un essai
// systématique. Les codes de 20 signes de la version précédente restent acceptés.
const ABC = '0123456789ABCDEFGHJKMNPQRSTVWXYZ', ROUNDS = 600000;
const control = s => ABC[[...s].reduce((n, c, i) => (n + ABC.indexOf(c) * (2 * i + 1)) % 32, 11)];
export function makeCode() { const s = Array.from(crypto.getRandomValues(new Uint8Array(11)), x => ABC[x & 31]).join(''); return (s + control(s)).match(/.{4}/g).join('-'); }
export function readCode(text) {
  const s = String(text).toUpperCase().replace(/O/g, '0').replace(/[IL]/g, '1').replace(/[^0-9A-Z]/g, '');
  return s.length === 12 ? ([...s].every(c => ABC.includes(c)) && control(s.slice(0, 11)) === s[11] ? s : null) : readLong(text);
}
// Clé non extractible : le téléphone peut s'en servir, une page ne peut pas la relire en clair.
export async function readerKey(text) {
  const code = readCode(text);
  if (!code) throw Error('Ce code est incomplet ou mal recopié.');
  if (code.length === 12) {
    const short = await crypto.subtle.importKey('raw', enc.encode(code), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(FORMAT), iterations: ROUNDS}, short, {name: 'AES-GCM', length: 256}, false, ['encrypt', 'decrypt']);
  }
  const base = await crypto.subtle.importKey('raw', enc.encode(code), 'HKDF', false, ['deriveKey']);
  return crypto.subtle.deriveKey({name: 'HKDF', hash: 'SHA-256', salt: enc.encode(FORMAT), info: enc.encode('lecture')}, base, {name: 'AES-GCM', length: 256}, false, ['encrypt', 'decrypt']);
}
// Liaison : le code voyage dans un lien envoyé par SMS (ou un QR code), jamais dans la même conversation que les fiches.
export const pairLink = (code, base) => base + '#k1.' + readCode(code);
export const readPair = hash => { const m = /^#k1\.([0-9A-Za-z]{12}|[0-9A-Za-z]{20})$/.exec(hash); return m ? readCode(m[1]) : null; };
// Jours travaillés de la personne, à partir d'aujourd'hui, sur 14 jours de calendrier (limite de la passation).
export const nextDays = (today, n = 14) => Array.from({length: n}, (_, i) => new Date(Date.parse(today + 'T00:00:00Z') + i * 864e5).toISOString().slice(0, 10));
export function workedDays(plan, id, today, span = 14) {
  const end = new Date(Date.parse(today + 'T00:00:00Z') + (span - 1) * 864e5).toISOString().slice(0, 10);
  return Object.keys(plan || {}).filter(d => DAY.test(d) && d >= today && d <= end && Array.isArray(plan[d]) && plan[d].includes(id)).sort();
}
function checkPlanning(x) {
  if (!x || typeof x !== 'object' || typeof x.n !== 'string' || !/^#[0-9a-f]{6}$/i.test(x.c) || !Array.isArray(x.days) || x.days.length > 366 || !x.days.every(d => typeof d === 'string' && DAY.test(d))) throw Error('Planning illisible.');
  return {n: x.n.slice(0, 40), c: x.c, days: [...new Set(x.days)].sort()};
}
// Chaque envoi contient TOUS les textes : un envoi manqué est rattrapé par le suivant. Les photos sont citées par empreinte ;
// celles déjà envoyées ne repartent pas, et le téléphone qui reçoit sait dire lesquelles lui manquent.
export async function photoId(url) { return [...new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(url)))].slice(0, 12).map(x => x.toString(16).padStart(2, '0')).join(''); }
export async function photoRefs(photos) {
  const refs = {}, all = {};
  for (const [id, list] of Object.entries(photos)) { refs[id] = []; for (const url of list) { const h = await photoId(url); all[h] = url; if (!refs[id].includes(h)) refs[id].push(h); } }
  return {refs, all};
}
export async function makeUpdate(key, {packet, planning, refs = {}, carry = {}, at = Date.now()}) {
  const content = {at, packet: {version: 3, ...checkPassation({...packet, photos: {}})}, planning: checkPlanning(planning), refs, carry};
  if (content.packet.exp < at) throw Error('Ces jours sont déjà passés.');
  return seal(key, FORMAT, await pipe(enc.encode(JSON.stringify(content)), new CompressionStream('gzip')));
}
export const asFile = box => { const text = JSON.stringify({format: FORMAT, box: b64(box)}); if (text.length > MAX_FILE) throw Error('Trop de photos pour un seul fichier.'); return text; };
// Après le « # » : le navigateur ne transmet jamais cette partie au site.
// La longueur est écrite devant : une messagerie qui coupe le lien est repérée, même avant d'avoir tapé le code.
export const asLink = (box, base) => { const t = b64(box).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); return base + '#m1.' + t.length + '.' + t; };
// Fichier, lien, ou message entier collé.
export function readBox(text) {
  const m = /#m1\.(\d{1,7})\.([A-Za-z0-9_-]*)/.exec(text);
  if (m && m[2].length !== Number(m[1])) throw Object.assign(Error('Le lien a été coupé en route. Copie le message entier, puis touche « Coller la mise à jour ».'), {cut: true});
  try { if (m) return unb64(m[2].replace(/-/g, '+').replace(/_/g, '/')); const x = JSON.parse(text); if (x.format === FORMAT && typeof x.box === 'string') return unb64(x.box); } catch { /* ci-dessous */ }
  throw Error('Ce n’est pas une mise à jour de Tournée, ou elle a été coupée en route.');
}
export async function openUpdate(key, box, {now = Date.now(), newerThan = 0} = {}) {
  let plain; try { plain = await unseal(key, FORMAT, box); } catch { throw Object.assign(Error('Cette mise à jour ne correspond pas à ton code, ou elle a été coupée en route.'), {code: true}); }
  const c = JSON.parse(new TextDecoder().decode(await pipe(plain, new DecompressionStream('gzip'))));
  if (!Number.isSafeInteger(c.at) || c.at > now + 864e5) throw Error('Date de mise à jour incohérente.');
  if (c.at < newerThan) throw Object.assign(Error('Cet envoi est plus ancien que ce que tu as déjà. Rien n’a changé.'), {older: true});
  const packet = checkPassation(c.packet), planning = checkPlanning(c.planning), ids = new Set(Object.values(packet.on).flat()), refs = {}, carry = {}, cited = new Set();
  for (const [id, list] of Object.entries(c.refs || {})) { if (!ids.has(id) || !Array.isArray(list) || list.length > 12 || !list.every(h => HASH.test(h))) throw Error('Photos illisibles.'); refs[id] = list; list.forEach(h => cited.add(h)); }
  for (const [h, url] of Object.entries(c.carry || {})) { if (!cited.has(h) || typeof url !== 'string' || url.length > 400000 || !JPEG.test(url)) throw Error('Photo illisible.'); carry[h] = url; }
  if (now > packet.exp) throw Object.assign(Error('Cette période est terminée. Demande une nouvelle mise à jour.'), {expired: true});
  return {at: c.at, packet, planning, refs, carry};
}
// Copie gardée sur le téléphone : textes et photos séparés, tous chiffrés avec la même clé.
export const keepText = (key, u) => makeUpdate(key, {packet: {version: 3, ...u.packet}, planning: u.planning, refs: u.refs, at: u.at});
export const keepPhoto = (key, url) => seal(key, FORMAT + '-photo', enc.encode(url));
export const readPhoto = async (key, box) => new TextDecoder().decode(await unseal(key, FORMAT + '-photo', box));
