import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {grainRatio,grainEnabled,GRAIN_LINES,applyLook,LOOK} from '../app/expedition3d/look.ts';
import {pixelRatio} from '../app/expedition3d/controls.ts';
const screens=[[956,440,3],[440,956,3],[1920,1080,1],[2560,1440,1],[1280,720,1],[3840,2160,1.5],[393,852,3]];
test('pixel grain never costs more than the previous pixel budget',()=>{
 for(const q of Object.keys(GRAIN_LINES))for(const s of [.7,1,1.25])for(const [w,h,d] of screens){const r=grainRatio(w,h,d,s,q);assert(r>0&&r<=pixelRatio(w,h,d,s)+1e-9,`${q} ${w}x${h}`)}
});
test('pixel grain uses whole physical pixels and stays near its target lines',()=>{
 for(const q of ['Fluide','Équilibré'])for(const [w,h,d] of screens){const r=grainRatio(w,h,d,1.25,q),factor=d/r;
  if(r<pixelRatio(w,h,d,1.25)-1e-9)continue;
  assert(Math.abs(factor-Math.round(factor))<1e-9,`${q} ${w}x${h} factor ${factor}`);assert(h*r<=GRAIN_LINES[q]*1.25,`${q} ${w}x${h} lines ${h*r}`)}
});
test('Détaillé keeps the smooth native render, other qualities get the grain',()=>{
 assert(!grainEnabled('Détaillé'));assert(grainEnabled('Équilibré'));assert(grainEnabled('Fluide'));
 for(const [w,h,d] of screens)assert.equal(grainRatio(w,h,d,1.25,'Détaillé'),pixelRatio(w,h,d,1.25));
});
test('zone looks set sky, fog and lights without adding anything solid',()=>{
 for(const zone of ['valley','crypt','cistern']){const scene=new T.Scene(),root=new T.Group();scene.add(root);
  const hemi=new T.HemisphereLight(),sun=new T.DirectionalLight();root.add(hemi,sun);
  const wall=new T.Mesh(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({color:'#7b8077'}));wall.position.z=-46;root.add(wall);
  const dome=applyLook(scene,root,zone);
  assert.equal(scene.fog.density,LOOK[zone].fogDensity);assert.equal(hemi.intensity,LOOK[zone].hemi[2]);assert.equal(sun.intensity,LOOK[zone].sun[1]);
  if(zone==='valley'){assert(dome&&dome.material.depthWrite===false&&dome.material.fog===false);assert.equal(wall.material.color.getHexString(),'5b6474');assert.equal(wall.material.fog,false);
   assert(root.getObjectByName('valley-ridges'));const pollen=root.getObjectByName('valley-pollen');pollen.onBeforeRender();assert([...pollen.geometry.attributes.position.array].every(Number.isFinite));
   assert(root.children.filter(o=>o instanceof T.Mesh&&o.material.emissiveIntensity>1.5).length>=9);
   // Le ciel reste dans le plan lointain de la caméra (180) depuis tout le terrain jouable.
   assert(dome.geometry.parameters.radius+Math.hypot(34,53)<180)}
  else assert.equal(dome,null);
 }
});
test('post-processing grades every zone and only blooms true light sources',async()=>{
 const {GRADES,BLOOM_THRESHOLD}=await import('../app/expedition3d/post.ts');
 for(const zone of ['valley','crypt','cistern']){const g=GRADES[zone];assert(g,zone);assert(g.shadowSaturation<g.saturation&&g.maxChroma>0&&g.maxChroma<.75&&g.dither<=.3);assert(g.levels>=16&&g.vignette<.7&&g.saturation<1.3&&g.outline>0&&g.outline<=1);for(const v of [...g.shadow,...g.light])assert(v>.7&&v<1.25)}
 // Un télégraphe ou un matériau diffus (≤ 1 en linéaire) ne déborde pas : seuls les émissifs forts brillent.
 assert(BLOOM_THRESHOLD>1);
});
