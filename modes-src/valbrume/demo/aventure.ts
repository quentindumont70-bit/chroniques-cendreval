/**
 * Les règles de l'aventure, sans image ni son : ce qui est gardé en mémoire, l'heure, les objectifs, les répliques, les cloches.
 * Testé sous Node (tests/). Tous les textes sont des PROPOSITIONS, à changer ici et nulle part ailleurs.
 */
import {ECLATS, FEUX, LIEUX_MONDE, ORDRE, type EclatId} from '../src/monde.ts';
export const CLE = 'outbinched-valbrume-v1';
export type Lieu3 = 'seuil' | 'vallee' | 'grotte';
export type Partie = {v: 1; commence: boolean; lieu: 'seuil' | 'vallee'; x: number; z: number; yaw: number; porte: boolean; morts: string[]; eclats: EclatId[]; vus: string[]; secrets: string[]; feu: string; cloches: boolean; coeur: boolean; appris: boolean; fini: boolean; heure: number};
export const neuve = (): Partie => ({v: 1, commence: false, lieu: 'seuil', x: 0, z: -4, yaw: 0, porte: false, morts: [], eclats: [], vus: [], secrets: [], feu: '', cloches: false, coeur: false, appris: false, fini: false, heure: 0});
export const VEILLEURS = ['seuil', 'pont', 'tour', 'citadelle'];
/** Accès cachés : quel mode du cockpit chacun fait remonter. Changer un accès = changer cette table. */
export const SECRETS: Record<string, string> = {puits: 'cryptes', arbre: 'willow', chaise: 'role-critique', banc: 'accalmie'};
const nb = (v: unknown, a: number, b: number, d: number) => typeof v === 'number' && Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d;
/** Relit une sauvegarde, même abîmée : tout ce qui n'est pas reconnu est ignoré. */
export function lire(texte: string | null): Partie {
  const p = neuve(); let o: Record<string, unknown>; try { o = JSON.parse(texte ?? ''); } catch { return p; } if (!o || typeof o !== 'object' || o.v !== 1) return p;
  const L = (k: string, permis: string[]) => Array.isArray(o[k]) ? permis.filter(i => (o[k] as unknown[]).includes(i)) : [];
  p.commence = o.commence === true; p.porte = o.porte === true; p.lieu = o.lieu === 'vallee' && p.porte ? 'vallee' : 'seuil'; p.x = nb(o.x, -300, 330, 0); p.z = nb(o.z, -330, 3, -4); p.yaw = nb(o.yaw, -1e4, 1e4, 0);
  p.morts = L('morts', VEILLEURS); p.eclats = L('eclats', Object.keys(ECLATS)) as EclatId[]; p.vus = L('vus', LIEUX_MONDE.map(l => l.id)); p.secrets = L('secrets', Object.keys(SECRETS)); p.feu = FEUX.some(f => f.id === o.feu) ? o.feu as string : '';
  p.cloches = o.cloches === true || p.eclats.includes('bois'); p.coeur = o.coeur === true; p.appris = o.appris === true; p.fini = o.fini === true && p.eclats.length === 3; p.heure = p.fini ? Math.round(nb(o.heure, 0, 3, 3)) : 0; return p;
}
/** Le jour n'avance que si on lui rend ce qui l'a arrêté. */
export const heureDe = (p: Partie) => p.fini ? p.heure : p.eclats.length;
export const vieMax = (p: Partie) => p.coeur ? 130 : 100;
export function objectif(p: Partie): string {
  if (p.lieu === 'seuil' && !p.porte) return 'Passe la porte. Quelqu’un la tient encore.';
  if (p.lieu === 'seuil' && !p.vus.length) return 'La porte est levée. De l’autre côté, il fait jour.';
  if (p.fini) return 'La vallée est à toi. Les braises font tourner les heures.';
  if (p.eclats.length === 3) return p.morts.includes('citadelle') ? 'La citadelle est ouverte.' : 'Porte les trois éclats à la citadelle.';
  if (!p.appris && !p.eclats.length) return p.vus.includes('village') ? 'Demande au doyen Anselme, sur son banc, pourquoi midi ne finit pas.' : 'Descends au village.';
  const r: string[] = []; if (!p.eclats.includes('lac')) r.push('au lac, à l’est'); if (!p.eclats.includes('bois')) r.push('au bois des Sonneurs, à l’ouest'); if (!p.eclats.includes('tour')) r.push('en haut de la tour du Guet'); return `Éclats de l’anneau : ${p.eclats.length} sur 3. Il en reste ${r.join(', ')}.`;
}
/** Où pointer la boussole. */
export function cibles(p: Partie): {id: string; x: number; z: number}[] {
  if (p.lieu !== 'vallee' || p.fini) return []; const l = (id: string) => { const q = LIEUX_MONDE.find(q => q.id === id)!; return {id, x: q.x, z: q.z}; };
  if (p.eclats.length === 3) return [l('porte')]; if (!p.appris && !p.eclats.length) return [l('village')]; return (Object.keys(ECLATS) as EclatId[]).filter(e => !p.eclats.includes(e)).map(e => ({id: e, x: ECLATS[e].x, z: ECLATS[e].z}));
}
/** Les trois cloches : rend le nouvel état de la suite, et si elle est juste. */
export function sonner(suite: number[], i: number): {suite: number[]; juste: boolean} { const s = [...suite, i]; for (let k = 0; k < s.length; k++) if (s[k] !== ORDRE[k]) return {suite: i === ORDRE[0] ? [i] : [], juste: false}; return s.length === ORDRE.length ? {suite: [], juste: true} : {suite: s, juste: false}; }

const ANSELME = ['« Midi ? Il tient parce que l’anneau est cassé. Trois morceaux sont tombés dans la vallée. Le lac, le bois, la tour. »', '« Ramasse-les, et le jour finira. Je ne te dis pas que c’est une bonne idée. »', '« Les Sonneurs commençaient toujours par la plus grave. Ils disaient que l’aiguë, c’est pour refermer. »'];
/** Ce que les gens disent quand l'heure bouge enfin. Sans entrée ici, ils gardent leurs répliques de midi. */
const SOIR: Record<string, [string, string, string]> = {
  lavandiere: ['« Mon linge est sec. Mon linge est sec ! »', '« Je l’ai rentré. La première fois depuis… je ne sais plus compter. »', '« C’est donc ça, le noir. On voit mieux les fenêtres. »'],
  balayeuse: ['« L’ombre du seuil a bougé. Je l’ai balayée quand même. »', '« J’ai fini. Je peux m’asseoir, vous croyez ? »', '« Rentrez donc cette torche. Non. Gardez-la, finalement. »'],
  bucheron: ['« Il fait moins chaud. Ma pile va enfin servir. »', '« Ma pile descend ! Regardez-la descendre ! »', '« Bonne flambée ce soir. Un soir ! J’ai dit un soir. »'],
  'commere-1': ['« Le puits s’est tu quand la lumière a tourné. Ça ne me plaît pas. »', '« Il y a une corde, maintenant, dans le puits. Je ne l’ai pas mise. »', '« Si vous descendez, ne lui dites pas mon nom. »'],
  pecheur: ['« Ça a mordu ! Ça a mordu, et j’ai eu peur, j’ai lâché. »', '« Les gros montent le soir. Je l’avais oublié. »', '« Ne regardez pas le lac trop longtemps. Il finit par le remarquer. »'],
  'enfant-3': ['« Mon ombre est plus grande que toi ! »', '« On arrête de compter. On est fatigués. C’est bien, d’être fatigué. »', '« On n’a pas peur. On joue juste plus près de la maison. »'],
  ancien: ['« Ah. Tu en as ramené un. Je sens mes genoux. C’est l’après-midi. »', '« J’avais oublié cette couleur. J’avais oublié que j’avais oublié. »', '« Voilà, la nuit. Va à la citadelle, maintenant. Celui qui garde la porte t’attend depuis plus longtemps que moi. »'],
  marchande: ['« Trois pommes ont pourri. Je ne m’étais jamais sentie aussi riche. »', '« Deux pour le prix d’une, elles ne passeront pas la nuit. La nuit ! »', '« L’étal est fermé. Vous vous rendez compte ? Fermé. »'],
};
const FIN: Record<string, string> = {ancien: '« Demain, il y aura un demain. Tu nous as fait un drôle de cadeau. »', lavandiere: '« Demain, je relave tout. Exprès. »', marchande: '« Repassez demain. J’adore dire ça. »'};
export function replique(id: string, dit: string[], n: number, p: Partie): string {
  if (p.fini && FIN[id]) return FIN[id]; const e = Math.min(3, p.eclats.length); if (e && SOIR[id]) return SOIR[id][e - 1]; if (id === 'ancien') { const L = [...ANSELME, ...dit]; return L[n % L.length]; } return dit[n % dit.length];
}
