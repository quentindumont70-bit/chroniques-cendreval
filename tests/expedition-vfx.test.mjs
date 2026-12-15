import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {HitSparks,TORCHES,buildTorches,buildGroundMist,MIST,TORCH_FRAME_COUNT} from '../app/expedition3d/vfx.ts';
import {BRIDGE,places,spawns,canStand,ground} from '../app/expedition3d/world.ts';
test('hit sparks burst, fall, cool down and vanish within a second',()=>{
 const root=new T.Group(),s=new HitSparks(root);s.burst(0,1,0,'crit');assert(s.alive()>=20);
 const y0=[...s.points.geometry.attributes.position.array];for(let i=0;i<6;i++)s.step(.05);
 const pos=s.points.geometry.attributes.position.array;let moved=0;for(let i=0;i<pos.length;i++)if(pos[i]!==y0[i])moved++;assert(moved>=20);
 for(let i=0;i<20;i++)s.step(.05);assert.equal(s.alive(),0);assert([...s.points.geometry.attributes.color.array].every(v=>v===0));
});
test('spark pool is bounded and recycles under heavy combat',()=>{
 const s=new HitSparks(new T.Group());for(let i=0;i<50;i++)s.burst(i,1,0,i%2?'hit':'magic');assert(s.alive()<=s.capacity);
 assert([...s.points.geometry.attributes.position.array].every(Number.isFinite));
});
test('torches line the path without blocking it, the bridge or anything interactive',()=>{
 for(const [x,z] of TORCHES){assert(Math.abs(x)>4,'off the road');assert(!(z>BRIDGE.z-BRIDGE.d/2-1&&z<BRIDGE.z+BRIDGE.d/2+1),'not on the bridge');
  for(const p of [...places.valley,...spawns.valley])assert(Math.hypot(p.x-x,p.z-z)>1.2,`torch ${x},${z} sits on ${p.id}`);
  assert(canStand('valley',0,ground('valley',0,z),z,false),'road stays walkable')}
 const root=new T.Group(),glow=buildTorches(root);assert.equal(glow.children.length,TORCHES.length);glow.children[0].onBeforeRender();
 const flames=root.getObjectByName('valley-torches').children.filter(o=>o.name==='torch-flame');
 assert.equal(flames.length,TORCHES.length);const atlas=flames[0].material.map;
 assert(flames.every(f=>f.material.map===atlas&&f.material.alphaTest===.5));
 assert.equal(atlas.image.width,12*TORCH_FRAME_COUNT);assert.equal(atlas.image.height,22);
 assert(atlas.image.data.some((v,i)=>i%4===3&&v===255));assert.equal(atlas.repeat.x,1/TORCH_FRAME_COUNT);
});
test('ground mist stays low, faint and out of the guardian arena',()=>{
 assert(MIST.crypt.z-MIST.crypt.d/2>-29,'mist stops before the boss gate');
 for(const zone of ['crypt','cistern']){const g=buildGroundMist(new T.Group(),zone);assert(g);
  for(const p of g.children){assert(p.position.y<.9,'below the knees and telegraph height');assert(p.material.opacity<.2);assert.equal(p.material.depthWrite,false)}
  g.children[0].onBeforeRender()}
 assert.equal(buildGroundMist(new T.Group(),'valley'),null);
});
test('wind, clouds and river glints animate without touching gameplay',async()=>{
 const {bringWind,clouds,riverGlints,swayInstanced}=await import('../app/expedition3d/living.ts');
 const root=new T.Group();const crowns=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshStandardMaterial(),3),grass=new T.InstancedMesh(new T.ConeGeometry(.11,.48,4),new T.MeshStandardMaterial(),3),rocks=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial(),3);root.add(crowns,grass,rocks);
 assert.equal(bringWind(root),2);assert.equal(bringWind(root),0,'never wraps the same mesh twice');assert(!rocks.userData.sway);
 const shader={uniforms:{},vertexShader:'#include <begin_vertex>'};crowns.material.onBeforeCompile(shader);assert(shader.vertexShader.includes('uWind'));
 const sky=clouds();assert(sky.children.length>=9);sky.children[0].children[0].onBeforeRender();for(const c of sky.children)assert(c.position.y>40,'clouds stay high');
 const g=riverGlints();g.onBeforeRender();assert([...g.geometry.attributes.color.array].every(Number.isFinite));
});
