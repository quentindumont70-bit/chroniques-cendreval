import { commandePanneau } from './commandes';
import type { Mode } from './registry';

// Un raccourci vers les mêmes globes, sans état de progression propre.
export function repertoire(modes: Mode[], vise: string, ouvrir: (mode: Mode, jouer: boolean) => void) {
  const d = document.createElement('dialog');
  d.id = 'repertoire';
  d.setAttribute('aria-labelledby', 'titre-modes');
  d.innerHTML = '<div class="tete"><h2 id="titre-modes">Tous les modes</h2><button>Fermer</button></div>';
  d.querySelector('button')!.onclick = () => d.close();
  d.onclose = () => d.remove();
  d.onkeydown = e => {
    e.stopPropagation();
    if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)) {
      e.preventDefault();
      commandePanneau(d, e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? 32 : 16);
    }
  };
  d.onclick = e => { if (e.target === d) d.close(); };
  for (const jouable of [true, false]) {
    const liste = modes.filter(m => (m.etat === 'jouable') === jouable);
    if (!liste.length) continue;
    const titre = document.createElement('h3'), grille = document.createElement('div');
    titre.textContent = (jouable ? 'Jouables' : 'À observer') + ' · ' + liste.length;
    grille.className = 'grille'; d.append(titre, grille);
    for (const m of liste) {
      const ligne = document.createElement('div');
      ligne.style.setProperty('--c', m.lueur);
      const choix = (label: string, jouer: boolean) => {
        const b = document.createElement('button');
        b.textContent = label;
        b.setAttribute('aria-label', (jouer ? 'Jouer à ' : 'Voir le globe de ') + m.nom);
        b.onclick = () => { d.close(); ouvrir(m, jouer); };
        ligne.append(b);
        return b;
      };
      const globe = choix(m.nom, false), genre = document.createElement('small');
      genre.textContent = m.genre; globe.append(genre);
      globe.setAttribute('aria-current', String(m.id === vise));
      if (jouable) choix('Jouer', true);
      else { const tag = document.createElement('span'); tag.textContent = 'À venir'; ligne.append(tag); }
      grille.append(ligne);
    }
  }
  document.body.append(d); d.showModal();
}
