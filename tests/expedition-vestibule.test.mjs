import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {buildVestibule,VESTIBULE,archCurve} from '../app/expedition3d/vestibule.ts';
import {canStand,floorAt,moveBody,sight,solids,places} from '../app/expedition3d/world.ts';
function build(){const root=new T.Group();const glow=buildVestibule(root);root.updateMatrixWorld(true);return{root,glow}}
function walk(p,to){for(let i=0;i<2500;i++){const dx=to.x-p.x,dz=to.z-p.z,d=Math.hypot(dx,dz);if(d<.13)return true;moveBody('crypt',p,dx/d*.07,dz/d*.07,false);p.y=floorAt('crypt',p.x,p.z,p.y)}return false}
test('vestibule decor never intrudes into the walkable space',()=>{
 const {root}=build();let meshes=0;
 root.traverse(o=>{if(!(o instanceof T.Mesh)||o.userData.volumetric)return;meshes++;const b=new T.Box3().setFromObject(o);
  const flushFloor=b.max.y<=.1,againstWall=b.max.z<=VESTIBULE.wallFace+VESTIBULE.relief+1e-6,outOfReach=b.min.y>=VESTIBULE.archSpring-1e-6;
  assert(flushFloor||againstWall||outOfReach,`${o.geometry.type} at y ${b.min.y.toFixed(2)}..${b.max.y.toFixed(2)} z ${b.max.z.toFixed(2)} blocks the player`)});
 assert(meshes>40);
});
test('vestibule adds no collision and keeps every route from the entrance',()=>{
 const before=solids('crypt',false).length;build();assert.equal(solids('crypt',false).length,before);
 for(const to of [{x:0,z:-14},{x:12,z:1},{x:-14,z:1},{x:-4,z:2.9}]){const p={x:0,y:0,z:3};assert(walk(p,to),`route to ${to.x},${to.z}`)}
 assert(canStand('crypt',0,0,VESTIBULE.wallFace+.33,false));
});
test('ember rose is the focal point seen from the entrance and the rest fire',()=>{
 const {glow}=build(),{x,y}=VESTIBULE.rose,rose={x,y,z:VESTIBULE.wallFace+.3};
 assert.equal(glow.name,'vestibule-glow');assert(glow.children.some(c=>c instanceof T.PointLight));
 const fire=places.crypt.find(p=>p.id==='cryptfire'),exit=places.crypt.find(p=>p.id==='exit');
 for(const eye of [{x:exit.x,y:1.6,z:exit.z},{x:fire.x,y:1.6,z:fire.z}]){assert(sight('crypt',eye,rose,false));
  // Visible dans un champ vertical de 72° sans lever la tête (iPhone paysage compris).
  const up=Math.atan2(rose.y-eye.y,Math.hypot(rose.x-eye.x,rose.z-eye.z))*180/Math.PI;assert(up<30,`rose at ${up.toFixed(1)}° above the horizon`)}
});
test('pointed arch meets on the axis and leaves the doorway clear',()=>{
 const left=archCurve(VESTIBULE.archHalf,VESTIBULE.archSpring,VESTIBULE.archApex);
 assert.equal(left.at(-1).x,0);assert(Math.abs(left.at(-1).y-VESTIBULE.archApex)<1e-9);assert(Math.abs(left[0].x+VESTIBULE.archHalf)<1e-9);
 // À 1 m du chambranle, l'ogive reste au-dessus de 5 m : saut et caméra passent sans accrocher.
 const at=x=>{for(let i=1;i<left.length;i++)if(left[i].x>=x){const a=left[i-1],b=left[i];return a.y+(b.y-a.y)*(x-a.x)/(b.x-a.x)}};
 assert(at(-3)>5,`arch at x=-3 is ${at(-3)}`);
});
test('ember glow breathes without disappearing',()=>{
 const {glow}=build();const disc=glow.children.find(c=>c instanceof T.Mesh&&c.geometry.type==='CircleGeometry');const light=glow.children.find(c=>c instanceof T.PointLight);
 const seen=[];for(let i=0;i<40;i++){disc.onBeforeRender();seen.push(disc.material.emissiveIntensity,light.intensity)}
 assert(seen.every(v=>Number.isFinite(v)&&v>1));
 const beam=glow.children.find(c=>c.userData.volumetric);assert(beam&&beam.material.depthWrite===false&&beam.material.opacity<.15);
 const dust=glow.children.find(c=>c instanceof T.Points);assert([...dust.geometry.attributes.position.array].every(Number.isFinite));
});
