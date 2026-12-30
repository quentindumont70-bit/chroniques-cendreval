// Prototype consultation, patients et photos fictifs. MOTEUR=webkit : moteur de Safari sur ordinateur, profil iPhone 13 (pas un iPhone).
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const {chromium,webkit,devices}=require('playwright');
const root=path.resolve(__dirname,'..'),shots=process.env.SHOTS,MIME={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png'};
const server=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(new URL(q.url,'http://x').pathname));if(!f.startsWith(root)||!fs.existsSync(f)||fs.statSync(f).isDirectory())return r.writeHead(404).end();r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'}).end(fs.readFileSync(f))});
const step=n=>console.log('✓',n);
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://localhost:'+server.address().port+'/prototypes/tournee-consultation/',wk=process.env.MOTEUR==='webkit',browser=await(wk?webkit:chromium).launch(),errors=[],outside=[];
 const phone=async n=>{const c=await browser.newContext({...devices['iPhone 13'],serviceWorkers:'block',acceptDownloads:true,locale:'fr-FR',timezoneId:'Europe/Paris'});await c.route(u=>!u.href.startsWith('http://localhost'),r=>{outside.push(n+' '+r.request().url());r.abort()});return c};
 const page=async(c,n,url)=>{const p=await c.newPage();p.on('pageerror',e=>errors.push(n+': '+e.message));p.on('dialog',d=>d.accept());await p.goto(base+url);return p};
 const shot=(p,n)=>shots&&p.screenshot({path:path.join(shots,n+'.png')});
 try{
 const A=await phone('A'),B=await phone('B'),a=await page(A,'A','titulaire.html');
 const app=()=>a.frames().find(f=>/tournee-complete/.test(f.url())),tour=p=>p.frames().find(f=>/passation-fichier/.test(f.url()));
 await a.waitForFunction(()=>{try{return document.querySelector('iframe').contentWindow.eval('secureBooted&&!!secureKey&&typeof equipePeople==="function"')}catch{return false}});
 const days=await app().evaluate(async()=>{
  const c=document.createElement('canvas');c.width=c.height=64;c.getContext('2d').fillRect(0,0,64,64);const jpg=c.toDataURL('image/jpeg'),mk=(id,n,x)=>({id,n,a:'1 rue Fictive',h:'8h00',soins:'Pansement',acces:'',taches:[],tel:[],...x});
  st.set('guided',1);st.set('news',NEWS);document.getElementById('pk').classList.remove('on');
  const D=[TODAY,addD(TODAY,1),addD(TODAY,2),addD(TODAY,5)],wd=s=>DT(s).getDay();
  P=[mk('p1','CANARI-UN',{acces:'Digicode A12',cot:'SECRET-COTATION'}),mk('p2','CANARI-DEUX',{h:'9h15'}),mk('p3','CANARI-HORS',{only:[D[1]],j:[]})];await cfgSave();
  st.set('pb',[{k:'x',t:'SECRET-PERSO',at:1}]);st.set('pn_p1','Note fictive');
  st.set('planning_inf_v1',[{id:'i1',n:'Alix',c:'#2f80ed'},{id:'i2',n:'Camille',c:'#e0457b'}]);st.set('planning_v1',{[D[0]]:['i2'],[D[1]]:['i1'],[D[2]]:['i2'],[D[3]]:['i2']});await ensureVaultSaved();
  await tqEnsureLocalPhotos(true);const I=await import('./tournee-photo-identity.mjs');for(const p of [P[0],P[0],P[1]])await I.addVerifiedLocalPhoto({cryptoKey:secureKey,patient:p,url:jpg});render();
  return {D,p3:D.map(d=>list(d,true).some(p=>p.id==='p3'))};});
 assert.deepEqual(days.p3,[false,true,false,false],'CANARI-HORS : seulement le jour de l’autre');
 await a.evaluate(()=>refreshPeople());await a.locator('#who').selectOption({label:'Camille'});
 await a.getByRole('button',{name:'Afficher le code de lecture'}).click();const code=(await a.locator('#msg').textContent()).match(/[0-9A-Z]{4}(-[0-9A-Z]{4}){4}/)[0];
 const send=async()=>{const d=a.waitForEvent('download');await a.getByRole('button',{name:/Envoyer la mise à jour en lecture seule/}).click();const x=await d,f=path.join(os.tmpdir(),'consult-'+process.pid+'-'+Date.now()+'.txt');await x.saveAs(f);return f};
 const f1=await send();await a.getByText(/Fichier prêt : 3 jour\(s\), 2 patient\(s\), 3 photo\(s\)/).waitFor();assert.ok(!/CANARI|SECRET/.test(fs.readFileSync(f1,'utf8')));await shot(a,'1-titulaire');step('titulaire : un bouton, fichier chiffré, 3 jours non consécutifs, 2 patients sur 3, 3 photos');
 let b=await page(B,'B','consultation.html');await b.getByLabel('Code de lecture').fill('AAAA');await b.getByRole('button',{name:'Enregistrer le code'}).click();await b.getByText(/incomplet/).waitFor();
 await b.getByLabel('Code de lecture').fill(code);await shot(b,'2-code');await b.getByRole('button',{name:'Enregistrer le code'}).click();await b.getByText('Aucune donnée sur ce téléphone').waitFor();
 const ready=p=>p.locator('iframe[data-pret="1"]').waitFor({state:'attached',timeout:20000});
 const open=async f=>{await b.locator('#file').setInputFiles(f)};
 await open(f1);await ready(b);
 const seen=()=>tour(b).evaluate(()=>({P:P.map(p=>p.id).sort(),days:TOURNEE_GUEST.days,acces:P.find(p=>p.id==='p1').acces,ph:(PH.p1||[]).length+(PH.p2||[]).length,all:JSON.stringify([P,secureState]),jour:day}));
 let s=await seen();assert.deepEqual(s.P,['p1','p2']);assert.deepEqual(s.days,[days.D[0],days.D[2],days.D[3]]);assert.equal(s.ph,3);assert.ok(!/SECRET|CANARI-HORS/.test(s.all));await shot(b,'3-tournee');
 assert.equal(s.jour,days.D[0],'s’ouvre sur aujourd’hui, même après 13 h'); assert.equal(await tour(b).evaluate(()=>{goDay(1);return day}),days.D[2]);await tour(b).evaluate(()=>{goDay(-1);fiche('p1')});
 assert.equal(await tour(b).locator('#sheet textarea:not([disabled]),#sheet input:not([disabled])').count(),0);assert.ok(await tour(b).evaluate(()=>[...document.images].some(i=>i.src.startsWith('data:image/jpeg'))));await shot(b,'4-fiche');
 step('consultation : code tapé une fois, fiches et photos lues, aucun champ modifiable, saut au prochain jour travaillé');
 await b.getByRole('button',{name:'Mes jours'}).click();const shown=await b.locator('[data-on]').evaluateAll(L=>L.map(x=>x.dataset.on));assert.ok(shown.includes(days.D[0])&&!shown.includes(days.D[1]));await shot(b,'5-planning');step('planning : ses jours seulement');
 // Rien de lisible dans le stockage, et aucun coffre Tournée créé.
 const disk=await b.evaluate(async()=>{const d=await new Promise(r=>{const q=indexedDB.open('bigcthu_tournee_consultation_v1');q.onsuccess=()=>r(q.result)});const all=await new Promise(r=>{const q=d.transaction('s').objectStore('s').getAll();q.onsuccess=()=>r(q.result)});d.close();return {text:JSON.stringify(all)+JSON.stringify({...localStorage}),raw:all.some(x=>x instanceof CryptoKey&&x.extractable)}});
 assert.ok(!/CANARI|Fictive|tournee_v|coffre/i.test(disk.text),disk.text.slice(0,300));assert.equal(disk.raw,false);step('stockage : fichier chiffré et clé non extractible, aucun coffre créé');
 // Fermeture complète de la page puis réouverture : dernière version, sans fichier ni code.
 await b.close();b=await page(B,'B','consultation.html');await ready(b);assert.equal((await seen()).acces,'Digicode A12');assert.equal((await seen()).jour,days.D[0]);step('réouverture : dernière copie affichée sans rien retaper');
 await app().evaluate(async()=>{P=P.map(p=>p.id==='p1'?{...p,acces:'CODE-NEUF'}:p);await cfgSave();const I=await import('./tournee-photo-identity.mjs');await I.addVerifiedLocalPhoto({cryptoKey:secureKey,patient:P.find(p=>p.id==='p2'),url:(()=>{const c=document.createElement('canvas');c.width=c.height=50;return c.toDataURL('image/jpeg')})()})});
 const before=await app().evaluate(()=>JSON.stringify(secureState)),f2=await send();await open(f2);await b.getByText('✓ Mise à jour ouverte.').waitFor();await ready(b);s=await seen();assert.equal(s.acces,'CODE-NEUF');assert.equal(s.ph,4);step('mise à jour : nouveau code d’accès et nouvelle photo, sans retaper le code');
 await open(f1);await b.getByText(/plus ancien/).waitFor();const bad=path.join(os.tmpdir(),'bad-'+process.pid+'.txt');fs.writeFileSync(bad,'{"format":"x"}');await open(bad);await b.getByText(/n’est pas une mise à jour/).waitFor();
 await b.close();b=await page(B,'B','consultation.html');await ready(b);assert.equal((await seen()).acces,'CODE-NEUF');step('ancien ou mauvais fichier refusé, la bonne copie reste');
 await tour(b).evaluate(()=>{st.set('done_'+TODAY,['p1']);P[0].acces='PIRATE'});await b.close();b=await page(B,'B','consultation.html');await ready(b);assert.equal((await seen()).acces,'CODE-NEUF');assert.equal(await app().evaluate(()=>JSON.stringify(secureState)),before);step('sens unique : rien ne revient au titulaire');
 await b.close();b=await B.newPage();await b.clock.install({time:new Date(Date.now()+30*864e5)});await b.goto(base+'consultation.html');await b.getByText(/période est terminée/).waitFor();assert.equal(await b.locator('iframe').count(),0);step('période terminée : copie effacée');
 assert.deepEqual(errors,[]);console.log('requêtes externes tentées (bloquées) :',[...new Set(outside.map(x=>new URL(x.slice(2)).host))].join(', ')||'aucune');console.log('OK',wk?'WebKit simulé':'Chromium');
 }catch(e){console.log('erreurs page',errors);throw e}finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)});
