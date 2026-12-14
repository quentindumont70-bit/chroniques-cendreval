/* La Binch · tours de quêtes : only mark explicit positives from the capture. */
(()=>{
'use strict';
const read=k=>{try{return JSON.parse(localStorage.getItem(k))||{}}catch{return {}}};
const id=v=>typeof v==='string'?v.normalize('NFC').trim().toLowerCase():'';
const api=new Set(['GetQuestLogTitle','C_QuestLog.GetInfo']);
const LIMIT=6;
const QUEST_GUIDES=new Map([[97253,{href:'#sac-tarides',label:'Guide du sac de Cabestan'}]]);
function readyQuests(profile,capture,now=Date.now()){
 const name=id(profile?.data?.pseudo),realm=id(profile?.data?.realm),stamp=Date.parse(capture?.capturedAt);
 if(!name||name!==id(capture?.name)||!id(capture?.realm)||(realm&&realm!==id(capture.realm))||
  !Number.isFinite(stamp)||stamp>now+5*60e3||!api.has(capture.questLogAPI)||!Array.isArray(capture.questLog))return null;
 const ready=new Map();
 for(const entry of capture.questLog.slice(0,100)){
  if(entry?.complete!==true||!Number.isSafeInteger(entry.id)||entry.id<1||entry.id>=10000000||typeof entry.title!=='string')continue;
  const title=entry.title.trim().slice(0,150);
  if(title&&!ready.has(entry.id))ready.set(entry.id,title);
 }
 if(!ready.size)return null;
 return {stamp,total:ready.size,entries:[...ready].map(([id,title])=>({id,title}))};
}
function render(){
 const resume=document.getElementById('binch-resume');if(!resume)return;
 const info=readyQuests(read('grimoire.hub.v3'),read('grimoire.bridge.last'));
 let panel=document.getElementById('binch-quest-turn-ins');
 if(!info){panel?.remove();return}
 if(!panel){panel=document.createElement('details');panel.id='binch-quest-turn-ins';resume.after(panel)}
 const signature=JSON.stringify(info);
 if(panel.dataset.rendered===signature)return;
 panel.dataset.rendered=signature;
 const summary=document.createElement('summary');
 summary.textContent=info.total===1?'1 quête à rendre au dernier relevé':info.total+' quêtes à rendre au dernier relevé';
 const stamp=document.createElement('p');stamp.textContent='Capture WoW du '+new Date(info.stamp).toLocaleString('fr-FR',{dateStyle:'short',timeStyle:'short'})+'.';
 function list(entries){
  const ul=document.createElement('ul');
  for(const entry of entries){
   const li=document.createElement('li'),guide=QUEST_GUIDES.get(entry.id);
   li.textContent=entry.title;
   if(guide){
    const link=document.createElement('a');
    link.href=guide.href;link.textContent=guide.label;
    link.style.display='inline-flex';link.style.alignItems='center';link.style.minHeight='44px';
    li.append(document.createElement('br'),link);
   }
   ul.append(li);
  }
  return ul;
 }
 panel.replaceChildren(summary,stamp,list(info.entries.slice(0,LIMIT)));
 const rest=info.entries.slice(LIMIT);
 if(rest.length){
  const more=document.createElement('details'),toggle=document.createElement('summary');
  toggle.textContent=rest.length===1?'Voir 1 autre quête':'Voir '+rest.length+' autres quêtes';
  more.append(toggle,list(rest));panel.append(more);
 }
}
for(const event of ['binch:adventure-ready','grimoire:sync','binch:profile-updated'])document.addEventListener(event,render);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',render);else render();
})();
