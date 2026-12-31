// Kitchen owns all list writes. The pin stores only a browser preference.
window.initShoppingPin = function (shoppingKey, dailyShopping) {
  'use strict';
  const key = 'big-cthu-kitchen-shopping-pin-v1';
  const button = document.getElementById('shoppingPin');
  const status = document.getElementById('shoppingPinStatus');
  const card = document.getElementById('shoppingPinCard');

  const toggle = card?.querySelector('button');
  const list = document.getElementById('shoppingPinList');

  function showItems(items, expanded) {
    toggle.hidden = !items.length;
    toggle.textContent = expanded ? 'Replier' : 'Voir toute la liste';
    toggle.setAttribute('aria-expanded', String(expanded));
    card.querySelector('small').style.display = expanded ? 'none' : '';
    list.hidden = !expanded;
    list.replaceChildren();
    if (!expanded) return;

    const groups = new Map();
    for (const item of items) {
      if (!groups.has(item.group)) {
        const heading = document.createElement('h3');
        heading.textContent = item.group;
        heading.style.cssText = 'font-size:.95rem;margin:12px 0 4px';
        const rows = document.createElement('ul');
        rows.style.cssText = 'margin:0;padding-left:20px;line-height:1.6';
        list.append(heading, rows);
        groups.set(item.group, rows);
      }
      const row = document.createElement('li');
      row.textContent = item.name;
      groups.get(item.group).append(row);
    }
  }

  function refresh(expanded = list && !list.hidden) {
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
        showItems([], false);
        card.querySelector('small').textContent = '';
        return;
      }
      const { shop, valid, items } = dailyShopping(localStorage);
      const n = items.length;
      showItems(items, n > 0 && expanded);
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

  toggle?.addEventListener('click', () => refresh(list.hidden));
  window.addEventListener('storage', event => {
    if (event.key === null || event.key === key || (card && event.key === shoppingKey)) refresh();
  });
  window.addEventListener('pageshow', () => refresh());
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) refresh();
  });
  refresh();
};
if (document.getElementById('shoppingPin')) window.initShoppingPin();
