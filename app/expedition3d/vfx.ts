import * as T from 'three';
import {ground,type Zone} from './world.ts';
/**
 * Effets visuels de Cendreval : étincelles d'impact, torches du chemin, brume au sol.
 * Tout est décoratif : aucune collision, aucune règle, rien qui masque un télégraphe d'attaque.
 * Pensé pour le téléphone : un seul nuage de points réutilisé pour les étincelles, aucune lumière
 * dynamique pour les torches (flamme émissive + flaque de lumière peinte au sol).
 */
export type BurstKind='hit'|'crit'|'magic';
const BURST_ORDER:BurstKind[]=['hit','crit','magic'];
const BURSTS:Record<BurstKind,{count:number;speed:number;hot:[number,number,number];cool:[number,number,number]}>={
 hit:{count:14,speed:4.2,hot:[1,.86,.55],cool:[1,.42,.12]},
 crit:{count:20,speed:5.6,hot:[1,.97,.8],cool:[1,.7,.25]},
 magic:{count:16,speed:3.6,hot:[.75,.97,1],cool:[.3,.65,1]}
};
/** Étincelles pixel : jaillissement radial, gravité, refroidissement du blanc vers l'orange. */
export class HitSparks{
 readonly capacity=96;points:T.Points;private pos:Float32Array;private col:Float32Array;private vel:Float32Array;private life:Float32Array;private max:Float32Array;private kind:Uint8Array;
 private next=0;private last=0;
 constructor(parent:T.Object3D){
  const n=this.capacity;this.pos=new Float32Array(n*3);this.col=new Float32Array(n*3);this.vel=new Float32Array(n*3);this.life=new Float32Array(n);this.max=new Float32Array(n).fill(1);this.kind=new Uint8Array(n);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(this.pos,3));g.setAttribute('color',new T.BufferAttribute(this.col,3));
  const m=new T.PointsMaterial({size:.07,vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false});
  m.color.setRGB(1.8,1.8,1.8);// au-dessus du seuil du halo : chaque étincelle brille
  this.points=new T.Points(g,m);this.points.name='hit-sparks';this.points.frustumCulled=false;this.points.renderOrder=5;
  this.points.onBeforeRender=()=>{const now=performance.now()/1000;this.step(this.last?Math.min(.05,now-this.last):0);this.last=now};
  parent.add(this.points);
 }
 burst(x:number,y:number,z:number,kind:BurstKind='hit'){
  const b=BURSTS[kind];
  for(let k=0;k<b.count;k++){const i=this.next;this.next=(this.next+1)%this.capacity;
   const a=Math.random()*Math.PI*2,up=.25+Math.random()*.9,s=b.speed*(.45+Math.random()*.7);
   const j=i*3;this.pos[j]=x;this.pos[j+1]=y;this.pos[j+2]=z;this.vel[j]=Math.cos(a)*s;this.vel[j+1]=up*s;this.vel[j+2]=Math.sin(a)*s;
   this.max[i]=this.life[i]=.28+Math.random()*.3;this.kind[i]=kind==='hit'?0:kind==='crit'?1:2}
  this.step(0);
 }
 /** Avance la simulation ; appelée à chaque image par le rendu, testable sans GPU. */
 step(dt:number){
  for(let i=0;i<this.capacity;i++){
   if(this.life[i]<=0){this.col[i*3]=this.col[i*3+1]=this.col[i*3+2]=0;continue}
   this.life[i]-=dt;this.vel[i*3+1]-=13*dt;const drag=1-3*dt;this.vel[i*3]*=drag;this.vel[i*3+2]*=drag;
   for(let a=0;a<3;a++)this.pos[i*3+a]+=this.vel[i*3+a]*dt;
   const t=Math.max(0,this.life[i]/this.max[i]),b=BURSTS[BURST_ORDER[this.kind[i]]];
   for(let a=0;a<3;a++)this.col[i*3+a]=(b.cool[a]+(b.hot[a]-b.cool[a])*t)*t;
  }
  const g=this.points.geometry;g.attributes.position.needsUpdate=true;g.attributes.color.needsUpdate=true;
 }
 alive(){let n=0;for(let i=0;i<this.capacity;i++)if(this.life[i]>0)n++;return n}
 dispose(){this.points.removeFromParent();this.points.geometry.dispose();(this.points.material as T.Material).dispose()}
}
/** Emplacements des torches : de part et d'autre du chemin, hors du pont et à l'écart de la chaussée. */
export const TORCHES:[number,number][]=[[4.4,16],[-4.4,13],[4.4,-13],[-4.4,-19],[4.4,-25],[-4.4,-31],[4.4,-37],[-4.4,-41]];
export const TORCH_FRAME_COUNT=4;
const FW=12,FH=22;
/** Planche 4×12×22 en aplats, animée à 10 i/s et partagée par toutes les torches. */
export function torchFlameSheet(){
 const data=new Uint8Array(FW*FH*TORCH_FRAME_COUNT*4), ramp=[[178,62,18],[236,112,26],[255,168,48],[255,222,110],[255,246,212]];
 for(let k=0;k<TORCH_FRAME_COUNT;k++)for(let y=0;y<FH;y++)for(let x=0;x<FW;x++){
  const v=1-y/(FH-1),phase=k*Math.PI/2,cx=(FW-1)/2+Math.sin(y*.55+phase)*1.3*(1-v);
  const half=5.4*Math.pow(v,.62)*(.82+.18*Math.sin(y*.9-phase*1.3)), dx=Math.abs(x-cx)/Math.max(.6,half);
  const tongue=v<.45&&Math.abs(x-cx-Math.sin(phase+y)*2)<1&&(y+k)%5<3;
  if(dx>1&&!tongue)continue;
  const heat=tongue?.15:(1-dx)*.9+v*.55-.12, rgb=ramp[Math.max(0,Math.min(4,Math.floor(heat*4.4)))];
  data.set([...rgb,255],(y*FW*TORCH_FRAME_COUNT+k*FW+x)*4);
 }
 const t=new T.DataTexture(data,FW*TORCH_FRAME_COUNT,FH);
 t.colorSpace=T.SRGBColorSpace;t.minFilter=t.magFilter=T.NearestFilter;t.repeat.x=1/TORCH_FRAME_COUNT;t.needsUpdate=true;
 return t;
}
/** Torches du chemin de la vallée : flamme émissive (halo du post-traitement) et flaque de lumière peinte. */
export function buildTorches(root:T.Group){
 const group=new T.Group();group.name='valley-torches';root.add(group);
 const wood=new T.MeshStandardMaterial({color:'#4a3829',roughness:.9,flatShading:true});
 const iron=new T.MeshStandardMaterial({color:'#3c3a38',metalness:.6,roughness:.45,flatShading:true});
 const atlas=torchFlameSheet(), flame=new T.MeshBasicMaterial({map:atlas,alphaTest:.5,color:new T.Color().setScalar(2.5),fog:true});
 flame.addEventListener('dispose',()=>atlas.dispose());
 const pool=new T.MeshBasicMaterial({color:'#ff9440',transparent:true,opacity:.1,blending:T.AdditiveBlending,depthWrite:false});
 const glow=new T.Group();glow.name='torch-glow';group.add(glow);
 TORCHES.forEach(([x,z])=>{const y=ground('valley',x,z);
  const post=new T.Mesh(new T.CylinderGeometry(.06,.09,1.9,6),wood);post.position.set(x,y+.95,z);post.castShadow=true;group.add(post);
  const cup=new T.Mesh(new T.CylinderGeometry(.17,.09,.22,6),iron);cup.position.set(x,y+1.98,z);group.add(cup);
  const f=new T.Mesh(new T.PlaneGeometry(.31,.52),flame);f.name='torch-flame';f.position.set(x,y+2.3,z);
  f.onBeforeRender=(_r,_s,camera)=>{f.quaternion.copy(camera.quaternion);f.updateMatrixWorld();f.modelViewMatrix.multiplyMatrices(camera.matrixWorldInverse,f.matrixWorld)};group.add(f);
  const p=new T.Mesh(new T.CircleGeometry(1.25,16),pool);p.rotation.x=-Math.PI/2;p.position.set(x,y+.07,z);glow.add(p);
 });
 // Vacillement partagé : un seul calcul par image pour toutes les flammes.
 glow.children[0].onBeforeRender=()=>{const t=performance.now()/1000,k=1+.14*Math.sin(t*9.1)+.08*Math.sin(t*23.7);atlas.offset.x=(Math.floor(t*10)%TORCH_FRAME_COUNT)/TORCH_FRAME_COUNT;flame.color.setScalar(2.5*k);pool.opacity=.1*(.85+.15*k)};
 return glow;
}
/** Texture de brume douce, générée sans canvas (fonctionne aussi dans les tests). */
let mistBase:T.DataTexture|null=null;
function mistTexture(size=64){
 if(mistBase)return mistBase;
 const data=new Uint8Array(size*size*4),hash=(x:number,y:number)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)};
 const noise=(x:number,y:number)=>{const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf),w=(a:number)=>((a%8)+8)%8;
  const a=hash(w(xi),w(yi)),b=hash(w(xi+1),w(yi)),c=hash(w(xi),w(yi+1)),d=hash(w(xi+1),w(yi+1));return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v};
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){const n=noise(x/8,y/8)*.65+noise(x/4,y/4)*.35,a=Math.max(0,Math.min(1,(n-.32)*1.9));const i=(y*size+x)*4;data[i]=data[i+1]=data[i+2]=255;data[i+3]=Math.round(a*255)}
 const tex=new T.DataTexture(data,size,size);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;tex.needsUpdate=true;mistBase=tex;return tex;
}
/** Zones de brume : vestibule et galeries de la crypte (pas l'arène du gardien), toute la citerne. */
export const MIST:Partial<Record<Zone,{x:number;z:number;w:number;d:number;color:string;opacity:number}>>={
 crypt:{x:0,z:-10.5,w:39,d:35,color:'#5d6b8c',opacity:.08},
 cistern:{x:0,z:-14,w:45,d:52,color:'#5e8a8e',opacity:.08}
};
/** Brume au sol en trois nappes qui dérivent : épaisse aux pieds, absente à hauteur des yeux. */
export function buildGroundMist(root:T.Group,zone:Zone){
 const spec=MIST[zone];if(!spec)return null;
 const group=new T.Group();group.name='ground-mist';root.add(group);const tex=mistTexture(),layers:T.MeshBasicMaterial[]=[];
 [[.1,1],[.3,.6],[.55,.3]].forEach(([y,k],i)=>{
  const map=tex.clone();// même source : une seule texture envoyée au GPU
 map.repeat.set(spec.w/9,spec.d/9);
  const m=new T.MeshBasicMaterial({color:spec.color,map,transparent:true,opacity:spec.opacity*k,depthWrite:false});layers.push(m);
  const plane=new T.Mesh(new T.PlaneGeometry(spec.w,spec.d),m);plane.rotation.x=-Math.PI/2;plane.position.set(spec.x,y,spec.z);plane.renderOrder=3;plane.userData.layer=i;group.add(plane);
 });
 group.children[0].onBeforeRender=()=>{const t=performance.now()/1000;layers.forEach((m,i)=>{m.map!.offset.set(t*(.011+i*.006),t*(.007-i*.004))})};
 return group;
}
