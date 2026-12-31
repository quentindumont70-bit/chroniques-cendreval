// L'établi du développeur. Absent de la build joueur.
import type { Cockpit } from './main';
import { MODES, parId, type Mode } from './registry';
import { CLE, lire, neuve, urlSure } from './store';

type Enfant = Node | string;
function el<K extends keyof HTMLElementTagNameMap>(n: K, p: Record<string, unknown> = {}, ...e: Enfant[]): HTMLElementTagNameMap[K] { const x = document.createElement(n); Object.assign(x, p); x.append(...e); return x; }
const bouton = (t: string, f: () => void, cl = '', presse?: boolean) => { const b = el('button', { type: 'button', textContent: t, className: cl, onclick: f }); if (presse !== undefined) b.setAttribute('aria-pressed', String(presse)); return b; };
const ETATS = { jouable: 'jouable', attendu: 'à brancher', concept: 'idée' };

export class Atelier {
  private journal = el('pre', { id: 'journal' }); private ips = el('span', { className: 'note' }); private message = '';
  constructor(private c: Cockpit, private hote: HTMLElement) { this.dessiner(); }
  montrer(o: boolean, dessiner = true) {
    this.hote.hidden = !o;
    if (!o) this.hote.replaceChildren();
    else if (dessiner) this.dessiner();
  }
  dessinerJournal() { this.journal.textContent = this.c.journal.join('\n') || 'Rien pour l’instant.'; }
  dessinerIps() {
    this.ips.textContent = this.c.ips + ' i/s'; const i = this.c.r.info, p = this.c.px;
    this.mesures.textContent = [p.mesure.appels + ' appels', p.mesure.triangles.toLocaleString('fr-FR') + ' triangles', i.memory.geometries + ' géométries', i.memory.textures + ' textures', 'scène ' + p.cible.width + ' × ' + p.cible.height].join(' · ');
  }
  private mesures = el('p', { id: 'at-mesures', className: 'note' });
  private controle = new Map<string, string>(); private enControle = false;
  /** Demande chaque entrée au serveur, comme le fera le lancement, sans ouvrir le jeu ni compter de visite. */
  private async verifier() {
    if (this.enControle) return; this.enControle = true; this.controle.clear();
    const jeux = MODES.filter((m) => m.etat === 'jouable' && !m.outil); for (const m of jeux) this.controle.set(m.id, '…'); this.dessiner();
    await Promise.all(jeux.map(async (m) => {
      if (m.entree?.type !== 'iframe') { this.controle.set(m.id, 'intégré'); return; }
      const t = performance.now();
      try { const r = await fetch(m.entree.src, { cache: 'no-store', signal: AbortSignal.timeout(20000) }), o = (await r.blob()).size; this.controle.set(m.id, r.ok && o ? 'OK · ' + Math.max(1, Math.round(o / 1024)).toLocaleString('fr-FR') + ' Ko · ' + Math.round(performance.now() - t) + ' ms' : r.ok ? 'page vide' : 'erreur ' + r.status); }
      catch { this.controle.set(m.id, 'injoignable'); }
    }));
    const bons = [...this.controle.values()].filter((v) => v === 'intégré' || v.startsWith('OK')).length; this.c.noter('Entrées : ' + bons + ' sur ' + jeux.length + ' répondent'); this.enControle = false; this.dessiner();
  }
  dessiner() {
    if (this.hote.hidden) return;
    const c = this.c, s = c.mag.s, m = parId.get(c.vise)!, h = this.hote, haut = h.scrollTop, actif = document.activeElement?.closest('#atelier') ? [...h.querySelectorAll('button,select,input,textarea')].indexOf(document.activeElement!) : -1;
    const vus = new Set(c.mag.visibles()), secrets = MODES.filter((x) => x.acces === 'secret' && !x.outil).map((x) => x.id);
    const prereglage = (n: string, d: string[]) => bouton(n, () => c.mag.changer((x) => { x.decouverts = d; x.enAttente = []; }), '', s.decouverts.length === d.length && d.every((i) => s.decouverts.includes(i)));
    const ligne = (x: Mode) => { const li = el('li', { className: x.id === c.vise ? 'vise' : '' }, bouton(x.nom, () => { if (x.outil || x.id === 'campagne') { c.fantomes = true; c.composer(); } c.viser(x.id); }), el('span', { className: x.etat, textContent: s.branchements[x.id] ? 'URL posée' : ETATS[x.etat] }));
      if (x.acces === 'secret' && !x.outil) li.append(bouton(vus.has(x) ? 'Trouvé' : 'Caché', () => (vus.has(x) ? c.mag.cacher(x.id) : c.mag.changer((q) => { q.decouverts.push(x.id); })), '', vus.has(x))); else li.append(el('span', { textContent: x.outil ? 'outil' : 'connu' })); return li; };
    const url = el('input', { id: 'at-url', type: 'text', value: s.branchements[m.id] ?? '', placeholder: m.entree?.type === 'iframe' ? m.entree.src : 'https://…', autocapitalize: 'off', spellcheck: false });
    const poser = () => { const v = url.value.trim(); if (v && !urlSure(v)) { this.message = 'Adresse refusée : http(s) ou chemin relatif seulement.'; this.dessiner(); return; } this.message = v ? 'Branché. Ce lien ne sert que quand l’atelier est ouvert.' : 'Débranché.'; c.mag.changer((x) => { if (v) x.branchements[m.id] = v; else delete x.branchements[m.id]; }); };
    const zone = el('textarea', { id: 'at-etat', value: JSON.stringify(s), spellcheck: false }); zone.setAttribute('aria-label', 'État du cockpit en JSON');
    h.replaceChildren(
      el('div', { className: 'tete' }, el('h2', { textContent: 'Atelier' }), this.ips, bouton(c.lieu === 'surface' ? 'Retour carte' : 'Retour cabine', () => { c.ouvrirAtelier(false); document.getElementById('ouvrir-atelier')?.focus(); }, 'fort')),
      el('p', { className: 'note', textContent: 'F2 ferme les outils. Les états simulés restent indépendants du libre accès aux globes.' }),
      el('h2', { textContent: m.nom }),
      el('p', { className: 'note', textContent: ETATS[m.etat] + ' · ' + m.genre }),
      ...(m.options ?? []).map((o) => { const l = el('select', { id: 'at-' + o.id }, ...o.choix.map((x) => el('option', { value: x.id, textContent: x.nom }))); l.value = s.options[m.id]?.[o.id] ?? o.defaut; l.onchange = () => c.mag.changer((x) => { (x.options[m.id] ??= {})[o.id] = l.value; }); return el('label', {}, o.nom, l); }),
      el('div', { className: 'rang' }, bouton(c.branche(m) ? 'Lancer sans transition' : 'Voir le globe', () => c.plonger(true), c.branche(m) ? 'fort' : ''), ...(m.acces === 'secret' && !m.outil ? [bouton('Rejouer la découverte', () => c.rejouer(m.id))] : [bouton('Porte d’entrée', () => c.mag.changer((x) => { if (m.acces === 'connu') x.porte = m.id; }), '', s.porte === m.id)])),
      el('label', {}, 'Brancher une page', url), el('div', { className: 'rang' }, bouton('Brancher', poser), bouton('Débrancher', () => { url.value = ''; poser(); })), el('p', { className: 'note', textContent: this.message }),
      el('h2', { textContent: 'Contrôle' }), this.mesures,
      el('div', { className: 'rang' }, bouton(this.enControle ? 'Contrôle en cours…' : 'Vérifier les ' + MODES.filter((x) => x.etat === 'jouable' && !x.outil).length + ' jeux', () => void this.verifier())),
      ...(this.controle.size ? [el('ul', { id: 'at-controle' }, ...[...this.controle].map(([id, v]) => el('li', {}, parId.get(id)!.nom, el('span', { className: v === 'intégré' || v.startsWith('OK') ? 'jouable' : v === '…' ? '' : 'rate', textContent: v }))))] : []),
      el('h2', { textContent: 'Progression simulée' }),
      el('div', { className: 'rang' }, prereglage('Début', []), prereglage('Une découverte', ['bazar']), prereglage('Cinq découvertes', ['bazar', 'fosse', 'ascension', 'role-critique', 'accalmie']), prereglage('Tout trouvé', secrets)),
      el('div', { className: 'rang' }, bouton('Afficher aussi les outils et archives', () => { c.fantomes = !c.fantomes; c.composer(); c.afficher(); }, '', c.fantomes)),
      el('h2', { textContent: 'Les ' + MODES.length + ' entrées' }), el('ul', {}, ...c.mag.tous().map(ligne)),
      el('h2', { textContent: 'État du cockpit' }), el('p', { className: 'note', textContent: 'Clé ' + CLE + '. Les sauvegardes du jeu ne sont pas touchées.' }), zone,
      el('div', { className: 'rang' }, bouton('Appliquer', () => { try { const n = lire(JSON.parse(zone.value)); c.mag.changer((x) => Object.assign(x, n)); c.noter('État appliqué'); } catch { c.noter('JSON illisible, rien changé'); } }), bouton('Copier', () => { navigator.clipboard.writeText(zone.value).then(() => c.noter('État copié'), () => { zone.select(); c.noter('Copie refusée : texte sélectionné'); }); }), bouton('Repartir de zéro', () => c.mag.changer((x) => Object.assign(x, neuve())))),
      el('h2', { textContent: 'Journal' }), this.journal);
    this.dessinerJournal(); this.dessinerIps(); h.scrollTop = haut; if (actif >= 0) (h.querySelectorAll('button,select,input,textarea')[actif] as HTMLElement | undefined)?.focus({ preventScroll: true });
    this.message = '';
  }
}
