import {SCOPES} from './projection.mjs';
const dateOK=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d+'T12:00:00Z'))&&new Date(d+'T12:00:00Z').toISOString().slice(0,10)===d;

const KEYS=Object.freeze({program:'big-cthu-spartiate-v1',templates:'big-cthu-spartiate-custom-v1',force:'big-cthu-v2-strength-v1',coach:'big-cthu-spartiate-coach-v1',merguez:'big-cthu-spartiate-merguez-v1'});
function readSources(storage,scopes){
 if(!Array.isArray(scopes)||scopes.some(s=>!SCOPES.includes(s))||new Set(scopes).size!==scopes.length)throw Error('Périmètres invalides');
 const selected=new Set(scopes),out={};
 const read=k=>{try{const raw=storage.getItem(k);return raw===null?{status:'missing'}:raw.length>8*1024*1024?{status:'blocked'}:{status:'ok',value:JSON.parse(raw)}}catch{return{status:'blocked'}}};
 const take=k=>{const r=read(k);return r.status==='ok'?r.value:null};
 if(selected.has('programme')){
  const p=take(KEYS.program),t=read(KEYS.templates);
  out.programme=p&&t.status!=='blocked'?{week:p.week,templates:t.status==='missing'?[]:t.value}:null;
 }
 if(selected.has('performances')||selected.has('progression'))out.performances=take(KEYS.force);
 if(selected.has('recuperation'))out.recuperation=take(KEYS.coach);
 if(selected.has('full_metal_merguez'))out.full_metal_merguez=take(KEYS.merguez);
 return out;
}
function period(now,days){if(!dateOK(now)||![7,14,28].includes(days))throw Error('Période invalide');return{from:new Date(Date.parse(now+'T12:00:00Z')-(days-1)*86400000).toISOString().slice(0,10),to:now,now}}

export {readSources,period};
