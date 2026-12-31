// Règles du jeu, sans navigateur. `Monde` avance d'un pas, reçoit des commandes et publie des événements.
import { VENUS as K, BOSS, POINTS_REFLETS, COMPLIMENTS } from './donnees.js';

const { hypot, atan2, cos, sin, min, max, abs, PI } = Math;
const borne = (x, a, b) => max(a, min(b, x));
const ecart = (a, b) => abs(atan2(sin(a - b), cos(a - b)));
export const dedans = (f, x, z, r = 0) => {
  const dx = x - f.x, dz = z - f.z, d = hypot(dx, dz);
  if (f.genre === 'disque') return d < f.r + r;
  if (f.genre === 'anneau') return d < f.r + r;
  if (f.genre === 'cone') return d < f.r + r && (d < r + 0.3 || ecart(atan2(dz, dx), f.a) < f.ouv + r / max(d, 0.5) * 0.5);
  const u = dx * cos(f.a) + dz * sin(f.a), v = -dx * sin(f.a) + dz * cos(f.a); return u > -r && u < f.l + r && abs(v) < f.e / 2 + r; // bande
};

export class Monde {
  constructor({ boss = null, hx = 8.6, hz = 4.3, x = 0, z = 0, face = 0, marche = false, dureté = 1, graine = 7, obstacles = [] } = {}) {
    Object.assign(this, { hx, hz, marche, durete: dureté, obstacles }); this.graine = graine; this.t = 0; this.ev = []; this.zones = []; this.fini = null; this.gele = 0;
    this.v = { x, z, face, pv: K.pv, vx: 0, vz: 0, coup: null, combo: 0, comboT: 0, file: false, esq: 0, esqCd: 0, esqA: 0, garde: false, gardeT: 9, reserve: 0, resp: 0, compte: 0, respSil: 0, respCd: 0, refuse: 0, refuseCd: 0, reste: 0, charge: 0, lent: 0, malus: 0, pousse: null, r: K.rayon };
    this.b = null; this.reflets = [];
    if (boss) { const D = BOSS[boss]; this.D = D; this.b = { type: boss, x: 4, z: 0, face: PI, pv: D.pv, max: D.pv, r: D.rayon, acte: null, cd: 1.6, n: 0, sonne: 0, ouvert: 0, vient: false }; Object.assign(this, { cycle: boss === 'reflet' ? 3 : 0, mensonge: 0, rythme: 0, silence: 99, compT: 6, invite: null, nInv: 0, encore: 3, bascule: false }); }
  }
  alea() { this.graine = (this.graine * 16807) % 2147483647; return this.graine / 2147483647; }
  dit(t, o = {}) { this.ev.push({ t, ...o }); }
  relever() { const e = this.ev; this.ev = []; return e; }
  /** Barre montrée au joueur : seule celle du Jamais-Assez ment. */
  get barre() { const b = this.b; return b ? borne(b.pv / b.max + (b.type === 'jamais' && b.pv > 0 ? this.mensonge : 0), 0, 1) : 0; }
  cibles() { return this.b && !this.fini ? [this.b, ...this.reflets] : []; }

  pas(dt, c = {}) {
    if (this.fini) { this.t += dt; return; }
    this.t += dt; this.joueur(dt, c); if (this.b) { this.ennemi(dt, c); this.majZones(dt); }
  }

  // ---------- Vénus ----------
  joueur(dt, c) {
    const v = this.v; for (const k of ['esqCd', 'respCd', 'refuseCd', 'refuse', 'lent', 'malus', 'comboT', 'reste']) { const avant = v[k]; v[k] = max(0, v[k] - dt); if (avant > 0 && v[k] === 0) { if (k === 'reste') this.dit('resteFin'); if (k === 'malus') this.dit('malusFin'); } }
    if (v.resp > 0) { v.resp -= dt; v.respSil += dt; if (v.resp <= 0 || v.respSil > K.respiration.silence) this.finRespiration(); }
    let mx = c.dx || 0, mz = c.dz || 0; const m = hypot(mx, mz); if (m > 1) { mx /= m; mz /= m; }
    const bouge = m > 0.12;
    if (c.respire && !v.respCd && !(v.resp > 0)) { v.resp = K.respiration.duree; v.compte = 0; v.respSil = -1.2; v.respCd = K.respiration.recharge; this.dit('respire'); }
    if (c.refuse && !v.refuseCd) { const avait = v.malus > 0 || v.lent > 0; v.refuse = K.refuse.duree; v.refuseCd = K.refuse.recharge; v.malus = v.lent = 0; v.pousse = null; this.dit('refuse', { avait }); }
    if (c.reste && !(v.reste > 0) && (v.charge >= K.reste.charge || !this.b)) { v.reste = this.b ? K.reste.duree : Infinity; v.charge = 0; v.lent = 0; v.pousse = null; v.coup = null; this.dit('reste'); }
    if (!this.b && v.reste > 0 && bouge && !c.reste) { v.reste = 0; this.dit('resteFin'); }
    if (c.esquive && !v.esqCd && !(v.reste > 0) && !v.pousse) { v.esq = K.esquive.duree; v.esqCd = K.esquive.recharge; v.esqA = bouge ? atan2(mz, mx) : v.face; v.coup = null; v.file = false; this.dit('esquive'); }
    const g = !!c.garde && !(v.esq > 0) && !v.coup; if (g && !v.garde) v.gardeT = 0; else v.gardeT += dt; if (g !== v.garde) this.dit(g ? 'garde' : 'gardeFin'); v.garde = g;
    if (c.attaque) v.file = true;
    if (v.file && !v.coup && !(v.esq > 0) && !v.garde) this.lancer(mx, mz, bouge);
    let vit = (this.marche ? K.marche : K.vitesse) * (v.garde ? 0.35 : v.coup ? 0.35 : 1) * (v.lent > 0 ? 0.45 : 1); if (v.reste > 0) vit = 0;
    let vx = mx * vit, vz = mz * vit;
    if (v.esq > 0) { v.esq -= dt; const q = this.marche ? 0.62 : 1; vx = cos(v.esqA) * K.esquive.vitesse * q; vz = sin(v.esqA) * K.esquive.vitesse * q; v.face = v.esqA; }
    else if (v.pousse) { v.pousse.t -= dt; vx = v.pousse.x; vz = v.pousse.z; if (v.pousse.t <= 0) v.pousse = null; }
    else if (bouge && !v.coup && !(v.reste > 0)) { const a = atan2(mz, mx), d = atan2(sin(a - v.face), cos(a - v.face)); v.face += d * min(1, dt * 14); }
    if (v.coup) { const q = v.coup; q.t += dt; if (q.elan > 0 && q.t < q.def.impact) { vx += cos(v.face) * q.elan; vz += sin(v.face) * q.elan; } if (!q.fait && q.t >= q.def.impact) { q.fait = true; this.toucher(q); } if (q.t >= q.def.fin) { v.coup = null; v.comboT = 0.55; } }
    v.vx = vx; v.vz = vz; v.x = borne(v.x + vx * dt, -this.hx, this.hx); v.z = borne(v.z + vz * dt, -this.hz, this.hz);
    for (const o of [...this.obstacles, ...(this.b ? [this.b] : [])]) { const dx = v.x - o.x, dz = v.z - o.z, d = hypot(dx, dz) || 0.01, r = o.r + v.r; if (d < r) { v.x = o.x + dx / d * r; v.z = o.z + dz / d * r; } }
  }
  lancer(mx, mz, bouge) {
    const v = this.v; v.file = false; v.combo = v.comboT > 0 ? (v.combo + 1) % 3 : 0; const def = { ...K.coups[v.combo] }; if (v.reste > 0) { def.portee = K.reste.portee; }
    let but = null, bd = 9e9; for (const u of this.cibles()) { const dx = u.x - v.x, dz = u.z - v.z, d = hypot(dx, dz) - u.r, a = bouge ? ecart(atan2(dz, dx), atan2(mz, mx)) : 0; const n = d + a * 1.6; if (d < (v.reste > 0 ? 6 : 4.4) && n < bd) { bd = n; but = u; } }
    let elan = 0; if (but) { v.face = atan2(but.z - v.z, but.x - v.x); const d = hypot(but.x - v.x, but.z - v.z) - but.r; if (!(v.reste > 0)) elan = borne((d - 1.7) / def.impact, 0, 13); } else if (bouge) v.face = atan2(mz, mx);
    v.coup = { n: v.combo, t: 0, def, elan, fait: false }; this.dit('geste', { n: v.combo, reste: v.reste > 0 });
  }
  toucher(q) {
    const v = this.v, f = { genre: 'cone', x: v.x, z: v.z, r: q.def.portee, a: v.face, ouv: q.def.ouv }; let n = 0;
    for (const u of this.cibles()) if (dedans(f, u.x, u.z, u.r)) { this.infliger(u, q.def.d, q.n === 2); n++; }
    if (n) { if (v.resp > 0) { v.compte = min(K.respiration.max, v.compte + 1); v.respSil = 0; v.resp = max(v.resp, 0.01); this.dit('compte', { n: v.compte }); } } else this.dit('vide', { n: q.n });
  }
  infliger(u, d, fort) {
    const v = this.v; let m = 1; if (v.resp > 0) m += v.compte * K.respiration.parCoup; if (v.reste > 0) m *= 1 + K.reste.bonus; if (v.malus > 0) m *= 1 - BOSS.beaute.malus;
    if (u === this.b && u.ouvert > 0) m *= 1 + BOSS.reflet.ouvertureBonus;
    let x = d * m; if (v.reserve > 1) { x += v.reserve; this.dit('miroir', { v: v.reserve, u }); v.reserve = 0; }
    v.charge = min(K.reste.charge, v.charge + (v.reste > 0 ? 0 : x * 0.1));
    if (u !== this.b) { u.recu += x; u.pv = max(1, u.pv - x); this.dit('coup', { u, v: x, fort }); if (!u.coupe && u.recu >= BOSS.reflet.barreReflet * BOSS.reflet.interruption) this.interrompre(u); return; }
    u.pv -= x; this.dit('coup', { u, v: x, fort, ouvert: u.ouvert > 0 });
    if (u.type === 'jamais') { this.silence = 0; this.mensonge += this.D.mensonge + x / u.max; }
    if (!this.bascule && u.pv < u.max * 0.55) { this.bascule = true; this.dit('bascule'); }
    if (u.pv <= 0) this.ceder();
  }
  ceder() { this.b.pv = 0; this.b.acte = null; this.zones = []; this.reflets = []; this.invite = null; this.fini = 'cede'; this.v.coup = null; this.v.garde = false; this.dit('cede'); }
  finRespiration() { const v = this.v; if (v.resp > 0 || v.compte) this.dit('respireFin'); v.resp = 0; v.compte = 0; }
  /** `src` : 'coup' (parable) ou 'rayon' (continu). Renvoie vrai si Vénus a été touchée. */
  blesser(d, src = 'coup', o = {}) {
    const v = this.v; if (this.fini) return false; if (v.esq > K.esquive.duree - K.esquive.intouchable) { if (src === 'coup') this.dit('evite'); return false; }
    if (v.garde) { if (src === 'coup' && v.gardeT < K.garde.parade) { v.charge = min(100, v.charge + 12); if (this.b) { this.b.sonne = max(this.b.sonne, 1); if (this.b.acte) this.b.acte.annule = true; } this.dit('parade'); return false; } d *= 1 - K.garde.reduit; }
    d *= this.durete; v.pv -= d; v.reserve = min(K.miroir.max, v.reserve + d * K.miroir.part); v.charge = min(100, v.charge + d * 0.18); if (src === 'coup' && v.resp > 0 && !v.garde) this.finRespiration();
    if (src === 'coup') this.dit('blesse', { v: d, garde: v.garde, ...o }); if (v.pv <= 0) { v.pv = 0; this.fini = 'chute'; this.zones = []; this.dit('chute'); } return !v.garde;
  }
  /** Effets qui retiennent ou déplacent : « Je Refuse » et « Je Reste » y échappent. */
  retenir(f) { const v = this.v; if (v.refuse > 0 || v.reste > 0) { this.dit('immunise'); return false; } f(v); return true; }

  // ---------- La Voix du Doute ----------
  zone(forme, annonce, d, o = {}) { const z = { forme, annonce, d, t: 0, fait: false, ...o }; this.zones.push(z); this.dit('zone', { z }); return z; }
  majZones(dt) {
    const v = this.v;
    for (const z of this.zones) {
      z.t += dt; if (z.suit && z.t < z.annonce - z.suit) { z.forme.x += (v.x - z.forme.x) * min(1, dt * 7); z.forme.z += (v.z - z.forme.z) * min(1, dt * 7); }
      if (!z.fait && z.t >= z.annonce) { z.fait = true; this.dit('impact', { z }); if (z.acte?.annule) continue; const touche = dedans(z.forme, v.x, v.z, v.r * 0.6); if (touche) { const ok = z.d ? this.blesser(z.d, 'coup', { fort: z.d > 24 }) : v.esq <= 0 && !v.garde; if (ok && !this.fini) z.effet?.(v); } }
    }
    this.zones = this.zones.filter((z) => z.t < z.annonce + 0.35);
  }
  ennemi(dt, c) {
    const b = this.b, v = this.v, D = this.D, dx = v.x - b.x, dz = v.z - b.z, d = hypot(dx, dz), a = atan2(dz, dx);
    b.ouvert = max(0, b.ouvert - dt); b.sonne = max(0, b.sonne - dt); this[b.type](dt, c, d, a); if (this.fini) return;
    b.vient = false; if (b.sonne > 0) return;
    if (b.acte) { const q = b.acte; q.t += dt; if (q.pas) q.pas(dt, q); if (q.t >= q.fin || q.annule) { b.acte = null; b.cd = D.repos[0] + this.alea() * (D.repos[1] - D.repos[0]); } return; }
    if (b.ouvert > 0) return; b.face += atan2(sin(a - b.face), cos(a - b.face)) * min(1, dt * 6); b.cd -= dt;
    if (b.type === 'reflet' && this.reflets.length) { const e = hypot(b.x, b.z); if (e > 0.2) { b.vient = true; b.x -= (b.x / e) * D.vitesse * dt; b.z -= (b.z / e) * D.vitesse * dt; } } // [CANON] la vraie forme se tient au centre
    else if (d > 2.9) { b.vient = true; b.x += cos(a) * D.vitesse * dt; b.z += sin(a) * D.vitesse * dt; } b.x = borne(b.x, -this.hx, this.hx); b.z = borne(b.z, -this.hz, this.hz);
    if (b.cd <= 0) { b.n++; this['frappe_' + b.type](d, a); }
  }
  acte(nom, impact, fin, o = {}) { this.b.acte = { nom, t: 0, impact, fin, ...o }; this.dit('acte', { nom }); return this.b.acte; }

  // Pièce 1. Trois reflets canalisent ; il faut les interrompre à moins de 4 s d'intervalle.
  reflet(dt) {
    const D = this.D, b = this.b, v = this.v;
    if (!this.reflets.length) { this.cycle -= dt; if (this.cycle <= 0) { this.reflets = POINTS_REFLETS.map(([x, z], i) => ({ i, x, z, r: 0.5, reflet: true, pv: D.barreReflet, max: D.barreReflet, recu: 0, canal: 0, coupe: 0, force: 0 })); this.dit('reflets'); } return; }
    for (const r of this.reflets) {
      if (r.coupe > 0) { r.coupe -= dt; r.force = 0; if (r.coupe <= 0) { r.coupe = 0; r.recu = 0; r.canal = 0; r.pv = r.max; this.dit('reprend', { u: r }); } continue; }
      r.canal += dt; r.force = min(1, r.canal / D.montee); if (r.canal > 0.8) this.blesser((D.rayonMin + (D.rayonMax - D.rayonMin) * r.force) * dt, 'rayon'); if (this.fini) return;
    }
  }
  interrompre(r) {
    r.coupe = this.D.fenetre; r.force = 0; this.dit('interrompt', { u: r, n: this.reflets.filter((q) => q.coupe > 0).length });
    if (this.reflets.every((q) => q.coupe > 0)) { this.reflets = []; this.cycle = this.D.cycle; this.b.ouvert = this.D.ouverture; this.b.acte = null; this.zones = []; this.dit('ouverture'); }
  }
  frappe_reflet(d, a) {
    const b = this.b, v = this.v; b.face = a;
    if (d < 4 && b.n % 3) { const q = this.acte('griffe', 0.75, 1.15); this.zone({ genre: 'cone', x: b.x, z: b.z, r: 3.7, a, ouv: 0.7 }, 0.75, 26, { acte: q }); }
    else { const q = this.acte('eclats', 0.95, 1.4); for (const k of [-0.34, 0, 0.34]) this.zone({ genre: 'bande', x: b.x, z: b.z, a: a + k, l: 13, e: 1 }, 0.95, 20, { acte: q }); }
  }

  // Pièce 2. La barre ment. Seul compte le rythme : jamais plus de 3 s sans toucher.
  jamais(dt) {
    const D = this.D, b = this.b; this.silence += dt;
    if (this.silence > D.silence) { if (this.rythme > 2) this.dit('rythmePerdu'); this.rythme = 0; return; }
    const avant = this.rythme; this.rythme += dt; if ((avant | 0) !== (this.rythme | 0)) this.dit('rythme', { n: this.rythme | 0 });
    if (this.rythme >= D.rythme) { this.rythme = 0; this.mensonge = 0; b.pv -= b.max * D.cede; b.sonne = 2.2; b.acte = null; this.zones = []; this.dit('cedeCoup'); if (!this.bascule) { this.bascule = true; this.dit('bascule'); } if (b.pv <= 0) this.ceder(); }
  }
  frappe_jamais(d, a) {
    const b = this.b, v = this.v; b.face = a;
    if (b.n % 4 === 0) { const q = this.acte('repousse', 1, 1.5); this.zone({ genre: 'anneau', x: b.x, z: b.z, r: 5.2 }, 1, 0, { acte: q, controle: true, effet: () => this.retenir((w) => { const e = atan2(w.z - b.z, w.x - b.x); w.pousse = { x: cos(e) * 15, z: sin(e) * 15, t: 0.3 }; w.coup = null; this.dit('pousse'); }) }); }
    else if (b.n % 4 === 2) { const q = this.acte('regle', 0.85, 1.3); this.zone({ genre: 'bande', x: b.x, z: b.z, a, l: 9, e: 2.1 }, 0.85, 28, { acte: q }); }
    else { const n = this.encore; this.encore = min(6, n + 1); let k = 0; const q = this.acte('encore', 0.7, 0.55 * n + 0.6, { pas: (dt, q) => { if (k < n && q.t >= k * 0.55) { k++; this.zone({ genre: 'disque', x: v.x + v.vx * 0.22, z: v.z + v.vz * 0.22, r: 1.45 }, 0.72, 17, { acte: q }); if (k > 1) this.dit('encore', { k, n }); } } }); }
  }

  // Pièce 3. Les compliments sont des cadeaux empoisonnés. Ne pas répondre ne coûte rien.
  beaute(dt, c) {
    const D = this.D, v = this.v, i = this.invite;
    if (i) { i.t += dt; if (c.action && i.t > 0.25) { v.pv = min(K.pv, v.pv + D.cadeau); this.invite = null; this.compT = D.compliment - i.t; this.dit('accepte'); if (this.retenir((w) => { w.malus = D.malusDuree; })) this.dit('malus'); } else if (i.t >= D.invite) { this.invite = null; this.compT = D.compliment - D.invite; this.dit('ignore'); } }
    else { this.compT -= dt; if (this.compT <= 0) { const [t, r] = COMPLIMENTS[this.nInv++ % COMPLIMENTS.length]; this.invite = { t: 0, texte: t, reponse: r }; this.dit('compliment', { texte: t, reponse: r }); } }
  }
  frappe_beaute(d, a) {
    const b = this.b, v = this.v; b.face = a; const k = b.n % 3;
    if (k === 1) { const q = this.acte('projecteur', 1.7, 2.1); this.zone({ genre: 'disque', x: v.x, z: v.z, r: 2 }, 1.7, 20, { acte: q, suit: 0.55, lumiere: true, effet: () => this.retenir((w) => { w.lent = 2; this.dit('retenue'); }) }); }
    else if (k === 2) { const q = this.acte('bouquets', 0.9, 1.35); for (let i = -2; i <= 2; i++) this.zone({ genre: 'bande', x: b.x, z: b.z, a: a + i * 0.3, l: 12, e: 0.85 }, 0.9, 19, { acte: q }); }
    else { const l = min(9, d + 2.5), q = this.acte('reverence', 0.8, 1.2, { pas: (dt, q) => { if (q.t >= 0.8 && q.t < 0.95) { b.x = borne(b.x + cos(q.a) * (q.l / 0.15) * dt, -this.hx, this.hx); b.z = borne(b.z + sin(q.a) * (q.l / 0.15) * dt, -this.hz, this.hz); } }, a, l: max(1, d - 1.2) }); this.zone({ genre: 'bande', x: b.x, z: b.z, a, l, e: 1.7 }, 0.8, 25, { acte: q }); }
  }
}

/** Pilote automatique : sert aux tests et au réglage, jamais proposé au joueur. */
export function robot(M, s = {}) {
  const v = M.v, b = M.b, c = { dx: 0, dz: 0 }; if (!b || M.fini) return c; s.t = (s.t || 0) + 1;
  const menace = M.zones.find((z) => !z.fait && z.annonce - z.t < 0.17 && dedans(z.forme, v.x, v.z, 0.4)); if (menace && !s.passif) { if (!v.esqCd) { c.esquive = true; const f = menace.forme, a = f.genre === 'bande' || f.genre === 'cone' ? f.a + PI / 2 : atan2(v.z - f.z, v.x - f.x) || 1; c.dx = cos(a); c.dz = sin(a); return c; } c.garde = true; return c; }
  let but = b; if (M.reflets.length && !s.fixe) { const L = M.reflets.filter((r) => !r.coupe); L.sort((p, q) => hypot(p.x - v.x, p.z - v.z) - hypot(q.x - v.x, q.z - v.z)); but = L[0] || b; } if (s.fixe && M.reflets.length) but = M.reflets[0];
  const dx = but.x - v.x, dz = but.z - v.z, d = hypot(dx, dz); if (d > 2.4) { c.dx = dx / d; c.dz = dz / d; } if (d < 3.6 && !v.file) c.attaque = true;
  if (!v.respCd && d < 3) c.respire = true; if (v.charge >= 100 && but === b && d < 3) c.reste = true; if (v.malus > 0 && !v.refuseCd) c.refuse = true; if (s.accepte && M.invite) c.action = true; return c;
}
