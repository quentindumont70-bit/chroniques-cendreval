/** La carte : peinte une fois depuis le vrai relief, puis annotée avec ce que le joueur a trouvé. Un accès caché n'y laisse aucune trace. */
import {cheminMonde, eauMonde, ecartVallee, ARBRES, ECLATS, type EclatId, FEUX, LIEUX_MONDE, reliefVallee} from '../src/monde.ts';
import {MAISONS} from '../src/relief-vallee.ts';
import {RAMPES} from '../src/rampes.ts';
import {objectif, type Partie} from './aventure.ts';
const X0 = -285, Z0 = -350, PAS = 2, W = 300, H = 180;
export function creerCarte(racine: HTMLElement, aller: (feu: string) => void) {
  const toile = racine.querySelector('canvas')!, plan = racine.querySelector<HTMLElement>('.plan')!, texte = racine.querySelector('.cote p')!, liste = racine.querySelector<HTMLElement>('.feux')!; let peinte = false;
  const peindre = () => { peinte = true; const c = toile.getContext('2d')!, im = c.createImageData(W, H), rvb = (h: string) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }, R = Object.fromEntries((['herbe', 'pin', 'chemin', 'roche', 'eau', 'loin', 'tuile'] as const).map(k => [k, RAMPES[k].map(rvb)]));
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = X0 + i * PAS, z = Z0 + j * PAS, y = reliefVallee(x, z), e = ecartVallee(x, z), om = (reliefVallee(x - 2, z) - y) * .5 + (reliefVallee(x, z - 2) - y) * .3; let r = R.herbe, v = 2.6 + om * 1.4; if (z > 2) { r = R.roche; v = 0; } else if (eauMonde(x, z) > y) { r = R.eau; v = 2 + ((i + j) % 7 === 0 ? 1 : 0); } else if (e > 47) { r = R.roche; v = 1.6 + om * .9; } else if (cheminMonde(x, z) > .45) { r = R.chemin; v = 3.4; } else if (e > 20) { r = R.pin; v = 2.6 + om; } const k = Math.max(0, Math.min(5, Math.floor(v + ((i ^ j) & 1) * .5))); im.data.set([...r[k], 255], (j * W + i) * 4); }
    c.putImageData(im, 0, 0); const point = (x: number, z: number, w: number, col: string) => { c.fillStyle = col; c.fillRect(Math.round((x - X0) / PAS - w / 2), Math.round((z - Z0) / PAS - w / 2), w, w); }; for (const a of ARBRES) point(a.x, a.z, 2, RAMPES[a.genre === 2 ? 'feuillu' : 'pin'][a.genre === 2 ? 2 : 1]); for (const [x, z] of MAISONS) { point(x, z, 5, RAMPES.tuile[1]); point(x, z - 1, 3, RAMPES.tuile[3]); } };
  const poser = (tag: string, t: string, x: number, z: number, cl = '') => { const e = document.createElement(tag); e.textContent = t; e.className = cl; e.style.left = (x - X0) / PAS / W * 100 + '%'; e.style.top = (z - Z0) / PAS / H * 100 + '%'; plan.append(e); return e; };
  return {montrer(p: Partie, j: {x: number; z: number; yaw: number}) {
    if (!peinte) peindre(); plan.querySelectorAll('span,b').forEach(e => e.remove()); liste.replaceChildren(); texte.textContent = objectif(p);
    for (const l of LIEUX_MONDE) if (p.vus.includes(l.id)) poser('span', l.nom, l.x, l.z + (l.id === 'village' ? 14 : l.id === 'banc' ? 0 : -9), l.id === 'banc' ? 'gauche' : '');
    if (p.appris || p.eclats.length) for (const id of Object.keys(ECLATS) as EclatId[]) if (!p.eclats.includes(id)) poser('b', '◆', ECLATS[id].x, ECLATS[id].z);
    const m = poser('b', '▲', j.x, j.z, 'toi'); m.style.transform = `translate(-50%,-50%) rotate(${-j.yaw}rad)`;
    // on ne voyage que vers une braise dont on a vu le lieu (le couvert est au bord du grand chemin : toujours connu)
    const connu = {pont: true, village: p.vus.includes('village'), lac: p.vus.includes('lac'), bois: p.vus.includes('bois'), porte: p.vus.includes('porte')} as Record<string, boolean>;
    for (const f of FEUX) if (connu[f.id]) { poser('span', '♨', f.x, f.z); const b = document.createElement('button'); b.textContent = f.nom; b.onclick = () => aller(f.id); liste.append(b); } racine.hidden = false; }};
}
