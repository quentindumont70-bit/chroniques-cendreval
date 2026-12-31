/* Atelier only. The fictional journey lives for the lifetime of one modal. */
(() => {
  'use strict';
  const workshop = document.getElementById('atelier');
  if (!workshop || !window.HTMLDialogElement?.prototype.showModal) return;
  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.textContent = 'Prototype du hub joueur';
  trigger.setAttribute('aria-haspopup', 'dialog');
  trigger.style.cssText = 'width:100%;min-height:46px;margin:8px 0;color:#ffda8c;border-color:#bd8043';
  trigger.onclick = () => openPreview(trigger);
  // The cockpit rebuilds the Atelier when the selection changes.
  function mount() {
    const heading = workshop.querySelector('.tete');
    if (heading && !trigger.isConnected) heading.after(trigger);
  }
  new MutationObserver(mount).observe(workshop, {childList:true});
  mount();

  function openPreview(trigger) {
    const dialog = document.createElement('dialog');
    dialog.setAttribute('aria-label', 'Prototype du hub joueur · Aperçu fictif');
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
      .marker{position:absolute;left:var(--x);top:var(--y);transform:translate(-50%,-50%);border-radius:50%;width:48px;height:48px;padding:0;box-shadow:0 0 18px #ffa72b;color:#ffdb86;font-size:23px}
      .marker[aria-pressed=true]{background:#962e20;border-color:#fff1a1}
      @media(max-width:800px){
        article{padding-inline:14px}
        main{width:100%;margin:clamp(245px,39svh,430px) 0 24px;padding:0 5px}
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
      <header><div><strong>OUTBINCHED</strong><small>APERÇU FICTIF · NON SAUVEGARDÉ</small></div><button type="button" id="close">Fermer</button></header>
      <section></section>
      <footer></footer>
    </article>`;
    const $ = sel => root.querySelector(sel);
    $('#close').onclick = () => dialog.close();
    const canvas = $('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    dialog.append(host);
    dialog.addEventListener('keydown', event => event.stopPropagation());
    dialog.addEventListener('pointerdown', event => event.stopPropagation());
    document.body.append(dialog);
    dialog.showModal();

    let page = 'shore', inspected = false, pin = 'cabin';
    const tabs = {cabin:'Cabine', world:'Monde', log:'Journal'};
    const button = (to,label,attrs='') => `<button data-to="${to}" ${attrs}>${label}</button>`;
    function render() {
      const onRoute = page === 'shore' || page === 'bridge';
      const guide = inspected ? 'Le signal a été examiné. Reviens à la cabine ou retrouve le pont sur la carte.' :
        'Une lueur traverse le globe. Examine le signal depuis la première tentacule.';
      const places = {
        cabin:['La cabine','La tentacule éclairée mène au signal.','cabin','Revenir à la cabine'],
        bridge:['Le pont','Point de départ possible à Valbrume. Revisiter le pont conserve tes notes pendant cet essai.','bridge','Revoir le pont'],
        signal:['Le signal',inspected?'Signal examiné pendant cet essai.':guide,'signal',inspected?'Revoir le signal':'Suivre la lueur']
      };
      const views = {
        shore:['Prologue possible · Valbrume','Les cloches se sont tues. Au-delà du pont, quelque chose veille encore.','bridge','Traverser le pont','Valbrume'],
        bridge:['Transition fictive','Une lanterne s’allume sous le pont. Dans son reflet, tu distingues la vitre d’une cabine.','cabin','Essayer la transition','Le reflet'],
        cabin:['Tentacule d’essai · 01',guide,'signal',inspected?'Revoir le signal':'Suivre la lueur','La cabine'],
        signal:['Exploration d’essai',inspected?'Le globe reflète à nouveau le pont. Ton journal garde cette observation jusqu’à la fin de l’essai.':'Une pulsation dorée parcourt le verre. Pose la main sur le globe pour en chercher la source.',inspected?'log':'inspect',inspected?'Lire le journal':'Examiner le globe','Le signal'],
        log:['Journal de bord · Essai',inspected?'Sur le pont, la lanterne et le globe ont brillé ensemble. Tu as atteint la fin de cette piste d’essai.':'Du pont à la cabine, la même lumière te suit. Prochaine étape : examine le globe de la tentacule éclairée.', 'world','Situer sur la carte',inspected?'Note du pont':'Suivre la lueur'],
        world:['Carte du monde · '+places[pin][0],...places[pin].slice(1),'Les passages']
      };
      const [label,copy,to,action,title] = views[page];
      $('section').innerHTML = `<main><b>${label}</b><h1 tabindex="-1">${title}</h1>
        <p>${copy}</p>${button(to,action,'class="primary"')}
        <p class="tip">${onRoute?'Introduction à l’étude · Aucun accès réel débloqué.':
          page==='world'?'Choisis un repère pour voir sa destination.':
          page==='log'?'Trajet de cet essai · Pont → Cabine'+(inspected?' → Signal examiné':''):
          'Première destination à définir · Essai uniquement.'}</p></main>`;
      $('footer').innerHTML = (onRoute?'':`<nav aria-label="Orientation">${Object.entries(tabs).map(([id,name])=>button(id,name,id===page?'aria-current="page"':'')).join('')}</nav>`)+
        (page==='shore'?'':button('reset','Recommencer l’essai'));
      draw();
      host.scrollTop = 0;
      $('h1').focus({preventScroll:true});
    }
    root.addEventListener('click', event => {
      const target = event.target.dataset.to;
      if (!target) return;
      if (target.startsWith('pin-')) pin = target.slice(4);
      else if (target==='inspect') inspected = true;
      else if (target==='reset') { page='shore'; inspected=false; pin='cabin'; }
      else {
        if (target==='world') pin = page==='log' ? 'signal' : 'cabin';
        page = target;
      }
      render();
      if (target.startsWith('pin-')) $('.primary').focus({preventScroll:true});
    });
    // Pixel diorama. All artwork is drawn locally at the scene's native aspect.
    function draw() {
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
      function bridge(){
        const y=Y+27;
        for(let i=-9;i<10;i++){
          const x=X+i*35;
          rect(x-18,y,35,22,'#171733');disk(x,y+20,14,'#192d53');
          rect(x-18,y,35,2,'#cf7756');rect(x-17,y-5,2,6,'#1c1730');
          rect(x-18,y-5,35,1,'#42223a');
          if(Math.abs(i)<3){
            rect(x-17,y-16,1,13,'#0d1533');glow(x-17,y-16,11,'#ff7b32');rect(x-18,y-17,3,4,'#ffea8a');
          }
        }
        ridge(Y+63,'#0c1631',12);
        for(let i=0;i<55;i++){
          const x=rnd()*W;if(Math.abs(x-X)<60)continue;
          const t=Y-16+rnd()*74;
          for(let j=0;j<64;j++){
            const a=Math.floor((j%15+j*.32)*.45);
            rect(x-a,t+j,2*a+1,1,'#0b132b');
          }
          rect(x-4,t+62,9,H,'#0b132b');
        }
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
      const focused = root.activeElement?.dataset.to;
      root.querySelectorAll('.marker').forEach(el=>el.remove());
      if(page==='shore'||page==='bridge') bridge();
      else if(page==='world'){
        rect(0,0,W,H,'#0b2143');
        for(let x=0;x<W;x+=15)rect(x,0,1,H,'#234062');
        for(let y=0;y<H;y+=15)rect(0,y,W,1,'#234062');
        for(let i=0;i<380;i++)rect(rnd()*W,rnd()*H,4,1,'#38608088');
        const nodes=[['bridge',-53,28,'Ⅰ'],['cabin',0,-12,'Ⅱ'],['signal',51,18,'Ⅲ']];
        for(const [,dx,dy] of nodes){
          for(let i=0;i<14;i++){
            const a=rnd()*6.28;
            const x=X+dx+Math.cos(a)*13,y=Y+dy+Math.sin(a)*9;
            disk(x,y,10,'#3b7c87');disk(x,y-2,9,'#d39259');disk(x,y-4,8,'#639575');
          }
        }
        nodes.forEach(([key,dx,dy,label],i)=>{
          if(i)for(let j=1;j<12;j++){
            const t=j/12;
            disk(X+dx*t+nodes[i-1][1]*(1-t),Y+dy*t+nodes[i-1][2]*(1-t)+Math.sin(t*Math.PI)*9,1,'#ffe082');
          }
          const el=document.createElement('button');
          el.className='marker';el.dataset.to='pin-'+key;el.textContent=label;
          el.setAttribute('aria-label',['Pont','Cabine','Signal'][i]);
          el.setAttribute('aria-pressed',String(pin===key));
          el.style.setProperty('--x',(X+dx)*w/W+'px');
          el.style.setProperty('--y',(Y+dy)*h/H+'px');
          $('article').append(el);
          if (el.dataset.to===focused) el.focus({preventScroll:true});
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
        if(page==='signal'){
          glow(X,Y,55,inspected?'#87ffff':'#ffd047');
          for(let i=-19;i<=19;i++){
            const d=Math.floor(10/(1+Math.abs(i)*.6));rect(X+i,Y-d,1,2*d+1,'#fff9c7');
          }
        }
      }
    }
    render();
    const observer = new ResizeObserver(draw);
    observer.observe($('article'));
    document.fonts.ready.then(() => { if (dialog.open) draw(); });
    dialog.addEventListener('close', () => {
      observer.disconnect();
      dialog.remove();
      if (trigger.isConnected) trigger.focus({preventScroll:true});
    }, {once:true});
  }
})();
