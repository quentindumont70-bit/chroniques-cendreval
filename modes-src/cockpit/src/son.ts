// Tout le son est synthétisé : nappe de grands fonds, un motif par mode, et le break du Vacarme.
import type { Mode } from './registry';

const RE = 146.83;
export class Son {
  private c?: AudioContext; private maitre!: GainNode; private echo!: DelayNode; private bruit!: AudioBuffer;
  private silence = false;
  get disponible() { return this.c?.state === "running"; }
  private boucle = 0; private vol = 0.7; private muet = false; private vise?: Mode; private pas = 0; private prochain = 0;
  /** À appeler depuis un geste : les navigateurs refusent le son avant. */
  reveiller() {
    if (this.silence) return;
    if (this.c) { if (this.c.state !== 'running' && this.c.state !== 'closed') void this.c.resume().catch(() => {}); return; }
    try { this.c = new AudioContext(); } catch { return; }
    const c = this.c; this.maitre = c.createGain(); this.maitre.gain.value = 0;
    const comp = c.createDynamicsCompressor(); this.maitre.connect(comp).connect(c.destination);
    this.echo = c.createDelay(1); this.echo.delayTime.value = 0.375; const fb = c.createGain(); fb.gain.value = 0.42; const lp = c.createBiquadFilter(); lp.frequency.value = 1700;
    this.echo.connect(lp).connect(fb).connect(this.echo); lp.connect(this.maitre);
    this.bruit = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = this.bruit.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    for (const [f, g] of [[RE / 4, 0.16], [RE / 4 * 1.004, 0.13], [RE / 2 * 1.5, 0.035]]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; const q = c.createBiquadFilter(); q.frequency.value = 190; const a = c.createGain(); a.gain.value = g; const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 0.05 + g * 0.2; lg.gain.value = 80; l.connect(lg).connect(q.frequency); l.start(); o.connect(q).connect(a).connect(this.maitre); o.start(); }
    const n = c.createBufferSource(); n.buffer = this.bruit; n.loop = true; const q = c.createBiquadFilter(); q.type = 'bandpass'; q.frequency.value = 260; q.Q.value = 0.6; const a = c.createGain(); a.gain.value = 0.035; n.connect(q).connect(a).connect(this.maitre); n.start();
    this.regler(this.vol, this.muet);
    this.prochain = c.currentTime + 0.1;
  }
  regler(vol: number, muet: boolean) {
    this.vol = vol; this.muet = muet;
    if (!this.c) return;
    const actif = !muet && !this.silence && vol > 0;
    this.maitre.gain.setTargetAtTime(actif ? vol * .8 : 0, this.c.currentTime, .15);
    if (actif && !this.boucle) {
      this.prochain = this.c.currentTime + .1;
      this.boucle = window.setInterval(() => this.sequence(), 60);
    } else if (!actif && this.boucle) {
      clearInterval(this.boucle); this.boucle = 0;
    }
  }
  /** Un seul contexte, même après plusieurs plongées. */
  taire(oui: boolean) {
    if (this.silence === oui) return;
    this.silence = oui;
    const c = this.c;
    if (!c || c.state === 'closed') return;
    this.regler(this.vol, this.muet);
    if (oui) this.maitre.gain.setValueAtTime(0, c.currentTime);
    void (oui ? c.suspend() : c.resume()).catch(() => {});
  }
  private note(demi: number, quand: number, timbre: Mode['motif']['timbre'], force = 0.12) {
    const c = this.c!, o = c.createOscillator(), g = c.createGain(), f = RE * 2 * 2 ** (demi / 12); const t = { verre: ['sine', 1.4, 0.004], corde: ['triangle', 0.7, 0.004], cuivre: ['sawtooth', 0.55, 0.03], souffle: ['sine', 1.9, 0.22] }[timbre] as [OscillatorType, number, number];
    o.type = t[0]; o.frequency.value = timbre === 'cuivre' ? f / 2 : f; const q = c.createBiquadFilter(); q.frequency.value = timbre === 'cuivre' ? 900 : 4200;
    g.gain.setValueAtTime(0, quand); g.gain.linearRampToValueAtTime(force, quand + t[2]); g.gain.exponentialRampToValueAtTime(0.0008, quand + t[1]);
    o.connect(q).connect(g); g.connect(this.maitre); g.connect(this.echo); o.start(quand); o.stop(quand + t[1] + 0.05);
    if (timbre === 'verre') { const p = c.createOscillator(), h = c.createGain(); p.frequency.value = f * 2.76; h.gain.setValueAtTime(force * 0.35, quand); h.gain.exponentialRampToValueAtTime(0.0006, quand + 0.4); p.connect(h).connect(this.maitre); p.start(quand); p.stop(quand + 0.45); }
  }
  private frappe(quand: number, quoi: 'grosse' | 'caisse' | 'charley', force = 1) {
    const c = this.c!, g = c.createGain(); g.connect(this.maitre);
    if (quoi === 'grosse') { const o = c.createOscillator(); o.frequency.setValueAtTime(150, quand); o.frequency.exponentialRampToValueAtTime(44, quand + 0.12); g.gain.setValueAtTime(0.4 * force, quand); g.gain.exponentialRampToValueAtTime(0.001, quand + 0.2); o.connect(g); o.start(quand); o.stop(quand + 0.22); return; }
    const n = c.createBufferSource(); n.buffer = this.bruit; const q = c.createBiquadFilter(); q.type = quoi === 'caisse' ? 'bandpass' : 'highpass'; q.frequency.value = quoi === 'caisse' ? 1900 : 7500; q.Q.value = 0.7;
    const d = quoi === 'caisse' ? 0.13 : 0.035; g.gain.setValueAtTime((quoi === 'caisse' ? 0.3 : 0.08) * force, quand); g.gain.exponentialRampToValueAtTime(0.001, quand + d); n.connect(q).connect(g); n.start(quand, Math.random()); n.stop(quand + d + 0.02);
  }
  private sequence() {
    const c = this.c!; if (c.state !== 'running' || this.silence || this.muet || !this.vol) return; if (this.prochain < c.currentTime - 0.5) this.prochain = c.currentTime;
    const m = this.vise, r = m?.motif.rythme, noire = r === 'break' ? 60 / 172 : 60 / 84, pas = noire / 4;
    while (this.prochain < c.currentTime + 0.15) {
      const p = this.pas % 32, t = this.prochain;
      if (r === 'break') { // amen, puis haché une mesure sur deux
        const h = p >= 16, i = h && Math.random() < 0.35 ? [0, 4, 7, 9][Math.floor(Math.random() * 4)] : p % 16, f = 0.55;
        if ([0, 2, 10, 11].includes(i)) this.frappe(t, 'grosse', f); if ([4, 12].includes(i)) this.frappe(t, 'caisse', f); if ([7, 9, 15].includes(i)) this.frappe(t, 'caisse', f * 0.35); if (i % 2 === 0) this.frappe(t, 'charley', f);
        if (h && p > 28) this.frappe(t + pas / 2, 'caisse', f * 0.4);
      } else if (r === 'tambour') { if ([0, 3, 6, 8, 11, 14].includes(p % 16)) this.frappe(t, 'grosse', p % 16 ? 0.35 : 0.6); if (p % 16 === 12) this.frappe(t, 'caisse', 0.3); }
      if (m && p % 32 === 0) m.motif.notes.forEach((n, i) => this.note(n - (i === 0 ? 12 : 0), t + i * pas * 3, m.motif.timbre, 0.045));
      this.pas++; this.prochain += pas;
    }
  }
  viser(m: Mode) { if (this.vise?.id === m.id) return; this.vise = m; this.pas = 1; if (!this.c || this.silence || this.muet || !this.vol) return; this.prochain = Math.max(this.prochain, this.c.currentTime + 0.05); m.motif.notes.forEach((n, i) => this.note(n, this.c!.currentTime + i * 0.09, m.motif.timbre)); }
  clic() { if (this.c && !this.silence && !this.muet && this.vol) { const t = this.c.currentTime; this.frappe(t, 'charley', 1.6); this.note(24, t, 'corde', 0.04); } }
  private glisse(de: number, a: number, duree: number, force: number) { const c = this.c; if (!c) return; const t = c.currentTime, n = c.createBufferSource(); n.buffer = this.bruit; n.loop = true; const q = c.createBiquadFilter(); q.type = 'bandpass'; q.Q.value = 1.4; q.frequency.setValueAtTime(de, t); q.frequency.exponentialRampToValueAtTime(a, t + duree); const g = c.createGain(); g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(force, t + duree * 0.7); g.gain.linearRampToValueAtTime(0.0001, t + duree); n.connect(q).connect(g).connect(this.maitre); n.start(t); n.stop(t + duree); }
  plonger() { this.glisse(200, 2600, 1.2, 0.5); if (this.c) this.frappe(this.c.currentTime, 'grosse', 1); }
  remonter() { this.glisse(2200, 180, 0.9, 0.35); }
  gronder() { this.glisse(60, 420, 3.2, 0.9); }
  reveler(m: Mode) { if (!this.c) return; const t = this.c.currentTime; this.frappe(t, 'grosse', 1.4); [...m.motif.notes, 19, 24].forEach((n, i) => this.note(n, t + i * 0.13, 'verre', 0.14)); }
}
