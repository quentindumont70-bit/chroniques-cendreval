// Passation Tournée: one-day projection only. Never pass the owner vault or a
// patient record to the guest UI. The relay must authenticate before release;
// this module neither creates a link nor writes storage/network state.
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const PHOTO = /^data:image\/(?:png|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/;
const text = (value, limit) => typeof value === "string" ? value.trim().slice(0, limit) : "";

function validDay(day) {
  if (typeof day !== "string" || !DAY.test(day)) return false;
  const time = Date.parse(day + "T00:00:00Z");
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === day;
}

export function projectGuestDay(day, {
  rowsForDay, absentIdsForDay, overridesForDay, accessAsText,
  ownerSelectedPhoto, includeAccess = false
}) {
  if (!validDay(day)) throw new TypeError("Jour invalide");
  const rows = rowsForDay(day);
  const absentIds = absentIdsForDay(day);
  const overrides = overridesForDay(day);
  if (!Array.isArray(rows) || rows.length > 100 || !Array.isArray(absentIds)
    || !overrides || typeof overrides !== "object" || Array.isArray(overrides)) {
    throw new TypeError("Planning indisponible");
  }
  const absent = new Set(absentIds), seen = new Set(), stops = [];
  let photoBudget = 6_000_000;
  for (const row of rows) {
    if (!row || row.date !== day || typeof row.id !== "string" || !row.id) {
      throw new TypeError("Passage hors du jour sélectionné");
    }
    if (absent.has(row.id)) continue;
    if (seen.has(row.id)) throw new TypeError("Passage en double");
    seen.add(row.id);
    const name = text(row.n, 180);
    if (!name) throw new TypeError("Passage sans nom");
    const slot = Object.hasOwn(overrides, row.id) ? overrides[row.id] : row.h;
    const stop = {
      key: String(stops.length + 1), time: text(slot, 40), name,
      address: text(row.a, 260), floor: text(row.etage, 80)
    };
    if (includeAccess === true) stop.access = text(accessAsText(row.acces), 800);
    const selected = ownerSelectedPhoto?.(row.id);
    if (typeof selected === "string" && selected.length <= 1_000_000
      && selected.length <= photoBudget && PHOTO.test(selected)) {
      stop.photo = selected;
      photoBudget -= selected.length;
    }
    stops.push(stop);
  }
  return {version: 1, date: day, stops};
}

export function setGuestCheck(snapshot, checks, key, checked) {
  const valid = new Set(snapshot.stops.map(stop => stop.key));
  if (typeof key !== "string" || !valid.has(key) || typeof checked !== "boolean") {
    throw new TypeError("Passage invité inconnu");
  }
  const next = new Set(Array.isArray(checks) ? checks.filter(id => valid.has(id)) : []);
  if (checked) next.add(key);
  else next.delete(key);
  return [...valid].filter(id => next.has(id));
}

export function guestProgress(snapshot, checks) {
  const selected = new Set(Array.isArray(checks) ? checks : []);
  return {
    checked: snapshot.stops.filter(stop => selected.has(stop.key)).length,
    total: snapshot.stops.length
  };
}
