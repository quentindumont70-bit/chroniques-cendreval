// Adversaire : mêmes commandes et mêmes règles que le joueur. Il hésite, il se trompe, il ne lit rien de caché.
import { UNITES } from '../data/roster.js';
import { carte } from './cartes.js';
import { DIFFICULTES, famille } from './regles.js';
import { alea, deployer, router, optionsOuvertes, herosDe, attrait } from './moteur.js';
const H = Math.hypot;
export function creerIA(camp, archetype = 'Rush', niveau = 'normal') { return { camp, archetype, niveau, attente: 1.2, heros: 6 }; }
export function penser(S, ia, dt) {
  if (S.fini) return; const D = DIFFICULTES[ia.niveau], K = S.camps[ia.camp]; ia.attente -= dt; ia.heros -= dt;
  if (ia.heros <= 0) { ia.heros = 9 + alea(S) * 6; const O = optionsOuvertes(S, ia.camp), h = herosDe(S, ia.camp); if (h && O.length && !(ia.archetype === 'Turtle' && S.t < 45)) { const b = O.map((o) => ({ o, v: pression(S, ia.camp, o).amis * 1.2 - pression(S, ia.camp, o).ennemis * 0.3 + attrait(S, ia.camp, o) * 1.5 + alea(S) * D.bruit })).sort((a, b) => b.v - a.v)[0]; if (h.garde || h.pv > h.pvM * 0.5) router(S, ia.camp, b.o.cle); } }
  if (ia.attente > 0) return; ia.attente = D.hesite[0] + alea(S) * (D.hesite[1] - D.hesite[0]);
  const T = carte(S.carteId).noeuds[carte(S.carteId).ix[ia.camp ? 'T1' : 'T0']], danger = S.unites.filter((u) => u.camp !== ia.camp && H(u.x - T.x, u.z - T.z) < 12).length;
  const seuil = danger ? 0 : ia.archetype === 'Rush' ? 3 : ia.archetype === 'Économique' ? 7.5 : 5.5; if (K.mana < seuil) return;
  let best = null; const O = optionsOuvertes(S, ia.camp).map((o) => ({ o, p: pression(S, ia.camp, o) }));
  K.main.forEach((idx, i) => {
    const d = UNITES[K.unites[idx].id]; if (d.cost > K.mana) return; const f = famille(d.role);
    for (const { o, p } of O) {
      let v = d.cost * 0.6 + (alea(S) - 0.5) * 2 * D.bruit + attrait(S, ia.camp, o);
      const auTotem = o.noeud === carte(S.carteId).ix[ia.camp ? 'T1' : 'T0'];
      if (danger) v += (auTotem ? 3 : -2) + p.pres * 1.4; else v += (auTotem ? 0 : 1.6) + p.libres * (d.spd > 26 ? 1.5 : 1);
      if (f === 'tank') v += p.tanks ? -0.8 : 2 + p.ennemis * 0.3; if (f === 'dps') v += p.tanks ? 1.8 : -0.2; if (d.splash) v += Math.min(4, p.ennemis) * 0.7;
      if (f === 'healer') v += p.amis >= 2 ? 2.2 - p.soins * 2 : -3; if (f === 'support') v += p.amis >= 2 ? 1.8 : -2.2;
      if (ia.archetype === 'Rush') v -= o.L * 0.05; if (ia.archetype === 'Turtle' && (f === 'tank' || f === 'healer')) v += 1;
      if (p.ennemis > p.amis * 2 + 3 && !danger) v -= 1.6; if (!best || v > best.v) best = { v, i, o };
    }
  });
  if (best && best.v > -1) deployer(S, ia.camp, best.i, best.o.cle);
}
function pression(S, camp, o) {
  const r = { amis: 0, ennemis: 0, tanks: 0, soins: 0, libres: 0, pres: 0 }, pts = o.pts;
  for (const u of S.unites) { let d = 99, k = 0; for (let i = 0; i < pts.length; i += 3) { const q = H(pts[i][0] - u.x, pts[i][1] - u.z); if (q < d) { d = q; k = i / pts.length; } } if (d > 3.4) continue; if (u.camp === camp) { r.amis++; if (u.role === 'tank' || u.heros) r.tanks++; if (u.role === 'healer') r.soins++; } else { r.ennemis++; if (k < 0.35) r.pres++; } }
  for (const p of pts) if (p[2] >= 0 && S.noeuds[p[2]].p !== camp) r.libres += 0.8; return r;
}
