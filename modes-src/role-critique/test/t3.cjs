// parcours complet de l'aventure I, voie choisie
const H=require('./h.cjs');(async()=>{const t0=Date.now();
const [,,file,w,hh,touch,x,voie,hero,force,snaps]=process.argv;const h=await H({file,w:+w,h:+hh,touch:+touch,test:{fast:1,force:+force||0}});const {p,shot}=h;
await h.spd(4);await p.click('[data-av=I]');await p.click(`.hero[data-v=${hero}]`);await p.click('#crewGo');
const vu=new Set(),V=(voie||'brise').split(',');let fin=0,sn=(snaps||'').split(',');
for(let i=0;i<900&&!fin;i++){
 const s=await p.evaluate(()=>{const q=s=>[...document.querySelectorAll(s)].filter(e=>!e.closest('[hidden]')).map(e=>e.dataset.v);return{sp:q('#spots .spot'),ca:q('.card'),ro:q('.roll .big'),act:document.querySelector('#act').innerText,end:window.__rc.ended}});
 const k=s.end?'fin':s.ro.length?'':s.ca.length?s.ca.join('-'):s.sp.length?'S'+s.sp.join('-'):'';
 if(k&&!vu.has(k)){vu.add(k);if(sn.includes(k)||sn[0]=='*'){await h.ms(900);await shot(x+'3-'+k.slice(0,30))}}
 if(s.end){fin=s.end;break}
 if(s.ro.length){await p.evaluate(()=>document.querySelector('.roll .big').click());continue}
 const pick=V.find(v=>s.ca.includes(v)||s.sp.includes(v))||s.ca[0]||s.sp.filter(v=>v!='nuit'&&v!='noms')[0]||s.sp[0];
 if(pick)await p.evaluate(v=>document.querySelector(`.card[data-v=${v}],.spot[data-v=${v}]`)?.click(),pick);
 await h.ms(80)}
console.log('fin',fin,[...vu].join(' | '),await p.evaluate(()=>document.querySelector('#end').innerText),h.errs,Date.now()-t0);await h.b.close()})()
