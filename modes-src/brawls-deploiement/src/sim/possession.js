// Contrôle direct d'une figurine : inertie, élan engagé, esquive selon le poids, garde, parade, riposte, interruption.
// Aucune règle d'équipe ni de progression ici.
import { DT, R } from './regles.js';
import { POIDS, SENS, styleDe } from './styles.js';
import { carte, enBrume, altitude } from './cartes.js';
const H = Math.hypot, borne = (v, a, b) => (v < a ? a : v > b ? b : v), TOUR = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export function creerPossession({ ev, unite, vivant, impact, frapperTotem, boostAtk, proches, viser, bouger, vitesse, porteeDe, competence, suivreGeste, capMarche, totemDe, tourner }) {
  const payer = (u, n) => { u.end = Math.max(0, u.end - n); u.souffle = SENS.souffle; };
  /** Déplacement avec inertie. (mx, mz) direction voulue, f fraction de la vitesse. */
  function glisser(S, C, u, W, mx, mz, f) {
    const m = H(mx, mz), v = m > 0.05 ? vitesse(S, u) * W.v * f * Math.min(1, m) : 0, tx = m > 0.05 ? mx / m * v : 0, tz = m > 0.05 ? mz / m * v : 0;
    const dx = tx - u.vx, dz = tz - u.vz, d = H(dx, dz), a = (v > 0.1 ? W.acc : W.frein) * DT; if (d <= a) { u.vx = tx; u.vz = tz; } else { u.vx += dx / d * a; u.vz += dz / d * a; }
    const s = H(u.vx, u.vz); if (s > 0.02) { const x = u.x, z = u.z; bouger(S, C, u, u.vx / s, u.vz / s, s); if (H(u.x - x, u.z - z) < s * DT * 0.2) u.vx = u.vz = 0; }
  }
  const stop = (u) => { u.vx = u.vz = 0; };

  function lancer(S, u, cmd) {
    const st = styleDe(u), t = visee(S, u, cmd, 3.1); stop(u);
    if (t && t.ouvert > 0) { // riposte : un geste à part, garanti, invulnérable
      u.etat = 'riposte'; u.te = 0.62; u.parti = false; u.cibleR = t.n; tourner(u, t.x, t.z, 1); payer(u, 6); ev(S, 'elan', { u: u.n, g: 'estoc', t: 0.62, i: 0.36 }); return true;
    }
    if (u.end < 3) { ev(S, 'epuise', { u: u.n }); return false; }
    let n = u.comboT > 0 ? (u.combo + 1) % st.c.length : 0; if (st.titube) { S.graine = (Math.imul(S.graine, 1664525) + 1013904223) | 0; n = (S.graine >>> 9) % st.c.length; } // Flo : on ne sait jamais où part le coup suivant [doc]
    const c = st.c[n], t2 = visee(S, u, cmd, c.p + c.av + 0.8), k = u.hate > 0 ? 0.8 : 1; u.combo = n; if (t2) tourner(u, t2.x, t2.z, 1);
    payer(u, SENS.coutCoup * borne(c.t / 0.8, 0.6, 1.3)); u.etat = 'coup'; u.te = u.tT = c.t * k / (1 + R.horizon * (u.horizon || 0)); u.tImp = u.te * (1 - c.i); u.parti = false; u.elan = 0; u.ax = Math.sin(u.dir); u.az = Math.cos(u.dir);
    ev(S, 'elan', { u: u.n, g: c.g, t: u.tT, i: c.i, n }); return true;
  }
  /** Verrou d'abord, sinon ce qui est devant ; jamais un demi-tour surprise en contrôle libre. */
  function visee(S, u, cmd, r) {
    const st = u.dist ? 99 : r, v = cmd.verrou && unite(S, cmd.verrou); if (vivant(v) && v.camp !== u.camp) return H(v.x - u.x, v.z - u.z) < Math.max(st, 9) ? v : null;
    if (u.dist) return viser(S, u, porteeDe(carte(S.carteId), u) + 1.4, cmd.auto ? -1 : 0.55, !cmd.auto); return viser(S, u, r, cmd.auto ? -1 : 0.1, !cmd.auto);
  }
  function contact(S, C, u, cmd) {
    const c = styleDe(u).c[u.combo], d = u.atk * boostAtk(S, u) * c.d * (u.heros ? 1 : 0.85); let n = 0; const T = totemDe(C, 1 - u.camp);
    if (c.tir) {
      const t = visee(S, u, cmd, c.p), lt = H(T.x - u.x, T.z - u.z), nb = c.n || 1;
      if (!t && lt < c.p + 2.2) { frapperTotem(S, u, d); return; }
      for (let i = 0; i < nb; i++) { const e = nb > 1 ? (i - 0.5) * 0.36 : 0, a = u.dir + e, x = t && !e ? t.x : u.x + Math.sin(a) * (t ? H(t.x - u.x, t.z - u.z) : c.p), z = t && !e ? t.z : u.z + Math.cos(a) * (t ? H(t.x - u.x, t.z - u.z) : c.p); S.tirs.push({ n: S.suivant++, de: u.n, camp: u.camp, x: u.x, z: u.z, y: 1.3, vers: t && !e ? t.n : 0, vx: x, vz: z, d, v: c.tir, r: c.r || 0, id: u.id, k: c.k, plein: c.r ? 1 : 0, main: 1 }); }
      ev(S, 'tir', { u: u.n, id: u.id, x: u.x, z: u.z }); return;
    }
    const L = proches(S, u, c.p + 0.35).map((o) => ({ o, q: H(o.x - u.x, o.z - u.z) })).filter(({ o, q }) => ((o.x - u.x) * u.ax + (o.z - u.z) * u.az) / (q || 1) >= c.a || q < 0.7).sort((a, b) => (b.o.n === cmd.verrou) - (a.o.n === cmd.verrou) || a.q - b.q);
    for (const { o } of L) { impact(S, u, o, d * (n ? 0.6 : 1), { k: c.k, dx: u.ax, dz: u.az, main: 1 }); n++; }
    if (c.g === 'sol') ev(S, 'seisme', { x: u.x, z: u.z, r: c.p, petit: 1 });
    if (!n && H(T.x - u.x, T.z - u.z) < c.p + 1.5) { frapperTotem(S, u, d); n++; } if (!n) ev(S, 'vide', { u: u.n });
  }
  /** Sous le pouce : la ligne se suit seule, le joueur choisit la bifurcation, la cible, la garde, l'esquive et les capacités. */
  function guider(S, C, u, cmd) {
    const p = u.dist ? porteeDe(C, u) - 0.3 : styleDe(u).c[0].p - 0.35, v = cmd.verrou && unite(S, cmd.verrou), c = vivant(v) && v.camp !== u.camp && H(v.x - u.x, v.z - u.z) < 8 ? v : viser(S, u, u.dist ? porteeDe(C, u) : cmd.tenir ? 2.8 : 4.4, -1);
    const o = { mx: 0, mz: 0, frappe: false, dir: u.dir, f: 0.9 };
    if (c) { const d = H(c.x - u.x, c.z - u.z) || 1; o.dir = Math.atan2(c.x - u.x, c.z - u.z); if (d > p) { o.mx = (c.x - u.x) / d; o.mz = (c.z - u.z) / d; } else if (!cmd.garde && u.end > 26) o.frappe = true; return o; }
    const T = totemDe(C, 1 - u.camp), dT = H(T.x - u.x, T.z - u.z); if (dT < Math.max(3.4, u.dist ? u.portee + 1.7 : 0) && !S.obj?.scelle) { o.dir = Math.atan2(T.x - u.x, T.z - u.z); if (!cmd.garde && u.end > 26) o.frappe = true; return o; }
    if (cmd.tenir) return o; const g = capMarche(S, C, u); if (g) { o.mx = g[0]; o.mz = g[1]; o.dir = Math.atan2(g[0], g[1]); } return o;
  }

  /** cmd = { mx, mz (repère monde), dir, frappe, garde, pare, esquive, course, q, e, r, verrou, auto, tenir } */
  return function manuel(S, C, u, cmd) {
    const st = styleDe(u), W = POIDS[st.poids]; u.vx ||= 0; u.vz ||= 0; u.autoM = !!cmd.auto; u.vise = cmd.verrou || 0;
    for (const k of ['pare', 'comboT', 'souffle', 'appuis', 'immB', 'tFrappe', 'tEsquive', 'horizonT', 'respire']) if (u[k] > 0) u[k] = Math.max(0, u[k] - DT);
    if (cmd.frappe) u.tFrappe = SENS.tampon; if (cmd.esquive) { u.tEsquive = SENS.tampon; u.eDir = H(cmd.mx, cmd.mz) > 0.1 ? [cmd.mx, cmd.mz] : null; }
    if (!(u.horizonT > 0)) u.horizon = 0; u.esq = 0; u.court = false;
    if (u.id === 'kestrel_leader' && S.tick % 10 === 0) { // Horizon Sans Fin : chaque changement de voie accélère son bras [doc, intensité calée]
      let b = 1e9, r = -1; for (const q of C.routes) for (const p of q.pts) { const d = H(p[0] - u.x, p[1] - u.z); if (d < b) { b = d; r = q.i; } } if (b < 1.6) { if (u.voie !== undefined && u.voie !== r) { u.horizon = Math.min(R.horizonMax, (u.horizon || 0) + 1); u.horizonT = 9; ev(S, 'horizon', { u: u.n, x: u.x, z: u.z, n: u.horizon }); } u.voie = r; }
    }
    if (!(u.souffle > 0) && !u.enGarde) u.end = Math.min(R.endurance, u.end + R.enduranceRegen * 1.35 * DT);
    const libreDe = () => { u.etat = 'libre'; u.te = 0; };
    if (u.etat === 'bronche') { u.te -= DT; stop(u); if (u.te <= 0) libreDe(); return; }
    if (u.etat === 'geste') { stop(u); u.enGarde = false; suivreGeste(S, C, u); return; }
    if (u.etat === 'riposte') { u.te -= DT; u.esq = 1; const t = unite(S, u.cibleR); if (vivant(t)) { tourner(u, t.x, t.z, 0.6); const d = H(t.x - u.x, t.z - u.z); if (d > 1.35 && !u.parti) bouger(S, C, u, (t.x - u.x) / d, (t.z - u.z) / d, 9); if (!u.parti && u.te <= 0.4) { u.parti = true; impact(S, u, t, u.atk * boostAtk(S, u) * 1.5, { k: 3, riposte: 1, dx: Math.sin(u.dir), dz: Math.cos(u.dir), main: 1 }); } } if (u.te <= 0) { libreDe(); u.comboT = 0; } return; }
    if (u.etat === 'esquive') {
      const el0 = W.duree - u.te; u.te -= DT; const el = W.duree - u.te, s = (x) => { x = borne(x, 0, 1); return x * x * (3 - 2 * x); }, pas = (s(el / W.duree) - s(el0 / W.duree)) * W.dist; bouger(S, C, u, u.ex, u.ez, pas / DT); // départ et arrivée ralentis [doc]
      if (el >= W.monte && el <= W.monte + W.inv) u.esq = 1; if (u.te <= 0) { libreDe(); u.vx = u.ex * 0.8; u.vz = u.ez * 0.8; } return;
    }
    if (u.etat === 'coup') {
      const c = st.c[u.combo], av0 = u.elan, el = 1 - u.te / u.tT; u.te -= DT;
      if (!u.parti && c.av) { const v = borne((el / c.i) ** 1.6, 0, 1) * c.av; u.elan = v; const face = proches(S, u, 1.25).some((o) => ((o.x - u.x) * u.ax + (o.z - u.z) * u.az) > 0.5); if (!face && v > av0) bouger(S, C, u, u.ax, u.az, (v - av0) / DT); } // l'élan suit la direction prise au clic et s'arrête au contact [doc]
      if (!u.parti && u.te <= u.tImp) { u.parti = true; contact(S, C, u, cmd); }
      if (u.te > 0 && !(u.parti && (u.tEsquive > 0 || (cmd.pare && u.te < u.tT * 0.35)))) { if (u.parti && H(cmd.mx, cmd.mz) > 0.1) glisser(S, C, u, W, cmd.mx, cmd.mz, 0.3); return; } libreDe(); u.comboT = 0.55;
    }
    // --- libre ---
    if (cmd.pare && u.end > 4) { u.pare = R.parade; ev(S, 'leveGarde', { u: u.n }); }
    u.enGarde = !!cmd.garde && u.end > 0; if (u.enGarde) { u.end = Math.max(0, u.end - SENS.gardeParSeconde * DT); }
    if (u.tEsquive > 0 && u.end >= W.cout * 0.6 && !(u.plante > 0)) {
      u.tEsquive = 0; const e = u.eDir, m = e ? H(e[0], e[1]) : 0; u.ex = m ? e[0] / m : -Math.sin(u.dir); u.ez = m ? e[1] / m : -Math.cos(u.dir); payer(u, W.cout); u.etat = 'esquive'; u.te = W.duree; u.enGarde = false; u.pare = 0; stop(u); u.comboT = 0;
      const lat = u.ex * Math.cos(u.dir) - u.ez * Math.sin(u.dir), av = u.ex * Math.sin(u.dir) + u.ez * Math.cos(u.dir); ev(S, 'roulade', { u: u.n, x: u.x, z: u.z, g: W.geste, lat, av, d: W.duree }); return;
    }
    for (const t of ['q', 'e', 'r']) if (cmd[t]) { if (competence(S, u, t)) { stop(u); return; } ev(S, 'refus', { u: u.n, t }); }
    const g = cmd.auto ? guider(S, C, u, cmd) : null; let mx = cmd.mx, mz = cmd.mz, f = 1; if (g) { mx = g.mx; mz = g.mz; f = g.f; if (g.frappe) u.tFrappe = SENS.tampon; }
    if (u.appuis > 0 || u.plante > 0) { mx = mz = 0; stop(u); }
    const but = g ? g.dir : cmd.dir; if (but !== undefined) u.dir += TOUR(but - u.dir) * (st.poids === 'lourd' ? 0.2 : 0.32);
    if (cmd.course && !u.enGarde && u.end > 2 && H(mx, mz) > 0.3) { f *= SENS.course; u.end = Math.max(0, u.end - SENS.coutCourse * DT); u.souffle = Math.max(u.souffle || 0, 0.2); u.court = true; }
    if (u.enGarde) f *= 0.46; else if (H(mx, mz) > 0.1 && (mx * Math.sin(u.dir) + mz * Math.cos(u.dir)) / H(mx, mz) < -0.35) f *= 0.74; // reculer coûte de la vitesse
    if (u.id === 'sevan_mythic' && (enBrume(C, u.x, u.z) || altitude(C, u.x, u.z) > 0.3)) f *= 1.2; // Pas Sûr [doc]
    glisser(S, C, u, W, mx, mz, f);
    if (u.tFrappe > 0 && !u.enGarde) { u.tFrappe = 0; lancer(S, u, cmd); }
  };
}
/** Carrefour suivant sur la ligne du héros et routes possibles, pour le guidage tactile. */
export function bifurcation(S, C, u) {
  if (!u?.pts?.length) return null; for (let i = u.pi; i < u.pts.length; i++) {
    const n = u.pts[i][2]; if (n < 0 || C.noeuds[n].type === 'totem') continue; const N = C.noeuds[n], O = C.options[u.camp][n].filter((o) => !(i > 0 && u.dernierN === n && false)); if (O.length < 2) continue; if (H(N.x - u.x, N.z - u.z) > 14) return null;
    const p = u.pts[Math.min(i + 3, u.pts.length - 1)], act = O.reduce((a, o) => { const q = o.pts[Math.min(2, o.pts.length - 1)], d = H(q[0] - p[0], q[1] - p[1]); return !a || d < a.d ? { o, d } : a; }, null).o; return { i, n, options: O, actuelle: act.cle };
  } return null;
}
export function bifurquer(S, C, u, cle) { const b = bifurcation(S, C, u), o = b?.options.find((x) => x.cle === cle); if (!o) return false; u.pts = [...u.pts.slice(0, b.i + 1), ...o.pts]; return true; }
