// Fait tourner un mode : module du bundle ou build séparée en iframe. Le mode ne connaît du cockpit que son contexte.
import type { ContexteMode, Mode, ModeMonte, Resultat } from './registry';
import { nettoyer } from './store';

export interface Appels { pret(): void; echec(): void; quitter(r?: Resultat): void; decouvrir(id: string): void; journal(texte: string): void }
export type Contexte = Omit<ContexteMode, 'quitter' | 'decouvrir'>;

// Un iframe émet aussi load pour les erreurs HTTP et les navigations bloquées.
// Ce contrôle ne concerne que les documents intégrés servis sur notre origine.
function documentIndisponible(f: HTMLIFrameElement) {
  const doc = f.contentDocument;
  if (!doc || doc.URL === 'about:blank') return true;
  const navigation = doc.defaultView?.performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
  if (navigation && navigation.responseStatus >= 400) return true;
  return !doc.scripts.length && !doc.body?.childElementCount && !doc.body?.textContent?.trim();
}

export class Lanceur {
  private monte?: ModeMonte; private stop?: () => void; private jeton = 0;
  constructor(private hote: HTMLElement) {}
  get actif() { return !!this.stop; }
  async lancer(mode: Mode, url: string | undefined, contexte: Contexte, a: Appels) {
    this.fermer();
    const jeton = ++this.jeton, vivant = () => jeton === this.jeton;
    const cadre = document.createElement('div'); cadre.className = 'cadre'; this.hote.append(cadre);
    this.stop = () => {
      const instance = this.monte;
      this.monte = undefined;
      try { instance?.demonter(); }
      finally { cadre.remove(); }
    };
    const quitter = (r?: unknown) => { if (vivant()) a.quitter(nettoyer(r)); };
    const decouvrir = (id: unknown) => { if (vivant() && typeof id === 'string') a.decouvrir(id); };
    const e = mode.entree;
    if (!url && e?.type === 'module') {
      const charge = await e.load().catch(err => { if (vivant()) throw err; });
      if (!charge) return;
      const m = charge.default;
      if (!vivant()) return;
      let monte: ModeMonte;
      try { monte = await m.mount(cadre, { ...contexte, quitter, decouvrir }); }
      catch (err) { if (vivant()) throw err; return; }
      if (!vivant()) { monte.demonter(); return; }
      this.monte = monte; a.pret(); return;
    }
    const src = url ?? (e?.type === 'iframe' ? e.src : undefined);
    if (!src) throw new Error('Aucune entrée pour ' + mode.id);
    const f = document.createElement('iframe'); f.title = mode.nom; f.allow = 'autoplay; fullscreen; gamepad'; f.src = src;
    const dire = (type: string, x: object = {}) => f.contentWindow?.postMessage({ type: 'outbinched:' + type, ...x }, '*');
    const vie = new AbortController();
    let salue = false;
    let attente: number | undefined;
    const ecoute = (ev: MessageEvent) => {
      if (!vivant() || ev.source !== f.contentWindow || typeof ev.data?.type !== 'string') return;
      const t = ev.data.type as string;
      if (t === 'outbinched:pret') { salue = true; clearTimeout(attente); this.hote.dataset.parle = ''; dire('bienvenue', { contexte }); a.journal(mode.id + ' : protocole reconnu'); }
      else if (t === 'outbinched:quitter') quitter(ev.data.resultat);
      else if (t === 'outbinched:decouvrir') decouvrir(ev.data.id);
    };
    addEventListener('message', ecoute, { signal: vie.signal });
    this.monte = {
      pause: () => dire('pause'), reprise: () => dire('reprise'),
      demonter: () => {
        vie.abort();
        clearTimeout(attente);
        // Retirer le cadre décharge son document, y compris pour une URL externe.
        f.remove();
      },
    };
    f.addEventListener('load', () => {
      if (!vivant()) return;
      if (!url && !salue && /^https?:$/.test(location.protocol) && documentIndisponible(f)) {
        a.echec();
        return;
      }
      a.pret();
      if (!vivant()) return;
      // Une panne d'un jeu servi chez nous se lit dans le journal de l'Atelier. Rien n'est modifié dans le jeu.
      try {
        const w = f.contentWindow as Window, o = { signal: vie.signal };
        w.addEventListener('error', (ev) => { if (ev.message) a.journal(mode.id + ' : erreur, ' + String(ev.message).slice(0, 160)); }, o);
        w.addEventListener('unhandledrejection', (ev) => a.journal(mode.id + ' : promesse rejetée, ' + String(ev.reason?.message ?? ev.reason).slice(0, 160)), o);
      } catch { /* autre origine : illisible, et c'est normal */ }
      f.focus();
      if (!salue) attente = window.setTimeout(() => {
        if (vivant() && !salue) a.journal(mode.id + ' : chargé, mais ne parle pas au cockpit');
      }, 3000);
    }, { once: true, signal: vie.signal });
    cadre.append(f);
  }
  pause() { this.monte?.pause?.(); }
  reprise() { this.monte?.reprise?.(); }
  fermer() { this.jeton++; delete this.hote.dataset.parle; const s = this.stop; this.stop = undefined; try { s?.(); } catch (e) { console.error(e); } }
}
