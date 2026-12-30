/* Big Cthu Néo · la créature. Canvas 2D : bras texturés posés sur une courbe, tête sculptée, yeux vivants.
   Aucun calcul quand la scène est cachée ; une seule image fixe en mouvement réduit. */
(function(root){'use strict';
// Places des bras (fraction de la scène). Ordre de lecture : haut gauche puis sens horaire.
const PLACES={8:[[.21,.12],[.79,.12],[.885,.385],[.885,.665],[.70,.885],[.30,.885],[.115,.665],[.115,.385]],
 7:[[.21,.12],[.79,.12],[.885,.41],[.80,.76],[.5,.93],[.20,.76],[.115,.41]],6:[[.2,.16],[.8,.16],[.885,.52],[.70,.88],[.30,.88],[.115,.52]],
 5:[[.17,.24],[.83,.24],[.83,.72],[.5,.93],[.17,.72]],4:[[.16,.24],[.84,.24],[.84,.72],[.16,.72]],3:[[.15,.3],[.85,.3],[.5,.92]]};
const LUM={calme:.10,actif:.55,alerte:.95};
function creer(canvas,images){
 const ctx=canvas.getContext('2d');let W=0,H=0,D=1,n=0,noeuds=[],etats=[],lueur=[],elan=[],t0=0,dernier=0,raf=0,visible=true,actif=true,calme=false,maree=0,mareeVue=0;
 let doigt=null,regard=[0,0],cible=-1,cligne=0,prochainClin=2.5,impulsion=null,qualite=1,lent=0,images60=0;
 const ambre=(()=>{const c=document.createElement('canvas');c.width=images.brasLueur.width;c.height=images.brasLueur.height;const g=c.getContext('2d');g.drawImage(images.brasLueur,0,0);g.globalCompositeOperation='multiply';g.fillStyle='#ffb347';g.fillRect(0,0,c.width,c.height);return c})();
 // La lueur est rendue sur noir ; en mode additif, le noir n'ajoute rien.
 const poussieres=Array.from({length:26},(_,i)=>({x:(i*.618)%1,y:(i*.377)%1,r:.6+(i%4)*.45,v:.006+(i%5)*.003}));
 function mesurer(){const r=canvas.parentElement.getBoundingClientRect();if(!r.width||!r.height)return;W=r.width;H=r.height;D=Math.min(root.devicePixelRatio||1,2)*qualite;canvas.width=Math.round(W*D);canvas.height=Math.round(H*D);if(calme||!raf)dessiner(t0||1.3)}
 const tete=()=>{const h=Math.min(H*.60,W*.60);return{h,w:h*760/900,x:W*.5,y:H*.475}};
 function definir(liste,m){n=liste.length;etats=liste;noeuds=PLACES[n]||PLACES[8];while(lueur.length<n){lueur.push(0);elan.push(0)}maree=m;if(calme){lueur=etats.map(e=>LUM[e]);mareeVue=maree}demander()}
 function courbe(i,t){const T=tete(),[fx,fy]=noeuds[i],nx=fx*W,ny=fy*H,s=nx<W*.5-1?-1:nx>W*.5+1?1:(i%2?1:-1),haut=fy<.45,R=W>620?39:Math.min(31,W*.078);
  const rx=T.x+s*T.w*(haut?.20:.13)*(Math.abs(fx-.5)<.05?.2:1),ry=T.y+T.h*(haut?.12:.20);
  let ex=nx,ey=ny;const v=calme?0:1;if(doigt&&v){const d=Math.hypot(doigt[0]-nx,doigt[1]-ny),k=Math.max(0,1-d/140)*7;ex+=(doigt[0]-nx)/(d+1)*k;ey+=(doigt[1]-ny)/(d+1)*k}
  const a0=Math.atan2(ey-ry,ex-rx),dep=Math.hypot(ex-rx,ey-ry);
  const b=haut?[rx+s*T.w*.36,ry+T.h*.13]:[rx+Math.cos(a0)*dep*.35+s*10,ry+dep*.38];
  // Le bras arrive par le dessus ou le côté intérieur, puis s'enroule : le nom, sous l'orbe, reste dégagé.
  const sens=-s,g=fy<.2?-.12:fy<.5?-.7:fy<.8?-1.35:-1.95,ang=s<0?g:Math.PI-g,px=ex+Math.cos(ang)*R,py=ey+Math.sin(ang)*R;
  const tx=-Math.sin(ang)*-sens,ty=Math.cos(ang)*-sens,c=[px-tx*dep*.34,py-ty*dep*.34];const pts=[],N=30,M=24;
  for(let j=0;j<=N;j++){const u=j/N,q=1-u;let x=q*q*q*rx+3*q*q*u*b[0]+3*q*u*u*c[0]+u*u*u*px,y=q*q*q*ry+3*q*q*u*b[1]+3*q*u*u*c[1]+u*u*u*py;
   if(v){const A=Math.sin(u*Math.PI)*(3.2+W*.006)+elan[i]*Math.sin(u*Math.PI)*9,o=Math.sin(t*1.05+i*1.7-u*4.2)*A;x+=Math.cos(a0+1.57)*o;y+=Math.sin(a0+1.57)*o}pts.push([x,y])}
  const tour=4.4+(v?Math.sin(t*.7+i)*.18:0)+elan[i]*.7;for(let j=1;j<=M;j++){const u=j/M,a=ang-sens*u*tour,r=R*(1+.10*u)+(v?Math.sin(t*1.3+i+u*3)*.7*u:0);pts.push([ex+Math.cos(a)*r,ey+Math.sin(a)*r])}
  return{pts,s:sens}}
 function bras(i,t){const{pts,s}=courbe(i,t),T=tete(),e0=Math.max(17,T.w*.155),e1=4.2,tex=images.bras,lum=etats[i]==='alerte'?ambre:images.brasLueur,h=tex.height,total=pts.length-1;let lg=0;const seg=[];
  for(let j=0;j<total;j++){const[a,b]=[pts[j],pts[j+1]],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy);seg.push([a[0],a[1],Math.atan2(dy,dx),l,lg]);lg+=l}
  // recouvrement selon la courbure, sinon le bord extérieur du virage s'ouvre
  for(let j=0;j<total;j++){const q=seg[Math.min(total-1,j+1)][2]-seg[j][2];seg[j].push(1+Math.min(6,Math.abs(Math.atan2(Math.sin(q),Math.cos(q)))*e0*.6))}
  const pas=tex.width/(e0*6.4);const pose=(img,j,al)=>{const[x,y,a,l,d,oo]=seg[j],o=al===undefined?oo:.2,u=j/total,w=e0+(e1-e0)*Math.pow(u,.72),cz=1+u*1.6;const sw=Math.min(tex.width-2,Math.max(2,(l+2*o)*pas*cz)),sx=(d*pas*1.25)%(tex.width-sw);if(al!==undefined)ctx.globalAlpha=al;const c=Math.cos(a)*D,z=Math.sin(a)*D;ctx.setTransform(c,z,-z*s,c*s,x*D,y*D);ctx.drawImage(img,sx,0,sw,h,-o,-w/2,l+2*o,w)};
  for(let j=0;j<total;j++)pose(tex,j);
  ctx.globalCompositeOperation='lighter';const p=impulsion&&impulsion.i===i?impulsion.p*1.25:-1;
  for(let j=0;j<total;j++){const u=j/total;let al=lueur[i]*(.35+.65*u);if(!calme&&etats[i]==='alerte')al*=.72+.28*Math.sin(t*2.4-u*5);if(p>=0)al+=Math.max(0,1-Math.abs(u-p)*6)*1.6;if(al>.03)pose(lum,j,Math.min(1,al))}
  ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'}
 function oeil(x,y,r,t){const ferme=cligne>0?Math.abs(1-cligne*2):1,o=Math.max(.06,ferme),dore=mareeVue>.995,cl=dore?'255,205,120':'150,255,225';ctx.save();ctx.translate(x,y);
  ctx.globalCompositeOperation='lighter';let g=ctx.createRadialGradient(0,0,0,0,0,r*2.5);g.addColorStop(0,'rgba('+cl+','+.42*o+')');g.addColorStop(1,'rgba('+cl+',0)');ctx.fillStyle=g;ctx.fillRect(-r*2.5,-r*2.5,r*5,r*5);ctx.globalCompositeOperation='source-over';
  ctx.scale(1,.70*o);ctx.beginPath();ctx.arc(0,0,r,0,6.3);ctx.clip();const lx=regard[0]*r*.34,ly=regard[1]*r*.30;g=ctx.createRadialGradient(lx,ly,r*.1,lx,ly,r*1.25);g.addColorStop(0,'rgb('+cl+')');g.addColorStop(.42,dore?'#e39a2e':'#2fae9a');g.addColorStop(.8,dore?'#5b3208':'#0b4246');g.addColorStop(1,'#031516');ctx.fillStyle=g;ctx.fillRect(-r,-r,2*r,2*r);
  ctx.fillStyle='#02100f';ctx.beginPath();ctx.roundRect(lx-r*.44,ly-r*.17,r*.88,r*.34,r*.16);ctx.fill();ctx.fillStyle='rgba(255,255,255,.85)';ctx.beginPath();ctx.arc(lx-r*.30,ly-r*.42,r*.13,0,6.3);ctx.fill();ctx.restore()}
 function dessiner(t){if(!W||!n)return;const T=tete();ctx.setTransform(D,0,0,D,0,0);ctx.clearRect(0,0,W,H);
  ctx.globalCompositeOperation='lighter';for(const p of poussieres){const y=((p.y-(calme?0:t)*p.v)%1+1)%1,x=p.x+(calme?0:Math.sin(t*.3+p.y*9)*.012);ctx.fillStyle='rgba(150,225,210,'+(.10+.16*Math.sin(p.x*40+t*.8)**2)+')';ctx.beginPath();ctx.arc(x*W,y*H,p.r,0,6.3);ctx.fill()}
  ctx.globalCompositeOperation='source-over';const souffle=calme?0:Math.sin(t*.9)*T.h*.008;
  // ordre : bras du haut, ombre, bras du bas, tête
  const ordre=[...Array(n).keys()].sort((a,b)=>noeuds[a][1]-noeuds[b][1]);for(const i of ordre)bras(i,t);
  ctx.setTransform(D,0,0,D,0,0);let g=ctx.createRadialGradient(T.x,T.y+T.h*.06,T.h*.12,T.x,T.y+T.h*.06,T.h*.47);g.addColorStop(0,'rgba(3,18,23,.88)');g.addColorStop(1,'rgba(3,18,23,0)');ctx.fillStyle=g;ctx.fillRect(T.x-T.h*.5,T.y-T.h*.45,T.h,T.h);
  const pen=calme?0:regard[0]*.018,ix=-T.w/2,iy=-T.h*.5;ctx.save();ctx.translate(T.x,T.y+souffle);ctx.rotate(pen);ctx.drawImage(images.tete,ix,iy,T.w,T.h);
  ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.35+.65*mareeVue*(calme?1:.88+.12*Math.sin(t*1.6));ctx.drawImage(images.teteLueur,ix,iy,T.w,T.h);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
  oeil(ix+T.w*.388,iy+T.h*.503,T.w*.062,t);oeil(ix+T.w*.622,iy+T.h*.505,T.w*.062,t);ctx.restore()}
 function image(ms){raf=0;if(!actif||!visible||document.hidden)return;const vif=doigt||impulsion||elan.some(x=>x>.05);if(!vif&&ms-dernier<30){demander();return}
  const dt=Math.min(.06,(ms-dernier)/1000||.016);
  // Garde-fou : si l'appareil peine, on baisse la définition avant la fluidité.
  if(dernier&&ms-dernier<400){if(ms-dernier>48)lent++;if(++images60>=60){if(lent>20&&qualite>.55){qualite*=.8;lent=images60=0;mesurer()}lent=images60=0}}
  dernier=ms;t0+=dt;for(let i=0;i<n;i++){const v=(LUM[etats[i]]??.1)+(cible===i?.6:0);lueur[i]+=(v-lueur[i])*Math.min(1,dt*7);elan[i]*=Math.pow(.02,dt)}mareeVue+=(maree-mareeVue)*Math.min(1,dt*2.2);
  let vx=0,vy=0;if(doigt){vx=(doigt[0]-W*.5)/(W*.4);vy=(doigt[1]-H*.45)/(H*.4)}else{const a=etats.indexOf('alerte'),k=Math.floor(t0/4)%3;if(a>=0&&k===1){vx=(noeuds[a][0]-.5)*2.2;vy=(noeuds[a][1]-.45)*2}else if(k===2){vx=Math.sin(Math.floor(t0/4)*2.4)*.6}}
  const q=Math.max(1,Math.hypot(vx,vy));regard[0]+=(vx/q-regard[0])*Math.min(1,dt*6);regard[1]+=(vy/q-regard[1])*Math.min(1,dt*6);
  prochainClin-=dt;if(prochainClin<0&&cligne<=0){cligne=1;prochainClin=2.6+Math.abs(Math.sin(t0*7))*4}if(cligne>0)cligne-=dt*5.5;
  if(impulsion){impulsion.p+=dt/.30;if(impulsion.p>=1){const f=impulsion.fin;impulsion=null;f&&f()}}
  dessiner(t0);demander()}
 function demander(){if(calme){dessiner(1.3);return}if(!raf&&actif&&visible)raf=requestAnimationFrame(image)}
 const io=new IntersectionObserver(e=>{visible=e[0].isIntersecting;dernier=0;if(visible)demander()});io.observe(canvas);const ro=new ResizeObserver(mesurer);ro.observe(canvas.parentElement);document.addEventListener('visibilitychange',()=>{dernier=0;if(!document.hidden)demander()});
 return{definir,mesurer,places:k=>PLACES[k],
  mouvement(c){calme=c;if(c){cancelAnimationFrame(raf);raf=0;lueur=etats.map(e=>LUM[e]);mareeVue=maree;regard=[0,0];cligne=0}demander()},
  activer(a){actif=a;dernier=0;if(a)demander()},
  viser(p,i=-1){doigt=p;cible=i;demander()},
  reagir(i){if(i>=0)elan[i]=1;else for(let j=0;j<n;j++)elan[j]=.6;cligne=cligne>0?cligne:1;demander()},
  // Lumière qui court de la tête vers l'orbe, puis suite(). Immédiat en mouvement réduit.
  lancer(i,suite){if(calme||!visible||!actif||document.hidden){suite();return}elan[i]=1;let ok=false;const f=()=>{if(!ok){ok=true;suite()}};impulsion={i,p:0,fin:f};setTimeout(f,420);demander()},
  etat:()=>({calme,actif,visible,qualite,n})}}
root.Scene={creer,PLACES};
})(globalThis);
