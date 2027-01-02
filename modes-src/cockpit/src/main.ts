import * as THREE from 'three';
import { Abysse } from './abysse';
import { Cabine } from './cabine';
import { Globe } from './globes';
import { Lanceur } from './lanceur';
import { creerRepertoire } from './repertoire';
import { Carnet } from './carnet';
import { CONFORT, ecrireConfort, lireConfort, limiteur, type Confort } from './confort';
import { lireVallee } from './recit';
import { logo } from './logo';
import { Pixel } from './pixel';
import { optionsPour, parId, type Mode, type Resultat } from './registry';
import { repli } from './repli';
import { commandePanneau } from './commandes';
import { Son } from './son';
import { placeDe, Surface, type Ile } from './surface';
import { RECUL } from './kit';
import { Magasin } from './store';
import { chaine, R, Repere, Tentacule } from './tentacule';
import { vignette } from './vignettes';
import type { Atelier } from './atelier';

declare const ATELIER: boolean;
THREE.ColorManagement.enabled = false;

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const doux = (k: number) => k * k * (3 - 2 * k), borne = THREE.MathUtils.clamp, mix = THREE.MathUtils.lerp;
const systemeCalme = matchMedia('(prefers-reduced-motion:reduce)');
let confort: Confort = { ...CONFORT };
/** Mouvements réduits : demandés par le système, ou par les options du cockpit. */
const calme = () => systemeCalme.matches || confort.mouvements === 'reduits';

interface Piece { mode: Mode; globe: Globe; nacelle: THREE.Group; tent?: Tentacule; ch?: ReturnType<typeof chaine>; angle: number; leve: number; choix: number; y: number; r: number }
type Etat = 'cabine' | 'plongee' | 'mode' | 'retour' | 'approche' | 'decouverte' | 'titre' | 'passage';
/** Deux vues du même monde : la carte en surface, la cabine au fond. 'cabine' reste le nom de l'état de repos dans les deux. */
type Lieu = 'surface' | 'cabine';
type IleVue = Ile & { globe?: Globe; tent?: Tentacule; mode: Mode; bouton: HTMLButtonElement };
/** États qui durent un temps donné, et pas un nombre d'images. */
const TRANSITIONS: Etat[] = ['plongee', 'retour', 'passage'];
const ROUTES = ['carte', 'cabine', 'journal'];

let stockage: Storage | undefined;
try { stockage = window.localStorage; stockage.getItem('x'); } catch { stockage = undefined; }

/** Options et carnet : deux petits scripts posés à côté de la page. Le cockpit tourne aussi sans eux. */
declare global { interface Window {
  CockpitOptions?: { connect(c: unknown): { dimensionner(l: number, h: number, dpr: number): void; mount(): void }; fallback(): void };
} }
const CLE_VOLUME = 'outbinched-cockpit-volume-v1';
function lireVolume(defaut: number) { try { const v = stockage?.getItem(CLE_VOLUME); if (typeof v === 'string' && /^(?:100|[0-9]{1,2})$/.test(v)) return Number(v) / 100; } catch { /* stockage refusé */ } return defaut; }

export class Cockpit {
  mag = new Magasin(stockage);
  volumeCabine = lireVolume(this.mag.s.volume);
  graphics?: ReturnType<NonNullable<Window['CockpitOptions']>['connect']>;
  son = new Son();
  etat: Etat = 'titre';
  lieu: Lieu = 'surface';
  carnet: Carnet;
  vise: string;
  atelierOuvert = false;
  fantomes = false;
  ips = 0;
  journal: string[] = [];
  atelier?: Atelier;
  temps = 0;
  r: THREE.WebGLRenderer; px: Pixel; private scene = new THREE.Scene(); private cam = new THREE.PerspectiveCamera(42, 1, 0.05, 120);
  get confort(): Readonly<Confort> { return confort; }
  /** Applique et garde un réglage de confort. Renvoie faux si le navigateur refuse de le retenir. */
  regler(c: Partial<Confort>): boolean { confort = { ...confort, ...c }; this.appliquerConfort(); return ecrireConfort(confort, stockage); }
  private appliquerConfort() {
    const leger = confort.effets === 'legers'; this.px.mat.uniforms.uHalo.value = leger ? 0 : 1; this.abysse.alleger(leger); this.surface.alleger(leger);
    document.body.classList.toggle('sans-mouvement', confort.mouvements === 'reduits');
  }
  private renduPerdu = false;
  private programmer: () => void = () => {};
  private angles: number[] = [];
  private projection = new THREE.Vector3();
  private champ = new THREE.Frustum();
  private matrice = new THREE.Matrix4();
  private zoneIle = new THREE.Sphere(new THREE.Vector3(), 10);
  private repere = new Repere(); private abysse = new Abysse(); private cabine = new Cabine(); private pieces: Piece[] = [];
  private surface = new Surface(); private iles: IleVue[] = []; private vers: Lieu = 'surface'; private regard = { p: new THREE.Vector3(-9, 7, 34), c: new THREE.Vector3(0, 5, -8), dx: 0, dy: 0 }; private tour = 0; private zoom = 1; private ensemble = false; private loupe = 1; private souris = 0; private debut = 0;
  private cap = 0; private tang = 0; private ecart = 0; private monte = 0; private large = true; private secousse = 0;
  private depuis = 0; private tourneV = 0; private lanceur = new Lanceur($('hote')); private plein = 0; private piece?: Piece; private approche = 0; private apres?: () => void;

  constructor() {
    this.r = new THREE.WebGLRenderer({ canvas: $<HTMLCanvasElement>('vue'), antialias: false, powerPreference: 'high-performance' });
    this.r.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.px = new Pixel(this.r);
    this.r.domElement.addEventListener('webglcontextlost', e => {
      e.preventDefault();
      this.renduPerdu = true;
      $('reprise-3d').hidden = this.etat === 'mode';
    });
    this.r.domElement.addEventListener('webglcontextrestored', () => {
      this.renduPerdu = false;
      $('reprise-3d').hidden = true;
      this.dimensionner();
      this.programmer();
    });
    confort = lireConfort(stockage); this.appliquerConfort();
    this.graphics = window.CockpitOptions?.connect(this);
    const porte = this.mag.s.porte === 'campagne' ? 'brawls' : this.mag.s.porte;
    this.vise = this.mag.s.dernier === 'campagne' ? 'brawls' : parId.get(this.mag.s.dernier) && this.mag.catalogue(ATELIER).some((m) => m.id === this.mag.s.dernier) ? this.mag.s.dernier : porte;
    this.cam.rotation.order = 'YXZ'; this.cam.add(this.cabine.groupe); this.scene.add(this.abysse.groupe, this.repere.groupe, this.cam);
    logo($<HTMLCanvasElement>('logo')); logo($<HTMLCanvasElement>('enseigne'));
    this.carnet = new Carnet(this.mag, stockage, (m) => { this.choisir(m.id); this.afficher(); this.plonger(); }, (m) => (this.branche(m) ? 'Jouer' : 'Voir le globe'), () => this.route(), ATELIER);
    this.composer(); this.cap = this.pieces.find((p) => p.mode.id === this.vise)?.angle ?? 0;
    this.mag.suivre(() => { if (this.etat !== 'mode') { this.composer(); this.afficher(); } });
    this.brancherCommandes(); this.brancherVoyage(); this.dimensionner(); this.afficher(); this.surface.naviguer(this.vise, true); this.passer('titre'); this.suivreRoute();
    addEventListener('resize', () => this.dimensionner());
  }

  liste(): Mode[] { return this.atelierOuvert && this.fantomes ? this.mag.tous() : this.mag.catalogue(ATELIER); }
  noter(t: string) { this.journal.unshift(new Date().toLocaleTimeString('fr-FR') + '  ' + t); this.journal.length = Math.min(this.journal.length, 30); this.atelier?.dessinerJournal(); }

  /** Aligne les globes présents sur la liste visible. Un mode caché n'existe nulle part dans la scène. */
  composer() {
    const l = this.liste();
    this.pieces = this.pieces.filter((p) => { if (l.includes(p.mode)) return true; this.scene.remove(p.nacelle); p.globe.liberer(); p.tent?.liberer(); return false; });
    l.forEach((mode, i) => {
      let p = this.pieces.find((q) => q.mode === mode); const angle = i * Math.min(0.375, 2 * Math.PI / l.length);
      if (!p) {
        const globe = new Globe(mode.decor, mode.lueur), nacelle = new THREE.Group(); globe.groupe.scale.setScalar(R); nacelle.add(globe.groupe);
        p = { mode, globe, nacelle, angle, leve: 1, choix: 0, y: Math.sin(i * 2.4) * 0.55, r: 9.6 + Math.cos(i * 1.9) * 0.9 };
        if (mode.acces === 'secret') { p.tent = new Tentacule(mode.id.length * 7 + mode.nom.charCodeAt(2), mode.lueur); nacelle.add(p.tent.groupe); } else { p.ch = chaine(mode.lueur); nacelle.add(p.ch.groupe); }
        this.scene.add(nacelle); this.pieces.push(p);
      }
      p.angle = angle;
    });
    this.angles = l.map((_,i) => i * Math.min(0.375, 2 * Math.PI / l.length));
    this.composerIles(l);
    if (!l.some((m) => m.id === this.vise)) this.vise = l[0].id;
    const secrets = [...parId.values()].filter((m) => m.acces === 'secret' && !m.outil).length;
    this.plein = this.mag.s.decouverts.length / secrets;
    this.abysse.presence = this.surface.presence = borne(this.plein * 1.2, 0, 1); this.abysse.oeil = this.plein >= 1 ? 1 : 0;
  }

  viser(id: string) {
    if (this.etat !== 'cabine' || id === this.vise || !this.liste().some((m) => m.id === id)) { if (id === this.vise && this.ensemble) this.voirTout(false); return; }
    this.choisir(id);
    this.afficher();
    if (this.ensemble) { this.ensemble = false; this.marquerEnsemble(); }
    if (!calme()) {
      $('nom').getAnimations().forEach(a => a.cancel());
      $('nom').animate([{opacity:.6,transform:'translateX(-7px)'}, {opacity:1,transform:'none'}], {duration:180});
    }
  }
  /** Change le monde visé sans condition d'état : la barge fait route, la fiche suit. */
  private choisir(id: string) { this.vise = id; this.son.viser(parId.get(id)!); this.mag.s.dernier = id; this.tourneV = 0; this.surface.naviguer(id); }
  /** Sur la carte, les flèches vont vers l'île la plus proche dans cette direction de l'écran. */
  private vers2D(dx: number, dy: number) {
    const o = this.iles.find((i) => i.id === this.vise); if (!o) return; const f = (p: THREE.Vector3) => { const c = Math.cos(this.tour), s = Math.sin(this.tour); return [p.x * c - p.z * s, p.x * s + p.z * c]; }, a = f(o.pos); let mieux: string | undefined, d0 = 1e9;
    for (const i of this.iles) { if (i === o) continue; const b = f(i.pos), x = b[0] - a[0], y = b[1] - a[1], long = x * dx + y * dy, tr = Math.abs(x * dy - y * dx); if (long < 1 || tr > long * 1.2) continue; const d = long + tr * 1.6; if (d < d0) { d0 = d; mieux = i.id; } }
    if (mieux) this.viser(mieux);
  }
  /** La mer entière, tous les mondes à la fois. Choisir une île ramène la caméra dessus. */
  voirTout(oui: boolean) {
    if (this.lieu !== 'surface' || this.etat !== 'cabine' || this.ensemble === oui) return;
    this.ensemble = oui; this.tour = 0; this.zoom = 1; this.son.clic(); this.marquerEnsemble();
  }
  private marquerEnsemble() {
    const n = this.liste().length, b = $('vue-mer'); b.textContent = this.ensemble ? 'Revenir à l’île' : 'Voir les ' + n + ' îles'; b.setAttribute('aria-pressed', String(this.ensemble));
    document.body.classList.toggle('ensemble', this.ensemble);
    b.hidden = this.etat !== 'cabine' || this.lieu !== 'surface' || this.atelierOuvert;
  }
  voisin(d: number) { const l = this.liste(), i = l.findIndex((m) => m.id === this.vise); this.viser(l[(i + d + l.length) % l.length].id); }

  afficher() {
    const m = parId.get(this.vise)!, s = this.mag.s;
    document.documentElement.style.setProperty('--lueur', m.lueur);
    $('statut').textContent = this.url(m) ? 'Lien atelier' : m.etat === 'jouable' ? 'Jouable' : 'À observer';
    $('statut').classList.toggle('pret',this.branche(m));
    const liste = this.liste(), numero = liste.indexOf(m) + 1;
    $('position').textContent = String(numero).padStart(2, '0') + ' / ' + liste.length;
    $('examiner').hidden = !this.branche(m);
    $('fiche').classList.toggle('observation', !this.branche(m));
    // Une nouvelle fiche commence en haut, sans déplacer la lecture lors d’un réglage.
    const lecture = $('lecture-globe');
    if (lecture.dataset.id !== m.id) { lecture.dataset.id = m.id; lecture.scrollTop = 0; }
    $('genre').textContent = m.genre; $('nom').textContent = m.nom; $('accroche').textContent = m.accroche;
    const res = s.resultats[m.id], v = s.visites[m.id] ?? 0;
    $('souvenir').textContent = res ? ['Dernière fois : ' + (res.titre ?? 'terminé'), res.score !== undefined ? res.score.toLocaleString('fr-FR') + ' points' : '', res.texte].filter(Boolean).join(', ') : v > 1 ? v + ' plongées' : '';
    const o = $('options'); o.replaceChildren();
    for (const op of m.options ?? []) {
      // Une fiche d’observation ne lance aucun jeu. Ses réglages restent en Atelier.
      if (op.atelier || !this.branche(m)) continue;
      const f = document.createElement('fieldset'), l = document.createElement('legend'), c = document.createElement('div'); c.className = 'choix'; l.textContent = op.nom; f.append(l, c);
      for (const ch of op.choix) { const b = document.createElement('button'); b.type = 'button'; b.textContent = ch.nom; b.setAttribute('aria-pressed', String((s.options[m.id]?.[op.id] ?? op.defaut) === ch.id)); b.onclick = () => { this.son.clic(); this.mag.changer((x) => { (x.options[m.id] ??= {})[op.id] = ch.id; }); $('options').querySelectorAll('button')[op.choix.indexOf(ch)]?.focus(); }; c.append(b); }
      o.append(f);
    }
    const po = this.porte(); $('entrer').textContent = (s.visites[po.id] ? 'Reprendre ' : 'Entrer dans ') + po.nom; $('devise').textContent = po.accroche;
    $('plonger').textContent = this.branche(m) ? 'Jouer' : 'Voir le globe';
    const son = $('son'), actif = !s.muet; son.textContent = actif ? 'Son activé' : 'Son coupé'; son.setAttribute('aria-pressed', String(actif));
    this.dessinerPastilles(); this.atelier?.dessiner();
  }
  private dessinerPastilles() {
    const liste = this.liste();
    const rail = $('pastilles');
    const vus = new Set(this.mag.catalogue(ATELIER));
    const focus = $('pastilles').contains(document.activeElement);
    if (rail.childElementCount !== liste.length || liste.some((m,i) => (rail.children[i] as HTMLElement).dataset.id !== m.id)) {
      rail.replaceChildren(...liste.map(m => {
        const b = document.createElement('button');
        b.type = 'button'; b.dataset.id = m.id; b.style.setProperty('--c',m.lueur);
        b.onclick = () => this.viser(m.id); b.append(vignette(m.id));
        return b;
      }));
    }
    liste.forEach((m,i) => {
      const b = rail.children[i] as HTMLButtonElement;
      const actuel = m.id === this.vise, jouable = this.branche(m);
      if (b.getAttribute('aria-current') !== String(actuel)) {
        b.tabIndex = actuel ? 0 : -1;
        b.setAttribute('aria-current',String(actuel));
      }
      const titre = m.nom + (jouable ? ' · Jouable' : ' · À observer');
      if (b.title !== titre) { b.title = titre; b.setAttribute('aria-label',titre); }
      b.classList.toggle('attente',!jouable);
      b.classList.toggle('cache',!vus.has(m));
    });
    this.centrerPastille(focus);
  }
  private centrerPastille(focus = false) {
    const rail = $('pastilles');
    if (!rail.clientWidth) return;
    const actif = rail.querySelector<HTMLElement>('[aria-current=true]');
    if (focus) actif?.focus({preventScroll:true});
    if (actif) rail.scrollLeft = actif.offsetLeft - rail.clientWidth / 2 + actif.offsetWidth / 2;
  }

  /** URL posée à l'atelier (seulement si l'atelier est ouvert), sinon entrée du registre si le mode est jouable. */
  private url(m: Mode) { return ATELIER && this.atelierOuvert ? this.mag.s.branchements[m.id] : undefined; }
  branche(m: Mode) { return m.etat === 'jouable' || !!this.url(m); }

  private passer(e: Etat) { this.etat = e; this.depuis = this.temps; $('interface').classList.toggle('efface', e === 'plongee' || e === 'mode' || e === 'retour' || e === 'passage'); $('fiche').hidden = $('reglette').hidden = $('voyage').hidden = e !== 'cabine'; $('titre').hidden = e !== 'titre'; $('lieux').hidden = e !== 'cabine' || this.lieu !== 'surface'; document.body.dataset.lieu = e === 'titre' ? 'titre' : this.lieu; $('v-carte').setAttribute('aria-current', String(this.lieu === 'surface')); $('v-cabine').setAttribute('aria-current', String(this.lieu === 'cabine')); $('approche').hidden = e !== 'approche'; if (this.atelier) this.atelier.montrer(this.atelierOuvert && e === 'cabine');
    if (e !== 'cabine' || this.lieu !== 'surface') this.ensemble = false;
    this.marquerEnsemble();
    if (e === 'cabine') this.centrerPastille();
  }

  private examiner() {
    if (this.etat !== 'cabine') return;
    this.tourneV = 0; this.loupe = 1; $('jouer-approche').hidden = !this.branche(parId.get(this.vise)!);
    { const m = parId.get(this.vise)!, nom = document.createElement('strong'); nom.textContent = m.nom; $('approche-texte').replaceChildren(nom, m.genre); }
    this.passer('approche'); this.son.clic(); $('reculer').focus({preventScroll:true});
  }

  private echecMode = false;
  plonger(direct = false) {
    if (this.etat === 'titre') { this.passer('cabine'); this.route(); }
    if (this.etat !== 'cabine') return;
    const m = parId.get(this.vise)!, url = this.url(m); this.piece = this.pieces.find((p) => p.mode === m);
    if (!this.branche(m)) return this.examiner();
    const contexte = { mode: { id: m.id, nom: m.nom }, options: optionsPour(m, this.mag.s.options[m.id] ?? {}, this.atelierOuvert), atelier: this.atelierOuvert, volume: this.mag.s.muet ? 0 : this.volumeCabine, mouvementReduit: calme() };
    this.mag.s.dernier = m.id; this.passer('plongee'); this.son.plonger();
    if (direct) this.depuis -= 9;
    this.relance = this.apres = () => {
      this.passer('mode'); this.attendre(m);
      // Libérer les tampons transitoires. Les programmes et décors restent réutilisables.
      this.px.cible.dispose();
      this.r.renderLists.dispose();
      $('hote').hidden = false; $('hote').dataset.mode = m.id; this.son.taire(true);
      const rate = () => {
        this.noter(m.id + ' : échec du chargement');
        $('echec-titre').textContent = m.nom + ' indisponible';
        this.echecMode = true; this.finAttente();
        this.rentrer();
      };
      this.lanceur.lancer(m, url, contexte, {
        echec: rate,
        pret: () => { this.finAttente(); this.noter(m.id + ' : lancé'); this.mag.changer((s) => { s.visites[m.id] = (s.visites[m.id] ?? 0) + 1; s.joue = m.id; }); },
        quitter: (res) => { if (res) this.mag.changer((s) => { s.resultats[m.id] = res; }); this.noter(m.id + ' : fini' + (res ? ' ' + JSON.stringify(res) : '')); this.rentrer(); },
        decouvrir: (id) => this.noter(this.mag.signaler(id) ? id + ' : découvert pendant ' + m.id : id + ' : découverte ignorée'),
        journal: (t) => this.noter(t),
      }).catch(rate);
    };
  }
  private relance?: () => void;
  private lent = 0;
  /** Pendant qu'un jeu se charge : son globe, son nom, et une issue si rien ne vient. */
  private attendre(m: Mode) {
    const c = $('chargement'); c.hidden = false; c.classList.remove('lent'); c.style.setProperty('--c', m.lueur);
    c.querySelector('.vignette')?.remove(); c.prepend(vignette(m.id)); $('chargement-nom').textContent = m.nom; $('chargement-etat').textContent = 'Ouverture du globe…';
    clearTimeout(this.lent); this.lent = window.setTimeout(() => { c.classList.add('lent'); $('chargement-etat').textContent = 'Toujours en chargement. La connexion est lente, ou le jeu ne répond pas.'; this.noter(m.id + ' : chargement long'); $('recharger').focus({ preventScroll: true }); }, 12000);
  }
  private finAttente() { clearTimeout(this.lent); $('chargement').hidden = true; }
  private dureeRetour = 1;
  rentrer(res?: Resultat) {
    if (this.etat !== 'mode') return;
    void res;
    // La fermeture synchrone d’un cadre WebGL peut déjà prendre une seconde.
    // Garder au moins 300 ms pour la remontée, sans différer la libération du mode.
    const debut = performance.now(); this.finAttente();
    this.lanceur.fermer();
    this.dureeRetour = borne(1 - (performance.now() - debut) / 1000, 0.3, 1);
    $('hote').hidden = true; this.son.taire(document.hidden);
    if (!document.hidden) this.son.remonter();
    this.passer('retour');
    this.composer(); this.afficher();
    $('reprise-3d').hidden = !this.renduPerdu;
    this.programmer(); this.route(); this.surface.montrerEclats(lireVallee(stockage).eclats); $('plonger').focus({ preventScroll: true }); }
  reculer() { if (this.etat === 'approche') { this.passer('cabine'); this.son.clic(); $('plonger').focus({ preventScroll: true }); } }
  private tAnnonce = 0;
  dire(t: string, duree = 2600) { const a = $('annonce'); a.textContent = t; a.classList.add('la'); clearTimeout(this.tAnnonce); this.tAnnonce = window.setTimeout(() => a.classList.remove('la'), duree); }

  /** Un mode vient d'être découvert : la cabine se tait, quelque chose remonte. */
  private decouvrir() {
    const id = this.mag.s.enAttente[0]; if (!id) return;
    this.mag.reveler(); this.vise = id; this.mag.s.dernier = id; this.piece = this.pieces.find((p) => p.mode.id === id)!; this.piece.leve = 0;
    const ile = this.iles.find((i) => i.id === id); if (ile) ile.leve = 0; this.tour = 0; this.surface.naviguer(id);
    this.passer('decouverte'); this.son.gronder(); this.noter(id + ' : remonte'); this.composer(); this.afficher();
  }
  /** Rejoue la remontée d'un mode, depuis l'atelier. */
  rejouer(id: string) { if (this.etat !== 'cabine') return; this.mag.cacher(id); if (!this.mag.signaler(id)) this.noter(id + ' : pas un secret'); }
  ouvrirAtelier(o: boolean) { if (this.etat === 'titre' && o) this.aller('carte'); if (!this.atelier || this.etat !== 'cabine') return; this.atelierOuvert = o; $('ouvrir-atelier').setAttribute('aria-expanded', String(o)); document.body.classList.toggle('etabli', o); this.atelier.montrer(o, false); this.composer(); this.afficher(); this.dimensionner();
    if (o) $('atelier').querySelector<HTMLButtonElement>('.tete button')?.focus({ preventScroll: true });
  }

  private brancherCommandes() {
    const v = $('vue'), g = { id: -1, x: 0, y: 0, dx: 0, dernier: 0 }, premier = () => { if (!this.mag.s.muet) this.son.reveiller(); };
    // Safari iOS n'accorde le son qu'au relâchement du doigt, pas à l'appui.
    for (const n of ['pointerdown', 'pointerup', 'click', 'keydown']) addEventListener(n, premier);
    // Deux doigts : rapprocher ou reculer la carte, ou le globe examiné. Un pincement n'est jamais un clic.
    const doigts = new Map<number, [number, number]>(); let ecartement = 0;
    const mesure = () => { const [a, b] = [...doigts.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
    v.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') doigts.set(e.pointerId, [e.clientX, e.clientY]);
      if (doigts.size === 2) { v.setPointerCapture(e.pointerId); ecartement = mesure(); g.id = -1; this.ecart = 0; return; }
      if (g.id >= 0 || doigts.size > 2) return; v.setPointerCapture(e.pointerId); Object.assign(g, { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dernier: e.clientX }); });
    v.addEventListener('pointermove', (e) => {
      if (doigts.has(e.pointerId)) doigts.set(e.pointerId, [e.clientX, e.clientY]);
      if (doigts.size === 2 && ecartement) { const d = mesure(); this.approcher(ecartement / Math.max(d, 1)); ecartement = d; return; }
      if (e.pointerId !== g.id) return; g.dx = e.clientX - g.x; if (this.etat === 'approche') this.tourneV += (e.clientX - g.dernier) * 0.009; else if (this.etat === 'cabine' && this.lieu === 'surface') { this.tour = borne(this.tour - (e.clientX - g.dernier) * 0.004, -1.1, 1.1); } else if (this.etat === 'cabine') this.ecart = borne(-g.dx / innerWidth, -0.3, 0.3); g.dernier = e.clientX; });
    const fin = (e: PointerEvent) => {
      doigts.delete(e.pointerId); if (doigts.size < 2) ecartement = 0;
      if (e.pointerId !== g.id) return; g.id = -1; this.ecart = 0; if (this.etat !== 'cabine') return;
      if (e.type === 'pointercancel') return;
      if (this.lieu === 'cabine' && Math.abs(g.dx) > Math.abs(e.clientY - g.y) && Math.abs(g.dx) > Math.min(70, innerWidth * 0.09)) return this.voisin(g.dx < 0 ? 1 : -1);
      if (Math.hypot(g.dx, e.clientY-g.y) < 8) { const p = this.sous(e.clientX, e.clientY); if (p) p.mode.id === this.vise && !this.ensemble ? this.plonger() : this.viser(p.mode.id); }
    };
    v.addEventListener('pointerup', fin); v.addEventListener('pointercancel', fin);
    let roue = 0; v.addEventListener('wheel', (e) => { e.preventDefault(); if (this.etat === 'approche') { if (e.deltaX) this.tourneV += e.deltaX * 0.003; this.approcher(Math.exp(e.deltaY * 0.0012)); return; } if (this.lieu === 'surface') { if (this.etat === 'cabine') this.approcher(Math.exp(e.deltaY * 0.0012)); return; } const n = performance.now(); if (n - roue > 260 && Math.abs(e.deltaX + e.deltaY) > 8) { roue = n; this.voisin(e.deltaX + e.deltaY > 0 ? 1 : -1); } }, { passive: false });
    addEventListener('keydown', (e) => {
      if (document.querySelector('dialog[open]')) return; const t = e.target as HTMLElement; if (e.code === 'F2' && ATELIER) { e.preventDefault(); this.ouvrirAtelier(!this.atelierOuvert); return; }
      if (e.altKey || e.metaKey || e.ctrlKey) return;
      if (e.code === 'Escape' && this.atelierOuvert && this.etat === 'cabine') { this.ouvrirAtelier(false); $('ouvrir-atelier').focus(); return; }
      if (this.carnet.ouvert || t.closest('#atelier') || /INPUT|SELECT|TEXTAREA/.test(t.tagName)) return;
      if (this.etat === 'approche') { if (e.code === 'Escape') this.reculer(); if (e.code === 'ArrowLeft') this.tourneV -= 0.35; if (e.code === 'ArrowRight') this.tourneV += 0.35; return; }
      if ((this.etat === 'titre' || this.etat === 'cabine') && e.code === 'KeyG') { $(this.etat === 'titre' ? 't-modes' : 'v-modes').click(); return; }
      if (this.etat === 'titre') { if (e.code === 'Enter' && !t.closest('button')) $('entrer').click(); else if (e.code === 'KeyM') this.aller('carte'); else if (e.code === 'KeyC') this.aller('cabine'); else if (e.code === 'KeyJ') this.ouvrirCarnet(); return; }
      if (this.etat !== 'cabine') return;
      if (e.code === 'KeyE') return this.examiner();
      if (e.code === 'KeyV' && this.lieu === 'surface') return this.voirTout(!this.ensemble);
      if (e.code === 'Escape' && this.ensemble) return this.voirTout(false);
      if (t.closest('#pastilles') && (e.code === 'Enter' || e.code === 'Space')) { e.preventDefault(); this.plonger(); return; }
      if (e.code === 'KeyM') return this.aller('carte'); if (e.code === 'KeyC') return this.aller('cabine'); if (e.code === 'KeyJ') return this.ouvrirCarnet(); if (e.code === 'Escape') return this.aller('');
      if (this.lieu === 'surface') { const d = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.code as 'ArrowUp']; if (d) { e.preventDefault(); return this.vers2D(d[0], d[1]); } }
      if (e.code === 'ArrowRight' || e.code === 'KeyD') this.voisin(1); else if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.voisin(-1);
      else if (e.code === 'Home') this.viser(this.liste()[0].id); else if (e.code === 'End') this.viser(this.liste().at(-1)!.id);
      else if ((e.code === 'Enter' || e.code === 'Space') && !t.closest('button')) { e.preventDefault(); this.plonger(); }
    });
    $('vue-mer').onclick = () => this.voirTout(!this.ensemble);
    $('examiner').onclick = () => this.examiner();
    $('tour-g').onclick = () => { this.tourneV -= Math.PI / 4; this.son.clic(); };
    $('tour-d').onclick = () => { this.tourneV += Math.PI / 4; this.son.clic(); };
    $('avant').onclick = () => this.voisin(-1); $('apres').onclick = () => this.voisin(1); $('plonger').onclick = () => this.plonger(); $('reculer').onclick = () => this.reculer(); $('jouer-approche').onclick = () => { if (this.etat !== 'approche') return; this.passer('cabine'); this.plonger(); }; $('remonter').onclick = () => this.rentrer();
    $('son').onclick = () => { this.mag.changer((s) => { s.muet = !s.muet; }); this.son.regler(this.volumeCabine, this.mag.s.muet); premier(); this.son.clic(); };
    const vol = $<HTMLInputElement>('volume-cabine'), lu = $<HTMLOutputElement>('volume-cabine-valeur'); vol.value = String(Math.round(this.volumeCabine * 100)); lu.value = vol.value + '%';
    vol.oninput = () => { const a = vol.valueAsNumber; if (!Number.isFinite(a) || a < 0 || a > 100) return; this.volumeCabine = a / 100; lu.value = a + '%'; this.son.regler(this.volumeCabine, this.mag.s.muet); try { stockage?.setItem(CLE_VOLUME, String(a)); } catch { /* stockage refusé */ } };
    vol.onchange = () => this.son.clic();
    $('ouvrir-atelier').onclick = () => this.ouvrirAtelier(!this.atelierOuvert); $('ouvrir-atelier').hidden = !ATELIER;
    document.addEventListener('visibilitychange', () => { if (document.hidden) { this.lanceur.pause(); this.son.taire(true); } else { this.lanceur.reprise(); if (this.etat !== 'mode') { this.son.taire(false); this.programmer(); } } });
    this.son.regler(this.volumeCabine, this.mag.s.muet);
  }
  private approcher(f: number) {
    if (this.etat === 'approche') this.loupe = borne(this.loupe * f, 0.72, 1.45);
    else if (this.etat === 'cabine' && this.lieu === 'surface') this.zoom = this.ensemble ? borne(this.zoom * f, 0.55, 1.05) : borne(this.zoom * f, 0.5, 1.35);
  }
  private avantPad = 0; private manetteRefusee = false;
  private manette() {
    if (this.manetteRefusee) return;
    let p: Gamepad | null | undefined;
    try { p = navigator.getGamepads?.().find(Boolean); } catch { this.manetteRefusee = true; return; }
    if (!p) { this.avantPad = 0; return; } const x = p.axes[0] ?? 0, b = (i: number) => !!p.buttons[i]?.pressed;
    const etat = (x > 0.5 || b(15) ? 1 : 0) | (x < -0.5 || b(14) ? 2 : 0) | (b(0) ? 4 : 0) | (b(1) ? 8 : 0)
      | (b(13) || p.axes[1] > .5 ? 16 : 0) | (b(12) || p.axes[1] < -.5 ? 32 : 0)
      | (b(2) ? 64 : 0) | (b(3) ? 128 : 0) | (b(9) ? 256 : 0)
      | (b(4) ? 512 : 0) | (b(5) ? 1024 : 0), neuf = etat & ~this.avantPad; this.avantPad = etat;
    const panneau = document.querySelector<HTMLElement>('dialog[open]');
    if (panneau) { if (neuf) commandePanneau(panneau, neuf); return; }
    if (this.atelierOuvert && this.etat === 'cabine') { if (neuf) commandePanneau($('atelier'), neuf); return; }
    if (this.etat === 'approche') { if (b(14) || b(15)) this.tourneV += b(15) ? .04 : -.04; this.tourneV += (Math.abs(x) > 0.2 ? x : 0) * 0.04; if (neuf & 8) this.reculer(); return; }
    if (this.etat !== 'cabine' && this.etat !== 'titre') return;
    if (neuf & 64) return $(this.etat === 'titre' ? 't-modes' : 'v-modes').click();
    if (neuf & 128) return this.ouvrirCarnet();
    if (neuf & 256) return $('options-cabine')?.click();
    if (neuf & 512) return this.etat === 'cabine' && this.lieu === 'surface' ? this.voirTout(!this.ensemble) : this.aller('carte');
    if (neuf & 1024) return this.aller('cabine');
    if (this.etat === 'titre') { if (neuf & 4) $('entrer').click(); return; }
    if (this.etat !== 'cabine') return; if (neuf & 8) return this.ensemble ? this.voirTout(false) : this.aller('');
    if (this.lieu === 'surface') { if (neuf & 48) return this.vers2D(0, neuf & 16 ? 1 : -1); if (neuf & 1) return this.vers2D(1, 0); if (neuf & 2) return this.vers2D(-1, 0); }
    if (neuf & 32) return this.examiner();
    if (neuf & 1) this.voisin(1); if (neuf & 2) this.voisin(-1); if (neuf & 4) this.plonger();
  }
  private sous(x: number, y: number): { mode: Mode } | undefined {
    if (this.lieu === 'surface') return this.sousIle(x, y);
    const c = $('vue').getBoundingClientRect(), v = new THREE.Vector3(); let mieux: Piece | undefined, d0 = 1.15;
    for (const p of this.pieces) { v.copy(p.nacelle.position).project(this.cam); if (v.z > 1) continue; const px = c.left + (v.x * 0.5 + 0.5) * c.width, py = c.top + (0.5 - v.y * 0.5) * c.height, ray = (R / (p.nacelle.position.distanceTo(this.cam.position) * Math.tan((this.cam.fov * Math.PI) / 360))) * c.height * 0.5, d = Math.hypot(x - px, y - py) / ray; if (d < d0) { d0 = d; mieux = p; } }
    return mieux;
  }
  dimensionner() {
    this.centrerPastille();
    const l = innerWidth, h = innerHeight; this.large = l > h || l > 900; (this.graphics ?? this.px).dimensionner(l, h, devicePixelRatio || 1);
    this.cam.aspect = l / h; this.cam.fov = this.large ? 42 : 56; this.cam.updateProjectionMatrix(); this.cabine.cadrer(this.cam.fov, this.cam.aspect);
    // Invalider aussi la présentation compacte avant de mesurer les noms.
    // Sinon le losange de 44 px devient la largeur mémorisée du libellé.
    for (const { bouton } of this.iles) {
      bouton.classList.remove('point');
      delete bouton.dataset.l;
    }
    const s = this.surface.cam; s.aspect = l / h; s.fov = this.large ? 42 : 58; this.cadrerSurface();
  }

  /** Avance d'un pas et dessine. Séparé de la boucle pour pouvoir filmer image par image. */
  avancer(dt: number, reel = dt) {
    // Le décor avance à pas bornés ; les transitions suivent l'horloge. Sinon, à 5 images par seconde, une remontée d'une seconde en dure quatre.
    if (reel > dt && TRANSITIONS.includes(this.etat)) this.depuis -= reel - dt;
    this.temps += dt; const t = this.temps, e = this.temps - this.depuis, vite = calme(); 
    if (this.etat === 'cabine' && this.mag.s.enAttente.length && e > 0.9 && !document.querySelector('dialog[open]')) this.decouvrir();
    let plonge = 0, tire = 0, iris = 1.9, onde = 0;
    if (this.etat === 'plongee') { const k = vite ? 1 : borne(e / 1.35, 0, 1); plonge = k ** 2.6; tire = borne(e * 4, 0, 1); iris = mix(1.9, 0, borne((k - 0.62) / 0.38, 0, 1)); onde = vite ? 0 : k; if (k >= 1) { const f = this.apres; this.apres = undefined; f?.(); } }
    if (this.etat === 'mode') return;
    // Suivre l’iris avec la caméra et la sélection, sans accélérer les décors.
    const dtVue = this.etat === 'retour' ? reel / this.dureeRetour : reel;
    if (this.etat === 'retour') {
      const k = vite ? 1 : borne(e / this.dureeRetour, 0, 1);
      plonge = (1 - k) ** 2.6; tire = 1 - k; iris = 1.9 * doux(k); onde = vite ? 0 : 1 - k;
      if (k >= 1) {
        this.passer('cabine');
        $('plonger').focus({preventScroll:true});
        if (this.echecMode) {
          this.echecMode = false;
          $<HTMLDialogElement>('echec-mode').showModal();
        }
      }
    }
    let eau = 0, voile = 0;
    if (this.etat === 'passage') {
      const k = vite ? 1 : borne(e / 1.5, 0, 1), bas = this.vers === 'cabine';
      if (k >= 0.5 && this.lieu !== this.vers) { this.lieu = this.vers; this.dimensionner(); if (bas) { this.cap = this.pieces.find((p) => p.mode.id === this.vise)?.angle ?? this.cap; this.tang = vite ? (this.large ? -.075 : -.19) : .5; this.abysse.souffler(new THREE.Vector3(Math.sin(this.cap) * 3.4, 0, -Math.cos(this.cap) * 3.4), t); } }
      const m = Math.abs(k - 0.5) * 2; if (this.lieu === 'surface') eau = 1 - doux(borne((m - 0.05) / 0.62, 0, 1)); else voile = 1 - borne(m / 0.7, 0, 1);
      if (eau < 0.001) eau = 0; if (k >= 1) { this.passer(this.retitre ? 'titre' : 'cabine'); this.retitre = false; }
    }
    { const u = this.px.mat.uniforms; u.uEau.value = eau; u.uVoileEau.value = voile; }
    let releve = 0;
    if (this.etat === 'decouverte' && this.piece) {
      const p = this.piece, k = borne((e - 1.1) / 3, 0, 1); p.leve = 1 - (1 - k) ** 3; releve = 1; this.secousse = vite ? 0 : borne(e * 1.2, 0, 1) * (1 - k) * 0.03;
      const ile = this.iles.find((i) => i.mode === p.mode); if (ile) ile.leve = p.leve;
      if (e > 0.5 && e - dt <= 0.5) this.abysse.souffler(new THREE.Vector3(Math.sin(p.angle) * 6, 0, -Math.cos(p.angle) * 6), t);
      if (e > 3 && e - dt <= 3) { this.son.reveler(p.mode); this.dire(p.mode.nom, 2700); }
      this.px.mat.uniforms.uFlash.value.set(p.mode.lueur).multiplyScalar(vite ? 0 : Math.exp(-Math.max(0, e - 3) * 5) * (e > 3 ? 0.35 : 0));
      if (e > 5.6) { this.secousse = 0; this.passer('cabine'); this.afficher(); }
    }
    this.approche += ((this.etat === 'approche' ? 1 : 0) - this.approche) * Math.min(1, reel * (vite ? 20 : 4.5));
    if (this.lieu === 'surface') { this.avancerSurface(t, dt, plonge, iris, onde, dtVue); return; }
    const a = this.approche, cible = this.pieces.find((p) => p.mode.id === this.vise)!;
    const centre = Math.max(a, releve, plonge), dec = (this.large ? (this.atelierOuvert ? 0.02 : 0.165) : 0) * (1 - centre);
    let da = cible.angle - dec + this.ecart * 0.5 - this.cap; da = Math.atan2(Math.sin(da), Math.cos(da)); this.cap += da * (vite ? 1 : Math.min(1, dtVue * (this.etat === 'plongee' ? 9 : 4.2)));
    const haut = this.large ? -0.075 : -0.19; this.tang += ((this.etat === 'decouverte' ? mix(-0.3, 0, doux(borne((e - 1) / 2.6, 0, 1))) : haut * (1 - centre)) - this.tang) * Math.min(1, dtVue * 3);
    const s = this.secousse; this.cam.rotation.set(this.tang + Math.sin(t * 0.4) * 0.006 + Math.sin(t * 47) * s, -this.cap + Math.sin(t * 0.27) * 0.008 + Math.sin(t * 39) * s, Math.sin(t * 0.31) * 0.006 + Math.sin(t * 43) * s * 0.6);
    this.cabine.tire = tire; this.cabine.retrait = Math.max(doux(a), borne(plonge * 3, 0, 1));
    for (const p of this.pieces) {
      const moi = p === cible; p.choix += ((moi ? 1 : 0) - p.choix) * (vite ? 1 : Math.min(1, dtVue * 4)); const c = doux(p.choix);
      let r = mix(p.r, this.large ? 6.5 : 7.3, c); if (moi) { r = mix(r, (this.large ? 4.1 : 6.1) * this.loupe, doux(a)); r = mix(r, 0.55, plonge); }
      const gauche = this.large && !this.atelierOuvert ? THREE.MathUtils.smoothstep(Math.atan2(Math.sin(this.cap - p.angle), Math.cos(this.cap - p.angle)), 0.06, 0.3) * (1 - c) : 0; if (!moi) r += gauche * 5;
      const y = mix(p.y, 0, c) + Math.sin(t * 0.7 + p.angle * 3) * 0.07 * (1 - plonge) - (1 - p.leve) * 9.5, an = p.angle;
      p.nacelle.position.set(Math.sin(an) * r, y, -Math.cos(an) * r); p.nacelle.rotation.y = -an;
      const vu = Math.abs(Math.atan2(Math.sin(an - this.cap), Math.cos(an - this.cap))) < 0.95; p.nacelle.visible = vu; if (!vu) continue;
      const cache = !ATELIER && p.mode.acces === 'secret' && !this.mag.s.decouverts.includes(p.mode.id);
      p.globe.monde.rotation.y = moi ? this.tourneV + Math.sin(t * 0.25) * 0.28 : Math.sin(t * 0.2 + an) * 0.2; p.globe.monde.rotation.x = moi ? 0.13 + a * 0.12 : 0.1;
      p.globe.animer(t, (cache ? 0.42 : 0.72) * (1 - c) * (1 - a * 0.5) * (1 - gauche * 0.3) + c, c);
      if (p.tent) { p.tent.animer(t + an, mix(0.72, 1, c)); p.tent.mat.uniforms.uJour.value = p.tent.matV.uniforms.uJour.value = cache ? 0.55 : 1; }
      if (p.ch) p.nacelle.rotation.z = Math.sin(t * 0.5 + an) * 0.018;
    }
    this.cabine.eclairer(cible.mode.lueur, vite ? 1 : Math.min(1, dtVue * 3)); this.abysse.eclairer(cible.mode.lueur, cible.angle, vite ? 1 : Math.min(1, dtVue * 3));
    this.repere.groupe.position.copy(cible.nacelle.position); this.repere.groupe.rotation.y = -cible.angle; this.repere.animer(t, cible.mode.lueur, doux(cible.choix) * cible.leve * (1 - plonge) * (1 - a), confort.effets === 'legers', vite); this.abysse.animer(t, dt, this.cap); this.cabine.animer(t, this.angles, this.cap, cible.angle / Math.max(0.1, this.angles.at(-1) ?? 0));
    const u = this.px.mat.uniforms, v = this.projection.copy(cible.nacelle.position).project(this.cam); u.uIrisC.value.set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5); u.uIris.value = iris; u.uOnde.value = onde; u.uT.value = t; u.uLoin.value = 1;
    this.px.rendre(this.scene, this.cam);
  }
  private composerIles(l: Mode[]) {
    this.iles = this.iles.filter((i) => { if (l.includes(i.mode)) return true; this.surface.scene.remove(i.groupe); i.globe?.liberer(); i.tent?.liberer(); i.bouton.remove(); return false; });
    l.forEach((mode) => {
      if (this.iles.some((i) => i.mode === mode)) return; const secret = mode.acces === 'secret', groupe = new THREE.Group(), pos = placeDe(mode.id), bouton = document.createElement('button');
      const ile: IleVue = { id: mode.id, mode, pos, groupe, leve: 1, secret, bouton }; bouton.type = 'button'; bouton.textContent = mode.nom; bouton.style.setProperty('--c', mode.lueur); bouton.setAttribute('aria-label', mode.nom + (mode.etat === 'jouable' ? ' · Jouable' : ' · À observer')); bouton.classList.toggle('attente', mode.etat !== 'jouable'); bouton.onclick = () => (this.vise === mode.id && !this.ensemble ? this.plonger() : this.viser(mode.id));
      if (mode.id !== 'valbrume') { const g = (ile.globe = new Globe(mode.decor, mode.lueur, true)); g.groupe.scale.setScalar(2.2); groupe.add(g.groupe); if (secret) { const te = (ile.tent = new Tentacule(mode.id.length * 7 + mode.nom.charCodeAt(2), mode.lueur, true)); te.groupe.scale.setScalar(1.72); groupe.add(te.groupe); } }
      this.surface.scene.add(groupe); $('lieux').append(bouton); this.iles.push(ile);
    });
  }
  private sousIle(x: number, y: number) {
    const c = $('vue').getBoundingClientRect(), v = new THREE.Vector3(), cam = this.surface.cam; let mieux: IleVue | undefined, d0 = 1.1;
    for (const i of this.iles) { const r = i.id === 'valbrume' ? 7 : 2.4; v.copy(i.pos).setY(i.id === 'valbrume' ? 2 : i.secret ? 2.6 : 0.6); const dist = v.distanceTo(cam.position); v.project(cam); if (v.z > 1) continue; const ray = (r / (dist * Math.tan((cam.fov * Math.PI) / 360))) * c.height * 0.5, d = Math.hypot(x - (c.left + (v.x * 0.5 + 0.5) * c.width), y - (c.top + (0.5 - v.y * 0.5) * c.height)) / Math.max(ray, 22); if (d < d0) { d0 = d; mieux = i; } }
    return mieux;
  }
  /** Décale l'image pour laisser la place à la fiche : à gauche sur un écran large, en bas sur un téléphone debout. */
  private cadrerSurface() { const c = this.surface.cam, l = innerWidth, h = innerHeight; c.setViewOffset(l, h, -this.regard.dx * l, this.regard.dy * h, l, h); }

  /** Distance qui fait tenir toutes les îles dans l'image. Sur un écran debout, la mer se regarde de côté. */
  private reculTotal() {
    const c = this.surface.cam, demi = Math.tan((c.fov * Math.PI) / 360), debout = c.aspect < 1;
    return debout ? Math.max(24 / (demi * c.aspect), 38 / demi) : Math.max(41 / (demi * c.aspect), 25 / demi);
  }

  private avancerSurface(t: number, dt: number, plonge: number, iris: number, onde: number, dtVue: number) {
    const s = this.surface, cam = s.cam, g = this.regard, vite = calme(), V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), ile = this.iles.find((i) => i.id === this.vise)!, val = ile.id === 'valbrume', a = this.approche;
    const coeur = val ? V(0.6, 5, -9.5) : V(ile.pos.x, ile.secret ? 2.6 : 0.6, ile.pos.z), p = V(0, 0, 0), c = V(0, 0, 0); let dx = 0, dy = 0, v = 1.9;
    if (this.etat === 'titre') { const o = Math.sin(t * 0.09) * 0.8 + this.souris * 0.7; if (this.large) { p.set(-1.4 + o, 2.1 + Math.sin(t * 0.13) * 0.25, 13.6); c.set(0.4, 4.9, -9); dx = 0.19; } else { p.set(1 + o * 0.6, 2.4, 19); c.set(0.6, 4.4, -9); dy = 0.07; } }
    else {
      const tout = this.ensemble, f = tout ? V(-1, 0, 4.5) : val ? V(0, 1.6, 0.2) : V(ile.pos.x * 0.72, 0.4, ile.pos.z * 0.72 + 0.6), D = (tout ? this.reculTotal() : this.large ? 36 : 42) * this.zoom, el = tout ? 0.98 : 0.56, tour = this.tour + (tout && cam.aspect < 1 ? Math.PI / 2 : 0); dx = tout ? 0 : this.large && !this.atelierOuvert ? 0.15 : 0; dy = tout ? (innerHeight <= 550 ? 0.05 : 0.03) : this.large ? (val ? -0.05 : 0) : val ? 0.1 : 0.17;
      p.set(f.x + Math.sin(tour) * Math.cos(el) * D, f.y + Math.sin(el) * D, f.z + Math.cos(tour) * Math.cos(el) * D); c.copy(f);
      if (this.etat === 'decouverte') { p.set(coeur.x * 0.86, 5.2, coeur.z + 13.5); c.set(coeur.x, 2.2, coeur.z); dx = dy = 0; }
      if (a > 0.001) { const w = this.tourneV * 0.8 + Math.sin(t * 0.2) * 0.2, d = (val ? 17 : this.large ? 8.5 : 12) * this.loupe; const pa = V(coeur.x + Math.sin(w) * d, coeur.y + (val ? 3 : 3.2), coeur.z + Math.cos(w) * d); if (this.etat === 'approche') { p.copy(pa); c.copy(coeur); dx = dy = 0; } }
      if (this.etat === 'passage') { const b = s.cam.position; p.set(b.x * 0.96, 0.75, b.z * 0.93); c.set(p.x * 0.6, 1.4, p.z - 14); dx = dy = 0; v = 2.6; if (this.vers === 'surface') { v = 1.6; p.set(f.x * 0.6, 9, f.z + 24); c.copy(f); } }
    }
    if (this.debut < 1 && this.etat === 'titre' && !vite) { this.debut = Math.min(1, this.debut + dt / 5); v = 0.9; }
    if (plonge > 0) { const k = doux(Math.min(1, plonge)); p.lerp(coeur, k * 0.9); c.lerp(coeur, k); v = 6; dx *= 1 - k; dy *= 1 - k; }
    const k = vite ? 1 : 1 - Math.exp(-dtVue * v); g.p.lerp(p, k); g.c.lerp(c, k); g.dx += (dx - g.dx) * k; g.dy += (dy - g.dy) * k;
    RECUL.value += ((this.ensemble ? 2.2 : 1) - RECUL.value) * k;
    // Entre le titre et la carte, on survole les îles du premier plan au lieu de les traverser.
    if (plonge <= 0 && this.large && (this.etat === 'titre' || (this.etat === 'cabine' && this.lieu === 'surface'))) g.p.y = Math.max(g.p.y, 1.8 + 7.2 * doux(borne((g.p.z - 13.7) / 1.5, 0, 1)));
    cam.position.copy(g.p); if (cam.position.y < 0.6) cam.position.y = 0.6; const se = this.secousse * 9; cam.lookAt(g.c.x + Math.sin(t * 43) * se, g.c.y + Math.sin(t * 47) * se, g.c.z); this.cadrerSurface(); cam.updateMatrixWorld();
    // Inclure le bras et les battements du globe dans le volume de visibilité.
    this.champ.setFromProjectionMatrix(this.matrice.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    for (const i of this.iles) {
      const moi = i === ile, cache = !ATELIER && i.secret && !this.mag.s.decouverts.includes(i.id), y = (i.secret ? 3.05 : 0.98) + Math.sin(t * 0.8 + i.pos.x) * (i.secret ? 0.16 : 0.05) - (1 - i.leve) * 15; i.groupe.position.set(i.pos.x, y, i.pos.z);
      this.zoneIle.center.copy(i.groupe.position);
      i.groupe.visible = moi || this.champ.intersectsSphere(this.zoneIle);
      if (!i.groupe.visible) continue;
      if (i.globe) { i.globe.monde.rotation.y = moi && a > 0.5 ? 0 : Math.sin(t * 0.12 + i.pos.x) * 0.16; i.globe.animer(t, cache ? 0.45 : 1, moi ? 1 : 0); }
      if (i.tent) { i.tent.animer(t + i.pos.z, 1); i.tent.mat.uniforms.uJour.value = i.tent.matV.uniforms.uJour.value = cache ? 0.5 : 1; }
    }
    s.animer(t, dt, this.iles); this.etiqueter();
    const u = this.px.mat.uniforms, q = coeur.clone().project(cam); u.uIrisC.value.set(q.x * 0.5 + 0.5, q.y * 0.5 + 0.5); u.uIris.value = iris >= 1.9 ? 99 : iris; u.uOnde.value = onde; u.uT.value = t; u.uLoin.value = 0.42;
    if (this.etat !== 'mode') this.px.rendre(s.scene, cam);
  }
  /** Pose les noms sur les îles. Un nom qui en recouvrirait un autre s'efface : la réglette et les flèches y mènent toujours. */
  private etiqueter() {
    const tout = this.ensemble, dessus = tout ? 27 : 50;
    if ($('lieux').hidden) return; const l = innerWidth, h = innerHeight, v = new THREE.Vector3(), poses: { x: number; y: number; w: number }[] = [], zones = (tout ? ['voyage', 'atelier', 'vue-mer'] : ['fiche', 'voyage', 'reglette', 'atelier', 'vue-mer']).map(id => $(id).getBoundingClientRect());
    for (const q of tout ? ['#logo', '.outils'] : ['header']) zones.push(document.querySelector(q)!.getBoundingClientRect());
    // Le cadre dépasse la fiche. Réserver aussi le losange sous chaque étiquette.
    const bord = l > h && h <= 550 ? 3 : l > 1000 ? 30 : 16;
    const ordre = this.iles.map((i) => { v.copy(i.pos).setY(i.id === 'valbrume' ? 0.9 : i.secret ? 5.4 : 2.6); if (i.id === 'valbrume') v.set(-3.4, 0.9, 1.6); const d = v.distanceTo(this.surface.cam.position); v.project(this.surface.cam); return { i, x: (v.x * 0.5 + 0.5) * l, y: (0.5 - v.y * 0.5) * h, z: v.z, d: i.id === this.vise ? -1 : d }; }).sort((a, b) => a.d - b.d);
    for (const o of ordre) {
      const b = o.i.bouton, w = (b.dataset.l ? +b.dataset.l : +(b.dataset.l = String(b.offsetWidth || 90))) / 2, x = borne(o.x, w + 6, l - w - 6), moi = o.i.id === this.vise;
      const libre = o.z < 1 && Math.abs(x - o.x) < (tout ? w : 40) && o.y > (tout ? 26 : 74) && o.y < h - 40 && !poses.some((q) => Math.abs(q.x - x) < q.w + w + 4 && Math.abs(q.y - o.y) < dessus) && !(tout && ordre.some((q) => q !== o && Math.abs(q.x - x) < w + 12 && Math.abs(q.y - 8 - o.y) < 32)) && !zones.some((r, index) => {
        const marge = index === 0 && !tout ? bord : 3;
        return r.width && x + w > r.left - marge && x - w < r.right + marge &&
          o.y + 28 > r.top - marge && o.y - 22 < r.bottom + marge;
      });
      if (b.getAttribute('aria-current') !== String(moi)) b.setAttribute('aria-current', String(moi));
      // Vue d'ensemble : faute de place pour le nom, il reste un losange à toucher, poussé au besoin hors des boutons.
      const point = !libre && tout && o.z < 1; b.classList.toggle('point', point);
      if (point) {
        const px = borne(o.x, 24, l - 24); let py = o.y - 8;
        for (const r of zones) if (r.width && px > r.left - 23 && px < r.right + 23 && py > r.top - 23 && py < r.bottom + 23) py = r.top < h / 2 ? r.bottom + 23 : r.top - 23;
        b.style.visibility = ''; b.style.transform = `translate(${Math.round(px - 22)}px,${Math.round(py - 22)}px)`; continue;
      }
      b.style.visibility = libre ? '' : 'hidden'; if (!libre) continue; poses.push({ x, y: o.y, w }); b.style.transform = `translate(${Math.round(x - w)}px,${Math.round(o.y - 22)}px)`;
    }
  }

  private route() { const h = this.etat === 'titre' || (this.etat === 'passage' && !this.vers) ? '' : (this.etat === 'passage' ? this.vers : this.lieu) === 'surface' ? 'carte' : 'cabine'; try { if (location.hash.slice(1) !== h) history.pushState(null, '', h ? '#' + h : location.pathname + location.search); } catch { /* historique refusé : la navigation marche quand même */ } }
  private suivreRoute() { const h = location.hash.slice(1); if (!ROUTES.includes(h) && h) return; if (h === 'journal') this.ouvrirCarnet(); else if (h === 'cabine' && this.etat === 'titre' && this.temps === 0) { this.lieu = this.vers = 'cabine'; this.passer('cabine'); } else this.aller(h, false); }
  ouvrirCarnet() { if (this.etat !== 'cabine' && this.etat !== 'titre') return; this.son.clic(); this.surface.montrerEclats(lireVallee(stockage).eclats); this.carnet.ouvrir(this.vise); }
  /** '' : l'arrivée. 'carte' : la surface. 'cabine' : les globes. */
  aller(ou: string, noter = true) {
    if (this.etat !== 'cabine' && this.etat !== 'titre') return; if (ou !== '' && ou !== 'carte' && ou !== 'cabine') return; if (this.atelierOuvert && ou === '') return;
    this.surface.montrerEclats(lireVallee(stockage).eclats); const but: Lieu = ou === 'cabine' ? 'cabine' : 'surface';
    if (but !== this.lieu) { this.vers = but; this.retitre = ou === ''; this.passer('passage'); if (but === 'cabine') this.son.plonger(); else this.son.remonter(); }
    else if (ou === '' && this.etat !== 'titre') { this.passer('titre'); this.son.clic(); } else if (ou !== '' && this.etat === 'titre') { this.passer('cabine'); this.tour = 0; this.zoom = 1; this.son.clic(); } else return;
    if (noter) this.route(); if (ou) $(but === 'cabine' ? 'v-cabine' : 'v-carte').focus({ preventScroll: true });
  }
  private retitre = false;
  private brancherVoyage() {
    const echec = $<HTMLDialogElement>('echec-mode');
    $('revenir').onclick = () => echec.close();
    $('reessayer').onclick = () => { echec.close(); this.plonger(true); };
    $('abandonner').onclick = () => this.rentrer(); $('recharger').onclick = () => { if (this.etat === 'mode') this.relance?.(); };
    const repertoire = creerRepertoire((m, jouer) => {
        if (this.etat === 'titre') {
          this.lieu = this.vers = 'cabine';
          this.passer('cabine'); this.route();
        }
        this.choisir(m.id); this.afficher();
        if (jouer) this.plonger(true);
        else $('plonger').focus({ preventScroll: true });
    });
    $('t-modes').onclick = $('v-modes').onclick = () => repertoire(this.mag.catalogue(ATELIER), this.vise);
    $('logo').onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); this.aller(''); } };
    $('entrer').onclick = () => { const m = this.porte(); this.choisir(m.id); this.afficher(); this.plonger(); };
    $('t-carte').onclick = $('v-carte').onclick = () => this.aller('carte'); $('t-cabine').onclick = $('v-cabine').onclick = () => this.aller('cabine'); $('t-journal').onclick = $('v-journal').onclick = () => this.ouvrirCarnet();
    $('accueil').onclick = $('logo').onclick = () => this.aller(''); addEventListener('popstate', () => { if (echec.open) echec.close(); if (document.getElementById('repertoire')) { $<HTMLDialogElement>('repertoire').close(); this.suivreRoute(); } else if (this.etat === 'mode') { this.rentrer(); this.route(); } else if (this.etat === 'approche') { this.reculer(); this.suivreRoute(); } else if (this.carnet.ouvert) this.carnet.fermer(); else this.suivreRoute(); });
    addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') this.souris = (e.clientX / innerWidth - 0.5) * 2; });
  }
  /** Ce que propose l'écran d'arrivée : le dernier monde vraiment joué, sinon la porte d'entrée. */
  private porte(): Mode { const vus = this.mag.catalogue(ATELIER), d = parId.get(this.mag.s.joue || this.mag.s.dernier), ok = (m?: Mode) => !!m && vus.includes(m) && m.etat === 'jouable'; return d && ok(d) && this.mag.s.visites[d.id] ? d : (vus.find((m) => ok(m)) ?? vus[0]); }

  demarrer() {
    const sauter = limiteur();
    let av = 0, n = 0, somme = 0, enAttente = false;
    const repos = () => document.hidden || this.etat === 'mode' || this.renduPerdu;
    const image = (m: number) => {
      enAttente = false;
      if (repos()) { av = 0; return; }
      if (sauter(confort.cadence, m, !av)) { this.programmer(); return; }
      const brut = av ? (m - av) / 1000 : 1 / 60;
      av = m;
      this.manette();
      if (!document.getElementById('repertoire') && !this.carnet.ouvert && !$<HTMLDialogElement>('echec-mode').open) {
        n++; somme += brut;
        if (somme >= 1) { this.ips = Math.round(n / somme); n = somme = 0; this.atelier?.dessinerIps(); }
        this.avancer(Math.min(.05, brut), Math.min(.25, brut));
      }
      if (repos()) { av = n = somme = 0; return; }
      this.programmer();
    };
    this.programmer = () => {
      if (enAttente || repos()) return;
      enAttente = true;
      requestAnimationFrame(image);
    };
    this.programmer();
  }
}

/** Effets, cadence, mouvements, plein écran : rangés dans un volet pour que les options tiennent sans défiler. */
function monterConfort(c: Cockpit) {
  const d = document.createElement('details'); d.className = 'aide-commandes confort'; d.innerHTML = '<summary>Effets et confort</summary>';
  const relire: (() => void)[] = [], etat = document.createElement('p'); etat.setAttribute('role', 'status');
  const rang = (nom: string, id: string, cle: keyof Confort, choix: [string, string][]) => {
    const l = document.createElement('label'), s = document.createElement('select'); s.id = id; l.append(nom, s);
    for (const [v, t] of choix) s.append(new Option(t, v));
    s.onchange = () => { etat.textContent = c.regler({ [cle]: s.value } as Partial<Confort>) ? '' : 'Préférence valable uniquement pour cette session.'; };
    relire.push(() => { s.value = c.confort[cle]; }); d.append(l);
  };
  rang('Effets', 'effets-cabine', 'effets', [['complets', 'Complets'], ['legers', 'Légers']]);
  rang('Images par seconde', 'cadence-cabine', 'cadence', [['60', '60 max'], ['30', '30 max']]);
  rang('Mouvements', 'mouvements-cabine', 'mouvements', [['systeme', 'Comme l’appareil'], ['reduits', 'Réduits']]);
  if (document.fullscreenEnabled) {
    const b = document.createElement('button'); b.type = 'button'; b.id = 'plein-ecran';
    const nommer = () => { b.textContent = document.fullscreenElement ? 'Quitter le plein écran' : 'Plein écran'; };
    b.onclick = () => void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => { etat.textContent = 'Plein écran refusé par le navigateur.'; });
    document.addEventListener('fullscreenchange', nommer); nommer(); d.append(b);
  }
  d.append(etat); const tout = () => relire.forEach((f) => f()); d.addEventListener('relire', tout); tout(); return d;
}

async function ouvrir() {
  if (new URLSearchParams(location.search).get('rendu') === '2d') {
    repli(new Magasin(stockage), stockage, ATELIER);
    window.CockpitOptions?.fallback();
    return;
  }
  try {

    const c = new Cockpit();
    if (ATELIER) {
      const { Atelier } = await import('./atelier'); c.atelier = new Atelier(c, $('atelier'));

    }
    c.graphics?.mount();
    const reglages = $('reglages-cabine'), volume = document.querySelector('.volume-cabine');
    if (reglages && volume) {
      const actions = reglages.querySelector('.actions')!;
      const aide = document.createElement('details');
      aide.className = 'aide-commandes';
      aide.innerHTML = '<summary>Commandes et conseils</summary><p>Fais glisser le globe pour changer de mode. En gros plan, fais-le tourner avec le doigt ou les flèches.</p><p>Clavier · G modes, C cabine, M carte, J journal, E examiner, Échap retour.</p><p>Manette standard · X modes, Y journal, LB carte, RB cabine, Start options. Haut examine le globe dans la cabine. A valide, B revient.</p>';
      const conseil = reglages.querySelector('.conseil');
      if (conseil) aide.append(conseil);
      const plus = monterConfort(c), volets = document.createElement('div'); volets.className = 'volets'; volets.append(aide, plus); actions.before(volets);
      actions.before(volume);
      const essai = document.createElement('button');
      essai.type = 'button'; essai.id = 'tester-son'; essai.textContent = 'Tester le son';
      const etat = document.createElement('output'); etat.id = 'etat-son';
      const audio = document.createElement('div'); audio.className = 'controle-son'; audio.append(essai, etat);
      actions.before(audio);
      const volumeInput = $<HTMLInputElement>('volume-cabine');
      const retour = () => { etat.textContent = c.mag.s.muet ? 'Son coupé' : !volumeInput.valueAsNumber ? 'Volume nul' : ''; };
      const sync = () => { retour(); essai.textContent = c.mag.s.muet ? 'Activer le son' : 'Tester le son'; };
      volumeInput.addEventListener('input', retour);
      $('options-cabine').addEventListener('click', () => { aide.open = plus.open = false; reglages.scrollTop = 0; sync(); });
      for (const [d, autre] of [[aide, plus], [plus, aide]]) d.addEventListener('toggle', () => { if (d.open) { autre.open = false; d.scrollIntoView({ block: 'nearest' }); } });
      essai.onclick = () => {
        if (c.mag.s.muet) $('son').click(); else { c.son.reveiller(); c.son.clic(); }
        sync();
        if (!etat.textContent) etat.textContent = c.son.disponible ? 'Volume ' + volumeInput.value + ' %' : 'Audio indisponible';
      };
      actions.querySelector('button')!.addEventListener('click', () => {
        volumeInput.value = '70'; volumeInput.dispatchEvent(new Event('input')); sync();
        c.regler(CONFORT); plus.dispatchEvent(new Event('relire'));
      });
      // Le profil Éco allège aussi les effets ; les deux autres les rendent.
      $<HTMLSelectElement>('profil-cabine').addEventListener('change', (e) => { c.regler({ effets: (e.target as HTMLSelectElement).value === 'eco' ? 'legers' : 'complets' }); plus.dispatchEvent(new Event('relire')); });
    }
    if (ATELIER && navigator.webdriver && location.protocol === 'file:') (window as unknown as { cockpit: Cockpit }).cockpit = c; else c.demarrer();
  } catch (e) { console.error(e); const mag = new Magasin(stockage); repli(mag, stockage, ATELIER); window.CockpitOptions?.fallback(); }
}
void document.fonts.ready.then(ouvrir);
