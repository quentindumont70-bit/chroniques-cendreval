// captures des maquettes et figurines de l'aventure VII, actes II et III
const H=require('./h.cjs');(async()=>{const h=await H({w:1280,h:720});const {p,shot}=h;await h.spd(4);
await p.evaluate(async()=>{const {S}=window.__rc;document.querySelector('#title').hidden=true;for(const m of S.buildNom());await S.show(S.tente,.5)});
await p.evaluate(()=>{const {S}=window.__rc;S.setMood('cendre')});await h.ms(1200);await shot('d-tente');
await p.evaluate(async()=>{const {S}=window.__rc;S.setMood('veille');S.riviere.poser({feux:1,eux:1,armee:1});await S.show(S.riviere,.5)});await h.ms(1200);await shot('d-riv-nuit');
await p.evaluate(()=>{const {S}=window.__rc;S.setMood('aube');S.setView('dessus')});await h.ms(1500);await shot('d-riv-aube');
await p.evaluate(()=>{const {S}=window.__rc;const d=document.createElement('div');d.style.cssText='position:fixed;inset:0;background:#222;z-index:99;display:flex;gap:20px;align-items:center';for(const i of ['marguk','skarvold','autre','bruska'])d.innerHTML+=`<img src="${S.faces[i]}" width=280 style="image-rendering:pixelated">`;document.body.append(d)});await p.screenshot({path:process.cwd()+'/shots/d-faces.png'});
console.log(h.errs);await h.b.close()})()
