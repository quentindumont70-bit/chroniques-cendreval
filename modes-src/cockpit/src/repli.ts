// Sans WebGL 2 : la même carte, peinte à plat à partir du même relief. Ne lit que les sauvegardes, n'écrit rien.
import { Carnet } from './carnet';
import { logo } from './logo';
import type { Mode } from './registry';
import type { Magasin } from './store';
import { CENTRE, place, relief } from './lieux';

const X0 = -36, X1 = 34, Z0 = -19, Z1 = 28;
function peindre(cv: HTMLCanvasElement, modes: Mode[]) {
  const L = (cv.width = 420), H = (cv.height = Math.round((L * (Z1 - Z0)) / (X1 - X0))), c = cv.getContext('2d')!, im = c.createImageData(L, H), iles = modes.filter((m) => m.id !== 'valbrume').map((m) => ({ p: place(m.id), c: m.lueur }));
  for (let j = 0; j < H; j++) for (let i = 0; i < L; i++) {
    const x = X0 + ((X1 - X0) * i) / L, z = Z0 + ((Z1 - Z0) * j) / H, g = ((i * 7 + j * 13) % 11) / 11, h = relief(x - CENTRE[0], z - CENTRE[1]); let t: number[];
    if (h > 0) { const o = 1 + Math.max(-0.4, Math.min(0.45, (h - relief(x - CENTRE[0] - 0.3, z - CENTRE[1] - 0.3)) * 0.9)); t = (h < 0.2 ? [226, 191, 136] : h < 1.5 ? [88, 146, 66] : h < 2.6 ? [107, 138, 82] : h < 5.4 ? [125, 118, 168] : [230, 222, 244]).map((q) => q * o); }
    else { const d = Math.min(...iles.map((q) => Math.hypot(x - q.p[0], (z - q.p[1]) * 1.15)), 99); if (d < 1.9) t = d < 1.55 ? [104, 143, 94] : [226, 191, 136]; else { const e = Math.sin(x * 1.3 + Math.sin(z)) * Math.sin(z * 2.2 + Math.sin(x * 0.7)); t = e > 0.82 ? [92, 128, 176] : h > -0.9 || d < 2.6 ? [52, 116, 150] : [22 + g * 6, 58 + g * 8, 104 + g * 8]; } }
    im.data.set([t[0], t[1], t[2], 255], (j * L + i) * 4);
  }
  c.putImageData(im, 0, 0); for (const q of iles) { c.fillStyle = q.c; c.fillRect(((q.p[0] - X0) / (X1 - X0)) * L - 2, ((q.p[1] - Z0) / (Z1 - Z0)) * H - 9, 5, 9); }
}

export function repli(mag: Magasin, stockage?: Storage, ouvertDev = false) {
  const p = document.createElement('main'); p.id = 'panne'; p.className = 'liste';
  const el = (t: string, texte = '', dans: HTMLElement = p) => { const e = document.createElement(t); e.textContent = texte; dans.append(e); return e; };
  for (const id of ['vue', 'interface', 'atelier', 'hote']) { const e = document.getElementById(id)!; e.hidden = true; e.style.display = 'none'; }
  const vus = mag.catalogue(ouvertDev), lien = (m: Mode) => (m.etat === 'jouable' && m.entree?.type === 'iframe' ? m.entree.src : undefined), titre = el('h1'), cv = document.createElement('canvas'); titre.tabIndex = -1; titre.setAttribute('aria-label', 'Outbinched'); titre.append(cv); logo(cv);
  el('p', 'Ce navigateur refuse la 3D (WebGL 2), alors le voyage se fait sur la carte à plat. Brawls se joue sans 3D ; les autres modes jouables la réclament. Une version récente de Chrome, Safari ou Firefox devrait suffire. Tes sauvegardes ne bougent pas.');
  const outils = el('p'); outils.className = 'outils'; const brawls = vus.find((m) => m.sans3D), jb = document.createElement('button'); jb.type = 'button'; jb.textContent = 'Journal';
  if (brawls) { const a = el('a', 'Jouer à ' + brawls.nom, outils) as HTMLAnchorElement; a.className = 'go'; a.href = lien(brawls)!; }
  outils.append(jb); const re = el('a', 'Réessayer la 3D', outils) as HTMLAnchorElement; re.href = 'index.html';
  const plan = el('div'); plan.className = 'plan'; const fond = document.createElement('canvas'); fond.setAttribute('aria-hidden', 'true'); plan.append(fond); peindre(fond, vus);
  for (const m of vus) { const q = place(m.id), u = lien(m), a = el(u ? 'a' : 'span', m.nom, plan); if (u) (a as HTMLAnchorElement).href = u; a.style.left = ((q[0] - X0) / (X1 - X0)) * 100 + '%'; a.style.top = ((q[1] - Z0) / (Z1 - Z0)) * 100 + '%'; a.style.setProperty('--c', m.lueur); }
  el('h2', 'Tous les modes'); const ul = el('ul'); for (const m of vus) { const li = el('li', '', ul), u = lien(m); if (u) (el('a', m.nom, li) as HTMLAnchorElement).href = u; else el('b', m.nom, li); el('span', m.sans3D ? ' · jouable ici' : m.etat === 'jouable' ? ' · demande la 3D' : ' · à venir', li); }
  document.getElementById('panne')!.replaceWith(p);
  const carnet = new Carnet(mag, stockage, (m) => { const u = lien(m); if (u) location.assign(u); }, (m) => (lien(m) ? 'Ouvrir' : 'Fermer'), undefined, ouvertDev); jb.onclick = () => carnet.ouvrir(mag.s.dernier); titre.focus();
}
