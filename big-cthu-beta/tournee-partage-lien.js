// Tournée partagée : liaison directe entre deux téléphones, chiffrée de bout en bout.
//
// Les données de Tournée passent uniquement par le canal direct (WebRTC) entre les deux appareils.
// Pour se trouver, les téléphones déposent un mot de rendez-vous chiffré sur des relais publics gratuits (MQTT) :
// il contient une adresse réseau, jamais une donnée de patient. Le relais ne connaît ni les noms ni la clé.
const enc = new TextEncoder(), dec = new TextDecoder("utf-8", {fatal: true});
const ABC = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
export const RELAYS = Object.freeze(["wss://broker.emqx.io:8084/mqtt", "wss://broker.hivemq.com:8884/mqtt", "wss://test.mosquitto.org:8081/mqtt"]);
const ICE = [{urls: ["stun:stun.cloudflare.com:3478", "stun:stun.l.google.com:19302"]}];
// Relais de secours (TURN) : utilisé seulement si la liaison directe échoue. Il transporte le flux chiffré entre les deux
// téléphones sans pouvoir l'ouvrir. L'accès vient du compte du titulaire. Il n'est jamais dans la page : gardé sur son téléphone, il est
// joint, chiffré, à l'offre envoyée au téléphone relié, car certains opérateurs exigent un relais des deux côtés.
export function readTurn(text) {
  const s = String(text || "").slice(0, 8000), pick = names => new RegExp("(?:" + names + ")[\"']?\\s*[:=]\\s*[\"']?([^\\s\"',}]{4,300})", "i").exec(s)?.[1];
  const urls = [...new Set(s.match(/\bturns?:[a-z0-9.-]+(?::\d{1,5})?(?:\?transport=(?:udp|tcp))?/gi) || [])];
  const username = pick("username|user name|utilisateur|identifiant"), credential = pick("credential|password|mot de passe");
  if (!urls.length || !username || !credential) return null;
  // Un accès par famille (UDP, TCP, TLS) suffit et évite de ralentir la mise en relation.
  const kind = u => /^turns:/i.test(u) ? "tls" : /tcp$/i.test(u) ? "tcp" : "udp", kept = {};
  for (const u of urls) kept[kind(u)] ||= u;
  return {urls: Object.values(kept), username, credential};
}
const okTurn = t => t && Array.isArray(t.urls) && t.urls.length < 5 && t.urls.every(u => /^turns?:[a-z0-9.:?=-]+$/i.test(u)) && typeof t.username === "string" && typeof t.credential === "string" ? {urls: t.urls, username: t.username, credential: t.credential} : null;
export async function checkTurn(turn, RTC = globalThis.RTCPeerConnection, wait = 12_000) {
  const pc = new RTC({iceServers: [turn], iceTransportPolicy: "relay"});
  try {
    pc.createDataChannel("essai");
    const found = new Promise(ok => { pc.addEventListener("icecandidate", e => { if (e.candidate && / typ relay /.test(e.candidate.candidate)) ok(true); }); setTimeout(() => ok(false), wait); });
    await pc.setLocalDescription(await pc.createOffer()); return await found;
  } finally { pc.close(); }
}
const MAX_MESSAGE = 80 * 1024 * 1024, CHUNK = 16 * 1024;

export const b64 = b => { let s = ""; b = new Uint8Array(b); for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); };
export const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const hex = b => Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, "0")).join("");
export const randomId = () => hex(crypto.getRandomValues(new Uint8Array(9)));

// ---------- Code d'accès : 20 signes, 95 bits aléatoires + 1 signe de contrôle ----------
const control = s => ABC[[...s].reduce((n, c, i) => (n + ABC.indexOf(c) * (2 * i + 1)) % 32, 7)];
export function makeCode() {
  const s = Array.from(crypto.getRandomValues(new Uint8Array(19)), x => ABC[x & 31]).join("");
  return (s + control(s)).match(/.{4}/g).join("-");
}
export function readCode(text) {
  const s = String(text).toUpperCase().replace(/O/g, "0").replace(/[IL]/g, "1").replace(/[^0-9A-Z]/g, "");
  return s.length === 20 && [...s].every(c => ABC.includes(c)) && control(s.slice(0, 19)) === s[19] ? s : null;
}
export async function deriveLink(code) {
  const base = await crypto.subtle.importKey("raw", enc.encode(code), "HKDF", false, ["deriveKey", "deriveBits"]);
  const how = info => ({name: "HKDF", hash: "SHA-256", salt: enc.encode("bigcthu-tournee-partage-v1"), info: enc.encode(info)});
  return {
    topic: "bct1/" + hex(await crypto.subtle.deriveBits(how("rendez-vous"), base, 128)),
    key: await crypto.subtle.deriveKey(how("contenu"), base, {name: "AES-GCM", length: 256}, false, ["encrypt", "decrypt"])
  };
}
export async function seal(key, purpose, bytes) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const box = new Uint8Array(await crypto.subtle.encrypt({name: "AES-GCM", iv, additionalData: enc.encode(purpose)}, key, bytes));
  const out = new Uint8Array(12 + box.length); out.set(iv); out.set(box, 12); return out;
}
export async function unseal(key, purpose, bytes) {
  return new Uint8Array(await crypto.subtle.decrypt({name: "AES-GCM", iv: bytes.subarray(0, 12), additionalData: enc.encode(purpose)}, key, bytes.subarray(12)));
}

// ---------- MQTT 3.1.1 réduit au nécessaire : se connecter, écouter un sujet, publier (QoS 0) ----------
const len = n => { const out = []; do { const b = n % 128; n = Math.floor(n / 128); out.push(n ? b | 128 : b); } while (n); return out; };
const str = s => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
const packet = (type, body) => new Uint8Array([type, ...len(body.length), ...body]);
export function openRelay(url, topic, {onMessage, onState, WebSocketApi = globalThis.WebSocket}) {
  let ws, closed = false, ready = false, wait = 2000, retry, ping, buffer = new Uint8Array(0);
  const send = p => { if (ws?.readyState === 1) ws.send(p); };
  const connect = () => {
    if (closed) return;
    buffer = new Uint8Array(0);
    try { ws = new WebSocketApi(url, "mqtt"); } catch (_) { return again(); }
    const mine = ws; ws.binaryType = "arraybuffer";
    const limit = setTimeout(() => { if (!ready) mine.close(); }, 9000);
    ws.onopen = () => send(packet(0x10, [...str("MQTT"), 4, 2, 0, 60, ...str("bct" + randomId())]));
    ws.onmessage = e => { if (mine === ws && e.data instanceof ArrayBuffer) read(new Uint8Array(e.data)); };
    ws.onerror = () => {};
    ws.onclose = () => { clearTimeout(limit); if (mine !== ws) return; clearInterval(ping); if (ready) { ready = false; onState?.(); } again(); };
  };
  const again = () => { if (closed) return; clearTimeout(retry); retry = setTimeout(connect, wait); wait = Math.min(wait * 2, 60_000); };
  const read = chunk => {
    if (buffer.length + chunk.length > 256 * 1024) { ws.close(); return; }
    const all = new Uint8Array(buffer.length + chunk.length); all.set(buffer); all.set(chunk, buffer.length); buffer = all;
    for (;;) {
      let n = 0, mul = 1, i = 1, b;
      do { if (i >= buffer.length || i > 4) { if (i > 4) ws.close(); return; } b = buffer[i++]; n += (b & 127) * mul; mul *= 128; } while (b & 128);
      if (buffer.length < i + n) return;
      const type = buffer[0] >> 4, qos = (buffer[0] >> 1) & 3, body = buffer.slice(i, i + n); buffer = buffer.slice(i + n);
      if (type === 2) { if (body[1] !== 0) { ws.close(); return; } send(packet(0x82, [0, 1, ...str(topic), 0])); ping = setInterval(() => send(new Uint8Array([0xc0, 0])), 45_000); }
      else if (type === 9) { ready = true; wait = 2000; onState?.(); }
      else if (type === 3) { const t = (body[0] << 8) | body[1]; onMessage(body.subarray(2 + t + (qos ? 2 : 0))); }
    }
  };
  connect();
  return {
    get ready() { return ready; },
    publish(bytes, retain) { if (ready) send(packet(0x30 | (retain ? 1 : 0), [...str(topic), ...bytes])); },
    close() { closed = true; clearTimeout(retry); clearInterval(ping); try { ws?.readyState === 1 && send(new Uint8Array([0xe0, 0])); ws?.close(); } catch (_) { /* déjà fermé */ } }
  };
}

// ---------- Liaison ----------
// device : identité de ce téléphone ; peer : identité déjà connue de l'autre, ou null au premier rendez-vous.
// onEnd : le titulaire a coupé l'accès. onChannel({send, close}) puis onData(message) une fois reliés.
export function openLink({topic, key, device, role, peer = null, ended = false, relays = RELAYS, turn = null, onStatus, onChannel, onData, onDown, onEnd, onStranger, RTC = globalThis.RTCPeerConnection, now = Date.now}) {
  let stopped = false, session = null, channel = null, timer, tries = 0, blocked = false; const seen = new Set();
  const lines = relays.map(url => openRelay(url, topic, {onMessage: b => receive(b).catch(() => {}), onState: () => { status(); if (!channel) hello(); }}));
  const status = () => onStatus?.({relays: lines.filter(x => x.ready).length, connected: !!channel, blocked});
  // Les deux téléphones se sont trouvés, mais le réseau refuse la liaison directe.
  const refused = s => { if (!s.dead && !s.api && s.pc.remoteDescription) { blocked = true; status(); } };
  async function post(message, retain) {
    const box = await seal(key, "rendez-vous", enc.encode(JSON.stringify({...message, id: randomId(), from: device, role, ts: now()})));
    for (const x of lines) x.publish(box, retain);
  }
  const hello = () => { if (!stopped && !channel && lines.some(x => x.ready)) post(ended ? {k: "fin"} : {k: "ici"}, ended).catch(() => {}); };
  const beat = () => { clearTimeout(timer); if (stopped) return; hello(); timer = setTimeout(beat, ++tries < 8 ? 12_000 : 45_000); };
  function drop(s, tell = true) {
    if (!s || s.dead) return; s.dead = true; clearTimeout(s.limit);
    try { s.pc.close(); } catch (_) { /* déjà fermée */ }
    if (session === s) session = null;
    if (channel === s.api) { channel = null; if (tell) onDown?.(); status(); tries = 0; beat(); }
  }
  function begin(id, to, turn) {
    drop(session);
    const pc = new RTC({iceServers: turn ? [...ICE, turn] : ICE}), s = {id, to, pc, turn, api: null, dead: false};
    session = s; s.limit = setTimeout(() => { if (!s.api) { refused(s); drop(s); } }, 30_000);
    pc.onconnectionstatechange = () => { if (["failed", "closed"].includes(pc.connectionState)) { refused(s); drop(s); } else if (pc.connectionState === "disconnected") setTimeout(() => { if (pc.connectionState === "disconnected") drop(s); }, 6000); };
    return s;
  }
  const gathered = ({pc, turn}) => pc.iceGatheringState === "complete" ? Promise.resolve() : new Promise(ok => { let t = setTimeout(ok, turn ? 7000 : 3500); if (turn) pc.addEventListener("icecandidate", e => { if (e.candidate && / typ relay /.test(e.candidate.candidate)) { clearTimeout(t); t = setTimeout(ok, 700); } }); pc.addEventListener("icegatheringstatechange", () => { if (pc.iceGatheringState === "complete") { clearTimeout(t); ok(); } }); });
  function wire(s, dc) {
    dc.binaryType = "arraybuffer"; let parts = [], size = 0, total = -1, queue = Promise.resolve();
    const send = message => queue = queue.catch(() => {}).then(async () => {
      const bytes = enc.encode(JSON.stringify(message));
      if (bytes.length > MAX_MESSAGE) throw new Error("Envoi trop volumineux");
      if (s.dead) throw new Error("Liaison interrompue");
      dc.send(String(bytes.length));
      for (let i = 0; i < bytes.length; i += CHUNK) {
        while (dc.bufferedAmount > 1024 * 1024) { if (s.dead || dc.readyState !== "open") throw new Error("Liaison interrompue"); await new Promise(r => setTimeout(r, 20)); }
        dc.send(bytes.subarray(i, i + CHUNK));
      }
    });
    dc.onopen = () => { if (s.dead) return; clearTimeout(s.limit); s.api = {send, close: () => drop(s, false), peer: s.to}; channel = s.api; blocked = false; status(); onChannel?.(channel); };
    dc.onclose = () => drop(s);
    dc.onmessage = e => {
      if (typeof e.data === "string") { total = Number(e.data); parts = []; size = 0; if (!Number.isSafeInteger(total) || total < 2 || total > MAX_MESSAGE) drop(s); return; }
      if (total < 0) return drop(s);
      parts.push(new Uint8Array(e.data)); size += e.data.byteLength;
      if (size > total) return drop(s);
      if (size === total) {
        const all = new Uint8Array(size); let at = 0; for (const p of parts) { all.set(p, at); at += p.length; } parts = []; total = -1;
        let message; try { message = JSON.parse(dec.decode(all)); } catch (_) { return drop(s); }
        onData?.(message);
      }
    };
  }
  async function receive(bytes) {
    if (stopped) return;
    const m = JSON.parse(dec.decode(await unseal(key, "rendez-vous", bytes)));
    if (m.from === device || m.role === role || seen.has(m.id)) return;
    seen.add(m.id); if (seen.size > 500) seen.clear();
    if (m.k === "fin") { if (role === "remplacant" && !ended) onEnd?.(); return; }
    if (ended) { if (m.k === "ici") hello(); return; }
    if (Math.abs(now() - m.ts) > 5 * 60_000) return;
    // Le code ne sert qu'à un seul téléphone : tout autre appareil est refusé.
    if (peer && m.from !== peer) { onStranger?.(); return; }
    if (m.k === "ici") {
      if (role === "remplacant") { if (!session && !channel) await post({k: "ici"}); return; }
      if (session && !session.api) return;
      const s = begin(randomId(), m.from, turn); wire(s, s.pc.createDataChannel("tournee", {ordered: true}));
      await s.pc.setLocalDescription(await s.pc.createOffer()); await gathered(s);
      if (!s.dead) await post({k: "offre", s: s.id, to: m.from, sdp: s.pc.localDescription.sdp, ...(turn ? {turn} : {})});
    } else if (m.k === "offre" && role === "remplacant" && m.to === device) {
      const s = begin(m.s, m.from, okTurn(m.turn)); s.pc.ondatachannel = e => wire(s, e.channel);
      await s.pc.setRemoteDescription({type: "offer", sdp: m.sdp});
      await s.pc.setLocalDescription(await s.pc.createAnswer()); await gathered(s);
      if (!s.dead) await post({k: "reponse", s: s.id, to: m.from, sdp: s.pc.localDescription.sdp});
    } else if (m.k === "reponse" && role === "titulaire" && m.to === device && session?.id === m.s && session.pc.signalingState === "have-local-offer") {
      await session.pc.setRemoteDescription({type: "answer", sdp: m.sdp});
    }
  }
  beat();
  return {
    knock() { tries = 0; beat(); },
    setPeer(id) { peer = id; },
    get connected() { return !!channel; },
    close() { stopped = true; clearTimeout(timer); drop(session, false); for (const x of lines) x.close(); }
  };
}

// ---------- Fichier de secours ----------
const FORMAT = "bigcthu-tournee-synchro-v1";
async function pipe(bytes, stream) { return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer()); }
export async function sealFile(key, content) {
  const plain = await pipe(enc.encode(JSON.stringify(content)), new CompressionStream("gzip"));
  return JSON.stringify({format: FORMAT, box: b64(await seal(key, "fichier", plain))});
}
export async function openFile(key, text) {
  let x; try { x = JSON.parse(text); } catch (_) { throw new Error("Ce fichier n’est pas une synchronisation Tournée."); }
  if (x?.format !== FORMAT || typeof x.box !== "string") throw new Error("Ce fichier n’est pas une synchronisation Tournée.");
  let plain; try { plain = await unseal(key, "fichier", unb64(x.box)); } catch (_) { throw new Error("Ce fichier vient d’un autre partage, ou il est abîmé."); }
  return JSON.parse(dec.decode(await pipe(plain, new DecompressionStream("gzip"))));
}
