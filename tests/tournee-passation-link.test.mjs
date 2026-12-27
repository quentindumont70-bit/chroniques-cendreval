// Lien autoporteur de passation Tournée : données 100 % fictives.
import test from "node:test";
import assert from "node:assert/strict";
import * as L from "../big-cthu-beta/tournee-passation-link.js";

const MON = "2026-12-14", TUE = "2026-12-15";
const patients = [
  {id: "fic-a", n: "ALPHA Fictive", a: "1 rue Imaginaire", h: "7h30", soins: "Pansement", acces: 'Code <span class="code">FICTIF-11</span>'},
  {id: "fic-c", n: "CHARLIE Fictif", a: "3 impasse Chimère", h: "9h", soins: "Injection"}
];
const exp = L.defaultExpiry(MON);
const packet = (over = {}) => ({
  version: 3, days: [MON], exp, on: {[MON]: ["fic-a", "fic-c"]}, photos: {},
  state: {tidel_Pl: JSON.stringify(patients), ["tidel_hx_" + MON]: JSON.stringify({"fic-a": "7h45"}), tidel_ordos: "[]"},
  ...over
});
const now = Date.parse("2026-12-12T18:00:00+01:00");

test("aller-retour : la période et les fiches reviennent intactes", async () => {
  const frag = await L.sealPassation(packet());
  assert.match(frag, /^t3\.[A-Za-z0-9_-]{43}\.[A-Za-z0-9_-]+$/);
  assert(!/ALPHA|FICTIF|Imaginaire/.test(frag));
  const g = await L.openPassation("https://exemple.test/tournee-complete.html#" + frag, {now});
  assert.deepEqual(g.days, [MON]);
  assert.deepEqual(JSON.parse(g.state.tidel_Pl).map(p => p.id), ["fic-a", "fic-c"]);
  assert.equal(JSON.parse(g.state["tidel_hx_" + MON])["fic-a"], "7h45");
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
  await assert.rejects(L.openPassation("t2." + parts[1] + "." + parts[2], {now}), /incomplet/);
  await assert.rejects(L.sealPassation({...packet(), version: 2}), /invalide/);
});

test("expiration : le lendemain midi, le lien ne s'ouvre plus", async () => {
  const frag = await L.sealPassation(packet());
  await L.openPassation(frag, {now: exp});
  await assert.rejects(L.openPassation(frag, {now: exp + 1}), e => e.expired === true);
});

test("hors période : jour, fiche ou clé non prévus sont refusés à la création comme à l'ouverture", async () => {
  await assert.rejects(L.sealPassation(packet({state: {...packet().state, ["tidel_hx_" + TUE]: "{}"}})), /hors période/);
  await assert.rejects(L.sealPassation(packet({state: {...packet().state, "tidel_pn_fic-b": "\"x\""}})), /hors période/);
  await assert.rejects(L.sealPassation(packet({state: {...packet().state, "tidel_ard_fic-a": "[]"}})), /hors période/);
  await assert.rejects(L.sealPassation(packet({state: {...packet().state, "tidel_fh_fic-a": "[]"}})), /hors période/);
  await assert.rejects(L.sealPassation(packet({state: {...packet().state, tidel_ordos: JSON.stringify([{pid: "fic-b"}])}})), /Ordonnance hors fiches/);
  await assert.rejects(L.sealPassation(packet({state: {...packet().state, ["tidel_fac_" + MON]: "{}"}})), /hors période/);
  await assert.rejects(L.sealPassation(packet({state: {...packet().state, tidel_notes_gen: "\"x\""}})), /hors période/);
  await assert.rejects(L.sealPassation(packet({state: {...packet().state, tidel_remps: "[]"}})), /hors période/);
  await assert.rejects(L.sealPassation(packet({on: {[MON]: ["fic-b"]}})), /hors fiches/);
  await assert.rejects(L.sealPassation(packet({on: {[TUE]: ["fic-a"]}})), /Planning/);
  await assert.rejects(L.sealPassation(packet({photos: {"fic-a": "data:image/svg+xml;base64,AAAA"}})), /Photo/);
  await assert.rejects(L.sealPassation(packet({exp: exp + 10 * 24 * 3600_000})), /Validité/);
});

test("pickState : jours et patients choisis, sans facturation, ardoise ni pense-bête perso", () => {
  const source = {
    tidel_Pl: JSON.stringify([{id:"fic-a",pil:"Pilulier fictif"}]), tidel_ordos: "[1]", tidel_theme: "\"nuit\"", tidel_pb: "[]", tidel_notes_gen: "\"x\"", tidel_remps: "[]",
    ["tidel_hx_" + MON]: "{}", ["tidel_hx_" + TUE]: "{}", ["tidel_ord_" + MON]: "[]", ["tidel_fac_" + MON]: "{}",
    ["tidel_memo_" + MON]: JSON.stringify([{k: "1", p: "fic-a", t: "pour Alpha"}, {k: "2", p: null, t: "perso"}, {k: "3", p: "fic-b", t: "autre"}]),
    ["tidel_done_" + MON]: "[]", ["tidel_cs_" + MON]: "{}", "tidel_fh_fic-a": "[]", "tidel_rdv_fic-a": "[]", "tidel_ard_fic-a": "[]", "tidel_nais_fic-a": "\"1950-01-01\"",
    "tidel_pn_fic-a": "\"a\"", "tidel_pn_fic-ab": "\"homonyme\"", "tidel_tk_fic-a_pil_2026W51": "1", "tidel_pn_fic-b": "\"b\"", bigcthu_tournee_full_encrypted_v1: "coffre"
  };
  const out = L.pickState(source, [MON], ["fic-a"]);
  assert.deepEqual(Object.keys(out).sort(), ["tidel_cs_" + MON, "tidel_done_" + MON, "tidel_hx_" + MON, "tidel_memo_" + MON, "tidel_nais_fic-a",
    "tidel_ord_" + MON, "tidel_pn_fic-a", "tidel_rdv_fic-a", "tidel_tk_fic-a_pil_2026W51"].sort());
  assert.deepEqual(JSON.parse(out["tidel_memo_" + MON]).map(m => m.t), ["pour Alpha"]);
});

test("fiche complète : tout ce qui sert sur le terrain, sans cotation ni règles de rythme", () => {
  const full = {id: "fic-a", n: "ALPHA", a: "1 rue", h: "7h30", etage: "2e", acces: "Code", soins: "Pansement", soinsG: "Grand soin",
    tel: ["0600000000"], telNote: "fille", all: "Allergie", atcd: "Antécédents", trt: [{m: "Médoc", q: ["1", "0", "1"]}], hosp: [{a: "2026-01-01"}], med: "Dr Fictif", medtel: "0400000000",
    hab: "chien", labo: "Labo", taches: [{k: "t", txt: "Pilulier", f: "hebdo"}], pil: "Pilulier dimanche", alerte: "Diabète", nais: "1950-01-01",
    cot: "AMI 1 SECRET", j: [1], cyc: {a: [1]}, susp: [], fin: "2027-01-01"};
  const one = L.pickPatient(full, {[MON]: "Pansement"});
  for (const k of ["tel", "telNote", "all", "atcd", "trt", "hosp", "med", "medtel", "hab", "labo", "taches", "pil", "alerte", "nais", "acces", "etage"]) assert.deepEqual(one[k], full[k], k);
  for (const k of ["cot", "j", "cyc", "susp", "fin", "soinsG"]) assert.equal(one[k], undefined, k);
  const two = L.pickPatient(full, {[TUE]: "Grand soin", [MON]: "Pansement"});
  assert.deepEqual(two.sj, {[MON]: "Pansement", [TUE]: "Grand soin"});
});

test("à l'ouverture, un champ de fiche non prévu est ignoré, une liste mal formée refusée", async () => {
  const sneaky = [{...patients[0], cot: "SECRET", tel: ["0600000000"]}];
  const g = await L.openPassation(await L.sealPassation(packet({state: {tidel_Pl: JSON.stringify(sneaky)}, on: {[MON]: ["fic-a"]}})), {now});
  const p = JSON.parse(g.state.tidel_Pl)[0];
  assert.equal(p.cot, undefined); assert.deepEqual(p.tel, ["0600000000"]);
  await assert.rejects(L.sealPassation(packet({state: {tidel_Pl: JSON.stringify([{...patients[0], trt: "pas une liste"}])}, on: {[MON]: ["fic-a"]}})), /Fiche invalide/);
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
  await assert.rejects(L.sealPassation(packet({state: {tidel_Pl: JSON.stringify([{id: "x');alert(1)//", n: "z", a: "", h: "", soins: ""}])}, on: {}})), /Fiches invalides/);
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
  assert.match(r.link, /^https:\/\/exemple\.test\/big-cthu-beta\/tournee-complete\.html#t3\./);
  await assert.rejects(L.buildPassationLink({days: [MON], exp, on: {[MON]:["fic-a"]}, state: {tidel_Pl: JSON.stringify([patients[0]])}, photos: {"fic-a": fakeJpeg(10)}},
    {base: "https://exemple.test/t.html", shrinkPhoto: async () => fakeJpeg(60000), maxLength: 5000}), /retire une ou deux photos/);
  await assert.rejects(L.buildPassationLink({days: [MON], exp, on: {}, state: {tidel_Pl: "[]"}}, {base: "http://exemple.test/t.html"}), /HTTPS/);
});

test("photos : toutes les photos d'un patient voyagent dans le lien, l'ancien format reste lu", async () => {
  const B = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  const fakeJpeg = n => "data:image/jpeg;base64," + Array.from(crypto.getRandomValues(new Uint8Array(n)), b => B[b & 63]).join("");
  const png = "data:image/png;base64,AAAA";
  const shrinkPhoto = async (_url, side) => fakeJpeg(side * 4);
  const state = {tidel_Pl: JSON.stringify(patients)};
  const base = "https://exemple.test/big-cthu-beta/tournee-complete.html";
  // Trois photos pour un patient, une pour l'autre, dans un seul lien.
  const r = await L.buildPassationLink({days: [MON], exp, on: {[MON]: ["fic-a", "fic-c"]}, state, photos: {"fic-a": [png, png, png], "fic-c": [png]}}, {base, shrinkPhoto});
  assert.equal(r.photos, 4); assert.equal(r.dropped, 0);
  const g = await L.openPassation(r.link, {now});
  assert.equal(g.photos["fic-a"].length, 3); assert.equal(g.photos["fic-c"].length, 1);
  // Ancien format (une seule chaîne) : toujours accepté, relu comme une liste.
  const old = await L.buildPassationLink({days: [MON], exp, on: {[MON]: ["fic-a"]}, state:{tidel_Pl:JSON.stringify([patients[0]])}, photos: {"fic-a": png}}, {base, shrinkPhoto});
  assert.equal(old.photos, 1);
  assert.equal((await L.openPassation(old.link, {now})).photos["fic-a"].length, 1);
  const legacy = await L.sealPassation(packet({photos: {"fic-a": fakeJpeg(200)}}));
  assert.equal((await L.openPassation(base + "#" + legacy, {now})).photos["fic-a"].length, 1);
  // Trop de photos pour le budget : on retire les dernières, on le dit, le lien reste valide.
  const heavy = await L.buildPassationLink({days: [MON], exp, on: {[MON]: ["fic-a"]}, state:{tidel_Pl:JSON.stringify([patients[0]])}, photos: {"fic-a": Array(12).fill(png)}},
    {base, shrinkPhoto: async () => fakeJpeg(6000), maxLength: 30000});
  assert(heavy.length <= 30000 && heavy.photos >= 1 && heavy.photos < 12 && heavy.dropped === 12 - heavy.photos, JSON.stringify(heavy.photos));
  assert.equal((await L.openPassation(heavy.link, {now})).photos["fic-a"].length, heavy.photos);
  // Plus de 12 photos par patient ou une photo hors fiche : refusé.
  await assert.rejects(L.sealPassation(packet({photos: {"fic-a": Array(13).fill(fakeJpeg(50))}})), /Photo invalide/);
  await assert.rejects(L.sealPassation(packet({photos: {"inconnu": [fakeJpeg(50)]}})), /Photo invalide/);
});
