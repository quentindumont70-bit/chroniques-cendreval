import test from "node:test";
import assert from "node:assert/strict";
import { projectGuestDay, setGuestCheck, guestProgress } from "../big-cthu-beta/tournee-guest-day.js";
const MON = "2026-12-14", TUE = "2026-12-15";
const sample = {date: MON, id:"OWNER_ID", n:"Patient fictif", h:"7h00",
  a:"Adresse fictive", etage:"2", acces:"Entrée fictive", soins:"NO_SOINS",
  trt:["NO_TRT"], tel:["NO_TEL"], dob:"NO_DOB", note:"NO_NOTE", photo:"NO_AUTO_PHOTO"};
const bin = "data:image/png;base64,iVBORw0KGgo=";
const opts = (overrides = {}) => ({rowsForDay: () => [sample], absentIdsForDay: () => [],
  overridesForDay: () => ({}), accessAsText: s => s, ...overrides});

test("appel uniquement au calendrier du jour, copie sans identifiant ni donnée clinique", () => {
  const seen = [];
  const out = projectGuestDay(MON,opts({ rowsForDay: day => (seen.push(day),[sample]),
    absentIdsForDay: day => (seen.push(day),[]),
    overridesForDay: day => (seen.push(day),{ OWNER_ID:"7h15" }) }));
  assert.deepEqual(seen,[MON,MON,MON]);
  assert.deepEqual(out,{version:1,date:MON,stops:[{key:"1",time:"7h15",name:"Patient fictif",address:"Adresse fictive",floor:"2"}]});
  assert.doesNotMatch(JSON.stringify(out), /OWNER_ID|NO_|Entrée/);
});
test("date impossible ou autre jour échouent sans livrer de paquet", () => {
  assert.throws(() => projectGuestDay("2026-02-31",opts()), /Jour invalide/);
  assert.throws(() => projectGuestDay(MON,opts({rowsForDay: () => [sample,{...sample,date:TUE}]})), /hors du jour/);
});
test("absent exclu sans lire ses détails, et ordre exact conservé", () => {
  const readPhotos = [];
  const other = { ...sample, id:"second", n:"Second fictif" };
  const out = projectGuestDay(MON, opts({rowsForDay: () => [other, { ...sample, id:"absent", n:"ABSENT_NEVER" }, sample],
    absentIdsForDay: () => ["absent"], ownerSelectedPhoto: id => void readPhotos.push(id)}));
  assert.deepEqual(out.stops.map(i => i.name), ["Second fictif","Patient fictif"]);
  assert.deepEqual(readPhotos,["second","OWNER_ID"]);
});
test("accès explicite et photo choisie ; les URL et SVG ne passent pas", () => {
  const out = projectGuestDay(MON, opts({includeAccess:true, ownerSelectedPhoto: () => bin}));
  assert.equal(out.stops[0].access,"Entrée fictive");
  assert.equal(out.stops[0].photo,bin);
  for (const value of ["https://example.invalid/photo.png","data:image/svg+xml;base64,AAAA"]) {
    assert.equal(projectGuestDay(MON,opts({ownerSelectedPhoto:()=>value})).stops[0].photo,undefined);
  }
});
test("cases réversibles, sans minuterie ni mutation du programme", () => {
  const snapshot = projectGuestDay(MON,opts());
  const before = JSON.stringify(snapshot);
  const checks = setGuestCheck(snapshot,["absent-key"],"1",true);
  assert.deepEqual(guestProgress(snapshot,checks),{checked:1,total:1});
  assert.deepEqual(guestProgress(snapshot,setGuestCheck(snapshot,checks,"1",false)),{checked:0,total:1});
  assert.throws(() => setGuestCheck(snapshot,checks,"2",true), /inconnu/);
  assert.equal(JSON.stringify(snapshot),before);
});
