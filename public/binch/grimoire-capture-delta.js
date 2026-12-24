/* Grimoire: compare two evidenced captures, never a manually entered profile. */
(()=>{
'use strict';
const normalize=v=>typeof v==='string'?v.normalize('NFC').trim().toLowerCase():'';
function readableLog(capture){
 const log=capture?.questLog;
 return ['GetQuestLogTitle','C_QuestLog.GetInfo'].includes(capture?.questLogAPI)&&
  Array.isArray(log)&&log.length<=100&&new Set(log.map(q=>q?.id)).size===log.length&&
  log.every(q=>Number.isSafeInteger(q?.id)&&q.id>0&&typeof q.complete==='boolean'&&normalize(q.title));
}
function compareJournal(previous,next){
 if(!readableLog(previous)||!readableLog(next))return null;
 const before=new Map(previous.questLog.map(q=>[q.id,q.complete]));
 const after=new Set(next.questLog.map(q=>q.id));
 const added=[],ready=[],reopened=[];
 for(const q of next.questLog){
  if(!before.has(q.id))added.push(q.id);
  else if(before.get(q.id)!==q.complete)(q.complete?ready:reopened).push(q.id);
 }
 return {added,ready,reopened,absent:[...before.keys()].filter(id=>!after.has(id))};
}
function compare(previous,next){
 const a=Date.parse(previous?.capturedAt),b=Date.parse(next?.capturedAt);
 const name=normalize(next?.name),realm=normalize(next?.realm);
 if(!name||!realm||name!==normalize(previous?.name)||realm!==normalize(previous?.realm)||
    !Number.isFinite(a)||!Number.isFinite(b)||b<=a)return null;
 if(previous.queueProfile&&next.queueProfile&&JSON.stringify(previous.queueProfile)!==JSON.stringify(next.queueProfile))return null;
 const out={from:previous.capturedAt,to:next.capturedAt,items:[]};
 // Only the preceding observation, never its history or inventory.
 const profile=previous.queueProfile;
 if(Array.isArray(profile)&&profile.length===2&&profile.every(normalize)&&JSON.stringify(profile)===JSON.stringify(next.queueProfile)){
  out.reference={identity:[name,realm,...profile],log:readableLog(previous)?
   previous.questLog.map(({id,title,complete})=>({id,title:title.slice(0,160),complete})):null};
 }
 const oldLevel=previous.level,newLevel=next.level;
 if(Number.isInteger(oldLevel)&&oldLevel>=1&&Number.isInteger(newLevel)&&newLevel<=60&&newLevel>oldLevel){
  out.items.push({kind:'level',from:oldLevel,to:newLevel});
 }else if(Number.isInteger(oldLevel)&&oldLevel>=1&&oldLevel===newLevel&&
     Number.isFinite(previous.xp)&&previous.xp>=0&&Number.isFinite(next.xp)&&next.xp>previous.xp){
  out.items.push({kind:'xp',amount:Math.trunc(next.xp-previous.xp)});
 }
 if(normalize(previous.zone)&&normalize(next.zone)&&normalize(previous.zone)!==normalize(next.zone)){
  out.items.push({kind:'zone',from:previous.zone.slice(0,100),to:next.zone.slice(0,100)});
 }
 out.journal=compareJournal(previous,next);
 if(out.journal?.ready.length)out.items.push({kind:'ready',amount:out.journal.ready.length});
 return out;
}
function facts(last){
 const items=last?.sessionDelta?.items;
 return Array.isArray(items)?items.slice(0,4).filter(item=>item&&item.kind!=='ready').map(label).filter(Boolean):[];
}
window.BinchCaptureDelta={compare,summary,readableLog,facts};
const number=v=>v.toLocaleString('fr-FR');
function label(item){
 if(item.kind==='level'&&Number.isInteger(item.from)&&Number.isInteger(item.to))return 'Niveau '+item.from+' → '+item.to;
 if(item.kind==='xp'&&Number.isSafeInteger(item.amount)&&item.amount>0)return '+'+number(item.amount)+' XP au même niveau';
 if(item.kind==='zone'&&typeof item.from==='string'&&typeof item.to==='string')return item.from+' → '+item.to;
 if(item.kind==='ready'&&Number.isSafeInteger(item.amount)&&item.amount>0)return item.amount===1?'1 quête devenue prête à rendre':item.amount+' quêtes devenues prêtes à rendre';
 return null;
}
function summary(last){
 const delta=last?.sessionDelta;
 const date=Date.parse(last?.capturedAt),from=Date.parse(delta?.from);
 if(!Number.isFinite(date))return ['Capture non datée · comparaison indisponible.'];
 const fmt=ms=>new Date(ms).toLocaleString('fr-FR',{dateStyle:'short',timeStyle:'short'});
 if(delta?.to!==last.capturedAt||!(from<date)||!Array.isArray(delta.items))
  return ['Capture du '+fmt(date)+' · aucun relevé antérieur comparable.'];
 const lines=[fmt(from)+' → '+fmt(date)];
 const changes=facts(last);
 if(changes.length)lines.push(changes.join(' · '));
 const log=delta.journal;
 if(!log||!readableLog(last)){
  const ready=delta.items.find(item=>item?.kind==='ready');
  if(ready&&label(ready))lines.push(label(ready));
  lines.push('Comparaison détaillée du journal indisponible.');
  return lines;
 }
 const current=new Map(last.questLog.map(q=>[q.id,q.title]));
 for(const [key,text] of [['added','Apparues'],['ready','Devenues prêtes à rendre'],['reopened','De nouveau en cours'],['absent','Absentes du journal']]){
  const ids=log[key];
  if(!Array.isArray(ids)||!ids.length)continue;
  const titles=ids.slice(0,3).map(id=>current.get(id)||'#'+id);
  lines.push(text+' ('+ids.length+') · '+titles.join(', ')+(ids.length>3?'…':''));
 }
 if(log.absent?.length)lines.push('Une absence ne confirme pas la fin d’une quête.');
 if(lines.length===1)lines.push('Aucun changement détecté sur les indicateurs suivis.');
 return lines;
}
function read(k){try{return JSON.parse(localStorage.getItem(k))||{}}catch{return {}}}
function render(){
 const resume=document.getElementById('binch-resume');if(!resume)return;
 const p=read('grimoire.hub.v3'),last=read('grimoire.bridge.last'),delta=last.sessionDelta,active=normalize(p.data?.pseudo),realm=normalize(p.data?.realm);
 let panel=document.getElementById('binch-capture-delta');
 const labels=active&&active===normalize(last.name)&&(!realm||realm===normalize(last.realm))&&delta?.to===last.capturedAt&&Array.isArray(delta?.items)?delta.items.slice(0,4).map(label).filter(Boolean):[];
 const date=Date.parse(delta?.to),prior=Date.parse(delta?.from);
 if(!labels.length||!Number.isFinite(date)||!Number.isFinite(prior)||date<=prior){panel?.remove();return}
 if(!panel){panel=document.createElement('details');panel.id='binch-capture-delta';resume.before(panel)}
 const signature=JSON.stringify([prior,date,labels]);if(panel.dataset.rendered===signature)return;panel.dataset.rendered=signature;
 const summary=document.createElement('summary');summary.textContent='Depuis le relevé précédent · '+labels[0];
 const ul=document.createElement('ul');
 for(const line of labels){const li=document.createElement('li');li.textContent=line;ul.append(li);}
 const note=document.createElement('small');const format=new Intl.DateTimeFormat('fr-FR',{dateStyle:'short',timeStyle:'short'});
 note.textContent='Relevés du '+format.format(prior)+' et du '+format.format(date)+'.';
 panel.replaceChildren(summary,ul,note);
}
for(const event of ['binch:adventure-ready','grimoire:sync','binch:profile-updated'])document.addEventListener(event,render);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',render);else render();
})();
