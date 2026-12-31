// Décors pixel originaux : sept lieux, un accueil et l'atlas. Peints au chargement, sans fichier image.
import {Toile,mix,clair,sombre,hasard} from './pixel.js';
const caches=new Map();
const AMB={
 accueil:{ciel:['#1b1445','#5a2a6e','#c2476a','#ff8f5a','#ffd689'],astre:[.66,.42,26,'#fff0b0'],mont:['#7a3f7a','#4d2f6b'],sol:['#2f6b52','#1c4744','#10283a'],bord:'#0b1830'},
 route:{ciel:['#1f4b8f','#3f86c4','#8fd0e0','#ffe9b8'],astre:[.78,.28,15,'#fff6cf'],mont:['#6f9fc4','#4a7a9c'],sol:['#8fbf4f','#4f8f45','#24553f'],bord:'#123040'},
 bois:{ciel:['#0a1c33','#12404a','#2a7560','#8fcf7a'],astre:[.3,.3,13,'#e9ffcf'],mont:['#1f5c56','#174a4b'],sol:['#3f8a4a','#1f5c43','#103838'],bord:'#071c26'},
 ruines:{ciel:['#151238','#33276a','#6a4796','#d98aa8'],astre:[.7,.27,19,'#f4ecff'],mont:['#4b3d80','#362d66'],sol:['#6a6a8f','#434a72','#232a50'],bord:'#0f1230'},
 bazar:{ciel:['#1a0f38','#4a1f56','#a83f4f','#f29a4a'],astre:[.2,.3,14,'#ffd98a'],mont:['#7a3553','#542748'],sol:['#c98a4a','#8f5438','#4a2a38'],bord:'#1c1028'},
 forge:{ciel:['#1b1420','#4a2430','#99422f','#f08a3a'],astre:[.82,.22,12,'#ffcf7a'],mont:['#5a3038','#3d2430'],sol:['#6f5548','#46363a','#241c28'],bord:'#120d18'},
 ile:{ciel:['#0c1f4f','#1f5a99','#4fb5c4','#ffd9a0'],astre:[.22,.36,17,'#fff0c0'],mont:['#2f8f96','#22707f'],sol:['#e0c07a','#4fa05a','#1f5f58'],bord:'#0a2a3f'},
 fleches:{ciel:['#1f1a55','#5550a8','#a79fe0','#ffe3ee'],astre:[.75,.24,16,'#ffffff'],mont:['#8f8fd0','#6f6fb5'],sol:['#c4b8e6','#8a80bf','#4a4488'],bord:'#1a1845'}
};
const sapin=(t,x,y,h,c)=>{for(let k=0;k<4;k++){const yy=y-h+h*.2*k,l=h*(.13+.075*k);t.poly([x,yy,x+l,yy+h*.34,x-l,yy+h*.34],k%2?c:clair(c,.12))}t.rect(x-1,y-2,2,3,'#3d2a2c')};
const chene=(t,x,y,h,c)=>{t.rect(x-h*.06,y-h*.5,Math.max(2,h*.12),h*.5,'#4b3030');for(const[a,b,r]of[[-.18,-.6,.2],[.18,-.6,.2],[0,-.8,.23],[0,-.55,.2]]){t.ell(x+a*h,y+b*h,r*h,r*h*.85,c);t.ell(x+a*h-1,y+b*h-r*h*.3,r*h*.6,r*h*.4,clair(c,.2))}};
const totem=(t,x,y,c,h=26)=>{t.piece(a=>{a.rect(x-4,y-h,9,h,'#8a6a4a');a.rect(x-7,y-3,15,4,'#6b5a5a')});t.rect(x-2,y-h+5,5,3,c);t.rect(x-2,y-h+13,5,3,c);t.piece(a=>a.poly([x,y-h-9,x+5,y-h-2,x,y-h+3,x-4,y-h-2],c));t.lueur(x,y-h-2,17,c,.7)};
const tente=(t,x,y,l,h,a,b)=>{t.piece(q=>q.poly([x,y,x+l*.12,y-h*.55,x+l/2,y-h,x+l*.88,y-h*.55,x+l,y],a));for(let i=1;i<5;i+=2)t.poly([x+l*i/5,y,x+l*(.12+.76*i/5),y-h*.55,x+l/2,y-h,x+l*(.12+.76*(i+1)/5),y-h*.55,x+l*(i+1)/5,y],b);t.poly([x+l*.42,y,x+l/2,y-h*.42,x+l*.58,y],'#1c1028');t.lueur(x+l/2,y-3,h*.45,'#ffc45c',.9)};
const REPERES={
 route(t,g,h){t.poly([240,h,330,h,300,205,322,186,296,170,286,186,268,206],'#e3bf7d');t.poly([255,h,275,h,284,206,290,186,284,186,262,206],'#f6dda0');
  t.piece(a=>{a.rect(300,132,30,40,'#8f7f78');a.rect(296,126,38,8,'#a5958a')});for(let x=296;x<334;x+=8)t.piece(a=>a.rect(x,121,5,6,'#a5958a'));t.rect(311,154,8,18,'#2a1c28');t.rect(312,140,5,7,'#ffcf5c');t.piece(a=>a.poly([316,121,316,103,330,107,317,112],'#e5483a'));
  for(let x=336;x<430;x+=9)t.piece(a=>a.poly([x,184+(x%3),x,166,x+4,160,x+8,166,x+8,184+(x%3)],'#8a5a3a'));totem(t,372,186,'#ff5a45',30);for(const[x,y,s]of[[60,196,48],[96,190,34],[180,186,30],[446,198,54]])chene(t,x,y,s,'#4f9a45')},
 bois(t,g){for(const[x,y,h]of[[30,206,150],[88,196,118],[150,190,96],[330,188,98],[392,200,132],[452,210,160]])t.piece(a=>{a.rect(x-h*.05,y-h,h*.1,h,'#3b2c3a');a.ell(x,y-h,h*.34,h*.3,'#1f6b4c');a.ell(x-h*.12,y-h*1.08,h*.18,h*.14,'#3f9a55')});
  t.lueur(240,190,70,'#ffb04a',.95);t.piece(a=>a.poly([232,196,240,176,244,186,248,180,250,196],'#ff9a3c'));t.poly([238,196,241,186,245,196],'#fff0a0');t.rect(228,196,26,3,'#5a3a30');totem(t,282,198,'#62c8ff',28);for(const[x,y]of[[70,150],[120,170],[360,160],[420,150],[180,150]]){t.rect(x,y,2,2,'#ffe27a');t.rect(x+5,y,2,2,'#ffe27a')}},
 ruines(t){const p=(x,y,h,l=12)=>{t.piece(a=>{a.rect(x,y-h,l,h,'#8f8fb5');a.rect(x-3,y-4,l+6,4,'#a6a6c8')});t.rect(x+3,y-h+4,1,h-10,'#5d5d8a')};p(150,196,92,14);p(214,196,92,14);t.piece(a=>{a.poly([146,104,150,84,172,66,196,62,206,66,200,74,178,80,166,94,164,106],'#a6a6c8')});t.piece(a=>a.poly([210,106,214,92,222,90,232,98,232,106],'#a6a6c8'));p(292,200,54);p(338,206,76,14);t.piece(a=>a.rect(330,126,32,7,'#a6a6c8'));p(96,202,34);t.piece(a=>a.poly([250,206,254,196,268,194,276,206],'#7d7da6'));totem(t,190,200,'#ff5a45',30);t.lueur(182,130,50,'#8fe6ff',.35)},
 bazar(t){tente(t,60,200,92,66,'#c8433c','#f2dca8');tente(t,300,196,110,80,'#3f6fae','#f0c65a');tente(t,190,186,74,50,'#7a4a9c','#f0a04a');t.ligne(150,130,300,122,'#2a1830');for(let i=0;i<7;i++){const x=158+i*21,y=133-Math.abs(3-i)*0+i%2*3;t.rect(x,y,5,6,['#ffcf5c','#ff7a5a','#8fe6ff'][i%3]);t.lueur(x+2,y+3,12,'#ffcf5c',.7)}
  t.piece(a=>{a.poly([218,206,214,190,222,182,262,182,270,190,266,206],'#f0e2c0');a.rect(212,204,60,6,'#8a5a3a')});for(const x of[224,258]){t.piece(a=>a.ell(x,212,8,8,'#6d4230'));t.ell(x,212,3,3,'#e0b062')}},
 forge(t){const c=(x,l,h)=>{t.piece(a=>{a.rect(x,200-h,l,h,'#5d4a52');a.rect(x-3,200-h,l+6,6,'#7d646a')});for(let i=0;i<5;i++)t.ell(x+l/2+i*9,200-h-9-i*11,7+i*3,5+i*2,mix('#6a5058','#e08a5a',i*.1));t.lueur(x+l/2,200-h,18,'#ff8a3a',.9)};c(120,20,88);c(164,16,64);c(322,24,106);t.piece(a=>{a.rect(96,146,120,56,'#4b3a44');a.poly([90,148,112,126,134,146,156,126,178,146,200,126,222,148],'#6d5058')});t.piece(a=>a.rect(286,154,96,48,'#4b3a44'));for(const[x,y]of[[108,160],[132,160],[180,160],[300,168],[326,168],[352,168]]){t.rect(x,y,13,13,'#ff9a3c');t.rect(x+6,y,1,13,'#4b2a2a');t.rect(x,y+6,13,1,'#4b2a2a');t.lueur(x+6,y+6,18,'#ff8a3a',.7)}
  for(const[x,y,r]of[[250,176,26],[272,140,15]]){t.piece(a=>{a.ell(x,y,r,r,'#c98a45');for(let i=0;i<10;i++){const u=i*Math.PI/5;a.rect(x+Math.cos(u)*r-3,y+Math.sin(u)*r-3,7,7,'#c98a45')}});t.ell(x,y,r*.5,r*.5,'#5a3528');t.ell(x,y,r*.2,r*.2,'#ffcf5c')}t.poly([230,205,252,205,300,270,190,270],'#ff7a2c');t.poly([238,205,246,205,268,270,226,270],'#ffd66a')},
 ile(t,g,h){t.degrade(168,h,['#2a8fa8','#1a5f86','#123a63']);for(let i=0;i<60;i++)t.rect(g(480),172+g(90),6+g(16),1,'#a8f0e6');t.piece(a=>a.poly([96,214,130,190,200,178,300,180,370,196,398,216,330,232,170,232],'#e6c684'));t.poly([130,196,204,182,300,184,356,198,300,212,170,212],'#5aa85a');
  for(const[x,y,s]of[[136,202,1],[342,204,-1],[312,192,1]]){t.piece(a=>{for(let i=0;i<48;i++)a.rect(x+Math.round(Math.sin(i/26)*10*s),y-i,4,1,'#8a5a3a')});const a=x+10*s,b=y-48;for(const[u,v]of[[-24,2],[-16,-10],[16,-10],[24,2],[2,-14],[14,12],[-14,12]])t.piece(q=>q.poly([a,b,a+u*.6,b+v-6,a+u,b+v+4,a+u*.5,b+v],'#3f9a4f'))}
  t.piece(a=>a.rect(202,146,58,46,'#a8432f'));t.piece(a=>a.ell(231,146,30,10,'#f6e3b8'));t.ell(231,146,14,4,'#e0573a');for(let x=206;x<258;x+=12){t.ligne(x,154,x+6,186,'#ffcf5c');t.ligne(x+12,154,x+6,186,'#ffcf5c')}for(const x of[182,280]){t.rect(x,164,3,30,'#5a3a30');t.piece(a=>a.poly([x-3,164,x+1,150,x+6,164],'#ff9a3c'));t.lueur(x+1,158,28,'#ffb04a',.8)}},
 fleches(t){const f=(x,l,h,c)=>{t.piece(a=>{a.poly([x,216,x+l*.18,216-h*.72,x+l/2,216-h,x+l*.82,216-h*.72,x+l,216],c)});t.poly([x+l*.5,216,x+l*.5,218-h,x+l*.76,216-h*.7,x+l*.9,216],sombre(c,.22));for(let y=216-h*.6;y<206;y+=20)t.rect(x+l*.34,y,3,8,'#fff2b8');t.rect(x+l/2-1,216-h-12,2,14,'#f4e8ff');t.piece(a=>a.poly([x+l/2+1,216-h-12,x+l/2+18,216-h-8,x+l/2+1,216-h-3],'#d9679a'))};f(80,40,104,'#b9b2e4');f(340,46,120,'#b9b2e4');f(134,54,150,'#d8d2f4');f(276,56,142,'#d8d2f4');f(196,72,186,'#f0ebff');for(const[a,b,c,d]of[[166,96,226,60],[238,60,300,102]])for(let i=0;i<=30;i++)t.rect(a+(c-a)*i/30,b+(d-b)*i/30+Math.sin(i/30*Math.PI)*14,3,2,i%4<2?'#d9679a':'#f7c2da');
  for(const[x,y,l]of[[20,206,90],[150,218,130],[330,210,120]]){t.ell(x+l/2,y,l/2,7,'#f3edff');t.ell(x+l*.3,y-5,l*.22,6,'#ffffff')}},
 accueil(t,g,h){t.piece(a=>{a.poly([286,190,300,150,322,132,392,132,412,152,424,190],'#5a4a70')});const T=(x,y,l,b,c='#b98a96')=>{t.piece(a=>{a.rect(x,y,l,b,c);a.rect(x-2,y,l+4,5,clair(c,.15))});t.piece(a=>a.poly([x-4,y,x+l/2,y-l*1.25,x+l+4,y],'#8f3550'));t.rect(x+l/2-1,y+9,3,6,'#ffd66a')};T(312,104,14,36);T(388,108,14,34);T(334,86,16,52);T(364,92,16,46);t.piece(a=>{a.rect(322,118,72,26,'#a67a8c')});for(let x=322;x<394;x+=8)t.piece(a=>a.rect(x,113,5,6,'#a67a8c'));T(348,66,18,60,'#c99aa0');t.rect(351,130,12,14,'#2a1830');t.lueur(357,134,24,'#ffb04a',.9);
  t.poly([350,144,364,144,370,166,352,184,378,206,352,h,250,h,310,212,322,186,342,166],'#d99a72');t.poly([354,146,360,146,362,166,344,184,362,206,322,h,290,h,336,208,334,186,350,166],'#f2c08a')}
};
export function decor(nom){
 if(caches.has(nom))return caches.get(nom);
 const A=AMB[nom],w=480,h=270,t=new Toile(w,h),g=hasard(nom.length*7919+nom.charCodeAt(0)),hz=164;
 t.degrade(0,hz+20,A.ciel);
 if(nom!=='route'&&nom!=='ile')for(let i=0;i<60;i++)t.px(g(w),g(70),'#fff4d0');
 const[ax,ay,ar,ac]=A.astre;t.lueur(ax*w,ay*hz,ar*4,ac,.75);t.ell(ax*w,ay*hz,ar,ar,ac);
 if(nom==='ruines'||nom==='bois'){t.ell(ax*w-5,ay*hz-3,4,3,sombre(ac,.12));t.ell(ax*w+6,ay*hz+5,3,2,sombre(ac,.12))}
 for(let i=0;i<9;i++){const x=g(w),y=18+g(74),l=18+g(46);for(let k=0;k<4;k++)t.rect(x-l/2+k*l*.09,y-k*2,l*(1-k*.2),2,mix(A.ciel[A.ciel.length-1],A.ciel[1],.35+k*-.08))}
 A.mont.forEach((c,k)=>{let y=hz-34+k*22;const pts=[];for(let x=-20;x<=w+40;x+=22){pts.push(x,y-g(k?26:52)*(x/22%2?1:.35))}
  t.poly([...pts,w+40,h,-20,h],c);if(!k)for(let i=2;i<pts.length-2;i+=2)if(pts[i+1]<pts[i-1]&&pts[i+1]<pts[i+3]){const x=pts[i],yy=pts[i+1];t.poly([x,yy,x+8,yy+13,x+2,yy+10,x-3,yy+15,x-8,yy+13],clair(c,.55))}});
 if(nom!=='ile')A.sol.forEach((c,k)=>{const base=hz+[14,38,72][k],a=g(9),b=.012+g(.012);for(let x=0;x<w;x++){const y=base+Math.sin(x*b+a)*7+Math.sin(x*.05+a*2)*2;t.rect(x,y,1,h-y,c);t.px(x,y,clair(c,.3));if(g()<.5)t.px(x,y+3+g(28),clair(c,.14));if(g()<.4)t.px(x,y+3+g(30),sombre(c,.2))}});
 if(['accueil','route','bois'].includes(nom))for(let i=0;i<26;i++){const x=g(w);if(x>250&&x<430&&nom!=='bois')continue;sapin(t,x,hz+18+g(16),22+g(20),A.sol[1])}
 REPERES[nom](t,g,h);
 // Premier plan sombre : il cadre la scène et porte le texte.
 if(nom!=='ile')for(let i=0;i<46;i++){const x=i*11-8+g(8),c=(Math.abs(x-w/2)/w*2)**2;if(['accueil','bois','route'].includes(nom)&&c>.35)sapin(t,x,h+6,34+c*66+g(14),A.bord);else t.poly([x,h-3-c*10-g(6),x+9,h,x-9,h],A.bord)}
 for(let y=h-5;y<h;y++)t.rect(0,y,w,1,A.bord);
 const u=t.canvas().toDataURL();caches.set(nom,u);return u
}
// Relief lisse et déterministe pour l'atlas.
function bruit(graine){const g=hasard(graine),n=Array.from({length:4096},()=>g());const v=(x,y)=>n[((y&63)<<6)+(x&63)];
 return(x,y)=>{const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j,s=a*a*(3-2*a),r=b*b*(3-2*b);return(v(i,j)*(1-s)+v(i+1,j)*s)*(1-r)+(v(i,j+1)*(1-s)+v(i+1,j+1)*s)*r}}
export function atlas(lieux,missions){
 const w=520,h=340,t=new Toile(w,h),n=bruit(4928),g=hasard(77),P=lieux.map(l=>({...l,X:l.x*w/100,Y:l.y*h/100}));
 const TER={route:['#a9c763','#8bb353'],bois:['#3f8f55','#2f7549'],ruines:['#8a86ad','#73709a'],bazar:['#e0b56a','#cc9c55'],forge:['#a06a50','#84543f'],ile:['#5fb56a','#e6cc8a'],fleches:['#cfc4ea','#b3a7d8']};
 const f=(x,y)=>n(x/34,y/34)*.55+n(x/13+9,y/13)*.3+n(x/5,y/5+7)*.15;
 const terre=(x,y)=>{let c=1.16-Math.hypot((x-w*.47)/(w*.5),(y-h*.43)/(h*.47))**2*1.25;
  const ile=1.25-Math.hypot(x-w*.81,(y-h*.78)*1.25)/40;const mer=Math.max(0,1-Math.hypot(x-w*.81,(y-h*.78)*1.2)/92);return Math.max(c-mer*1.5,ile)+(f(x,y)-.5)*.9};
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const e=terre(x,y);
  if(e<.28){const d=Math.min(1,(.28-e)*1.5),v=Math.floor((d+f(x*1.7,y*3)*.24)*6)/6;t.px(x,y,e>.225?'#9fe3d6':mix('#3fa3ae','#143a6b',v));continue}
  if(e<.33){t.px(x,y,'#efd9a0');continue}
  let best=1e9,l=P[0];for(const p of P){const d=Math.hypot(x-p.X+(n(x/16,y/16)-.5)*60,y-p.Y+(n(x/16+30,y/16)-.5)*60);if(d<best){best=d;l=p}}
  const s=f(x-1.5,y-1.5)-f(x+1.5,y+1.5),c=TER[l.id][f(x*2,y*2)>.5?0:1];t.px(x,y,s>.035?clair(c,.22):s<-.035?sombre(c,.2):c)}
 // rivière
 for(let i=0;i<250;i++){const u=i/250,x=w*(.45+.03*Math.sin(u*9)),y=h*(.3+u*.62);if(terre(x,y)>.28)t.rect(x-2,y,5,2,'#4fb5c4')}
 const loin=(x,y,r)=>P.every(p=>Math.hypot(x-p.X,(y-p.Y)*1.2)>r),objets=[];
 const sem=(id,k,r1,r2,fn)=>{const p=P.find(q=>q.id===id);for(let i=0;i<k;i++){const a=g(6.28),r=r1+g(r2-r1),x=p.X+Math.cos(a)*r*1.25,y=p.Y+Math.sin(a)*r;if(terre(x,y)>.42&&loin(x,y,21))objets.push([y,()=>fn(x,y)])}};
 const mont=(c)=>(x,y)=>t.piece(a=>{a.poly([x-11,y,x-3,y-15,x+1,y-19,x+5,y-13,x+12,y],c);a.poly([x-3,y-14,x+1,y-19,x+5,y-13,x+2,y-11,x,y-13],'#fff4e0')});
 sem('bois',95,16,66,(x,y)=>t.piece(a=>{a.poly([x-5,y,x,y-13,x+6,y],'#2a7a4c');a.poly([x-4,y-5,x,y-15,x+5,y-5],'#3f9a55')}));
 sem('ruines',26,24,70,mont('#7d7aa8'));sem('fleches',16,24,62,mont('#a79fd4'));sem('forge',20,22,64,mont('#7a4a40'));
 sem('route',26,20,60,(x,y)=>t.piece(a=>{a.rect(x-1,y-3,2,3,'#6d4230');a.ell(x,y-7,5,4,'#6fae4a')}));
 sem('ile',12,20,32,(x,y)=>t.piece(a=>{a.rect(x,y-9,2,9,'#8a5a3a');a.poly([x-6,y-7,x+1,y-13,x+8,y-7,x+1,y-9],'#2f8f55')}));
 sem('bazar',12,22,56,(x,y)=>t.piece(a=>a.poly([x-5,y,x,y-8,x+6,y],['#c8433c','#3f6fae','#f0e2c0'][Math.floor(g(3))])));
 objets.sort((a,b)=>a[0]-b[0]).forEach(o=>o[1]());
 // route de campagne, pointillée ; dorée tant que les missions existent
 for(let i=0;i+1<missions.length;i++){const a=P.find(p=>p.id===missions[i].loc),b=P.find(p=>p.id===missions[i+1].loc),d=Math.hypot(b.X-a.X,b.Y-a.Y),ox=-(b.Y-a.Y)/d*(i%2?16:-16),oy=(b.X-a.X)/d*(i%2?16:-16),ok=missions[i+1].n<=4;
  for(let s=14;s<d-12;s+=8){const u=s/d,v=Math.sin(u*Math.PI),x=a.X+(b.X-a.X)*u+ox*v,y=a.Y+(b.Y-a.Y)*u+oy*v;t.rect(x-2,y-1,5,4,'#2a1c30');t.rect(x-1,y,3,2,ok?'#ffe08a':'#c9bfd0')}}
 return t.canvas().toDataURL()
}
export const LIEUX_DECOR=Object.keys(AMB);
