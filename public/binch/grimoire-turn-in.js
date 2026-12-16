/* La Binch · tours de quêtes : only mark explicit positives from the capture. */
(()=>{
'use strict';
const read=k=>{try{return JSON.parse(localStorage.getItem(k))||{}}catch{return {}}};
const id=v=>typeof v==='string'?v.normalize('NFC').trim().toLowerCase():'';
const api=new Set(['GetQuestLogTitle','C_QuestLog.GetInfo']);
const LIMIT=6;
function readyQuests(profile,capture,now=Date.now()){
 const name=id(profile?.data?.pseudo),realm=id(profile?.data?.realm),stamp=Date.parse(capture?.capturedAt);
 if(name==='' || name!==id(capture?.name) || realm==='' || realm!==id(capture?.realm)||
  !Number.isFinite(stamp)||stamp>now+5*60e3||!api.has(capture.questLogAPI)||!Array.isArray(capture.questLog))return null;
 const ready=new Map();
 for(const entry of capture.questLog.slice(0,100)){
  if(entry?.complete!==true||!Number.isSafeInteger(entry.id)||entry.id<1||entry.id>=10000000||typeof entry.title!=='string')continue;
  const title=entry.title.trim().slice(0,150);
  if(title&&!ready.has(entry.id))ready.set(entry.id,title);
 }
 if(!ready.size)return null;
 return {stamp,total:ready.size,entries:[...ready].slice(0,LIMIT).map(([id,title])=>({id,title}))};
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
 const ul=document.createElement('ul');
 for(const entry of info.entries){
  const li=document.createElement('li');
  const a=document.createElement('a');a.textContent=entry.title;
  a.href=entry.id===97253?'#sac-tarides':'https://www.wowhead.com/forever/fr/quest='+entry.id;
  if(entry.id!==97253){a.target='_blank';a.rel='noopener noreferrer'}
  li.append(a);ul.append(li);
 }
 panel.replaceChildren(summary,stamp,ul);
 if(info.total>LIMIT){
  const extra=document.createElement('p');extra.textContent='Et '+(info.total-LIMIT)+' autre(s) dans ton journal WoW.';panel.append(extra);
 }
}
for(const event of ['binch:adventure-ready','grimoire:sync','binch:profile-updated'])document.addEventListener(event,render);
window.addEventListener('storage',e=>{if(e.storageArea===localStorage&&(['grimoire.hub.v3','grimoire.bridge.last',null].includes(e.key)))render();});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',render);else render();
})();
