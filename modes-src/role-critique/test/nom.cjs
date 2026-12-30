// joue les actes II et III de l'aventure VII et photographie. node test/nom.cjs <l> <h> <tactile> <prefixe> <act> <win> <voies,> <heros> <de> <1 = photos>
const H=require('./h.cjs');(async()=>{const t0=Date.now();const [,,w,hh,t,x,act,win,voie,hero='ranulf',force='0',ph='0',tab='grimjaw,halgrim,elowen,sanchez',ind='']=process.argv;
const F={win:!!+win,ind:ind?ind.split(',').map(i=>({id:i,t:i})):[]};const h=await H({w:+w,h:+hh,touch:+t,test:{force:+force,fast:!+ph},ls:{hero,table:tab.split(','),v7:{act:+act,F},reg:{cps:9999}}});const {p,shot}=h;await h.spd(+ph?5:4);await p.click('[data-rep=VII]');
const V=voie.split(',');let n=0,seen=new Set(),log=[];const t1=Date.now();
while(Date.now()-t1<105000){const s=await p.evaluate(()=>{const v=q=>[...document.querySelectorAll(q)].filter(e=>!e.closest('[hidden]')).map(e=>e.dataset.v);return{end:__rc.ended,sp:v('#spots .spot'),ca:v('.card'),ro:v('.roll .big'),adv:!!__rc.ui.adv&&!__rc.ui.fast,who:document.querySelector('#who').textContent,txt:document.querySelector('#txt').textContent,dlg:!document.querySelector('#dlg').hidden}});
 if(s.end){await h.ms(500);await shot(x+'-fin');break}
 const k=s.ca.length?'?'+s.ca.join():s.sp.length?'@'+s.sp.join():s.ro.length?'roll':s.dlg?s.who+': '+s.txt:'';
 if(k&&!seen.has(k)){seen.add(k);log.push(k);if(+ph&&!s.ro.length&&(s.adv||s.ca.length||s.sp.length)){await h.ms(260);await shot(x+'-'+String(n++).padStart(2,'0'))}}
 if(s.ro.length)await p.evaluate(()=>document.querySelector('.roll .big').click());
 else if(s.ca.length||s.sp.length){const c=V.find(v=>s.ca.includes(v)||s.sp.includes(v))||s.ca[0]||s.sp[0];log.push('  > '+c);await p.evaluate(c=>document.querySelector(`.card[data-v=${c}],.spot[data-v=${c}]`).click(),c)}
 else if(s.adv)await p.evaluate(()=>__rc.ui.next());await h.ms(+ph?40:15)}
if(x=='texte')console.log(log.join('\n'));console.log(x,'fin',await p.evaluate(()=>__rc.ended||document.querySelector('#txt').textContent),n,'photos',JSON.stringify(await p.evaluate(()=>document.querySelector('#end').innerText)),h.errs,Date.now()-t0);await h.b.close()})()
