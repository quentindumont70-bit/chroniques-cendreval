// Règles du combat sur la table : hexagones, initiative, d20. Aucun affichage ici, pour pouvoir simuler des milliers de combats.
// Structure inspirée du SRD 5.1 : action, action bonus, réaction, avantage. Les noms sont ceux d'Aethelgard.
export const R = 5, K = (q, r) => q + ',' + r, unK = k => k.split(',').map(Number);
export const DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
export const dist = (a, b) => (Math.abs(a.q - b.q) + Math.abs(a.r - b.r) + Math.abs(a.q + a.r - b.q - b.r)) / 2;
export const inside = (q, r) => Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)) <= R;
const at = k => { const [q, r] = unK(k); return { q, r }; };
export const PILLARS = [K(-2, -1), K(2, -3), K(3, 0), K(-3, 3)], FIRES = [K(0, -2), K(-1, 3)];

/* d : [nombre, faces, bonus]. cible : foe, ally, self, cell. aire : rayon autour de la case. */
export const AB = {
  fendre: { n: 'Fendre', t: 'action', c: 'foe', p: 1, hit: 6, d: [2, 6, 4], i: 'hache', x: 'Une hache, un orc, une idée simple.' },
  charge: { n: 'Charge', t: 'action', c: 'foe', p: 5, min: 2, hit: 6, d: [2, 6, 7], cd: 3, dash: 1, push: 1, i: 'charge', x: 'Fonce en ligne droite, frappe et repousse d’une case.' },
  provoque: { n: 'Provoquer', t: 'bonus', c: 'self', cd: 3, i: 'parole', x: 'Les ennemis à deux cases ne regardent plus que Grimjaw. Il encaisse mieux ce tour.' },
  marteau: { n: 'Marteau', t: 'action', c: 'foe', p: 1, hit: 6, d: [1, 10, 4], i: 'marteau', x: 'Il n’a jamais cassé. Eux, si.' },
  enclume: { n: 'Coup d’enclume', t: 'action', c: 'self', zone: 1, sv: 14, d: [2, 6, 3], stun: 1, cd: 3, i: 'enclume', x: 'Frappe le sol. Tous les ennemis au contact vacillent.' },
  repare: { n: 'Réparer', t: 'bonus', c: 'ally', p: 1, shield: 8, cd: 2, i: 'bouclier', x: 'Un allié au contact gagne 8 points d’armure.' },
  ronce: { n: 'Ronce', t: 'action', c: 'foe', p: 5, hit: 6, d: [1, 8, 3], slow: 2, i: 'feuille', x: 'À distance. La cible perd 2 cases de déplacement.' },
  racines: { n: 'Racines', t: 'action', c: 'cell', p: 5, zone: 1, sv: 14, d: [2, 6, 0], root: 1, cd: 3, i: 'racine', x: 'Une zone se referme : dégâts, et plus personne n’en sort ce tour.' },
  seve: { n: 'Sève lente', t: 'bonus', c: 'ally', p: 4, seve: [2, 8, 6], cd: 2, i: 'coeur', x: 'Un vrai rituel. Le soin arrive au début du prochain tour d’Elowen, jamais avant.' },
  onde: { n: 'Onde', t: 'action', c: 'foe', p: 4, hit: 6, d: [1, 8, 4], i: 'note', x: 'Une fréquence que les vivants n’aiment pas.' },
  drop: { n: 'Le drop', t: 'action', c: 'self', zone: 3, hype: 1, uses: 1, i: 'drop', x: 'Une fois par combat. Tous les alliés à trois cases ont l’avantage sur leur prochaine attaque.' },
  refrain: { n: 'Refrain', t: 'bonus', c: 'ally', p: 4, hype: 1, cd: 2, i: 'note', x: 'Un allié a l’avantage sur sa prochaine attaque.' },
  fleche: { n: 'Flèche', t: 'action', c: 'foe', p: 6, hit: 6, d: [1, 8, 3], i: 'fleche', x: 'Il a déjà compté le vent.' },
  corde: { n: 'Corde', t: 'action', c: 'foe', p: 4, min: 2, hit: 7, d: [1, 6, 3], pull: 3, cd: 2, i: 'corde', x: 'Ramène un ennemi jusqu’à trois cases vers lui.' },
  marque: { n: 'Repérer', t: 'bonus', c: 'foe', p: 6, mark: 1, cd: 2, i: 'oeil', x: 'La cible subit 1d6 de plus à chaque coup, un tour entier.' },
  lames: { n: 'Lames jumelles', t: 'action', c: 'foe', p: 1, hit: 7, d: [1, 6, 4], multi: 2, i: 'lames', x: 'Deux coups. Souvent le temps d’un seul.' },
  traverse: { n: 'Traverser', t: 'action', c: 'cell', p: 5, min: 2, dash: 2, hit: 7, d: [2, 6, 4], cd: 3, i: 'vent', x: 'File droit entre les ennemis et entaille chacun au passage.' },
  defile: { n: 'Se défiler', t: 'bonus', c: 'self', free: 1, mv: 2, cd: 2, i: 'ombre', x: 'Deux cases de plus, et personne ne la frappe quand elle part.' },
  trait: { n: 'Trait d’améthyste', t: 'action', c: 'foe', p: 5, hit: 6, d: [1, 10, 3], i: 'eclat', x: 'Précis, poli, désagréable.' },
  eclat: { n: 'Éclat du Conclave', t: 'action', c: 'cell', p: 5, zone: 1, sv: 14, d: [3, 6, 0], cd: 3, i: 'brise', x: 'Tout ce qu’on lui a appris, retourné d’un coup. Épargne ses alliés.' },
  rupture: { n: 'Rupture', t: 'bonus', c: 'foe', p: 5, rupt: 1, cd: 2, i: 'cadenas', x: 'Annule l’attaque préparée par la cible, ou lui donne le désavantage.' },
  // Blood & Iron
  gauche: { n: 'La gauche, puis la droite', t: 'action', c: 'foe', p: 1, hit: 8, d: [2, 6, 5], multi: 2, i: 'hache', x: '' },
  braises: { n: 'Pluie de braises', t: 'bonus', c: 'foe', p: 9, tele: 1, d: [2, 6, 3], cd: 2, phase: 2, i: 'feu', x: '' },
  masse: { n: 'Le Lent', t: 'action', c: 'foe', p: 2, tele: 1, d: [4, 8, 6], i: 'marteau', x: '' },
  coude: { n: 'Coup de coude', t: 'action', c: 'foe', p: 1, hit: 7, d: [2, 6, 8], push: 1, i: 'main', x: '' },
  arc: { n: 'Flèche tiède', t: 'action', c: 'foe', p: 6, hit: 7, d: [2, 6, 5], i: 'fleche', x: '' },
  couteau: { n: 'Couteau', t: 'action', c: 'foe', p: 1, hit: 6, d: [1, 8, 5], i: 'lames', x: '' },
  cor: { n: 'Le cor', t: 'bonus', c: 'ally', p: 5, hype: 1, cd: 2, i: 'note', x: '' },
};
export const HEROES = {
  grimjaw: { hp: 38, ac: 13, mv: 4, ini: 1, ab: ['fendre', 'charge', 'provoque'], rage: 1 }, halgrim: { hp: 34, ac: 17, mv: 3, ini: -1, ab: ['marteau', 'enclume', 'repare'] }, elowen: { hp: 26, ac: 13, mv: 4, ini: 1, ab: ['ronce', 'racines', 'seve'] }, sanchez: { hp: 27, ac: 14, mv: 5, ini: 2, ab: ['onde', 'drop', 'refrain'] },
  ranulf: { hp: 30, ac: 14, mv: 5, ini: 3, ab: ['fleche', 'corde', 'marque'] }, kestrel: { hp: 28, ac: 15, mv: 6, ini: 4, ab: ['lames', 'traverse', 'defile'] }, isolde: { hp: 25, ac: 13, mv: 4, ini: 1, ab: ['trait', 'eclat', 'rupture'] },
};
export const FOES = {
  bruska: { n: 'Bruska Deux-Haches', hp: 88, ac: 16, mv: 5, ini: 3, ab: ['gauche', 'braises'], boss: 1 }, vorgar: { n: 'Vorgar le Lent', hp: 60, ac: 15, mv: 3, ini: -5, ab: ['masse', 'coude'], big: 1 },
  hurga: { n: 'Hurga Main-Tiède', hp: 36, ac: 14, mv: 4, ini: 2, ab: ['arc', 'couteau'] }, tisk: { n: 'Tisk, le gamin au cor', hp: 30, ac: 15, mv: 5, ini: 1, ab: ['couteau', 'cor'] },
};
const START = { h: [[0, 4], [-2, 4], [2, 2], [-1, 5], [1, 4]], f: { bruska: [0, -3], vorgar: [-1, -2], hurga: [2, -5], tisk: [3, -4] } };

export class Battle {
  constructor({ hero, team = ['grimjaw', 'halgrim', 'elowen', 'sanchez'], edge = {}, rng = Math.random, on = async () => { } }) {
    this.rng = rng; this.on = on; this.edge = edge; this.round = 0; this.over = null; this.tele = []; this.units = [];
    [team[0], team[1], hero, team[2], team[3]].forEach((id, i) => this.add(id, 'h', HEROES[id], START.h[i])); for (const id in FOES) this.add(id, 'f', FOES[id], START.f[id]);
    if (edge.vorgar) this.u('vorgar').skip = 1; if (edge.gauche) this.gauche = 1; if (edge.ours) this.u('vorgar').tmp = 12; if (edge.chute) this.u(team[0]).hp -= 5;
    for (const u of this.units) u.init = this.d(20) + u.ini; if (edge.vue) for (const u of this.units) if (u.side === 'f') u.init += 4; if (edge.vite) for (const u of this.units) if (u.side === 'h') u.init += 5;
    this.order = [...this.units].sort((a, b) => b.init - a.init); this.i = -1;
  }
  add(id, side, s, [q, r]) { this.units.push({ id, side, name: s.n, ...s, max: s.hp, q, r, cd: {}, used: {}, tmp: 0, st: {}, down: false, phase: 1 }); }
  u(id) { return this.units.find(u => u.id === id); }
  d(n) { return 1 + Math.floor(this.rng() * n); }
  dice([n, f, b]) { let s = b; for (let i = 0; i < n; i++) s += this.d(f); return s; }
  foes(u) { return this.units.filter(x => x.side !== u.side && !x.down); }
  allies(u) { return this.units.filter(x => x.side === u.side); }
  who(q, r) { return this.units.find(u => !u.gone && u.q === q && u.r === r); }
  solid(q, r) { const k = K(q, r); return !inside(q, r) || PILLARS.includes(k) || FIRES.includes(k); }
  get cur() { return this.order[this.i]; }
  // cases atteignables : clé -> { c: coût, from }
  reach(u, budget = u.move) { const out = new Map([[K(u.q, u.r), { c: 0, from: null }]]); if (u.st.root) return out; let fr = [K(u.q, u.r)]; for (let c = 1; c <= budget; c++) { const nx = []; for (const k of fr) { const [q, r] = unK(k); for (const [a, b] of DIRS) { const n = K(q + a, r + b); if (out.has(n) || this.solid(q + a, r + b)) continue; const w = this.who(q + a, r + b); if (w && !(w.side === u.side && !w.down) && !w.down) continue; out.set(n, { c, from: k, occ: !!w }); nx.push(n); } } fr = nx; } return out; }
  path(reach, k) { const p = []; while (k) { p.unshift(k); k = reach.get(k)?.from; } return p; }
  los(a, b) { const n = dist(a, b); for (let i = 1; i < n; i++) { const t = i / n + 1e-6, q = a.q + (b.q - a.q) * t, r = a.r + (b.r - a.r) * t, s = -q - r; let x = Math.round(q), y = Math.round(r), z = Math.round(s); const dx = Math.abs(x - q), dy = Math.abs(y - r), dz = Math.abs(z - s); if (dx > dy && dx > dz) x = -y - z; else if (dy > dz) y = -x - z; if (PILLARS.includes(K(x, y))) return false; } return true; }
  line(a, b) { for (const [dq, dr] of DIRS) { const n = dist(a, b); if (a.q + dq * n === b.q && a.r + dr * n === b.r) return [dq, dr, n]; } return null; }
  flank(u, t, from = u) { if (dist(from, t) !== 1) return false; const q = 2 * t.q - from.q, r = 2 * t.r - from.r; const w = this.who(q, r); return !!w && !w.down && w.side === u.side && w !== u; }
  // avantage et désavantage, avec leurs raisons
  edgeOf(u, t, ab, from = u) { const A = [], D = []; if (u.st.hype) A.push('dans le rythme'); if (this.flank(u, t, from)) A.push('en tenaille'); if (t.st.stun) A.push('cible sonnée'); if (t.st.root) A.push('cible entravée'); if (ab.p > 1 && !ab.dash && this.foes(u).some(f => dist(f, from) === 1 && !f.st.stun)) D.push('ennemi au contact'); if (u.st.rupt) D.push('rupture'); if (t.st.guard) D.push('en garde'); return { v: Math.sign((A.length > 0) - (D.length > 0)), why: A.length && !D.length ? A : D.length && !A.length ? D : [] }; }
  ac(t, ab) { return t.ac + (this.gauche && ab === AB.gauche ? 2 : 0); }
  odds(u, t, ab, from) { if (!ab.hit) return ab.sv ? Math.max(.05, Math.min(.95, (ab.sv - 1 - this.save(t)) / 20)) : 1; const need = Math.max(2, Math.min(20, this.ac(t, ab) - ab.hit)), p = (21 - need) / 20, v = this.edgeOf(u, t, ab, from).v; return v > 0 ? 1 - (1 - p) ** 2 : v < 0 ? p * p : p; }
  save(t) { return t.big || t.boss ? 4 : 1; }
  can(u, id) { const a = AB[id]; if (u.down || u.st.stun) return false; if (a.phase && u.phase < a.phase) return false; return (a.t === 'action' ? u.act : u.bonus) > 0 && !(u.cd[id] > 0) && !(a.uses && u.used[id] >= a.uses); }
  zone(c, z) { const o = []; for (let q = -R; q <= R; q++) for (let r = -R; r <= R; r++) if (inside(q, r) && dist(c, { q, r }) <= z && !PILLARS.includes(K(q, r))) o.push(K(q, r)); return o; }
  // cases que l'on peut viser depuis `from`
  targets(u, id, from = u) { const a = AB[id], o = []; if (a.c === 'self') { const z = id === 'provoque' ? 2 : a.sv ? a.zone : 0; return z && !this.units.some(t => t.side !== u.side && !t.down && !t.gone && dist(from, t) <= z) ? [] : [K(from.q, from.r)]; } if (a.c === 'cell' && !a.dash) { for (const k of this.zone(from, a.p)) if (!FIRES.includes(k) && this.los(from, at(k))) o.push(k); return o; }
    if (a.dash === 2) { for (const [dq, dr] of DIRS) for (let n = 1; n <= a.p; n++) { const q = from.q + dq * n, r = from.r + dr * n; if (this.solid(q, r)) break; const w = this.who(q, r); if (n >= a.min && (!w || w === u)) o.push(K(q, r)); } return o; }
    for (const t of this.units) { if (t.gone || t.down) continue; const n = t === u && from !== u ? 0 : dist(from, t); if (a.c === 'foe' ? t.side === u.side : t.side !== u.side) continue; if (n > a.p || n < (a.min || 0)) continue; if (a.c === 'foe' && n > 1 && !this.los(from, t)) continue; if (a.c === 'foe' && u.st.taunt && a.t === 'action' && u.st.taunt !== t.id && !this.u(u.st.taunt).down) continue;
      if (a.dash === 1) { const l = this.line(from, t); if (!l || u.st.root) continue; let ok = true; for (let i = 1; i < l[2]; i++) { const q = from.q + l[0] * i, r = from.r + l[1] * i, w = this.who(q, r); if (this.solid(q, r) || (w && w !== u)) ok = false; } if (!ok) continue; } o.push(K(t.q, t.r)); } return o; }
  // une figurine relevée ne se redresse pas sur une autre
  settle(t) { if (!this.units.some(x => x !== t && !x.gone && x.q === t.q && x.r === t.r)) return; const free = this.zone(t, R * 2).map(at).filter(c => !this.solid(c.q, c.r) && !this.who(c.q, c.r)).sort((a, b) => dist(a, t) - dist(b, t))[0]; if (free) { t.q = free.q; t.r = free.r; } }
  fallen(u) { return this.units.filter(t => t.side === u.side && t.down && !t.gone && dist(t, u) === 1); }

  async hurt(t, n, src, why = '') { if (t.down) return; if (t.st.guard) n = Math.ceil(n * .6); const abs = Math.min(t.tmp, n); t.tmp -= abs; t.hp = Math.max(0, t.hp - (n - abs)); await this.on('hurt', { t, n, abs, src, why }); if (t.hp <= 0) { t.down = true; t.st = {}; this.tele = this.tele.filter(x => x.u !== t); if (t.side === 'f') t.gone = true; await this.on('down', { t, src }); this.check(); } else if (t.boss && t.phase === 1 && t.hp <= t.max / 2) { t.phase = 2; t.st = {}; await this.on('phase', { t }); } }
  check() { if (this.units.every(u => u.side !== 'f' || u.down)) this.over = 'h'; else if (this.units.every(u => u.side !== 'h' || u.down)) this.over = 'f'; }
  async shove(t, dq, dr, n) { for (let i = 0; i < n && !t.down; i++) { const q = t.q + dq, r = t.r + dr, k = K(q, r); if (FIRES.includes(k)) { await this.on('fire', { t, k }); await this.hurt(t, this.dice([1, 8, 3]), null, 'brasero'); return; } if (this.solid(q, r) || this.who(q, r)) return; t.q = q; t.r = r; await this.on('shove', { t }); } }
  toward(a, b) { let best = DIRS[0], bd = 99; for (const d of DIRS) { const n = Math.hypot((b.q - a.q) - d[0] * dist(a, b), (b.r - a.r) - d[1] * dist(a, b)); if (n < bd) { bd = n; best = d; } } return best; }
  async strike(u, t, ab, o = {}) { const e = this.edgeOf(u, t, ab), r = [this.d(20)]; if (e.v) r.push(this.d(20)); const nat = e.v > 0 ? Math.max(...r) : e.v < 0 ? Math.min(...r) : r[0], ac = this.ac(t, ab), tot = nat + ab.hit, crit = nat === 20, ok = crit || (nat > 1 && tot >= ac); let dmg = 0; if (ok) { dmg = this.dice(ab.d) + (crit ? this.dice([ab.d[0], ab.d[1], 0]) : 0); if (u.rage) dmg += Math.floor((1 - u.hp / u.max) * 6); if (t.st.mark) dmg += this.d(6); } u.st.hype = 0;
    await this.on('strike', { u, t, ab, nat, rolls: r, tot, ac, ok, crit, dmg, why: e.why, v: e.v, op: o.op }); if (ok) { await this.hurt(t, dmg, u); if (!t.down && ab.slow) t.st.slow = ab.slow; } return ok; }
  async move(u, k) { const rc = this.reach(u); const goal = rc.get(k); if (!goal || goal.occ) return false; const p = this.path(rc, k); for (let i = 1; i < p.length; i++) { const [q, r] = unK(p[i]); if (!u.st.free) for (const f of this.foes(u)) if (f.react > 0 && !f.st.stun && dist(f, u) === 1 && dist(f, { q, r }) > 1) { const m = f.ab.map(x => AB[x]).find(a => a.t === 'action' && a.p === 1 && a.hit); if (m) { f.react = 0; await this.on('react', { u: f, t: u }); await this.strike(f, u, m, { op: 1 }); if (u.down || this.over) return true; } } u.q = q; u.r = r; u.move--; await this.on('step', { u }); } return true; }
  async raise(u, t) { if (u.act <= 0) return; u.act--; t.down = false; t.hp = 10; t.st = {}; this.settle(t); await this.on('raise', { u, t }); }
  async use(u, id, k) {
    const a = AB[id], c = at(k), t = this.who(c.q, c.r); if (!this.can(u, id) || !this.targets(u, id).includes(k)) return false; if (a.t === 'action') u.act--; else u.bonus--; if (a.cd) u.cd[id] = a.cd; u.used[id] = (u.used[id] || 0) + 1; await this.on('use', { u, id, ab: a, k, t });
    if (a.tele) { const cells = id === 'masse' ? this.masse(u, c) : this.zone(c, 1); this.tele.push({ u, cells, d: a.d, n: a.n, id }); await this.on('tele', { u, cells, id }); return true; }
    if (a.dash === 1) { const [dq, dr, n] = this.line(u, t); for (let i = 1; i < n; i++) { u.q += dq; u.r += dr; await this.on('step', { u, fast: 1 }); } if (await this.strike(u, t, a) && !t.down) await this.shove(t, dq, dr, 1); return true; }
    if (a.dash === 2) { const [dq, dr, n] = this.line(u, c), hit = new Set(); for (let i = 1; i <= n; i++) { u.q += dq; u.r += dr; await this.on('step', { u, fast: 1 }); for (const [x, y] of [[0, 0], ...DIRS]) { const w = this.who(u.q + x, u.r + y); if (w && w.side !== u.side && !w.down && !hit.has(w) && hit.size < 3) { hit.add(w); await this.strike(u, w, a); } } } return true; }
    if (a.hit) { for (let i = 0; i < (a.multi || 1); i++) if (!t.down && !this.over) { const ok = await this.strike(u, t, a); if (ok && !t.down && a.push) { const d = this.toward(u, t); await this.shove(t, d[0], d[1], 1); } if (ok && !t.down && a.pull) { const d = this.toward(t, u); await this.shove(t, d[0], d[1], Math.min(a.pull, dist(t, u) - 1)); } } return true; }
    if (a.sv) { const list = this.foes(u).filter(f => dist(f, c) <= a.zone); for (const f of list) { const r = this.d(20) + this.save(f), ok = r >= a.sv, n = this.dice(a.d); await this.on('save', { t: f, r, dc: a.sv, ok }); await this.hurt(f, ok ? n >> 1 : n, u); if (!ok && !f.down) { if (a.stun) f.st.stun = 1; if (a.root) f.st.root = 1; await this.on('state', { t: f }); } if (this.over) break; } return true; }
    if (id === 'provoque') { u.st.guard = 1; for (const f of this.foes(u)) if (dist(f, u) <= 2) f.st.taunt = u.id; } if (a.shield) t.tmp = Math.max(t.tmp, a.shield); if (a.seve) u.pend = { t, d: a.seve }; if (a.mark) t.st.mark = 2; if (a.free) { u.st.free = 1; u.move += a.mv; }
    if (a.hype) for (const x of a.zone ? this.allies(u).filter(y => !y.down && dist(y, u) <= a.zone) : [t]) x.st.hype = 1; if (a.rupt) { const n = this.tele.length; this.tele = this.tele.filter(x => x.u !== t); if (n === this.tele.length) t.st.rupt = 1; await this.on('rupt', { u, t, broke: n !== this.tele.length }); } await this.on('state', { t: t || u }); return true;
  }
  masse(u, c) { const [dq, dr] = this.toward(u, c), i = DIRS.findIndex(d => d[0] === dq && d[1] === dr), o = new Set(); for (const j of [i, (i + 1) % 6, (i + 5) % 6]) { const d = DIRS[j]; o.add(K(u.q + d[0], u.r + d[1])); } o.add(K(u.q + dq * 2, u.r + dr * 2)); return [...o].filter(k => inside(...unK(k)) && !PILLARS.includes(k)); }
  // ouvre le tour du suivant ; rend l'unité ou null
  async next() {
    if (this.over) return null; const p = this.cur; if (p) { p.st.root = 0; p.st.slow = 0; p.st.taunt = null; p.st.free = 0; p.st.rupt = 0; if (p.st.mark) p.st.mark--; } let u; do { this.i++; if (this.i >= this.order.length || this.round === 0) { this.i = 0; this.round++; await this.on('round', { n: this.round }); } u = this.cur; } while (u.gone || (u.down && !this.over));
    u.st.guard = 0; const stun = u.st.stun; u.st.stun = 0; for (const k in u.cd) if (u.cd[k] > 0) u.cd[k]--; u.act = 1; u.bonus = 1; u.react = 1; u.move = Math.max(0, u.mv - (u.st.slow || 0)); if (stun) { u.act = 0; u.move = 0; } if (u.skip) { u.skip = 0; u.act = 0; u.bonus = 0; u.move = 0; u.lazy = 1; } else u.lazy = 0; await this.on('turn', { u, stun });
    if (u.pend) { const { t, d } = u.pend; u.pend = null; if (!t.gone) { const n = this.dice(d); if (t.down) { t.down = false; this.settle(t); } t.hp = Math.min(t.max, t.hp + n); await this.on('heal', { u, t, n }); } }
    for (const x of this.tele.filter(x => x.u === u)) { this.tele = this.tele.filter(y => y !== x); if (stun) { await this.on('fizzle', { u }); continue; } await this.on('boom', { u, x }); for (const t of this.units) if (!t.gone && !t.down && t !== u && x.cells.includes(K(t.q, t.r)) && !(x.id === 'braises' && t.boss)) await this.hurt(t, this.dice(x.d), u, x.n); if (this.over) return null; }
    return u;
  }
  // --- instinct : chacun joue selon son caractère
  danger(k, u) { let v = 0; for (const x of this.tele) if (x.u !== u && x.cells.includes(k)) v += 16; return v; }
  score(u, id, k, from) { const a = AB[id], c = at(k), avg = a.d ? a.d[0] * (a.d[1] + 1) / 2 + a.d[2] : 0; const val = (t, n, p) => p * Math.min(n, t.hp + t.tmp + 2) + (n * p >= t.hp ? 9 : 0) + (1 - t.hp / t.max) * 3 + (t.id === 'tisk' || t.id === 'hurga' ? 1.5 : 0);
    if (a.tele) { const cells = id === 'masse' ? this.masse(from === u ? u : { ...u, ...from }, c) : this.zone(c, 1); let s = 0; for (const t of this.units) if (!t.gone && !t.down && t !== u && cells.includes(K(t.q, t.r))) s += t.side === u.side ? -9 : id === 'masse' ? 11 : 6; return s; }
    if (a.sv) { let s = 0; for (const f of this.foes(u)) if (dist(f, c) <= a.zone) s += val(f, avg, .75) + (a.stun || a.root ? 3 : 0); return s - (a.cd ? 6 : 0); }
    if (a.dash === 2) { const l = this.line(from, c); if (!l) return 0; const h = new Set(); for (let i = 1; i <= l[2]; i++) for (const f of this.foes(u)) if (dist(f, { q: from.q + l[0] * i, r: from.r + l[1] * i }) <= 1) h.add(f); return [...h].slice(0, 3).reduce((s, f) => s + val(f, avg, .6), 0) - 5 - this.danger(k, u); }
    if (a.hit) { const t = this.who(c.q, c.r); let s = val(t, avg * (a.multi || 1), this.odds(u, t, a, from)); if (a.cd) s += 1; if (a.pull && dist(from, t) > 2 && t.ab.includes('arc')) s += 3; return s; }
    if (id === 'drop') { const n = this.allies(u).filter(x => !x.down && x !== u && dist(x, from) <= 3 && !x.st.hype).length; return n >= 3 ? 14 : 0; } return 0; }
  async ai(u) {
    if (u.act <= 0 && u.bonus <= 0 && u.move <= 0) return; const pre = u.ab.find(x => AB[x].t === 'bonus'); if (pre && ['defile', 'marque', 'provoque'].includes(pre)) await this.aiBonus(u, pre); if (this.over || u.down) return;
    const rc = this.reach(u), ranged = u.ab.some(x => AB[x].p > 2 && AB[x].hit && !AB[x].dash), brave = u.id === 'grimjaw' || u.boss; let best = { s: -1e9 };
    for (const [k, v] of rc) { if (v.occ) continue; const from = at(k), stay = v.c === 0; let base = -this.danger(k, u) - v.c * .05; if (!stay && !brave && !u.st.free) { const p = this.path(rc, k).map(at); for (const f of this.foes(u)) if (f.react && f.ab.some(x => AB[x].p === 1) && p.some((c, i) => i && dist(f, p[i - 1]) === 1 && dist(f, c) > 1)) base -= 4; } const adj = this.foes(u).filter(f => dist(f, from) === 1).length; if (ranged) base -= adj * 2.5; const near = Math.min(...this.foes(u).map(f => dist(f, from))); base -= (ranged ? Math.max(0, near - 4) : near) * .8; if (u.hp < u.max * .3 && !brave) base -= adj * 2;
      if (u.act > 0) { for (const t of this.units) if (t.side === u.side && t.down && !t.gone && dist(t, from) === 1) if (base + 10 > best.s) best = { s: base + 10, k, raise: t }; for (const id of u.ab) { if (AB[id].t !== 'action' || !this.can(u, id)) continue; const old = [u.q, u.r]; u.q = from.q; u.r = from.r; for (const tk of this.targets(u, id)) { const s = base + this.score(u, id, tk, u) + this.rng() * .6; if (s > best.s) best = { s, k, id, tk }; }[u.q, u.r] = old; } } if (base > best.s) best = { s: base, k }; }
    if (best.k && best.k !== K(u.q, u.r)) await this.move(u, best.k); if (u.down || this.over) return; if (best.raise) await this.raise(u, best.raise); else if (best.id) await this.use(u, best.id, best.tk); if (u.down || this.over) return;
    for (const id of u.ab) if (AB[id].t === 'bonus') await this.aiBonus(u, id);
  }
  async aiBonus(u, id) { if (!this.can(u, id)) return; const T = this.targets(u, id).map(k => { const c = at(k); return [k, this.who(c.q, c.r)]; }); let k = null; const best = (f, min = 0) => { let b = min; for (const [q, t] of T) { const s = f(t); if (s > b) { b = s; k = q; } } };
    if (id === 'provoque') { if (this.foes(u).some(f => dist(f, u) <= 2) && u.hp > u.max * .35) k = T[0][0]; } else if (id === 'defile') { if (this.foes(u).some(f => dist(f, u) === 1) || this.foes(u).every(f => dist(f, u) > u.move + 1)) k = T[0][0]; } else if (id === 'seve') best(t => t.max - t.hp, 9); else if (id === 'repare') best(t => t.tmp ? 0 : (t === u ? 1 : 2) + (1 - t.hp / t.max) * 5); else if (id === 'refrain' || id === 'cor') best(t => t === u || t.st.hype ? 0 : 1 + (t.boss ? 2 : 0) + (t.rage ? 1 : 0)); else if (id === 'marque') best(t => t.st.mark ? 0 : 1 + t.hp / 40); else if (id === 'rupture') best(t => this.tele.some(x => x.u === t) ? 9 : t.boss ? 2 : 1); else if (id === 'braises') best(t => this.score(u, id, K(t.q, t.r), u)); if (k) await this.use(u, id, k); }
}
