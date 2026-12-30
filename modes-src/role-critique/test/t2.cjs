const H=require('./h.cjs');(async()=>{const t0=Date.now();
const [,,file,w,hh,touch,x]=process.argv;const h=await H({file,w:+w,h:+hh,touch:+touch,test:{fast:1}});const {p,shot}=h;
// combat : intro en accéléré puis tour joué à la main
await h.spd(3);await p.click('[data-av=VII]');await p.click('.hero[data-v=ranulf]');await p.click('#crewGo');
const t=(f,m=40)=>p.waitForFunction(f,null,{timeout:m*1e3});
await t(()=>document.querySelector('.card'));await h.ms(700);await shot(x+'20-tournoi');
await p.click('.card[data-v=vite]');
for(let i=0;i<100;i++){const s=await p.evaluate(()=>document.querySelector('.roll')?(document.querySelector('.roll .big').click(),1):window.__fight&&!document.querySelector('#cmd').hidden&&!document.querySelector('#cmd').classList.contains('busy')?2:0);if(s==2)break;await h.ms(200)}
await h.ms(1200);await shot(x+'21-combat');
await p.evaluate(()=>{window.__fight.fast=false;window.__fight.k=1});
const n=await p.$$eval('.ab',l=>l.map(e=>e.innerText+(e.disabled?' X':'')));console.log(n);
await p.evaluate(()=>[...document.querySelectorAll('.ab')].find(e=>!e.disabled)?.click());await h.ms(800);await shot(x+'22-visee');
if(await p.$('.tc')){await h.spd(1);await p.click('.tc');for(let i=0;i<4;i++){await h.ms(500);await shot(x+'23-coup'+i)}}
await h.spd(3);await p.evaluate(()=>{window.__fight.fast=true;window.__fight.k=.015});
console.log(h.errs);await h.b.close();console.log(Date.now()-t0)})()
