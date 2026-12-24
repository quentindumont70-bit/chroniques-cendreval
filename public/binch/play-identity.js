/* Identité du foyer et du Mode jeu : lecture seule de la capture, aucune attribution par nom seul. */
(function(root){'use strict';
 const clean=x=>{const t=typeof x==='string'?x.trim().normalize('NFC'):'';return t.length<=120?t:''};
 const fold=x=>clean(x).toLowerCase();
 function resolve(state={},last={}){
  const d=state?.data||{},name=clean(d.pseudo),realm=clean(d.realm),race=clean(state?.race),classe=clean(state?.classe),named=!!name,complete=!!(name&&realm&&race&&classe);
  const exact=complete&&fold(last?.name)===fold(name)&&fold(last?.realm)===fold(realm)&&Array.isArray(last?.queueProfile)&&last.queueProfile.length===2&&clean(last.queueProfile[0])===race&&clean(last.queueProfile[1])===classe;
  const imported=exact?last:null,levelValue=Number(d.level)||Number(imported?.level)||1,level=Math.max(1,Math.min(60,Math.floor(levelValue)));
  return {name:name||'Aventurier',realm,race,classe,named,complete,level,zone:clean(imported?.zone)||clean(d.zone)||'Zone inconnue',imported,unassigned:!!(last?.name&&!exact),key:name&&race&&classe?'binch.play-session.v3:'+JSON.stringify([fold(name),fold(realm),race,classe,level]):null};
 }
 function snapshot(storage,key){if(!key)return {raw:null,done:{},blocked:true};try{const raw=storage.getItem(key);if(raw===null)return {raw,done:{},blocked:false};const parsed=JSON.parse(raw);if(!parsed||!parsed.done||typeof parsed.done!=='object'||Array.isArray(parsed.done)||Object.values(parsed.done).some(x=>typeof x!=='boolean'))throw Error('invalid');return {raw,value:parsed,done:{...parsed.done},blocked:false}}catch{return {raw:null,done:{},blocked:true}}}
 function setCheck(storage,key,observed,id,checked){if(!key||!['route','jobs','sync'].includes(id)||typeof checked!=='boolean'||observed?.blocked)return false;try{const latest=snapshot(storage,key);if(latest.blocked||latest.raw!==observed.raw)return false;const raw=JSON.stringify({...latest.value,done:{...latest.done,[id]:checked}});if(storage.getItem(key)!==observed.raw)return false;storage.setItem(key,raw);return storage.getItem(key)===raw}catch{return false}}
 const api={resolve,snapshot,setCheck};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.BinchPlayIdentity=Object.freeze(api);
})(typeof window==='undefined'?globalThis:window);
