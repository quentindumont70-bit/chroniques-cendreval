// Lien autoporteur de passation Tournée : données 100 % fictives.
import test from "node:test";
import assert from "node:assert/strict";
import * as L from "../big-cthu-beta/tournee-passation-link.js";

const MON = "2026-12-14", TUE = "2026-12-15";
const patients = [
  {id: "fic-a", n: "ALPHA Fictive", a: "1 rue Imaginaire", h: "7h30", j: [1], soins: "Pansement", acces: 'Code <span class="code">FICTIF-11</span>'},
  {id: "fic-c", n: "CHARLIE Fictif", a: "3 impasse Chimère", h: "9h", j: [0, 1, 2, 3, 4, 5, 6], soins: "Injection", acces: ""}
];
const exp = L.defaultExpiry(MON);
const packet = (over = {}) => ({
  version: 2, days: [MON], exp, on: {[MON]: ["fic-a", "fic-c"]}, photos: {},
  state: {tidel_Pl: JSON.stringify(patients), "tidel_pn_fic-a": JSON.stringify("Note fictive"), ["tidel_memo_" + MON]: "[]"},
  ...over
});
const now = Date.parse("2026-12-12T18:00:00+01:00");

test("aller-retour : la période et les fiches reviennent intactes", async () => {
  const frag = await L.sealPassation(packet());
  assert.match(frag, /^t2\.[A-Za-z0-9_-]{43}\.[A-Za-z0-9_-]+$/);
  assert(!/ALPHA|FICTIF|Imaginaire/.test(frag));
  const g = await L.openPassation("https://exemple.test/tournee-complete.html#" + frag, {now});
  assert.deepEqual(g.days, [MON]);
  assert.deepEqual(JSON.parse(g.state.tidel_Pl).map(p => p.id), ["fic-a", "fic-c"]);
  assert.equal(JSON.parse(g.state["tidel_pn_fic-a"]), "Note fictive");
  assert.deepEqual(g.on[MON], ["fic-a", "fic-c"]);
});

test("message WhatsApp collé en entier : le lien est retrouvé au milieu du texte", async () => {
  const frag = await L.sealPassation(packet());
  const pasted = "Tournée du lundi 14 :\nhttps://exemple.test/t.html#" + frag + "\nMerci !";
  const g = await L.openPassation(pasted, {now});
  assert.deepEqual(g.days, [MON]);
});

test("un caractère modifié, une clé échangée ou une autre version : refus", async () => {
  const frag = await L.sealPassation(packet());
  const parts = frag.split(".");
  const flip = s => s.slice(0, 30) + (s[30] === "A" ? "B" : "A") + s.slice(31);
  await assert.rejects(L.openPassation(parts[0] + "." + parts[1] + "." + flip(parts[2]), {now}), /abîmé|modifié/);
  const other = (await L.sealPassation(packet())).split(".")[1];
  await assert.rejects(L.openPassation(parts[0] + "." + other + "." + parts[2], {now}), /abîmé|modifié/);
  await assert.rejects(L.openPassation("t1." + parts[1] + "." + parts[2], {now}), /incomplet/);
});

test("expiration : le lendemain midi, le lien ne s'ouvre plus", async () => {
  const frag = await L.sealPassation(packet());
  await L.openPassation(frag, {now: exp});
  await assert.rejects(L.openPassation(frag, {now: exp + 1}), e => e.expired === true);
});

test("hors période : jour, fiche ou clé non prévus sont refusés à la création comme à l'ouverture", async () => {
  await assert.rejects(L.sealPassation(packet({state: {...packet().state, ["tidel_memo_" + TUE]: "[]"}})), /hors période/);
  await assert.rejects(L.sealPassation(packet({state: {...packet().state, "tidel_pn_fic-b": "\"x\""}})), /hors période/);
  await assert.rejects(L.sealPassation(packet({state: {...packet().state, ["tidel_fac_" + MON]: "{}"}})), /hors période/);
  await assert.rejects(L.sealPassation(packet({state: {...packet().state, tidel_notes_gen: "\"x\""}})), /hors période/);
  await assert.rejects(L.sealPassation(packet({state: {...packet().state, tidel_remps: "[]"}})), /hors période/);
  await assert.rejects(L.sealPassation(packet({on: {[MON]: ["fic-b"]}})), /hors fiches/);
  await assert.rejects(L.sealPassation(packet({on: {[TUE]: ["fic-a"]}})), /Planning/);
  await assert.rejects(L.sealPassation(packet({photos: {"fic-a": "data:image/svg+xml;base64,AAAA"}})), /Photo/);
  await assert.rejects(L.sealPassation(packet({exp: exp + 10 * 24 * 3600_000})), /Validité/);
});

test("pickState ne garde que les journées et les patients choisis", () => {
  const source = {
    tidel_Pl: "[]", tidel_theme: "\"nuit\"", tidel_pb: "[]", tidel_notes_gen: "\"x\"", tidel_remps: "[]",
    ["tidel_hx_" + MON]: "{}", ["tidel_hx_" + TUE]: "{}", ["tidel_fac_" + MON]: "{}",
    "tidel_pn_fic-a": "\"a\"", "tidel_pn_fic-ab": "\"homonyme\"", "tidel_tk_fic-a_pil_x": "1", "tidel_pn_fic-b": "\"b\"", bigcthu_tournee_full_encrypted_v1: "coffre"
  };
  assert.deepEqual(Object.keys(L.pickState(source, [MON], ["fic-a"])).sort(),
    ["tidel_Pl", "tidel_hx_" + MON, "tidel_pn_fic-a", "tidel_theme", "tidel_tk_fic-a_pil_x"].sort());
});

test("texte piégé : aucune balise active, aucun guillemet ne sort d'un attribut", async () => {
  assert.equal(L.cleanText('<img src=x onerror="alert(1)">'), "‹img src=x onerror=”alert(1)”›");
  assert.equal(L.cleanText("x');alert(1);//"), "x’);alert(1);//");
  assert.equal(L.cleanText("&#39;);alert(1)//"), "’);alert(1)//");
  assert.equal(L.cleanText("&lt;script&gt;"), "‹script›");
  assert.equal(L.cleanText('Code <span class="code">12</span><br><b>2e</b>'), 'Code <span class="code">12</span><br><b>2e</b>');
  assert.equal(L.cleanText('<span class="code" onclick="x">1</span>'), "‹span class=”code” onclick=”x”›1</span>");
  const evil = [{...patients[0], n: "<svg onload=alert(1)>", acces: "\"><script>alert(1)</script>"}];
  const g = await L.openPassation(await L.sealPassation(packet({state: {tidel_Pl: JSON.stringify(evil)}, on: {[MON]: ["fic-a"]}})), {now});
  const p = JSON.parse(g.state.tidel_Pl)[0];
  assert(!/[<>"']/.test(p.n + p.acces.replace(/<\/?span[^>]*>|<br>/g, "")));
  await assert.rejects(L.sealPassation(packet({state: {tidel_Pl: JSON.stringify([{id: "x');alert(1)//", n: "z"}])}, on: {}})), /Fiches invalides/);
});

test("photos : réduites pas à pas jusqu'à tenir dans un message", async () => {
  const sizes = [];
  // Contenu aléatoire : incompressible, comme un vrai JPEG.
  const B = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  const fakeJpeg = n => "data:image/jpeg;base64," + Array.from(crypto.getRandomValues(new Uint8Array(n)), b => B[b & 63]).join("");
  const shrinkPhoto = async (_url, side) => { sizes.push(side); return fakeJpeg(side * 40); };
  const r = await L.buildPassationLink({days: [MON], exp, on: {[MON]: ["fic-a"]}, state: {tidel_Pl: JSON.stringify([patients[0]])}, photos: {"fic-a": fakeJpeg(10)}},
    {base: "https://exemple.test/big-cthu-beta/tournee-complete.html#ancien", shrinkPhoto, maxLength: 14000});
  assert(r.length <= 14000 && r.photos === 1, JSON.stringify({length: r.length, photos: r.photos, sizes}));
  assert(sizes.length > 1 && sizes[0] > sizes.at(-1), "plusieurs passes de réduction : " + sizes);
  assert.match(r.link, /^https:\/\/exemple\.test\/big-cthu-beta\/tournee-complete\.html#t2\./);
  await assert.rejects(L.buildPassationLink({days: [MON], exp, on: {}, state: {tidel_Pl: JSON.stringify([patients[0]])}, photos: {"fic-a": fakeJpeg(10)}},
    {base: "https://exemple.test/t.html", shrinkPhoto: async () => fakeJpeg(60000), maxLength: 5000}), /retire une ou deux photos/);
  await assert.rejects(L.buildPassationLink({days: [MON], exp, on: {}, state: {tidel_Pl: "[]"}}, {base: "http://exemple.test/t.html"}), /HTTPS/);
});
