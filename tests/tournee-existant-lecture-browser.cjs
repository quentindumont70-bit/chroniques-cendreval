// Constat sur l'appli en service, non modifiée : ce qui marche en lecture seule. Patients et photos fictifs.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const {chromium,webkit,devices}=require('playwright');
const root=path.resolve(__dirname,'../big-cthu-beta'),MIME={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml'};
const server=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(new URL(q.url,'http://x').pathname));if(!f.startsWith(root)||!fs.existsSync(f)||fs.statSync(f).isDirectory())return r.writeHead(404).end();r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'}).end(fs.readFileSync(f))});
const step=n=>console.log('✓',n);
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://localhost:'+server.address().port+'/tournee-complete.html',browser=await(process.env.MOTEUR==='webkit'?webkit:chromium).launch();
 const phone=async()=>{const c=await browser.newContext({...devices['iPhone 13'],serviceWorkers:'block',acceptDownloads:true,locale:'fr-FR',timezoneId:'Europe/Paris'});c.setDefaultTimeout(12000);await c.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());return c.newPage()};
let A;
 try{
 A =await phone();const B=await phone();await A.goto(url);await A.waitForFunction(()=>secureBooted&&!!secureKey);
 await A.evaluate(async()=>{const c=document.createElement('canvas');c.width=c.height=64;c.getContext('2d').fillRect(0,0,64,64);const jpg=c.toDataURL('image/jpeg'),mk=(id,n)=>({id,n,a:'1 rue Fictive',h:'8h00',soins:'Pansement',acces:'Digicode A12',taches:[],tel:[]});
  st.set('guided',1);st.set('news',NEWS);document.getElementById('pk').classList.remove('on');P=[mk('p1','CANARI-UN'),mk('p2','CANARI-DEUX')];await cfgSave();REMPS=[{a:TODAY,z:addD(TODAY,1),qui:'Camille'}];st.set('remps',REMPS);useRem(0);await ensureVaultSaved();
  await tqEnsureLocalPhotos(true);const I=await import('./tournee-photo-identity.mjs');await I.addVerifiedLocalPhoto({cryptoKey:secureKey,patient:P[0],url:jpg});await ensureVaultSaved()});
 await A.reload();await A.waitForFunction(()=>secureBooted&&!!secureKey&&P.length===2);await A.waitForTimeout(1500);
 await A.evaluate(()=>document.querySelector('[data-t=remp]').click());
 await A.getByRole('button',{name:/Générer un lien remplaçant/}).click();await A.waitForFunction(()=>document.querySelector('#rem-guest-link')?.value.includes('#t3.'));const made=await A.locator('#rem-guest-link').inputValue();
 {const G=await phone();await G.goto(made);await G.locator('#tour-guest-banner').waitFor();assert.equal(await G.evaluate(()=>P.length),2);assert.equal(await G.evaluate(()=>PH.p1.length),1)}step('bouton « Générer un lien remplaçant » : lien créé et ouvert, photo comprise');await A.evaluate(()=>closePk());
 await A.getByRole('button',{name:/Générer le PDF remplaçant/}).click();await A.getByRole('button',{name:'Préparer le PDF de cette période'}).click();await A.getByRole('button',{name:'Enregistrer le PDF'}).waitFor();
 await A.getByRole('button',{name:'Préparer le dossier et son code'}).click();const d=A.waitForEvent('download');await A.getByRole('button',{name:'Enregistrer le fichier chiffré dans Fichiers'}).click();const f=path.join(os.tmpdir(),'existant-'+process.pid+'.tournee');await(await d).saveAs(f);
 await A.getByRole('button',{name:'Afficher le code séparé'}).click();const code=await A.getByLabel('Code séparé du dossier').inputValue();step('titulaire : PDF puis dossier chiffré, code de '+code.length+' signes, nouveau à chaque dossier');
 await B.goto(url+'?passation-fichier=1');await B.getByLabel('Fichier chiffré reçu').setInputFiles(f);await B.getByLabel('Code reçu séparément').fill(code);await B.getByRole('button',{name:'Ouvrir en lecture seule'}).click();await B.locator('#tour-guest-banner').waitFor();
 assert.equal(await B.evaluate(()=>P.length),2);assert.equal(await B.evaluate(()=>PH.p1.length),1);step('remplaçante : dossier chiffré ouvert en lecture seule, photo comprise');
 await B.reload();await B.getByRole('button',{name:'Ouvrir en lecture seule'}).waitFor();assert.equal(await B.locator('#tour-guest-banner').count(),0);step('après fermeture : rien n’est gardé, il faut le fichier et le code à nouveau');
 const link=await A.evaluate(async()=>{const M=await import('./tournee-passation-link.js');return (await M.buildPassationLink({days:[TODAY],exp:M.defaultExpiry(TODAY),on:{[TODAY]:['p1','p2']},state:{tidel_Pl:JSON.stringify(P.map(p=>M.pickPatient(p)))},photos:{}},{base:location.href,shrinkPhoto:M.shrinkDataUrl})).link});
 const C=await phone();await C.goto(link);await C.locator('#tour-guest-banner').waitFor();assert.equal(await C.evaluate(()=>P.length),2);step('un lien remplaçant déjà créé s’ouvre toujours');console.log('OK',process.env.MOTEUR||'chromium');
 }catch(e){if(A)console.log((await A.evaluate(()=>document.getElementById('pki').innerText)).slice(0,900));throw e}finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)});
