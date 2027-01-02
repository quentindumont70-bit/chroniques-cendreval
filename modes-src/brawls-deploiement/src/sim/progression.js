// Compte, équipe, récompenses, sauvegarde. Pur : aucun accès direct au navigateur (le stockage est injecté).
import { UNITES, HEROS, RANGS, TEINTES } from '../data/roster.js';
import { MISSIONS, EMBLEMES, BAZAR, PASSE, QUETES, MODS, BASSINS, PRIX } from '../data/campagne.js';
import { KITS, PALIERS, TALENTS, DIFFICULTES, R, famille, niveauDepuisXp } from './regles.js';
import { mission, faitReussi, bonusReussi } from './campagne.js';
import { CARTES } from './cartes.js';
export const CLE = 'outbinched-brawls-v1';
export const PRIX_TEINTE = PRIX.teinte; // [doc] Recalibrage_Economique.md
export const FORMATIONS = 10; // [doc] armyRules.maxPresets
const depart = ['gorlok', 'kevin', 'fizzwick', 'maribel', 'marrow', 'bramm', 'willow', 'cinderpocket']; // les huit figurines « starter » du canon
export function neuf() {
  return { v: 1, rev: 0, eclats: 60, or: 0, xp: 0, unites: Object.fromEntries(Object.values(UNITES).filter((u) => u.starter).map((u) => [u.id, { xp: 0, tal: [null, null] }])), heros: { sevan_leader: { xp: 0 } }, equipe: [...depart], chef: 'sevan_leader', teintes: {}, victoires: {}, carnet: [], parties: 0, series: {}, reglages: { son: 0.7, musique: 0.5, secousse: 1, texte: 1, qualite: 'auto' }, vus: {}, combat: null, butin: null,
    formations: [], essais: {}, cible: null, fronts: {}, campagne: {}, quetes: { jour: '', ids: [], av: {}, faites: [] }, rotations: {}, passe: [], cauchemar: { v: 0, f: 0, s: 0, pris: [] }, titres: [], emblemes: [], emb: {}, bazar: {}, effets: [] };
}
export const niveau = (P, id) => niveauDepuisXp((P.unites[id] || P.heros[id] || { xp: 0 }).xp);
export const rang = (P) => { let i = 0; RANGS.seuils.forEach((s, k) => { if (P.xp >= s) i = k; }); return { i, nom: RANGS.noms[i], bas: RANGS.seuils[i], haut: RANGS.seuils[i + 1] ?? null }; };
export function equipeDe(P) { return { unites: P.equipe.map((id) => ({ id, niv: niveau(P, id), talents: P.unites[id].tal.filter((t, i) => t && niveau(P, id) >= PALIERS[i]), emb: P.emb[id] || null })), heros: { id: P.chef, niv: niveau(P, P.chef) } }; }
/** L'adversaire a exactement le même niveau moyen, le même nombre de talents et d'emblèmes que toi : progresser ouvre des choix, jamais un mur. */
export function equipeAdverse(P, race, hasard) {
  const moi = equipeDe(P), moy = Math.max(1, Math.round(moi.unites.reduce((a, u) => a + u.niv, 0) / moi.unites.length)), nt = moi.unites.reduce((a, u) => a + u.talents.length, 0), ne = moi.unites.filter((u) => u.emb).length;
  const tous = Object.values(UNITES), pris = [], prends = (f) => { const L = tous.filter((u) => !pris.includes(u.id) && f(u)); if (L.length) pris.push(L[hasard() * L.length | 0].id); };
  prends((u) => u.race === race); prends((u) => u.role === 'tank'); prends((u) => u.role.startsWith('dps') && u.cost <= 2); prends((u) => u.cost <= 2); if (hasard() < 0.7) prends((u) => u.role === 'healer' || u.role === 'support'); if (hasard() < 0.5) prends((u) => u.role === 'tank'); while (pris.length < R.taille) prends((u) => u.role.startsWith('dps') || u.race === race);
  let reste = nt; const tE = Object.keys(EMBLEMES), unites = pris.map((id, i) => ({ id, niv: moy, talents: [], emb: i < ne ? tE[hasard() * tE.length | 0] : null }));
  for (const palier of [0, 1]) for (const u of unites) if (reste > 0 && moy >= PALIERS[palier]) { const T = TALENTS[famille(UNITES[u.id].role)][palier]; u.talents.push(T[hasard() * T.length | 0].id); reste--; }
  const h = Object.keys(KITS).filter((k) => HEROS[k].race === race && !KITS[k].mythique), H = h[0] || Object.keys(KITS)[hasard() * 9 | 0];
  return { unites, heros: { id: H, niv: moi.heros.niv } };
}
export const FAITS = [
  { id: 'intact', nom: 'Totem au-dessus de 80 %', si: (S) => S.camps[0].pv > S.camps[0].pvMax * 0.8 },
  { id: 'vif', nom: 'Gagné en moins de 2 minutes', si: (S) => S.fini.t < 120 },
  { id: 'lame', nom: 'Trois parades réussies', si: (S) => S.camps[0].stats.parades >= 3 },
];
/** Défis de position des cinq cartes, repris du travail de Codex (Atlas) : facultatifs, évalués à la fin d'une victoire. */
export const DEFIS = {
  sentiers: { nom: 'Couper les vivres', texte: 'Gagne en tenant les deux veines', types: { veine: 2 } }, goulet: { nom: 'Tenir le pont', texte: 'Gagne en tenant la tour du pont', types: { tour: 1 } },
  boucle: { nom: 'Dans le brouillard', texte: 'Gagne en tenant les deux camps', types: { camp: 2 } }, hauteurs: { nom: 'Dominer la crête', texte: 'Gagne en tenant la tour et une veine', types: { tour: 1, veine: 1 } }, tambour: { nom: 'Battre la mesure', texte: 'Gagne en tenant le tambour', types: { tambour: 1 } },
};
export function defi(S, id) { const c = CARTES.find((x) => x.id === id), D = DEFIS[id]; let tenus = 0, total = 0; for (const [type, n] of Object.entries(D.types)) { total += n; tenus += Math.min(n, c.noeuds.filter((N, i) => N.type === type && S.noeuds[i].p === 0).length); } return { tenus, total }; }

// ---------- campagne ----------
export const etatMission = (P, id, d) => P.campagne[id]?.[d] || null;
export const missionOuverte = (P, id) => { const i = MISSIONS.findIndex((m) => m.id === id); return i === 0 || Object.keys(P.campagne[MISSIONS[i - 1].id] || {}).length > 0; };
export const prochaineMission = (P) => MISSIONS.find((m) => !P.campagne[m.id])?.id || null;
/** Peut-on lancer ? Renvoie '' ou la raison, en clair. */
export function verrouMission(P, id, d) {
  if (!missionOuverte(P, id)) return 'Termine la mission précédente'; if (d !== 'cauchemar') return ''; if (rang(P).i + 1 < DIFFICULTES.cauchemar.rang) return `Rang ${DIFFICULTES.cauchemar.rang} requis`;
  const x = mission(id).exige; return x && !P.equipe.includes(x.key) ? x.label.replace(/^./, (c) => c.toUpperCase()) : '';
}
/** Où aller maintenant : la suite de l'histoire, puis, parmi les étoiles qui manquent, la mission la moins tentée. Jamais deux fois la même d'affilée tant qu'il en reste d'autres. */
export function conseilMission(P) {
  const n = prochaineMission(P); if (n) return { id: n, d: 'normal', neuve: true };
  const L = []; for (const d of ['normal', 'difficile', 'cauchemar']) for (const m of MISSIONS) if (!verrouMission(P, m.id, d)) L.push({ id: m.id, d, fini: etoiles(P, m.id, d).eues > m.faits.length, k: (P.essais[m.id + ':' + d] || P.campagne[m.id]?.[d]?.n || 0) + (d === 'cauchemar' ? 3 : 0) }); // le Cauchemar attend que l'armée ait mûri
  L.sort((a, b) => a.fini - b.fini || a.k - b.k); return { id: L[0].id, d: L[0].d }; // tri stable : à égalité, l'ordre de l'histoire
}
/** Étoiles d'une mission à une difficulté : la victoire, puis chaque haut fait. */
export function etoiles(P, id, d) { const e = etatMission(P, id, d), n = mission(id).faits.length + 1; return { n, eues: e ? 1 + e.faits.length : 0 }; }
export const totalEtoiles = (P) => { let a = 0, n = 0; for (const m of MISSIONS) for (const d of Object.keys(DIFFICULTES)) { const e = etoiles(P, m.id, d); a += e.eues; n += e.n; } return { a, n }; };

// ---------- rotations et quêtes du jour [doc] Rotations_v2.json ----------
const graineDe = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = (h + 0x6D2B79F5) | 0; let t = Math.imul(h ^ (h >>> 15), h | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const jourAn = (j) => { const [a, m, d] = j.split('-').map(Number); return [a, Math.round((Date.UTC(a, m - 1, d) - Date.UTC(a, 0, 1)) / 864e5)]; };
/** Trois étages : jour civil, cycle de 14 jours, cycle de 30 jours. Difficulté, montants d'or et ouverture [calage] ; éclats du Donjon et du Raid [doc]. */
export const ETAGES = { daily: { nom: 'Rotation du jour', diff: 'normal', or: 40, eclats: 0, apres: 'm1', fin: 'Change à minuit' }, dungeon: { nom: 'Donjon', diff: 'difficile', or: 70, eclats: 60, apres: 'm3', jours: 14, fin: 'Change toutes les 2 semaines' }, raid: { nom: 'Raid', diff: 'difficile', or: 120, eclats: 100, apres: 'm6', jours: 30, fin: 'Change tous les 30 jours' } };
export function rotation(etage, jour) {
  const E = ETAGES[etage], [a, n] = jourAn(jour), cle = E.jours ? `${a}-${etage[0]}${Math.floor(n / E.jours)}` : jour, m = MISSIONS[graineDe(cle + etage)() * MISSIONS.length | 0]; let L = BASSINS[etage]; if (m.id === 'm1') L = L.filter((x) => x !== 'elite_only'); // une seule brute dans m1
  return { etage, cle, mission: m.id, mod: L[graineDe(cle + etage + '-mod')() * L.length | 0] };
}
export const rotationFaite = (P, r) => P.rotations[r.etage] === r.cle;
export const rotationOuverte = (P, etage) => !!P.campagne[ETAGES[etage].apres];
export function quetesDuJour(P, jour) {
  if (P.quetes.jour !== jour) { const h = graineDe('quetes' + jour), L = [...QUETES], ids = []; while (ids.length < 3) ids.push(L.splice(h() * L.length | 0, 1)[0].id); P.quetes = { jour, ids, av: {}, faites: [] }; }
  return P.quetes.ids.map((id) => { const q = QUETES.find((x) => x.id === id); return { ...q, av: Math.min(q.n, P.quetes.av[id] || 0), faite: P.quetes.faites.includes(id) }; });
}
function avancerQuetes(P, S, g, faits, difficile) {
  const st = S.camps[0].stats, plus = { win_any: +g, win_two: +g, deploy_ten: st.deployees, kill_twenty: st.eliminations, feat_any: faits, win_diff: +(g && difficile), crit_five: st.crits || 0, win_hero: +g }, finies = [];
  for (const id of P.quetes.ids) { const q = QUETES.find((x) => x.id === id); P.quetes.av[id] = Math.min(q.n, (P.quetes.av[id] || 0) + plus[id]); if (P.quetes.av[id] >= q.n && !P.quetes.faites.includes(id)) { P.quetes.faites.push(id); P.or += q.or; finies.push(q); } }
  return finies;
}

// ---------- fin de bataille ----------
/** Applique XP et ressources, prépare trois butins VISIBLES dont on choisit un. partie : { type: 'escarmouche'|'mission'|'rotation', carteId, difficulte, mission, etage, cle } */
export function conclure(P, S, partie, hasard) {
  const { carteId, difficulte } = partie, type = partie.type || 'escarmouche', g = S.fini.gagnant === 0, D = DIFFICULTES[difficulte], st = S.camps[0].stats, avant = { rang: rang(P).i }, lignes = [], x2 = MODS[S.script?.mod]?.double || 1;
  const gagne = (nom, eclats, or = 0) => { eclats = Math.round(eclats); or = Math.round(or); if (eclats || or) { lignes.push({ nom, eclats, or }); P.eclats += eclats; P.or += or; } };
  if (type === 'mission') { const k = partie.mission + ':' + difficulte; P.essais[k] = (P.essais[k] || P.campagne[partie.mission]?.[difficulte]?.n || 0) + 1; }
  const M = type === 'escarmouche' ? null : mission(partie.mission), court = !!M, gains = { type, lignes, unites: {}, faits: [], premier: false, etoiles: [], record: false };
  gagne(g ? 'Victoire' : 'Front tenu', (g ? (court ? 9 : 14) : 5) * D.butin * x2, (g ? 40 : 18) * (court ? 0.7 : 1) * x2);
  if (g && type === 'mission') { // [doc] premier passage et hauts faits : une fois par difficulté
    const E = ((P.campagne[M.id] ||= {})[difficulte] ||= { n: 0, t: 0, faits: [] }); gains.premier = !E.n; if (gains.premier) gagne('Première victoire', M.eclats * D.butin); E.n++; gains.record = !!E.t && S.fini.t < E.t; E.t = E.t ? Math.min(E.t, +S.fini.t.toFixed(1)) : +S.fini.t.toFixed(1); if (bonusReussi(M, S)) E.bonus = 1;
    for (const f of M.faits) { const ok = faitReussi(f, S), deja = E.faits.includes(f.id); gains.etoiles.push({ nom: f.label, ok, deja }); if (ok) gains.faits.push(f.id); if (ok && !deja) { E.faits.push(f.id); gagne(f.label, f.reward * D.butin); } }
    if (difficulte === 'cauchemar') { P.cauchemar.v++; if (gains.faits.length) P.cauchemar.f = 1; if (!st.perdues) P.cauchemar.s = 1; }
  }
  if (g && type === 'rotation') { const E = ETAGES[partie.etage]; gains.faits = M.faits.filter((f) => faitReussi(f, S)).map((f) => f.id); if (P.rotations[partie.etage] !== partie.cle) { P.rotations[partie.etage] = partie.cle; gains.premier = true; gagne(E.nom, E.eclats * x2, E.or * x2); } }
  if (type === 'escarmouche' && g) {
    const k = carteId + ':' + difficulte, f = (P.fronts[carteId] ||= { defi: 0, record: 0 }), d = defi(S, carteId); gains.premier = !P.victoires[k]; if (gains.premier) gagne('Premier succès ici', 30 * D.butin); P.victoires[k] = (P.victoires[k] || 0) + 1;
    for (const q of FAITS) { const ok = q.si(S); gains.etoiles.push({ nom: q.nom, ok }); if (ok) { gains.faits.push(q.id); gagne(q.nom, 4 * D.butin); } }
    const tenu = d.tenus >= d.total; gains.etoiles.push({ nom: `${DEFIS[carteId].nom} : ${DEFIS[carteId].texte.toLowerCase()}`, ok: tenu, deja: !!f.defi }); if (tenu && !f.defi) { f.defi = 1; gagne(DEFIS[carteId].nom, 25); } gains.record = !!f.record && S.fini.t < f.record; f.record = f.record ? Math.min(f.record, S.fini.t) : S.fini.t;
  }
  const xpBase = Math.round((g ? 7 : 4) * (0.7 + D.butin * 0.3) * (court ? 0.85 : 1)); // [calage] outils/parcours.mjs : niveau 5 vers la 3e partie, 20 vers la 25e
  for (const id of [...P.equipe, P.chef]) { const o = P.unites[id] || P.heros[id], n0 = niveau(P, id), dep = st.parUnite[id]?.deployees || 0, xp = xpBase + (dep ? 1 : 0); o.xp += xp; gains.unites[id] = { xp, avant: n0, apres: niveau(P, id) }; }
  gains.xpCompte = Math.round((g ? (court ? 34 : 42) : 16) * D.butin ** 0.5 * (gains.premier && type === 'mission' ? 1.5 : 1)); gains.xpAvant = P.xp; P.xp += gains.xpCompte; P.parties++; gains.quetes = avancerQuetes(P, S, g, gains.faits.length, D.butin > 1);
  gains.eclats = lignes.reduce((a, l) => a + l.eclats, 0); gains.or = lignes.reduce((a, l) => a + l.or, 0); gains.rang = { avant: avant.rang, apres: rang(P).i }; P.combat = null;
  const faible = [...P.equipe].sort((a, b) => P.unites[a].xp - P.unites[b].xp)[0], star = Object.entries(st.parUnite).filter(([id]) => P.unites[id]).sort((a, b) => b[1].degats + b[1].soins - a[1].degats - a[1].soins)[0]?.[0] || P.equipe[0], vise = prochainDeblocage(P);
  const f = (g ? 1 : 0.5) * (court ? 0.8 : 1); P.butin = [
    { t: 'xp', id: star, v: Math.round(9 * f), titre: 'Leçon du terrain', pour: UNITES[star].name },
    { t: 'eclats', v: Math.round(18 * f), titre: 'Bourse d’éclats', vers: vise },
    faible !== star && hasard() < 0.6 ? { t: 'xp', id: faible, v: Math.round(14 * f), titre: 'Rattrapage', pour: UNITES[faible].name } : { t: 'or', v: Math.round(55 * f), titre: 'Coffre du quartier-maître' },
  ];
  return gains;
}
export function choisirButin(P, i) { const b = P.butin?.[i]; if (!b) return null; if (b.t === 'xp') P.unites[b.id].xp += b.v; else P[b.t] += b.v; P.butin = null; return b; }

// ---------- collection ----------
const fiche = (id) => UNITES[id] || (KITS[id] && HEROS[id]);
/** Recrue visée : celle que tu as épinglée, sinon la moins chère. */
export function prochainDeblocage(P) { if (P.cible && !P.unites[P.cible] && !P.heros[P.cible]) return P.cible; return Object.values(UNITES).filter((u) => !P.unites[u.id]).sort((a, b) => a.unlockCost - b.unlockCost)[0]?.id || Object.keys(KITS).filter((k) => !P.heros[k]).sort((a, b) => HEROS[a].unlockCost - HEROS[b].unlockCost)[0] || null; }
export function debloquer(P, id) { const u = fiche(id); if (!u || P.unites[id] || P.heros[id] || P.eclats < u.unlockCost) return false; P.eclats -= u.unlockCost; if (P.cible === id) P.cible = null; if (UNITES[id]) P.unites[id] = { xp: xpAccueil(P), tal: [null, null] }; else P.heros[id] = { xp: xpAccueil(P) }; return true; }
/** Une recrue arrive à la moitié de l'expérience moyenne de l'équipe : jamais punitif d'essayer. */
const xpAccueil = (P) => Math.round(P.equipe.reduce((a, id) => a + P.unites[id].xp, 0) / P.equipe.length / 2);
export function talent(P, id, palier, t) { if (!P.unites[id] || niveau(P, id) < PALIERS[palier] || !TALENTS[famille(UNITES[id].role)][palier].some((x) => x.id === t)) return false; P.unites[id].tal[palier] = t; return true; }
export function placer(P, slot, id) { if (!P.unites[id] || !Number.isInteger(slot) || slot < 0 || slot >= R.taille) return false; const j = P.equipe.indexOf(id); if (j >= 0) [P.equipe[j], P.equipe[slot]] = [P.equipe[slot], P.equipe[j]]; else P.equipe[slot] = id; return true; }
export function teindre(P, id, n) { const T = (P.teintes[id] ||= { mis: -1, ont: [] }); if (n < 0 || T.ont.includes(n)) { T.mis = n; return true; } if (P.or < PRIX_TEINTE || !TEINTES[UNITES[id].race]?.[n]) return false; P.or -= PRIX_TEINTE; T.ont.push(n); T.mis = n; return true; }
const formationValide = (P, f) => !!f && !!P.heros[f.chef] && Array.isArray(f.equipe) && f.equipe.length === R.taille && new Set(f.equipe).size === R.taille && f.equipe.every((k) => P.unites[k]);
/** Dix formations au plus [doc]. ecrire = true enregistre l'équipe courante. */
export function formation(P, i, ecrire) { if (!Number.isInteger(i) || i < 0 || i >= FORMATIONS || i > P.formations.length) return false; if (ecrire) { P.formations[i] = { chef: P.chef, equipe: [...P.equipe] }; return true; } const f = P.formations[i]; if (!formationValide(P, f)) return false; P.chef = f.chef; P.equipe = [...f.equipe]; return true; }
export const formationActive = (P) => P.formations.findIndex((f) => f.chef === P.chef && [...f.equipe].sort().join() === [...P.equipe].sort().join());

// ---------- Or : Bazar, emblèmes, effets [doc] Economie_pack.json ----------
export function acheterObjet(P, id) { const b = BAZAR[id], n = P.bazar[id] || 0; if (!b || n >= b.niveaux.length || P.or < b.prix[n]) return false; P.or -= b.prix[n]; P.bazar[id] = n + 1; return true; }
export function acheterEmbleme(P, id) { const e = EMBLEMES[id]; if (!e || P.emblemes.includes(id) || P.or < e.prix) return false; P.or -= e.prix; P.emblemes.push(id); return true; }
export function porterEmbleme(P, unite, id) { if (!P.unites[unite] || (id && !P.emblemes.includes(id))) return false; if (id) P.emb[unite] = id; else delete P.emb[unite]; return true; }
export function acheterEffet(P, race) { if (!TEINTES[race] || P.effets.includes(race) || P.or < PRIX.effet) return false; P.or -= PRIX.effet; P.effets.push(race); return true; }

// ---------- passe gratuite [doc] ----------
export const palierPret = (P, i) => rang(P).i >= i && !P.passe.includes(i);
export const cauchemarPret = (P, i) => { const c = P.cauchemar; return !c.pris.includes(i) && [c.v >= 1, c.v >= 3, c.f, c.v >= 6, c.s][i]; };
export const aPrendre = (P) => PASSE.paliers.filter((_, i) => palierPret(P, i)).length + PASSE.cauchemar.filter((_, i) => cauchemarPret(P, i)).length;
export function prendrePalier(P, i, dur) { const L = dur ? PASSE.cauchemar : PASSE.paliers; if (!L[i] || !(dur ? cauchemarPret(P, i) : palierPret(P, i))) return null; (dur ? P.cauchemar.pris : P.passe).push(i); P[L[i].t] += L[i].v; if (L[i].titre) P.titres.push(L[i].titre); return L[i]; }

// ---------- sauvegarde ----------
const somme = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36); };
/** Garde de révision reprise de Codex : un onglet en retard n'écrase jamais une progression plus récente. */
export function ecrire(st, P) {
  try {
    const a = st.getItem(CLE), actuel = a && lireTexte(a), sec = st.getItem(CLE + '-secours'); if (actuel ? actuel.rev !== P.rev : sec && (lireTexte(sec)?.rev || 0) > P.rev) return false;
    const c = JSON.stringify({ ...P, rev: P.rev + 1 }), t = somme(c) + '|' + c; if (actuel) try { st.setItem(CLE + '-secours', a); } catch { /* place insuffisante pour la copie */ }
    st.setItem(CLE, t); if (st.getItem(CLE) !== t) return false; P.rev++; return true;
  } catch { return false; }
}
function lireTexte(t) { try { const i = t.indexOf('|'), c = t.slice(i + 1); if (somme(c) !== t.slice(0, i)) return null; return valider(JSON.parse(c)); } catch { return null; } }
export function lire(st) { try { for (const k of [CLE, CLE + '-secours']) { const t = st.getItem(k), P = t && lireTexte(t); if (P) return P; } } catch { /* stockage refusé */ } return neuf(); }
export const exporter = (P) => { const c = JSON.stringify({ ...P, combat: null }); return somme(c) + '|' + c; };
export const importer = (t) => lireTexte(String(t).trim());
const nb = (v, d = 0) => (Number.isFinite(v) && v >= 0 ? Math.min(v, 1e9) : d);
export function valider(q) {
  if (!q || q.v !== 1) return null; const P = { ...neuf(), ...q }, n = neuf(); for (const k of ['eclats', 'or', 'xp', 'parties', 'rev']) P[k] = nb(P[k]);
  P.unites = Object.fromEntries(Object.entries({ ...n.unites, ...q.unites }).filter(([id]) => UNITES[id]).map(([id, o]) => [id, { xp: nb(o.xp), tal: [0, 1].map((i) => { const T = TALENTS[famille(UNITES[id].role)][i]; return T.some((t) => t.id === o.tal?.[i]) ? o.tal[i] : null; }) }]));
  P.heros = Object.fromEntries(Object.entries({ ...n.heros, ...q.heros }).filter(([id]) => KITS[id]).map(([id, o]) => [id, { xp: nb(o.xp) }]));
  P.equipe = [...new Set((Array.isArray(q.equipe) ? q.equipe : []).filter((id) => P.unites[id]))].slice(0, R.taille); for (const id of [...depart, ...Object.keys(P.unites)]) if (P.equipe.length < R.taille && !P.equipe.includes(id)) P.equipe.push(id);
  if (!P.heros[P.chef]) P.chef = 'sevan_leader';
  const o = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {}), l = (v) => (Array.isArray(v) ? v : []), dif = Object.keys(DIFFICULTES); // tout ce qui suit est né en passe 3 : une sauvegarde plus ancienne reçoit des valeurs neuves
  P.campagne = Object.fromEntries(MISSIONS.filter((m) => q.campagne?.[m.id]).map((m) => [m.id, Object.fromEntries(dif.filter((d) => q.campagne[m.id][d]?.n > 0).map((d) => { const e = q.campagne[m.id][d]; return [d, { n: nb(e.n), t: nb(e.t), faits: m.faits.map((f) => f.id).filter((f) => l(e.faits).includes(f)), ...(e.bonus ? { bonus: 1 } : {}) }]; }))]).filter(([, e]) => Object.keys(e).length));
  P.quetes = { jour: String(q.quetes?.jour || ''), ids: l(q.quetes?.ids).filter((id) => QUETES.some((x) => x.id === id)), av: o(q.quetes?.av), faites: l(q.quetes?.faites) }; if (P.quetes.ids.length !== 3) P.quetes = n.quetes; P.rotations = o(q.rotations); P.fronts = o(q.fronts); P.essais = Object.fromEntries(Object.entries(o(q.essais)).map(([k, v]) => [k, nb(v)]));
  P.passe = [...new Set(l(q.passe))].filter((i) => PASSE.paliers[i]); P.cauchemar = { v: nb(q.cauchemar?.v), f: +!!q.cauchemar?.f, s: +!!q.cauchemar?.s, pris: [...new Set(l(q.cauchemar?.pris))].filter((i) => PASSE.cauchemar[i]) }; P.titres = [...new Set(l(q.titres).map(String))];
  P.emblemes = [...new Set(l(q.emblemes))].filter((e) => EMBLEMES[e]); P.emb = Object.fromEntries(Object.entries(o(q.emb)).filter(([u, e]) => P.unites[u] && P.emblemes.includes(e))); P.bazar = Object.fromEntries(Object.keys(BAZAR).filter((k) => q.bazar?.[k] > 0).map((k) => [k, Math.min(3, Math.floor(q.bazar[k]))])); P.effets = [...new Set(l(q.effets))].filter((r) => TEINTES[r]);
  P.formations = l(q.formations).filter((f) => formationValide(P, f)).slice(0, FORMATIONS).map((f) => ({ chef: f.chef, equipe: [...f.equipe] })); if (!fiche(P.cible)) P.cible = null;
  P.reglages = { ...n.reglages, ...q.reglages }; if (P.combat && !CARTES.some((c) => c.id === P.combat.carteId)) P.combat = null; return P;
}
