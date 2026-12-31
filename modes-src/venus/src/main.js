// Enchaînement : salon, chemin, trois pièces, seuil, chambre, retour, salon. Puis les soirs suivants.
import { Monde, robot } from './moteur.js'; import { Scene, T } from './rendu.js'; import { Son } from './son.js'; import { UI, TOUCHES } from './ui.js';
import * as LX from './lieux.js'; import { VISITE, VOIX, BOSS, CHUTE, CONSEILS, COMPETENCES } from './donnees.js';
const { min, max, hypot, PI, sin, abs, atan2, random } = Math;
const CLE = 'outbinched-venus-v1', URLP = new URLSearchParams(location.search), DEV = URLP.has('atelier'), ESSAI = URLP.has('essai');
const SOIR_LONG = 15;
const S0 = { etape: 'salon', termine: false, soirs: 0, epilogue: false, reglages: { volume: 0.7, durete: 1, reduit: matchMedia('(prefers-reduced-motion:reduce)').matches, basse: false } };
let S = structuredClone(S0); try { const l = JSON.parse(localStorage.getItem(CLE) || 'null'); if (l && typeof l === 'object') S = { ...S0, ...l, reglages: { ...S0.reglages, ...l.reglages } }; } catch { /* sauvegarde illisible : on repart du début */ }
const garder = () => { try { localStorage.setItem(CLE, JSON.stringify(S)); } catch { /* stockage refusé : la partie continue */ } };

const ui = new UI(document.getElementById('ui')), son = new Son(); let R = null;
try { if (!document.createElement('canvas').getContext('webgl2')) throw 0; R = new Scene(document.getElementById('toile'), document.getElementById('calque')); } catch { ui.r.insertAdjacentHTML('beforeend', '<div class="pan"><div><h2>Image indisponible</h2><p>Ce jeu a besoin de WebGL 2. Active l’accélération graphique du navigateur, ou essaie un autre navigateur.</p></div></div>'); }

let M = null, jeton = 0, pause = false, atelier = DEV, cockpit = false, doigt = matchMedia('(pointer:coarse)').matches, scene = 'titre', mise = 0, temps = 0, avance = 1, pilote = false; const attentes = new Set();
class Coupe extends Error {}
/** Attend une condition ou une durée, en temps de jeu. Une scène quittée s'arrête ici. */
const jusque = (f) => { const j = jeton; return new Promise((ok, ko) => attentes.add({ f, ok, ko, j })); };
const attendre = (s) => { const t = temps + s; return jusque(() => temps >= t); };
const cmd = { tenu: {}, coup: {}, axe: { x: 0, z: 0 } }; const presse = (c) => { const v = cmd.coup[c]; cmd.coup[c] = false; return v; };
const regler = () => { const r = S.reglages; son.niveau(r.volume); if (R) { R.reduit = r.reduit; if (R.basse !== r.basse) { R.basse = r.basse; R.lw = 0; } } if (M) M.durete = r.durete; };

// ---------- Outils de scène ----------
const noir = async (d = 0.8) => { R.vitVoile = 1 / d; R.voileBut = 1; await jusque(() => R.voile >= 1); };
const clair = (d = 0.9) => { R.vitVoile = 1 / d; R.voileBut = 0; };
const pose = (nom, u, p = 'debout') => { const a = R.acteur(nom, nom.replace(/\d/, '')); a.u = { face: 0, vit: 0, y: 0, ...u }; a.pose = p; return a; };
const aller = (a, x, z, v = 2.4) => { const u = a.u; a.pose = 'debout'; return jusque((dt) => { const dx = x - u.x, dz = z - u.z, d = hypot(dx, dz); if (d < 0.06) { u.vit = 0; return true; } const q = min(d, v * dt); u.x += dx / d * q; u.z += dz / d * q; u.vit = v; const b = atan2(dz, dx); u.face += atan2(sin(b - u.face), Math.cos(b - u.face)) * min(1, dt * 9); return false; }); };
const tourner = (a, f, d = 0.5) => { const u = a.u, f0 = u.face, de = atan2(sin(f - f0), Math.cos(f - f0)), t0 = temps; return jusque(() => { const k = min(1, (temps - t0) / d); u.face = f0 + de * k * k * (3 - 2 * k); return k >= 1; }); };
let ligne = null;
const dire = async (q, t) => { const d = ui.dire, p = d.querySelector('p'); d.hidden = false; d.dataset.q = q; d.querySelector('b').textContent = q; const t0 = temps; ligne = { t, passe: false, fini: false }; const l = ligne; p.textContent = ''; await jusque(() => { const n = l.fini ? t.length : min(t.length, ((temps - t0) * 46) | 0); if (p.textContent.length !== n) p.textContent = t.slice(0, n); if (n >= t.length) l.fini = true; d.querySelector('i').hidden = !l.fini; return l.passe; }); ligne = null; d.hidden = true; son.jouer('clic'); };
const suite = () => { if (!ligne) return false; if (ligne.fini) ligne.passe = true; else ligne.fini = true; return true; };
/** Le joueur a la main dans le lieu courant. `points` : [{ x, z, r, texte, faire }] */
const libre = (o, points, fin) => { M = new Monde({ marche: true, dureté: 1, ...o }); regler(); R.acteur('venus').pose = 'debout'; ui.mains(true, doigt); let der = 0; return jusque((dt) => { const v = M.v; let p = null; for (const q of points) if (!q.fait && hypot(v.x - q.x, v.z - q.z) < q.r) p = q; if (p) { const e = R.ecran(p.x, p.y ?? 2.3, p.z); ui.agirA(p.texte, { ...e, touche: p.touche }); if (!p.touche && presse('action')) { ui.agirA(null); if (p.faire() !== false) return true; } } else ui.agirA(null); fin?.pas?.(dt, v); der += hypot(v.vx, v.vz) * dt; if (der > 1.25) { der = 0; son.jouer(R.lieu.amb.dehors ? 'pas' : 'pasBois'); } return fin?.si?.(v) || false; }).finally(() => { ui.agirA(null); ui.mains(false); }); };
const etape = (e) => { S.etape = e; garder(); };

// ---------- Les scènes ----------
const jeu = {
  async salon() {
    const L = R.installer(LX.salon()); R.epure = R.epureBut = 0; son.regler('calme'); mise = 13; R.camera([-1.2, 3.1, 9.2], [0.2, 1.3, -0.6], 34, 1, true);
    const w = pose('willow', { x: 1.9, z: -2.05, face: PI / 2 }, 'sert'), v = pose('venus', { x: -5.05, z: -3.0, face: PI / 2 }); clair(1.6);
    for (const l of VISITE) {
      if (l.t) { await dire(l.q, l.t); continue; }
      if (l.geste === 'entre') { v.g.visible = false; await attendre(1.2); son.jouer('porte'); jusque((dt) => (L.porte.rotation.y += (-1.5 - L.porte.rotation.y) * min(1, dt * 3)) < -1.44).catch(() => {}); await attendre(0.5); v.u.z = -3.4; v.g.visible = true; await aller(v, -4.4, -1.4, 2.1); jusque((dt) => (L.porte.rotation.y += (0.02 - L.porte.rotation.y) * min(1, dt * 3)) > -0.03).catch(() => {}); await aller(v, 0.9, 0.62, 2.3); await tourner(v, -PI / 2, 0.4); v.u.z = 0.12; v.u.y = 0.12; v.pose = 'assise'; R.camera([-1.7, 2.3, 4.6], [1.35, 1.3, -1.0], 32, 1.1); }
      if (l.geste === 'tasses') { await attendre(0.6); L.o.t1.visible = true; son.jouer('tasse'); await attendre(0.55); L.o.t2v.visible = true; son.jouer('tasse'); await attendre(0.5); w.pose = 'verse'; son.jouer('verse'); L.o.t1.visible = true; await attendre(1.3); w.pose = 'debout'; await attendre(0.7); R.camera([2.9, 2.0, -1.9 + 0.2], [0.8, 1.42, 0.1], 30, 1.3); }
      if (l.geste === 'temps') await attendre(1.1);
      if (l.geste === 'rire') { v.regardY = 0.2; await attendre(0.6); v.regardY = -0.3; await attendre(0.9); }
      if (l.geste === 'remplit') { R.camera([-1.0, 2.2, 3.4], [1.7, 1.3, -1.4], 30, 1.2); await attendre(0.8); w.pose = 'verse'; son.jouer('verse'); await attendre(1.2); L.o.t2v.visible = false; L.o.t2.visible = true; w.pose = 'debout'; await attendre(0.5); v.regardY = 0; }
      if (l.geste === 'boite') { w.pose = 'baisse'; for (const t0 = temps; temps - t0 < 0.7;) { w.k = min(1, (temps - t0) / 0.6); await attendre(0.03); } await attendre(3.2); L.o.boite.visible = true; son.jouer('boite'); for (const t0 = temps; temps - t0 < 0.7;) { w.k = 1 - min(1, (temps - t0) / 0.6); await attendre(0.03); } w.pose = 'sert'; w.k = 1; await attendre(0.7); }
      if (l.geste === 'pousse') { const b = L.o.boite, x0 = b.position.x, t0 = temps; w.pose = 'sert'; son.jouer('boite'); await jusque(() => { const k = min(1, (temps - t0) / 1.1); b.position.x = x0 - 0.66 * k; b.position.z = -0.95 + 0.12 * k; return k >= 1; }); R.camera([-0.6, 1.9, 2.3], [1.25, 1.2, -0.95], 28, 0.9); await attendre(0.6); }
    }
    await attendre(1.2); await noir(1.4); etape('chemin'); return 'chemin';
  },

  async chemin() {
    const L = R.installer(LX.chemin()); R.epure = R.epureBut = 0; son.regler('chemin'); mise = 0; R.sensX = 1; R.camera([-46, 7.5, 13], [-34, 2.6, -8], 40, 0.55, true); clair(1.6); const vus = new Set(); let raf = 3; pose('venus', { x: -41, z: 0.2, face: 0 }); await attendre(1.4); R.cine = null;
    const pts = LX.CHEMIN.lieux.map((l) => ({ ...l, r: 3, y: 2.5, texte: COMPETENCES[l.geste][0], touche: TOUCHES[l.geste] })); let arrive = false;
    pts.push({ x: 42, z: -2, r: 1.9, y: 3, texte: 'S’arrêter devant la maison', faire: () => { arrive = true; } });
    await libre({ x: -41, z: 0.2, hx: 45, hz: 2.4, obstacles: [] }, pts, { pas: (dt, v) => {
      for (const e of M.evs || []) { const p = pts.find((q) => q.geste && hypot(v.x - q.x, v.z - q.z) < 3.4), G = { geste: 'attaque', esquive: 'esquive', garde: 'garde', respire: 'respire', reste: 'reste' }[e.t]; if (!p || G !== p.geste) continue; if (!vus.has(G)) { vus.add(G); p.fait = true; }
        if (G === 'attaque') { const c = L.coupees[0]; c.scale.y = max(0.18, c.scale.y - 0.3); R.petales(-30, 0.8, -1.6, [T.rose, [1.4, 0.35, 0.25], T.creme], 46, 4, 2.6, 0.17, 0.5); son.jouer('feuilles'); }
        if (G === 'esquive') { L.feuilles.scale.multiplyScalar(0.7); R.petales(-15, 0.2, 0.3, [[1.2, 0.6, 0.25], [1.4, 0.95, 0.4], [0.9, 0.35, 0.2]], 70, 5, 2.4, 0.18, 0.9); son.jouer('feuilles'); }
        if (G === 'respire') { L.eclot = true; son.jouer('carillon'); } if (G === 'reste') L.nuee = true; if (G === 'garde') raf = min(raf, 0.5); }
      raf -= dt; if (raf < 0 && abs(v.x - 1) < 7) { raf = 4.4; L.souffle = 1.6; son.jouer('vent'); } if (L.souffle > 0) { L.souffle -= dt; L.vent = min(1, L.souffle); R.vent = 7; if (random() < dt * 40) R.gr.jet(v.x - 9, 0.5 + random() * 3, v.z - 3 + random() * 5, 9, 0.2, 0, [T.rose, T.creme, T.vert][(random() * 3) | 0], 2, 0.12, 0.2); if (!v.garde && abs(v.x - 1) < 5) v.x = max(-45, v.x - dt * 1.4); else if (v.garde && L.souffle < 0.9 && !L.sonne) { L.sonne = true; son.jouer('carillon'); R.petales(1.6, 2, -3, [T.or, T.creme], 26, 2.4, 2, 0.12, 0.2); } } else { L.vent = (L.vent || 0) * (1 - min(1, dt)); R.vent = 0.4; L.sonne = false; }
      if (L.eclot) for (const [i, b] of L.boutons.entries()) { const k = b.scale.x; b.scale.setScalar(k + (1 - k) * min(1, dt * (1.2 + i * 0.12))); }
      if (L.nuee && !(v.reste > 0)) L.nuee = false; for (const o of L.oiseaux) { const but = L.nuee ? 1 : 0; o.k += (but - o.k) * min(1, dt * 0.9); o.g.visible = o.k > 0.02; const a = o.b + (1 - o.k) * 3, d = o.r + (1 - o.k) * 9; o.g.position.set(v.x + Math.cos(a) * d, (1 - o.k) * 6, v.z + sin(a) * d * 0.7); o.g.rotation.y = -a + PI; const w = o.k > 0.94 ? 0 : sin(temps * 26 + o.b) * 0.9; o.ai[0].rotation.x = w; o.ai[1].rotation.x = -w; if (o.k > 0.9 && random() < dt * 0.2) son.jouer('oiseau'); }
    }, si: () => arrive });
    return 'entree';
  },

  async entree() { // devant la porte : la Patiente
    if (scene !== 'chemin') { R.installer(LX.chemin()); R.epure = 0; } const x = 42; M = null; const a = pose('venus', { x, z: -1.6, face: -PI / 2 }); if (R.voile > 0.5) R.camera([x + 0.4, 3.4, 10], [x, 2.2, -4], 34, 1, true); R.camera([x - 2.1, 1.9, 2.2], [x + 0.2, 1.5, -2.2], 32, 0.9); son.regler('chemin'); mise = 0; clair(); await attendre(1.6); await tourner(a, 0.5, 0.9); let pris = false; ui.mains(false);
    await jusque(() => { const e = R.ecran(x, 2.45, -1.6); ui.agirA('Infuser la Patiente', e); return (pris = presse('action')); }); void pris; ui.agirA(null); a.pose = 'infuse'; son.jouer('tasse'); await attendre(2.2); son.jouer('infuse'); a.regardY = 0.1; R.epureBut = 1; son.regler('maison'); R.camera([x, 2.6, 7.4], [x, 2, -3.4], 34, 0.5); await attendre(3.6); a.pose = 'debout'; await tourner(a, -PI / 2, 0.7); const p = R.lieu.porte; son.jouer('porte'); jusque((dt) => (p.rotation.y += (-1.7 - p.rotation.y) * min(1, dt * 2)) < -1.62).catch(() => {}); await attendre(0.7); await aller(a, x, -3.5, 1.5); await noir(1); etape('couloir0'); return 'couloir0';
  },

  async couloir(n) {
    R.installer(LX.couloir({ etape: n })); R.epure = R.epureBut = 1; mise = 0; const noms = ['reflet', 'jamais', 'beaute', 'seuil', 'chambre'], x0 = [-13, LX.PORTES.reflet, LX.PORTES.jamais, LX.PORTES.beaute, 13][n]; son.regler(n >= 3 ? 'silence' : 'maison'); R.camera([x0 * 0.7, 4.6, 11.6], [x0 * 0.75, 1.25, 0], 34, 4, true); R.cine = null; clair(); let ou = null;
    const x = [LX.PORTES.reflet, LX.PORTES.jamais, LX.PORTES.beaute, 13.2, 9.4][n], z = n === 3 ? 0.6 : -2.2; await libre({ x: x0, z: n === 4 ? 0.6 : n ? -1.6 : 0.6, face: n === 4 ? PI : n ? PI / 2 : 0, hx: 13.4, hz: 2.3 }, [{ x, z, r: n === 3 ? 1.6 : 1.5, y: 3, texte: n === 3 ? 'Avancer' : 'Entrer', faire: () => { ou = noms[n]; } }]);
    const a = R.acteur('venus'); a.u = { x: M.v.x, z: M.v.z, face: M.v.face, vit: 0 }; M = null; if (n !== 3) son.jouer('porte'); await Promise.race([aller(a, n === 3 ? 14 : x, n === 3 ? 0.6 : -2.7, 1.8), attendre(0.9)]); await noir(0.7); etape(ou); return ou;
  },

  async combat(type) {
    const L = R.installer(LX['piece_' + type]()); R.epure = R.epureBut = 1; mise = 0; son.regler('maison'); const vx = VOIX[type]; M = new Monde({ boss: type, x: -4.5, z: 0.4 }); regler(); M.gele = 1; R.acteur('voix', type); R.acteur('venus');
    M.b.x = 2.4; M.b.z = -1; const chutes = (jeu.chutes ||= {}); const court = (chutes[type] || 0) > 0; R.camera([M.b.x - 3.2, 2.3, 4.6], [M.b.x + 0.2, type === 'jamais' ? 1.7 : 1.45, -1], 32, 0.6, true); clair(); await attendre(court ? 0.4 : 1); if (!court) { ui.parler(vx.entree, 4.6); await attendre(4.2); } R.camera([0, 7.4, 13.2], [0, 1, 0], 34, 2.4); await attendre(0.8); R.cine = null; son.regler('combat'); ui.nommer(BOSS[type].nom); ui.combat(true); ui.mains(true, doigt); M.gele = 0;
    if (court) ui.noter(CONSEILS[type][min(CONSEILS[type].length - 1, chutes[type] - 1)], 6); let fil = 9, i = 0, ryt = 0;
    await jusque((dt) => {
      for (const e of M.evs || []) { if (e.t === 'bascule') { ui.parler(vx.bascule, 5.4); fil = 16; } if (e.t === 'compliment') { ui.parler(e.texte, 4.8); ui.inviter(e.reponse); son.jouer('compliment'); } if (e.t === 'accepte' || e.t === 'ignore' || e.t === 'cede' || e.t === 'chute') ui.inviter(null); if (e.t === 'encore' && e.k > 1 && e.k === e.n) ui.parler('Encore un.', 1.4); if (e.t === 'rythme') { son.jouer('tic', e.n); ryt = e.n; } }
      void ryt; fil -= dt; if (fil < 0 && !M.invite && !M.fini) { ui.parler(vx.fil[i++ % vx.fil.length], 2.6); fil = 13; } ui.maj(M); return !!M.fini;
    }); void L;
    ui.mains(false); ui.combat(false); ui.inviter(null); ui.taire(); const v = M.v, bo = { ...M.b }, chute = M.fini === 'chute', va = R.acteur('venus'), vo = R.acteurs.voix;
    if (chute) { chutes[type] = (chutes[type] || 0) + 1; son.jouer('chute'); son.regler('maison'); M = null; va.u = { x: v.x, z: v.z, face: v.face, vit: 0 }; va.pose = 'genou'; vo.u = { x: bo.x, z: bo.z, face: bo.face, vit: 0 }; R.camera([v.x - 1.6, 2, v.z + 5], [v.x, 0.9, v.z], 32, 1.4); await attendre(1.4); ui.noter(CHUTE, 4.6); await attendre(3.4); await noir(1); return type; }
    chutes[type] = 0; M = null; va.u = { x: v.x, z: v.z, face: atan2(bo.z - v.z, bo.x - v.x), vit: 0 }; vo.u = { x: bo.x, z: bo.z, face: bo.face, vit: 0, sonne: 1 }; const derniere = type === 'beaute'; son.regler(derniere ? 'silence' : 'maison'); R.camera([bo.x - 3, 2.6, bo.z + 7.2], [bo.x * 0.75 + v.x * 0.25, 1.1, bo.z], 32, 1);
    // La Voix quitte les deux premières pièces ; dans la troisième, elle se dissout. Aucun dernier mot.
    const C = { reflet: [T.argent, T.blanc], jamais: [T.papier, T.creme], beaute: [T.rose, T.or, T.creme] }[type], h = vo.haut, d = derniere ? 6 : 1.8; if (derniere) { await attendre(1.4); son.jouer('dissout'); vo.u.sonne = 0; vo.pose = 'debout'; } const t0 = temps, y0 = 0; await jusque((dt) => { const k = min(1, (temps - t0) / d); vo.g.scale.set(1 - k * 0.25, max(0.02, 1 - k), 1 - k * 0.25); void y0; for (let q = 0; q < (derniere ? 90 : 130) * dt; q++) { const y = h * (1 - k) * (0.6 + random() * 0.4); R.gr.jet(bo.x + (random() - 0.5) * 0.8, y, bo.z + (random() - 0.5) * 0.6, (random() - 0.5) * 0.8, derniere ? 0.5 + random() * 0.6 : 1 + random() * 2, (random() - 0.5) * 0.8, C[(random() * C.length) | 0], derniere ? 3.6 : 1.6, 0.11, derniere ? -0.08 : -0.3); } return k >= 1; }); vo.g.visible = false;
    if (derniere) { await aller(va, bo.x, bo.z + 0.1, 1.2); await tourner(va, PI / 2 + 0.3, 1); R.camera([0, 5.4, 13], [0, 1.4, -0.6], 34, 0.35); await attendre(5); } else await attendre(0.8); await noir(derniere ? 1.8 : 0.9); const n = { reflet: 1, jamais: 2, beaute: 3 }[type]; etape('couloir' + n); return 'couloir' + n;
  },

  async seuil() { // rien à combattre : partir, ou rester
    const L = R.installer(LX.seuil()); void L; R.epure = R.epureBut = 1; son.regler('silence'); mise = 0; let part = false, tient = 0; R.camera([0, 4.6, 11.6], [0, 1.25, -0.2], 34, 4, true); clair(1.6); R.cine = null; const pts = [{ x: -4.7, z: 0.6, r: 1, y: 2.4, texte: 'Repartir', faire: () => { part = true; } }];
    await libre({ x: -3, z: 1.2, face: 0, hx: 5, hz: 2.4 }, pts, { pas: (dt, v) => { const pres = hypot(v.x, v.z + 2.2) < 1.9; if (v.reste > 0 && pres) tient += dt; else tient = 0; if (pres && !v.reste && !part) { const e = R.ecran(0, 2.6, -2.4); ui.agirA('Je Reste', { ...e, touche: TOUCHES.reste }); if (!R.cine) R.camera([0, 3, 8], [0, 1.4, -1.6], 33, 0.8); } else if (!pres && !(v.reste > 0)) R.cine = null; }, si: () => part || tient > 2 }).catch((e) => { throw e; });
    ui.agirA(null); const v = M.v; if (part) { M = null; await noir(1); return 'couloir3'; } const a = R.acteur('venus'); M = null; a.u = { x: v.x, z: v.z, face: v.face, vit: 0 }; R.camera([0.5, 2.2, 5.6], [0, 1.05, -2.4], 32, 0.35); await attendre(5); await aller(a, 0, -2.55, 0.8); await tourner(a, PI / 2, 1.4); a.pose = 'seuil'; a.u.y = 0.1; await attendre(3); R.camera([0.2, 1.5, 2.6], [0, 0.85, -2.6], 30, 0.25); await attendre(8); a.regardY = -0.14; await attendre(2.4); await noir(2); etape('couloir4'); return 'couloir4';
  },

  async chambre() {
    const L = R.installer(LX.chambre()); R.epure = R.epureBut = 1; son.regler('silence'); mise = 0; R.camera([0, 4.6, 11.6], [0, 1.25, -0.2], 34, 4, true); clair(1.6); R.cine = null; let k = 0; pose('venus', { x: 4.6, z: 1.6, face: PI });
    await libre({ x: 4.4, z: 1.7, face: PI, hx: 5, hz: 2.4, obstacles: [{ x: -4.6, z: -1.2, r: 1.1 }, { x: -4.6, z: -0.2, r: 1.1 }] }, [{ x: 3.1, z: -1.6, r: 1.5, y: 2.1, texte: 'Écrire', faire: () => {} }]); M = null; const a = R.acteur('venus'); a.u = { x: 3.1, z: -1.85, face: -PI / 2, vit: 0, y: 0 }; a.pose = 'ecrit'; R.camera([0.7, 2.5, 1.6], [3.1, 1.1, -2.4], 32, 1.1); await attendre(2.6); await noir(0.7);
    // Maintenir pour écrire. Quand la page est pleine, c'est relâcher qui termine la lettre.
    const F = R.installer(LX.feuille()); R.camera(...[F.cam.pos, F.cam.regard].map((q) => q.toArray()), F.cam.fov, 1, true); son.regler('lettre'); clair(1); let pl = 0; ui.noter(doigt ? 'Garde le doigt posé.' : 'Maintiens E.', 0); if (doigt) ui.manche.hidden = true; const plein = document.createElement('button'); plein.id = 'papier'; plein.setAttribute('aria-label', 'Écrire'); plein.style.cssText = 'position:absolute;inset:70px 0 0 0;'; plein.onpointerdown = (e) => { plein.setPointerCapture(e.pointerId); cmd.tenu.action = true; }; plein.onpointerup = plein.onpointercancel = () => (cmd.tenu.action = false); ui.r.prepend(plein);
    try { await jusque((dt) => { const on = !!cmd.tenu.action && k < 1; if (on) { k = min(1, k + dt / 17); if (k > 0.05) ui.noter(null); if ((pl -= dt) < 0) { pl = 0.1 + random() * 0.16; son.jouer('plume'); } } F.ecrire(k, dt, on); return k >= 1 && !cmd.tenu.action; }); } finally { plein.remove(); cmd.tenu.action = false; }
    const t0 = temps; await jusque((dt) => { F.retirer(dt); return temps - t0 > 2.4; }); await attendre(1.2); await noir(1.2);
    const L2 = R.installer(LX.chambre()); void L; son.regler('silence'); const b = pose('venus', { x: -2.6, z: -1.0, face: PI }); R.camera([-1.4, 2.7, 4.4], [-4, 0.9, -1.2], 32, 1, true); clair(1); await attendre(0.8); await aller(b, -3.35, -1.1, 1); b.pose = 'sert'; await attendre(0.7); L2.lettre.visible = true; son.jouer('feuilles'); await attendre(1); b.pose = 'debout'; await attendre(1.6); await tourner(b, 0.15, 1); aller(b, 3.4, 1.4, 1.1).catch(() => {}); R.camera([-2.6, 2.2, 3.2], [-4.6, 0.85, -1.3], 30, 0.3); await attendre(6.5); await noir(2.2); etape('retour'); return 'retour';
  },

  async retour() { // le même chemin, dans l'autre sens : la maison est juste une maison
    R.installer(LX.chemin({ retour: true })); R.epure = 1; R.epureBut = 0; son.regler('chemin'); mise = 0; R.sensX = -1; pose('venus', { x: 42, z: -2.4, face: PI / 2 }); R.camera([42, 3.2, 9.5], [42, 2.3, -4], 34, 1, true); clair(2); await attendre(2.8); R.cine = null; await libre({ x: 42, z: -2.1, face: PI / 2, hx: 45, hz: 2.4 }, [], { si: (v) => v.x < -38 }); M = null; await noir(1.8); etape('apres'); return 'apres';
  },

  async apres() { // la fermeture
    const L = R.installer(LX.salon({ nuit: 1 })); R.epure = R.epureBut = 0; son.regler('calme'); mise = 12; const v = pose('venus', { x: -3.55, z: 0.7, face: 0, y: 0 }, 'assise'), w = pose('willow', { x: 1.4, z: 0.9, face: PI }); L.o.a1.visible = true; R.camera([-0.4, 2.5, 7.4], [-2.2, 1.15, 0], 32, 1, true); clair(2); await attendre(2.4); v.pose = 'boire'; await attendre(2); v.pose = 'assise'; await attendre(1); await aller(w, -2.05, 1.25, 1.3); await tourner(w, PI + 0.35, 0.4); w.pose = 'verse'; son.jouer('verse'); await attendre(1.8); w.pose = 'debout'; await attendre(1.2); await aller(w, 2.4, 1.6, 1.4); for (let i = 1; i >= 0; i--) { w.pose = 'sert'; await attendre(0.5); son.jouer('clic'); L.lampes[i].userData.i = i ? 0 : 9; w.pose = 'debout'; if (i) await attendre(1.4); } R.camera([-1.3, 2, 5], [-2.8, 1.1, 0.5], 30, 0.4); await aller(w, -1.6, 0.72, 1.3); w.u.x = -1.62; w.u.face = PI; w.pose = 'assise'; await attendre(4.5);
    son.jouer('fin'); await noir(2.6); S.termine = true; etape('soirs'); await attendre(0.6); let ch = null; ui.fin([['Revenir au salon', () => (ch = 'soir')], ['Écran titre', () => (ch = 'titre')], ...(cockpit ? [['Quitter', () => quitter()]] : [])]); try { await jusque(() => ch); } finally { ui.fermerFin(); } return ch;
  },

  async soir() {
    const n = S.soirs + 1, ep = !S.epilogue && n >= SOIR_LONG, tps = ep ? 'clair' : ['clair', 'pluie', 'clair', 'neige', 'clair', 'pluie'][n % 6], L = R.installer(LX.salon({ nuit: 1, temps: tps })); R.epure = R.epureBut = 0; son.regler('calme'); mise = 12; L.o.a1.visible = true; const v = pose('venus', { x: -3.55, z: 0.7, face: 0 }, 'assise'), w = pose('willow', { x: 2.2, z: -2.05, face: PI / 2 }); R.camera([-0.2, 2.6, 8.2], [-1.5, 1.2, -0.4], 32, 1, true); clair(1.6);
    if (ep) { await attendre(3.4); R.camera([-1.6, 1.9, 4.2], [-3.5, 1.2, 0.5], 28, 0.7); await attendre(1.6); await regarde(v, 4);
      son.regler('silence'); R.camera([-4.75, 1.7, 2.2], [-4.95, 1.5, -3.4], 32, 1, true); v.g.visible = false; const o = pose('ombre', { x: -5.05, z: -3.53, face: PI / 2 }); o.g.scale.x = 0.03; await attendre(1.2); son.jouer('porte'); await jusque((dt) => (L.porte.rotation.y += (-1.75 - L.porte.rotation.y) * min(1, dt * 1.5)) < -1.7); await attendre(3.6);
      v.g.visible = true; w.u.x = -1.7; w.u.z = 1.35; w.u.face = PI + 0.6; w.pose = 'debout'; v.regard = 0; v.pose = 'assise'; o.g.visible = false; L.porte.rotation.y = 0; R.camera([-1.9, 2.15, 4.7], [-2.65, 1.2, 0.65], 28, 1, true); await attendre(1.2); w.pose = 'sert'; await attendre(0.7); L.o.a2.visible = true; son.jouer('tasse'); await attendre(3); await noir(2.4); S.epilogue = true; S.soirs = n; garder(); await attendre(1.4); return 'titre'; }
    let part = false; await attendre(2); const tic = !S.epilogue && n % 4 !== 0, tt = temps + 3 + random() * 2; let fait = false, bu = 0, fini = temps + 15; ui.agirA(null);
    await jusque(() => { const e = R.ecran(-3.4, 2.15, 0.7); if (temps > bu) { ui.agirA('Une gorgée', e); if (presse('action')) { v.pose = 'boire'; son.jouer('tasse'); bu = temps + 2.6; ui.agirA(null); setTimeoutJeu(1.7, () => (v.pose = 'assise')); } } if (tic && !fait && temps > tt && v.pose === 'assise') { fait = true; regarde(v, 2.2).catch(() => {}); } return temps > fini || part; });
    ui.agirA(null); await attendre(0.3); await aller(Object.assign(v, { pose: 'debout' }), -4.2, -0.4, 1.7); await aller(v, -5.05, -2.9, 1.7); son.jouer('porte'); jusque((dt) => (L.porte.rotation.y += (-1.4 - L.porte.rotation.y) * min(1, dt * 3)) < -1.3).catch(() => {}); await noir(1.2); S.soirs = n; garder(); return 'titre';
  },
};
const regarde = async (v, d) => { const b = v.regard, vers = (c, s) => { const t0 = temps, a = v.regard; return jusque(() => { const k = min(1, (temps - t0) / s); v.regard = a + (c - a) * k; return k >= 1; }); }; await vers(1.15, 0.7); await attendre(d); await vers(b, 0.9); };
const setTimeoutJeu = (s, f) => attendre(s).then(f, () => {});
const SCENES = [['salon', 'Salon'], ['chemin', 'Chemin'], ['entree', 'La Patiente'], ['couloir0', 'Couloir'], ['reflet', 'Pièce 1'], ['jamais', 'Pièce 2'], ['beaute', 'Pièce 3'], ['seuil', 'Le Seuil'], ['chambre', 'La Chambre'], ['retour', 'Retour'], ['apres', 'Fermeture'], ['soir', 'Un soir'], ['soir2', 'Un soir, variante']];
const lancer = (id) => id.startsWith('couloir') ? jeu.couloir(+id[7]) : BOSS[id] ? jeu.combat(id) : jeu[id]();

const couper = () => { jeton++; for (const a of attentes) if (a.j !== jeton) { attentes.delete(a); a.ko(new Coupe()); } ligne = null; M = null; ui.dire.hidden = true; ui.combat(false); ui.mains(false); ui.agirA(null); ui.inviter(null); ui.taire(); ui.fermerTitre(); ui.fermerFin(); cmd.coup = {}; };
async function jouer(id) {
  couper(); const j = jeton; if (id === 'soir2') { S.soirs = SOIR_LONG - 1; S.epilogue = false; id = 'soir'; } if (id === 'titre') return titre(); if (pause) reprendre(); ui.pauseb.hidden = false; R.lent = 0;
  try { if (R.voile < 1) await noir(0.35); while (id !== 'titre' && j === jeton) { cmd.coup = {}; const p = lancer(id); scene = id; id = await p; } if (j === jeton) titre(); } catch (e) { if (!(e instanceof Coupe)) { console.error(e); window.erreurVenus = String(e.stack || e); } }
}
function titre() {
  couper(); scene = 'titre'; ui.pauseb.hidden = false; const j = jeton; const aff = () => { if (j !== jeton) return; const ep = S.epilogue, L = ep ? LX.vitrine() : LX.chemin({ retour: S.termine }); R.installer(L); R.epure = R.epureBut = 0; mise = 0; if (ep) R.camera([0.6, 2.4, 10.5], [-1.4, 2.15, 0], 34, 1, true); else { R.camera([31, 3.2, 12.5], [37.6, 2.7, -4], 36, 1, true); } son.regler(ep ? 'calme' : 'chemin'); clair(1.4);
    const enCours = !S.termine && S.etape !== 'salon', b = S.termine ? [['Passer au salon', () => jouer('soir')], ['Refaire le voyage', () => { S.etape = 'salon'; garder(); jouer('salon'); }]] : enCours ? [['Reprendre', () => jouer(S.etape)], ['Recommencer', () => { S.etape = 'salon'; garder(); jouer('salon'); }]] : [['Commencer', () => jouer('salon')]]; if (cockpit) b.push(['Quitter', quitter]); ui.titre({ sous: S.termine ? 'Le salon est ouvert.' : 'Un an aujourd’hui, exactement.', boutons: b }); };
  if (R.voile < 1 && R.lieu) noir(0.5).then(aff, () => {}); else aff();
}
const quitter = () => { garder(); parent.postMessage({ type: 'outbinched:quitter', resultat: { titre: 'Le Pèlerinage de Vénus', texte: S.termine ? 'Le salon est ouvert.' : 'Le chemin attend.' } }, '*'); };
function mettreEnPause() { if (pause || !R) return; pause = true; cmd.tenu = {}; cmd.axe = { x: 0, z: 0 }; son.pause(true); ui.pause({ reglages: S.reglages, doigt, cockpit, atelier, scenes: SCENES, recommencer: !!BOSS[scene], regler: (n, v) => { S.reglages[n] = v; regler(); garder(); }, aller: (s) => jouer(s), action: (a) => { if (a === 'reprendre') reprendre(); if (a === 'recommencer') jouer(scene); if (a === 'titre') { reprendre(); jouer('titre'); } if (a === 'quitter') { reprendre(); quitter(); } } }); }
function reprendre() { pause = false; ui.fermerPause(); son.pause(false); cmd.coup = {}; der = 0; }

// ---------- Commandes ----------
const CODES = { KeyJ: 'attaque', KeyK: 'garde', ShiftLeft: 'garde', Space: 'esquive', KeyQ: 'respire', KeyR: 'refuse', KeyF: 'reste', KeyE: 'action', Enter: 'action' }, DIR = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] }; const dirs = new Set(); // positions physiques : ZQSD sur un clavier français, touche A à gauche pour la respiration
const passerDoigt = (d) => { if (doigt === d) return; doigt = d; document.body.classList.toggle('doigt', d); if (!ui.kit.hidden) ui.manche.hidden = !d; }; document.body.classList.toggle('doigt', doigt);
const activer = (c, on) => { if (on) { if (!cmd.tenu[c]) cmd.coup[c] = true; cmd.tenu[c] = true; } else cmd.tenu[c] = false; };
addEventListener('keydown', (e) => { son.reveiller(); if (e.code === 'Escape' || e.code === 'KeyP') { if (!e.repeat) pause ? reprendre() : mettreEnPause(); return; } if (pause) return; const enBouton = document.activeElement?.closest?.('#titre,#fin'); if (enBouton && (e.code === 'Enter' || e.code === 'Space')) return; if (DIR[e.code] || CODES[e.code]) e.preventDefault(); passerDoigt(false); if (DIR[e.code]) dirs.add(e.code); if (e.repeat) return; if (ligne && ['Enter', 'Space', 'KeyE', 'KeyJ'].includes(e.code)) { suite(); return; } if (CODES[e.code]) activer(CODES[e.code], true); });
addEventListener('keyup', (e) => { dirs.delete(e.code); if (CODES[e.code]) activer(CODES[e.code], false); }); addEventListener('blur', () => { dirs.clear(); cmd.tenu = {}; if (M?.b && !M.fini) mettreEnPause(); });
document.getElementById('toile').addEventListener('pointerdown', (e) => { son.reveiller(); if (e.pointerType !== 'mouse' || pause) return; passerDoigt(false); if (ligne) return void suite(); activer(e.button === 2 ? 'garde' : 'attaque', true); }); addEventListener('pointerup', (e) => { if (e.pointerType === 'mouse') { activer('attaque', false); activer('garde', cmd.tenu.gardeB); } }); addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('pointerdown', (e) => { son.reveiller(); if (e.pointerType !== 'mouse') passerDoigt(true); }, true); ui.dire.onclick = suite;
for (const [c, b] of Object.entries(ui.boutons)) { b.onpointerdown = (e) => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch { /* pointeur simulé */ } activer(c, true); }; b.onpointerup = b.onpointercancel = () => activer(c, false); }
for (const b of [ui.agir, ui.invite]) b.onpointerdown = (e) => { e.preventDefault(); const t = b === ui.agir ? b.querySelector('kbd').textContent : 'E', c = Object.keys(TOUCHES).find((k) => TOUCHES[k] === t) || 'action'; cmd.coup[c] = true; if (c === 'garde') { cmd.tenu.garde = true; setTimeout(() => (cmd.tenu.garde = false), 1500); } }; ui.pauseb.onclick = mettreEnPause;
{ const m = ui.manche; let id = null, o = null; const base = document.createElement('i'), tete = document.createElement('b'); base.hidden = tete.hidden = true; m.append(base, tete); const place = (q, x, y) => { q.style.left = x + 'px'; q.style.top = y + 'px'; }; m.onpointerdown = (e) => { if (id != null) return; id = e.pointerId; try { m.setPointerCapture(id); } catch { /* pointeur simulé */ } o = { x: e.clientX, y: e.clientY }; base.hidden = tete.hidden = false; place(base, o.x, o.y); place(tete, o.x, o.y); }; m.onpointermove = (e) => { if (e.pointerId !== id) return; let x = e.clientX - o.x, y = e.clientY - o.y; const d = hypot(x, y), k = d > 50 ? 50 / d : 1; x *= k; y *= k; place(tete, o.x + x, o.y + y); cmd.axe = d > 8 ? { x: x / 50, z: y / 50 } : { x: 0, z: 0 }; }; m.onpointerup = m.onpointercancel = (e) => { if (e.pointerId !== id) return; id = null; cmd.axe = { x: 0, z: 0 }; base.hidden = tete.hidden = true; }; }

// ---------- Boucle ----------
const SONS = { geste: (e) => son.jouer(e.n === 2 ? 'balaie' : 'liane'), coup: (e) => son.jouer(e.fort ? 'touchefort' : 'touche'), esquive: () => son.jouer('esquive'), parade: () => son.jouer('parade'), blesse: () => son.jouer('blesse'), zone: () => son.jouer('annonce'), impact: () => son.jouer('impact'), respire: () => son.jouer('respire'), compte: (e) => son.jouer('compte', e.n), refuse: () => son.jouer('refuse'), reste: () => son.jouer('reste'), reflets: () => son.jouer('miroirs'), interrompt: () => son.jouer('verre'), ouverture: () => son.jouer('verre'), cedeCoup: () => son.jouer('cede'), cede: () => son.jouer('verre'), accepte: () => son.jouer('accepte'), malus: () => son.jouer('malus') };
const robotS = {}; let der = 0;
function pas(dt) {
  temps += dt; if (M) { let x = cmd.axe.x, z = cmd.axe.z; for (const c of dirs) { x += DIR[c][0]; z += DIR[c][1]; } const c = { dx: x, dz: z, garde: !!cmd.tenu.garde }; if (!M.gele) for (const k of ['attaque', 'esquive', 'respire', 'refuse', 'reste']) c[k] = presse(k); if (M.b) c.action = presse('action'); if (M.b && cmd.tenu.attaque && !M.v.coup) c.attaque = true; if (!M.gele) M.pas(dt, pilote && M.b ? robot(M, robotS) : c); M.evs = M.relever(); for (const e of M.evs) { SONS[e.t]?.(e); R.evenement(e, M); } }
  if ((scene === 'soir' || scene === 'apres') && R.lieu.o?.a1 && R.acteurs.venus) R.lieu.o.a1.visible = R.acteurs.venus.pose !== 'boire';
  for (const a of [...attentes]) { let ok = false; try { ok = a.f(dt); } catch (e) { attentes.delete(a); a.ko(e); continue; } if (ok) { attentes.delete(a); a.ok(); } }
}
function tour(t) {
  requestAnimationFrame(tour); if (!R) return; const reel = der ? min(0.05, (t - der) / 1000) : 0.016; der = t; if (pause) return; let dt = reel; if (R.arret > 0) { R.arret -= reel; dt = 0; } else if (R.lent > 0) { R.lent -= reel; dt = reel * 0.3; } for (let i = 0; i < avance; i++) pas(dt); R.image(dt * avance, M, { mise });
}
addEventListener('message', (e) => { const d = e.data; if (!d || typeof d !== 'object') return; if (d.type === 'outbinched:bienvenue') { const c = d.contexte || {}; const avant = cockpit; cockpit = parent !== window; document.body.classList.toggle('cockpit', cockpit); atelier ||= !!c.atelier; if (typeof c.volume === 'number') S.reglages.volume = c.volume; if (c.mouvementReduit) S.reglages.reduit = true; regler(); if (!avant && scene === 'titre') titre(); } if (d.type === 'outbinched:pause') mettreEnPause(); if (d.type === 'outbinched:reprise' && pause) reprendre(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && scene !== 'titre') mettreEnPause(); });
if (R) { regler(); titre(); requestAnimationFrame(tour); if (URLP.has('scene')) jouer(URLP.get('scene')); } if (parent !== window) parent.postMessage({ type: 'outbinched:pret' }, '*');
if (ESSAI) window.venus = { get S() { return S; }, get M() { return M; }, get scene() { return scene; }, R, ui, son, jouer, cmd, suite, get temps() { return temps; }, set avance(n) { avance = n; }, set pilote(b) { pilote = b; }, get ligne() { return ligne; } };
