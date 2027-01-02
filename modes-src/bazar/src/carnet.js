// Carnet de la soirée : Reconnaissances, contrats, chapitres. Une seule clé, rien de partagé avec les autres modes.
import { HEROS, DEPART, COTES, ORDRE } from './data/heros.js';
import { note } from './sim/moteur.js';
export const CLE = 'outbinched-bazar-v1', PRIX = { libre: 100, mandate: 160, endette: 220 }, DETTE_RENN = 140;
export const RYTHMES = { court: [2, 4, 6], canon: [10, 25, 50] };
export const CHAPITRES = [{ n: 1, nom: 'L\'Invitation', mode: 'melee', avant: 'invitation', apres: 'salaire' }, { n: 2, nom: 'La Cote', mode: 'bannieres', avant: 'cote', apres: 'apresCote' }, { n: 3, mode: 'escorte', avant: 'loge', apres: 'apresLoge' }, { n: 4, mode: 'melee', avant: 'soir', apres: 'billet' }];
export const neuf = () => ({ v: 1, rec: 0, vict: 0, matchs: 0, ch: 0, heros: [...DEPART], dette: false, vu: 0, dernier: 'grunda', objet: 'sablier', cote: 0, route: null, stats: {}, reg: { son: 0.7, mus: 0.6, sens: 1, inv: false, calme: false, basse: null, auto: null, rythme: 'court', fov: 64 } });
export function lire(st) { const n = neuf(); try { const o = JSON.parse(st.getItem(CLE)); if (!o || o.v !== 1) return n; const r = { ...n, ...o, reg: { ...n.reg, ...o.reg } }; r.heros = ORDRE.filter((h) => DEPART.includes(h) || (Array.isArray(o.heros) && o.heros.includes(h))); if (!r.heros.includes(r.dernier)) r.dernier = 'grunda'; for (const k of ['rec', 'vict', 'matchs', 'ch', 'vu']) if (!Number.isFinite(r[k]) || r[k] < 0) r[k] = 0; r.ch = Math.min(4, Math.floor(r.ch)); if (!COTES[r.cote]) r.cote = 0; if (!RYTHMES[r.reg.rythme]) r.reg.rythme = 'court'; return r; } catch { return n; } }
export function ecrire(st, c) { try { st.setItem(CLE, JSON.stringify(c)); return true; } catch { return false; } }
/** Chapitre prêt à être joué, ou null (soirée libre). */
export function chapitre(c) { if (c.ch >= 4) return null; const seuil = c.ch === 0 ? 0 : RYTHMES[c.reg.rythme][c.ch - 1]; return c.vict >= seuil ? CHAPITRES[c.ch] : null; }
export const seuil = (c) => (c.ch === 0 ? 0 : c.ch >= 4 ? null : RYTHMES[c.reg.rythme][c.ch - 1]);
export const prix = (id) => PRIX[HEROS[id].famille];
export function racheter(c, id) { if (c.heros.includes(id) || c.rec < prix(id)) return false; c.rec -= prix(id); c.heros.push(id); return true; }
export function racheterDette(c) { if (c.dette || c.rec < DETTE_RENN) return false; c.rec -= DETTE_RENN; c.dette = true; return true; }
/** Salaire d'un match : toujours positif, jamais de mise. */
export function salaire(S, moi, cote, chap) { const u = S.u.find((q) => q.id === moi), g = S.fin.gagnant === u.c, serre = chap?.n === 2 && g && S.score[0] - S.score[1] === 1, base = g ? 60 : 25, perf = Math.min(25, Math.max(0, Math.round(note(u) / 8))), plus = serre ? 30 : 0; return { g, base, perf, plus, k: COTES[cote].gain, total: Math.round((base + perf) * COTES[cote].gain) + plus }; }
export function noter(c, S, moi, sal, chap) { const u = S.u.find((q) => q.id === moi); c.rec += sal.total; c.matchs++; if (sal.g) c.vict++; const s = (c.stats[u.t] ||= { m: 0, v: 0, k: 0 }); s.m++; if (sal.g) s.v++; s.k += u.k; if (chap && chap.n === c.ch + 1) { c.ch = chap.n; if (chap.n === 3) c.route = sal.g ? 0 : 1; } return c; }
