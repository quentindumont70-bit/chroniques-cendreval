import test from 'node:test';
import assert from 'node:assert/strict';
import {ground,floorAt,moveBody,canStand,sight,places,spawns} from '../app/expedition3d/world.ts';
import {HERBS} from '../app/alchemy.ts';
import {fresh,decode,rewardBoss,finish,gainXp,SAVE_KEY} from '../app/expedition3d/progress.ts';
function walk(zone,p,to,gate=false){for(let i=0;i<2500;i++){const dx=to.x-p.x,dz=to.z-p.z,d=Math.hypot(dx,dz);if(d<.13)return true;moveBody(zone,p,dx/d*.07,dz/d*.07,gate);p.y=floorAt(zone,p.x,p.z,p.y)}return false}
test('village to castle is traversable over a genuinely elevated bridge',()=>{const p={x:0,y:0,z:31};assert(walk('valley',p,{x:0,z:4}));assert.equal(p.y,1.8);assert(walk('valley',p,{x:0,z:-47}));assert(p.y>3.5)});
test('bridge supports both upper and lower routes and blocks its side',()=>{assert.equal(floorAt('valley',0,4,1.8),1.8);assert.equal(floorAt('valley',0,4,-1.5),-1.5);assert(canStand('valley',0,-1.5,4,false));assert(!canStand('valley',0,.1,4,false));const p={x:-6,z:4,y:ground('valley',-6,4)};assert(walk('valley',p,{x:0,z:4}));assert(p.y<0)});
test('east gallery can be reached from entrance via its door and ramp',()=>{const p={x:0,y:0,z:3};assert(walk('crypt',p,{x:12,z:1}));assert(walk('crypt',p,{x:12,z:-25}));assert.equal(p.y,3)});
test('western reliquary is reachable and boss gate really blocks traversal',()=>{const p={x:0,y:0,z:3};assert(walk('crypt',p,{x:-14,z:1}));assert(walk('crypt',p,{x:-14,z:-23}));const q={x:0,y:0,z:-23};assert(!walk('crypt',q,{x:0,z:-40}));assert(walk('crypt',q,{x:0,z:-40},true))});
test('walls and closed gate block ranged sight, raised gate allows it',()=>{const a={x:0,y:1.6,z:-23},b={x:0,y:1.6,z:-40};assert(!sight('crypt',a,b,false));assert(sight('crypt',a,b,true));assert(!sight('crypt',{x:0,y:1.6,z:-18},{x:14,y:1.6,z:-18},true))});
test('swept movement cannot tunnel through a wall even with a large displacement',()=>{const p={x:0,y:0,z:-18};moveBody('crypt',p,40,0,false);assert(p.x<8);assert(canStand('crypt',p.x,p.y,p.z,false))});
test('boss reward and conclusion cannot be claimed twice or before the boss',()=>{const p=fresh();assert(!rewardBoss(p));assert(!finish(p));p.dead.push('boss');assert(rewardBoss(p));const gold=p.gold;assert(!rewardBoss(p));assert.equal(p.gold,gold);assert(finish(p));assert(!finish(p));assert.equal(p.gold,gold+100)});
test('3D save is separate and preserves valid bridge and gallery positions',()=>{assert(!SAVE_KEY.startsWith('cendreval-'));const p=fresh('arcane');p.x=0;p.z=4;p.y=1.8;assert.equal(decode(JSON.stringify(p)).y,1.8);p.zone='crypt';p.x=12;p.z=-25;p.y=3;assert.equal(decode(JSON.stringify(p)).y,3)});
test('corrupt save data cannot create unknown equipment or invalid coordinates',()=>{const p=decode(JSON.stringify({...fresh(),x:100000,gold:-100,mana:900,oil:800,dead:['hacked','boss'],gear:['hacked'],equipped:'hacked',talentMight:999,finished:true,bossLoot:false}));assert(p.x<=33);assert.equal(p.gold,0);assert.equal(p.mana,100);assert.equal(p.oil,9);assert.equal(p.equipped,'pilgrim');assert.equal(p.talentMight,3);assert.equal(p.finished,false);assert.throws(()=>decode('{}'))});
test('level thresholds grant real talent points',()=>{const p=fresh();gainXp(p,110);assert.equal(p.level,3);assert.equal(p.talent,2);assert.equal(p.xp,5)});
test('all class choices round trip and all gameplay locations have finite heights',()=>{for(const id of ['blade','bow','arcane','hex','cantor','reaver'])assert.equal(decode(JSON.stringify(fresh(id))).classId,id);for(const p of places.valley.filter(p=>p.kind==='herb'))assert.equal(p.name,HERBS[p.index].name);for(const zone of ['valley','crypt'])for(const p of [...places[zone],...spawns[zone]])assert(Number.isFinite(ground(zone,p.x,p.z)))});

import * as THREE from 'three';
import {Expedition} from '../app/expedition3d/game.ts';
import {actor,buildWorld,disposeWorld} from '../app/expedition3d/scene.ts';
// Run real gameplay methods with a renderer-free scene: this validates simulation,
// not WebGL rendering or browser input events.
function simulation(id='blade'){
 const g=Object.create(Expedition.prototype);
 Object.assign(g,{p:fresh(id),scene:new THREE.Scene(),enemies:[],bolts:[],fx:[],keys:new Set(),touches:new Map(),stick:{x:0,y:0},cooldowns:[0,0,0],paused:false,attackCd:0,swing:0,guardTime:0,guarding:false,dodgeTime:0,dodgeBurst:0,vy:0,pitch:0,locked:null,elapsed:0,noticeTime:0,saveTime:0,sound:false,world:{markers:new Map([...places.valley,...places.crypt].map(p=>[p.id,new THREE.Group()])),gates:[]},save(){},emit(){},pause(){this.paused=true}});
 return g;
}
function enemy(g,kind='sentinel',id='v1',x=0,z=29){const model=actor(kind),max=kind==='boss'?400:90;const e={id,kind,x,y:0,z,hp:max,max,wind:0,recover:0,flash:0,phase:1,model,expose:0,home:{x,z}};g.enemies.push(e);g.scene.add(model.root);return e}
test('melee, skills and class marks deal damage, with cooldown and resource gates',()=>{const g=simulation(),e=enemy(g);e.hp=e.max=1000;g.attack();assert(e.hp<1000);const hp=e.hp;g.attack();assert.equal(e.hp,hp);g.skill(1);assert(e.affliction);assert.equal(g.p.mana,82);const marked=e.hp;g.skill(1);assert.equal(e.hp,marked);g.attackCd=0;g.attack();assert.equal(e.affliction.remaining,0);assert(e.hp<marked)});
test('perfect parry staggers, ordinary guard reduces damage, and exhausted guard fails',()=>{const g=simulation(),e=enemy(g);g.guarding=true;g.guardTime=.1;g.hurt(30,e);assert.equal(g.p.hp,100);assert.equal(g.p.perfectDefenses,1);assert(e.recover>0);g.guardTime=1;g.hurt(30,e);const lost=100-g.p.hp;assert(lost>0&&lost<12);g.p.stamina=0;g.hurt(30,e);assert(g.p.hp<100-lost-15)});
test('projectiles travel before impact and cannot damage through the crypt wall',()=>{const g=simulation('arcane');const e=enemy(g,'sentinel','v1',0,25);g.attack();assert.equal(e.hp,90);assert(g.bolts.length>0);for(let i=0;i<30;i++)g.tick(1/60);assert(e.hp<90);const h=simulation('arcane');h.p.zone='crypt';h.p.x=0;h.p.z=-18;h.p.yaw=-Math.PI/2;const hidden=enemy(h,'archer','c2',12,-18);h.attack();for(let i=0;i<60;i++)h.tick(1/60);assert.equal(hidden.hp,90)});
test('boss phase switches exactly once to two visible weapons and death rewards once',()=>{const g=simulation();g.p.zone='crypt';g.p.z=-34;g.p.gate=true;const boss=enemy(g,'boss','boss',0,-40);boss.hp=199;g.tick(1/60);assert.equal(boss.phase,2);assert(boss.model.second.visible);assert(boss.model.weapon.visible);const weapon=boss.model.weapon;g.tick(1/60);assert.equal(boss.model.weapon,weapon);boss.hp=0;g.kill(boss);const gold=g.p.gold;g.kill(boss);assert.equal(g.p.gold,gold);assert.equal(g.p.dead.filter(id=>id==='boss').length,1)});
test('pause freezes combat, mana, statuses and world position at frame boundary',()=>{const g=simulation();g.paused=true;g.p.mana=20;g.cooldowns=[4,5,6];g.keys.add('KeyW');const before=JSON.stringify(g.p);for(let i=0;i<120;i++)g.advance(1/60);assert.equal(before,JSON.stringify(g.p));assert.deepEqual(g.cooldowns,[4,5,6]);g.paused=false;g.advance(1/30);assert(g.p.z<31);assert(g.p.mana>20);assert(g.cooldowns[0]<4)});
test('world scene contains finite geometry and both zones release their root',()=>{for(const zone of ['valley','crypt']){const scene=new THREE.Scene(),w=buildWorld(scene,zone);let meshes=0;w.root.traverse(o=>{if(o instanceof THREE.Mesh){meshes++;const a=o.geometry.getAttribute('position');for(let i=0;i<a.count;i++){assert(Number.isFinite(a.getX(i)));assert(Number.isFinite(a.getY(i)));assert(Number.isFinite(a.getZ(i)));}}});assert(meshes>50);assert.equal(w.markers.size,places[zone].length);disposeWorld(w.root);assert.equal(scene.children.length,0)}});

test('lifting the seal opens the west shortcut as well as the boss gate',()=>{const p={x:-14,y:0,z:-22};assert(!walk('crypt',p,{x:0,z:-22},false));assert(walk('crypt',p,{x:0,z:-22},true))});

test('the first hound has a readable windup, then a short perfect-parry cue',()=>{
 const g=simulation();Object.assign(g.p,{x:4,z:-9.45,y:ground('valley',4,-9.45)});
 const e=enemy(g,'hound','v1',4,-11);e.y=ground('valley',4,-11);
 g.advance(1/60);
 assert(e.wind>=.88);assert.equal(g.firstCombatCue(),'windup');
 let step=0;
 while(g.firstCombatCue()!=='parry'&&step++<70)g.advance(1/60);
 assert.equal(g.firstCombatCue(),'parry');
 g.startGuard();
 for(let i=0;i<16;i++)g.advance(1/60);
 assert.equal(g.p.hp,100);
 assert.equal(g.p.perfectDefenses,1);
 assert(e.stun>0);assert(g.riposte>0);assert.equal(g.firstCombatCue(),null);
 g.stopGuard();
 const hp=e.hp;g.attack();assert(hp-e.hp>=35);
});
test('the warning does not show outside the hound’s reach, behind the player or while paused',()=>{
 const g=simulation();Object.assign(g.p,{x:4,z:-9.5,y:ground('valley',4,-9.5)});
 const e=enemy(g,'hound','v1',4,-11);e.y=ground('valley',4,-11);e.wind=.1;
 assert.equal(g.firstCombatCue(),'parry');
 g.p.yaw=Math.PI;assert.equal(g.firstCombatCue(),null);
 g.p.yaw=0;g.p.z=-6;assert.equal(g.firstCombatCue(),null);
 g.p.z=-9.5;g.paused=true;assert.equal(g.firstCombatCue(),null);
});
test('first hound offers the Croc once and the equipped relic boosts only the next strike',()=>{
 const g=simulation(),e=enemy(g,'hound','v1');e.hp=0;g.kill(e);
 assert.equal(g.notice,'Butin rare · Croc de la meute');
 assert.equal(g.p.relic,'pilgrim');assert.equal(g.p.relics.filter(id=>id==='fang').length,1);
 g.kill(e);assert.equal(g.p.foesDefeated,1);
 g.equipRelic('fang');assert.equal(decode(JSON.stringify(g.p)).relic,'fang');
 const target=enemy(g,'sentinel','v2'),delivered=[];
 g.hit=(_enemy,base)=>delivered.push(base);
 g.dodge();g.dodgeTime=0;g.attack();g.attackCd=0;g.attack();
 assert.equal(target.hp,target.max);assert.deepEqual(delivered,[26.4,22]);
});
