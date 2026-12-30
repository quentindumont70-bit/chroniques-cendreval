// Duels d'IA pour l'équilibrage. node outils/duels.mjs [parties] [carte|toutes] [miroir] [graine] [assaut|carte]
import { CARTES } from '../src/sim/cartes.js';
import * as M from '../src/sim/moteur.js';
import { creerIA, penser } from '../src/sim/ia.js';
import { UNITES } from '../src/data/roster.js';
import { OBJECTIF_DE } from '../src/sim/styles.js';
import { KITS } from '../src/sim/regles.js';
const [N = 40, quelle = 'toutes', miroir = '', G = 1, objectif = 'assaut'] = process.argv.slice(2), ids = Object.keys(UNITES), A = ['Rush', 'Économique', 'Turtle'];
let g = +G; const rnd = () => { g = (g + 0x6D2B79F5) | 0; let t = g; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const eq = () => { const t = []; while (t.length < 5) { const i = ids[rnd() * ids.length | 0]; if (!t.includes(i)) t.push(i); } return { unites: t.map((id) => ({ id, niv: 5, talents: [] })), heros: { id: Object.keys(KITS)[rnd() * Object.keys(KITS).length | 0], niv: 5 } }; };
const U = {}, Hh = {}, AR = {}, note = (T, k, v) => { (T[k] ||= [0, 0])[0] += v; T[k][1]++; };
for (const c of CARTES) {
  if (quelle !== 'toutes' && quelle !== c.id) continue; const w = [0, 0, 0], ts = []; let temps = 0, cap = 0;
  for (let k = 0; k < +N; k++) {
    const e0 = eq(), e = [e0, miroir === 'miroir' ? structuredClone(e0) : eq()], a0 = A[rnd() * 3 | 0], ar = [a0, miroir === 'miroir' ? a0 : A[rnd() * 3 | 0]];
    const S = M.creer({ carteId: c.id, graine: rnd() * 1e9 | 0, camps: e, objectif: objectif === 'carte' ? OBJECTIF_DE[c.id] : 'assaut' }), ia = [creerIA(0, ar[0]), creerIA(1, ar[1])];
    while (!S.fini) { penser(S, ia[k % 2], 1 / 60); penser(S, ia[1 - k % 2], 1 / 60); M.pas(S); }
    const f = S.fini; w[f.gagnant < 0 ? 2 : f.gagnant]++; ts.push(f.t); temps += f.par === 'temps'; cap += S.camps[0].stats.captures + S.camps[1].stats.captures;
    [0, 1].forEach((s) => { const v = f.gagnant === s ? 1 : f.gagnant < 0 ? 0.5 : 0; e[s].unites.forEach((u) => note(U, u.id, v)); note(Hh, e[s].heros.id, v); note(AR, ar[s], v); });
  }
  ts.sort((a, b) => a - b); console.log(c.id.padEnd(9), 'camp 0/1/nul', w.join('/'), '| durée p10/méd/p90', [0.1, 0.5, 0.9].map((q) => ts[N * q | 0] | 0).join('/'), '| au temps', temps, '| captures', (cap / N).toFixed(1));
}
const f = (o) => Object.entries(o).sort((a, b) => b[1][0] / b[1][1] - a[1][0] / a[1][1]).map(([k, [v, n]]) => k + ' ' + (100 * v / n | 0) + '%(' + n + ')').join('  ');
console.log(f(U)); console.log(f(Hh)); console.log(f(AR));
