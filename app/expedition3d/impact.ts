import * as T from 'three';
/**
 * Poids des coups à l'écran : micro-arrêt sur image, secousse de caméra et traînée lumineuse de l'arme.
 * - L'arrêt ralentit toute la simulation de la même façon (joueur et ennemis) pendant quelques centièmes :
 *   aucune fenêtre de parade ou d'esquive n'est raccourcie, elles sont simplement suspendues.
 * - La secousse n'agit qu'en rotation de caméra, et disparaît si « mouvements réduits » est choisi.
 * - La traînée vit dans l'espace de la caméra : elle suit l'arme sans baver quand on se déplace.
 */
export type ImpactKind='hit'|'crit'|'heavy';
export const IMPACT:Record<ImpactKind,{stop:number;shake:number}>={hit:{stop:.045,shake:.012},crit:{stop:.08,shake:.022},heavy:{stop:.075,shake:.03}};
/** Vitesse de la simulation pendant l'arrêt sur image (presque figée, jamais nulle). */
export const STOP_SCALE=.08;
// Lumière au bout du tranchant (un peu au-dessus de 1 pour accrocher le halo), transparente vers le manche.
const TRAIL_COLORS:Record<string,[number,number,number]>={blade:[1.25,1.05,.75],hammer:[1.35,.8,.35],spear:[1.15,1,.75],thunder:[.55,1,1.35],arcane:[.7,.85,1.35]};
export class ImpactFeel{
 stop=0;shake=0;private seed=1;trail:T.Mesh;private samples:{base:T.Vector3;tip:T.Vector3;age:number}[]=[];private readonly max=12;
 private tipLocal=new T.Vector3(0,.9,0);private baseLocal=new T.Vector3(0,.25,0);private color=new T.Color(2,1.8,1.4);enabled=true;
 constructor(camera:T.Object3D){
  const n=this.max,g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*2*3),3));g.setAttribute('color',new T.BufferAttribute(new Float32Array(n*2*3),3));
  const idx:number[]=[];for(let i=0;i<n-1;i++){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2)}g.setIndex(idx);
  this.trail=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,depthTest:false,side:T.DoubleSide,fog:false,toneMapped:true}));
  this.trail.name='weapon-trail';this.trail.frustumCulled=false;this.trail.renderOrder=20;this.trail.visible=false;camera.add(this.trail);
 }
 /** Mesure la lame de l'arme portée (dans son propre repère) pour placer la traînée sur son tranchant. */
 fit(weapon:T.Object3D,model:string){
  const box=new T.Box3(),inv=new T.Matrix4();weapon.updateMatrixWorld(true);inv.copy(weapon.matrixWorld).invert();
  weapon.traverse(o=>{if(o instanceof T.Mesh){o.geometry.computeBoundingBox();const b=o.geometry.boundingBox!.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld));box.union(b)}});
  if(!box.isEmpty()){const top=box.max.y,len=top-box.min.y;this.tipLocal.set((box.min.x+box.max.x)/2,top,(box.min.z+box.max.z)/2);this.baseLocal.set(this.tipLocal.x,top-len*.3,this.tipLocal.z)}
  const c=TRAIL_COLORS[model];this.enabled=!!c;if(c)this.color.setRGB(...c);this.samples=[];
 }
 hit(kind:ImpactKind){const f=IMPACT[kind];this.stop=Math.max(this.stop,f.stop);this.shake=Math.max(this.shake,f.shake)}
 /** Temps de simulation à appliquer pour ce pas : ralenti pendant l'arrêt sur image. */
 step(dt:number){if(this.stop<=0)return dt;const frozen=Math.min(this.stop,dt);this.stop-=dt;return dt-frozen+frozen*STOP_SCALE}
 /** Secousse de caméra (rotation seule), amortie ; rien si les mouvements sont réduits. */
 apply(camera:T.Camera,dt:number,motion:boolean){
  if(this.shake<=0)return;const r=()=>{this.seed=(this.seed*16807)%2147483647;return this.seed/2147483647-.5};
  if(motion){camera.rotation.x+=r()*this.shake*2;camera.rotation.y+=r()*this.shake*2;camera.rotation.z+=r()*this.shake}
  this.shake=Math.max(0,this.shake-dt*.18);
 }
 /** Enregistre la position de l'arme ; la traînée n'apparaît que pendant un coup de mêlée. */
 track(weapon:T.Object3D,swinging:boolean,dt:number){
  for(const s of this.samples)s.age+=dt;
  if(swinging&&this.enabled){weapon.updateMatrix();this.samples.unshift({base:this.baseLocal.clone().applyMatrix4(weapon.matrix),tip:this.tipLocal.clone().applyMatrix4(weapon.matrix),age:0});if(this.samples.length>this.max)this.samples.length=this.max}
  this.samples=this.samples.filter(s=>s.age<.12);
  const g=this.trail.geometry,pos=g.attributes.position.array as Float32Array,col=g.attributes.color.array as Float32Array;
  this.trail.visible=this.samples.length>1;if(!this.trail.visible)return;
  for(let i=0;i<this.max;i++){const s=this.samples[Math.min(i,this.samples.length-1)],f=i<this.samples.length?Math.max(0,1-s.age/.12):0,k=f*f*(1-i/this.max);
   pos.set([s.base.x,s.base.y,s.base.z,s.tip.x,s.tip.y,s.tip.z],i*6);
   col.set([0,0,0,this.color.r*k,this.color.g*k,this.color.b*k],i*6)}
  g.attributes.position.needsUpdate=true;g.attributes.color.needsUpdate=true;
 }
 dispose(){this.trail.removeFromParent();this.trail.geometry.dispose();(this.trail.material as T.Material).dispose()}
}
