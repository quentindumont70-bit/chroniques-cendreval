(() => {
  'use strict';
  const key = 'outbinched-cockpit-render-v1';
  const profiles = { eco: [50,180], normal: [100,285], high: [100,420] };
  const defaults = profiles.normal;

  function read() {
    try {
      const pair = JSON.parse(localStorage.getItem(key));
      if (Array.isArray(pair) && pair.length === 2 &&
          [50,75,100].includes(pair[0]) && [180,285,420].includes(pair[1])) return pair;
    } catch {}
    return defaults;
  }

  function limits(gl) {
    const [w,h] = gl.getParameter(gl.MAX_VIEWPORT_DIMS);
    const edge = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE),
      gl.getParameter(gl.MAX_RENDERBUFFER_SIZE), 8192);
    return [Math.min(w,edge), Math.min(h,edge)];
  }

  // Account for the final pass rounding up to a whole scene pixel.
  function plan(w,h,dpr,[scale,detail],[maxW,maxH]) {
    const target = (Number.isFinite(dpr) && dpr > 0 ? dpr : 1) * scale / 100;
    let ratio = Math.min(target, maxW/w, maxH/h, Math.sqrt(9000000/(w*h)));
    for (;;) {
      const x = Math.round(w*ratio), y = Math.round(h*ratio);
      const step = Math.max(1,Math.round(Math.min(y,x*.9)/detail));
      const width = Math.ceil(x/step)*step, height = Math.ceil(y/step)*step;
      if (width <= maxW && height <= maxH && width*height <= 9000000)
        return {ratio, detail, limited: ratio < target};
      ratio *= .99;
    }
  }

  function connect(app) {
    const gl = app.r.getContext();
    let bounds = limits(gl), choice = read(), last, limited, lost = false;
    let refresh = () => {};
    function resize(w,h,dpr) {
      if (lost || !w || !h) return;
      const result = plan(w,h,dpr,choice,bounds);
      limited = result.limited;
      const signature = [w,h,result.ratio,result.detail].join('/');
      if (signature !== last) {
        app.px.dimensionner(w,h,result.ratio,result.detail);
        last = signature;
      }
      refresh();
    }
    function mount() {
      const open = document.createElement('button');
      open.type = 'button';
      open.textContent = 'Options';
      open.id = 'options-cabine';
      open.setAttribute('aria-haspopup','dialog');
      const panel = document.createElement('dialog');
      panel.id = 'reglages-cabine';
      panel.setAttribute('aria-labelledby','titre-reglages');
      panel.innerHTML = `
        <h2 id="titre-reglages">Options de la cabine</h2>
        <fieldset>
          <label>Qualité graphique
            <select id="profil-cabine">
              <option value="eco">Éco</option><option value="normal">Équilibrée</option>
              <option value="high">Élevée</option><option value="custom" disabled>Personnalisée</option>
            </select>
          </label>
          <label>Résolution de sortie
            <select id="sortie-cabine"><option>50</option><option>75</option><option>100</option></select>
          </label>
          <label>Détail de la scène
            <select id="detail-cabine"><option value="180">Bas</option><option value="285">Standard</option><option value="420">Fin</option></select>
          </label>
        </fieldset>
        <p role="status"></p><div class="mesures"></div>
        <p class="conseil">La sortie suit la résolution de l’écran. Le détail varie par paliers. Sur mobile, la qualité élevée peut réduire la fluidité et l’autonomie.</p>
        <div class="actions"><button type="button">Par défaut</button><button type="button">Fermer</button></div>`;
      const [profile,scale,detail] = panel.querySelectorAll('select');
      for (const option of scale.options) {
        option.value = option.text;
        option.text += ' %';
      }
      const [reset,close] = panel.querySelectorAll('button');
      const status = panel.querySelector('[role=status]');
      const stats = panel.querySelector('.mesures');
      let timer, warning = '', since;
      function measure() {
        if (!panel.open || lost) return;
        const {width,height} = app.px.cible;
        const rate = performance.now()-since > 2000 && app.ips ? app.ips+' i/s' : '…';
        const verdict = rate === '…' ? '' : app.ips < 24 ? '\nSaccadé ici : essaie le profil Éco.' : app.ips >= 50 ? '\nFluide sur cet appareil.' : '';
        stats.textContent = 'Scène '+width+' × '+height+' · '+rate+'\nSortie '+
          gl.drawingBufferWidth+' × '+gl.drawingBufferHeight+' px'+verdict;
      }
      refresh = () => {
        scale.value = choice[0];
        detail.value = choice[1];
        profile.value = Object.keys(profiles).find(k => profiles[k].every((v,i)=>choice[i]===v)) || 'custom';
        panel.querySelector('fieldset').disabled = lost;
        stats.hidden = lost;
        status.textContent = (lost ? 'Contexte WebGL 2 perdu. Réglages suspendus. ' :
          limited ? 'Résolution plafonnée pour protéger le rendu. ' : '') + warning;
        measure();
      };
      function apply(next) {
        choice = next;
        warning = '';
        try {
          if (choice[0]===100 && choice[1]===285) localStorage.removeItem(key);
          else localStorage.setItem(key,JSON.stringify(choice));
        } catch { warning = 'Préférence valable uniquement pour cette session.'; }
        since = performance.now();
        resize(innerWidth,innerHeight,devicePixelRatio);
        if (lost) refresh();
      }
      profile.onchange = () => apply(profiles[profile.value]);
      scale.onchange = detail.onchange = () => apply([+scale.value,+detail.value]);
      reset.onclick = () => apply(defaults);
      panel.onkeydown = event => event.stopPropagation();
      close.onclick = () => panel.close();
      panel.onclose = () => { clearInterval(timer); open.focus(); };
      open.onclick = () => {
        panel.showModal();
        since = performance.now();
        refresh();
        timer = setInterval(measure,500);
      };
      gl.canvas.addEventListener('webglcontextlost', () => { lost = true; refresh(); });
      gl.canvas.addEventListener('webglcontextrestored', () => {
        bounds = limits(gl);
        last = undefined;
        lost = false;
        resize(innerWidth,innerHeight,devicePixelRatio);
      });
      document.body.append(panel);
      const atelier = document.getElementById('ouvrir-atelier');
      atelier.title = 'Atelier de développement';
      atelier.setAttribute('aria-label','Atelier de développement');
      atelier.before(open);
    }
    return {dimensionner:resize,mount};
  }

  function fallback() {
    const notice = document.createElement('p');
    notice.textContent = 'Options graphiques indisponibles sans rendu 3D.';
    document.querySelector('#panne.liste h1')?.after(notice);
  }
  window.CockpitOptions = {connect,fallback,plan};
})();
