// Photos des fiches gardées sur l'appareil : chiffrées, isolées par patient, plafonnées. Données fictives.
import test from "node:test";
import assert from "node:assert/strict";
import * as S from "../big-cthu-beta/tournee-photo-store.js";

const B = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
const jpeg = n => "data:image/jpeg;base64," + Array.from(crypto.getRandomValues(new Uint8Array(n)), b => B[b & 63]).join("");
const newKey = () => crypto.subtle.generateKey({name: "AES-GCM", length: 256}, false, ["encrypt", "decrypt"]);

test("aller-retour : la photo revient identique, rangée par ancienneté", async () => {
  const backend = S.memoryBackend(), key = await newKey();
  let t = 1000;
  const now = () => t++;
  const a = jpeg(300), b = jpeg(400);
  await S.addLocalPhoto(backend, key, "fic-a", a, {now});
  await S.addLocalPhoto(backend, key, "fic-a", b, {now});
  const list = await S.listLocalPhotos(backend, key, "fic-a");
  assert.deepEqual(list.map(x => x.url), [a, b]);
  assert(list.every(x => typeof x.id === "string" && x.id.length > 3));
});

test("chiffrée : rien de lisible dans le stockage, et une autre clé ne lit rien", async () => {
  const backend = S.memoryBackend(), key = await newKey(), other = await newKey();
  const photo = jpeg(500);
  await S.addLocalPhoto(backend, key, "fic-a", photo);
  const [stored] = await backend.keys("fic-a\u0000");
  const raw = JSON.stringify(await backend.get(stored));
  assert(!raw.includes(photo.slice(30, 80)) && !raw.includes("data:image"));
  assert.deepEqual(await S.listLocalPhotos(backend, other, "fic-a"), []);
  assert.equal((await S.listLocalPhotos(backend, key, "fic-a")).length, 1);
});

test("isolée par patient, suppression d'une seule photo", async () => {
  const backend = S.memoryBackend(), key = await newKey();
  const id1 = await S.addLocalPhoto(backend, key, "fic-a", jpeg(200));
  await S.addLocalPhoto(backend, key, "fic-a", jpeg(210));
  await S.addLocalPhoto(backend, key, "fic-c", jpeg(220));
  assert.equal((await S.listLocalPhotos(backend, key, "fic-c")).length, 1);
  await S.removeLocalPhoto(backend, "fic-a", id1);
  assert.equal((await S.listLocalPhotos(backend, key, "fic-a")).length, 1);
  assert.equal((await S.listLocalPhotos(backend, key, "fic-c")).length, 1);
});

test("une photo ne peut pas être déplacée vers un autre patient (données liées à la fiche)", async () => {
  const backend = S.memoryBackend(), key = await newKey();
  await S.addLocalPhoto(backend, key, "fic-a", jpeg(300));
  const [k] = await backend.keys("fic-a\u0000");
  const record = await backend.get(k);
  await backend.put("fic-c\u0000" + k.split("\u0000")[1], record);
  assert.deepEqual(await S.listLocalPhotos(backend, key, "fic-c"), []);
});

test("limites : 12 par patient, JPEG seulement, taille bornée, identifiant valide", async () => {
  const backend = S.memoryBackend(), key = await newKey();
  for (let i = 0; i < 12; i++) await S.addLocalPhoto(backend, key, "fic-a", jpeg(100));
  await assert.rejects(S.addLocalPhoto(backend, key, "fic-a", jpeg(100)), RangeError);
  await assert.rejects(S.addLocalPhoto(backend, key, "fic-c", "data:image/png;base64,AAAA"), /JPEG/);
  await assert.rejects(S.addLocalPhoto(backend, key, "fic-c", "data:image/jpeg;base64," + "A".repeat(S.MAX_PHOTO_CHARS)), /JPEG/);
  await assert.rejects(S.addLocalPhoto(backend, key, "", jpeg(100)), /Patient/);
  await assert.rejects(S.addLocalPhoto(backend, key, "a\u0000b", jpeg(100)), /Patient/);
});
