// Prototype « consultation » : copie à sens unique, limitée aux jours travaillés, chiffrée avec un code gardé d'un envoi à l'autre.
// Aucun réseau ici. Réutilise sans les modifier le filtre de la passation et le chiffrement de la Tournée à deux.
import {checkPassation} from '../../big-cthu-beta/tournee-passation-scope-v4.js';
import {makeCode, readCode, seal, unseal, b64, unb64} from '../../big-cthu-beta/tournee-partage-lien.js';
export {makeCode, readCode};
export const FORMAT = 'bigcthu-tournee-consultation-v1', MAX_FILE = 35 * 1024 * 1024;
const enc = new TextEncoder(), DAY = /^\d{4}-\d{2}-\d{2}$/;
const pipe = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());

// Clé non extractible : le téléphone peut s'en servir, une page ne peut pas la relire en clair.
export async function readerKey(text) {
  const code = readCode(text);
  if (!code) throw Error('Ce code est incomplet ou mal recopié.');
  const base = await crypto.subtle.importKey('raw', enc.encode(code), 'HKDF', false, ['deriveKey']);
  return crypto.subtle.deriveKey({name: 'HKDF', hash: 'SHA-256', salt: enc.encode(FORMAT), info: enc.encode('lecture')}, base, {name: 'AES-GCM', length: 256}, false, ['encrypt', 'decrypt']);
}
// Jours travaillés de la personne, à partir d'aujourd'hui, sur 14 jours de calendrier (limite de la passation).
export function workedDays(plan, id, today, span = 14) {
  const end = new Date(Date.parse(today + 'T00:00:00Z') + (span - 1) * 864e5).toISOString().slice(0, 10);
  return Object.keys(plan || {}).filter(d => DAY.test(d) && d >= today && d <= end && Array.isArray(plan[d]) && plan[d].includes(id)).sort();
}
function checkPlanning(x) {
  if (!x || typeof x !== 'object' || typeof x.n !== 'string' || !/^#[0-9a-f]{6}$/i.test(x.c) || !Array.isArray(x.days) || x.days.length > 366 || !x.days.every(d => typeof d === 'string' && DAY.test(d))) throw Error('Planning illisible.');
  return {n: x.n.slice(0, 40), c: x.c, days: [...new Set(x.days)].sort()};
}
export async function makeUpdate(key, {packet, planning, at = Date.now()}) {
  const content = {at, packet: {version: 3, ...checkPassation(packet)}, planning: checkPlanning(planning)};
  if (content.packet.exp < at) throw Error('Ces jours sont déjà passés.');
  const text = JSON.stringify({format: FORMAT, box: b64(await seal(key, FORMAT, await pipe(enc.encode(JSON.stringify(content)), new CompressionStream('gzip'))))});
  if (text.length > MAX_FILE) throw Error('Trop de photos pour un seul fichier.');
  return text;
}
export async function openUpdate(key, text, {now = Date.now(), newerThan = 0} = {}) {
  let x; try { x = JSON.parse(text); } catch { x = null; }
  if (x?.format !== FORMAT || typeof x.box !== 'string') throw Error('Ce fichier n’est pas une mise à jour de consultation.');
  let plain; try { plain = await unseal(key, FORMAT, unb64(x.box)); } catch { throw Error('Ce fichier ne correspond pas à ton code, ou il est abîmé.'); }
  const c = JSON.parse(new TextDecoder().decode(await pipe(plain, new DecompressionStream('gzip'))));
  if (!Number.isSafeInteger(c.at) || c.at > now + 864e5) throw Error('Date de mise à jour incohérente.');
  if (c.at < newerThan) throw Object.assign(Error('Ce fichier est plus ancien que ce que tu as déjà. Rien n’a changé.'), {older: true});
  const packet = checkPassation(c.packet), planning = checkPlanning(c.planning);
  if (now > packet.exp) throw Object.assign(Error('Cette période est terminée. Demande une nouvelle mise à jour.'), {expired: true});
  return {at: c.at, packet, planning};
}
