import { commandePanneau } from './commandes';
import type { Mode } from './registry';
import { vignette } from './vignettes';

// Une seule boîte de dialogue par cockpit. Les fiches suivent le registre visible.
export function creerRepertoire(ouvrir: (mode: Mode, jouer: boolean) => void) {
  const d = document.createElement('dialog');
  d.id = 'repertoire';
  d.setAttribute('aria-labelledby', 'titre-modes');
  d.innerHTML = '<div class="tete"><h2 id="titre-modes">Tous les modes</h2><button>Fermer</button></div>';
  const tete = d.firstElementChild!;
  let entrees: Mode[] = [];
  d.onclose = () => { if (!d.open) d.remove(); };
  d.onkeydown = e => {
    e.stopPropagation();
    if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)) {
      e.preventDefault();
      commandePanneau(d, e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? 32 : 16);
    }
  };
  d.onclick = e => {
    if (e.target === d) return d.close();
    const b = (e.target as Element).closest('button');
    if (!b) return;
    d.close();
    const m = entrees.find(x => x.id === b.dataset.id);
    if (m) ouvrir(m, b.dataset.jouer === 'true');
  };

  function composer(modes: Mode[]) {
    entrees = modes.slice();
    d.replaceChildren(tete);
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
          b.dataset.id = m.id;
          b.dataset.jouer = String(jouer);
          b.setAttribute('aria-label', (jouer ? 'Jouer à ' : 'Voir le globe de ') + m.nom);
          ligne.append(b);
          return b;
        };
        const globe = choix(m.nom, false), genre = document.createElement('small');
        genre.textContent = m.genre; globe.prepend(vignette(m.id)); globe.append(genre);
        if (jouable) choix('Jouer', true);
        else { const tag = document.createElement('span'); tag.className = 'tag'; tag.textContent = 'À observer'; ligne.append(tag); }
        grille.append(ligne);
      }
    }
  }

  return (modes: Mode[], vise: string) => {
    if (d.open) return;
    if (modes.length !== entrees.length || modes.some((m,i) => m !== entrees[i])) composer(modes);
    for (const b of d.querySelectorAll<HTMLButtonElement>('button[data-jouer=false]')) {
      b.setAttribute('aria-current', String(b.dataset.id === vise));
    }
    document.body.append(d);
    d.showModal();
    // Le globe choisi en cabine ou sur la carte est déjà sous les yeux, et sous le pouce.
    const choisi = d.querySelector<HTMLButtonElement>('button[aria-current=true]'); choisi?.focus({ preventScroll: true }); choisi?.parentElement?.scrollIntoView({ block: 'center' });
  };
}
