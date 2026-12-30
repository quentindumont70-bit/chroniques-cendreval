// joue une aventure II ou III : node test/aventure.cjs '{"av":"II","act":0,"voie":["score"],"hero":"ranulf","force":0,"ph":0,...}'
const H=require('./h.cjs');(async()=>{const t0=Date.now(),o={w:1280,h:720,t:0,av:'II',act:0,F:{},voie:[],hero:'ranulf',tab:['grimjaw','halgrim','elowen','sanchez'],force:0,ph:0,x:'x',max:200000,...JSON.parse(process.argv[2]||'{}')};
const v='v'+{II:2,III:3}[o.av];const h=await H({w:o.w,h:o.h,touch:o.t,test:{force:o.force,fast:!o.ph},ls:{hero:o.hero,table:o.tab,[v]:o.act?{act:o.act,F:{ind:[],...o.F}}:undefined,reg:{cps:9999}}});const {p,shot}=h;await h.spd(o.ph?5:4);
if(o.titre)await shot(o.x+'-titre');await p.click(o.act?`[data-rep=${o.av}]`:`[data-av=${o.av}]`);if(!o.act){await p.click(`.hero[data-v=${o.hero}]`);await p.click('#crewGo')}
const V=o.voie;let n=0,seen=new Set(),log=[],fait=new Set();const t1=Date.now();let der='';
while(Date.now()-t1<o.max){const s=await p.evaluate(()=>{const v=q=>[...document.querySelectorAll(q)].filter(e=>!e.closest('[hidden]')).map(e=>e.dataset.v);return{end:__rc.ended,sp:v('#spots .spot'),ca:v('.card'),ro:v('.roll .big'),adv:!!__rc.ui.adv&&!__rc.ui.fast,who:document.querySelector('#who').textContent,txt:document.querySelector('#txt').textContent,dlg:!document.querySelector('#dlg').hidden}});
 if(s.end){await h.ms(400);if(o.ph)await shot(o.x+'-fin');break}
 const k=s.ca.length?'?'+s.ca.join():s.sp.length?'@'+s.sp.join():s.ro.length?'roll':s.dlg?s.who+': '+s.txt:'';if(k)der=k;
 if(k&&!seen.has(k)){seen.add(k);log.push(k);if(o.ph&&!s.ro.length&&(s.adv||s.ca.length||s.sp.length)&&(!o.que||new RegExp(o.que).test(k))){await h.ms(260);await shot(o.x+'-'+String(n++).padStart(2,'0'))}}
 if(s.ro.length)await p.evaluate(()=>document.querySelector('.roll .big').click());
 else if(s.ca.length||s.sp.length){const l=[...s.ca,...s.sp],c=V.find(v=>l.includes(v))||s.ca[0]||s.sp[0];log.push('  > '+c);await p.evaluate(c=>document.querySelector(`.card[data-v=${c}],.spot[data-v=${c}]`).click(),c)}
 else if(s.adv)await p.evaluate(()=>__rc.ui.next());await h.ms(o.ph?40:15)}
if(o.texte)console.log(log.join('\n'));const fin=await p.evaluate(()=>__rc.ended);console.log(o.x,o.av,o.hero,'FIN',fin||'BLOQUÉ sur '+der,n,'photos',JSON.stringify(await p.evaluate(()=>document.querySelector('#end').innerText)),JSON.stringify(h.errs),Date.now()-t0+'ms');await h.b.close();if(!fin||h.errs.length)process.exit(1)})()
