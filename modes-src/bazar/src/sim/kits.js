// Les capacités, une fonction par emplacement. Renvoyer false = rien ne part ; 'garde' = part sans recharge.
import { direction, dist, enn, vivant, infliger, soigner, poser, tirer, zone, objet, pointSol, explosion, viser, oeil, blesserObjet, ev } from './moteur.js';
import { sol, degager } from './monde.js';
/** Capacités de déplacement, interdites au porteur d'une bannière. */
export const MOBILES = new Set(['grunda0', 'kessit0', 'vorga1', 'renn1', 'solenne2']);
const avant = (u) => [Math.sin(u.yaw), Math.cos(u.yaw)];
const course = (u, c) => { const f = c.av || 0, r = c.cote || 0; if (Math.hypot(f, r) < 0.2) return avant(u); const s = Math.sin(u.yaw), k = Math.cos(u.yaw), x = s * f - k * r, z = k * f + s * r, l = Math.hypot(x, z); return [x / l, z / l]; };
const pousser = (q, dx, dz, m) => { if (q.e.ancre) return; q.kx += dx * m * 5; q.kz += dz * m * 5; };
const allies = (S, u, r) => S.u.filter((q) => q.c === u.c && vivant(q) && dist(q, u) <= r);
const etourdir = (S, q, t) => { poser(q, 'etourdi', t); q.dash = null; ev(S, 'sonne', { u: q.id, x: q.x, y: q.y + q.h, z: q.z }); };
/** Allié visé ; à défaut le plus blessé de l'écran. */
const cibleAllie = (S, u, por) => { const v = viser(S, u, [u.x, oeil(u), u.z], direction(u.yaw, u.pit), por, 'allie', 0.7).u; return v; };
export const KITS = {
  grunda: [
    (S, u, k) => { const [dx, dz] = avant(u); u.dash = { dx, dz, v: 21, t: k.por / 21, mur: true, k: 'bouclier', pas(S, u, D) { for (const q of S.u) { if (!enn(q, u) || !vivant(q)) continue; const x = q.x - u.x, z = q.z - u.z, l = Math.hypot(x, z); if (l < 1.9 && Math.abs(q.y - u.y) < 1.8 && (x * dx + z * dz) / (l || 1) > 0.6) { infliger(S, u, q, k.deg); pousser(q, dx, dz, k.pousse); etourdir(S, q, k.etourdi); u.dash = null; ev(S, 'choc', { x: q.x, y: q.y + 1, z: q.z, u: u.id }); return; } } for (const m of S.o) if (m.c !== u.c && dist(m, u) < 1.6) { blesserObjet(S, u, m, k.deg * 2); u.dash = null; return; } } }; },
    (S, u, k) => { const [x, z] = pointSol(S, u, k.por); objet(S, u, 'mur', x, z, { l: k.l, h: k.h, pv: k.pv, t: k.duree, yaw: u.yaw }); },
    (S, u, k) => { poser(u, 'encaisse', k.duree, { v: k.reduc }); },
    (S, u, k) => { poser(u, 'immobile', k.tele); zone(S, u, 'seisme', u.x, u.z, k.r, k.tele + 0.1, { meche: k.tele, saute(S, s, z) { ev(S, 'boum', { x: z.x, y: z.y, z: z.z, r: z.r, q: 'seisme', c: u.c }); for (const q of S.u) if (enn(q, u) && vivant(q) && dist(q, z) < z.r && q.y < z.y + 2.8) { infliger(S, u, q, k.deg); etourdir(S, q, k.etourdi); } } }); },
  ],
  cassian: [
    (S, u, k) => { tirer(S, u, { v: k.vproj, por: k.por, p: { k: 'marque', t: 'cassian', touche(S, s, v) { if (v.u) { poser(v.u, 'serment', k.duree, { par: s.id, v: k.redir, r: k.r }); ev(S, 'marque', { u: v.u.id, q: 'serment' }); } } } }); },
    (S, u, k) => { zone(S, u, 'ligne', u.x, u.z, k.r, k.duree, { reduc: k.reduc }); },
    (S, u, k) => { poser(u, 'avance', k.duree, { pv: k.pv, pvm: k.pv, vit: k.vit }); },
    (S, u, k) => { poser(u, 'inebranlable', k.duree, { v: k.reduc, lent: k.lent }); poser(u, 'malus', k.duree, { v: k.malus }); },
  ],
  kessit: [
    (S, u, k) => { const [dx, dz] = avant(u); u.dash = { dx, dz, v: 16, t: k.por / 16, mur: true, k: 'charge', n: [], pas(S, u, D) { for (const q of S.u) { if (!enn(q, u) || !vivant(q) || D.n.includes(q.id)) continue; const x = q.x - u.x, z = q.z - u.z; if (Math.hypot(x, z) < 1.8 && Math.abs(q.y - u.y) < 2) { D.n.push(q.id); infliger(S, u, q, k.deg); const s = Math.sign(x * dz - z * dx) || 1; pousser(q, dx * 0.6 + dz * s * 0.6, dz * 0.6 - dx * s * 0.6, k.pousse); ev(S, 'choc', { x: q.x, y: q.y + 1, z: q.z, u: u.id }); } } }, fin(S, u, D) { if (!D.n.length) { poser(u, 'immobile', k.rate); ev(S, 'rate', { u: u.id }); } } }; },
    (S, u, k) => { poser(u, 'trace', k.duree); },
    (S, u, k) => { poser(u, 'encaisse', k.duree, { v: k.reduc }); },
    (S, u, k) => { const [x, z] = pointSol(S, u, k.por); zone(S, u, 'avalanche', x, z, k.r, k.duree, { dps: k.dps, lent: k.lent }); },
  ],
  vorga: [
    (S, u, k) => { const v = viser(S, u, [u.x, oeil(u), u.z], direction(u.yaw, u.pit), k.por, 'ennemi', 0.35); ev(S, 'trait', { u: u.id, x: v.x, y: v.y, z: v.z, type: 'chaine', c: u.c }); if (v.o) blesserObjet(S, u, v.o, k.deg); if (!v.u) return; const q = v.u; infliger(S, u, q, k.deg); if (!vivant(q)) return; const d = Math.max(0, dist(q, u) - 1.5), [ax, az] = [(u.x - q.x) / (dist(q, u) || 1), (u.z - q.z) / (dist(q, u) || 1)]; if (!q.e.ancre && d > 0.2) { q.dash = { dx: ax, dz: az, v: 20, t: d / 20, k: 'tire' }; } poser(q, 'etourdi', k.etourdi + d / 20); ev(S, 'sonne', { u: q.id, x: q.x, y: q.y + q.h, z: q.z }); },
    (S, u, k, c) => { const [dx, dz] = avant(u); u.dash = { dx, dz, v: 17, t: k.por / 17, k: 'bond', mur: false }; u.vy = 6.5; },
    (S, u, k) => { poser(u, 'fort', k.duree, { v: k.deg }); },
    (S, u, k) => { zone(S, u, 'chasse', u.x, u.z, k.r, k.duree, { deg: k.deg, vit: k.vit, degA: k.degA, vitA: k.vitA }); },
  ],
  isendra: [
    (S, u, k, c, t) => { const p = Math.min(1, t / k.charge), d = direction(u.yaw, u.pit), v = viser(S, u, [u.x, oeil(u), u.z], d, u.e.ancre ? 36 : k.por, 'ennemi', 0.16, true); ev(S, 'trait', { u: u.id, x: v.x, y: v.y, z: v.z, type: 'perce', c: u.c, f: p }); for (const q of v.l) infliger(S, u, q, k.deg * (0.25 + 0.75 * p * p), { tir: true }); if (v.o) blesserObjet(S, u, v.o, k.deg * p); },
    (S, u, k) => { if (u.e.ancre) { delete u.e.ancre; u.cd[1] = k.cd; return 'garde'; } poser(u, 'ancre', 999); return 'garde'; },
    (S, u, k) => { poser(u, 'invis', k.duree); },
    (S, u, k) => { const v = viser(S, u, [u.x, oeil(u), u.z], direction(u.yaw, u.pit), k.por, 'ennemi', 0.7).u; if (!v) return false; poser(v, 'jugement', k.duree, { par: u.id, v: k.deg }); ev(S, 'marque', { u: v.id, q: 'jugement' }); },
  ],
  renn: [
    (S, u, k) => { const v = viser(S, u, [u.x, oeil(u), u.z], direction(u.yaw, u.pit), k.por + 0.6, 'ennemi', 0.45).u; if (!v) return; const dos = Math.cos(Math.atan2(v.x - u.x, v.z - u.z) - v.yaw) > 0.707; ev(S, 'estoc', { u: u.id, dos, x: v.x, y: v.y + 1.1, z: v.z }); infliger(S, u, v, dos ? k.dos : k.face, { arme: true }); },
    (S, u, k, c) => { const [dx, dz] = course(u, c); u.dash = { dx, dz, v: 30, t: k.por / 30, k: 'bond', mur: true }; u.vy = Math.max(u.vy, 0); },
    (S, u, k) => { zone(S, u, 'fumee', u.x, u.z, k.r, k.duree); },
    (S, u, k) => { poser(u, 'debout', k.duree, { vit: k.vit, bond: k.bond }); poser(u, 'fort', k.duree, { v: k.deg }); u.cd[1] = 0; },
  ],
  wrenna: [
    (S, u, k) => { tirer(S, u, { v: k.v, g: k.grav, haut: 3.2, por: k.por * 1.6, p: { k: 'grenade', t: 'wrenna', r: k.r, deg: k.deg, bord: k.bord } }); },
    (S, u, k) => { const m = S.z.find((z) => z.k === 'mine' && z.par === u.id); if (m) { m.go = true; return 'garde'; } const [x, z] = pointSol(S, u, k.por); zone(S, u, 'mine', x, z, 0.5, k.duree, { deg: k.deg, R: k.r }); },
    null,
    (S, u, k) => { const [x, z] = pointSol(S, u, k.por); zone(S, u, 'ferraille', x, z, k.r, k.duree, { dps: k.dps }); },
  ],
  thraka: [
    (S, u, k) => { const [x, z] = pointSol(S, u, k.por); zone(S, u, 'charge', x, z, k.r, k.meche + 0.1, { meche: k.meche, saute(S, s, z) { explosion(S, s, z.x, z.y + 0.4, z.z, k.r, k.deg, k.bord); } }); },
    (S, u, k) => { S.o = S.o.filter((m) => !(m.k === 'tourelle' && m.par === u.id)); const [x, z] = pointSol(S, u, k.por); objet(S, u, 'tourelle', x, z, { pv: k.pv, t: k.duree, dps: k.dps, port: k.port, r: 0.45, h: 1.3 }); },
    null,
    (S, u, k) => { poser(u, 'barrage', k.duree); },
  ],
  aveline: [
    (S, u, k, c, t) => { const ok = t >= k.charge && t <= k.charge + k.fenetre, v = viser(S, u, [u.x, oeil(u), u.z], direction(u.yaw, u.pit), k.por, 'ennemi', ok ? 0.2 : 0.08); ev(S, 'trait', { u: u.id, x: v.x, y: v.y, z: v.z, type: ok ? 'serment' : 'carreau', c: u.c }); ev(S, ok ? 'pile' : 'manque', { u: u.id }); const d = ok ? k.deg : k.hors * Math.min(1, t / k.charge); if (v.u) infliger(S, u, v.u, d, { tir: true }); else if (v.o) blesserObjet(S, u, v.o, d); },
    (S, u, k) => { const v = viser(S, u, [u.x, oeil(u), u.z], direction(u.yaw, u.pit), k.por, 'ennemi', 0.5).u; if (!v) return false; poser(v, 'faille', k.duree, { par: u.id, v: k.bonus }); ev(S, 'marque', { u: v.id, q: 'faille' }); },
    null,
    (S, u, k) => { const [x, z] = pointSol(S, u, k.por); objet(S, u, 'banniere', x, z, { pv: k.pv, t: k.duree, aura: k.r, deg: k.deg, h: 2.6 }); },
  ],
  sylwen: [
    (S, u, k) => { tirer(S, u, { v: k.vproj, por: k.por, p: { k: 'ronce', t: 'sylwen', allie: true, touche(S, s, v) { if (v.u) { soigner(S, s, v.u, k.soin); poser(v.u, 'regen', k.duree, { par: s.id, v: k.hot / k.duree }); } } } }); },
    (S, u, k) => { const [x, z] = pointSol(S, u, k.por); zone(S, u, 'pluie', x, z, k.r, k.duree, { hps: k.hps }); },
    (S, u, k) => { const v = cibleAllie(S, u, k.por); if (!v) return false; poser(u, 'racines', k.duree, { avec: v.id }); poser(v, 'racine', k.duree, { v: k.reduc }); poser(v, 'regen', k.duree, { par: u.id, v: k.hps }); },
    (S, u, k) => { ev(S, 'eveil', { x: u.x, y: u.y, z: u.z, r: k.r }); for (const q of allies(S, u, k.r)) { soigner(S, u, q, k.soin); poser(q, 'eveil', k.duree, { v: k.reduc }); } },
  ],
  nyxara: [
    (S, u, k) => { tirer(S, u, { v: k.vproj, por: k.por, p: { k: 'lien', t: 'nyxara', allie: true, touche(S, s, v) { if (v.u) poser(s, 'lien', k.duree, { avec: v.u.id, v: k.part, mini: k.mini }); } } }); },
    (S, u, k) => { const [x, z] = pointSol(S, u, k.por); zone(S, u, 'necro', x, z, k.r, k.duree, { dps: k.dps }); },
    (S, u, k) => { poser(u, 'marche', k.duree, { v: k.reduc, vit: k.vit }); },
    (S, u, k) => { poser(u, 'registre', k.duree, { v: k.part }); },
  ],
  solenne: [
    (S, u, k) => { tirer(S, u, { v: k.vproj, por: k.por, p: { k: 'voile', t: 'solenne', allie: true, touche(S, s, v) { if (!v.u) return; const q = S.u.filter((w) => w.c === s.c && w !== v.u && vivant(w) && dist(w, v.u) < 16).sort((a, b) => (a === s) - (b === s) || dist(a, v.u) - dist(b, v.u))[0]; if (!q) return; poser(v.u, 'voile', k.duree, { avec: q.id, v: k.reduc }); poser(q, 'voile', k.duree, { avec: v.u.id, v: k.reduc }); } } }); },
    (S, u, k) => { const v = cibleAllie(S, u, k.por) || u; poser(v, 'bouclier', k.duree, { pv: k.pv, pvm: k.pv, v: 1 }); ev(S, 'soin', { u: v.id, de: u.id, n: 0, x: v.x, y: v.y, z: v.z }); },
    (S, u, k, c) => { const [dx, dz] = course(u, c), x0 = u.x, z0 = u.z; for (let i = 0; i < k.por / 0.4; i++) { u.x += dx * 0.4; u.z += dz * 0.4; const q = { x: u.x, z: u.z, y: u.y }; if (degager(S.M, q, u.r, u.h)) { u.x -= dx * 0.4; u.z -= dz * 0.4; break; } } u.y = Math.max(u.y, sol(S.M, u.x, u.z, u.y)); ev(S, 'saute', { u: u.id, x0, z0, x: u.x, z: u.z, y: u.y }); },
    (S, u, k) => { for (const q of S.u) if (q.c === u.c && vivant(q)) poser(q, 'toile', k.duree); },
  ],
};
