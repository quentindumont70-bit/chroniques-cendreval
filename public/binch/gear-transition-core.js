/* La Binch · comparateur de sets, lecture seule. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BINCH_GEAR_TRANSITION=api})(typeof globalThis==='undefined'?window:globalThis,function(){
'use strict';
const SLOTS={1:'Tête',2:'Cou',3:'Épaules',4:'Chemise',5:'Torse',6:'Taille',7:'Jambes',8:'Pieds',9:'Poignets',10:'Mains',11:'Anneau I',12:'Anneau II',13:'Bijou I',14:'Bijou II',15:'Dos',16:'Main droite',17:'Main gauche',18:'Distance',19:'Tabard'};
const norm=x=>String(x??'').trim().normalize('NFC').toLocaleLowerCase('fr');
const slotLabel=n=>SLOTS[n]||('Emplacement '+n);
const idOf=x=>Number.isSafeInteger(Number(x))&&Number(x)>0?Number(x):null;
function itemList(raw){
 if(!Array.isArray(raw)||raw.length>40)return null;
 const slots=new Set(),out=[];
 for(const x of raw){const slot=Number(x?.slot),id=idOf(x?.id);
  if(!Number.isInteger(slot)||slot<1||slot>25||!id||slots.has(slot))return null;
  slots.add(slot);out.push({slot,id,name:String(x.name||'').trim().slice(0,110)});
 }
 return out.sort((a,b)=>a.slot-b.slot);
}
function getCapture(profile,last){
 const name=norm(profile?.data?.pseudo),realm=norm(profile?.data?.realm);
 if(!name||!realm||name!==norm(last?.name)||realm!==norm(last?.realm))return {ok:false,reason:'Nom et royaume du dernier import non confirmés.'};
 const captureDate=last.capturedAt||last.updated;
 if(!Number.isFinite(Date.parse(captureDate)))return {ok:false,reason:'Date du dernier relevé non confirmée.'};
 const equipment=itemList(last.equipment);
 if(!equipment)return {ok:false,reason:'Équipement importé incomplet ou ambigu.'};
 let bag=null;
 if(Array.isArray(last.inventory)&&last.inventory.length<=2500){
  const coordinates=new Set();
  const valid=last.inventory.every(x=>{
   const bag=Number(x?.bag),slot=Number(x?.slot);
   if(x?.bag==null||x?.slot==null||!Number.isInteger(bag)||bag<0||!Number.isInteger(slot)||slot<1||!idOf(x?.id)||!Number.isSafeInteger(Number(x.count))||Number(x.count)<1||Number(x.count)>100000)return false;
   const key=bag+'|'+slot;if(coordinates.has(key))return false;coordinates.add(key);return true;
  });
  if(valid){bag=new Map();for(const x of last.inventory)bag.set(Number(x.id),(bag.get(Number(x.id))||0)+Number(x.count));}
 }
 return {ok:true,equipment,bag,date:captureDate};
}
function validSets(raw){
 if(!Array.isArray(raw)||raw.length>12)return [];
 const seen=new Set(),out=[];
 for(const x of raw){if(!x||typeof x.id!=='string'||!x.id||x.id.length>80||seen.has(x.id)||typeof x.name!=='string'||!x.name.trim())continue;const items=itemList(x.items);if(!items?.length)continue;seen.add(x.id);out.push({id:x.id,name:x.name.slice(0,50),role:String(x.role||''),items});}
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
return {slotLabel,itemList,getCapture,validSets,compare};
});
