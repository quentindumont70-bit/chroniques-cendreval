/* One source of truth for A6 in both the table and the CPU reader. */
import {scenes,fresh,valid,choose,END,actFor,RESPONSES,responseFor} from './mallette-data.js';
export const ROLE_KEY='outbinched-role-critique';
export function freshFacts(){return {mallette:fresh(),ind:[],jets:0,ok:0,vingt:0,un:0,clues:0};}
export function validFacts(F){return !!F&&valid(F.mallette)&&Array.isArray(F.ind)&&F.ind.every(x=>x&&typeof x.id==='string'&&typeof x.t==='string')&&['jets','ok','vingt','un','clues'].every(k=>Number.isSafeInteger(F[k])&&F[k]>=0)}
export function advanceFacts(F,i,nat){if(!validFacts(F))throw Error('État A6 invalide');const old=F.mallette,card=scenes[old.node].choices[i];if(!card)throw Error('Choix A6 invalide');const dc=card[2];if(dc&&(!Number.isInteger(nat)||nat<1||nat>20))throw Error('Dé invalide');if(!dc&&nat!==undefined)throw Error('Dé non demandé');const next=choose(old,i,()=>((nat||1)-.5)/20),ind=F.ind.slice();if(dc&&nat>=dc&&next.last&&!ind.some(x=>x.id==='mallette-'+old.node))ind.push({id:'mallette-'+old.node,t:next.last.text});return{...F,mallette:next,ind,jets:F.jets+Number(!!dc),ok:F.ok+Number(!!dc&&nat>=dc),vingt:F.vingt+Number(nat===20),un:F.un+Number(nat===1),clues:ind.filter(x=>!x.allie).length}}
const obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
export function loadRole(storage){try{let raw=storage.getItem(ROLE_KEY);if(raw===null)return{kind:'ok',value:{}};let v=JSON.parse(raw);return obj(v)?{kind:'ok',value:v}:{kind:'blocked'}}catch{return{kind:'blocked'}}}
export function resumeFacts(value){let o=value?.v6;return o?.act>0&&validFacts(o.F)&&!END[o.F.mallette.node]?o.F:null}
export function replayFacts(value){return validFacts(value?.r6)&&value.r6.mallette.node==='question'?value.r6:null}
export function storeMallette(storage,F,{checkpoint=false,ending=null,newRun=false}={}){if(!validFacts(F))return false;let state=loadRole(storage);if(state.kind!=='ok')return false;let old=state.value;if(old.ends!==undefined&&!Array.isArray(old.ends))return false;if(ending!==null&&END[F.mallette.node]!==ending)return false;let responses=old.v6?.responses??[];if(!Array.isArray(responses)||responses.some(r=>!RESPONSES.includes(r)))return false;const answer=ending?responseFor(F.mallette):null;if(ending&&!answer)return false;if(answer)responses=[...new Set([...responses,answer])];let next={...old,v6:ending?{act:0,responses}:{act:actFor(F.mallette.node),F,responses}};
  if(newRun)delete next.r6;
  if(checkpoint&&F.mallette.node==='question')next.r6=F;
  if(ending)next.ends=[...new Set([...(old.ends||[]),ending])];
  try{storage.setItem(ROLE_KEY,JSON.stringify(next));return true}catch{return false}}
export const rollRaw=()=>1+Math.floor(Math.random()*20);
