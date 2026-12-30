// Compte, équipe, récompenses, sauvegarde. Pur : aucun accès direct au navigateur (le stockage est injecté).
import { UNITES, HEROS, RANGS, TEINTES } from '../data/roster.js';
import { KITS, PALIERS, TALENTS, DIFFICULTES, R, famille, niveauDepuisXp } from './regles.js';
import { CARTES } from './cartes.js';
export const CLE = 'outbinched-brawls-v1';
export const PRIX_TEINTE = 150; // [doc] Recalibrage_Economique.md
const depart = ['gorlok', 'kevin', 'fizzwick', 'maribel', 'marrow'];
export function neuf() {
  return { v: 1, eclats: 60, or: 0, xp: 0, unites: Object.fromEntries(Object.values(UNITES).filter((u) => u.starter).map((u) => [u.id, { xp: 0, tal: [null, null] }])), heros: { sevan_leader: { xp: 0 } }, equipe: [...depart], chef: 'sevan_leader', teintes: {}, victoires: {}, carnet: [], parties: 0, series: {}, reglages: { son: 0.7, musique: 0.5, secousse: 1, texte: 1, qualite: 'auto' }, vus: {}, combat: null, butin: null };
}
export const niveau = (P, id) => niveauDepuisXp((P.unites[id] || P.heros[id] || { xp: 0 }).xp);
export const rang = (P) => { let i = 0; RANGS.seuils.forEach((s, k) => { if (P.xp >= s) i = k; }); return { i, nom: RANGS.noms[i], bas: RANGS.seuils[i], haut: RANGS.seuils[i + 1] ?? null }; };
export function equipeDe(P) { return { unites: P.equipe.map((id) => ({ id, niv: niveau(P, id), talents: P.unites[id].tal.filter((t, i) => t && niveau(P, id) >= PALIERS[i]) })), heros: { id: P.chef, niv: niveau(P, P.chef) } }; }
/** L'adversaire a exactement le même niveau moyen et le même nombre de talents que toi : progresser ouvre des choix, jamais un mur. */
export function equipeAdverse(P, race, hasard) {
  const moi = equipeDe(P), moy = Math.max(1, Math.round(moi.unites.reduce((a, u) => a + u.niv, 0) / moi.unites.length)), nt = moi.unites.reduce((a, u) => a + u.talents.length, 0);
  const tous = Object.values(UNITES), pris = [], prends = (f) => { const L = tous.filter((u) => !pris.includes(u.id) && f(u)); if (L.length) pris.push(L[hasard() * L.length | 0].id); };
  prends((u) => u.race === race); prends((u) => u.role === 'tank'); prends((u) => u.role.startsWith('dps') && u.cost <= 2); if (hasard() < 0.7) prends((u) => u.role === 'healer' || u.role === 'support'); while (pris.length < R.taille) prends((u) => u.role.startsWith('dps') || u.race === race);
  let reste = nt; const unites = pris.map((id) => ({ id, niv: moy, talents: [] }));
  for (const palier of [0, 1]) for (const u of unites) if (reste > 0 && moy >= PALIERS[palier]) { const T = TALENTS[famille(UNITES[u.id].role)][palier]; u.talents.push(T[hasard() * T.length | 0].id); reste--; }
  const h = Object.keys(KITS).filter((k) => HEROS[k].race === race), H = h[0] || Object.keys(KITS)[hasard() * 6 | 0];
  return { unites, heros: { id: H, niv: moi.heros.niv } };
}
export const FAITS = [
  { id: 'intact', nom: 'Totem au-dessus de 80 %', si: (S) => S.camps[0].pv > S.camps[0].pvMax * 0.8 },
  { id: 'vif', nom: 'Gagné en moins de 2 minutes', si: (S) => S.fini.t < 120 },
  { id: 'lame', nom: 'Trois parades réussies', si: (S) => S.camps[0].stats.parades >= 3 },
];
/** Fin de bataille : applique XP et ressources, prépare trois butins VISIBLES dont on choisit un. */
export function conclure(P, S, { carteId, difficulte }, hasard) {
  const g = S.fini.gagnant === 0, D = DIFFICULTES[difficulte], st = S.camps[0].stats, avant = { rang: rang(P).i, unites: {} }, premier = g && !(P.victoires[carteId + ':' + difficulte]);
  const faits = g ? FAITS.filter((f) => f.si(S)) : [], xpBase = Math.round((g ? 26 : 15) * (0.85 + D.butin * 0.15));
  const gains = { xpCompte: Math.round((g ? 42 : 16) * D.butin ** 0.5), eclats: Math.round((g ? 14 : 5) * D.butin + faits.length * 4 * D.butin + (premier ? 30 * D.butin : 0)), or: g ? 40 : 18, unites: {}, premier, faits: faits.map((f) => f.id) };
  for (const id of [...P.equipe, P.chef]) { const o = P.unites[id] || P.heros[id], n0 = niveau(P, id), dep = st.parUnite[id]?.deployees || 0; const xp = xpBase + (dep ? Math.min(8, dep * 2) : 0); o.xp += xp; avant.unites[id] = n0; gains.unites[id] = { xp, avant: n0, apres: niveau(P, id) }; }
  P.xp += gains.xpCompte; P.eclats += gains.eclats; P.or += gains.or; P.parties++;
  if (g) P.victoires[carteId + ':' + difficulte] = (P.victoires[carteId + ':' + difficulte] || 0) + 1;
  gains.rang = { avant: avant.rang, apres: rang(P).i }; P.combat = null;
  const faible = [...P.equipe].sort((a, b) => P.unites[a].xp - P.unites[b].xp)[0], star = Object.entries(st.parUnite).sort((a, b) => b[1].degats + b[1].soins - a[1].degats - a[1].soins)[0]?.[0] || P.equipe[0], vise = prochainDeblocage(P);
  const f = g ? 1 : 0.5; P.butin = [
    { t: 'xp', id: star, v: Math.round(34 * f), titre: 'Leçon du terrain', pour: UNITES[star].name },
    { t: 'eclats', v: Math.round(18 * f), titre: 'Bourse d’éclats', vers: vise },
    faible !== star && hasard() < 0.6 ? { t: 'xp', id: faible, v: Math.round(46 * f), titre: 'Rattrapage', pour: UNITES[faible].name } : { t: 'or', v: Math.round(55 * f), titre: 'Coffre du quartier-maître' },
  ];
  return gains;
}
export function choisirButin(P, i) { const b = P.butin?.[i]; if (!b) return null; if (b.t === 'xp') P.unites[b.id].xp += b.v; else P[b.t] += b.v; P.butin = null; return b; }
export function prochainDeblocage(P) { return Object.values(UNITES).filter((u) => !P.unites[u.id]).sort((a, b) => a.unlockCost - b.unlockCost)[0]?.id || null; }
export function debloquer(P, id) { const u = UNITES[id] || (KITS[id] && HEROS[id]); if (!u || P.unites[id] || P.heros[id] || P.eclats < u.unlockCost) return false; P.eclats -= u.unlockCost; if (UNITES[id]) P.unites[id] = { xp: xpAccueil(P), tal: [null, null] }; else P.heros[id] = { xp: xpAccueil(P) }; return true; }
/** Une recrue arrive à la moitié de l'expérience moyenne de l'équipe : jamais punitif d'essayer. */
const xpAccueil = (P) => Math.round(P.equipe.reduce((a, id) => a + P.unites[id].xp, 0) / P.equipe.length / 2);
export function talent(P, id, palier, t) { if (!P.unites[id] || niveau(P, id) < PALIERS[palier] || !TALENTS[famille(UNITES[id].role)][palier].some((x) => x.id === t)) return false; P.unites[id].tal[palier] = t; return true; }
export function placer(P, slot, id) { if (!P.unites[id]) return false; const j = P.equipe.indexOf(id); if (j >= 0) [P.equipe[j], P.equipe[slot]] = [P.equipe[slot], P.equipe[j]]; else P.equipe[slot] = id; return true; }
export function teindre(P, id, n) { const T = (P.teintes[id] ||= { mis: -1, ont: [] }); if (n < 0 || T.ont.includes(n)) { T.mis = n; return true; } if (P.or < PRIX_TEINTE || !TEINTES[UNITES[id].race]?.[n]) return false; P.or -= PRIX_TEINTE; T.ont.push(n); T.mis = n; return true; }

// ---------- sauvegarde ----------
const somme = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36); };
export function ecrire(st, P) { try { const c = JSON.stringify(P), t = somme(c) + '|' + c, a = st.getItem(CLE); if (a && lireTexte(a)) st.setItem(CLE + '-secours', a); st.setItem(CLE, t); return true; } catch { return false; } }
function lireTexte(t) { try { const i = t.indexOf('|'), c = t.slice(i + 1); if (somme(c) !== t.slice(0, i)) return null; return valider(JSON.parse(c)); } catch { return null; } }
export function lire(st) { try { for (const k of [CLE, CLE + '-secours']) { const t = st.getItem(k), P = t && lireTexte(t); if (P) return P; } } catch { /* stockage refusé */ } return neuf(); }
export const exporter = (P) => { const c = JSON.stringify({ ...P, combat: null }); return somme(c) + '|' + c; };
export const importer = (t) => lireTexte(String(t).trim());
const nb = (v, d = 0) => (Number.isFinite(v) && v >= 0 ? Math.min(v, 1e9) : d);
export function valider(q) {
  if (!q || q.v !== 1) return null; const P = { ...neuf(), ...q }, n = neuf(); for (const k of ['eclats', 'or', 'xp', 'parties']) P[k] = nb(P[k]);
  P.unites = Object.fromEntries(Object.entries({ ...n.unites, ...q.unites }).filter(([id]) => UNITES[id]).map(([id, o]) => [id, { xp: nb(o.xp), tal: [0, 1].map((i) => { const T = TALENTS[famille(UNITES[id].role)][i]; return T.some((t) => t.id === o.tal?.[i]) ? o.tal[i] : null; }) }]));
  P.heros = Object.fromEntries(Object.entries({ ...n.heros, ...q.heros }).filter(([id]) => KITS[id]).map(([id, o]) => [id, { xp: nb(o.xp) }]));
  P.equipe = [...new Set((Array.isArray(q.equipe) ? q.equipe : []).filter((id) => P.unites[id]))].slice(0, R.taille); for (const id of [...depart, ...Object.keys(P.unites)]) if (P.equipe.length < R.taille && !P.equipe.includes(id)) P.equipe.push(id);
  if (!P.heros[P.chef]) P.chef = 'sevan_leader'; P.reglages = { ...n.reglages, ...q.reglages }; if (P.combat && !CARTES.some((c) => c.id === P.combat.carteId)) P.combat = null; return P;
}
