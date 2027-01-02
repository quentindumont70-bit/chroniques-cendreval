// Interface : DOM par-dessus l'image. Aucune règle de jeu ici.
import { COMPETENCES } from './donnees.js';
const $ = (s, p = document) => p.querySelector(s); const el = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstElementChild; };
export const TOUCHES = { attaque: 'J', garde: 'K', esquive: 'Espace', respire: 'A', refuse: 'R', reste: 'F' };
const ICONES = { attaque: 'M6 26C12 8 24 6 28 8C22 10 20 18 10 24M14 14L12 9M20 11L21 6', garde: 'M16 5L27 9V17C27 23 22 27 16 29C10 27 5 23 5 17V9ZM16 11V23M11 16H21', esquive: 'M5 24C10 14 18 10 27 10M21 5L28 10L22 16M4 16H10M8 28H15', respire: 'M16 28V16M16 16C10 16 8 11 10 6C15 7 17 11 16 16C15 11 18 7 23 6C24 12 21 16 16 16M6 22H11M21 22H26', refuse: 'M8 8L24 24M24 8L8 24M16 3V7M16 25V29', reste: 'M16 4V20M9 10L16 4L23 10M16 20L8 28M16 20L24 28M16 20V29M5 29H27' };
export class UI {
  constructor(racine) {
    this.r = racine; racine.append(el('<div id="boss" hidden><b></b><div class="j"><u></u><i></i></div></div>'), el('<div id="moi" hidden><small></small><div class="j"><i></i></div><div class="j r"><i></i></div></div>'), el('<div id="manche" hidden></div>'), el(`<div id="kit" hidden>${Object.keys(TOUCHES).map((c) => `<button data-c="${c}" aria-label="${COMPETENCES[c][0]}" title="${COMPETENCES[c][0]}"><i></i><svg viewBox="0 0 32 32"><path d="${ICONES[c]}"/></svg><kbd>${TOUCHES[c]}</kbd><em></em></button>`).join('')}</div>`), el('<div id="voix" role="status"></div>'), el('<div id="note" role="status"></div>'), el('<button id="agir" hidden><kbd>E</kbd><span></span></button>'), el('<button id="invite" hidden><kbd>E</kbd><span></span></button>'), el('<div id="dire" hidden role="button" tabindex="0"><b></b><p></p><i></i></div>'), el('<button id="pauseb" aria-label="Pause" hidden></button>'), el('<div id="tourne">Tourne le téléphone, c’est plus confortable.</div>'));
    for (const k of ['boss', 'moi', 'kit', 'voix', 'note', 'agir', 'invite', 'dire', 'pauseb', 'manche']) this[k] = $('#' + k, racine); this.boutons = Object.fromEntries([...this.kit.children].map((b) => [b.dataset.c, b]));
  }
  titre(o) { this.fermerTitre(); this.t = el(`<div id="titre"><h1>Le Pèlerinage de Vénus</h1><p>${o.sous}</p><div>${o.boutons.map(([n], i) => `<button class="b ${i ? '' : 'p'}">${n}</button>`).join('')}</div></div>`); [...this.t.querySelectorAll('button')].forEach((b, i) => (b.onclick = o.boutons[i][1])); this.r.append(this.t); this.t.querySelector('button').focus({ preventScroll: true }); }
  fermerTitre() { this.t?.remove(); this.t = null; }
  combat(on) { this.boss.hidden = !on; this.moi.hidden = !on; if (on) { this.vu = null; } }
  mains(on, doigt) { this.kit.hidden = !on; this.manche.hidden = !(on && doigt); }
  nommer(n) { $('b', this.boss).textContent = n; }
  parler(t, d = 3.6) { this.voix.textContent = t; this.voix.classList.add('on'); clearTimeout(this.vt); this.vt = setTimeout(() => this.voix.classList.remove('on'), d * 1000); }
  noter(t, d = 4) { clearTimeout(this.nt); if (!t) { this.note.classList.remove('on'); return; } this.note.textContent = t; this.note.classList.add('on'); if (d) this.nt = setTimeout(() => this.note.classList.remove('on'), d * 1000); }
  taire() { this.voix.classList.remove('on'); this.note.classList.remove('on'); }
  inviter(t) { this.invite.hidden = !t; if (t) $('span', this.invite).textContent = t; }
  agirA(t, p) { this.agir.hidden = !t; if (t) { const s = $('span', this.agir); if (s.textContent !== t) s.textContent = t; const k = $('kbd', this.agir), c = p.touche || 'E'; if (k.textContent !== c) k.textContent = c; this.agir.style.left = Math.max(90, Math.min(innerWidth - 90, p.x)) + 'px'; this.agir.style.top = Math.max(120, p.y) + 'px'; } }
  maj(M) {
    const v = M.v, B = this.boutons, K = { respire: v.respCd / 11, refuse: v.refuseCd / 9, esquive: v.esqCd / 0.75, reste: M.b ? 1 - v.charge / 100 : 0 }; for (const c in K) { const i = B[c].firstElementChild, h = Math.round(K[c] * 100); if (i._h !== h) { i.style.height = h + '%'; i._h = h; } }
    B.reste.classList.toggle('plein', !!M.b && v.charge >= 100); B.garde.classList.toggle('tenu', v.garde); const e = $('em', B.respire), n = v.resp > 0 && v.compte ? '×' + v.compte : ''; if (e.textContent !== n) e.textContent = n;
    if (M.b) { const l = (M.barre * 100).toFixed(1) + '%', [u, i] = $('.j', this.boss).children; i.style.width = l; u.style.width = l; const [a, b] = this.moi.querySelectorAll('.j i'); a.style.width = v.pv / 3 + '%'; b.style.width = v.reserve / 0.9 + '%'; this.moi.classList.toggle('bas', v.pv < 90); $('small', this.moi).textContent = 'Vénus'; }
  }
  pause(o) {
    const r = o.reglages, p = el(`<div class="pan" role="dialog" aria-label="Pause"><div><h2>Pause</h2><div class="l"><button class="b p" data-a="reprendre">Reprendre</button>${o.recommencer ? '<button class="b" data-a="recommencer">Recommencer la pièce</button>' : ''}<button class="b" data-a="titre">Écran titre</button>${o.cockpit ? '<button class="b" data-a="quitter">Quitter</button>' : ''}</div>
      <label>Volume<input type="range" min="0" max="1" step="0.05" name="volume" value="${r.volume}"></label><label>Coups reçus<select name="durete"><option value="1">Entiers</option><option value="0.5">Adoucis</option><option value="0">Aucun</option></select></label><label>Moins de mouvements d’image<input type="checkbox" name="reduit" ${r.reduit ? 'checked' : ''}></label><label>Image plus légère<input type="checkbox" name="basse" ${r.basse ? 'checked' : ''}></label>
      <dl>${Object.entries(COMPETENCES).map(([k, [n, d]]) => `<dt>${o.doigt ? '' : TOUCHES[k] + ' · '}${n}</dt><dd>${d}</dd>`).join('')}</dl>${o.atelier ? `<div class="at"><p>Atelier : aller à une scène</p><div class="l">${o.scenes.map(([id, n]) => `<button class="b" data-s="${id}">${n}</button>`).join('')}</div></div>` : ''}</div></div>`);
    $('select', p).value = String(r.durete); p.addEventListener('input', (e) => { const n = e.target; o.regler(n.name, n.type === 'checkbox' ? n.checked : +n.value); }); p.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.s) o.aller(b.dataset.s); else o.action(b.dataset.a); }); this.p = p; this.r.append(p); $('button', p).focus({ preventScroll: true });
  }
  fermerPause() { this.p?.remove(); this.p = null; }
  fin(boutons) { this.f = el(`<div id="fin"><h2>Le Pèlerinage de Vénus</h2><div class="l" style="display:flex;gap:12px;flex-wrap:wrap;justify-content:center">${boutons.map(([n]) => `<button class="b">${n}</button>`).join('')}</div></div>`); [...this.f.querySelectorAll('button')].forEach((b, i) => (b.onclick = boutons[i][1])); this.r.append(this.f); }
  fermerFin() { this.f?.remove(); this.f = null; }
}
