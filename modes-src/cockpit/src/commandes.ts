// Les panneaux restent pilotables même lorsque la scène 3D est au repos.
export function commandePanneau(d: HTMLElement, touches: number) {
  if (touches & 8) {
    if (d instanceof HTMLDialogElement) d.close();
    else d.querySelector<HTMLButtonElement>('.tete button')?.click();
    return;
  }
  const boutons = [...d.querySelectorAll<HTMLElement>('button,select,input[type=range],summary')]
    .filter(b => b.offsetWidth && !b.matches(':disabled'));
  const index = boutons.indexOf(document.activeElement as HTMLElement);
  const courant = boutons[index];
  if (!boutons.length) return;
  if (touches & 4) { if (!(courant instanceof HTMLSelectElement)) courant?.click(); return; }
  const x = (touches & 1) ? 1 : (touches & 2) ? -1 : 0;
  const y = (touches & 16) ? 1 : (touches & 32) ? -1 : 0;
  if (x && courant instanceof HTMLSelectElement) {
    const choix = [...courant.options].filter(o => !o.disabled);
    const i = choix.findIndex(o => o.selected);
    courant.value = choix[(i + x + choix.length) % choix.length].value;
    courant.dispatchEvent(new Event('change')); return;
  }
  if (x && courant instanceof HTMLInputElement) {
    courant.stepUp(x * 5);
    courant.dispatchEvent(new Event('input')); courant.dispatchEvent(new Event('change')); return;
  }
  const delta = y || x;
  if (!delta) return;
  const cible = boutons[index < 0 ? 0 : (index + delta + boutons.length) % boutons.length];
  cible.focus({preventScroll:true}); cible.scrollIntoView({block:'center',inline:'nearest'});
}

