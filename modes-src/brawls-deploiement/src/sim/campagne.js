// Campagne : neuf missions du canon posées sur les cinq cartes. Vagues, PV de Totem, hauts faits et difficultés viennent de data/campagne.js [doc].
// Ce qui est propre à ce prototype [calage] : quelle carte accueille quelle mission, la lumière, et la reprise des vagues quand le script est épuisé.
import { MISSIONS, ENNEMIS, PALIERS_DIFF, MODS } from '../data/campagne.js';
import { DT } from './regles.js';
const H = Math.hypot;
/** Mission -> terrain. Le biome suit le lieu décrit dans le texte de la mission. */
export const ETAPES = {
  m1: { carte: 'sentiers', but: 'assaut', pays: 'foret' }, m2: { carte: 'sentiers', but: 'tenir', amb: 'crepuscule', pays: 'foret' }, m3: { carte: 'hauteurs', but: 'assaut', amb: 'lune', pays: 'ruine' },
  m4: { carte: 'boucle', but: 'convoi', pays: 'marais' }, m5: { carte: 'goulet', but: 'assaut', pays: 'cendre' }, m6: { carte: 'hauteurs', but: 'dechu', amb: 'orage', pays: 'ruine' },
  m7: { carte: 'goulet', but: 'assaut', amb: 'fonderie', pays: 'cendre' }, m8: { carte: 'tambour', but: 'tenir', pays: 'jungle' }, m9: { carte: 'tambour', but: 'assaut', amb: 'soie', pays: 'soie' },
};
export const mission = (id) => MISSIONS.find((m) => m.id === id);
/** Réglages d'ensemble [calage] : le terrain est plus long que les lanes du prototype HTML. */
export const CAL = { pv: 1.3, atk: 1.25, tenir: 1.7, allure: 1.3, regen: 0.9, relance: 7, durcit: 0.1, limite: 240, pente: 0.045 };
/** Tout ce que le moteur doit savoir d'une mission, en JSON pur. */
export function scenario(id, difficulte = 'normal', mod = null) {
  const m = mission(id), e = ETAPES[id], D = PALIERS_DIFF[difficulte], X = (mod && MODS[mod]) || {}, d = e.but === 'tenir', n = MISSIONS.indexOf(m), F = difficulte === 'cauchemar' || e.but === 'dechu' ? 1 : 1 + CAL.pente * n; let v = m.vagues; // la campagne monte en pression ; le Cauchemar garde les valeurs du canon, déjà ×2,2
  if (X.elite) v = v.filter(([, t]) => ENNEMIS[t].hp >= 70);
  return { id, but: e.but, mod, pv: F * D.pv * (X.pv || 1) * (d ? CAL.tenir : e.but === 'dechu' ? 1 : CAL.pv), atk: F * D.atk * (d ? 1.45 : e.but === 'dechu' ? 1 : CAL.atk), rythme: D.rythme * (X.rythme || 1), totem: m.totem || 1000, duree: m.buts.find((b) => b.type === 'survive')?.duration || 0, vagues: v, i: 0, tour: 0, base: 0, lache: 0, sansObjets: !!X.sansObjets, atkAmi: X.atkAmi || 1, pvAmi: X.pvAmi || 1 };
}
/** Vérifie un haut fait [doc : check] sur une bataille gagnée. */
export function faitReussi(f, S) {
  const K = S.camps[0]; return { hpAbove: () => K.pv > K.pvMax * f.val, timeUnder: () => S.fini.t < f.val, noUnitLost: () => K.stats.perdues === 0, withHero: () => !!K.heros?.id }[f.check]();
}
export const bonusReussi = (m, S) => m.buts.filter((b) => b.bonus).every((b) => S.fini.t < b.duration);

export function creerScenario({ ev, base }) {
  function installer(S, C) {
    const s = S.script; if (!s) return; const K = S.camps[1]; K.pv = K.pvMax = s.totem; if (s.but === 'tenir') { S.obj.reste = s.duree; S.obj.scelle = true; }
    if (s.but === 'tenir') for (const i of avant(C)) S.noeuds[i].p = 1; // elles arrivent de plusieurs directions à la fois [doc, m2]
  }
  /** Noeuds d'où partent les vagues d'une mission à tenir, de gauche à droite. */
  const avant = (C) => { let L = C.noeuds.map((n, i) => i).filter((i) => C.noeuds[i].type !== 'totem' && C.noeuds[i].z >= 0); if (L.length > 3) L = L.filter((i) => C.noeuds[i].type !== 'veine'); return L.sort((a, b) => C.noeuds[a].x - C.noeuds[b].x); };
  const milieu = (o) => { const P = o.pts.slice(o.debut), k = Math.floor(P.length * 0.35); return P[k]?.[0] ?? o.x; };
  function voie(S, C, lane) {
    const s = S.script; if (s.but === 'tenir') { const i = avant(C)[lane]; if (i !== undefined && S.noeuds[i].p === 1) { const O = C.options[1][i]; return O[s.lache % O.length]; } } // reprendre un camp éloigne la vague suivante
    const O = [...C.options[1][C.ix.T1]].sort((a, b) => milieu(a) - milieu(b)), n = O.length; return O[lane === 1 && n % 2 === 0 ? n / 2 - (s.lache % 2) : Math.round(lane / 2 * (n - 1))];
  }
  function lacher(S, C, type, lane) {
    const s = S.script, d = ENNEMIS[type], o = voie(S, C, lane), u = base(S, 1, o.x + ((s.lache * 0.37) % 1) - 0.5, o.z + ((s.lache * 0.61) % 1) - 0.5), dur = 1 + s.tour * CAL.durcit; s.lache++;
    Object.assign(u, { id: type, race: 'x', role: d.hp >= 140 ? 'tank' : type === 'wraith' ? 'dps_magical' : 'dps_physical', pv: d.hp * s.pv * dur, atk: d.atk * s.atk * dur, soin: 0, crit: 0, cad: d.atkSpd, portee: Math.max(1.75, d.range / 16), vit: d.spd / 16 * 1.12 * CAL.allure, tal: [], rare: false, dist: d.range > 45, figurant: true, vague: 1, lat: ((s.lache * 0.73) % 1 - 0.5) * 1.6 });
    u.pvM = u.pv; u.pts = o.pts; u.pi = o.debut; S.unites.push(u); ev(S, 'deploie', { u: u.n, id: type, camp: 1, x: u.x, z: u.z });
  }
  function pas(S, C) {
    const s = S.script; if (!s) return; if (s.but === 'tenir') S.obj.reste = Math.max(0, S.obj.reste - DT);
    while (s.vagues[s.i] && S.t >= s.base + s.vagues[s.i][0] / s.rythme) { const [, t, l] = s.vagues[s.i++]; if (S.unites.filter((u) => u.camp === 1).length < 18) lacher(S, C, t, l); }
    if (s.i >= s.vagues.length && s.but !== 'tenir') { s.base = S.t + CAL.relance / s.rythme; s.i = 0; s.tour++; } // le front ne se vide jamais : la même partition repart, plus dure
  }
  return { installer, pas };
}
/** Prochaine arrivée, pour l'annoncer au joueur. */
export function prochaine(S) { const s = S.script; if (!s) return null; const v = s.vagues[s.i]; return v ? { type: v[1], lane: v[2], dans: Math.max(0, s.base + v[0] / s.rythme - S.t) } : null; }
