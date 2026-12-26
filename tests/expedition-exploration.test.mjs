import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sim,enemy,frames} from './support/expedition-harness.mjs';
import {fresh,decode} from '../app/expedition3d/progress.ts';
import {TRIALS,startTrial,trialSpawns,advanceTrial} from '../app/expedition3d/encounters.ts';
import {PROJECTS,buildProject,villageRest,hearRumor,npcPosition} from '../app/expedition3d/village.ts';
import {discoverPlaces,walkingRoute,knownPlace,findPlace,chapterGuide,questDestinations} from '../app/expedition3d/navigation.ts';
import {places,canStand,ground,moveBody} from '../app/expedition3d/world.ts';
import {dialogue} from '../app/expedition3d/story.ts';
import {buildWorld,disposeWorld} from '../app/expedition3d/scene.ts';

test('three trials each have two waves, exclusive ownership and an exact-once finale',()=>{for(const id of Object.keys(TRIALS)){const p=fresh();assert(startTrial(p,id));assert(!startTrial(p,id));assert(!startTrial(p,Object.keys(TRIALS).find(k=>k!==id)));assert(!advanceTrial(p,id));for(let wave=1;wave<=2;wave++){const spawns=trialSpawns(p,id);assert(spawns.length>=2);p.dead.push(...spawns.map(s=>s.id));assert(advanceTrial(p,id));assert.equal(p.trials[id],wave+1)}const gold=p.gold;assert(!advanceTrial(p,id));assert.equal(p.gold,gold);assert.equal(p.talent,1);assert.equal(p.ore,TRIALS[id].ore)}});
test('trial actor positions are walkable and do not spawn in the cistern chasm',()=>{for(const id of Object.keys(TRIALS)){const p=fresh(),trial=TRIALS[id];for(const stage of [1,2]){p.trials[id]=stage;for(const e of trialSpawns(p,id)){const y=ground(trial.zone,e.x,e.z);assert(y> -5);assert(canStand(trial.zone,e.x,y,e.z,true),e.id)}}}});
test('active trial kills survive decoding and only remaining foes respawn',()=>{const p=fresh();startTrial(p,'orchard');const first=trialSpawns(p,'orchard')[0];p.dead.push(first.id);const q=decode(JSON.stringify(p));assert.equal(q.trials.orchard,1);assert.equal(trialSpawns(q,'orchard').length,1);assert(!trialSpawns(q,'orchard').some(e=>e.id===first.id));assert(!advanceTrial(q,'orchard'))});
test('engine advances waves, applies rewards once, and never duplicates a spawned wave',()=>{const g=sim();g.p.zone='crypt';startTrial(g.p,'vigil');g.spawnTrialWave('vigil');g.spawnTrialWave('vigil');assert.equal(g.enemies.length,2);for(const e of [...g.enemies]){e.hp=0;g.kill(e)}assert.equal(g.p.trials.vigil,2);assert.equal(g.enemies.filter(e=>e.hp>0).length,3);for(const e of g.enemies.filter(e=>e.hp>0)){e.hp=0;g.kill(e)}assert.equal(g.p.trials.vigil,3);assert(g.p.talent>=1);const gold=g.p.gold;g.kill(g.enemies[0]);assert.equal(g.p.gold,gold)});
test('village projects require both trades restored and sufficient resources',()=>{const p=fresh();p.gold=500;p.ore=20;assert(!buildProject(p,'garden'));p.apothecary=true;p.forgeOpen=true;assert(buildProject(p,'garden'));assert.equal(p.gold,465);assert(!buildProject(p,'garden'));p.gold=0;assert(!buildProject(p,'lanterns'));assert.equal(p.ore,20);assert(!buildProject(p,'unknown'))});
test('all village projects have concrete persistent effects without duplicated talent',()=>{const p=fresh();Object.assign(p,{gold:500,ore:30,apothecary:true,forgeOpen:true,smith:2,rescue:3});for(const id of Object.keys(PROJECTS))assert(buildProject(p,id));assert.equal(p.talent,1);p.potions=0;p.tonic=0;villageRest(p);assert.equal(p.potions,4);assert.equal(p.tonic,1);villageRest(p);assert.equal(p.potions,4);assert(!buildProject(p,'memorial'));const q=decode(JSON.stringify(p));assert.equal(q.villageProjects.length,3);assert.equal(q.talent,1)});
test('NPC rumors are learned once and persist with a valid destination',()=>{const p=fresh();const d=dialogue(p,'mara');assert(d.choices.some(c=>c.id==='rumor-flight'));const r=hearRumor(p,'flight');assert(r);assert(findPlace(r.place));assert(!hearRumor(p,'flight'));assert(!dialogue(p,'mara').choices.some(c=>c.id==='rumor-flight'));assert(decode(JSON.stringify(p)).rumors.includes('flight'))});
test('village routines stay close to authored anchors and leave the smith at his forge',()=>{const p=fresh();for(let t=0;t<300;t++){const spot=npcPosition('mara',6,24,t,p);assert(Math.hypot(spot.x-6,spot.z-24)<1.3);assert(canStand('valley',spot.x,ground('valley',spot.x,spot.z),spot.z,true))}assert.deepEqual(npcPosition('rune',-5,19,40,p),{x:-5,z:19,moving:false})});
test('discovery reveals nearby places, preserves distant secrets and never duplicates IDs',()=>{const p=fresh();discoverPlaces(p);assert(knownPlace(p,'vey'));assert(!knownPlace(p,'highrelic'));assert(!knownPlace(p,'hollow'));const size=p.knownPlaces.length;discoverPlaces(p);assert.equal(p.knownPlaces.length,size);assert(knownPlace(p,'hearth'))});
test('walking route traverses both bridge approaches without crossing the parapets',()=>{const p=fresh();Object.assign(p,{x:0,z:18,y:ground('valley',0,18)});const route=walkingRoute(p,{id:'test',name:'north bank',x:0,z:-10,kind:'memory'});assert(route.length>2);assert(route.some(v=>v.y>=1.79));for(let i=1;i<route.length;i++){const before={...route[i-1]},next=route[i];moveBody('valley',before,next.x-before.x,next.z-before.z,false);assert(Math.hypot(before.x-next.x,before.z-next.z)<.1)}});
test('route respects closed boss gate and finds passage after unlocking',()=>{const p=fresh();Object.assign(p,{zone:'crypt',x:0,z:-26,y:0});const target=places.crypt.find(t=>t.id==='reward');assert.equal(walkingRoute(p,target).length,0);p.gate=true;assert(walkingRoute(p,target).length>0)});
test('walking guidance never invents a bridge over the flight chasm',()=>{const p=fresh();Object.assign(p,{zone:'cistern',x:0,z:-12,y:0});assert.equal(walkingRoute(p,places.cistern.find(t=>t.id==='tovin')).length,0)});
test('tracking another zone guides to its portal and clearing removes the route',()=>{const g=sim();g.trackPlace('tovin');assert.equal(g.p.trackedPlace,'tovin');assert(g.navigationHint.includes('Descendre dans la citerne'));g.trackPlace('');assert.equal(g.navigationRoute.length,0);assert.equal(g.p.trackedPlace,'')});
test('save rejects unknown projects, targets, rumors, foes and multiple active trials',()=>{const p=decode(JSON.stringify({...fresh(),trials:{orchard:1,drowned:2,unknown:3},villageProjects:['garden','unknown'],rumors:['flight','unknown'],seenFoes:['boss','fake'],knownPlaces:['hearth','fake'],trackedPlace:'fake'}));assert.deepEqual(p.trials,{orchard:1});assert.deepEqual(p.villageProjects,['garden']);assert.deepEqual(p.rumors,['flight']);assert.deepEqual(p.seenFoes,['boss']);assert.equal(p.trackedPlace,'');assert.deepEqual(p.knownPlaces,['hearth'])});
test('reconstruction models retain independently switchable roots after scenery batching',()=>{const world=buildWorld(new T.Scene(),'valley');for(const id of Object.keys(PROJECTS)){const root=world.root.getObjectByName('project-'+id);assert(root);assert(root.children.length>0);root.visible=false}assert(world.markers.get('trial-orchard').userData.trial);disposeWorld(world.root)});

test('chapter guide follows the playable story without marking a closed boss reward',()=>{
 const p=fresh(),step=()=>chapterGuide(p)?.id;
 assert.equal(step(),'entrance');
 const route=walkingRoute(p,findPlace(step()).place);
 assert(route.length>2);
 assert(route.some(point=>point.y>=1.79&&point.z>-2&&point.z<10));
 p.zone='crypt';assert.equal(step(),'seal');
 p.gate=true;assert.equal(step(),undefined);
 assert(!questDestinations(p).some(q=>q.id==='reward'));
 p.dead.push('boss');assert.equal(step(),'reward');
 p.bossLoot=true;assert.equal(step(),'village');
 p.finished=true;assert.equal(step(),undefined);
});
test('cistern guidance identifies the traversal prerequisite and does not invent a walking route over the chasm',()=>{
 const p=fresh();Object.assign(p,{zone:'cistern',x:0,z:-12,y:0});
 assert.equal(chapterGuide(p).id,'wings');
 p.flight=true;assert.equal(chapterGuide(p).id,'tovin');
 assert.equal(questDestinations(p).filter(q=>q.id==='tovin').length,1);
 assert.deepEqual(walkingRoute(p,findPlace('tovin').place),[]);
});
