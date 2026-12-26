import type {Progress} from './progress.ts';
import {places,floorAt,moveBody,sight,type Zone,type Place} from './world.ts';
export type ExplorationState={knownPlaces:string[];trackedPlace:string};
export type RoutePoint={x:number;y:number;z:number};
export function discoverPlaces(p:Progress){const added:string[]=[];for(const t of places[p.zone]){if(p.knownPlaces.includes(t.id))continue;const distance=Math.hypot(t.x-p.x,t.z-p.z),secret=t.kind==='secret'||t.requiresFlight;if(distance>(secret?4:11))continue;const y=t.y??floorAt(p.zone,t.x,t.z,p.y);if(!sight(p.zone,{...p,y:p.y+1.6},{x:t.x,y:y+1,z:t.z},p.gate))continue;p.knownPlaces.push(t.id);added.push(t.id)}return added}
export function knownPlace(p:Progress,id:string){return p.knownPlaces.includes(id)||p.found.includes(id)||id===p.checkpoint}
export function findPlace(id:string):{zone:Zone;place:Place}|null{for(const zone of ['valley','crypt','cistern'] as const){const place=places[zone].find(t=>t.id===id);if(place)return{zone,place}}return null}
/** Walking-only route. Never invents a path through a wall or across the flight chasm. */
export function walkingRoute(p:Progress,target:Place):RoutePoint[]{const start={x:p.x,y:p.y,z:p.z},step=1.3,key=(v:RoutePoint)=>`${Math.round((v.x-start.x)/step)},${Math.round((v.z-start.z)/step)},${Math.round(v.y*2)}`;const h=(v:RoutePoint)=>Math.hypot(v.x-target.x,v.z-target.z);const open=[{point:start,cost:0,score:h(start)}],scores=new Map([[key(start),0]]),previous=new Map<string,string>(),nodes=new Map([[key(start),start]]);let end='';
 for(let visited=0;open.length&&visited<4500;visited++){open.sort((a,b)=>b.score-a.score);const node=open.pop()!,k=key(node.point);if(node.cost>(scores.get(k)??Infinity))continue;if(h(node.point)<1.8&&Math.abs(node.point.y-(target.y??floorAt(p.zone,target.x,target.z,node.point.y)))<1.8){end=k;break}for(const [dx,dz]of [[step,0],[-step,0],[0,step],[0,-step]]){const next={...node.point};moveBody(p.zone,next,dx,dz,p.gate);if(Math.abs(next.x-node.point.x-dx)>.05||Math.abs(next.z-node.point.z-dz)>.05)continue;const floor=floorAt(p.zone,next.x,next.z,next.y);if(next.y-floor>.6||floor<-5)continue;next.y=floor;const nk=key(next),cost=node.cost+step;if(cost>=(scores.get(nk)??Infinity))continue;scores.set(nk,cost);previous.set(nk,k);nodes.set(nk,next);open.push({point:next,cost,score:cost+h(next)})}}
 if(!end)return[];const path:RoutePoint[]=[];for(let k:string|undefined=end;k;k=previous.get(k))path.push(nodes.get(k)!);return path.reverse();}
/** The next visible landmark, not an instruction to walk through a closed gate. */
export function chapterGuide(p:Progress):{id:string;label:string}|null{
 if(p.finished)return null;
 if(p.bossLoot)return{id:'village',label:'Retour à Elenn'};
 if(p.dead.includes('boss'))return{id:'reward',label:'Cœur du gardien'};
 if(p.zone==='cistern')return p.flight?{id:'tovin',label:'Passeur égaré'}:{id:'wings',label:'Souffle des passeurs'};
 if(p.zone==='valley')return{id:'entrance',label:'Route du donjon'};
 return p.gate?null:{id:'seal',label:'Sceau de la galerie'};
}
export function questDestinations(p:Progress){
 const step=chapterGuide(p);
 return [...(step?[step]:[]),{label:'Le passeur égaré',id:p.rescue===0||p.rescue===2?'mara':'tovin'},{label:'La forge',id:'rune'},{label:'Les mémoires',id:'vey'}].filter((entry,index,list)=>list.findIndex(other=>other.id===entry.id)===index);
}
