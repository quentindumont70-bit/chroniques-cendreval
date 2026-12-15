import * as T from 'three';
/**
 * Le Seuil des Braises — identité visuelle du premier vestibule de la crypte.
 *
 * Décor purement visuel : aucune collision, aucun lieu, aucun spawn n'est ajouté ou déplacé.
 * Tout ce qui descend sous 3,3 m reste collé au mur nord (z ≤ -8,22, le joueur s'arrête à -8,18)
 * ou affleure au sol (≤ 0,1 m). Le point focal est une rosace de braise au-dessus de l'arche
 * centrale, encadrée par deux gardiens encapuchonnés et des garnitures de laiton qui accrochent
 * la lumière. Le groupe `vestibule-glow` reste hors du regroupement statique pour pouvoir respirer.
 */
export const VESTIBULE={
 /** Face du mur nord du vestibule (murs de 1 m centrés en z = -9). */
 wallFace:-8.5,
 /** Profondeur maximale de relief devant le mur, sous la marge du joueur (rayon 0,32). */
 relief:.26,
 /** Arche ogivale de la porte centrale : naissance et sommet. */
 archSpring:3.4,archApex:5.8,archHalf:4,
 /** Rosace de braise : point focal. */
 rose:{x:0,y:7.25,r:1.3},
 guardians:[-8,8],
 banners:[-17,17],
 seal:{x:0,z:-1.5}
} as const;
type Mat=T.MeshStandardMaterial;
function mats(){
 const m=(color:string,o:Partial<T.MeshStandardMaterialParameters>={})=>new T.MeshStandardMaterial({color,roughness:.88,flatShading:true,...o});
 return{
  facade:m('#3a414a'),
  guardian:m('#737b80',{roughness:.78}),
  hoodVoid:m('#0d1015',{roughness:1}),
  brass:m('#c9a25a',{metalness:.72,roughness:.3,emissive:'#3b2508',emissiveIntensity:.6}),
  steel:m('#cdd6dc',{metalness:.8,roughness:.22}),
  banner:m('#7c2026',{roughness:.95}),
  eye:m('#ff8a3a',{emissive:'#ff8a3a',emissiveIntensity:2.2}),
  glass:m('#ff9440',{emissive:'#ff8a33',emissiveIntensity:1.6,roughness:.4}),
  glassRim:m('#c23a28',{emissive:'#c23a28',emissiveIntensity:1.4,roughness:.4}),
  heart:m('#fff1c4',{emissive:'#ffe2a0',emissiveIntensity:2.4})
 };
}
function add(parent:T.Object3D,g:T.BufferGeometry,mat:Mat,x:number,y:number,z:number,shadow=false){
 const o=new T.Mesh(g,mat);o.position.set(x,y,z);o.castShadow=shadow;o.receiveShadow=true;parent.add(o);return o;
}
/** Contour gauche d'une ogive (du pied vers le sommet), en coordonnées locales x/y. */
export function archCurve(half:number,spring:number,apex:number,steps=10,grow=0){
 const h=apex-spring,R=half/2+h*h/(2*half)+grow,cx=-half+half/2+h*h/(2*half);
 // Arrêt exact sur l'axe x = 0 pour que les deux moitiés se rejoignent au sommet, même agrandies.
 const top=Math.acos(-cx/R),pts:T.Vector2[]=[];
 for(let i=0;i<=steps;i++){const a=Math.PI+(top-Math.PI)*i/steps;pts.push(new T.Vector2(i===steps?0:cx+R*Math.cos(a),spring+R*Math.sin(a)))}
 return pts;
}
function mirrored(left:T.Vector2[]){return [...left,...left.slice(0,-1).reverse().map(p=>new T.Vector2(-p.x,p.y))]}
function extrude(points:T.Vector2[],depth:number){return new T.ExtrudeGeometry(new T.Shape(points),{depth,bevelEnabled:false})}
function guardian(root:T.Object3D,m:ReturnType<typeof mats>,x:number){
 const V=VESTIBULE,z=V.wallFace;
 // Silhouette en ogive : socle, robe, épaules, capuche pointue. Lisible de face, même en petit.
 const half=[[1.05,.55],[.92,2.2],[.98,3.3],[.88,3.9],[.58,4.2],[.52,4.75],[.3,5.3],[0,5.65]];
 const outline=[...half.map(([a,b])=>new T.Vector2(a,b)),...half.slice(0,-1).reverse().map(([a,b])=>new T.Vector2(-a,b))];
 add(root,extrude(outline,.16),m.guardian,x,0,z);
 add(root,new T.BoxGeometry(2.4,.55,.24),m.facade,x,.275,z+.12);
 add(root,new T.BoxGeometry(2.5,.07,.26),m.brass,x,.58,z+.13);
 // Visage dans l'ombre de la capuche, deux braises pour yeux.
 add(root,new T.BoxGeometry(.5,.55,.05),m.hoodVoid,x,4.55,z+.185);
 for(const s of [-1,1])add(root,new T.IcosahedronGeometry(.055,0),m.eye,x+s*.12,4.6,z+.22);
 add(root,new T.BoxGeometry(1.08,.09,.06),m.brass,x,4.98,z+.19);
 // Épée plantée pointe au sol, mains sur le pommeau.
 add(root,new T.BoxGeometry(.17,2.4,.05),m.steel,x,1.9,z+.2);
 add(root,new T.BoxGeometry(.95,.12,.07),m.brass,x,3.12,z+.21);
 add(root,new T.BoxGeometry(.09,.4,.06),m.brass,x,3.38,z+.2);
 add(root,new T.IcosahedronGeometry(.1,0),m.brass,x,3.64,z+.2);
 for(const s of [-1,1])add(root,new T.BoxGeometry(.22,.2,.07),m.guardian,x+s*.15,3.42,z+.2);
}
function banner(root:T.Object3D,m:ReturnType<typeof mats>,x:number){
 const z=VESTIBULE.wallFace;
 const cloth=[new T.Vector2(-.7,0),new T.Vector2(0,.55),new T.Vector2(.7,0),new T.Vector2(.7,3.6),new T.Vector2(-.7,3.6)];
 add(root,extrude(cloth,.05),m.banner,x,1.75,z+.02);
 add(root,new T.BoxGeometry(1.8,.1,.1),m.brass,x,5.42,z+.1);
 const glyph=add(root,new T.TorusGeometry(.32,.05,4,12),m.brass,x,4.1,z+.1);glyph.rotation.z=Math.PI/4;
 add(root,new T.OctahedronGeometry(.13),m.brass,x,4.1,z+.1);
}
function rose(m:ReturnType<typeof mats>){
 const V=VESTIBULE,{x,y,r}=V.rose,z=V.wallFace+.3,glow=new T.Group();glow.name='vestibule-glow';
 const disc=add(glow,new T.CircleGeometry(r*.92,24),m.glass,x,y,z);
 add(glow,new T.RingGeometry(r*.72,r*.92,24),m.glassRim,x,y,z+.01);
 add(glow,new T.IcosahedronGeometry(r*.2,1),m.heart,x,y,z+.06);
 for(let i=0;i<8;i++){const a=i/8*Math.PI*2;add(glow,new T.IcosahedronGeometry(.09,0),m.heart,x+Math.cos(a)*r*.6,y+Math.sin(a)*r*.6,z+.05)}
 const light=new T.PointLight(0xffa257,30,18,2);light.position.set(0,4.6,-6.2);glow.add(light);
 // Faisceau de braise : la rosace « tombe » sur le sceau du sol et relie le point focal au chemin.
 // Additif, sans écriture de profondeur ni ombre : aucune collision, aucun masquage du HUD ou des ennemis.
 const from=new T.Vector3(x,y-.2,z+.1),to=new T.Vector3(V.seal.x,0,V.seal.z),len=from.distanceTo(to);
 const beamGeo=new T.CylinderGeometry(r*.8,r*1.35,len,14,4,true),fade:number[]=[];
 for(let i=0;i<beamGeo.attributes.position.count;i++){const k=.35+.65*(beamGeo.attributes.position.getY(i)/len+.5);fade.push(k,k*.8,k*.55)}
 beamGeo.setAttribute('color',new T.Float32BufferAttribute(fade,3));
 const beamMat=new T.MeshBasicMaterial({color:'#ff9f55',vertexColors:true,transparent:true,opacity:.075,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide});
 const beam=new T.Mesh(beamGeo,beamMat);beam.position.copy(from).add(to).multiplyScalar(.5);beam.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),from.clone().sub(to).normalize());
 beam.userData.volumetric=true;beam.renderOrder=2;glow.add(beam);
 // Poussière de braise en suspension dans le faisceau : profondeur et vie, très peu coûteuse.
 const motes=48,seedPos:number[]=[],dust=new Float32Array(motes*3);let s=91;const rnd=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296};
 for(let i=0;i<motes;i++)seedPos.push(rnd(),rnd(),rnd());
 const dustGeo=new T.BufferGeometry();dustGeo.setAttribute('position',new T.BufferAttribute(dust,3));
 const points=new T.Points(dustGeo,new T.PointsMaterial({color:'#ffd49a',size:.06,transparent:true,opacity:.85,blending:T.AdditiveBlending,depthWrite:false}));
 points.frustumCulled=false;glow.add(points);
 const drift=(t:number)=>{for(let i=0;i<motes;i++){const u=(seedPos[i*3]+t*.035)%1,a=seedPos[i*3+1]*Math.PI*2+t*.2,rad=(.2+seedPos[i*3+2]*.8)*(r*.8+(r*.55)*u);const p=from.clone().lerp(to,u);dust[i*3]=p.x+Math.cos(a)*rad;dust[i*3+1]=p.y+Math.sin(t*.7+i)*.08;dust[i*3+2]=p.z+Math.sin(a)*rad}dustGeo.attributes.position.needsUpdate=true};drift(0);
 const base={glass:m.glass.emissiveIntensity,rim:m.glassRim.emissiveIntensity,light:light.intensity};
 // Respiration lente de braise (4 s) avec un léger frémissement : le regard est attiré sans clignotement agressif.
 disc.onBeforeRender=()=>{const t=performance.now()/1000,k=1+.18*Math.sin(t*1.57)+.04*Math.sin(t*7.3);m.glass.emissiveIntensity=base.glass*k;m.glassRim.emissiveIntensity=base.rim*k;light.intensity=base.light*(.9+.1*k);beamMat.opacity=.075*k;drift(t)};
 return glow;
}
/** Construit le Seuil des Braises dans le groupe racine de la crypte. Renvoie le groupe animé. */
export function buildVestibule(root:T.Object3D){
 const V=VESTIBULE,m=mats(),group=new T.Group();group.name='vestibule-seuil';root.add(group);
 // Façade (face avant 2 cm derrière le mur pour éviter le scintillement) : ferme le vide au-dessus du mur nord et dessine l'ogive de la porte centrale.
 const left=archCurve(V.archHalf,V.archSpring,V.archApex);
 const facade=[new T.Vector2(-12,V.archSpring),...mirrored(left),new T.Vector2(12,V.archSpring),new T.Vector2(12,8.75),new T.Vector2(-12,8.75)];
 add(group,extrude(facade,.98),m.facade,0,0,-9.5);
 for(const s of [-1,1])add(group,new T.BoxGeometry(8,2.75,1),m.facade,s*16,7.375,-9);
 // Bandeau de laiton qui souligne l'ogive.
 const outer=archCurve(V.archHalf,V.archSpring,V.archApex,10,.28);
 const band=[...mirrored(outer),...mirrored(left).reverse()];
 add(group,extrude(band,.1),m.brass,0,0,V.wallFace+.3);
 add(group,new T.OctahedronGeometry(.2),m.eye,0,V.archApex+.34,V.wallFace+.42);
 // Cadre de la rosace.
 const {x,y,r}=V.rose;
 add(group,new T.TorusGeometry(r,.1,5,28),m.brass,x,y,V.wallFace+.34);
 add(group,new T.TorusGeometry(r*.3,.06,4,14),m.brass,x,y,V.wallFace+.37);
 for(let i=0;i<8;i++){const a=i/8*Math.PI*2+Math.PI/8,s=add(group,new T.BoxGeometry(.07,r*.7,.07),m.brass,x+Math.cos(a)*r*.62,y+Math.sin(a)*r*.62,V.wallFace+.36);s.rotation.z=a-Math.PI/2}
 for(const gx of V.guardians)guardian(group,m,gx);
 for(const bx of V.banners)banner(group,m,bx);
 // Au sol : liserés de laiton qui guident l'œil de l'entrée jusqu'à l'arche, et sceau de braise.
 for(const s of [-1,1])add(group,new T.BoxGeometry(.1,.02,14.6),m.brass,s*3.05,.075,-1);
 const {x:sx,z:sz}=V.seal;
 const ring=add(group,new T.RingGeometry(1.45,1.6,28),m.brass,sx,.08,sz);ring.rotation.x=-Math.PI/2;
 for(let i=0;i<8;i++){const a=i/8*Math.PI*2,ray=add(group,new T.BoxGeometry(.06,.02,.9),m.brass,sx+Math.cos(a)*.9,.075,sz+Math.sin(a)*.9);ray.rotation.y=-a+Math.PI/2}
 const ember=add(group,new T.CircleGeometry(.32,12),m.eye,sx,.081,sz);ember.rotation.x=-Math.PI/2;
 group.add(rose(m));
 return group.getObjectByName('vestibule-glow') as T.Group;
}
