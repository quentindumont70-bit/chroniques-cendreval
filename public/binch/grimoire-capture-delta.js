/* Grimoire: compare two evidenced captures, never a manually entered profile. */
(()=>{
'use strict';
const normalize=v=>typeof v==='string'?v.normalize('NFC').trim().toLowerCase():'';
function compare(previous,next){
 const a=Date.parse(previous?.capturedAt),b=Date.parse(next?.capturedAt);
 const name=normalize(next?.name),realm=normalize(next?.realm);
 if(!name||!realm||name!==normalize(previous?.name)||realm!==normalize(previous?.realm)||
    !Number.isFinite(a)||!Number.isFinite(b)||b<=a)return null;
 const out={from:previous.capturedAt,to:next.capturedAt,items:[]};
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
 const readable=new Set(['GetQuestLogTitle','C_QuestLog.GetInfo']);
 if(readable.has(previous.questLogAPI)&&readable.has(next.questLogAPI)&&Array.isArray(previous.questLog)&&Array.isArray(next.questLog)){
  const prev=new Map(previous.questLog.slice(0,100).filter(x=>Number.isSafeInteger(x?.id)).map(x=>[x.id,x.complete]));
  const ready=new Set();
  for(const entry of next.questLog.slice(0,100))if(entry?.complete===true&&prev.get(entry.id)===false)ready.add(entry.id);
  if(ready.size)out.items.push({kind:'ready',amount:ready.size});
 }
 return out.items.length?out:null;
}
window.BinchCaptureDelta={compare};
const number=v=>v.toLocaleString('fr-FR');
function label(item){
 if(item.kind==='level'&&Number.isInteger(item.from)&&Number.isInteger(item.to))return 'Niveau '+item.from+' → '+item.to;
 if(item.kind==='xp'&&Number.isSafeInteger(item.amount)&&item.amount>0)return '+'+number(item.amount)+' XP au même niveau';
 if(item.kind==='zone'&&typeof item.from==='string'&&typeof item.to==='string')return item.from+' → '+item.to;
 if(item.kind==='ready'&&Number.isSafeInteger(item.amount)&&item.amount>0)return item.amount===1?'1 quête devenue prête à rendre':item.amount+' quêtes devenues prêtes à rendre';
 return null;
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
