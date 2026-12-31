// Le journal de bord : un livre ouvert, qui ne raconte que ce qui s'est vraiment passé dans ce navigateur.
import type { Mode } from './registry';
import { lignes, lireVallee } from './recit';
import type { Magasin } from './store';
import { vignette } from './vignettes';

export class Carnet {
  private livre = document.createElement('dialog'); private choix = ''; private origine?: Element | null;
  constructor(private mag: Magasin, private stockage: Storage | undefined, private aller: (m: Mode) => void, private libelle: (m: Mode) => string, private fini: () => void = () => {}, private ouvertDev = false) {
    const d = this.livre; d.id = 'carnet'; d.setAttribute('aria-label', 'Journal de bord');
    for (const t of ['keydown', 'pointerdown'] as const) d.addEventListener(t, (e) => e.stopPropagation());
    d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
    d.addEventListener('close', () => { const o = this.origine as HTMLElement | null; if (o?.isConnected) o.focus({ preventScroll: true }); this.fini(); });
    document.body.append(d);
  }
  get ouvert() { return this.livre.open; }
  fermer() { this.livre.close(); }
  ouvrir(id: string) { if (this.ouvert) return; this.origine = document.activeElement; this.choix = id; this.dessiner(); this.livre.showModal(); this.livre.querySelector<HTMLElement>('[aria-current=true]')?.focus(); }
  private dessiner() {
    const el = <K extends keyof HTMLElementTagNameMap>(n: K, texte = '', cl = '') => { const e = document.createElement(n); e.textContent = texte; if (cl) e.className = cl; return e; };
    const vus = this.mag.catalogue(this.ouvertDev), m = vus.find((x) => x.id === this.choix) ?? vus[0], v = lireVallee(this.stockage), n = (x: Mode) => this.mag.s.visites[x.id] ?? 0;
    const gauche = el('section', '', 'page'), droite = el('section', '', 'page detail'), haut = this.livre.querySelector('.liste')?.scrollTop ?? 0;
    const jeux = vus.filter((x) => x.etat === 'jouable'), faits = jeux.filter((x) => n(x)).length;
    gauche.append(el('h2', 'Journal de bord'), el('p', faits + ' exploré' + (faits > 1 ? 's' : '') + ' sur ' + jeux.length + ' jouables', 'bilan')); const ul = el('ul', '', 'liste');
    for (const x of vus) { const li = el('li'), b = el('button'); b.type = 'button'; b.classList.toggle('attente', x.etat !== 'jouable'); b.style.setProperty('--c', x.lueur); b.append(el('span', x.nom), el('small', x.etat !== 'jouable' ? 'à observer' : n(x) ? '×' + n(x) : 'jouable')); b.setAttribute('aria-current', String(x === m)); b.onclick = () => { this.choix = x.id; this.dessiner(); this.livre.querySelector<HTMLElement>('[aria-current=true]')?.focus({ preventScroll: true }); }; li.append(b); ul.append(li); }
    gauche.append(ul);
    const go = el('button', this.libelle(m), 'go'), ferme = el('button', 'Fermer', 'ferme'); go.type = ferme.type = 'button'; go.onclick = () => { this.livre.close(); this.aller(m); }; ferme.onclick = () => this.livre.close();
    const notes = el('ul', '', 'notes'); for (const t of lignes(m, this.mag, v)) notes.append(el('li', t));
    const texte = el('div', '', 'lecture');
    const portrait = el('figure', '', 'portrait'); portrait.style.setProperty('--c', m.lueur); portrait.append(vignette(m.id));
    texte.append(portrait, el('p', m.genre, 'genre'), el('h3', m.nom), el('p', m.accroche), notes);
    droite.append(texte, go);
    this.livre.replaceChildren(gauche, droite, ferme); ul.scrollTop = haut;
  }
}
