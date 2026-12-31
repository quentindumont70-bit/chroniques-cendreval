// Habillage du combat M1 : objectifs en direct, cartes en relief, bilan étoilé. Aucune règle ici, seulement de l'affichage.
window.M1_UI = (() => { 'use strict';
  const ROLE = { tank: 'Tank', dps_physical: 'Physique', dps_magical: 'Magique', healer: 'Soin', support: 'Soutien' }; let obs = null, prets = {};
  const nb = (x) => String(Math.round(x * 10) / 10).replace('.', ',');
  /** Ce que fait vraiment la figurine, lu dans les données du moteur. */
  const talent = (u) => [u.heal && 'soigne ' + nb(u.heal), u.taunt && 'attire les coups', u.splash && 'touche en zone', u.dot && 'empoisonne', u.slow && 'ralentit', u.atkBuffAura && 'renforce ses voisins', u.shield && 'arrive protégée', u.critChance && Math.round(u.critChance * 100) + ' % de critique', u.range > 60 ? 'distance' : 'mêlée'].filter(Boolean).slice(0, 2).join(' · ');
  return {
    monter(fight, view) {
      fight.classList.add('trois'); prets = {}; const b = document.createElement('div'); b.className = 'm1buts'; fight.append(b);
      const mesure = () => { const h = fight.querySelector('.hud'), t = fight.querySelector('#tray'); if (h && t) view.marge = { h: h.offsetHeight, b: t.offsetHeight }; }; obs?.disconnect(); if (window.ResizeObserver) { obs = new ResizeObserver(mesure); obs.observe(fight.querySelector('#tray')); obs.observe(fight.querySelector('.hud')); } mesure();
    },
    front(s,sel,board){
      let el=document.querySelector('#lignesM1');
      if(!el){
        el=document.createElement('div');el.id='lignesM1';
        document.querySelector('#tray').prepend(el)
      }
      el.hidden=!!s.control||!!s.end;
      if(el.hidden)return;
      // Keep touch targets mounted while capture percentages change.
      const action=sel!=null,tag=action?'button':'div';
      if(el.firstElementChild?.localName!==tag){
        el.innerHTML=board.names.map((name,k)=>'<'+tag+' data-front="'+k+'"><b>'+name+'</b><small></small><i><span></span> <em></em></i></'+tag+'>').join('')
      }
      board.names.forEach((name,k)=>{
        const p=s.posts?.[k]||{owner:s.captured[k],progress:s.captured[k],side:0};
        let amis=0,ennemis=0;
        for(const u of s.troops)if(u.k===k&&u.hp>0)u.red?ennemis++:amis++;
        const desc=action?(sel!==4&&s.captured[k]?'Au relais':'Au départ'):s.active?board.postStatus(p):'Tenir 2,4 s';
        const color=p.side===2?'#ffd071':p.progress<0?'#ff7856':p.progress>0?'#56e6ff':'#baa895';
        const node=el.children[k],ward=!!(ennemis&&s.guardianSeal);
        node.toggleAttribute('data-ward',ward);
        node.style.setProperty('--clr',color);
        node.style.setProperty('--prise',Math.round(100*Math.abs(p.progress))+'%');
        const write=(selector,value)=>{const field=node.querySelector(selector);if(field.textContent!==value)field.textContent=value};
        write('small',desc);write('span',String(amis));write('em',(ward?'◆':'')+ennemis)
      });
    },
    carte(id, i, u, view, etat) { return `<button data-index="${i}" class="unit ${i === 4 ? 'lead' : ''} ${etat.sel ? 'sel' : ''}" ${etat.mort ? 'disabled' : ''} aria-label="${etat.nom}${u ? ', ' + u.cost + ' mana, ' + ROLE[u.role] : ''}"><img draggable="false" alt="" src="${view.img(id)}"><b>${u ? u.cost : '♛'}</b><kbd>${i === 4 ? 'H' : i + 1}</kbd><span>${etat.texte || etat.nom}</span><em class="${u ? u.role : 'chef'}">${u ? ROLE[u.role] : 'Chef'}</em></button>`; },
    info: (u, nom) => nom + ' · ' + talent(u),
    maj(s, run, mission, acquis, view) {
      const el = document.querySelector('.m1buts'); if (el) { const h = mission.feats.map((f) => { const ok = f.check === 'hpAbove' ? s.hp[0] / 260 > f.val : s.time < f.val; const fait = acquis.includes('m1.' + f.id); return `<div class="${ok ? '' : 'rate'}"><i>★</i> ${f.check === 'hpAbove' ? 'Totem > ' + Math.round(f.val * 100) + ' %' : 'Moins de ' + f.val + ' s'}${fait ? ' ✓' : ' · ' + f.reward + ' ◆'}</div>`; }).join(''); if (h !== el.dataset.h) { el.dataset.h = h; el.innerHTML = h; } el.hidden = !!s.control; }
      const picked=document.querySelector('.deck [data-index].sel');
      const id=picked?s.deck[Number(picked.dataset.index)]:view.attente?.id;
      const meter=document.getElementById('mp')?.parentElement;
      if(meter){
        const cost=!s.control&&picked?.dataset.index!=='4'&&id?run.active[id]?.cost:0;
        meter.classList.toggle('m1cost',!!cost);
        if(cost){
          meter.style.setProperty('--price',10*cost+'%');
          meter.style.setProperty('--mana',10*s.mana+'%');
          meter.classList.toggle('m1short',cost>s.mana)
        }
      }
      for (const b of document.querySelectorAll('.deck [data-index]')) { const i = +b.dataset.index; if (i > 3) continue; const id = s.deck[i], c = run.active[id].cost, f = Math.min(1, s.mana / c); b.style.setProperty('--plein', f.toFixed(2)); if (f >= 1 && prets[id] === false) b.classList.add('pret'); else if (f < 1) b.classList.remove('pret'); prets[id] = f >= 1; const queued=view.attente?.id===id;
        b.classList.toggle('attend',queued);
        const title=b.querySelector('em');
        if(title){
          const info=queued?'En file':b.classList.contains('sel')?
            (s.mana>=c?'−'+c+' mana':'Manque '+Math.ceil(c-s.mana)):ROLE[run.active[id].role];
          if(info&&title.textContent!==info)title.textContent=info
        } }
      view.son?.intensite(s.hp[0] < 90 || s.hp[1] < run.enemyTotemHp * 0.3 ? 'CLIMAX' : s.troops.some((u) => u.red) ? 'TENDU' : 'CALME');
    },
    /** Bilan : trois étoiles gagnées dans CETTE partie, puis le prochain but concret. */
    bilan(won, sec, vie, mission) {
      const L = [['Victoire', won], ...mission.feats.map((f) => f.check === 'hpAbove' ? ['Totem > ' + Math.round(f.val * 100) + ' %', won && vie > f.val] : ['Moins de ' + f.val + ' s', won && sec < f.val])], t = mission.feats.find((f) => f.check === 'timeUnder')?.val ?? 40;
      const suite = !won ? 'Protège la voie que le portrait rouge annonce, puis contre-attaque.' : !L[1][1] ? `Totem à ${Math.round(vie * 100)} % : arrête les Maraudeurs avant ton camp.` : !L[2][1] ? `${nb(sec)} s : prends un relais tôt pour passer sous ${t} s.` : `Trois étoiles en ${nb(sec)} s. Bats ton temps !`;
      return `<div class="m1etoiles">${L.map(([n, ok]) => `<div class="${ok ? 'oui' : ''}"><b>★</b>${n}</div>`).join('')}</div><p class="m1suite">${suite}</p>`;
    },
  };
})();
