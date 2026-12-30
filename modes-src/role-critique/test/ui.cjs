// captures de l'interface : titre, réglages, carnet, jet, fin. node test/ui.cjs <l> <h> <tactile> <prefixe>
const H=require('./h.cjs');(async()=>{const [,,w,hh,t,x]=process.argv,h=await H({w:+w,h:+hh,touch:+t,ls:{act:2,ends:['brise','porte'],v7:{act:3,F:{win:true}}}});const {p,shot}=h;await h.spd(6);await h.ms(900);await shot(x+'-titre');
await p.click('#bOpt');await shot(x+'-reglages');await p.click('#mGo');
await p.evaluate(()=>{const {ui}=__rc;ui.carnet=[{id:'a',t:'Marguk compte les années en crues, comme les gens de la rivière.'},{id:'b',t:'Bruska se tiendra à côté de celui qui parlera.',allie:1}];document.querySelector('#title').hidden=true;document.querySelector('#hud').hidden=false;document.querySelector('#bLog').click()});await shot(x+'-carnet');await p.click('#logx');
await p.evaluate(()=>{const {ui}=__rc;ui.noter('Prosper : le puits est scellé de l’intérieur.');ui.roll({label:'Tenir devant la guilde',dc:16,statName:'Charisme',mod:4,bonus:5,why:'vos deux jours',adv:'Bruska est chez elle'})});await h.ms(1000);await shot(x+'-jet');
console.log(h.errs);await h.b.close()})()
