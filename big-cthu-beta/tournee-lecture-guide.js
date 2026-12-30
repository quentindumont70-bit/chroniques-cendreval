// Guide « une étape à la fois », commun au titulaire et à la personne qui consulte.
// steps : [{t: titre, p: [phrases], more: () => [éléments], next: libellé}] ; draw(noeud) place l'étape à l'écran.
const make = (tag, text, props = {}) => Object.assign(document.createElement(tag), {textContent: text ?? '', ...props});
export function guide(title, steps, {step = 0, button, onStep = () => {}, onEnd}) {
  const box = make('section', '', {className: 'lec-guide'});
  const go = async n => {
    const s = steps[n], h = make('h2', s.t, {tabIndex: -1}), nav = make('div', '', {className: 'lec-nav'}); onStep(n);
    const extra = s.more ? await s.more() : [];
    if (n) nav.append(button('Retour', () => go(n - 1), true));
    nav.append(n < steps.length - 1 ? button(s.next || 'Suivant', () => go(n + 1), !!s.quiet) : button('Terminé', onEnd, false));
    box.replaceChildren(make('p', title + ' · étape ' + (n + 1) + ' sur ' + steps.length, {className: 'lec-count'}), h, ...s.p.map(x => make('p', x)), ...extra, nav);
    if (box.isConnected) h.focus({preventScroll: true});
  };
  return {box, ready: go(Math.min(step, steps.length - 1)), go};
}
