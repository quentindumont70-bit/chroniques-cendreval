// Essai à deux navigateurs distincts : titulaire = Chrome, invitée = Firefox.
// Données 100 % fictives. Aucun réseau hors 127.0.0.1.
const assert = require("node:assert/strict");
// Lancement : PLAYWRIGHT_BROWSERS_PATH=… CHROME_PATH=/usr/bin/google-chrome node tests/tournee-passation-browser.cjs
let pw; try { pw = require("playwright"); } catch (_) { pw = require("playwright-core"); }
const {chromium, firefox, webkit, devices} = pw;
// GUEST_ENGINE=webkit : l'invitée tourne sur le moteur de Safari, en profil iPhone.
const IPHONE = process.env.GUEST_ENGINE === "webkit";
const guestOpts = extra => ({timezoneId: "Europe/Paris", locale: "fr-FR", ...(IPHONE ? devices["iPhone 13"] : {viewport: {width: 390, height: 844}}), ...extra});
const http = require("node:http"), fs = require("node:fs"), path = require("node:path");
const ROOT = path.resolve(__dirname, "../big-cthu-beta");
const PORT = 8770, BASE = "http://127.0.0.1:" + PORT + "/tournee-complete.html";
const TYPES = {".js": "text/javascript", ".html": "text/html; charset=utf-8", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp"};
const server = http.createServer((req, res) => {
  const file = path.join(ROOT, decodeURIComponent(new URL(req.url, "http://x").pathname));
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, {"Content-Type": TYPES[path.extname(file)] || "application/octet-stream", "Cache-Control": "no-store"});
  res.end(fs.readFileSync(file));
});
// Photo d'entrée fictive : un PNG uni généré à la volée (aucune vraie photo).
function fakePhoto(seed = 0) {
  const zlib = require("node:zlib"), w = 900, h = 700;
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = y * (w * 3 + 1) + 1 + x * 3; raw[o] = 60 + (x % 97); raw[o + 1] = 90 + (y % 61); raw[o + 2] = 100 + seed; }
  const crc = b => { let c, t = []; for (let n = 0; n < 256; n++) { c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } c = 0xffffffff; for (const x of b) c = t[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  return {name: "porte-fictive.png", mimeType: "image/png", buffer: Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))])};
}
const MON = "2026-12-14", TUE = "2026-12-15";
const log = (...a) => console.log("✓", ...a);

const FIXTURE = {
  tidel_Pl: JSON.stringify([
    {id: "fic-a", n: "ALPHA Patiente Fictive", a: "1 rue Imaginaire, Villefictive", h: "7h30", j: [1], soins: "Pansement fictif", acces: 'Digicode <span class="code">FICTIF-11</span><br>Boîte à clé fictive', etage: "2e étage",
      tel: ["0611223344"], telNote: "Fille fictive", all: "Allergie fictive", atcd: "Antécédents fictifs", med: "Dr Fictif", hab: "Chien fictif gentil", alerte: "Alerte fictive", cot: "SECRET-COTATION"},
    {id: "fic-b", n: "BRAVO Patient Fictif", a: "2 rue Inventée", h: "8h", j: [2], soins: "Soin du mardi", acces: 'Code <span class="code">FICTIF-22</span>', etage: ""},
    {id: "fic-c", n: "CHARLIE Patient Fictif", a: "3 impasse Chimère", h: "9h", j: [0, 1, 2, 3, 4, 5, 6], soins: 'Injection fictive <img src=x onerror="window.__pwned=1">', acces: "Sonner deux fois", etage: "RDC"}
  ]),
  "tidel_pn_fic-a": JSON.stringify("Note fictive Alpha : pansement à refaire"),
  "tidel_ard_fic-a": JSON.stringify([{k: "a1", t: "SECRET-ARDOISE", c: 5}]),
  "tidel_fh_fic-a": JSON.stringify([{at: 1, by: "x", ch: ["SECRET-MODIF"]}]),
  tidel_ordos: JSON.stringify([{id: "o1", pid: "fic-a", fin: "2027-01-31"}, {id: "o2", pid: "fic-b", fin: "2027-01-31", t: "SECRET-ORDO-BRAVO"}]),
  ["tidel_hx_" + MON]: JSON.stringify({"fic-a": "7h45"}),
  "tidel_pn_fic-b": JSON.stringify("SECRET-BRAVO note hors période"),
  ["tidel_memo_" + MON]: JSON.stringify([{k: "m1", t: "SECRET-MEMO-PERSO du lundi"}]),
  ["tidel_memo_" + TUE]: JSON.stringify([{k: "m2", t: "SECRET-MARDI mémo"}]),
  ["tidel_fac_" + MON]: JSON.stringify({secret: "SECRET-FACTURATION"}),
  tidel_notes_gen: JSON.stringify("SECRET-GENERAL transmissions générales"),
  tidel_pb: JSON.stringify([{k: "x", t: "SECRET-PENSE-BETE", at: 1}]),
  tidel_remps: JSON.stringify([{a: MON, z: MON, qui: "Julie"}])
};

(async () => {
  await new Promise(r => server.listen(PORT, "127.0.0.1", r));
  const chrome = await chromium.launch({executablePath: process.env.CHROME_PATH || undefined, args: ["--no-sandbox"]});
  const fox = await (IPHONE ? webkit : firefox).launch();
  try {
    // ---------- Titulaire (Chrome) ----------
    const owner = await chrome.newContext({timezoneId: "Europe/Paris", locale: "fr-FR", viewport: {width: 430, height: 900}});
    const op = await owner.newPage();
    const oerr = [];
    op.on("pageerror", e => oerr.push(e.message));
    await op.goto(BASE);
    await op.waitForFunction(() => typeof secureBooted !== "undefined" && secureBooted && !!secureKey);
    await op.evaluate(async fx => {
      for (const [k, v] of Object.entries(fx)) TOUR_STORE.setItem(k, v);
      TOUR_STORE.setItem("tidel_news", JSON.stringify(NEWS)); TOUR_STORE.setItem("tidel_guided", "1");
      await ensureVaultSaved();
    }, FIXTURE);
    await op.reload();
    await op.waitForFunction(() => typeof secureBooted !== "undefined" && secureBooted && typeof P !== "undefined" && P.length === 3);
    log("titulaire : coffre fictif chiffré et rechargé (3 fiches)");
    const vaultBefore = await op.evaluate(() => localStorage.getItem(SECURE_KEY));

    // Photos gardées sur l'appareil : ajout depuis la fiche de Charlie, conservées après rechargement, chiffrées.
    await op.evaluate(() => fiche("fic-c"));
    await op.waitForSelector("#sheet input[type=file][multiple]", {state: "attached"});
    await op.locator("#sheet input[type=file][multiple]").setInputFiles([fakePhoto(0), fakePhoto(90)]);
    await op.waitForFunction(() => (PH["fic-c"] || []).length === 2, null, {timeout: 20000});
    await op.reload();
    await op.waitForFunction(() => typeof secureBooted !== "undefined" && secureBooted && typeof P !== "undefined" && P.length === 3 && (PH["fic-c"] || []).length === 2, null, {timeout: 20000});
    const rawPhotos = await op.evaluate(async () => { const db = await new Promise((ok, ko) => { const r = indexedDB.open("bigcthu_tournee_photos_v1"); r.onsuccess = () => ok(r.result); r.onerror = ko; });
      return await new Promise(ok => { const q = db.transaction("photos").objectStore("photos").getAll(); q.onsuccess = () => ok(JSON.stringify(q.result)); }); });
    assert(!rawPhotos.includes("data:image") && !rawPhotos.includes("/9j/"), "photos chiffrées dans le stockage");
    log("titulaire : 2 photos ajoutées dans la fiche Charlie, relues après rechargement, chiffrées dans IndexedDB");

    await op.click("nav button[data-t=remp]");
    await op.evaluate(() => { useRem(0); render(); });
    await op.getByRole("button", {name: "🔗 Générer un lien remplaçant"}).click();
    await op.waitForFunction(() => document.querySelector("#rem-guest-link")?.value.includes("#t3."), null, {timeout: 15000});
    log("titulaire : un appui sur « Générer un lien remplaçant » → lien prêt");
    const intro = await op.textContent("#rem-guest-content p.sub");
    assert.match(intro, /Julie verra ta Tournée du lundi 14 décembre en lecture seule/);
    assert.match(intro, /2 patients, fiches complètes/);
    log("titulaire : feuille de partage → « " + intro.slice(0, 80) + "… »");
    // Photo d'entrée fictive pour Alpha (fichier de 1600×1200).
    const pickers = op.locator("#rem-guest-content details input[type=file]");
    assert.equal(await pickers.count(), 2);
    await pickers.first().setInputFiles([fakePhoto(), fakePhoto()]);
    await op.waitForSelector("#rem-guest-content details img",{state:"attached"});
    try { await op.waitForFunction(() => /photo/.test(document.querySelector("#rem-guest-content p[role=status]")?.textContent || ""), null, {timeout: 15000}); }
    catch (e) { await op.screenshot({path:"/tmp/owner-fail.png"}); console.log("PKI:", (await op.evaluate(() => document.getElementById("pki").innerText)).slice(0,500), oerr); throw e; }
    const link = await op.inputValue("#rem-guest-content textarea");
    const status = await op.textContent("#rem-guest-content p[role=status]");
    log("titulaire : lien créé, " + link.length + " caractères · " + status.trim());
    assert(link.length <= 60000);
    assert(!/FICTIF|ALPHA|Villefictive/.test(link), "aucun texte lisible dans le lien");

    // Contenu réel du paquet (déchiffré côté test avec le même module).
    const mod = await import(require("node:url").pathToFileURL(path.join(ROOT, "tournee-passation-link.js")).href);
    const g = await mod.openPassation(link, {now: Date.now()});
    const keys = Object.keys(g.state).sort();
    const dump = JSON.stringify(g.state);
    assert.deepEqual(g.days, [MON]);
    assert.deepEqual(JSON.parse(g.state.tidel_Pl).map(p => p.id).sort(), ["fic-a", "fic-c"]);
    assert(!/SECRET/.test(dump) && !dump.includes("BRAVO") && !dump.includes("remps") && !dump.includes("0600000000"), "aucun canari dans le lien : " + dump.match(/SECRET-[A-Z-]+/g));
    assert.deepEqual(keys, ["tidel_Pl", "tidel_hx_" + MON, "tidel_ordos", "tidel_pn_fic-a", "tidel_who"]);
    assert.deepEqual(JSON.parse(g.state.tidel_ordos).map(o => o.id), ["o1"]);
    assert(g.photos["fic-c"] && g.photos["fic-c"].length === 2 && g.photos["fic-c"].every(u => u.startsWith("data:image/jpeg")), "photos de Charlie prises toutes seules, sans les choisir");
    assert(Object.keys(g.photos).length === 2 && g.photos["fic-a"].length === 2 && g.photos["fic-a"].every(u => u.startsWith("data:image/jpeg")), "deux photos pour Alpha");
    log("paquet : jours=" + g.days + " · clés=" + keys.join(", ") + " · photo=fic-a");

    // ---------- Invitée (Firefox, autre moteur, aucun coffre) ----------
    const guest = await fox.newContext(guestOpts());
    const gp = await guest.newPage();
    const gerr = [];
    gp.on("pageerror", e => gerr.push(e.message));
    await gp.goto(link);
    await gp.waitForSelector("#tour-guest-banner");
    await gp.waitForFunction(() => document.querySelector("#app")?.innerText.length > 50);
    const banner = await gp.textContent("#tour-guest-banner");
    assert.match(banner, /Lecture seule · lundi 14 décembre/);
    assert.equal(new URL(gp.url()).hash, "", "clé retirée de la barre d’adresse");
    const tourText = await gp.innerText("#app");
    assert(tourText.includes("ALPHA") && tourText.includes("CHARLIE") && !tourText.includes("BRAVO"));
    assert.equal(await gp.evaluate(() => day), MON);
    log("invitée : bandeau « " + banner.slice(0, 60) + "… », tournée du lundi = Alpha + Charlie");
    await gp.screenshot({path: (process.env.SHOTS || "/tmp") + "/guest-tour.png"});

    // Fiche complète d'Alpha : accès, code fictif, photo d'entrée.
    await gp.evaluate(() => fiche("fic-a"));
    await gp.waitForTimeout(300);
    const ficheText = await gp.evaluate(() => document.body.innerText);
    assert(ficheText.includes("FICTIF-11") && ficheText.includes("2e étage"));
    assert(await gp.evaluate(async () => { const src = [...document.images].find(i => i.src.startsWith("data:image/jpeg"))?.src; if (!src) return false; const im = new Image(); im.src = src; await im.decode(); return im.naturalWidth > 100; }));
    assert(ficheText.includes("7h45") && ficheText.includes("Pansement fictif") && ficheText.includes("Villefictive"));
    for (const t of ["Allergie fictive", "Antécédents fictifs", "Dr Fictif", "Chien fictif", "Alerte fictive", "Note fictive Alpha", "06 11 22 33 44"]) assert(ficheText.includes(t), "fiche complète : " + t);
    assert(!/SECRET/.test(ficheText), "ni cotation ni ardoise");
    assert(!/Ardoise/.test(await gp.innerText("#sheet")), "pas de bloc ardoise");
    assert.equal(await gp.locator("#sheet textarea:not([disabled]), #sheet input:not([disabled])").count(), 0, "aucun champ modifiable");
    assert.equal(await gp.locator("#sheet button[onclick^=editP]:visible, #sheet .qn:visible").count(), 0, "aucun bouton d’édition");
    log("invitée : fiche Alpha complète en lecture seule (accès, soins, téléphone, allergies, antécédents, médecin, notes, photo)");
    await gp.screenshot({path: (process.env.SHOTS || "/tmp") + "/guest-fiche.png"});
    await gp.evaluate(() => { try { closeF(); } catch (_) {} });

    // Autres jours : refusés.
    await gp.evaluate(t => { day = t; render(); }, TUE);
    assert.equal(await gp.evaluate(() => day), MON, "le mardi ramène au lundi");
    assert.equal(await gp.evaluate(t => list(t).length, TUE), 0, "aucun passage hors période");
    assert.equal(await gp.evaluate(() => list("2026-12-13").length), 0);
    // Autres fiches : absentes.
    assert.equal(await gp.evaluate(() => P.length), 2);
    assert.equal(await gp.evaluate(() => P.some(p => p.id === "fic-b")), false);
    await gp.click("nav button[data-t=pat]");
    const patText = await gp.innerText("#app");
    assert(!patText.includes("BRAVO"));
    assert(!/SECRET/.test(await gp.evaluate(() => document.body.innerText)));
    for (const t of ["remp", "pb", "notes", "ordo"]) assert.equal(await gp.isVisible("nav button[data-t=" + t + "]"), false, "onglet masqué : " + t);
    log("invitée : mardi/dimanche refusés, fiche Bravo absente, Remplas, Pense-bête, Transmissions et Ordos masqués");

    // Texte piégé neutralisé.
    assert.equal(await gp.evaluate(() => window.__pwned), undefined);
    log("invitée : balise piégée affichée comme texte, rien exécuté");

    // Cases facultatives : mémoire seulement.
    await gp.click("nav button[data-t=tour]");
    await gp.evaluate(t => { st.set("done_" + t, ["fic-a"]); render(); }, MON);
    const stored = await gp.evaluate(() => JSON.stringify({ls: Object.keys(localStorage), ss: Object.keys(sessionStorage), lsValues: Object.values(localStorage).join("|")}));
    assert(!/bigcthu_tournee|FICTIF|ALPHA|fic-a/.test(stored), "rien de la tournée dans le stockage de l’invitée : " + stored);
    log("invitée : case cochée en mémoire ; stockage local = " + stored);

    // Rechargement dans le même onglet : la passation revient (lien gardé dans l’onglet).
    await gp.reload();
    await gp.waitForSelector("#tour-guest-banner");
    assert.equal(await gp.evaluate(() => P.length), 2);
    log("invitée : rechargement de l’onglet → même passation");

    // Lien modifié : refusé.
    const tampered = link.slice(0, -10) + (link.at(-10) === "A" ? "B" : "A") + link.slice(-9);
    const gp2 = await guest.newPage();
    await gp2.goto(tampered);
    await gp2.waitForSelector(".tournee-guest-stop");
    assert.match(await gp2.innerText("body"), /Lien incomplet ou modifié/);
    log("invitée : lien altéré → refusé");
    await gp2.fill(".tournee-guest-stop textarea", "Salut Julie, voilà ta tournée :\n" + link + "\nBon courage");
    await gp2.click(".tournee-guest-stop button");
    await gp2.waitForSelector("#tour-guest-banner");
    assert.equal(await gp2.evaluate(() => P.length), 2);
    log("invitée : message WhatsApp collé dans l’écran de secours → tournée ouverte");

    // Lien expiré : refusé (horloge du téléphone au mardi 15, 13 h).
    const late = await fox.newContext(guestOpts());
    const lp = await late.newPage();
    await lp.clock.install({time: new Date("2026-12-15T13:00:00+01:00")});
    await lp.goto(link);
    await lp.waitForSelector(".tournee-guest-stop");
    assert.match(await lp.innerText("body"), /expiré/);
    log("invitée : mardi 15 à 13 h → lien expiré");

    // ---------- Aperçu sur le téléphone du titulaire : coffre intact ----------
    await op.evaluate(() => ensureVaultSaved());
    await op.waitForTimeout(800);
    const vaultBeforePreview = await op.evaluate(() => localStorage.getItem(SECURE_KEY));
    const preview = await owner.newPage();
    await preview.goto(link);
    await preview.waitForSelector("#tour-guest-banner");
    await preview.evaluate(t => { st.set("done_" + t, ["fic-c"]); st.set("hx_" + t, {"fic-a": "6h"}); render(); }, MON);
    await preview.waitForTimeout(1500);
    await preview.close();
    await op.waitForTimeout(500);
    const vaultAfter = await op.evaluate(() => localStorage.getItem(SECURE_KEY));
    assert.equal(vaultAfter, vaultBeforePreview, "coffre du titulaire inchangé");
    assert(vaultBefore);
    assert.equal(await op.evaluate(() => P.length), 3);
    log("titulaire : aperçu ouvert sur le même téléphone, coffre chiffré strictement identique");

    assert.deepEqual(gerr, [], "erreurs invitée : " + gerr.join(" | "));
    assert.deepEqual(oerr, [], "erreurs Chrome : " + oerr.join(" | "));
    console.log("\nTOUT EST VERT");
  } finally {
    await chrome.close();
    await fox.close();
    server.close();
  }
})().catch(e => { console.error("ÉCHEC", e); process.exit(1); });
