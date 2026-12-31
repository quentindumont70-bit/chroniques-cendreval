// L'Accalmie : une plaine, du vent, une monture. Aucun objectif, aucun compteur, aucun secret (règle du doc).
import * as THREE from 'three';
import type { ModeModule } from '../registry';
import { Kit, hasard, lumineux } from '../kit';
import { Pixel } from '../pixel';

const HEURES = {
  matin: { haut: '#3f86d8', bas: '#ffe9c4', soleil: '#fff3cf', ombre: '#6f93c0', h: 0.55, etoiles: 0 },
  soir: { haut: '#4a4aa8', bas: '#ffb072', soleil: '#ffd09a', ombre: '#6a5aa6', h: 0.16, etoiles: 0.15 },
  nuit: { haut: '#0a1236', bas: '#34508c', soleil: '#a8c0f0', ombre: '#26305e', h: 0.42, etoiles: 1 },
};
const relief = (x: number, z: number) => Math.sin(x * 0.021) * 2.6 + Math.cos(z * 0.017 + x * 0.006) * 3 + Math.sin((x + z) * 0.052) * 0.5;
const SOL = `float relief(vec2 p){ return sin(p.x*.021)*2.6 + cos(p.y*.017+p.x*.006)*3. + sin((p.x+p.y)*.052)*.5; }`;

const mode: ModeModule = {
  mount(hote, ctx) {
    const H = HEURES[ctx.options.heure as keyof typeof HEURES] ?? HEURES.soir;
    const r = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); r.outputColorSpace = THREE.LinearSRGBColorSpace;
    hote.append(r.domElement); hote.classList.add('accalmie');
    const px = new Pixel(r), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(56, 1, 0.05, 120);
    const u = { uT: { value: 0 }, uO: { value: new THREE.Vector3() }, uH: { value: new THREE.Color(H.haut) }, uB: { value: new THREE.Color(H.bas) }, uS: { value: new THREE.Color(H.soleil) }, uM: { value: new THREE.Color(H.ombre) }, uD: { value: new THREE.Vector3(0.35, H.h, -1).normalize() }, uE: { value: H.etoiles } };
    const CIEL = `uniform vec3 uH,uB,uS,uM,uD,uO; uniform float uT,uE; vec3 ciel(vec3 d){ float h=clamp(d.y*1.5,0.,1.); vec3 c=mix(uB,uH,pow(h,.55)); float s=max(dot(d,uD),0.); return c+uS*(pow(s,9.)*.22+smoothstep(.9965,.9975,s)*.9); }`;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(110, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: u, vertexShader: `varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `varying vec3 vP; ${CIEL} float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); vec4 h=fract(sin(vec4(dot(i,vec2(127.1,311.7)),dot(i+vec2(1,0),vec2(127.1,311.7)),dot(i+vec2(0,1),vec2(127.1,311.7)),dot(i+1.,vec2(127.1,311.7))))*43758.5); return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y); }
        void main(){ vec3 d=normalize(vP); vec3 c=ciel(d); vec2 p=d.xz/max(d.y+.12,.05)*1.3+uT*.012; float k=n(p)*.6+n(p*2.3)*.3+n(p*5.1)*.12; float nu=smoothstep(.52,.72,k)*smoothstep(.02,.16,d.y); c=mix(c, mix(uB,uS,.55)*(1.05-smoothstep(.6,.9,k)*.25), nu*.8*(1.-uE*.6)); vec3 q=floor(d*170.); c+=step(.9965,fract(sin(dot(q,vec3(12.9,78.2,37.7)))*43758.5))*uE*smoothstep(.1,.4,d.y)*(1.-nu); gl_FragColor=vec4(c,1.); }` }));
    dome.renderOrder = -5; scene.add(dome);
    const g = new THREE.PlaneGeometry(230, 230, 120, 120); g.rotateX(-Math.PI / 2);
    const sol = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, vertexShader: `uniform vec3 uO; varying vec3 vW; ${SOL} void main(){ vec2 p=position.xz+floor(uO.xz/1.9167)*1.9167; vW=vec3(p.x,relief(p),p.y); gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`,
      fragmentShader: `varying vec3 vW; ${CIEL} void main(){ vec3 n=normalize(cross(dFdx(vW),dFdy(vW))); if(n.y<0.) n=-n; float v=sin(vW.x*.13+vW.z*.05-uT*1.4)*sin(vW.z*.09+uT*.5); vec3 c=mix(vec3(.34,.58,.24),vec3(.60,.74,.32),smoothstep(-.4,.9,v)); c*=.9+.2*fract(sin(dot(floor(vW.xz*3.),vec2(12.9,78.2)))*43758.5); c*=mix(uM,uS,clamp(dot(n,uD)*.6+.55,0.,1.)); vec3 q=vW-cameraPosition; float z=length(q); c=mix(c,ciel(normalize(vec3(q.x,abs(q.y)*.2+z*.02,q.z))),smoothstep(14.,96.,z)); gl_FragColor=vec4(c,1.); }` }));
    sol.frustumCulled = false; scene.add(sol);
    // L'herbe se replie autour du joueur : même budget partout, plaine sans bord.
    const brin = new THREE.BufferGeometry(); brin.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.045, 0, 0, 0.045, 0, 0, 0, 1, 0]), 3));
    const NB = innerWidth < 900 ? 9000 : 15000, alea = new Float32Array(NB * 4), rnd = hasard(77); for (let i = 0; i < alea.length; i++) alea[i] = rnd();
    const ig = new THREE.InstancedBufferGeometry(); ig.setAttribute('position', brin.attributes.position); ig.setAttribute('aA', new THREE.InstancedBufferAttribute(alea, 4)); ig.instanceCount = NB;
    const herbe = new THREE.Mesh(ig, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: u, vertexShader: `attribute vec4 aA; uniform vec3 uO; uniform float uT; varying float vH; varying vec3 vW; varying float vA; ${SOL}
      void main(){ float L=44.; vec2 p=mod(aA.xy*L-uO.xz,L)-L*.5+uO.xz; float d=length(p-uO.xz); float h=(.32+aA.z*.55)*smoothstep(22.,14.,d); float v=sin(p.x*.35+p.y*.12-uT*2.3)*.5+sin(p.x*.13-uT*1.4+p.y*.09)*.7; float a=aA.w*6.283; vec3 q=vec3(p.x+cos(a)*position.x*1.3,relief(p)+position.y*h,p.y+sin(a)*position.x*1.3); q.x+=position.y*(.18+v*.24)*h; vH=position.y; vA=aA.z+v*.22; vW=q; gl_Position=projectionMatrix*viewMatrix*vec4(q,1.); }`,
      fragmentShader: `varying float vH,vA; varying vec3 vW; ${CIEL} void main(){ vec3 c=mix(vec3(.38,.56,.24),mix(vec3(.62,.80,.32),vec3(.92,.88,.50),clamp(vA,0.,1.)),vH); if(vA>1.12&&vH>.6) c=vec3(1.,.72,.74); c*=mix(uM,uS,.5+vH*.5)*1.08; vec3 q=vW-cameraPosition; c=mix(c,ciel(normalize(vec3(q.x,.1,q.z))),smoothstep(12.,60.,length(q))); gl_FragColor=vec4(c,0.); }` }));
    herbe.frustumCulled = false; scene.add(herbe);
    const matK = new THREE.ShaderMaterial({ vertexColors: true, uniforms: u, vertexShader: `varying vec3 vC,vN,vW; void main(){ vC=color; vN=mat3(modelMatrix)*normal; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `varying vec3 vC,vN,vW; ${CIEL} void main(){ float l=clamp(dot(normalize(vN),normalize(uD+vec3(0.,.4,0.)))*.6+.45,0.,1.); l=mix(l,floor(l*4.+.5)/4.,.6); vec3 c=vC*mix(uM,uS,l); vec3 q=vW-cameraPosition; float z=length(q); c=mix(c,ciel(normalize(vec3(q.x,abs(q.y)*.2+z*.02,q.z))),smoothstep(14.,96.,z)); gl_FragColor=vec4(c,1.); }` });
    const lum = lumineux(), piece = (f: (k: Kit) => void) => { const k = new Kit(6); f(k); return k.fermer(matK, lum); };
    const bete = new THREE.Group(), poil = '#8a5638', crin = '#33203a';
    bete.add(piece((k) => { k.boite(0.62, 0.66, 1.5, 0, 1.3, 0, poil, { grain: 0.05 }); k.boite(0.56, 0.5, 0.4, 0, 1.36, 0.72, poil); k.boite(0.56, 0.6, 0.4, 0, 1.36, -0.72, poil); k.boite(0.66, 0.12, 0.62, 0, 1.68, -0.05, '#b8443a'); k.boite(0.5, 0.14, 0.44, 0, 1.76, -0.05, '#5b3a26'); }));
    const cou = piece((k) => { k.boite(0.28, 0.85, 0.36, 0, 0.34, 0.16, poil, { rx: 0.5 }); k.boite(0.27, 0.28, 0.62, 0, 0.72, 0.56, poil, { rx: 0.35 }); k.boite(0.2, 0.18, 0.2, 0, 0.62, 0.86, '#5e3a2a', { rx: 0.35 }); for (const s of [-1, 1]) k.cone(0.06, 0.18, s * 0.09, 0.86, 0.36, poil, 4); for (let i = 0; i < 6; i++) k.boite(0.09, 0.22, 0.2, 0, 0.12 + i * 0.13, -0.09 + i * 0.075, crin, { rx: 0.5 + (i % 2) * 0.2 }); }); cou.position.set(0, 1.5, 0.74); bete.add(cou);
    const queue = piece((k) => { for (let i = 0; i < 4; i++) k.boite(0.14 - i * 0.02, 0.26, 0.12, 0, -0.12 - i * 0.2, -0.05 - i * 0.04, crin); }); queue.position.set(0, 1.55, -0.9); bete.add(queue);
    const pattes = [[-0.2, 0.62], [0.2, 0.62], [-0.2, -0.68], [0.2, -0.68]].map(([x, z]) => { const p = piece((k) => { k.boite(0.17, 0.62, 0.2, 0, -0.28, 0, poil); k.boite(0.13, 0.5, 0.14, 0, -0.78, 0.02, '#6a4028'); k.boite(0.16, 0.12, 0.18, 0, -1.02, 0.04, '#2c2030'); }); p.position.set(x, 1.08, z); bete.add(p); return p; });
    const cavalier = piece((k) => { k.boite(0.44, 0.66, 0.3, 0, 2.18, -0.06, '#3f5a9a', { grain: 0.04 }); k.boite(0.6, 0.8, 0.09, 0, 2.06, -0.26, '#a23c34', { rx: 0.16 }); k.boule(0.19, 0, 2.7, -0.02, '#e6bd98', 1); k.boule(0.215, 0, 2.76, -0.07, '#5a3420', 1); for (const s of [-1, 1]) { k.boite(0.15, 0.52, 0.17, s * 0.3, 2.14, 0.16, '#3f5a9a', { rx: -0.9 }); k.boite(0.18, 0.62, 0.22, s * 0.34, 1.6, 0.08, '#4a3a34', { rx: -0.3 }); } }); bete.add(cavalier);
    scene.add(bete);
    const arbres = new THREE.Group(), modele = piece((k) => { k.tube(0.16, 0.34, 2.6, 0, -0.3, 0, '#6a4a38', 7); for (const [x, y, z, a] of [[0, 3.3, 0, 1.5], [1, 2.8, 0.3, 1], [-0.9, 2.9, -0.3, 1.1], [0.2, 4.2, -0.2, 1]]) k.boule(a, x, y, z, '#5f9a48', 1, { grain: 0.14 }); });
    for (let i = 0; i < 9; i++) { const a = modele.clone(); a.userData = { x: rnd() * 200, z: rnd() * 200 }; a.rotation.y = rnd() * 6; a.scale.setScalar(0.8 + rnd() * 0.9); arbres.add(a); } scene.add(arbres);
    const oiseaux = Array.from({ length: 7 }, (_, i) => { const o = new THREE.Group(), a = [-1, 1].map((s) => { const w = piece((k) => k.boite(0.9, 0.05, 0.3, s * 0.45, 0, 0, '#3a3a5a')); o.add(w); return w; }); o.userData = { a, i }; scene.add(o); return o; });

    // Commandes : stick à gauche ou clavier, glisser pour regarder, un bouton pour lâcher les rênes.
    const ui = document.createElement('div'); ui.className = 'accalmie-ui';
    ui.innerHTML = '<p id="ac-aide"></p><div><button type="button" id="ac-auto" aria-pressed="false">Avancer tout seul</button><button type="button" id="ac-vue">Première personne</button></div>';
    hote.append(ui); const $ = (s: string) => ui.querySelector(s) as HTMLElement; const aide = $('#ac-aide');
    aide.textContent = matchMedia('(pointer:coarse)').matches ? 'Glisse à gauche pour avancer, à droite pour regarder.' : 'ZQSD ou flèches pour avancer, glisse pour regarder, Échap pour remonter.';
    const t0 = setTimeout(() => aide.classList.add('parti'), 6500);
    const pos = new THREE.Vector2(0, 0), touches = new Set<string>(), stick = { id: -1, x: 0, y: 0, dx: 0, dy: 0 }, regard = { id: -1, x: 0, y: 0 };
    let cap = 0.35, vit = 0, lacet = 0.75, tang = 0.16, auto = false, prem = false, temps = 0, foulee = 0, pause = false, fini = false;
    const mettreAuto = (o: boolean) => { auto = o; $('#ac-auto').setAttribute('aria-pressed', String(o)); };
    $('#ac-auto').onclick = () => mettreAuto(!auto);
    $('#ac-vue').onclick = (e) => { prem = !prem; (e.currentTarget as HTMLElement).textContent = prem ? 'Troisième personne' : 'Première personne'; };
    const MVT = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
    const kd = (e: KeyboardEvent) => { if (e.code === 'Escape') { e.preventDefault(); ctx.quitter(); return; } if (MVT.includes(e.code)) { e.preventDefault(); touches.add(e.code); mettreAuto(false); } };
    const ku = (e: KeyboardEvent) => touches.delete(e.code), vide = () => touches.clear();
    addEventListener('keydown', kd); addEventListener('keyup', ku); addEventListener('blur', vide);
    const c = r.domElement;
    c.onpointerdown = (e) => { c.setPointerCapture(e.pointerId); if (e.pointerType === 'touch' && e.clientX < innerWidth * 0.42 && stick.id < 0) { Object.assign(stick, { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }); mettreAuto(false); } else if (regard.id < 0) Object.assign(regard, { id: e.pointerId, x: e.clientX, y: e.clientY }); };
    c.onpointermove = (e) => { if (e.pointerId === stick.id) { stick.dx = THREE.MathUtils.clamp((e.clientX - stick.x) / 56, -1, 1); stick.dy = THREE.MathUtils.clamp((stick.y - e.clientY) / 56, -1, 1); } else if (e.pointerId === regard.id) { lacet -= (e.clientX - regard.x) * 0.006; tang = THREE.MathUtils.clamp(tang + (e.clientY - regard.y) * 0.004, -0.15, 0.7); regard.x = e.clientX; regard.y = e.clientY; } };
    c.onpointerup = c.onpointercancel = (e) => { if (e.pointerId === stick.id) Object.assign(stick, { id: -1, dx: 0, dy: 0 }); if (e.pointerId === regard.id) regard.id = -1; };
    const taille = () => { const l = hote.clientWidth || innerWidth, h = hote.clientHeight || innerHeight; px.dimensionner(l, h, devicePixelRatio); cam.aspect = l / h; cam.fov = l > h ? 56 : 68; cam.updateProjectionMatrix(); };
    const ro = new ResizeObserver(taille); ro.observe(hote); taille();

    // Le vent, et trois notes quand il veut bien.
    let ac: AudioContext | undefined, boucleSon = 0;
    if (ctx.volume > 0) try {
      ac = new AudioContext(); const a = ac, b = a.createBuffer(1, a.sampleRate * 3, a.sampleRate), d = b.getChannelData(0); let s = 0; for (let i = 0; i < d.length; i++) { s = s * 0.97 + (Math.random() * 2 - 1) * 0.03; d[i] = s * 6; }
      const m = a.createGain(); m.gain.value = ctx.volume * 0.55; m.connect(a.destination); const n = a.createBufferSource(); n.buffer = b; n.loop = true; const q = a.createBiquadFilter(); q.type = 'bandpass'; q.frequency.value = 420; q.Q.value = 0.5; const g2 = a.createGain(); g2.gain.value = 0.22; const l = a.createOscillator(), lg = a.createGain(); l.frequency.value = 0.09; lg.gain.value = 190; l.connect(lg).connect(q.frequency); l.start(); n.connect(q).connect(g2).connect(m); n.start();
      boucleSon = window.setInterval(() => { if (pause || Math.random() < 0.35) return; const f = 293.66 * 2 ** ([0, 2, 4, 7, 9, 12][Math.floor(Math.random() * 6)] / 12); for (const [k, v] of [[1, 0.06], [1.5, 0.025]]) { const o = a.createOscillator(), e = a.createGain(), t = a.currentTime; o.type = 'triangle'; o.frequency.value = f * k; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(v, t + 0.5); e.gain.exponentialRampToValueAtTime(0.0005, t + 4); o.connect(e).connect(m); o.start(); o.stop(t + 4.1); } }, 1900);
    } catch { /* pas de son, la plaine reste */ }

    const but = new THREE.Vector3(), oeil = new THREE.Vector3();
    const pas = (dt: number) => {
      temps += dt; const T = (a: string, b: string) => Number(touches.has(a) || touches.has(b));
      const pad = navigator.getGamepads?.().find(Boolean), dz = (v = 0) => (Math.abs(v) > 0.18 ? v : 0); if (pad?.buttons[1]?.pressed) return ctx.quitter();
      let av = T('KeyW', 'ArrowUp') - T('KeyS', 'ArrowDown') * 0.4 + Math.max(stick.dy, -0.4) - dz(pad?.axes[1]), tr = T('KeyA', 'ArrowLeft') - T('KeyD', 'ArrowRight') - stick.dx - dz(pad?.axes[0]); if (auto) av = 0.55;
      if (pad) { lacet -= dz(pad.axes[2]) * dt * 2; if (av && auto && Math.abs(dz(pad.axes[1])) > 0) mettreAuto(false); }
      vit += (THREE.MathUtils.clamp(av, -0.4, 1) * 9.5 - vit) * Math.min(1, dt * 1.6); cap += THREE.MathUtils.clamp(tr, -1, 1) * dt * 1.3 + (auto ? Math.sin(temps * 0.11) * dt * 0.05 : 0);
      if (regard.id < 0 && Math.abs(vit) > 1) lacet *= Math.exp(-dt * 0.7);
      pos.x += Math.sin(cap) * vit * dt; pos.y += Math.cos(cap) * vit * dt; foulee += vit * dt * 1.15;
      const y = relief(pos.x, pos.y), al = Math.min(1, Math.abs(vit) / 9), re = ctx.mouvementReduit ? 0.25 : 1, bob = Math.abs(Math.sin(foulee)) * 0.16 * al * re;
      bete.position.set(pos.x, y + bob, pos.y); bete.rotation.set(-Math.atan2(relief(pos.x + Math.sin(cap), pos.y + Math.cos(cap)) - y, 1) * 0.8 + Math.sin(foulee * 2) * 0.03 * al, cap, 0, 'YXZ');
      pattes.forEach((p, i) => { p.rotation.x = Math.sin(foulee + [0, 0.7, Math.PI, Math.PI + 0.7][i]) * 0.75 * al; }); cou.rotation.x = Math.sin(foulee + 0.6) * 0.09 * al + Math.sin(temps * 0.5) * 0.03 + (al < 0.05 ? Math.max(0, Math.sin(temps * 0.23)) * 0.9 : 0); queue.rotation.x = 0.25 + al * 0.6; queue.rotation.z = Math.sin(temps * 1.7) * 0.2;
      const a = cap + lacet; cavalier.visible = !prem;
      if (prem) { oeil.set(pos.x - Math.sin(cap) * 0.05, y + 2.85 + bob, pos.y - Math.cos(cap) * 0.05); but.set(oeil.x + Math.sin(a), oeil.y - tang * 0.9 + 0.05, oeil.z + Math.cos(a)); }
      else { const D = 7.2; oeil.set(pos.x - Math.sin(a) * D * Math.cos(tang), 0, pos.y - Math.cos(a) * D * Math.cos(tang)); oeil.y = Math.max(y + 2.3 + Math.sin(tang) * D, relief(oeil.x, oeil.z) + 0.9); but.set(pos.x + Math.sin(a) * 2, y + 2.5, pos.y + Math.cos(a) * 2); }
      cam.position.lerp(oeil, prem ? 1 : Math.min(1, dt * 7)); cam.lookAt(but);
      u.uT.value = temps; u.uO.value.set(pos.x, y, pos.y); dome.position.copy(cam.position);
      for (const t of arbres.children) { const L = 200, w = (v: number, o: number) => ((((v - o + L / 2) % L) + L) % L) - L / 2 + o; const x = w(t.userData.x, pos.x), z = w(t.userData.z, pos.y); t.position.set(x, relief(x, z), z); t.visible = Math.hypot(x - pos.x, z - pos.y) > 5; }
      oiseaux.forEach((o) => { const i = o.userData.i, k = temps * 0.045 + 0.4; o.position.set(pos.x + Math.sin(k) * 60 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 1.8, y + 17 + Math.sin(temps * 0.4 + i) * 0.4, pos.y + Math.cos(k) * 60 - Math.ceil(i / 2) * 1.4); o.rotation.y = k + Math.PI / 2; o.userData.a.forEach((w: THREE.Object3D, j: number) => (w.rotation.z = (j ? 1 : -1) * Math.sin(temps * 5 + i) * 0.5)); });
      px.rendre(scene, cam);
    };
    oeil.set(pos.x - Math.sin(cap) * 8, 5, pos.y - Math.cos(cap) * 8); cam.position.copy(oeil);
    let av = performance.now(), raf = 0; const boucle = (n: number) => { if (fini) return; raf = requestAnimationFrame(boucle); const dt = Math.min(0.05, (n - av) / 1000); av = n; if (!pause) pas(dt); };
    raf = requestAnimationFrame(boucle);
    return {
      pause() { pause = true; void ac?.suspend(); }, reprise() { pause = false; av = performance.now(); void ac?.resume(); },
      demonter() { fini = true; cancelAnimationFrame(raf); clearTimeout(t0); clearInterval(boucleSon); void ac?.close(); ro.disconnect(); removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('blur', vide); scene.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); }); px.cible.dispose(); r.dispose(); r.forceContextLoss(); },
    };
  },
};
export default mode;
