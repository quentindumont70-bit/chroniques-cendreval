import * as THREE from 'three';
import { Abysse } from './abysse';
import { Cabine } from './cabine';
import { Globe } from './globes';
import { Lanceur } from './lanceur';
import { logo } from './logo';
import { Pixel } from './pixel';
import { optionsPour, parId, type Mode, type Resultat } from './registry';
import { Son } from './son';
import { Magasin } from './store';
import { chaine, R, Tentacule } from './tentacule';
import type { Atelier } from './atelier';

declare const ATELIER: boolean;
THREE.ColorManagement.enabled = false;

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const doux = (k: number) => k * k * (3 - 2 * k), borne = THREE.MathUtils.clamp, mix = THREE.MathUtils.lerp;
const calme = matchMedia('(prefers-reduced-motion:reduce)');

interface Piece { mode: Mode; globe: Globe; nacelle: THREE.Group; tent?: Tentacule; ch?: ReturnType<typeof chaine>; angle: number; leve: number; choix: number; y: number; r: number }
type Etat = 'cabine' | 'plongee' | 'mode' | 'retour' | 'approche' | 'decouverte';

let stockage: Storage | undefined;
try { stockage = window.localStorage; stockage.getItem('x'); } catch { stockage = undefined; }

/** Options et carnet : deux petits scripts posés à côté de la page. Le cockpit tourne aussi sans eux. */
declare global { interface Window {
  CockpitOptions?: { connect(c: unknown): { dimensionner(l: number, h: number, dpr: number): void; mount(): void }; fallback(): void };
  PlayerHub?: { mount(mag: Magasin, c?: unknown): void; readonly active: boolean };
} }
const CLE_VOLUME = 'outbinched-cockpit-volume-v1';
function lireVolume(defaut: number) { try { const v = stockage?.getItem(CLE_VOLUME); if (typeof v === 'string' && /^(?:100|[0-9]{1,2})$/.test(v)) return Number(v) / 100; } catch { /* stockage refusé */ } return defaut; }

export class Cockpit {
  mag = new Magasin(stockage);
  volumeCabine = lireVolume(this.mag.s.volume);
  graphics?: ReturnType<NonNullable<Window['CockpitOptions']>['connect']>;
  son = new Son();
  etat: Etat = 'cabine';
  vise: string;
  atelierOuvert = false;
  fantomes = true;
  ips = 0;
  journal: string[] = [];
  atelier?: Atelier;
  temps = 0;
  r: THREE.WebGLRenderer; px: Pixel; private scene = new THREE.Scene(); private cam = new THREE.PerspectiveCamera(42, 1, 0.05, 120);
  private abysse = new Abysse(); private cabine = new Cabine(); private pieces: Piece[] = [];
  private cap = 0; private tang = 0; private ecart = 0; private monte = 0; private large = true; private secousse = 0;
  private depuis = 0; private tourne = 0; private tourneV = 0; private lanceur = new Lanceur($('hote')); private plein = 0; private piece?: Piece; private approche = 0; private apres?: () => void;

  constructor() {
    this.r = new THREE.WebGLRenderer({ canvas: $<HTMLCanvasElement>('vue'), antialias: false, powerPreference: 'high-performance' });
    this.r.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.px = new Pixel(this.r);
    this.graphics = window.CockpitOptions?.connect(this);
    const porte = this.mag.s.porte === 'campagne' ? 'brawls' : this.mag.s.porte;
    this.vise = this.mag.s.dernier === 'campagne' ? 'brawls' : parId.get(this.mag.s.dernier) && this.mag.visibles().some((m) => m.id === this.mag.s.dernier) ? this.mag.s.dernier : porte;
    this.cam.rotation.order = 'YXZ'; this.cam.add(this.cabine.groupe); this.scene.add(this.abysse.groupe, this.cam);
    logo($<HTMLCanvasElement>('logo'));
    this.composer(); this.cap = this.pieces.find((p) => p.mode.id === this.vise)?.angle ?? 0;
    this.mag.suivre(() => { this.composer(); this.afficher(); });
    this.brancherCommandes(); this.dimensionner(); this.afficher();
    addEventListener('resize', () => this.dimensionner());
  }

  liste(): Mode[] { return this.atelierOuvert && this.fantomes ? this.mag.tous() : this.mag.visibles(); }
  noter(t: string) { this.journal.unshift(new Date().toLocaleTimeString('fr-FR') + '  ' + t); this.journal.length = Math.min(this.journal.length, 30); this.atelier?.dessinerJournal(); }

  /** Aligne les globes présents sur la liste visible. Un mode caché n'existe nulle part dans la scène. */
  composer() {
    const l = this.liste();
    this.pieces = this.pieces.filter((p) => { if (l.includes(p.mode)) return true; this.scene.remove(p.nacelle); p.globe.liberer(); p.tent?.liberer(); return false; });
    l.forEach((mode, i) => {
      let p = this.pieces.find((q) => q.mode === mode); const angle = i * 0.375;
      if (!p) {
        const globe = new Globe(mode.decor, mode.lueur), nacelle = new THREE.Group(); globe.groupe.scale.setScalar(R); nacelle.add(globe.groupe);
        p = { mode, globe, nacelle, angle, leve: 1, choix: 0, y: Math.sin(i * 2.4) * 0.55, r: 9.6 + Math.cos(i * 1.9) * 0.9 };
        if (mode.acces === 'secret') { p.tent = new Tentacule(mode.id.length * 7 + mode.nom.charCodeAt(2), mode.lueur); nacelle.add(p.tent.groupe); } else { p.ch = chaine(mode.lueur); nacelle.add(p.ch.groupe); }
        this.scene.add(nacelle); this.pieces.push(p);
      }
      p.angle = angle;
    });
    if (!l.some((m) => m.id === this.vise)) this.vise = l[0].id;
    const secrets = [...parId.values()].filter((m) => m.acces === 'secret' && !m.outil).length;
    this.plein = this.mag.s.decouverts.length / secrets;
    this.abysse.presence = borne(this.plein * 1.2, 0, 1); this.abysse.oeil = this.plein >= 1 ? 1 : 0;
  }

  viser(id: string) {
    if (this.etat !== 'cabine' || id === this.vise || !this.liste().some((m) => m.id === id)) return;
    this.vise = id; this.mag.s.dernier = id; this.tourneV = 0; this.son.viser(parId.get(id)!);
    $('fiche').classList.add('tourne'); clearTimeout(this.tourne); this.tourne = window.setTimeout(() => { this.afficher(); $('fiche').classList.remove('tourne'); }, calme.matches ? 0 : 200);
    this.dessinerPastilles(); this.atelier?.dessiner();
  }
  voisin(d: number) { const l = this.liste(), i = l.findIndex((m) => m.id === this.vise); this.viser(l[(i + d + l.length) % l.length].id); }

  afficher() {
    const m = parId.get(this.vise)!, s = this.mag.s;
    document.documentElement.style.setProperty('--lueur', m.lueur);
    $('genre').textContent = m.genre; $('nom').textContent = m.nom; $('accroche').textContent = m.accroche;
    const res = s.resultats[m.id], v = s.visites[m.id] ?? 0;
    $('souvenir').textContent = res ? ['Dernière fois : ' + (res.titre ?? 'terminé'), res.score !== undefined ? res.score.toLocaleString('fr-FR') + ' points' : '', res.texte].filter(Boolean).join(', ') : v > 1 ? v + ' plongées' : '';
    const o = $('options'); o.replaceChildren();
    for (const op of m.options ?? []) {
      if (op.atelier) continue;
      const f = document.createElement('fieldset'), l = document.createElement('legend'), c = document.createElement('div'); c.className = 'choix'; l.textContent = op.nom; f.append(l, c);
      for (const ch of op.choix) { const b = document.createElement('button'); b.type = 'button'; b.textContent = ch.nom; b.setAttribute('aria-pressed', String((s.options[m.id]?.[op.id] ?? op.defaut) === ch.id)); b.onclick = () => { this.son.clic(); this.mag.changer((x) => { (x.options[m.id] ??= {})[op.id] = ch.id; }); $('options').querySelectorAll('button')[op.choix.indexOf(ch)]?.focus(); }; c.append(b); }
      o.append(f);
    }
    $('plonger').textContent = this.branche(m) ? 'Jouer' : 'Voir le globe';
    const son = $('son'), actif = !s.muet; son.textContent = actif ? 'Son activé' : 'Son coupé'; son.setAttribute('aria-pressed', String(actif));
    this.dessinerPastilles(); this.atelier?.dessiner();
  }
  private dessinerPastilles() {
    const vus = new Set(this.mag.visibles());
    $('pastilles').replaceChildren(...this.liste().map((m) => { const b = document.createElement('button'); b.type = 'button'; b.style.setProperty('--c', m.lueur); b.setAttribute('aria-label', m.nom); b.title = m.nom; b.setAttribute('aria-current', String(m.id === this.vise)); if (!vus.has(m)) b.className = 'cache'; b.onclick = () => this.viser(m.id); return b; }));
  }

  /** URL posée à l'atelier (seulement si l'atelier est ouvert), sinon entrée du registre si le mode est jouable. */
  private url(m: Mode) { return ATELIER && this.atelierOuvert ? this.mag.s.branchements[m.id] : undefined; }
  branche(m: Mode) { return m.etat === 'jouable' || !!this.url(m); }

  private passer(e: Etat) { this.etat = e; this.depuis = this.temps; $('interface').classList.toggle('efface', e === 'plongee' || e === 'mode' || e === 'retour'); $('fiche').hidden = $('reglette').hidden = e !== 'cabine'; $('approche').hidden = e !== 'approche'; if (this.atelier) this.atelier.montrer(this.atelierOuvert && e === 'cabine'); }

  plonger(direct = false) {
    if (this.etat !== 'cabine') return;
    const m = parId.get(this.vise)!, url = this.url(m); this.piece = this.pieces.find((p) => p.mode === m);
    if (!this.branche(m)) { this.tourneV = 0; $('approche-texte').textContent = 'Ce monde n’est pas encore ouvert. Fais-le tourner en attendant.'; this.passer('approche'); this.son.clic(); $('reculer').focus({ preventScroll: true }); return; }
    const contexte = { mode: { id: m.id, nom: m.nom }, options: optionsPour(m, this.mag.s.options[m.id] ?? {}, this.atelierOuvert), atelier: this.atelierOuvert, volume: this.mag.s.muet ? 0 : this.volumeCabine, mouvementReduit: calme.matches };
    this.mag.s.dernier = m.id; this.passer('plongee'); this.son.plonger();
    if (direct) this.depuis -= 9;
    this.apres = () => {
      this.passer('mode'); $('hote').hidden = false; $('hote').dataset.mode = m.id; this.son.taire(true);
      const rate = (e: unknown) => { console.error(e); this.noter(m.id + ' : échec du chargement'); this.rentrer(); this.dire('Ce monde n’a pas répondu.'); };
      this.lanceur.lancer(m, url, contexte, {
        pret: () => { this.noter(m.id + ' : lancé'); this.mag.changer((s) => { s.visites[m.id] = (s.visites[m.id] ?? 0) + 1; }); },
        quitter: (res) => { if (res) this.mag.changer((s) => { s.resultats[m.id] = res; }); this.noter(m.id + ' : fini' + (res ? ' ' + JSON.stringify(res) : '')); this.rentrer(); },
        decouvrir: (id) => this.noter(this.mag.signaler(id) ? id + ' : découvert pendant ' + m.id : id + ' : découverte ignorée'),
        journal: (t) => this.noter(t),
      }).catch(rate);
    };
  }
  rentrer(res?: Resultat) { if (this.etat !== 'mode') return; void res; this.lanceur.fermer(); $('hote').hidden = true; this.son.taire(false); this.son.remonter(); this.passer('retour'); $('plonger').focus({ preventScroll: true }); }
  reculer() { if (this.etat === 'approche') { this.passer('cabine'); this.son.clic(); $('plonger').focus({ preventScroll: true }); } }
  private tAnnonce = 0;
  dire(t: string, duree = 2600) { const a = $('annonce'); a.textContent = t; a.classList.add('la'); clearTimeout(this.tAnnonce); this.tAnnonce = window.setTimeout(() => a.classList.remove('la'), duree); }

  /** Un mode vient d'être découvert : la cabine se tait, quelque chose remonte. */
  private decouvrir() {
    const id = this.mag.s.enAttente[0]; if (!id) return;
    this.mag.reveler(); this.vise = id; this.mag.s.dernier = id; this.piece = this.pieces.find((p) => p.mode.id === id)!; this.piece.leve = 0;
    this.passer('decouverte'); this.son.gronder(); this.noter(id + ' : remonte'); this.composer(); this.afficher();
  }
  /** Rejoue la remontée d'un mode, depuis l'atelier. */
  rejouer(id: string) { if (this.etat !== 'cabine') return; this.mag.cacher(id); if (!this.mag.signaler(id)) this.noter(id + ' : pas un secret'); }
  ouvrirAtelier(o: boolean) { if (!this.atelier || this.etat !== 'cabine') return; this.atelierOuvert = o; $('ouvrir-atelier').setAttribute('aria-expanded', String(o)); document.body.classList.toggle('etabli', o); this.atelier.montrer(o); this.composer(); this.afficher(); this.dimensionner(); }

  private brancherCommandes() {
    const v = $('vue'), g = { id: -1, x: 0, y: 0, dx: 0, dernier: 0 }, premier = () => { if (!this.mag.s.muet) this.son.reveiller(); };
    addEventListener('pointerdown', premier); addEventListener('keydown', premier);
    v.addEventListener('pointerdown', (e) => { if (g.id >= 0) return; v.setPointerCapture(e.pointerId); Object.assign(g, { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dernier: e.clientX }); });
    v.addEventListener('pointermove', (e) => { if (e.pointerId !== g.id) return; g.dx = e.clientX - g.x; if (this.etat === 'approche') this.tourneV += (e.clientX - g.dernier) * 0.009; else if (this.etat === 'cabine') this.ecart = borne(-g.dx / innerWidth, -0.3, 0.3); g.dernier = e.clientX; });
    const fin = (e: PointerEvent) => {
      if (e.pointerId !== g.id) return; g.id = -1; this.ecart = 0; if (this.etat !== 'cabine') return;
      if (Math.abs(g.dx) > Math.min(70, innerWidth * 0.09)) return this.voisin(g.dx < 0 ? 1 : -1);
      if (e.type === 'pointerup' && Math.abs(g.dx) < 8) { const p = this.sous(e.clientX, e.clientY); if (p) p.mode.id === this.vise ? this.plonger() : this.viser(p.mode.id); }
    };
    v.addEventListener('pointerup', fin); v.addEventListener('pointercancel', fin);
    let roue = 0; v.addEventListener('wheel', (e) => { e.preventDefault(); if (this.etat === 'approche') { this.tourneV += (e.deltaX + e.deltaY) * 0.003; return; } const n = performance.now(); if (n - roue > 260 && Math.abs(e.deltaX + e.deltaY) > 8) { roue = n; this.voisin(e.deltaX + e.deltaY > 0 ? 1 : -1); } }, { passive: false });
    addEventListener('keydown', (e) => {
      const t = e.target as HTMLElement; if (e.code === 'F2' && ATELIER) { e.preventDefault(); this.ouvrirAtelier(!this.atelierOuvert); return; }
      if (t.closest('#atelier') || /INPUT|SELECT|TEXTAREA/.test(t.tagName)) return;
      if (this.etat === 'approche') { if (e.code === 'Escape') this.reculer(); if (e.code === 'ArrowLeft') this.tourneV -= 0.35; if (e.code === 'ArrowRight') this.tourneV += 0.35; return; }
      if (this.etat !== 'cabine') return;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') this.voisin(1); else if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.voisin(-1);
      else if (e.code === 'Home') this.viser(this.liste()[0].id); else if (e.code === 'End') this.viser(this.liste().at(-1)!.id);
      else if ((e.code === 'Enter' || e.code === 'Space') && !t.closest('button')) { e.preventDefault(); this.plonger(); }
    });
    $('avant').onclick = () => this.voisin(-1); $('apres').onclick = () => this.voisin(1); $('plonger').onclick = () => this.plonger(); $('reculer').onclick = () => this.reculer(); $('remonter').onclick = () => this.rentrer();
    $('son').onclick = () => { this.mag.changer((s) => { s.muet = !s.muet; }); this.son.regler(this.volumeCabine, this.mag.s.muet); premier(); };
    const vol = $<HTMLInputElement>('volume-cabine'), lu = $<HTMLOutputElement>('volume-cabine-valeur'); vol.value = String(Math.round(this.volumeCabine * 100)); lu.value = vol.value + '%';
    vol.oninput = () => { const a = vol.valueAsNumber; if (!Number.isFinite(a) || a < 0 || a > 100) return; this.volumeCabine = a / 100; lu.value = a + '%'; this.son.regler(this.volumeCabine, this.mag.s.muet); try { stockage?.setItem(CLE_VOLUME, String(a)); } catch { /* stockage refusé */ } };
    $('ouvrir-atelier').onclick = () => this.ouvrirAtelier(!this.atelierOuvert); $('ouvrir-atelier').hidden = !ATELIER;
    document.addEventListener('visibilitychange', () => { if (document.hidden) { this.lanceur.pause(); this.son.taire(true); } else { this.lanceur.reprise(); if (this.etat !== 'mode') this.son.taire(false); } });
    this.son.regler(this.volumeCabine, this.mag.s.muet);
  }
  private avantPad = 0;
  private manette() {
    const p = navigator.getGamepads?.().find(Boolean); if (!p) return; const x = p.axes[0] ?? 0, b = (i: number) => !!p.buttons[i]?.pressed;
    const etat = (x > 0.5 || b(15) ? 1 : 0) | (x < -0.5 || b(14) ? 2 : 0) | (b(0) ? 4 : 0) | (b(1) ? 8 : 0), neuf = etat & ~this.avantPad; this.avantPad = etat;
    if (this.etat === 'approche') { this.tourneV += (Math.abs(x) > 0.2 ? x : 0) * 0.04; if (neuf & 8) this.reculer(); return; }
    if (this.etat !== 'cabine') return; if (neuf & 1) this.voisin(1); if (neuf & 2) this.voisin(-1); if (neuf & 4) this.plonger();
  }
  private sous(x: number, y: number): Piece | undefined {
    const c = $('vue').getBoundingClientRect(), v = new THREE.Vector3(); let mieux: Piece | undefined, d0 = 1.15;
    for (const p of this.pieces) { v.copy(p.nacelle.position).project(this.cam); if (v.z > 1) continue; const px = c.left + (v.x * 0.5 + 0.5) * c.width, py = c.top + (0.5 - v.y * 0.5) * c.height, ray = (R / (p.nacelle.position.distanceTo(this.cam.position) * Math.tan((this.cam.fov * Math.PI) / 360))) * c.height * 0.5, d = Math.hypot(x - px, y - py) / ray; if (d < d0) { d0 = d; mieux = p; } }
    return mieux;
  }
  dimensionner() {
    const l = innerWidth, h = innerHeight; this.large = l > h || l > 900; (this.graphics ?? this.px).dimensionner(l, h, devicePixelRatio || 1);
    this.cam.aspect = l / h; this.cam.fov = this.large ? 42 : 56; this.cam.updateProjectionMatrix(); this.cabine.cadrer(this.cam.fov, this.cam.aspect);
  }

  /** Avance d'un pas et dessine. Séparé de la boucle pour pouvoir filmer image par image. */
  avancer(dt: number) {
    this.temps += dt; const t = this.temps, e = this.temps - this.depuis, vite = calme.matches; 
    if (!window.PlayerHub?.active) { this.manette(); if (this.etat === 'cabine' && this.mag.s.enAttente.length && e > 0.9) this.decouvrir(); }
    let plonge = 0, tire = 0, iris = 1.9, onde = 0;
    if (this.etat === 'plongee') { const d = vite ? 0.3 : 1.35, k = borne(e / d, 0, 1); plonge = k ** 2.6; tire = borne(e * 4, 0, 1); iris = mix(1.9, 0, borne((k - 0.62) / 0.38, 0, 1)); onde = vite ? 0 : k; if (k >= 1) { const f = this.apres; this.apres = undefined; f?.(); } }
    if (this.etat === 'mode') { iris = 0; plonge = 1; }
    if (this.etat === 'retour') { const k = borne(e / (vite ? 0.3 : 1), 0, 1); plonge = (1 - k) ** 2.6; tire = 1 - k; iris = 1.9 * doux(k); onde = vite ? 0 : 1 - k; if (k >= 1) this.passer('cabine'); }
    let releve = 0;
    if (this.etat === 'decouverte' && this.piece) {
      const p = this.piece, k = borne((e - 1.1) / 3, 0, 1); p.leve = 1 - (1 - k) ** 3; releve = 1; this.secousse = vite ? 0 : borne(e * 1.2, 0, 1) * (1 - k) * 0.03;
      if (e > 0.5 && e - dt <= 0.5) this.abysse.souffler(new THREE.Vector3(Math.sin(p.angle) * 6, 0, -Math.cos(p.angle) * 6), t);
      if (e > 3 && e - dt <= 3) { this.son.reveler(p.mode); this.dire(p.mode.nom, 2700); }
      this.px.mat.uniforms.uFlash.value.set(p.mode.lueur).multiplyScalar(vite ? 0 : Math.exp(-Math.max(0, e - 3) * 5) * (e > 3 ? 0.35 : 0));
      if (e > 5.6) { this.secousse = 0; this.passer('cabine'); this.afficher(); }
    }
    this.approche += ((this.etat === 'approche' ? 1 : 0) - this.approche) * Math.min(1, dt * (vite ? 20 : 4));
    const a = this.approche, cible = this.pieces.find((p) => p.mode.id === this.vise)!;
    const centre = Math.max(a, releve, plonge), dec = (this.large ? (this.atelierOuvert ? 0.02 : 0.165) : 0) * (1 - centre);
    let da = cible.angle - dec + this.ecart * 0.5 - this.cap; da = Math.atan2(Math.sin(da), Math.cos(da)); this.cap += da * Math.min(1, dt * (this.etat === 'plongee' ? 9 : vite ? 30 : 4.2));
    const haut = this.large ? -0.075 : -0.19; this.tang += ((this.etat === 'decouverte' ? mix(-0.3, 0, doux(borne((e - 1) / 2.6, 0, 1))) : haut * (1 - centre)) - this.tang) * Math.min(1, dt * 3);
    const s = this.secousse; this.cam.rotation.set(this.tang + Math.sin(t * 0.4) * 0.006 + Math.sin(t * 47) * s, -this.cap + Math.sin(t * 0.27) * 0.008 + Math.sin(t * 39) * s, Math.sin(t * 0.31) * 0.006 + Math.sin(t * 43) * s * 0.6);
    this.cabine.tire = tire; this.cabine.retrait = Math.max(doux(a), borne(plonge * 3, 0, 1));
    for (const p of this.pieces) {
      const moi = p === cible; p.choix += ((moi ? 1 : 0) - p.choix) * Math.min(1, dt * 4); const c = doux(p.choix);
      let r = mix(p.r, this.large ? 6.5 : 7.8, c); if (moi) { r = mix(r, 3.75 - (this.large ? 0 : -1.6), doux(a)); r = mix(r, 0.55, plonge); }
      const gauche = this.large && !this.atelierOuvert ? THREE.MathUtils.smoothstep(this.cap - p.angle, 0.06, 0.3) * (1 - c) : 0; if (!moi) r += gauche * 5;
      const y = mix(p.y, 0, c) + Math.sin(t * 0.7 + p.angle * 3) * 0.07 * (1 - plonge) - (1 - p.leve) * 9.5, an = p.angle;
      p.nacelle.position.set(Math.sin(an) * r, y, -Math.cos(an) * r); p.nacelle.rotation.y = -an;
      const vu = Math.abs(Math.atan2(Math.sin(an - this.cap), Math.cos(an - this.cap))) < 0.95; p.nacelle.visible = vu; if (!vu) continue;
      const cache = p.mode.acces === 'secret' && !this.mag.s.decouverts.includes(p.mode.id);
      p.globe.monde.rotation.y = moi ? this.tourneV + Math.sin(t * 0.25) * 0.28 : Math.sin(t * 0.2 + an) * 0.2; p.globe.monde.rotation.x = moi ? 0.13 + a * 0.12 : 0.1;
      p.globe.animer(t, (cache ? 0.42 : 0.72) * (1 - c) * (1 - a * 0.6) * (1 - gauche * 0.35) + c, c);
      if (p.tent) { p.tent.animer(t + an, mix(0.72, 1, c)); p.tent.mat.uniforms.uJour.value = p.tent.matV.uniforms.uJour.value = cache ? 0.55 : 1; }
      if (p.ch) p.nacelle.rotation.z = Math.sin(t * 0.5 + an) * 0.018;
    }
    this.abysse.animer(t, dt, this.cap); this.cabine.animer(t, this.pieces.filter((p) => this.mag.s.decouverts.includes(p.mode.id) || p.mode.acces === 'connu').map((p) => p.angle), this.cap, cible.angle / Math.max(0.1, (this.pieces.length - 1) * 0.375));
    const u = this.px.mat.uniforms, v = new THREE.Vector3().copy(cible.nacelle.position).project(this.cam); u.uIrisC.value.set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5); u.uIris.value = iris; u.uOnde.value = onde; u.uT.value = t;
    if (this.etat !== 'mode') this.px.rendre(this.scene, this.cam);
  }
  demarrer() {
    let av = performance.now(), n = 0, somme = 0;
    const f = (m: number) => { requestAnimationFrame(f); const brut = (m - av) / 1000; av = m; if (document.hidden || this.etat === 'mode') return; n++; somme += brut; if (somme >= 1) { this.ips = Math.round(n / somme); n = somme = 0; this.atelier?.dessinerIps(); } this.avancer(Math.min(0.05, brut)); };
    requestAnimationFrame(f);
  }
}

/** Sans WebGL 2, la cabine laisse place à une simple liste (idée et premier jet : Dot). Ne lit que la sauvegarde, n'écrit rien. */
function sans3D() {
  const mag = new Magasin(stockage), p = document.createElement('main'), ajouter = (t: string, texte: string, dans: HTMLElement = p) => { const e = document.createElement(t); e.textContent = texte; dans.append(e); return e; };
  let neuf = false; try { neuf = !stockage?.getItem('outbinched-cockpit-v1'); } catch { /* stockage refusé */ }
  if (ATELIER && neuf) mag.s.decouverts = ['bazar', 'role-critique', 'fosse', 'donjons', 'ascension'];
  for (const id of ['vue', 'interface', 'atelier', 'hote']) { const e = $(id); e.hidden = true; e.style.display = 'none'; }
  p.id = 'panne'; p.className = 'liste';
  const titre = ajouter('h1', 'Outbinched'); titre.tabIndex = -1;
  ajouter('p', 'Ce navigateur refuse la 3D (WebGL 2), la cabine reste donc au port. Les modes s’ouvrent quand même d’ici, mais eux aussi ont besoin de la 3D pour se jouer. Une version récente de Chrome, Safari ou Firefox devrait suffire. Tes sauvegardes ne bougent pas.');
  const ul = ajouter('ul', '');
  for (const m of mag.visibles()) {
    const li = ajouter('li', '', ul), e = m.entree;
    if (m.etat === 'jouable' && e?.type === 'iframe') { const a = ajouter('a', m.nom + (m.id === 'brawls' ? ' — combat tactique' : ''), li) as HTMLAnchorElement; a.href = e.src; } else ajouter('span', m.nom + (m.etat === 'jouable' ? ', seulement en 3D' : ', pas encore jouable'), li);
  }
  const re = ajouter('a', 'Réessayer la cabine') as HTMLAnchorElement; re.href = 'index.html';
  $('panne').replaceWith(p); window.PlayerHub?.mount(mag); titre.focus();
}

async function ouvrir() {
  try {
    const neuf = !stockage?.getItem('outbinched-cockpit-v1');
    const c = new Cockpit();
    if (ATELIER) {
      const { Atelier } = await import('./atelier'); c.atelier = new Atelier(c, $('atelier'));
      // Première ouverture du prototype : quelques secrets déjà trouvés, et un qui remonte sous les yeux.
      if (neuf) c.mag.changer((s) => { s.decouverts = ['bazar', 'role-critique', 'fosse', 'donjons', 'ascension']; s.enAttente = ['accalmie']; });
    }
    c.graphics?.mount(); window.PlayerHub?.mount(c.mag, c);
    if (ATELIER && navigator.webdriver) (window as unknown as { cockpit: Cockpit }).cockpit = c; else c.demarrer();
  } catch (e) { console.error(e); sans3D(); window.CockpitOptions?.fallback(); }
}
void document.fonts.ready.then(ouvrir);
