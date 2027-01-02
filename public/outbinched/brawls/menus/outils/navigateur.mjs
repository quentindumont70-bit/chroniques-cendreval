// node outils/navigateur.mjs [dossier de captures] : parcours réels dans Chromium (Playwright requis).
import assert from 'node:assert/strict';import http from 'node:http';import {readFileSync,mkdirSync} from 'node:fs';import {createRequire} from 'node:module';import path from 'node:path';
import {profilFictif} from './profil-fictif.mjs';import {jourLocal,contrats} from '../profil.js';import {chargerCombat} from './moteur.mjs';
const {chromium}=createRequire(import.meta.url)('playwright'),racine=new URL('../../',import.meta.url).pathname,sortie=process.argv[2];if(sortie)mkdirSync(sortie,{recursive:true});
const type={'.html':'text/html','.js':'text/javascript','.css':'text/css','.woff2':'font/woff2','.webp':'image/webp'};
const srv=http.createServer((q,r)=>{const f=path.join(racine,q.url.split('?')[0]==='/'?'index.html':q.url.split('?')[0]);try{const d=readFileSync(f);r.setHeader('content-type',type[path.extname(f)]||'text/plain');r.end(d)}catch{r.statusCode=404;r.end()}}).listen(0);
const base='http://localhost:'+srv.address().port+'/',K='outbinched.sentier.v1',plein=JSON.stringify(profilFictif(jourLocal())),nav=await chromium.launch(),faute=[];
async function ouvrir(v,sauvegarde){const c=await nav.newContext(v),p=await c.newPage();p.on('pageerror',e=>faute.push(String(e)));p.on('console',m=>m.type()==='error'&&faute.push(m.text()));p.on('response',r=>r.status()>=400&&!r.url().includes('favicon')&&faute.push(r.status()+' '+r.url()));
 await p.addInitScript(()=>{const s=Storage.prototype;window.ecrits=0;if(!location.pathname.includes('play'))for(const k of['setItem','removeItem','clear']){const f=s[k];s[k]=function(...a){window.ecrits++;return f.apply(this,a)}}});
 if(sauvegarde!==undefined){await p.goto(base+'menus/polices/OFL.txt');await p.evaluate(([k,x])=>localStorage.setItem(k,x),[K,sauvegarde])}return p}
const pages=['','preparer','campagne','collection','chefs','armees','progression','contrats','forge','butin','succes'];
const aller=async(p,h)=>{await p.goto(base+'#'+h);await p.waitForSelector('#vue>*');await p.waitForTimeout(80)};
const deborde=p=>p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
const petits=p=>p.evaluate(()=>[...document.querySelectorAll('button,a,select,input[type=search]')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.height<43.5&&!e.closest('label')}).map(e=>e.className+':'+e.textContent.trim().slice(0,30)+':'+Math.round(e.getBoundingClientRect().height)));
const etapes=[];const ok=async(n,f)=>{try{await f();etapes.push('ok  '+n)}catch(e){etapes.push('KO  '+n+' → '+e.message.split('\n').slice(0,6).join(' '));process.exitCode=1}};
const formats={pc:{viewport:{width:1366,height:768}},telephone:{viewport:{width:393,height:852},hasTouch:true,isMobile:true},petit:{viewport:{width:360,height:640},hasTouch:true,isMobile:true},paysage:{viewport:{width:852,height:393},hasTouch:true,isMobile:true}};
for(const [f,v] of Object.entries(formats)){
 const p=await ouvrir({...v,deviceScaleFactor:sortie?2:1},plein);
 for(const h of pages)await ok(`${f} · ${h||'accueil'}`,async()=>{await aller(p,h);assert.ok(await deborde(p)<=0,'déborde de '+await deborde(p));assert.ok(await p.evaluate(()=>[...document.querySelectorAll('.haut,.haut *')].every(e=>e.getBoundingClientRect().right<=innerWidth+3)),'en-tête coupé');if(f!=='pc')assert.deepEqual(await petits(p),[]);if(sortie)await p.screenshot({path:`${sortie}/${f}-${h||'accueil'}.png`})});
 await ok(f+' · aucune écriture, sauvegarde identique à l’octet',async()=>assert.deepEqual(await p.evaluate(k=>[ecrits,localStorage.getItem(k),localStorage.length],K),[0,plein,1]));await p.context().close()}
// Fermer les contextes entre parcours indépendants, y compris en cas d’échec.
const parcours=async(n,f)=>{try{await ok(n,f)}finally{await Promise.all(nav.contexts().map(c=>c.close()))}};
await parcours('PC · recherche, filtre, fiche et flèches',async()=>{const p=await ouvrir(formats.pc,plein);await aller(p,'collection');assert.equal(await p.locator('.etagere .piece').count(),27);assert.equal(await p.locator('.piece.absente').count(),16);
 await p.fill('#cherche','véra');assert.equal(await p.locator('.etagere .piece').count(),1);await p.click('.etagere .piece');assert.match(await p.innerText('#fiche'),/Encore 197,5 éclats/);await p.fill('#cherche','');await p.selectOption('[data-f=role]','healer');assert.equal(await p.locator('.etagere .piece').count(),4);await p.selectOption('[data-f=role]','');await p.click('[data-unite=gorlok]');assert.match(await p.innerText('#fiche'),/Emblème de Fer/);await p.click('#fiche [data-partie=".pouvoirs"]');const t=await p.innerText('#fiche');assert.match(t,/Provocation/);assert.match(t,/Rempart/);await p.click('#fiche [data-partie=".histoire"]');assert.match(await p.innerText('#fiche'),/Pour que ça se termine plus vite/);await p.focus('[data-unite=gorlok]');await p.keyboard.press('ArrowRight');assert.match(await p.innerText('#fiche h2'),/Bramm/)});
await parcours('Tactile · fiche en feuille, fermeture',async()=>{const p=await ouvrir(formats.telephone,plein);await aller(p,'collection');await p.tap('[data-unite=kevin]');assert.ok(await p.isVisible('dialog[open]'));if(sortie)await p.screenshot({path:sortie+'/telephone-fiche.png'});await p.tap('[data-fermer]');assert.equal(await p.locator('dialog[open]').count(),0);await p.tap('#nav a:nth-child(4)');await p.waitForSelector('.armees');await p.tap('[data-equipe="1"]');assert.match(await p.innerText('.scene h2'),/Équipe 2/);assert.equal(await p.locator('.scene .poste').count(),9)});
await parcours('Atlas · 7 lieux, 9 missions, lieu partagé, M5 fermée',async()=>{const p=await ouvrir(formats.pc,plein);await aller(p,'campagne');assert.equal(await p.locator('.lieu').count(),7);assert.equal(await p.locator('.rail button').count(),9);await p.click('[data-lieu=ruines]');const a=await p.innerText('#ordre h2');await p.click('[data-lieu=ruines]');assert.notEqual(a,await p.innerText('#ordre h2'));await p.click('.rail [data-mission="5"]');assert.equal(await p.locator('#ordre a').count(),0);for(const n of[1,2,3,4]){await p.click(`.rail [data-mission="${n}"]`);assert.equal(await p.getAttribute('#ordre a.rouge','href'),'./play.html#m'+n)}});
await parcours('Chefs · un nommé, onze anonymes',async()=>{const p=await ouvrir(formats.pc,plein);await aller(p,'chefs');assert.equal(await p.locator('.inconnu').count(),11);assert.equal(await p.locator('.inconnu a,.inconnu button').count(),0)});
await parcours('Profil absent, cassé, secouru',async()=>{let p=await ouvrir(formats.pc);await aller(p,'collection');assert.match(await p.innerText('#vue'),/Aucune partie enregistrée/);assert.equal(await p.evaluate(()=>localStorage.length),0);await p.context().close();p=await ouvrir(formats.pc,'{casse');for(const h of pages)await aller(p,h);assert.match(await p.innerText('#vue'),/illisible/);await p.evaluate(([k,x])=>localStorage.setItem(k+'.bak',x),[K,plein]);await p.reload();assert.match(await p.innerText('#vue'),/copie de secours/)});
await parcours('Aller-retour réel avec le moteur : M1 à M4, bataille reprise',async()=>{const p=await ouvrir(formats.pc,plein);for(const n of[1,2,3,4]){await aller(p,'campagne/'+n);await p.click('#ordre a.rouge');await p.waitForSelector('#fight');await p.click('[data-a=pause]');await p.click('[data-a=portal]');await p.waitForSelector('.appel');await aller(p,'campagne/'+(n%4+1));assert.match(await p.innerText('#ordre'),new RegExp('en cours en mission 0'+n));await aller(p,'');assert.match(await p.innerText('.appel'),/Reprendre/);if(sortie&&n===1)await p.screenshot({path:sortie+'/pc-reprise.png'});
  await p.evaluate(([k,x])=>{localStorage.clear();localStorage.setItem(k,x)},[K,plein]);await p.reload()}});
await parcours('Recrutement fait dans le moteur, visible dans les menus',async()=>{const p=await ouvrir(formats.pc,plein);await p.goto(base+'play.html#equipe');await p.click('[data-a=team]');await p.click('[data-info=fenwick]');await p.click('[data-a=buy]');await aller(p,'collection/fenwick');assert.match(await p.innerText('#fiche'),/Niveau 1/);assert.match(await p.innerText('#bourse'),/62,5/)});
await parcours('Anciennes adresses',async()=>{const p=await ouvrir(formats.pc,plein);await aller(p,'bazar');assert.match(await p.innerText('h1'),/Forge/);await aller(p,'nimporte');assert.match(await p.innerText('h1'),/Brawls/)});
await ok('Préparation M1 · huit cartes lisibles à 320 px et retour à la réserve',async()=>{
 const p=await ouvrir({...formats.petit,viewport:{width:320,height:568}},plein);
 await aller(p,'preparer');await p.evaluate(()=>document.fonts.ready);
 const cartes=p.locator('.main-depart button,.reserve button');
 assert.deepEqual(await cartes.evaluateAll(l=>l.map(b=>b.dataset.unite)),JSON.parse(plein).p.army.ids);
 for(const carte of await cartes.all()){
  assert.match(await carte.innerText(),/\d+ mana/);
  assert.ok(await carte.evaluate(b=>{
   const nom=b.querySelector('b');
   return nom?.innerText.trim()&&nom.scrollWidth<=nom.clientWidth&&b.scrollWidth<=b.clientWidth&&b.offsetWidth>=44&&b.offsetHeight>=44
  }),await carte.getAttribute('data-unite'));
 }
 const dernier=cartes.last();await dernier.scrollIntoViewIfNeeded();
 const y=await p.evaluate(()=>scrollY);await dernier.tap();await p.locator('#feuille [data-fermer]').tap();
 assert.equal(await p.evaluate(()=>scrollY),y);assert.equal(await deborde(p),0);
 assert.equal(await p.evaluate(()=>ecrits),0);await p.context().close()
});
await ok('Sentier · chef, progression, collection et retour',async()=>{
 const p=await ouvrir(formats.telephone,plein);await aller(p,'preparer');
 assert.equal(await p.locator('.main-depart button').count(),4);
 assert.equal(await p.locator('.reserve button').count(),4);
 await p.click('.capitaine');await p.click('dialog [data-partie=".pouvoirs"]');
 assert.match(await p.innerText('dialog'),/Corde tendue/);
 await p.click('[data-fermer]');await aller(p,'collection');
 assert.equal(await p.locator('.etagere button').count(),27);
 assert.equal(await p.evaluate(()=>ecrits),0);await p.context().close()
});
await ok('Formation et forge · gestion par le moteur',async()=>{
 const p=await ouvrir(formats.pc,plein);await aller(p,'armees');
 await p.click('[data-equipe="1"]');assert.match(await p.innerText('.scene'),/Aperçu uniquement/);
 assert.equal(await p.locator('.ordres [href="#preparer"]').count(),0);await p.click('.actions [data-gestion]');
 const jeu=p.frameLocator('.gestion iframe');
 assert.equal(await jeu.locator('#preset').inputValue(),'1');
 await jeu.locator('[data-a=loadTeam]').click();await p.click('.gestion .bouton');
 await p.waitForSelector('.gestion',{state:'detached'});
 assert.deepEqual(await p.evaluate(k=>JSON.parse(localStorage.getItem(k)).p.army,K),JSON.parse(plein).p.presets[1]);
 await aller(p,'forge');await p.selectOption('#comparer','gorlok');
 assert.match(await p.innerText('[data-essai=em_iron]'),/Équipé/);
 await p.click('#commande a');assert.equal(await jeu.locator('#forgeUnit').inputValue(),'gorlok');
 await p.click('.gestion .bouton');assert.equal(await p.evaluate(()=>ecrits),0);await p.context().close()
});
await ok('Collection tactile · positions, filtres, progression et recrutement',async()=>{
 const p=await ouvrir(formats.telephone,plein);await aller(p,'collection');
 await aller(p,'campagne/1');assert.ok(await p.locator('#carte').evaluate(c=>c.scrollWidth===c.clientWidth));
 await p.click('[data-zoom]');assert.ok(await p.locator('#carte').evaluate(c=>c.scrollWidth>c.clientWidth));
 await p.click('[data-zoom]');await aller(p,'collection');
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),formats.telephone.viewport.width);
 await p.click('[data-groupe=armee]');
 assert.deepEqual((await p.locator('.piece u').allTextContents()).sort(),Array.from('12345678'));
 await p.click('.piece:first-child');await p.click('dialog [data-pas="1"]');
 assert.equal(await p.locator('dialog h2').innerText(),await p.innerText('.piece:nth-child(2) strong'));
 await p.click('dialog [data-partie=".evolution"]');assert.match(await p.innerText('dialog'),/déploiement/);
 await p.click('[data-fermer]');await p.click('[data-groupe=abordables]');
 await p.click('.piece[data-unite=fenwick]');await p.click('#feuille [data-gestion=equipe]');
 await p.frameLocator('.gestion iframe').locator('[data-a=buy]').click();
 await p.click('.gestion .bouton');await p.waitForSelector('.gestion',{state:'detached'});await p.waitForSelector('#feuille[open]');
 assert.match(await p.innerText('#feuille'),/Niveau 1/);assert.match(await p.innerText('#bourse'),/62,5/);
 assert.equal(await p.evaluate(()=>ecrits),0);await p.context().close()
});
for(const v of [formats.telephone,formats.paysage,formats.pc])await ok('Plans du Sentier · '+v.viewport.width,async()=>{
 const p=await ouvrir(v);await aller(p,'preparer');const plan=p.locator('.strategies');
 assert.equal(await plan.locator('[data-plan]').count(),2);assert.equal(await plan.locator('.voie').count(),3);
 const un=await plan.innerText();await p.focus('[data-plan="1"]');await p.keyboard.press('Enter');
 assert.equal(await p.getAttribute('[data-plan="1"]','aria-pressed'),'true');assert.notEqual(await plan.innerText(),un);
 assert.equal(await p.evaluate(()=>document.activeElement.dataset.plan),'1');assert.ok(await deborde(p)<=0);
 assert.equal(await plan.locator('a').getAttribute('href'),'./play.html#m1');
 await aller(p,'collection/gorlok');const fiche=await p.locator('#feuille[open]').count()?'#feuille ':'#fiche ';await p.click(fiche+'[data-partie=".pouvoirs"]');assert.match(await p.innerText(fiche),/Sur le Sentier/);
 assert.equal(await p.evaluate(()=>ecrits+localStorage.length),0);await p.context().close()
});
for(const v of [formats.telephone,formats.paysage,formats.pc])await ok('Formation à corriger, échange réel, restauration · '+v.viewport.width,async()=>{
 const neuf=JSON.parse(JSON.stringify(chargerCombat().create())),d=[...neuf.army.ids],x=[...d];[x[2],x[7]]=[x[7],x[2]];neuf.army.ids=x;
 const p=await ouvrir(v,JSON.stringify({p:neuf,s:null,rev:0,defeats:0,sound:true}));await aller(p,'armees');
 assert.match(await p.innerText('.bilan'),/Gorlok \(Tank\) n’arrive pas en main/);assert.doesNotMatch(await p.innerText('.bilan'),/Prêt/);
 await p.click('.ligne.sentier:last-child a');await p.waitForSelector('.etat-plan.arevoir');
 assert.equal(await p.getAttribute('[data-plan="1"]','aria-pressed'),'true');
 const plan=p.locator('#plan');assert.doesNotMatch(await plan.innerText(),/Temps de référence|gagne en/);assert.match(await plan.innerText(),/Échange Gorlok \(place 8\) avec Cinderpocket \(place 3\)/);
 await p.click('.etat-plan [data-gestion]');const jeu=p.frameLocator('.gestion iframe');await jeu.locator('#slot').waitFor();await p.waitForTimeout(150);
 assert.equal(await jeu.locator('#slot').inputValue(),'2');const b=await jeu.locator('[data-a=place]').boundingBox();assert.ok(b.y>=0&&b.y+b.height<=v.viewport.height,'Permuter hors écran');
 assert.deepEqual(await p.evaluate(k=>JSON.parse(localStorage.getItem(k)).p.army.ids,K),x);
 await jeu.locator('[data-a=place]').click();await p.click('.gestion .bouton');await p.waitForSelector('.etat-plan.pret');
 assert.match(await plan.innerText(),/Temps de référence : 31 s/);assert.deepEqual(await p.evaluate(k=>JSON.parse(localStorage.getItem(k)).p.army.ids,K),d);
 assert.ok(await deborde(p)<=0);await p.context().close()
});
for(const v of [formats.telephone,formats.pc])await ok('Première visite et retour M1 · '+v.viewport.width,async()=>{
 const p=await ouvrir(v);await aller(p,'');assert.match(await p.innerText('.appel'),/Première bataille/);
 await p.click('.raccourcis [href="#preparer"]');assert.match(await p.innerText('.briefing:first-child'),/Premier geste/);
 assert.equal(await p.locator('.briefing .rouge').getAttribute('href'),'./play.html#m1');
 await aller(p,'collection');assert.equal(await p.locator('.piece').count(),27);
 assert.ok(await p.locator('.piece strong').evaluateAll(l=>l.every(e=>e.scrollWidth<=e.clientWidth+1)));
 await p.click('[data-groupe=abordables]');await p.click('.vide-recrues a');
 assert.equal(await p.evaluate(()=>localStorage.length),0);
 const sauvegarde=JSON.parse(plein);sauvegarde.p.latest={mission:'m1',won:false,xp:0,gold:0,shards:0,training:{kevin:2}};
 await p.goto(base+'menus/polices/OFL.txt');await p.evaluate(([k,v])=>localStorage.setItem(k,v),[K,JSON.stringify(sauvegarde)]);
 await aller(p,'');await p.click('.apercu[href="#butin"]');assert.match(await p.innerText('.petite'),/\+2 XP/);
 await p.click('.petite [data-unite=kevin]');assert.match(await p.innerText('#feuille h2'),/Kevin/);
 assert.equal(await p.evaluate(()=>ecrits),0);await p.context().close()
});
for(const v of [formats.telephone,formats.pc])await parcours('Butin et rééquipement · '+v.viewport.width,async()=>{
 const p=await ouvrir(v,plein),jeu=p.frameLocator('.gestion iframe');
 const lire=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).p,K);
 const fermer=async()=>{await p.click('.gestion .bouton');await p.waitForSelector('.gestion',{state:'detached'})};
 await aller(p,'butin');
 assert.match(await p.innerText('.gain-unite [data-unite=gorlok]'),/Encore 1 XP/);
 await p.click('.gain-unite [href="#forge/gorlok"]');
 assert.equal(await p.inputValue('#comparer'),'gorlok');
 assert.equal(await p.locator('[data-essai=em_flame] .baisse').count(),1);
 assert.equal(await p.locator('[data-essai=em_flame] .hausse').count(),1);
 await p.click('[data-sceau=em_flame]');
 const cible=jeu.locator('[data-id=em_flame][data-unit=gorlok]');
 await cible.waitFor();
 assert.deepEqual(await lire(),JSON.parse(plein).p);
 assert.ok(await cible.evaluate(b=>b.getBoundingClientRect().bottom<=b.ownerDocument.defaultView.innerHeight));
 await cible.click();await fermer();
 assert.match(await p.innerText('[data-essai=em_flame]'),/Équipé/);
 const profil=await lire();
 assert.equal(profil.gold,265);assert.equal(profil.equipped.gorlok,'em_flame');assert.equal(profil.equipped.cinderpocket,'em_flame');
 await p.click('[data-sceau=em_wind]');await jeu.locator('[data-id=em_wind][data-a=forge]').click();await fermer();
 assert.equal((await lire()).gold,175);assert.equal((await lire()).equipped.gorlok,'em_flame');
 await p.click('[data-sceau=em_flame]');await cible.click();await fermer();
 assert.equal((await lire()).equipped.gorlok,undefined);assert.equal((await lire()).gold,175);
 await p.selectOption('#comparer','kevin');await p.reload();assert.equal(await p.inputValue('#comparer'),'kevin');
 assert.equal(await p.evaluate(()=>ecrits),0)
});
await parcours('Forge · or insuffisant et cible inconnue',async()=>{
 const p=await ouvrir(formats.telephone);await aller(p,'forge/inconnue');
 assert.equal(await p.locator('[data-sceau]').count(),0);
 assert.match(await p.innerText('.forge'),/Manque 90 or/);
 assert.equal(await p.evaluate(()=>localStorage.length),0)
});
await parcours('Fiches · filtres tactiles, onglet conservé et formation active',async()=>{
 const p=await ouvrir(formats.telephone,plein);await aller(p,'armees');
 await p.click('[data-equipe="1"]');await aller(p,'collection');
 assert.equal(await p.isVisible('#criteres'),false);
 await p.click('.affiner');await p.selectOption('[data-f=role]','healer');
 assert.equal(await p.locator('.piece').count(),4);
 await p.click('.resultats [data-effacer]');await p.click('[data-groupe=acquises]');
 assert.equal(await p.locator('.piece').count(),11);
 await p.click('[data-groupe=armee]');
 assert.deepEqual(await p.locator('.piece').evaluateAll(l=>l.map(b=>b.dataset.unite)),JSON.parse(plein).p.army.ids);
 await p.click('.piece:first-child');await p.click('#feuille [data-partie=".pouvoirs"]');
 await p.click('#feuille [data-pas="1"]');assert.match(await p.innerText('#feuille'),/Provocation/);
 await p.click('#feuille .position');await p.waitForSelector('.scene');assert.match(await p.innerText('.scene h2'),/Armée actuelle/);
 await aller(p,'chefs');assert.equal(await p.locator('.compagnie button').count(),8);
 assert.equal(await p.locator('.compagnie .aide').count(),1);
 assert.equal(await p.innerText('.chefs .cartouche'),'Rare');
 await p.click('.compagnie .aide');await p.click('#feuille .inscription');
 assert.equal(await p.inputValue('#comparer'),'maribel');
 assert.equal(await p.evaluate(()=>ecrits),0);assert.equal(await p.evaluate(k=>localStorage.getItem(k),K),plein)
});
for(const v of [formats.telephone,formats.pc])await parcours('Bilan → collection filtrée → forge · '+v.viewport.width,async()=>{
 const h=JSON.parse(plein),day='2026-12-01',q=contrats(h.p,day)[0];
 Object.assign(h.p.latest,{day,quests:[q.id],gold:q.reward,mission:'m1'});
 const brut=JSON.stringify(h),p=await ouvrir(v,brut);
 await p.clock.setFixedTime(new Date('2026-12-02T12:00:00'));
 await aller(p,'');assert.match(await p.innerText('.apercu[href="#contrats"]'),/Indisponible/);
 await aller(p,'collection');if(v.hasTouch)await p.click('.affiner');
 await p.selectOption('[data-f=role]','healer');await aller(p,'butin');
 assert.ok((await p.innerText('.versements')).includes(q.label));
 await p.click('.gain-unite [data-unite=kevin]');await p.click('#feuille .vers-collection');
 const fiche=v.hasTouch?'#feuille':'#fiche';
 await p.waitForSelector(fiche+' [data-personnage=kevin]');assert.equal(await p.inputValue('[data-f=role]'),'');
 await p.click(fiche+' .inscription');assert.equal(await p.inputValue('#comparer'),'kevin');
 await p.click('#modele button');await p.click('#feuille .vers-collection');
 await p.waitForSelector(fiche+' [data-personnage=kevin]');
 assert.equal(await p.evaluate(()=>ecrits),0);assert.equal(await p.evaluate(k=>localStorage.getItem(k),K),brut);
});
for(const v of [formats.telephone,formats.pc])await parcours('Bilan · reçus incomplets ou incohérents · '+v.viewport.width,async()=>{
 const h=JSON.parse(plein),day='2026-12-01',q=contrats(h.p,day)[0];
 for(const [quests,gold] of [[[q.id,'unknown'],q.reward],[[q.id,q.id],q.reward],[[q.id],q.reward+1]]){
  Object.assign(h.p.latest,{day,quests,gold,mission:'m1'});
  const brut=JSON.stringify(h),p=await ouvrir(v,brut);
  await aller(p,'butin');await aller(p,'collection');await aller(p,'butin');
  assert.ok(await p.isVisible('.gain-unite'));
  assert.equal(await p.locator('.versements').count(),0,JSON.stringify({quests,gold}));
  assert.equal(await p.evaluate(()=>ecrits),0);assert.equal(await p.evaluate(k=>localStorage.getItem(k),K),brut);
  await p.context().close();
 }
});
for(const v of [{...formats.telephone,viewport:{width:320,height:568}},formats.telephone,formats.paysage,formats.pc])
 await parcours('Fiche, équipe et forge · focus visible · '+v.viewport.width,async()=>{
  const p=await ouvrir(v,plein),touche=k=>p.keyboard.press(k);
  const actif=async s=>assert.ok(await p.evaluate(s=>{
   const a=document.activeElement,r=a.getBoundingClientRect();
   return a.matches(s)&&a.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
  },s),s);
  const activer=async s=>{
   const a=p.locator(s);
   if(v.hasTouch)await a.tap();else{await a.focus();await touche('Enter')}
  };
  await aller(p,'collection');
  const carte='.piece[data-unite=kevin]',zone=v.hasTouch?'#feuille':'#fiche';
  await activer(carte);
  if(!v.hasTouch){await actif('#fiche [data-partie=".stats"]');await touche('Tab');await touche('Enter')}
  else await activer(zone+' [data-partie=".pouvoirs"]');
  await actif(zone+' [data-partie=".pouvoirs"][aria-pressed=true]');
  assert.ok(await p.locator(zone).evaluate(z=>{
   const y=s=>z.querySelector(s).getBoundingClientRect().top;
   return y('[data-volet]:not([hidden])')+40<y('.choix-fiche')
  }));
  await touche('Escape');await actif(carte);
  await aller(p,'armees');await activer('[data-equipe="1"]');
  await actif(v.hasTouch?'.ordres [data-gestion]':'[data-equipe="1"]');
  const poste='.poste[data-unite=thornbark]';
  await activer(poste);await activer('#feuille [data-gestion=intendance]');
  await p.click('.gestion button');await p.waitForSelector('.gestion',{state:'detached'});
  await touche('Escape');await actif(poste);
  await aller(p,'forge');await p.selectOption('#comparer','gorlok');
  const fer='[data-sceau=em_iron]';
  assert.match(await p.getAttribute(fer,'aria-label'),/Fer.*Gorlok/);
  await activer(fer);await p.click('.gestion button');await p.waitForSelector('.gestion',{state:'detached'});
  await actif(fer);assert.equal(await deborde(p),0);
  assert.equal(await p.evaluate(()=>ecrits),0);assert.equal(await p.evaluate(k=>localStorage.getItem(k),K),plein);
 });
for(const [width,height] of [[320,568],[393,660],[393,852],[667,375],[852,393],[1366,768]]){
 await ok('M1 sans WebGL · file hors terrain et main stable à '+width+'×'+height,async()=>{
  const p=await ouvrir({viewport:{width,height},hasTouch:true,isMobile:width<1000});
  try{
   await p.addInitScript(()=>{
    const contexte=HTMLCanvasElement.prototype.getContext,raf=requestAnimationFrame;
    HTMLCanvasElement.prototype.getContext=function(type,...args){return type.startsWith('webgl')?null:contexte.call(this,type,...args)};
    // Figer uniquement la boucle de combat pour ne pas dépendre de la vitesse du navigateur.
    window.requestAnimationFrame=f=>f.name==='loop'?0:raf(f);
   });
   await p.goto(base+'play.html#m1');
   await p.waitForSelector('#fight.plat #lignesM1');
   await p.evaluate(()=>document.fonts.ready);
   const carte=nom=>p.locator('.deck button').filter({hasText:nom}).tap();
   const voie=i=>p.locator('button[data-front]').nth(i).tap();
   const cadre=()=>p.evaluate(()=>['#battle','#lignesM1','.deck'].map(q=>{
    const {x,y,width,height}=document.querySelector(q).getBoundingClientRect();
    return [x,y,width,height].map(Math.round);
   }));
   const consulter=async(nom)=>{
    const pause=p.locator('[data-a=pause]'),avant=await cadre();
    assert.ok((await pause.boundingBox()).height>=44);
    assert.match(await pause.innerText(),nom?/Fiche/:/Buts/);
    await pause.tap();
    const panneau=p.locator('#cover .tactique'),fiche=panneau.locator('.m1fiche');
    assert.equal(await fiche.isVisible(),!!nom);
    if(nom){
     assert.equal(await fiche.locator('b').innerText(),nom);
     assert.equal(await fiche.locator('dd').count(),4);
    }
    const buts=await panneau.locator('.m1buts').innerText();
    assert.match(buts,/Totem > 80 %/);assert.match(buts,/Moins de 40 s/);
    assert.ok(await panneau.evaluate(el=>el.scrollWidth<=el.clientWidth&&el.contains(document.activeElement)));
    if(nom==='Willow')assert.match(await panneau.innerText(),/Maribel → Chaussée · File non enregistrée/);
    const etat=await p.evaluate(k=>localStorage.getItem(k),K);
    await panneau.locator('[data-a=resume]').tap();
    assert.equal(await p.evaluate(k=>localStorage.getItem(k),K),etat);
    assert.deepEqual(await cadre(),avant);
    return JSON.parse(etat).s.played;
   };
   await consulter();
   await carte('Gorlok');
   assert.deepEqual(await consulter('Gorlok'),{});
   await voie(0);await carte('Bramm');await voie(2);await carte('Maribel');
   const avant=await cadre();
   await voie(1);
   for(const action of ['Mettre en file','Annuler']){
    assert.deepEqual(await cadre(),avant);
    const bouton=p.locator('#fileMana button');
    if(action==='Annuler'){
     await carte('Willow');
     assert.deepEqual(await consulter('Willow'),{gorlok:1,bramm:1});
     assert.match(await p.locator('.deck .sel').innerText(),/Willow/);
     assert.match(await p.locator('#fileMana').innerText(),/Maribel/);
    }
    assert.equal(await bouton.innerText(),action);
    assert.ok(await bouton.evaluate(b=>{
     const r=b.getBoundingClientRect(),zone=b.parentElement.getBoundingClientRect();
     return zone.top>=document.querySelector('#battle').getBoundingClientRect().bottom&&
      r.height>=44&&r.left>=0&&r.right<=innerWidth&&[1,22,43].every(y=>document.elementFromPoint(r.left+20,r.top+y)===b);
    }));
    await bouton.tap();
   }
   assert.deepEqual(await cadre(),avant);
   assert.ok(await p.locator('#fileMana').isHidden());
   // Quitter la vue perd l’ordre, mais conserve le combat et la possession.
   const action=a=>p.locator('[data-a='+a+']').tap();
   const bataille=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).s,K);
   await voie(1);await p.locator('#fileMana button').tap();
   await action('pause');
   assert.match(await p.locator('#cover').innerText(),/Willow → Chaussée · File non enregistrée/);
   const avantSortie=await bataille();
   await action('home');await action('play');
   assert.ok(await p.locator('#fileMana').isHidden());
   assert.deepEqual(await bataille(),avantSortie);
   await carte('Ranulf');await voie(2);await carte('Ranulf');await action('pause');
   const possession=await bataille();
   assert.equal(possession.control,true);
   assert.match(await p.locator('#cover').innerText(),/Ranulf · Racines/);
   await action('home');
   assert.match(await p.locator('[data-a=play]').innerText(),/Reprendre avec Ranulf/);
   await action('play');await p.reload();
   await p.waitForSelector('[data-skill=leave]');
   assert.deepEqual(await bataille(),possession);
  }finally{await p.context().close()}
 });
}
// Hauteurs utiles du cockpit après retrait de la barre de retour de 64 px.
for(const [width,height] of [[667,311],[852,329]]){
 await ok('M1 · accueil et aide accessibles sans défiler à '+width+'×'+height,async()=>{
  const p=await ouvrir({...formats.paysage,viewport:{width,height}});
  try{
   const visible=async bouton=>assert.ok(await bouton.evaluate(el=>{
    const r=el.getBoundingClientRect();
    return r.height>=44&&r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth&&
     el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
   }));
   const action=a=>p.locator('[data-a='+a+']');
   const verifier=async()=>{
    await p.waitForFunction(()=>document.querySelector('#land')?.sky);
    await p.evaluate(()=>document.fonts.ready);
    const aide=p.locator('[data-a=tuto]:visible');
    assert.equal(await aide.count(),1);
    assert.ok(await p.evaluate(()=>document.querySelector('#app').scrollHeight<=innerHeight));
    await visible(action('portal'));await visible(action('play'));await visible(aide);
    const etat=await p.evaluate(k=>localStorage.getItem(k),K);
    await aide.tap();
    await visible(action('fermerGuide'));
    assert.ok(await action('fermerGuide').evaluate(b=>document.activeElement===b));
    if(width===667)await p.keyboard.press('Escape');else await action('fermerGuide').tap();
    await p.waitForSelector('dialog',{state:'detached'});
    assert.ok(await aide.evaluate(b=>document.activeElement===b));
    assert.equal(await p.evaluate(k=>localStorage.getItem(k),K),etat);
   };
   await p.goto(base+'play.html');
   await verifier();
   await action('play').tap();
   await p.locator('.deck .lead').tap();
   await p.locator('button[data-front]').nth(1).tap();
   await p.locator('.deck .lead').tap();
   await action('pause').tap();
   await action('home').tap();
   assert.match(await action('play').innerText(),/Reprendre avec Ranulf/);
   await verifier();
   await action('play').tap();
   await p.waitForSelector('[data-skill=leave]');
  }finally{await p.context().close()}
 });
}
await parcours('M1 · intégrer puis permuter entre Main 4 et Réserve 1 à 320 px',async()=>{
 const p=await ouvrir({...formats.telephone,viewport:{width:320,height:568}},plein);
 await p.goto(base+'play.html#equipe');
 await p.tap('[data-a=team]');await p.tap('[data-info=ossuar]');
 const lire=()=>p.evaluate(k=>localStorage.getItem(k),K);
 const choisir=async i=>{
  const avant=await lire();
  await p.selectOption('#slot',String(i));
  assert.equal(await lire(),avant);
  for(const s of ['#slot','[data-a=place]']){
   const b=await p.locator(s).boundingBox();
   assert.ok(b.height>=44&&b.x>=0&&b.x+b.width<=320);
  }
 };
 const ordre=async()=>{
  const ids=JSON.parse(await lire()).p.army.ids;
  const groupes=await p.locator('.formationM1 [role=group]').evaluateAll(gs=>gs.map(g=>[...g.children].map(b=>b.dataset.info)));
  assert.deepEqual(groupes,[ids.slice(0,4),ids.slice(4)]);
  return ids;
 };
 assert.deepEqual((await p.locator('#slot option').allTextContents()).map(t=>t.split(' · ')[0]),
  ['Main 1','Main 2','Main 3','Main 4','Réserve 1','Réserve 2','Réserve 3','Réserve 4']);
 const ids=await ordre();await choisir(3);
 assert.match(await p.innerText('#actuel'),/Hors formation/);
 assert.match(await p.innerText('#effetPlace'),/remplacera Yuna/);
 await p.tap('[data-a=place]');ids[3]='ossuar';assert.deepEqual(await ordre(),ids);
 assert.match(await p.innerText('#actuel'),/Main 4/);
 assert.match(await p.innerText('#effetPlace'),/Déjà/);
 await choisir(4);assert.match(await p.innerText('#effetPlace'),/Bramm passera en Main 4/);
 await p.tap('[data-a=place]');[ids[3],ids[4]]=[ids[4],ids[3]];
 assert.deepEqual(await ordre(),ids);assert.match(await p.innerText('#actuel'),/Réserve 1/);
 await p.tap('[data-a=play]');await p.waitForSelector('.deck [data-index="0"]');
 assert.deepEqual(JSON.parse(await lire()).s.deck,ids);
});
await nav.close();srv.close();await ok('aucune erreur de page',()=>assert.deepEqual(faute,[]));console.log(etapes.join('\n'))
