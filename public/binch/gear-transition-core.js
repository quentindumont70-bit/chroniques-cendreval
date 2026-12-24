/* La Binch · comparateur de sets, lecture seule. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BINCH_GEAR_TRANSITION=api})(typeof globalThis==='undefined'?window:globalThis,function(){
'use strict';
const SLOTS={1:'Tête',2:'Cou',3:'Épaules',4:'Chemise',5:'Torse',6:'Taille',7:'Jambes',8:'Pieds',9:'Poignets',10:'Mains',11:'Anneau I',12:'Anneau II',13:'Bijou I',14:'Bijou II',15:'Dos',16:'Main droite',17:'Main gauche',18:'Distance',19:'Tabard'};
const norm=x=>String(x??'').trim().normalize('NFC').toLocaleLowerCase('fr');
const slotLabel=n=>SLOTS[n]||('Emplacement '+n);
const integer=x=>typeof x==='number'||typeof x==='string'&&/^\d+$/.test(x)?Number(x):NaN;
const idOf=x=>Number.isSafeInteger(integer(x))&&integer(x)>0?integer(x):null;
function itemList(raw){
 if(!Array.isArray(raw)||raw.length>40)return null;
 const slots=new Set(),out=[];
 for(const x of raw){const slot=integer(x?.slot),id=idOf(x?.id);
  if(!Number.isInteger(slot)||slot<1||slot>25||!id||slots.has(slot))return null;
  slots.add(slot);out.push({slot,id,name:String(x.name||'').trim().slice(0,110)});
 }
 return out.sort((a,b)=>a.slot-b.slot);
}
function identity(profile){
 const p=globalThis.BinchPlayIdentity.resolve(profile);
 return p.complete?[norm(p.name),norm(p.realm),p.race,p.classe]:null;
}
function setKey(profile){
 const parts=identity(profile);
 // ':' cannot occur unescaped in a legacy suffix. Keep the backup whitelist.
 return parts?'binch.gear.sets.v1.scoped:'+JSON.stringify(parts):null;
}
function observed(profile,storage){
 try{
  const parts=identity(profile);
  if(!parts)return {ok:false,reason:'Nom, royaume, race et classe requis.'};
  const active=JSON.parse(storage.getItem('grimoire.bridge.last'));
  const parked=norm(active?.name)!==parts[0]||norm(active?.realm)!==parts[1];
  const last=parked?JSON.parse(storage.getItem('grimoire.bridge.parked.v1.'+JSON.stringify(parts.slice(0,2)))):active;
  const capture=getCapture(profile,last);
  return capture.ok?{...capture,last,parked}:capture;
 }catch{return {ok:false,reason:'Relevé local illisible. Aucune attribution.'}}
}
function locker(storage,profile){
 const key=setKey(profile);
 if(!key)return {key:null,sets:[],blocked:true};
 try{
  const raw=storage.getItem(key),sets=raw===null?[]:JSON.parse(raw);
  if(!Array.isArray(sets)||validSets(sets).length!==sets.length||sets.some(s=>s.id==='@capture'))throw Error();
  return {key,raw,sets,blocked:false};
 }catch{return {key,sets:[],blocked:true}}
}
async function saveLocker(storage,expected,sets,locks){
 if(!expected?.key||expected.blocked||!Array.isArray(sets)||validSets(sets).length!==sets.length)throw Error('Ensembles non modifiables.');
 const commit=()=>{
  const profile=JSON.parse(storage.getItem('grimoire.hub.v3'));
  const current=locker(storage,profile);
  if(current.blocked||current.key!==expected.key||current.raw!==expected.raw)throw Error('Profil ou ensembles modifiés ailleurs. Vérifie la liste.');
  if(expected.capture&&JSON.stringify(observed(profile,storage).last)!==expected.capture)throw Error('Relevé modifié. Vérifie ton équipement.');
  const payload=JSON.stringify(sets);
  if(storage.getItem(current.key)!==expected.raw||setKey(JSON.parse(storage.getItem('grimoire.hub.v3')))!==expected.key)throw Error('Profil ou ensembles modifiés ailleurs. Vérifie la liste.');
  storage.setItem(current.key,payload);
  if(storage.getItem(current.key)!==payload)throw Error('Sauvegarde non confirmée. Relis la liste.');
 };
 if(locks)await locks.request(expected.key,commit);else commit();
}
function getCapture(profile,last){
 if(!globalThis.BinchPlayIdentity.resolve(profile,last).imported)
  return {ok:false,reason:'Relevé absent ou identité complète non confirmée.'};
 const captureDate=last.capturedAt,ms=Date.parse(captureDate);
 if(typeof captureDate!=='string'||!/^\d{4}-\d\d-\d\dT(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d+)?)?(?:Z|[+-]\d\d:\d\d)$/.test(captureDate)||
    !Number.isFinite(ms)||new Date(captureDate.slice(0,10)).toISOString().slice(0,10)!==captureDate.slice(0,10)||ms<Date.UTC(2004,0,1)||ms>Date.now()+300000)
  return {ok:false,reason:'Date du relevé WoW absente ou invalide.'};
 const equipment=itemList(last.equipment);
 if(!equipment)return {ok:false,reason:'Équipement importé incomplet ou ambigu.'};
 let bag=null;
 if(Array.isArray(last.inventory)&&last.inventory.length<=2500){
  const coordinates=new Set();
  const valid=last.inventory.every(x=>{
   const bag=integer(x?.bag),slot=integer(x?.slot);
   if(x?.bag==null||x?.slot==null||!Number.isInteger(bag)||bag<0||!Number.isInteger(slot)||slot<1||!idOf(x?.id)||!Number.isSafeInteger(integer(x.count))||integer(x.count)<1||integer(x.count)>100000)return false;
   const key=bag+'|'+slot;if(coordinates.has(key))return false;coordinates.add(key);return true;
  });
  if(valid){bag=new Map();for(const x of last.inventory)bag.set(Number(x.id),(bag.get(Number(x.id))||0)+Number(x.count));}
 }
 return {ok:true,equipment,bag,date:captureDate};
}
function validSets(raw){
 if(!Array.isArray(raw)||raw.length>12)return [];
 const seen=new Set(),out=[];
 for(const x of raw){if(!x||typeof x.id!=='string'||!x.id||x.id==='@capture'||x.id.length>80||seen.has(x.id)||typeof x.name!=='string'||!x.name.trim())continue;const items=itemList(x.items);if(!items?.length)continue;seen.add(x.id);out.push({id:x.id,name:x.name.slice(0,50),role:String(x.role||''),items});}
 return out;
}
function compare(from,to,capture){
 const a=itemList(from),b=itemList(to);if(!a||!b)return null;
 const A=new Map(a.map(x=>[x.slot,x])),B=new Map(b.map(x=>[x.slot,x]));
 const actual=new Map(capture?.ok?capture.equipment.map(x=>[x.slot,x]):[]);
 const required=new Map(),observed=new Map();
 for(const x of b)required.set(x.id,(required.get(x.id)||0)+1);
 if(capture?.ok){for(const x of capture.equipment)observed.set(x.id,(observed.get(x.id)||0)+1);if(capture.bag)for(const [id,count] of capture.bag)observed.set(id,(observed.get(id)||0)+count);}
 const rows=[];
 for(const slot of [...new Set([...A.keys(),...B.keys()])].sort((a,b)=>a-b)){
  const source=A.get(slot)||null,target=B.get(slot)||null,current=actual.get(slot)||null;
  const state=!target?'not-targeted':!source?'unknown-source':source.id===target.id?'same':'change';
  let availability='not-targeted';
  if(target){
   if(!capture?.ok)availability='unknown';
   else if(current?.id===target.id)availability='equipped';
   else if((observed.get(target.id)||0)<required.get(target.id))availability='not-confirmed';
   else if(capture.equipment.some(x=>x.id===target.id))availability='worn-or-bag';
   else if((capture.bag?.get(target.id)||0)>=required.get(target.id))availability='bag';
   else availability='not-confirmed';
  }
  rows.push({slot,label:slotLabel(slot),source,target,state,current,availability});
 }
 const counts={same:0,change:0,'unknown-source':0,'not-targeted':0};
 for(const r of rows)counts[r.state]++;
 return {rows,counts};
}
return {identity,setKey,locker,saveLocker,observed,slotLabel,itemList,getCapture,validSets,compare};
});
