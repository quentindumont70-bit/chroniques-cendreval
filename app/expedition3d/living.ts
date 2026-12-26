import * as T from 'three';
/**
 * Un monde qui respire : feuillage et herbes au vent, nuages qui dérivent, reflets sur la rivière.
 * Tout se joue dans les shaders ou sur quelques points : aucun objet créé pendant le jeu, aucune collision.
 */
const wind={value:0};
/** Ajoute une ondulation au vent dans le vertex shader d'un maillage instancié (le sommet bouge, pas la base). */
export function swayInstanced(mesh:T.InstancedMesh,amp:number,lift:number){
 const base=mesh.material as T.MeshStandardMaterial,m=base.clone();
 m.onBeforeCompile=shader=>{
  shader.uniforms.uWind=wind;
  shader.vertexShader='uniform float uWind;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  #ifdef USE_INSTANCING
  vec4 swayWorld=instanceMatrix*vec4(0.,0.,0.,1.);
  float swayK=clamp(position.y+${lift.toFixed(2)},0.,2.);
  transformed.x+=sin(uWind*1.35+swayWorld.x*.31+swayWorld.z*.23)*${amp.toFixed(3)}*swayK;
  transformed.z+=cos(uWind*1.05+swayWorld.x*.19-swayWorld.z*.29)*${(amp*.6).toFixed(3)}*swayK;
  #endif`);
 };
 m.customProgramCacheKey=()=>'sway'+amp+lift;
 mesh.material=m;mesh.userData.sway=true;
 return m;
}
/** Repère feuillages et herbes de la vallée et leur donne le vent. Renvoie le nombre de maillages animés. */
export function bringWind(root:T.Object3D){
 let n=0,first:T.Object3D|null=null;
 root.traverse(o=>{
  if(!(o instanceof T.InstancedMesh)||o.userData.sway)return;const g=o.geometry as T.BufferGeometry&{parameters?:Record<string,number>},p=g.parameters||{};
  if(g.type==='IcosahedronGeometry'&&p.radius===1){swayInstanced(o,.07,1);n++;first??=o}
  else if(g.type==='ConeGeometry'&&p.radius<=.12&&p.height<=.5){swayInstanced(o,.09,.24);n++;first??=o}
 });
 if(first)(first as T.Object3D).onBeforeRender=()=>{wind.value=performance.now()/1000};
 return n;
}
/** Nuages bas-poly dorés qui tournent lentement autour de la vallée. */
export function clouds(){
 const group=new T.Group();group.name='valley-clouds';
 const lit=new T.MeshStandardMaterial({color:'#fff1dc',emissive:'#f0c88f',emissiveIntensity:.35,roughness:1,flatShading:true,fog:false,transparent:true,opacity:.96});// transparent : reste hors du regroupement statique pour pouvoir dériver
 let s=19;const rnd=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296};
 for(let i=0;i<9;i++){
  const a=i/9*Math.PI*2+rnd()*.5,r=70+rnd()*25,cloud=new T.Group();cloud.position.set(Math.cos(a)*r,42+rnd()*16,Math.sin(a)*r-16);
  const puffs=3+Math.floor(rnd()*4);
  for(let k=0;k<puffs;k++){const p=new T.Mesh(new T.IcosahedronGeometry(3+rnd()*3.5,0),lit);p.position.set((k-puffs/2)*4.2+rnd()*2,rnd()*1.8,rnd()*3);p.scale.set(1.3,.55,.9);cloud.add(p)}
  cloud.lookAt(0,cloud.position.y,-16);group.add(cloud);
 }
 // Rotation très lente : on sent le temps passer sans que rien ne file.
 const tick=group.children[0].children[0];tick.frustumCulled=false;tick.onBeforeRender=()=>{group.rotation.y=performance.now()/1000*.004};
 return group;
}
/** Paillettes de soleil sur la rivière : scintillement additif qui accroche le halo. */
export function riverGlints(waterZ=4,waterY=-.5){
 const n=150,p=new Float32Array(n*3),c=new Float32Array(n*3),phase=new Float32Array(n);let s=5;const rnd=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296};
 for(let i=0;i<n;i++){p.set([(rnd()-.5)*110,waterY+.04,waterZ+(rnd()-.5)*4],i*3);phase[i]=rnd()*6.28}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('color',new T.BufferAttribute(c,3));
 const m=new T.PointsMaterial({size:.12,vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false});m.color.setRGB(2,1.8,1.4);
 const pts=new T.Points(g,m);pts.name='river-glints';pts.frustumCulled=false;
 const twinkle=(t:number)=>{for(let i=0;i<n;i++){const k=Math.max(0,Math.sin(t*2.3+phase[i]*7)*1.6-.6);c[i*3]=k;c[i*3+1]=k*.92;c[i*3+2]=k*.75}g.attributes.color.needsUpdate=true};
 twinkle(0);pts.onBeforeRender=()=>twinkle(performance.now()/1000);
 return pts;
}
