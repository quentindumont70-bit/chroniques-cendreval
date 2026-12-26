import * as T from 'three';
import {pixelRatio} from './controls.ts';
import {buildTorches,buildGroundMist} from './vfx.ts';
import {bringWind,clouds,riverGlints} from './living.ts';
import {ground,type Zone} from './world.ts';
/**
 * Direction de la lumière et du grain de Cendreval.
 *
 * - Vallée : heure dorée, ciel en dégradé avec soleil bas, brume chaude qui donne l'échelle,
 *   château en ardoise sombre qui se découpe sur l'horizon.
 * - Crypte : clair de lune froid contre les braises ; citerne : bleu-vert humide.
 * - Grain « pixel art HD » : rendu à une résolution entière du pixel de l'écran, agrandi sans flou.
 *
 * Purement visuel : aucune règle, collision, commande, sauvegarde ou interface n'en dépend.
 */
type ZoneLook={background:string;fog:string;fogDensity:number;hemi:[string,string,number];sun:[string,number,[number,number,number]];sky?:{top:string;mid:string;horizon:string;below:string;glow:string}};
export const LOOK:Record<Zone,ZoneLook>={
 valley:{background:'#e8c896',fog:'#dcc49a',fogDensity:.0092,hemi:['#bfd6f0','#5b5232',1.5],sun:['#ffcf8f',3.4,[-44,27,16]],
  sky:{top:'#2f5f93',mid:'#86afcb',horizon:'#f3cd92',below:'#d6b685',glow:'#ffe0a6'}},
 crypt:{background:'#0c1018',fog:'#111724',fogDensity:.036,hemi:['#8c9fdc','#2b2433',1.4],sun:['#a9bcff',1.1,[-24,38,16]]},
 cistern:{background:'#0d1a1f',fog:'#13252b',fogDensity:.033,hemi:['#8fc6cf','#22312f',1.35],sun:['#b6e3ff',1.2,[-24,38,16]]}
};
/** Hauteur cible du rendu (lignes) par qualité, façon pixel art à la première personne : peu de pixels, donc peu de calcul. « Détaillé » garde le rendu lisse natif d'avant. */
export const GRAIN_LINES:Record<string,number>={Fluide:270,'Équilibré':320,'Détaillé':0};
/** Rapport de pixels avec grain : facteur entier du pixel physique, jamais plus coûteux qu'avant. */
export function grainRatio(width:number,height:number,dpr:number,scale:number,quality:string){
 const budget=pixelRatio(width,height,dpr,scale),lines=GRAIN_LINES[quality]??0;
 if(!lines)return budget;
 const factor=Math.max(1,Math.round(height*dpr/lines));
 return Math.min(budget,dpr/factor);
}
export function grainEnabled(quality:string){return (GRAIN_LINES[quality]??0)>0}
function skyDome(look:NonNullable<ZoneLook['sky']>,sunDir:T.Vector3){
 const geo=new T.SphereGeometry(110,40,24),pos=geo.attributes.position,colors:number[]=[];
 const top=new T.Color(look.top),mid=new T.Color(look.mid),horizon=new T.Color(look.horizon),below=new T.Color(look.below),glow=new T.Color(look.glow),c=new T.Color(),v=new T.Vector3();
 for(let i=0;i<pos.count;i++){
  v.fromBufferAttribute(pos,i).normalize();const h=v.y;
  if(h<0)c.copy(horizon).lerp(below,Math.min(1,-h*4));
  else if(h<.28)c.copy(horizon).lerp(mid,Math.pow(h/.28,.8));
  else c.copy(mid).lerp(top,Math.min(1,(h-.28)/.6));
  const sun=Math.max(0,v.dot(sunDir));c.lerp(glow,Math.pow(sun,14)*.7);
  colors.push(c.r,c.g,c.b);
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 const dome=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide,fog:false,depthWrite:false}));
 // Dessiné en premier et sans profondeur : tout le décor passe devant, quelle que soit la distance.
 dome.name='sky-dome';dome.renderOrder=-10;dome.frustumCulled=false;
 const disc=new T.Mesh(new T.CircleGeometry(4.6,20),new T.MeshBasicMaterial({color:'#fff3d2',fog:false,depthWrite:false}));
 disc.position.copy(sunDir).multiplyScalar(104);disc.lookAt(0,0,0);disc.renderOrder=-9;dome.add(disc);
 const halo=new T.Mesh(new T.CircleGeometry(13,24),new T.MeshBasicMaterial({color:'#473c2b',fog:false,depthWrite:false,blending:T.AdditiveBlending}));
 halo.position.copy(sunDir).multiplyScalar(105);halo.lookAt(0,0,0);halo.renderOrder=-9;dome.add(halo);
 return dome;
}
/** Applique la lumière de la zone sur le monde construit, avant le regroupement statique. */
export function applyLook(scene:T.Scene,root:T.Group,zone:Zone){
 const look=LOOK[zone];
 scene.background=new T.Color(look.background);scene.fog=new T.FogExp2(look.fog,look.fogDensity);
 root.traverse(o=>{
  if(o instanceof T.HemisphereLight){o.color.set(look.hemi[0]);o.groundColor.set(look.hemi[1]);o.intensity=look.hemi[2]}
  if(o instanceof T.DirectionalLight){o.color.set(look.sun[0]);o.intensity=look.sun[1];o.position.set(...look.sun[2])}
 });
 if(look.sky){
  const sunDir=new T.Vector3(...look.sun[2]).normalize(),dome=skyDome(look.sky,sunDir);root.add(dome);
  // Le château et les ruines du nord passent en ardoise : silhouette sombre sur l'horizon doré.
  const slate=new T.MeshStandardMaterial({color:'#66707d',roughness:.9,flatShading:true}),crest=new T.MeshStandardMaterial({color:'#7f8794',roughness:.85,flatShading:true});
  // Le château lui-même échappe à la brume chaude : sa silhouette froide reste lisible depuis le village.
  const keep=(color:string)=>new T.MeshStandardMaterial({color,roughness:.88,flatShading:true,fog:false});
  const castle:Record<string,T.MeshStandardMaterial>={'7b8077':keep('#5b6474'),'83857b':keep('#6e7786'),'747d76':keep('#566070'),'969a88':keep('#7a8391'),'4b5e61':keep('#2c3442'),'7f887d':keep('#616a79')};
  const v=new T.Vector3();
  root.traverse(o=>{if(!(o instanceof T.Mesh)||!(o.material instanceof T.MeshStandardMaterial))return;o.getWorldPosition(v);if(v.z>-15)return;
   const hex=o.material.color.getHexString();if(v.z<-40&&castle[hex])o.material=castle[hex];else if(hex==='7b8077')o.material=slate;else if(hex==='83857b')o.material=crest});
  castleWindows(root);root.add(ridges(look.sky));root.add(pollen());buildTorches(root);bringWind(root);root.add(clouds());root.add(riverGlints());
  return dome;
 }
 buildGroundMist(root,zone);
 return null;
}

/** Fenêtres de braise du château : un point focal chaud visible depuis le village, comme la rosace du vestibule. */
function castleWindows(root:T.Group){
 const lit=new T.MeshStandardMaterial({color:'#ffb35c',emissive:'#ffa04a',emissiveIntensity:1.6,flatShading:true,fog:false});
 const slit=(x:number,y:number,z:number,w=.7,h=1.8)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,.25),lit);m.position.set(x,y,z);root.add(m)};
 for(const x of [-13,13]){const r=(y:number)=>3.8-(y-3.5)/15*.5+.06;for(const y of [8.5,13,16.4])slit(x,y,-46+r(y));slit(x+(x<0?-2.4:2.4),11,-46+Math.sqrt(r(11)**2-2.4**2))}
 for(const x of [-2.2,0,2.2])slit(x,13.2,-44.9,.5,.9);
}
/** Trois chaînes de crêtes en couches : chaque plan s'éclaircit vers l'horizon pour donner l'échelle. */
function ridges(sky:NonNullable<ZoneLook['sky']>){
 const group=new T.Group();group.name='valley-ridges';
 const layers:[number,number,number,string,number][]=[[104,20,15,'#b9a88f',3.1],[96,13,12,'#8e9690',5.3],[88,7,10,'#5f6f70',8.7]];
 const horizon=new T.Color(sky.horizon);
 for(const [radius,base,amp,color,freq] of layers){
  const seg=96,pos:number[]=[],idx:number[]=[];
  for(let i=0;i<=seg;i++){const a=i/seg*Math.PI*2,n=Math.sin(a*freq)*.5+Math.sin(a*freq*2.3+1.7)*.3+Math.sin(a*freq*5.1+.4)*.2,h=base+amp*(.5+.5*n);
   pos.push(Math.cos(a)*radius,-6,Math.sin(a)*radius-16,Math.cos(a)*radius,h,Math.sin(a)*radius-16);if(i<seg)idx.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);
  // Pied des crêtes noyé dans la teinte de l'horizon (brume au sol), sommet net.
  const top=new T.Color(color),cols:number[]=[];for(let i=0;i<=seg;i++){const foot=top.clone().lerp(horizon,.55);cols.push(foot.r,foot.g,foot.b,top.r,top.g,top.b)}
  g.setAttribute('color',new T.Float32BufferAttribute(cols,3));
  const m=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false}));m.frustumCulled=false;m.renderOrder=-8;group.add(m);
 }
 return group;
}
/** Pollen doré qui dérive dans la lumière rasante : vie et profondeur pour presque rien. */
function pollen(){
 const n=260,seeds:number[]=[],p=new Float32Array(n*3);let s=7;const rnd=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296};
 for(let i=0;i<n;i++){const x=(rnd()-.5)*70,z=rnd()*95-60;seeds.push(x,z,ground('valley',x,z)+.4+rnd()*5.5,rnd()*6.28)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));
 const pts=new T.Points(g,new T.PointsMaterial({color:'#ffd27a',size:.06,transparent:true,opacity:.8,blending:T.AdditiveBlending,depthWrite:false}));pts.name='valley-pollen';pts.frustumCulled=false;
 const drift=(t:number)=>{for(let i=0;i<n;i++){const ph=seeds[i*4+3];p[i*3]=seeds[i*4]+Math.sin(t*.13+ph)*1.6+Math.sin(t*.07+ph*1.3)*4;p[i*3+1]=seeds[i*4+2]+Math.sin(t*.5+ph*2)*.35;p[i*3+2]=seeds[i*4+1]+Math.cos(t*.11+ph)*1.2}g.attributes.position.needsUpdate=true};
 drift(0);pts.onBeforeRender=()=>drift(performance.now()/1000);
 return pts;
}
