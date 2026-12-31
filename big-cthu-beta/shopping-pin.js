// Kitchen owns all list writes. The pin stores only a browser preference.
window.initShoppingPin = function (shoppingKey, dailyShopping) {
  'use strict';
  const key = 'big-cthu-kitchen-shopping-pin-v1';
  const button = document.getElementById('shoppingPin');
  const status = document.getElementById('shoppingPinStatus');
  const card = document.getElementById('shoppingPinCard');

  function refresh() {
    try {
      const pinned = localStorage.getItem(key) === '1';
      if (button) {
        button.hidden = false;
        button.textContent = pinned ? 'Désépingler du cockpit' : 'Épingler au cockpit';
        status.textContent = pinned ? 'Tous les rayons dans Aujourd’hui sur cet appareil.' : '';
      }
      if (!card) return;
      card.hidden = !pinned;
      if (!pinned) {
        card.querySelector('small').textContent = '';
        return;
      }
      const { shop, valid, items } = dailyShopping(localStorage);
      const n = items.length;
      card.querySelector('strong').textContent = '🛒 Mes courses' +
        (valid ? ' · ' + n + (n === 1 ? ' restant' : ' restants') : '');
      card.querySelector('small').textContent =
        shop.status === 'absent' ? 'Ajouter un premier article' :
        !valid ? 'Liste à vérifier dans Kitchen' :
        !n ? (shop.value.length ? 'Tout est coché ✓' : 'Liste vide') :
        items.slice(0, 3).map(item => item.name).join(' · ') + (n > 3 ? ' …' : '');
    } catch {
      if (card) card.hidden = true;
      if (status) status.textContent = 'Épinglage indisponible sur cet appareil.';
    }
  }

  button?.addEventListener('click', () => {
    try {
      const pinned = localStorage.getItem(key) === '1';
      if (pinned) localStorage.removeItem(key);
      else localStorage.setItem(key, '1');
      if (localStorage.getItem(key) !== (pinned ? null : '1')) throw Error();
      refresh();
    } catch {
      status.textContent = 'Modification non enregistrée. Vérifie le stockage du navigateur.';
    }
  });

  window.addEventListener('storage', event => {
    if (event.key === null || event.key === key || (card && event.key === shoppingKey)) refresh();
  });
  window.addEventListener('pageshow', refresh);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) refresh();
  });
  refresh();
};
if (document.getElementById('shoppingPin')) window.initShoppingPin();
