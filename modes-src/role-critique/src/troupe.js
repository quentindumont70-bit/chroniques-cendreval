// La troupe : figurines qui entrent, marchent, se tournent et parlent. Partagé par les aventures II et III.
import { mini } from './orcs.js';
import { figureMaterial } from './cast.js';
import { GENS } from './gens.js';
import { NAMES } from './ui.js';
import { SPECS } from './cast.js';
import { V3 } from './director.js';
import { Y } from './arena.js';

export function troupe(S, ui, D) {
  const mat = figureMaterial(), cast = {}, { say, spd } = D;
  const ote = id => { if (cast[id]) { cast[id].o.parent?.remove(cast[id].o); delete cast[id]; } }, clear = () => { for (const id in cast) ote(id); }, sansPions = () => { for (const k in S.tokens) S.tokens[k].o.visible = false; };
  // p = [x, z] ou [x, z, hauteur du sol]
  const put = (id, p, ry = 0, side = 'f') => { ote(id); const m = mini(id, mat, side); m.o.position.set(p[0], Y + (p[2] || 0), p[1]); m.o.rotation.y = ry; S.scene.add(m.o); m.position = m.o.position; return cast[id] = m; };
  const go = (m, x, z, dur, h = 0) => { const a = m.o.position.clone(), b = V3(x, Y + h, z); m.o.rotation.y = Math.atan2(b.x - a.x, b.z - a.z); return S.tween(dur * spd, u => { m.o.position.lerpVectors(a, b, u); m.o.position.y += Math.abs(Math.sin(u * Math.PI * dur * 2.4)) * .012; }); };
  const vers = (m, x, z) => { const y0 = m.o.rotation.y, d = ((Math.atan2(x - m.o.position.x, z - m.o.position.z) - y0 + Math.PI * 9) % (Math.PI * 2)) - Math.PI; return S.tween(.5 * spd, u => { m.o.rotation.y = y0 + d * u; }); };
  const pnj = (id, text, o = {}) => say(id, text, { npc: cast[id], face: id, name: GENS[id]?.n || NAMES[id], v: SPECS[id].voice, ...o });
  // une troisième issue que le meneur n'annonce pas : un repère muet sur la maquette, qui ne s'éclaire que si l'on hésite longtemps
  const secret = (v, label, texte, p, aide) => pick => {
    const box = document.querySelector('#spots'); box.innerHTML = ''; const b = document.createElement('button'); b.className = 'spot secret'; b.dataset.v = v; b.setAttribute('aria-label', label); b.innerHTML = '<i></i><span></span>'; b.lastChild.textContent = texte; b.onclick = e => { e.stopPropagation(); pick(v); }; box.append(b);
    ui.track = () => { const [x, y] = S.project(p); b.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`; };
    ui.nudge = setTimeout(() => { ui.dlg.hidden = false; ui.who.textContent = 'Verrou'; ui.face.src = S.faces.verrou; ui.face.hidden = false; ui.txt.textContent = aide; document.querySelector('#more').hidden = true; b.classList.add('hot'); ui.dlg.classList.add('side'); }, 14000);
  };
  const finSecret = () => { clearTimeout(ui.nudge); ui.dlg.classList.remove('side'); ui.hide(); ui.track = null; document.querySelector('#spots').innerHTML = ''; };
  return { cast, put, ote, clear, sansPions, go, vers, pnj, secret, finSecret, mat };
}
