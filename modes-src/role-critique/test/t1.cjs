const H=require('./h.cjs');(async()=>{const t0=Date.now();
const h=await H({file:process.argv[2]||'/root/rc/out.html',w:+process.argv[3]||1280,h:+process.argv[4]||720,touch:!!process.argv[5]});const {p,shot}=h,x=process.argv[6]||'a';
const next=async()=>{await p.evaluate(()=>{const u=window.__rc.ui;u.next();u.next()});};
const until=async(sel,max=60)=>{for(let i=0;i<max*5;i++){if(await p.evaluate(s=>{const e=document.querySelector(s);return !!e&&!e.closest('[hidden]')},sel))return true;await next();await h.ms(200)}console.log('TIMEOUT',sel);return false};
console.log('ready',Date.now()-t0);await h.spd(4);await h.ms(2500);await shot(x+'01-titre');
await p.click('[data-av=I]');await h.ms(300);await shot(x+'02-heros');
await p.click('.hero[data-v=kestrel]');await h.ms(300);await shot(x+'03-table');
await p.click('#crewGo');await h.ms(1500);await h.spd(2);await p.evaluate(()=>window.__rc.ui.typing=false);await h.ms(300);await shot(x+'04-verrou');
await h.spd(6);
await p.waitForFunction(()=>1);
await until('.spot');await h.ms(1200);await shot(x+'05-carte');
await p.evaluate(()=>window.__rc.S.setView('dessus'));await h.ms(1500);await shot(x+'05b-dessus');await p.evaluate(()=>window.__rc.S.setView('siege'));await h.ms(1000);
await p.evaluate(()=>document.querySelector('.spot[data-v=inn]').click());await until('.card');await h.ms(900);await shot(x+'06-cartes');
await p.click('.card');await until('.roll');await h.ms(500);await shot(x+'07-jet');await h.spd(1);await p.click('.roll .big');await h.ms(1000);await shot(x+'08-de');await until('#res',3);await h.ms(300);await shot(x+'09-resultat');
console.log(h.errs);await h.b.close();console.log(Date.now()-t0)})()
