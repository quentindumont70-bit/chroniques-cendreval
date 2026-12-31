/* The chart and logbook share the cockpit registry and its normal launch path. */
(() => {
  'use strict';
  let active = false;
  const el = (tag, label) => {
    const node = document.createElement(tag);
    if (label) node.textContent = label;
    return node;
  };
  window.PlayerHub = {mount, get active() { return active; }};
  function mount(mag, cockpit) {
    if (!window.HTMLDialogElement?.prototype.showModal) return;
    const buttons = el('nav');
    buttons.setAttribute('aria-label','Carnet de voyage');
    buttons.className = 'voyage';
    const style = el('style', `
      .voyage{display:flex;gap:7px;align-items:center;margin:12px 0}
      .voyage button{min-height:44px;padding:0 12px;background:#0a1638e8;border:2px solid #c98a45;color:#ffe6ad;font:600 16px "Pixelify Sans",monospace;cursor:pointer}
      .voyage button:hover,.voyage button:focus-visible{background:#71352a;color:white}
      #interface .voyage{position:absolute;bottom:calc(var(--b) + 2px);right:var(--d);margin:0}
      body.etabli #interface .voyage,#reglette[hidden]+.voyage{display:none}
      @media(max-width:900px){
        #interface .voyage{bottom:calc(var(--b) + 62px);right:50%;transform:translateX(50%)}
        #interface:has(.voyage) #fiche{bottom:calc(var(--b) + 122px)}
      }
      @media(max-width:900px) and (orientation:landscape){
        #interface .voyage{right:var(--d);transform:none}
        #interface:has(.voyage) #fiche{bottom:auto}
      }
    `);
    document.head.append(style);
    const visible = () => mag.visibles().filter(mode =>
      mode && (cockpit || (mode.etat==='jouable' && mode.entree?.type==='iframe')));
    for (const [tab,label] of [['world','Carte'],['log','Journal']]) {
      const trigger = el('button',label);
      trigger.type = 'button';
      trigger.setAttribute('aria-haspopup','dialog');
      trigger.onclick = () => {
        if (active || (cockpit && (cockpit.etat!=='cabine' || cockpit.atelierOuvert))) return;
        const modes = visible();
        if (!modes.length) return;
        const launch = mode => {
          if (!visible().includes(mode)) return;
          if (!cockpit) return location.assign(mode.entree.src);
          if (cockpit.etat!=='cabine' || cockpit.atelierOuvert) return;
          cockpit.viser(mode.id);
          cockpit.plonger();
        };
        openBook(trigger,tab,modes,mag.s,cockpit?.vise,launch);
      };
      buttons.append(trigger);
    }
    if (cockpit) document.getElementById('reglette').after(buttons);
    else if (visible().length) document.querySelector('#panne h1')?.after(buttons);
  }

  function openBook(trigger,page,modes,state,current,launch) {
    const dialog = el('dialog');
    dialog.setAttribute('aria-label','Carte du monde et journal de bord');
    dialog.style.cssText = 'margin:0;padding:0;border:0;width:100%;height:100%;max-width:none;max-height:none;background:#080e25;overflow:hidden';
    const host = document.createElement('div');
    const root = host.attachShadow({mode:'open'});
    root.innerHTML = `
    <style>
      :host{position:fixed;inset:0;display:block;background:#080e25;color:#fff4d8;font:20px/1.26 "Alegreya Sans",sans-serif;overflow:auto;overscroll-behavior:contain}
      *{box-sizing:border-box}
      article{position:relative;min-height:100%;isolation:isolate;display:flex;flex-direction:column;justify-content:space-between;padding:max(15px,env(safe-area-inset-top)) max(4%,env(safe-area-inset-right)) max(19px,env(safe-area-inset-bottom)) max(4%,env(safe-area-inset-left))}
      canvas,.shade{position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated;z-index:-2}
      .shade{z-index:-1;background:linear-gradient(90deg,#050c23ed,#050c2399 32%,transparent 61%),linear-gradient(#050c2399,transparent 23%,transparent 80%,#04091caa)}
      header,nav,footer{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
      header,footer{justify-content:space-between}
      strong{font:700 clamp(20px,2.6vw,36px)/1 "Pixelify Sans";color:#ffdc81;text-shadow:0 3px #99341b,0 5px #160c1b,0 0 16px #f86a23}
      small,b,button{font:600 16px/1.2 "Pixelify Sans",monospace}
      small{display:block;color:#ffda8c;margin-top:8px;font-size:14px}
      b{color:#ffbd63}
      main{width:min(39%,470px);margin:38px 0 48px 3%;text-shadow:0 2px 3px #03071c}
      main h1:focus{outline:none}h1{font:400 clamp(50px,5.6vw,86px)/.95 "Jacquard 24",serif;margin:12px 0;outline:none}
      p{margin:14px 0 22px;max-width:36ch}
      button{display:inline-grid;place-items:center;cursor:pointer;background:#091331ee;color:#fff1cf;border:2px solid #bd8043;padding:10px 15px;min-height:46px;box-shadow:0 3px #090718,inset 0 0 0 2px #17294b;text-decoration:none}
      button[aria-current],button:hover{color:#ffd68b;border-color:#ffc15e;background:#243355}
      :focus-visible{outline:3px solid #8afafa;outline-offset:3px}
      .primary{font-size:21px;padding:12px 26px;background:linear-gradient(#ff6642,#cc3022);color:white;border-color:#ff9358;box-shadow:0 4px #751a21,0 0 24px #fa4c3488;min-height:54px}
      .primary:hover{background:#e54422;color:white}
      .tip{font-size:17px;color:#bfd6fa}
      .status{color:#8de8e4;font-weight:bold}
      .marker{position:absolute;left:var(--x);top:var(--y);transform:translate(-50%,-50%);width:15vw;max-width:188px;padding:5px 3px;color:#ffebba;font-size:clamp(14px,1.3vw,19px);overflow-wrap:anywhere;line-height:1.05}
      select{max-width:100%;min-height:46px;color:#ffe9b4;background:#0a1934;border:2px solid #c98a45;font:17px "Pixelify Sans";padding:8px}
      h1{overflow-wrap:anywhere;font-size:clamp(46px,5vw,74px)}
      .marker[aria-pressed=true]{background:#962e20;border-color:#fff1a1}
      @media(max-width:800px){
        .marker{width:30vw;font-size:clamp(13px,3.6vw,16px)}
        select{width:100%}
        article{padding-inline:14px}
        main{width:100%;margin:clamp(270px,36svh,370px) 0 24px;padding:0 5px}
        h1{font-size:50px;margin:6px 0}
        p{margin:8px 0 15px;font-size:19px}
        .shade{background:linear-gradient(#080e25cc,transparent 100px,transparent calc(var(--scene) - 78px),#080e25 var(--scene))}
        canvas{height:var(--scene)}
        footer{gap:14px}nav{width:100%;gap:5px}
        nav button{flex:1;padding:9px 4px;font-size:15px}
        button{padding:9px;font-size:15px}
        small{font-size:clamp(10px,3vw,12px)} .primary{width:100%}
        .tip{margin-bottom:0}
      }
      @media(prefers-reduced-motion:no-preference){main{animation:appear .32s ease-out}@keyframes appear{from{opacity:0;transform:translateY(7px)}}}
    </style>
    <article>
      <canvas aria-hidden="true"></canvas><div class="shade"></div>
      <header><div><strong>OUTBINCHED</strong><small></small></div><button type="button" id="close">Fermer</button></header>
      <section></section>
      <footer></footer>
    </article>`;
    const $ = sel => root.querySelector(sel);
    $('#close').onclick = () => dialog.close();
    const canvas = $('canvas');
    const ctx = canvas.getContext('2d');
    
    dialog.append(host);
    dialog.addEventListener('keydown', event => event.stopPropagation());
    dialog.addEventListener('pointerdown', event => event.stopPropagation());
    document.body.append(dialog);
    dialog.showModal();

    active = true;
    let selected = Math.max(0,modes.findIndex(m=>m.id===(current || state.dernier)));
    const visits = mode => state.visites[mode.id] || 0;
    const count = modes.filter(m=>visits(m)>0).length;
    const select = el('select');
    select.setAttribute('aria-label','Destination');
    modes.forEach((m,i) => select.add(new Option(m.nom,i)));
    select.onchange = () => { selected = select.selectedIndex; render(); };
    const pins = el('div');
    pins.className = 'pins';
    $('article').insertBefore(pins,$('section'));
    $('section').innerHTML = `<main>
      <b></b><h1 tabindex="-1"></h1><div class="status"></div><p></p>
      <button class="primary"></button><p class="tip"></p>
    </main>`;
    $('footer').innerHTML = `<nav aria-label="Carnet de voyage">
       <button data-tab="world">Carte</button><button data-tab="log">Journal</button>
    </nav>`;
    $('footer').append(select);
    root.querySelectorAll('[data-tab]').forEach(button => {
      button.onclick = () => { page=button.dataset.tab; render(); };
    });
    $('.primary').onclick = () => { dialog.close(); launch(modes[selected]); };

    function render() {
      const mode = modes[selected], map = page==='world';
      const playable = mode.etat==='jouable', n=visits(mode);
      const score=state.resultats[mode.id]?.score;
      const visited=n ? n+(n===1?' plongée':' plongées') : 'À explorer';
      $('small').textContent = map ? 'CARTE DU MONDE' : 'JOURNAL DE BORD';
      $('b').textContent = (selected+1)+' / '+modes.length+'  ·  '+mode.genre;
      $('h1').textContent = mode.nom;
      $('.status').textContent = (playable ? visited : 'Globe à observer') +
        (Number.isFinite(score) ? '  ·  Dernier score '+score.toLocaleString('fr-FR') : '');
      $('main p').textContent = playable ? (mode.id==='brawls' ?
        'Choisis une mission sur la carte de campagne ou prépare ton armée dans la collection.' : mode.accroche)
        : 'Ce monde est encore fermé. Fais tourner son globe dans la cabine ou choisis une autre destination.';
      $('.primary').textContent = playable ? (n?'Rejouer':'Jouer') : 'Voir le globe';
      $('.tip').textContent = map ?
        'Repères de voyage · '+count+' sur '+modes.length+' visités. Les tracés indiquent l’ordre des globes.' :
        (playable ? 'Ouvre la carte pour situer ce monde ou choisis une autre page du journal.' :
         'Choisis un autre monde dans la liste pour jouer.');
      select.selectedIndex = selected;
      root.querySelectorAll('[data-tab]').forEach(b => {
        if (b.dataset.tab===page) b.setAttribute('aria-current','page');
        else b.removeAttribute('aria-current');
      });
      pins.replaceChildren();
      if (map) {
        const start = Math.floor(selected/9)*9;
        modes.slice(start,start+9).forEach((m,i) => {
          const marker = el('button',m.nom);
          marker.className = 'marker';
          marker.title = m.nom;
          marker.setAttribute('aria-pressed',String(i+start===selected));
          marker.setAttribute('aria-label',m.nom+' · '+(m.etat==='jouable'?'Jouer':'Voir le globe'));
          marker.onclick = () => { selected=start+i; render(); };
          pins.append(marker);
        });
      }
      draw();
      host.scrollTop=0;
      $('h1').focus({preventScroll:true});
    }
    // Pixel diorama. All artwork is drawn locally at the scene's native aspect.
    function draw() {
      if (!dialog.open || !ctx) return;
      const mobile = matchMedia('(max-width:800px)').matches;
      const h = mobile ? $('main').offsetTop + 12 : $('article').clientHeight;
      host.style.setProperty('--scene',h+'px');
      const w = host.clientWidth;
      const scale = Math.min(w/(mobile?178:400),h/210);
      const W = canvas.width = Math.round(w/scale), H = canvas.height = Math.round(h/scale);
      const X = Math.round(W*(mobile ? .50 : .70)), Y = Math.round(H*(mobile ? .51 : .45));
      let seed = 41;
      const rnd = () => (seed=seed*16807%2147483647)/2147483647;
      const rect = (x,y,a,b,c) => {ctx.fillStyle=c;ctx.fillRect(Math.floor(x),Math.floor(y),a,b)};
      const disk = (x,y,r,c) => {
        for(let j=-r;j<=r;j++){
          const d=Math.floor(Math.sqrt(r*r-j*j));
          rect(x-d,y+j,2*d+1,1,c);
        }
      };
      const glow = (x,y,r,color) => {
        const g=ctx.createRadialGradient(x,y,0,x,y,r);
        g.addColorStop(0,color);g.addColorStop(1,'transparent');
        rect(x-r,y-r,r*2,r*2,g);
      };
      const sky=ctx.createLinearGradient(0,0,0,H);
      ['#050d2d','#203767','#896381','#f99b59','#172449','#09112d'].forEach((c,i)=>sky.addColorStop(i/5,c));
      rect(0,0,W,H,sky);
      for(let i=0;i<240;i++)rect(rnd()*W,rnd()*H*.48,1,1,rnd()<.6?'#a2daff88':'#fff4bf');
      const moon = (x,y,r) => {
        glow(x,y,r*3,'#ffb444');disk(x,y,r,'#ffd57b');disk(x-2,y-2,r-2,'#fff0b8');
        for(let i=0;i<14;i++)rect(x-34+rnd()*42,y+rnd()*r,6+rnd()*23|0,1,'#ffcc7caa');
      };
      moon(X+29,Y-23,19);
      function castle(x,y) {
        for(let i=-3;i<=3;i++){
          const t=x+i*9,top=y-13-(3-Math.abs(i))*7-Math.round(8*rnd());
          rect(t-5,top,10,y-top,'#172042');rect(t,top,5,y-top,'#34325c');
          for(let j=0;j<12;j++)rect(t-(j>>1),top-12+j,1+2*(j>>1),1,'#131933');
          rect(t,top-16,1,6,'#12162e');rect(t+1,top-16,6,2,'#eb5935');
          for(let j=top+3;j<y;j+=6)rect(t+2,j,1,3,rnd()>.25?'#ffc565':'#864345');
        }
      }
      const ridge = (base,c,amp) => {
        for(let x=0;x<W;x++){
          const y=Math.round(base+amp*(Math.sin(x*.056)+.45*Math.sin(x*.124)+rnd()*.32));
          rect(x,y,1,H-y,c);
        }
      };
      ridge(Y+4,'#54416a',10);castle(X-12,Y+15);ridge(Y+15,'#27284d',7);
      rect(0,Y+22,W,H,'#162a51');
      for(let i=0;i<370;i++){
        const d=(rnd()-.5)*W;
        rect(X+26+d,Y+22+rnd()*56,1+rnd()*10|0,1,Math.abs(d)<20?'#ffbb6699':'#4575a388');
      }
      function lantern(x,y) {
        rect(x-1,0,2,y,'#2b1624');glow(x,y+7,34,'#ff5d10');
        rect(x-6,y,13,16,'#642636');rect(x-4,y+1,9,12,'#ff921c');rect(x-3,y+3,7,9,'#fff5a0');
        rect(x-7,y-1,15,3,'#bb5122');rect(x-6,y+14,13,2,'#ed8823');
        glow(x,y+7,17,'#ffae2988');
      }
      function cabin(){
        rect(0,0,W,H,'#061439b8');
        for(let i=0;i<95;i++)rect(rnd()*W,rnd()*H,1,1,'#87dfff99');
        for(const side of [-1,1]){
          for(let y=0;y<H;y++){
            const a=Math.max(0,Math.floor(19*(1-y/H)**6+6));
            rect(side<0?0:W-a,y,a,1,'#673223');
            rect(side<0?a:W-a,y,2,1,'#df8435');
          }
        }
        for(const [offset,shrink,color] of [[0,0,'#261444'],[-1,2,'#553795'],[-4,5,'#a378ed']]){
          for(let j=0;j<58;j++){
            const x=X+Math.sin(j*.083)*13,y=Y+90-j,r=Math.floor(12-j*.09);
            disk(x+offset,y,r-shrink,color);
          }
        }
        for(let j=18;j<58;j+=7){
          const x=X+Math.sin(j*.083)*13,y=Y+90-j;
          disk(x+6,y,3,'#2d195a');disk(x+6,y,2,'#efadcb');disk(x+6,y,1,'#4e2865');
        }
        glow(X,Y,83,'#62d3ff99');
        disk(X,Y,42,'#120f2c');disk(X,Y,40,'#fbad45');disk(X,Y,39,'#874027');
        disk(X,Y,37,'#142146');disk(X,Y,35,'#4279ac');
        ctx.save();ctx.beginPath();ctx.arc(X,Y,34,0,Math.PI*2);ctx.clip();
        rect(X-35,Y-35,70,70,sky);moon(X+12,Y-10,10);castle(X-8,Y+26);
        ridge(Y+20,'#142141',4);glow(X-19,Y-20,28,'#bdfbff99');
        ctx.restore();
        for(let i=0;i<24;i++){
          const a=i*Math.PI/12;disk(X+39*Math.cos(a),Y+39*Math.sin(a),1,'#ffdd80');
        }
        rect(X-30,Y+32,61,6,'#472146');rect(X-28,Y+32,57,2,'#eeaa48');
        lantern(X-62,Y-45);
        const deck=Math.min(H-15,Y+72);
        rect(0,deck,W,H,'#49212a');rect(0,deck,W,7,'#ad5028');rect(0,deck,W,2,'#ffbf57');
        for(let x=10;x<W;x+=35){
          if(x>W*.2 && x<W*.76){rect(x,deck+12,2,10,"#36182a");continue}
          disk(x,deck+18,10,'#19152c');disk(x,deck+18,8,'#e08a39');
          disk(x,deck+18,6,'#ffe184');rect(x,deck+14,2,6,'#b83821');
        }
      }
      if(page==='world'){
        rect(0,0,W,H,'#0b2143');
        for(let x=0;x<W;x+=15)rect(x,0,1,H,'#234062');
        for(let y=0;y<H;y+=15)rect(0,y,W,1,'#234062');
        for(let i=0;i<380;i++)rect(rnd()*W,rnd()*H,4,1,'#38608088');
        const nodes=Array.from(pins.children,(button,i)=>{
          const row=Math.floor(i/3),col=row%2 ? 2-i%3 : i%3;
          const x=(mobile ? .18+col*.32 : .51+col*.185)*W;
          const y=(mobile ? 78 + (h-105)*(.14+row*.34+(col===1?-.06:0)) :
            h*(.29+row*.225+(col===1?-.05:0)))*H/h;
          button.style.setProperty('--x',x*w/W+'px');
          button.style.setProperty('--y',y*h/H+'px');
          return [x,y];
        });
        nodes.forEach(([x,y],i)=>{
          if(i)for(let j=1;j<15;j++){
            const t=j/15;
            disk(x*t+nodes[i-1][0]*(1-t),y*t+nodes[i-1][1]*(1-t)+Math.sin(t*Math.PI)*8,1,'#ffe082');
          }
          const selectedPin=pins.children[i].getAttribute('aria-pressed')==='true';
          glow(x,y,31,selectedPin?'#ffaa3c':'#6cd4ce');
          for(let j=0;j<14;j++){
            const a=rnd()*6.28;
            const u=x+Math.cos(a)*12,v=y+Math.sin(a)*9;
            disk(u,v,10,'#3b7c87');disk(u,v-2,9,'#d39259');disk(u,v-4,8,selectedPin?'#b75a39':'#639575');
          }
        });
      } else {
        cabin();
        if(page==='log'){
          rect(X-54,Y-34,108,76,'#69322b');rect(X-52,Y-36,104,75,'#cd8950');
          for(const x of [X-50,X+1]){
            rect(x,Y-38,49,72,'#ffe0a2');rect(x,Y-38,49,3,'#fff1c0');
            for(let i=0;i<9;i++)rect(x+6,Y-22+i*5,18+Math.floor(rnd()*20),2,'#945041');
          }
          rect(X-6,Y-38,4,81,'#b93226');disk(X+32,Y+21,10,'#ab291f');disk(X+32,Y+21,6,'#eb5533');
        }
      }
    }
    render();
    const observer = new ResizeObserver(draw);
    observer.observe($('article'));
    document.fonts.ready.then(() => { if (dialog.open) draw(); });
    dialog.addEventListener('close', () => {
      active = false;
      observer.disconnect();
      dialog.remove();
      if (trigger.isConnected && trigger.offsetWidth) trigger.focus({preventScroll:true});
    }, {once:true});
  }
})();
