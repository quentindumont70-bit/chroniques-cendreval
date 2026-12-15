import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {ImpactFeel,IMPACT,STOP_SCALE} from '../app/expedition3d/impact.ts';
import {swingCurve,weaponPose} from '../app/expedition3d/combat.ts';
import {makeWeapon} from '../app/expedition3d/scene.ts';
test('hitstop slows the whole simulation briefly, never freezes it, then lets time flow again',()=>{
 const f=new ImpactFeel(new T.Group());f.hit('crit');let sim=0,real=0;
 while(real<.2){const d=f.step(1/60);assert(d>0);sim+=d;real+=1/60}
 const lost=real-sim;assert(lost>IMPACT.crit.stop*.8&&lost<IMPACT.crit.stop);assert.equal(f.step(1/60),1/60);
 assert(STOP_SCALE>0&&IMPACT.crit.stop<=.1&&IMPACT.heavy.stop<=.1);
});
test('camera shake decays to rest and is skipped with reduced motion',()=>{
 const f=new ImpactFeel(new T.Group()),cam=new T.PerspectiveCamera();f.hit('heavy');f.apply(cam,1/60,false);
 assert.equal(cam.rotation.x,0);assert.equal(cam.rotation.y,0);
 const g=new ImpactFeel(new T.Group()),c2=new T.PerspectiveCamera();g.hit('heavy');g.apply(c2,1/60,true);assert(c2.rotation.x!==0||c2.rotation.y!==0);
 for(let i=0;i<60;i++)g.apply(c2,1/60,true);assert.equal(g.shake,0);
});
test('weapon trail follows melee swings, fades out, and stays off for the bow',()=>{
 const cam=new T.Group(),f=new ImpactFeel(cam),w=makeWeapon('blade');cam.add(w);w.scale.setScalar(.55);f.fit(w,'blade');
 for(let i=0;i<8;i++){w.rotation.z=i*.2;f.track(w,true,1/60)}assert(f.trail.visible);assert.equal(f.trail.parent,cam);
 const col=f.trail.geometry.attributes.color.array;assert(Math.max(...col)>1,'HDR color so the trail blooms');
 for(let i=0;i<20;i++)f.track(w,false,1/60);assert(!f.trail.visible);
 const b=makeWeapon('bow');f.fit(b,'bow');for(let i=0;i<8;i++)f.track(b,true,1/60);assert(!f.trail.visible);
 f.dispose();assert.equal(f.trail.parent,null);
});
test('swing curve winds up fast, overshoots the strike, and settles back',()=>{
 assert(Math.abs(swingCurve(0))<1e-9);assert(swingCurve(.22)>.99);assert(Math.max(...[.15,.2,.25].map(swingCurve))>1);assert(swingCurve(1)<1e-9);
 const rest=weaponPose('blade',0,.5,0,false,true);assert.equal(rest.x,.38);
});
