// Fait tourner un mode : module du bundle ou build séparée en iframe. Le mode ne connaît du cockpit que son contexte.
import type { ContexteMode, Mode, ModeMonte, Resultat } from './registry';
import { nettoyer } from './store';

export interface Appels { pret(): void; quitter(r?: Resultat): void; decouvrir(id: string): void; journal(texte: string): void }
export type Contexte = Omit<ContexteMode, 'quitter' | 'decouvrir'>;

export class Lanceur {
  private monte?: ModeMonte; private stop?: () => void; private jeton = 0;
  constructor(private hote: HTMLElement) {}
  get actif() { return !!this.stop; }
  async lancer(mode: Mode, url: string | undefined, contexte: Contexte, a: Appels) {
    this.fermer();
    const jeton = ++this.jeton, vivant = () => jeton === this.jeton;
    const cadre = document.createElement('div'); cadre.className = 'cadre'; this.hote.append(cadre);
    this.stop = () => { this.monte?.demonter(); this.monte = undefined; cadre.remove(); };
    const quitter = (r?: unknown) => { if (vivant()) a.quitter(nettoyer(r)); };
    const decouvrir = (id: unknown) => { if (vivant() && typeof id === 'string') a.decouvrir(id); };
    const e = mode.entree;
    if (!url && e?.type === 'module') {
      const { default: m } = await e.load();
      if (!vivant()) return;
      const monte = await m.mount(cadre, { ...contexte, quitter, decouvrir });
      if (!vivant()) { monte.demonter(); return; }
      this.monte = monte; a.pret(); return;
    }
    const src = url ?? (e?.type === 'iframe' ? e.src : undefined);
    if (!src) throw new Error('Aucune entrée pour ' + mode.id);
    const f = document.createElement('iframe'); f.title = mode.nom; f.allow = 'autoplay; fullscreen; gamepad'; f.src = src;
    const dire = (type: string, x: object = {}) => f.contentWindow?.postMessage({ type: 'outbinched:' + type, ...x }, '*');
    let salue = false;
    const ecoute = (ev: MessageEvent) => {
      if (ev.source !== f.contentWindow || typeof ev.data?.type !== 'string') return;
      const t = ev.data.type as string;
      if (t === 'outbinched:pret') { salue = true; this.hote.dataset.parle = ''; dire('bienvenue', { contexte }); a.journal(mode.id + ' : protocole reconnu'); }
      else if (t === 'outbinched:quitter') quitter(ev.data.resultat);
      else if (t === 'outbinched:decouvrir') decouvrir(ev.data.id);
    };
    addEventListener('message', ecoute);
    this.monte = { pause: () => dire('pause'), reprise: () => dire('reprise'), demonter: () => removeEventListener('message', ecoute) };
    f.addEventListener('load', () => { if (!vivant()) return; a.pret(); f.focus(); setTimeout(() => { if (vivant() && !salue) a.journal(mode.id + ' : chargé, mais ne parle pas au cockpit'); }, 3000); }, { once: true });
    cadre.append(f);
  }
  pause() { this.monte?.pause?.(); }
  reprise() { this.monte?.reprise?.(); }
  fermer() { this.jeton++; delete this.hote.dataset.parle; const s = this.stop; this.stop = undefined; try { s?.(); } catch (e) { console.error(e); } }
}
