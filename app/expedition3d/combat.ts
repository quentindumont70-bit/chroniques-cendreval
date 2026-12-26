import type {WeaponId} from './arsenal.ts';
export type BossMove='slam'|'sweep'|'storm'|'cross';
export const BOSS_MOVES={slam:{name:'Marteau · onde au sol',wind:1.35,recover:1.65,range:6,damage:32,magic:false},sweep:{name:'Marteau · grand balayage',wind:1.05,recover:1.1,range:4.5,damage:28,magic:false},storm:{name:'Foudre · trois impacts annoncés',wind:1.25,recover:1.35,range:18,damage:24,magic:true},cross:{name:'Lames · croix de foudre',wind:.8,recover:.95,range:4.2,damage:25,magic:true}} as const;
export function nextBossMove(phase:number,sequence:number):BossMove{return phase===1?(['slam','sweep','slam'] as const)[sequence%3]:(['storm','cross','cross'] as const)[sequence%3]}
export function bossMoveHits(move:BossMove,distance:number,height:number,front:number){const m=BOSS_MOVES[move];if(distance>m.range)return false;if(move==='slam')return height<.55;if(move==='sweep'||move==='cross')return height<3&&front>-.15;return true}
/** Wind-up, contact, follow-through; no random shake and no framerate-dependent motion. */
/** Courbe de frappe : départ sec avec léger dépassement (l'impact se lit tout de suite), puis retour lent et lourd. */
export function swingCurve(progress:number){const p=Math.min(1,Math.max(0,progress)),hit=.22;
 if(p<hit){const t=p/hit-1,c=1.7;return 1+(c+1)*t*t*t+c*t*t}
 const t=(p-hit)/(1-hit);return (Math.cos(t*Math.PI)+1)/2}
export function weaponPose(id:WeaponId,remaining:number,duration:number,charge:number,guard:boolean,motion=true){const progress=Math.min(1,Math.max(0,1-remaining/Math.max(.01,duration))),arc=remaining>0?swingCurve(progress):0,contact=remaining>0?swingCurve(Math.min(1,progress*1.25)):0;const heavy=id==='hammer'||id==='ember',thrust=id==='spear',ranged=id==='bow'||id==='catalyst';return{x:.38+(thrust?0:arc*(heavy?-.25:.22)),y:-.43+(heavy?arc*.2:-arc*.09),z:-.64-(thrust?contact*.75:ranged?-arc*.12:0),rx:-.2+(ranged?arc*.15:heavy?-arc*1.5:arc*1.1)-charge*.8,ry:motion&&!ranged&&!thrust?arc*.35:0,rz:guard?-.8:thrust?-.15:heavy?arc*.45:-arc*.9}}
