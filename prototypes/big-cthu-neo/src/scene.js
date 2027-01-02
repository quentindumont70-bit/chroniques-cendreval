/* Big Cthu Néo · la créature. Canvas 2D : bras texturés posés sur une courbe, tête sculptée, yeux vivants.
   Aucun calcul quand la scène est cachée ; une seule image fixe en mouvement réduit. */
(function(root){'use strict';
// Les trois premiers bras sont grands et bas, sous le pouce. Les autres, toujours en nombre pair, montent de chaque côté.
const TRIO=[[.175,.75],[.5,.835],[.825,.75]],PETITS={0:[],2:[[.14,.26],[.86,.26]],4:[[.25,.105],[.75,.105],[.135,.40],[.865,.40]],6:[[.25,.105],[.75,.105],[.135,.315],[.865,.315],[.135,.525],[.865,.525]]};
const placer=n=>[...TRIO,...(PETITS[n-3]||PETITS[6])];
// Teintes : on change la couleur de la peau, pas le modelé ni le casque gris.
const TEINTES={prune:null,abysse:'#1f8fb8',braise:'#e0622a',spectre:'#7d6be0'};
function teindre(img,c){const k=document.createElement('canvas');k.width=img.width;k.height=img.height;const g=k.getContext('2d');g.drawImage(img,0,0);if(c){g.globalCompositeOperation='hue';g.fillStyle=c;g.fillRect(0,0,k.width,k.height);g.globalCompositeOperation='destination-in';g.drawImage(img,0,0)}return k}
const LUM={calme:.10,actif:.55,alerte:.95};
function creer(canvas,images,suivre=()=>{}){
 const ctx=canvas.getContext('2d');let W=0,H=0,D=1,n=0,noeuds=[],etats=[],lueur=[],elan=[],t0=0,dernier=0,raf=0,visible=true,actif=true,calme=false,maree=0,mareeVue=0;
 let doigt=null,regard=[0,0],cible=-1,cligne=0,prochainClin=2.5,impulsion=null,qualite=1,lent=0,images60=0,nuit=false,ouverture=0,cout=0;
 const peau={tete:images.tete,bras:images.bras},pos=[];let eclats=[];
 const ambre=(()=>{const c=document.createElement('canvas');c.width=images.brasLueur.width;c.height=images.brasLueur.height;const g=c.getContext('2d');g.drawImage(images.brasLueur,0,0);g.globalCompositeOperation='multiply';g.fillStyle='#ffb347';g.fillRect(0,0,c.width,c.height);return c})();
 // La lueur est rendue sur noir ; en mode additif, le noir n'ajoute rien.
 const poussieres=Array.from({length:26},(_,i)=>({x:(i*.618)%1,y:(i*.377)%1,r:.6+(i%4)*.45,v:.006+(i%5)*.003}));
 function mesurer(){const r=canvas.parentElement.getBoundingClientRect();if(!r.width||!r.height)return;W=r.width;H=r.height;D=Math.min(root.devicePixelRatio||1,2)*qualite;canvas.width=Math.round(W*D);canvas.height=Math.round(H*D);if(calme||!raf)dessiner(t0||1.3)}
 const tete=()=>{const h=Math.min(H*.51,W*.56);return{h,w:h*760/900,x:W*.5,y:H*.405}};
 const deplie=i=>calme?1:Math.max(0,Math.min(1,ouverture*1.7-(i%5)*.13));
 function definir(liste,m){n=liste.length;etats=liste;noeuds=placer(n);while(pos.length<n)pos.push({x:0,y:0,vx:0,vy:0});while(lueur.length<n){lueur.push(0);elan.push(0)}maree=m;if(calme){lueur=etats.map(e=>LUM[e]);mareeVue=maree}demander()}
 function courbe(i,t){const T=tete(),[fx,fy]=noeuds[i],nx=fx*W,ny=fy*H,s=nx<W*.5-1?-1:nx>W*.5+1?1:(i%2?1:-1),haut=fy<.35,grand=i<3,R=grand?(W>620?50:Math.min(39,W*.1)):(W>620?37:Math.min(28,W*.072));
  const rx=T.x+s*T.w*(haut?.20:.13)*(Math.abs(fx-.5)<.05?.2:1),ry=T.y+T.h*(haut?.12:grand?.24:.18);
  const v=calme?0:1,ex=nx+v*pos[i].x,ey=ny+v*pos[i].y;
  const a0=Math.atan2(ey-ry,ex-rx),dep=Math.hypot(ex-rx,ey-ry);
  const b=haut?[rx+s*T.w*.36,ry+T.h*.13]:[rx+Math.cos(a0)*dep*.35+s*10,ry+dep*.38];
  // Le bras arrive par le dessus ou le côté intérieur, puis s'enroule : le nom, sous l'orbe, reste dégagé.
  const sens=-s,g=Math.abs(fx-.5)<.05?Math.PI:fy<.2?-.12:fy<.45?-.7:fy<.6?-1.2:-1.9,ang=s<0?g:Math.PI-g,px=ex+Math.cos(ang)*R,py=ey+Math.sin(ang)*R;
  const tx=-Math.sin(ang)*-sens,ty=Math.cos(ang)*-sens,c=[px-tx*dep*.34,py-ty*dep*.34];const pts=[],N=30,M=24;
  for(let j=0;j<=N;j++){const u=j/N,q=1-u;let x=q*q*q*rx+3*q*q*u*b[0]+3*q*u*u*c[0]+u*u*u*px,y=q*q*q*ry+3*q*q*u*b[1]+3*q*u*u*c[1]+u*u*u*py;
   if(v){const A=Math.sin(u*Math.PI)*(3.2+W*.006)+elan[i]*Math.sin(u*Math.PI)*9,o=Math.sin(t*1.05+i*1.7-u*4.2)*A;x+=Math.cos(a0+1.57)*o;y+=Math.sin(a0+1.57)*o}pts.push([x,y])}
  const tour=4.4+(v?Math.sin(t*.7+i)*.18:0)+elan[i]*.7;for(let j=1;j<=M;j++){const u=j/M,a=ang-sens*u*tour,r=R*(1+.10*u)+(v?Math.sin(t*1.3+i+u*3)*.7*u:0);pts.push([ex+Math.cos(a)*r,ey+Math.sin(a)*r])}
  return{pts,s:sens}}
 function bras(i,t){const{pts,s}=courbe(i,t),T=tete(),e0=Math.max(17,T.w*.155)*(i<3?1.18:.94),e1=i<3?5:3.8,tour=deplie(i),tex=peau.bras,lum=etats[i]==='alerte'?ambre:images.brasLueur,h=tex.height,total=pts.length-1;let lg=0;const seg=[];
  for(let j=0;j<total;j++){const[a,b]=[pts[j],pts[j+1]],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy);seg.push([a[0],a[1],Math.atan2(dy,dx),l,lg]);lg+=l}
  // recouvrement selon la courbure, sinon le bord extérieur du virage s'ouvre
  for(let j=0;j<total;j++){const q=seg[Math.min(total-1,j+1)][2]-seg[j][2];seg[j].push(1+Math.min(6,Math.abs(Math.atan2(Math.sin(q),Math.cos(q)))*e0*.6))}
  const pas=tex.width/(e0*6.4);const pose=(img,j,al)=>{const[x,y,a,l,d,oo]=seg[j],o=al===undefined?oo:.2,u=j/total,w=e0+(e1-e0)*Math.pow(u,.72),cz=1+u*1.6;const sw=Math.min(tex.width-2,Math.max(2,(l+2*o)*pas*cz)),sx=(d*pas*1.25)%(tex.width-sw);if(al!==undefined)ctx.globalAlpha=al;const c=Math.cos(a)*D,z=Math.sin(a)*D;ctx.setTransform(c,z,-z*s,c*s,x*D,y*D);ctx.drawImage(img,sx,0,sw,h,-o,-w/2,l+2*o,w)};
  const fin=Math.ceil(total*tour);if(!fin)return;
  // ombre portée : détache le bras du fond
  ctx.setTransform(D,0,0,D,0,0);ctx.lineCap=ctx.lineJoin='round';ctx.strokeStyle='rgba(1,12,16,.20)';for(const k of[1.25,.8]){ctx.lineWidth=e0*k;ctx.beginPath();const lim=Math.min(fin,30);for(let j=0;j<=lim;j++)ctx.lineTo(pts[j][0]+3,pts[j][1]+e0*.32);ctx.stroke()}
  for(let j=0;j<fin;j++)pose(tex,j);
  ctx.globalCompositeOperation='lighter';const p=impulsion&&impulsion.i===i?(impulsion.retour?1.1-impulsion.p*1.2:impulsion.p*1.25):-1;
  for(let j=0;j<fin;j++){const u=j/total;let al=lueur[i]*(.35+.65*u)*(nuit?1.35:1);if(!calme&&etats[i]==='alerte')al*=.72+.28*Math.sin(t*2.4-u*5);if(p>=0)al+=Math.max(0,1-Math.abs(u-p)*6)*1.6;if(al>.03)pose(lum,j,Math.min(1,al))}
  ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'}
 function oeil(x,y,r,t){const ferme=(cligne>0?Math.abs(1-cligne*2):1)*(nuit&&!doigt?.66:1),o=Math.max(.06,ferme),dore=mareeVue>.995,cl=dore?'255,205,120':'150,255,225';ctx.save();ctx.translate(x,y);
  ctx.globalCompositeOperation='lighter';let g=ctx.createRadialGradient(0,0,0,0,0,r*2.5);g.addColorStop(0,'rgba('+cl+','+.42*o+')');g.addColorStop(1,'rgba('+cl+',0)');ctx.fillStyle=g;ctx.fillRect(-r*2.5,-r*2.5,r*5,r*5);ctx.globalCompositeOperation='source-over';
  ctx.scale(1,.70*o);ctx.beginPath();ctx.arc(0,0,r,0,6.3);ctx.clip();const lx=regard[0]*r*.34,ly=regard[1]*r*.30;g=ctx.createRadialGradient(lx,ly,r*.1,lx,ly,r*1.25);g.addColorStop(0,'rgb('+cl+')');g.addColorStop(.42,dore?'#e39a2e':'#2fae9a');g.addColorStop(.8,dore?'#5b3208':'#0b4246');g.addColorStop(1,'#031516');ctx.fillStyle=g;ctx.fillRect(-r,-r,2*r,2*r);
  ctx.fillStyle='#02100f';ctx.beginPath();ctx.roundRect(lx-r*.44,ly-r*.17,r*.88,r*.34,r*.16);ctx.fill();ctx.fillStyle='rgba(255,255,255,.85)';ctx.beginPath();ctx.arc(lx-r*.30,ly-r*.42,r*.13,0,6.3);ctx.fill();ctx.restore()}
 function dessiner(t){if(!W||!n)return;const T=tete();ctx.setTransform(D,0,0,D,0,0);ctx.clearRect(0,0,W,H);
  ctx.globalCompositeOperation='lighter';for(const p of poussieres){const y=((p.y-(calme?0:t)*p.v)%1+1)%1,x=p.x+(calme?0:Math.sin(t*.3+p.y*9)*.012);ctx.fillStyle='rgba(150,225,210,'+(.10+.16*Math.sin(p.x*40+t*.8)**2)+')';ctx.beginPath();ctx.arc(x*W,y*H,p.r,0,6.3);ctx.fill()}
  ctx.globalCompositeOperation='source-over';const souffle=calme?0:Math.sin(t*.9)*T.h*.008;
  // ordre : bras du haut, ombre, bras du bas, tête
  const ordre=[...Array(n).keys()].sort((a,b)=>noeuds[a][1]-noeuds[b][1]);for(const i of ordre)bras(i,t);
  ctx.setTransform(D,0,0,D,0,0);let g=ctx.createRadialGradient(T.x,T.y+T.h*.06,T.h*.12,T.x,T.y+T.h*.06,T.h*.47);g.addColorStop(0,'rgba(3,18,23,.88)');g.addColorStop(1,'rgba(3,18,23,0)');ctx.fillStyle=g;ctx.fillRect(T.x-T.h*.5,T.y-T.h*.45,T.h,T.h);
  const pen=calme?0:regard[0]*.018,ix=-T.w/2,iy=-T.h*.5;ctx.save();ctx.translate(T.x,T.y+souffle);ctx.rotate(pen);ctx.drawImage(peau.tete,ix,iy,T.w,T.h);
  ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.35+.65*mareeVue*(calme?1:.88+.12*Math.sin(t*1.6));ctx.drawImage(images.teteLueur,ix,iy,T.w,T.h);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
  oeil(ix+T.w*.388,iy+T.h*.503,T.w*.062,t);oeil(ix+T.w*.622,iy+T.h*.505,T.w*.062,t);ctx.restore();
  if(eclats.length){ctx.globalCompositeOperation='lighter';for(const e of eclats){const a=Math.min(1,e.vie*2);ctx.fillStyle='rgba('+e.c+','+a*.9+')';ctx.beginPath();ctx.arc(e.x,e.y,e.r*(.5+a*.5),0,6.3);ctx.fill()}ctx.globalCompositeOperation='source-over'}
  if(!calme)for(let i=0;i<n;i++)suivre(i,pos[i].x,pos[i].y,Math.max(0,Math.min(1,(deplie(i)-.45)*2.4)))}
 function image(ms){raf=0;if(!actif||!visible||document.hidden)return;const vif=doigt||impulsion||ouverture<1||eclats.length||elan.some(x=>x>.05);if(!vif&&ms-dernier<30){demander();return}
  const ecoule=dernier?(ms-dernier)/1000:.016,dt=Math.min(.06,ecoule||.016);
  // Garde-fou : si l'appareil peine, on baisse la définition avant la fluidité.
  if(dernier&&ms-dernier<400){if(ms-dernier>48)lent++;if(++images60>=60){if(lent>20&&qualite>.55){qualite*=.8;lent=images60=0;mesurer()}lent=images60=0}}
  dernier=ms;t0+=dt;if(ouverture<1)ouverture=Math.min(1,ouverture+Math.min(.25,ecoule)/.85);
  for(let i=0;i<n;i++){const o=pos[i],nx=noeuds[i][0]*W,ny=noeuds[i][1]*H;let cx=Math.sin(t0*.8+i*1.9)*2.2,cy=Math.sin(t0*1.05+i*1.3)*2.6;if(doigt){const a=doigt[0]-nx,b=doigt[1]-ny,d=Math.hypot(a,b)+1,k=Math.max(0,1-d/170)*Math.min(20,d*.55);cx+=a/d*k;cy+=b/d*k}o.vx+=((cx-o.x)*150-o.vx*15)*dt;o.vy+=((cy-o.y)*150-o.vy*15)*dt;o.x+=o.vx*dt;o.y+=o.vy*dt}
  if(eclats.length)eclats=eclats.filter(e=>{e.vie-=dt/e.d;e.x+=(e.vx+Math.sin(t0*3+e.r*9)*9)*dt;e.y+=e.vy*dt;return e.vie>0});for(let i=0;i<n;i++){const v=(LUM[etats[i]]??.1)+(cible===i?.6:0);lueur[i]+=(v-lueur[i])*Math.min(1,dt*7);elan[i]*=Math.pow(.02,dt)}mareeVue+=(maree-mareeVue)*Math.min(1,dt*2.2);
  let vx=0,vy=0;if(doigt){vx=(doigt[0]-W*.5)/(W*.4);vy=(doigt[1]-H*.45)/(H*.4)}else{const a=etats.indexOf('alerte'),k=Math.floor(t0/4)%3;if(a>=0&&k===1){vx=(noeuds[a][0]-.5)*2.2;vy=(noeuds[a][1]-.45)*2}else if(k===2){vx=Math.sin(Math.floor(t0/4)*2.4)*.6}}
  const q=Math.max(1,Math.hypot(vx,vy));regard[0]+=(vx/q-regard[0])*Math.min(1,dt*6);regard[1]+=(vy/q-regard[1])*Math.min(1,dt*6);
  prochainClin-=dt;if(prochainClin<0&&cligne<=0){cligne=1;prochainClin=(nuit?4:2.6)+Math.abs(Math.sin(t0*7))*4}if(cligne>0)cligne-=dt*5.5;
  if(impulsion){impulsion.p+=dt/.30;if(impulsion.p>=1){const f=impulsion.fin;impulsion=null;f&&f()}}
  const c0=performance.now();dessiner(t0);cout+=(performance.now()-c0-cout)*.1;demander()}
 function demander(){if(calme){dessiner(1.3);return}if(!raf&&actif&&visible)raf=requestAnimationFrame(image)}
 const io=new IntersectionObserver(e=>{visible=e[0].isIntersecting;dernier=0;if(visible)demander()});io.observe(canvas);const ro=new ResizeObserver(mesurer);ro.observe(canvas.parentElement);document.addEventListener('visibilitychange',()=>{dernier=0;if(!document.hidden)demander()});
 const nuee=(x,y,q,c,monte)=>{for(let i=0;i<q;i++){const a=i*2.4,f=.4+(i*.618)%1;eclats.push({x:x+Math.cos(a)*6,y:y+Math.sin(a)*6,vx:Math.cos(a)*(monte?W*.22:58)*f,vy:Math.sin(a)*(monte?40:58)*f-(monte?H*.30*f:18),r:1.3+(i%4)*.8,vie:1,d:monte?1.9:.75,c})}};
 return{definir,mesurer,placer,
  // Une action faite : éclat sur l'orbe, puis la lumière remonte le bras jusqu'à la tête.
  absorber(i){if(calme||i<0||!actif)return;elan[i]=1;nuee(noeuds[i][0]*W,noeuds[i][1]*H,12,'166,245,220');impulsion={i,p:0,retour:true};demander()},
  feter(){if(calme||!actif)return;nuee(W*.5,H*.42,54,'255,205,120',true);for(let j=0;j<n;j++)elan[j]=1;demander()},
  apparence(teinte,n0){nuit=n0;if(teinte!==peau.nom){peau.nom=teinte;const c=TEINTES[teinte];peau.tete=c?teindre(images.tete,c):images.tete;peau.bras=c?teindre(images.bras,c):images.bras}demander();return peau.tete},
  mouvement(c){if(c!==calme&&!c)for(let i=0;i<n;i++)elan[i]=.4;calme=c;if(c){for(let i=0;i<n;i++)suivre(i,0,0,1);eclats=[];impulsion=null;cancelAnimationFrame(raf);raf=0;lueur=etats.map(e=>LUM[e]);mareeVue=maree;regard=[0,0];cligne=0}demander()},
  activer(a){actif=a;dernier=0;if(a)demander()},
  viser(p,i=-1){doigt=p;cible=i;demander()},
  reagir(i){if(i>=0)elan[i]=1;else for(let j=0;j<n;j++)elan[j]=.6;cligne=cligne>0?cligne:1;demander()},
  // Lumière qui court de la tête vers l'orbe, puis suite(). Immédiat en mouvement réduit.
  lancer(i,suite){if(calme||!visible||!actif||document.hidden){suite();return}elan[i]=1;let ok=false;const f=()=>{if(!ok){ok=true;suite()}};impulsion={i,p:0,fin:f};setTimeout(f,420);demander()},
  etat:()=>({calme,actif,visible,qualite,n,cout:+cout.toFixed(2),ouverture})}}
root.Scene={creer,placer,TEINTES};
})(globalThis);
