// node outils/navigateur.mjs [dossier de captures] : parcours réels dans Chromium (Playwright requis).
import assert from 'node:assert/strict';import http from 'node:http';import {readFileSync,mkdirSync} from 'node:fs';import {createRequire} from 'node:module';import path from 'node:path';
import {profilFictif} from './profil-fictif.mjs';import {jourLocal,contrats} from '../profil.js';
const {chromium}=createRequire(import.meta.url)('playwright'),racine=new URL('../../',import.meta.url).pathname,sortie=process.argv[2];if(sortie)mkdirSync(sortie,{recursive:true});
const type={'.html':'text/html','.js':'text/javascript','.css':'text/css','.woff2':'font/woff2'};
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
await ok('Difficulté : choisie au menu, jouée, reprise, verrous et choix gardé',async()=>{for(const f of['pc','telephone','petit','paysage']){const p=await ouvrir({...formats[f],deviceScaleFactor:sortie?2:1},plein);await aller(p,'campagne/2');assert.equal(await p.locator('[data-palier]:visible').count(),5);await p.click('[data-palier=cauchemar]:visible');assert.match(await p.innerText('#ordre'),/rang 6/);assert.equal(await p.locator('#ordre a.rouge').count(),0);
 await p.click('[data-palier=difficile]:visible');assert.match(await p.innerText('#ordre'),/48/);assert.match(await p.innerText('#ordre'),/150 % de PV/);assert.ok(await deborde(p)<=0);assert.deepEqual(await petits(p),[]);if(sortie)await p.screenshot({path:sortie+`/${f}-difficulte-menu.png`});await p.click('#ordre a.rouge');await p.waitForSelector('#fight');await p.waitForTimeout(400);assert.equal(await p.evaluate(k=>JSON.parse(localStorage.getItem(k)).p.run.difficulty,K),'difficile');
 if(sortie)await p.screenshot({path:sortie+`/${f}-difficulte-combat.png`});await p.reload();await p.waitForTimeout(300);assert.equal(await p.evaluate(k=>JSON.parse(localStorage.getItem(k)).p.run.difficulty,K),'difficile');await p.context().close();
 const q=await ouvrir({...formats[f],deviceScaleFactor:sortie?2:1},plein);await q.goto(base+'play.html');await q.waitForSelector('[data-a=palier]');assert.equal(await q.locator('[data-a=palier]:disabled').count(),2);await q.click('[data-id=facile]');await q.waitForTimeout(200);assert.ok(await deborde(q)<=0);const h=await q.locator('.paliers button').evaluateAll(l=>l.map(e=>{const r=e.getBoundingClientRect();return[r.height,r.right<=innerWidth,e.scrollWidth<=e.clientWidth+1]}));assert.ok(h.every(x=>x[0]>=40&&x[1]&&x[2]),JSON.stringify(h));assert.ok(await q.locator('.homeMain').evaluate(e=>e.getBoundingClientRect().bottom<=innerHeight),'accueil coupé');if(sortie)await q.screenshot({path:sortie+`/${f}-difficulte-jeu.png`});await q.context().close()}});
await ok('Bazar : achat au menu, objets utilisés en bataille et rechargés',async()=>{for(const f of['pc','telephone','petit','paysage']){const h=JSON.parse(plein);h.p.gold=500;h.p.market={rage_totem:1,frost_vial:1};const p=await ouvrir({...formats[f],deviceScaleFactor:sortie?2:1},JSON.stringify(h));await aller(p,'forge');assert.equal(await p.locator('.objet').count(),3);assert.ok(await deborde(p)<=0);assert.deepEqual(await petits(p),[]);
 await p.locator('.objet [data-gestion]').first().click();const jeu=p.frameLocator('.gestion iframe');await jeu.locator('[data-a=market][data-id=heal_potion]').click();if(sortie&&f!=='petit')await p.screenshot({path:sortie+`/${f}-bazar-achat.png`});await p.click('.gestion .bouton');await p.waitForSelector('.gestion',{state:'detached'});assert.match(await p.locator('.objet').first().innerText(),/Niveau 1/);if(sortie){await p.locator('.objet').first().scrollIntoViewIfNeeded();await p.screenshot({path:sortie+`/${f}-bazar-menu.png`})}
 for(const m of['m1','m2']){await p.goto(base+'play.html#'+m);await p.reload();await p.waitForSelector('#sac button');await p.waitForTimeout(1200);assert.equal(await p.locator('#sac button:disabled').count(),3);await p.locator('.deck [data-index="4"]').click();
  const voie=async()=>{const l=p.locator('[data-front="1"]');if(await l.count())await l.click();else{const r=await p.locator('#battle').boundingBox();await p.mouse.click(r.x+r.width/2,r.y+r.height*.62)}};await voie();await p.waitForSelector('#sac button:enabled');
  const g=await p.locator('#sac button').evaluateAll(l=>l.map(e=>{const r=e.getBoundingClientRect(),t=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return r.width>=44&&r.height>=44&&r.left>=0&&r.right<=innerWidth&&r.top>=0&&e.contains(t)}));assert.deepEqual(g,[true,true,true],f+m);
  await p.click('[data-objet=rage_totem]');await voie();assert.match(await p.innerText('[data-objet=rage_totem]'),/\d+ s/);if(sortie)await p.screenshot({path:sortie+`/${f}-bazar-${m}.png`});
  await p.locator('.deck [data-index="4"]').click();await p.waitForSelector('[data-k=q],.skill');await p.waitForTimeout(400);if(sortie)await p.screenshot({path:sortie+`/${f}-bazar-possession-${m}.png`});assert.ok(await p.locator('#sac button').evaluateAll(l=>l.every(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})),'objets couverts en possession '+f+m);
  await p.evaluate(k=>{const h=JSON.parse(localStorage.getItem(k));if(!(h.s.sac.rage_totem>30))throw Error('recharge non enregistrée')},K);await p.goto(base+'menus/polices/OFL.txt');await p.evaluate(k=>{const h=JSON.parse(localStorage.getItem(k));h.s=null;h.p.run=null;const t=JSON.stringify(h);localStorage.setItem(k,t);localStorage.setItem(k+'.bak',t)},K)}
 await p.context().close()}});
await parcours('Recrutement fait dans le moteur, visible dans les menus',async()=>{const p=await ouvrir(formats.pc,plein);await p.goto(base+'play.html#equipe');await p.click('[data-a=team]');await p.click('[data-info=fenwick]');await p.click('[data-a=buy]');await aller(p,'collection/fenwick');assert.match(await p.innerText('#fiche'),/Niveau 1/);assert.match(await p.innerText('#bourse'),/62,5/)});
await parcours('Anciennes adresses',async()=>{const p=await ouvrir(formats.pc,plein);await aller(p,'bazar');assert.match(await p.innerText('h1'),/Forge/);await aller(p,'nimporte');assert.match(await p.innerText('h1'),/Brawls/)});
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
 await aller(p,'');assert.doesNotMatch(await p.innerText('.apercu[href="#contrats"]'),/Indisponible/);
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
await nav.close();srv.close();await ok('aucune erreur de page',()=>assert.deepEqual(faute,[]));console.log(etapes.join('\n'))
