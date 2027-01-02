// Habillage du combat M1 : objectifs en direct, cartes en relief, bilan étoilé. Aucune règle ici, seulement de l'affichage.
window.M1_UI = (() => { 'use strict';
  // Compatibilité avec une page de combat antérieure gardée en cache.
  const miniature = (id, view) => view.buste?.(id) ?? `<img draggable="false" alt="" src="${view.img(id)}">`;
  const ROLE = { tank: 'Tank', dps_physical: 'Physique', dps_magical: 'Magique', healer: 'Soin', support: 'Soutien' }; let obs = null, prets = {};
  const ENNEMI = { raider: 'Maraudeur', brute: 'Brute', archer: 'Archer' };
  const nb = (x) => String(Math.round(x * 10) / 10).replace('.', ',');
  /** Ce que fait vraiment la figurine, lu dans les données du moteur. */
  const talent = (u) => [u.heal && 'soigne ' + nb(u.heal), u.taunt && 'attire les coups', u.splash && 'touche en zone', u.dot && 'empoisonne', u.slow && 'ralentit', u.atkBuffAura && 'renforce ses voisins', u.shield && 'arrive protégée', u.critChance && Math.round(u.critChance * 100) + ' % de critique', u.range > 60 ? 'distance' : 'mêlée'].filter(Boolean).slice(0, 2).join(' · ');
  // Signes de combat en pixels : chacun répond à un fait du moteur. Lettre = couleur, point = vide ; le contour sombre est ajouté.
  const TEINTES = { b: '#ffffff', o: '#ffd45a', r: '#ff6a3a', v: '#6dffa0', d: '#22b866', c: '#a8ecff', e: '#3f9bf0', s: '#d9a6ff', p: '#8f4be0', g: '#8b93a8' };
  const SIGNES = {
    frappe: ['....o....', '....b....', '...bbb...', '..bbbbb..', 'obbbbbbbo', '..bbbbb..', '...bbb...', '....b....', '....o....'],
    fort: ['.....o.....', '.r...b...r.', '..o..b..o..', '...obbbo...', '...bbbbb...', 'obbbbbbbbbo', '...bbbbb...', '...obbbo...', '..o..b..o..', '.r...b...r.', '.....o.....'],
    soin: ['..vvv..', '..vbv..', 'vvvbvvv', 'vbbbbbv', 'vvvbvvv', '..dbd..', '..ddd..'],
    garde: ['ccccccc', 'cbceeec', 'cbceeec', 'cbceeec', '.ceeec.', '..cec..', '...c...'],
    bris: ['cc..ccc', 'cb.ceec', 'cbc.eec', 'cb.eeec', '.c.eec.', '..c.c..', '...c...'],
    parade: ['ooooooo', 'obbooro', 'oboobro', 'ooobbro', '.obbor.', '..oor..', '...r...'],
    defi: ['.rrrrr.', 'rrrbrrr', 'rrrbrrr', 'rrrbrrr', 'rrrrrrr', 'rrrbrrr', '.rrrrr.'],
    sceau: ['...s...', '..sbs..', '.sbsps.', 'sbsspps', '.ssppp.', '..spp..', '...p...'],
  };
  const images = {};
  function planche(nom) {
    const L = SIGNES[nom], h = L.length + 2, w = Math.max(...L.map((l) => l.length)) + 2, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = w; c.height = h;
    const plein = (x, y) => TEINTES[L[y]?.[x]]; g.fillStyle = '#160f1c';
    for (let y = -1; y <= L.length; y++) for (let x = -1; x < w - 1; x++) if (!plein(x, y) && (plein(x - 1, y) || plein(x + 1, y) || plein(x, y - 1) || plein(x, y + 1))) g.fillRect(x + 1, y + 1, 1, 1);
    L.forEach((l, y) => [...l].forEach((k, x) => { if (TEINTES[k]) { g.fillStyle = TEINTES[k]; g.fillRect(x + 1, y + 1, 1, 1); } })); return c;
  }
  return {
    /** Dessine un signe centré ; px = taille d'un pixel du signe. */
    signe(g, nom, x, y, px) { const c = (images[nom] ||= planche(nom)), lisse = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false; g.drawImage(c, Math.round(x - c.width * px / 2), Math.round(y - c.height * px / 2), c.width * px, c.height * px); g.imageSmoothingEnabled = lisse; },
    /** Provocation qui détourne : relit au moment du coup annoncé le classement du moteur (le plus proche d'abord, ordre de pose à égalité).
     *  Renvoie la figurine visée seulement si, sans provocation, une autre aurait été choisie. */
    detourne(s, run, u) {
      const ecart = (v) => Math.abs(v.pos - u.pos), L = s.troops.filter((v) => v.hp > 0 && v !== u && v.red !== u.red && v.k === u.k && ecart(v) <= u.reach).sort((a, b) => ecart(a) - ecart(b));
      const v = L.find((o) => o.uid === u.target); return v && v !== L[0] && (v.taunt > 0 || run.active[v.id]?.taunt) ? v : null;
    },
    /** Effets légers : réglage de confort du cockpit (lu, jamais écrit) ou mouvements réduits du système. */
    leger() { let o = null; try { o = JSON.parse(localStorage.getItem('outbinched-cockpit-confort-v1')); } catch {} return o?.effets === 'legers' || o?.mouvements === 'reduits' || matchMedia('(prefers-reduced-motion: reduce)').matches; },
    role: (r) => ROLE[r] || 'Chef',
    monter(fight, view) {
      fight.classList.add('trois'); prets = {}; const b = document.createElement('div'); b.className = 'm1buts'; const f = document.createElement('aside'); f.className = 'm1fiche'; f.hidden = true; fight.append(b, f); view.vu = null;
      const mesure = () => { const h = fight.querySelector('.hud'), t = fight.querySelector('#tray'); if (h && t) view.marge = { h: h.offsetHeight, b: t.offsetHeight }; }; obs?.disconnect(); if (window.ResizeObserver) { obs = new ResizeObserver(mesure); obs.observe(fight.querySelector('#tray')); obs.observe(fight.querySelector('.hud')); } mesure();
    },
    front(s,sel,board,run,quand){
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
        // Priorité de lecture : voie sans défense, prise en cours, prochaine arrivée, état du relais.
        const vague=run&&!action?run.waves.slice(s.wave).find(w=>w.lane===k):null,dans=vague?quand(vague,s)-s.time:99;
        const nue=ennemis&&!amis,prise=p.side&&p.side!==p.owner,arrive=vague&&dans<=10&&(s.active||k===1);
        const desc=action?(sel!==4&&s.captured[k]?'Au relais':'Au départ'):nue?'Sans défense':prise?board.postStatus(p):arrive?ENNEMI[vague.type]+' · '+Math.ceil(dans)+' s':s.active?board.postStatus(p):'Tenir 2,4 s';
        const color=!action&&nue?'#ff8a70':!action&&!prise&&arrive?'#ffc07a':p.side===2?'#ffd071':p.progress<0?'#ff7856':p.progress>0?'#56e6ff':'#baa895';
        const node=el.children[k],ward=!!(ennemis&&s.guardianSeal);
        node.toggleAttribute('data-ward',ward);node.toggleAttribute('data-nue',!!nue);
        node.style.setProperty('--clr',color);
        node.style.setProperty('--prise',Math.round(100*Math.abs(p.progress))+'%');
        const write=(selector,value)=>{const field=node.querySelector(selector);if(field.textContent!==value)field.textContent=value};
        write('small',desc);write('span',String(amis));write('em',(ward?'◆':'')+ennemis)
      });
    },
    /** Fiche courte : figurine choisie, ou unité pointée sur le terrain. Valeurs réelles de la bataille. */
    fiche(s, sel, run, equipe, sceaux, court, view) {
      const el = document.querySelector('.m1fiche'), buts = document.querySelector('.m1buts'); if (!el) return;
      const u = sel == null ? s.troops.find((t) => t.uid === view.vu?.uid && t.hp > 0) : null, id = sel == null ? u?.id : sel === 4 ? run.leader : s.deck[sel];
      const d = !id ? null : u ? { ...run.active[id], hp: u.max, atk: u.atk, atkSpd: u.rate, spd: u.spd, range: u.reach, heal: run.active[id]?.heal } : sel === 4 ? run.chiefStats : run.active[id];
      const cle = !d || s.control || s.end ? '' : [id, u?.uid, u && Math.ceil(u.hp), u?.stun > 0, u?.venom > 0, u?.slow > 0].join(); buts.classList.toggle('cache', !!cle);
      if (cle === el.dataset.cle) return; el.dataset.cle = cle; el.hidden = !cle; if (!cle) return;
      const rouge = u?.red, chef = id === run.leader, e = !u?.red && sceaux[equipe[id]], etat = u ? [u.stun > 0 && 'Étourdi', u.venom > 0 && 'Empoisonné', u.slow > 0 && 'Ralenti'].filter(Boolean).join(' · ') : '';
      const t = rouge ? [d.range > 60 ? 'Frappe à distance' : 'Mêlée', 'coup annoncé ' + (id === 'brute' ? '0,88' : '0,57') + ' s'] : chef ? ['Mêlée', 'se contrôle une fois posé'] : [talent(d)];
      el.classList.toggle('rouge', !!rouge);
      el.innerHTML = `${rouge ? `<img alt="" src="${view.portrait(id, 1).url ||= view.portrait(id, 1).toDataURL()}">` : miniature(id, view)}<div><b>${rouge ? ENNEMI[id] || id : court(id)}</b><small>${rouge ? 'Gardien ennemi' : chef ? 'Chef de mission' : ROLE[d.role] + ' · Niv. ' + d.level}</small></div><dl><div><dt>PV</dt><dd>${u ? Math.min(Math.ceil(u.hp), Math.round(d.hp)) + '/' : ''}${Math.round(d.hp)}</dd></div><div><dt>Dégâts</dt><dd>${nb(d.atk)}</dd></div><div><dt>Coups/s</dt><dd>${nb(d.atkSpd)}</dd></div><div><dt>Vitesse</dt><dd>${Math.round(d.spd)}</dd></div></dl><p>${t.filter(Boolean).join(' · ')}${e ? '<br><i>' + e.name + ' · ' + e.desc + '</i>' : ''}${etat ? '<br><u>' + etat + '</u>' : ''}</p>`;
    },
    carte(id, i, u, view, etat) { return `<button data-index="${i}" class="unit ${i === 4 ? 'lead' : ''} ${etat.sel ? 'sel' : ''}" ${etat.mort ? 'disabled' : ''} aria-label="${etat.nom}${u ? ', ' + u.cost + ' mana, ' + ROLE[u.role] : ''}">${miniature(id, view)}<b>${u ? u.cost : '♛'}</b><kbd>${i === 4 ? 'H' : i + 1}</kbd><span>${etat.texte || etat.nom}</span><em class="${u ? u.role : 'chef'}">${u ? ROLE[u.role] : 'Chef'}</em></button>`; },
    maj(s, run, mission, acquis, view) {
      const el = document.querySelector('.m1buts'); if (el) { const h = mission.feats.map((f) => { const ok = f.check === 'hpAbove' ? s.hp[0] / 260 > f.val : s.time < f.val; const fait = acquis.includes('m1.' + f.id); return `<div class="${ok ? '' : 'rate'}"><i>★</i> <span>${f.check === 'hpAbove' ? 'Totem > ' + Math.round(f.val * 100) + ' %' : 'Moins de ' + f.val + ' s'}${fait ? ' ✓' : ' · ' + f.reward + ' ◆'}</span><b>${f.check === 'hpAbove' ? '> ' + Math.round(f.val * 100) + ' %' : '< ' + f.val + ' s'}</b></div>`; }).join(''); if (h !== el.dataset.h) { el.dataset.h = h; el.innerHTML = h; } el.hidden = !!s.control; el.classList.toggle('court', !!s.active); }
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
    /** Progression d'après bataille : chaque figurine, le rang, puis ce qui est à portée. Rien n'est promis ni accordé ici. */
    releve(d, view) {
      const part = (x, a, b) => Math.max(3, Math.min(100, b ? (x - a) / (b - a) * 100 : 100)).toFixed(0), aller = (h, t) => d.lien ? `<a href="./#${h}">${t} ›</a>` : t;
      const but = (nom, a, cout, unite, h) => `<li class="${a >= cout ? 'pret' : ''}"><span>${nom}</span><b>${a >= cout ? aller(h, 'À ta portée') : 'encore ' + nb(cout - a) + ' ' + unite}</b></li>`;
      // Un ancien play.html fournit le nom court et le prix, sans identifiant.
      const r = d.recrue;
      const recrue = !r ? '' : d.lien && r.id && d.eclats >= r.cost
        ? `<li class="pret"><span>Recrue ${r.nom} · ${nb(r.cost)} ◆</span><b><a href="./#collection/${encodeURIComponent(r.id)}" aria-label="Voir la fiche de ${r.nom} · ${nb(r.cost)} éclats">Voir la fiche ›</a></b></li>`
        : but('Recrue ' + r.nom, d.eclats, r.cost, '◆', 'collection');
      return `<div class="m1gains">${d.lignes.sort((x, y) => (x.haut - x.xp) - (y.haut - y.xp)).map((l) => `<div class="${l.monte ? 'monte' : ''}">${miniature(l.id, view)}<p><b>${l.nom}</b><em>+${l.gain} XP</em><small>${this.role(l.role)} · ${l.monte ? '↑ Niv. ' + l.niv : 'Niv. ' + l.niv}</small><i style="--p:${part(l.xp, l.bas, l.haut)}%"></i><u>encore ${l.haut - l.xp}</u></p></div>`).join('')}</div>
      <ul class="m1objectifs">${d.primes ? `<li class="pret"><span>${d.primes > 1 ? d.primes + ' primes de rang' : 'Prime de rang'}</span><b>${aller('progression', 'À réclamer')}</b></li>` : ''}${d.rang.haut ? `<li><span>Rang ${d.rang.nom}</span><b>encore ${d.rang.haut - d.rang.xp} XP</b></li>` : ''}${d.sceau ? but(d.sceau.name, d.or, d.sceau.cost, 'Or', 'forge') : ''}${recrue}</ul>`;
    },
    /** Bilan : trois étoiles gagnées dans CETTE partie, puis le prochain but concret. */
    bilan(won, sec, vie, mission, a, acquis) {
      const prix = [a?.first && mission.baseShardReward, ...mission.feats.map((f) => a?.fresh.includes(f.label) && f.reward)];
      // Les étoiles décrivent cette partie. Les primes, elles, ne se gagnent qu’une fois.
      const prime = (i, ok) => {
        if (prix[i]) return `<em>+${prix[i] * (acquis?.mult ?? 1)} ◆</em>`;
        const fait = mission.feats[i - 1];
        const obtenu = acquis ? (i ? acquis.faits.includes('m1.' + fait.id) : acquis.victoire) : ok && a;
        if (obtenu) return '<em class="deja">déjà acquis</em>';
        return acquis ? `<em>${(i ? fait.reward : mission.baseShardReward) * acquis.mult} ◆ à gagner</em>` : '';
      };
      const L = [['Victoire', won], ...mission.feats.map((f) => f.check === 'hpAbove' ? ['Totem > ' + Math.round(f.val * 100) + ' %', won && vie > f.val] : ['Moins de ' + f.val + ' s', won && sec < f.val])], t = mission.feats.find((f) => f.check === 'timeUnder')?.val ?? 40;
      const suite = !won ? '' : !L[1][1] ? `Totem à ${Math.round(vie * 100)} % : arrête les Maraudeurs avant ton camp.` : !L[2][1] ? `${nb(sec)} s : il faut gagner en moins de ${t} s pour la dernière étoile.` : `Trois étoiles en ${nb(sec)} s. Bats ton temps !`;
      return `<div class="m1etoiles">${L.map(([n, ok], i) => `<div class="${ok ? 'oui' : ''}"><b>★</b>${n}${prime(i, ok)}</div>`).join('')}</div>${suite ? `<p class="m1suite">${suite}</p>` : ''}`;
    },
    /** Défaite : seulement ce que contient l'état final de la bataille (positions, mana, main, vagues passées). */
    echec(s, run, noms, quand, court) {
      const sec = (t) => nb(Math.round(t)) + '\u00a0s', liste = (l) => l.length > 1 ? l.slice(0, -1).join(', ') + ' et ' + l.at(-1) : l[0], vivants = s.troops.filter((u) => u.hp > 0), faits = [], L = [0, 1, 2];
      const percees = L.filter((k) => vivants.some((u) => u.red && u.k === k && u.pos <= u.reach)), seules = percees.filter((k) => !vivants.some((u) => !u.red && u.k === k));
      const cibles = seules.length ? seules : percees, nomsDe = (l) => liste(l.map((k) => noms[k]));
      if (percees.length) faits.push(`<b>Voie${percees.length > 1 ? 's' : ''} percée${percees.length > 1 ? 's' : ''} : ${nomsDe(percees)}.</b> ` + (seules.length === percees.length ? 'Aucune de tes figurines n’y était debout.' : seules.length ? `Aucune figurine debout sur : ${nomsDe(seules)}.` : 'Tes figurines n’y ont pas arrêté les gardiens.'));
      const main = s.deck.slice(0, 4).filter((id) => run.active[id].cost <= s.mana), chef = !s.heroUsed;
      if (main.length || chef) faits.push(`<b>Il te restait</b> ${[main.length && `${Math.floor(s.mana)} mana, de quoi poser ${main.length > 1 ? 'une de ces cartes : ' + main.map(court).join(', ') : court(main[0])}`, chef && court(run.leader) + ', jamais posé'].filter(Boolean).join('. Et ')}.`);
      const passages = cibles.map((k) => `${noms[k]} à ${liste(run.waves.slice(0, s.wave).filter((w) => w.lane === k).map((w) => sec(quand(w, s))))}`);
      if (passages.length) faits.push(`<b>À la prochaine :</b> ${main.length ? 'garde une pose pour ces arrivées' : 'économise du mana pour ces arrivées'}. ${passages.join(' ; ')}.`);
      const frappe = Math.round(run.enemyTotemHp - s.hp[1]);
      faits.push(`Totem ennemi : ${frappe ? `${frappe} PV retirés sur ${run.enemyTotemHp}` : 'aucun dégât'}.${s.guardianSeal ? ' Il est resté scellé tant qu’un gardien vivait.' : ''}`);
      return `<ul class="m1echec">${faits.map((f) => `<li>${f}</li>`).join('')}</ul>`;
    },
  };
})();
