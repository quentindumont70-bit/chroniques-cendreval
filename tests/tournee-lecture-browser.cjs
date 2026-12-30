// Lecture seule, patients et photos fictifs. MOTEUR=webkit : moteur de Safari sur ordinateur, profil iPhone 13 (pas un iPhone).
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const {chromium,webkit,devices}=require('playwright');
const root=path.resolve(__dirname,'..'),shots=process.env.SHOTS,MIME={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png'};
const server=http.createServer((q,r)=>{let f=path.join(root,decodeURIComponent(new URL(q.url,'http://x').pathname));if(f.endsWith('/'))f+='index.html';if(!f.startsWith(root)||!fs.existsSync(f)||fs.statSync(f).isDirectory())return r.writeHead(404).end();r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'}).end(fs.readFileSync(f))});
const step=n=>console.log('✓',n);
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://localhost:'+server.address().port+'/big-cthu-beta/',wk=process.env.MOTEUR==='webkit',browser=await(wk?webkit:chromium).launch(),errors=[],outside=[];
 const phone=async n=>{const c=await browser.newContext({...devices['iPhone 13'],acceptDownloads:true,locale:'fr-FR',timezoneId:'Europe/Paris'});await c.route(u=>!u.href.startsWith('http://localhost'),r=>{outside.push(n+' '+r.request().url());r.abort()});c.setDefaultTimeout(12000);return c};
 const page=async(c,n,url)=>{const p=await c.newPage();p.on('pageerror',e=>errors.push(n+': '+e.message));p.on('dialog',d=>d.accept());await p.goto(base+url);return p};
 const shot=(p,n)=>shots&&p.screenshot({path:path.join(shots,n+'.png')});
 let A2;try{
 const A=A2=await phone('A'),B=await phone('B'),a=await page(A,'A','tournee-complete.html');
 const app=()=>a,tour=p=>p.frames().find(f=>/passation-fichier/.test(f.url()));
 await a.waitForFunction(()=>{try{return secureBooted&&!!secureKey}catch{return false}});
 const days=await app().evaluate(async()=>{
  const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),pic=x=>{g.fillStyle=x;g.fillRect(0,0,64,64);return c.toDataURL('image/jpeg')},mk=(id,n,x)=>({id,n,a:'1 rue Fictive',h:'8h00',soins:'Pansement',acces:'',taches:[],tel:[],...x});
  st.set('guided',1);st.set('news',NEWS);document.getElementById('pk').classList.remove('on');
  const D=[TODAY,addD(TODAY,1),addD(TODAY,2),addD(TODAY,5)],wd=s=>DT(s).getDay();
  P=[mk('p1','CANARI-UN',{acces:'Digicode A12',cot:'SECRET-COTATION'}),mk('p2','CANARI-DEUX',{h:'9h15'}),mk('p3','CANARI-HORS',{only:[D[1]],j:[]})];await cfgSave();
  st.set('pb',[{k:'x',t:'SECRET-PERSO',at:1}]);st.set('pn_p1','Note fictive');
  st.set('planning_inf_v1',[{id:'i1',n:'Alix',c:'#2f80ed'},{id:'i2',n:'Camille',c:'#e0457b'}]);st.set('planning_v1',{[D[0]]:['i2'],[D[1]]:['i1'],[D[2]]:['i2'],[D[3]]:['i2']});await ensureVaultSaved();
  await tqEnsureLocalPhotos(true);const I=await import('./tournee-photo-identity.mjs');for(const [p,x] of [[P[0],'#111'],[P[0],'#393'],[P[1],'#339']])await I.addVerifiedLocalPhoto({cryptoKey:secureKey,patient:p,url:pic(x)});render();
  return {D,p3:D.map(d=>list(d,true).some(p=>p.id==='p3'))};});
 assert.deepEqual(days.p3,[false,true,false,false],'CANARI-HORS : seulement le jour de l’autre');
 await app().evaluate(async()=>{st.set('who','Alix');await ensureVaultSaved()});await a.reload();await a.waitForFunction(()=>secureBooted&&!!secureKey&&P.length===3);await a.waitForTimeout(1200);
 await a.evaluate(()=>document.querySelector('[data-t=remp]').click());await a.getByRole('button',{name:/Lecture seule · envoyer mes fiches/}).click();await a.locator('#lec-who').waitFor();
 assert.deepEqual(await a.locator('#lec-who option').allTextContents(),['Camille']);await a.getByText(/Camille verra 2 patient/).waitFor();
 await shot(a,'1-titulaire');
 // Feuille de partage de l'iPhone simulée ; le premier appui est refusé, comme quand la préparation est longue.
 await a.evaluate(()=>{window.__n=0;Object.defineProperty(navigator,'canShare',{configurable:true,value:()=>true});Object.defineProperty(navigator,'share',{configurable:true,value:async x=>{if(!window.__n++)throw new DOMException('geste','NotAllowedError');window.__s=x}})});
 const sheet=async()=>{if(!await a.locator('#lec-who').isVisible())await a.evaluate(()=>lectureOpen());await a.locator('#lec-who').waitFor();await a.evaluate(()=>{window.__s=null})};
 const link=async()=>{await sheet();await a.getByRole('button',{name:'🔗 Envoyer la mise à jour'}).click();await a.waitForFunction(()=>window.__s||/Touche encore|non vérifiée|tiennent/.test(document.querySelector('#lec-msg')?.textContent));if(!await a.evaluate(()=>!!__s))return null;return a.evaluate(()=>__s.text)};
 const file=async()=>{await sheet();await a.getByRole('button',{name:/Envoyer le fichier avec les photos/}).click();await a.waitForFunction(()=>window.__s);const f=path.join(os.tmpdir(),'lecture-'+process.pid+'-'+Date.now()+'.txt');fs.writeFileSync(f,await a.evaluate(()=>__s.files[0].text()));return f};
 const code=await a.evaluate(()=>'').then(async()=>{await a.getByRole('button',{name:'Afficher le code de lecture'}).click();await a.locator('#lec-code').waitFor();return a.locator('#lec-code').textContent()});assert.match(code,/^[0-9A-Z]{4}(-[0-9A-Z]{4}){4}$/);
 assert.equal(await link(),null);await a.getByText(/Touche encore le bouton/).waitFor();const m1=await link();await a.getByText(/✓ 3 jour\(s\), 2 patient\(s\), 3 nouvelle\(s\) photo\(s\)/).waitFor();
 assert.ok(!/CANARI|SECRET/.test(m1));const only=m=>m.match(/http\S+/)[0];step('titulaire : un message avec un lien, '+only(m1).length+' caractères, 3 jours non consécutifs, 2 patients sur 3, 3 photos');
 // Remplaçante : elle touche le lien. Une seule fois, le code.
 const tap=async m=>{const p=await B.newPage();p.on('pageerror',e=>errors.push('B: '+e.message));await p.goto(only(m));return p};
 const ready=p=>p.locator('iframe[data-pret="1"]').waitFor({state:'attached',timeout:20000});
 let b=await tap(m1);assert.equal(new URL(b.url()).hash,'');await b.getByLabel('Code de lecture').fill('AAAA');await b.getByRole('button',{name:'Enregistrer le code'}).click();await b.getByText(/incomplet/).waitFor();
 await shot(b,'2-code');await b.getByLabel('Code de lecture').fill(code);await b.getByRole('button',{name:'Enregistrer le code'}).click();await ready(b);
 const seen=()=>tour(b).evaluate(()=>({P:P.map(p=>p.id).sort(),days:TOURNEE_GUEST.days,acces:P.find(p=>p.id==='p1').acces,ph:(PH.p1||[]).length+(PH.p2||[]).length,all:JSON.stringify([P,secureState]),jour:day}));
 let s=await seen();assert.deepEqual(s.P,['p1','p2']);assert.deepEqual(s.days,[days.D[0],days.D[2],days.D[3]]);assert.equal(s.ph,3);assert.ok(!/SECRET|CANARI-HORS/.test(s.all));assert.equal(await b.locator('#miss').isVisible(),false);await shot(b,'3-tournee');
 assert.equal(s.jour,days.D[0],'s’ouvre sur aujourd’hui, même après 13 h');assert.equal(await tour(b).evaluate(()=>{goDay(1);return day}),days.D[2]);await tour(b).evaluate(()=>{goDay(-1);fiche('p1')});
 assert.equal(await tour(b).locator('#sheet textarea:not([disabled]),#sheet input:not([disabled])').count(),0);assert.ok(await tour(b).evaluate(()=>[...document.images].some(i=>i.src.startsWith('data:image/jpeg'))));
 step('remplaçante : lien touché, code tapé une fois, fiches et photos lues, aucun champ modifiable');
 await b.getByRole('button',{name:'Mes jours'}).click();const shown=await b.locator('[data-on]').evaluateAll(L=>L.map(x=>x.dataset.on));assert.ok(shown.includes(days.D[0])&&!shown.includes(days.D[1]));await shot(b,'5-planning');step('planning : ses jours seulement');
 const disk=await b.evaluate(async()=>{const d=await new Promise(r=>{const q=indexedDB.open('bigcthu_tournee_lecture_v1');q.onsuccess=()=>r(q.result)});const all=await new Promise(r=>{const q=d.transaction('s').objectStore('s').getAll();q.onsuccess=()=>r(q.result)});d.close();const D=new TextDecoder('latin1');return {text:all.map(x=>x instanceof Uint8Array?D.decode(x):'').join('')+JSON.stringify({...localStorage}),n:all.length,raw:all.some(x=>x instanceof CryptoKey&&x.extractable)}});
 assert.ok(disk.n>=3&&!/CANARI|Fictive|data:image|coffre/i.test(disk.text));assert.equal(disk.raw,false);step('stockage : tout est chiffré, clé non extractible, aucun coffre créé');
 await b.close();b=await page(B,'B','tournee-lecture.html');await ready(b);s=await seen();assert.equal(s.acces,'Digicode A12');assert.equal(s.ph,3);step('réouverture : dernière copie affichée sans rien retaper');
 const edit=(acces,color)=>app().evaluate(async([x,c])=>{P=P.map(p=>p.id==='p1'?{...p,acces:x}:p);await cfgSave();if(!c)return;const I=await import('./tournee-photo-identity.mjs'),k=document.createElement('canvas');k.width=k.height=50;const g=k.getContext('2d');g.fillStyle=c;g.fillRect(0,0,50,50);await I.addVerifiedLocalPhoto({cryptoKey:secureKey,patient:P.find(p=>p.id==='p2'),url:k.toDataURL('image/jpeg')})},[acces,color]);
 await edit('CODE-NEUF','#c33');const m2=await link();await a.getByText(/1 nouvelle\(s\) photo/).waitFor();
 // Cette mise à jour est manquée exprès : la suivante rattrape les textes et signale la photo absente.
 await edit('CODE-TROIS');const m3=await link();assert.ok(only(m3).length<only(m2).length);b=await tap(m3);await b.getByText('✓ Tournée mise à jour.').waitFor();await ready(b);s=await seen();assert.equal(s.acces,'CODE-TROIS');await b.getByText(/Photos manquantes pour CANARI-DEUX/).waitFor();await shot(b,'6-manquante');step('envoi manqué : textes rattrapés par le suivant, photo absente signalée');
 b=await tap(m2);await b.getByText(/plus ancien/).waitFor();await ready(b);assert.equal((await seen()).acces,'CODE-TROIS');step('ancien lien touché : refusé, la bonne copie reste');
 await b.getByRole('button',{name:'Mettre à jour'}).click();await shot(b,'7-maj');await b.locator('#file').setInputFiles(await file());await b.getByText('✓ Tournée mise à jour.').waitFor();await ready(b);assert.equal((await seen()).ph,4);assert.equal(await b.locator('#miss').isVisible(),false);step('fichier avec les photos : tout est complet');
 // Lien coupé par la messagerie, puis message collé en entier.
 await edit('CODE-QUATRE');const m4=await link();b=await tap(m4.slice(0,-40));await b.getByText(/Le lien a été coupé en route/).waitFor();
 await b.evaluate(t=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{readText:async()=>t}}),m4);await b.getByRole('button',{name:/Coller la mise à jour/}).click();await b.getByText('✓ Tournée mise à jour.').waitFor();await ready(b);assert.equal((await seen()).acces,'CODE-QUATRE');step('lien coupé : signalé, « Coller la mise à jour » répare');
 const before=await app().evaluate(()=>JSON.stringify(secureState));await tour(b).evaluate(()=>{st.set('done_'+TODAY,['p1']);P[0].acces='PIRATE'});await b.close();b=await page(B,'B','tournee-lecture.html');await ready(b);assert.equal((await seen()).acces,'CODE-QUATRE');assert.equal(await app().evaluate(()=>JSON.stringify(secureState)),before);step('sens unique : rien ne revient au titulaire');
 await sheet();await a.locator('#lec-what').selectOption('tout');await a.getByText(/Camille verra 3 patient\(s\) : tous ceux/).waitFor();b=await tap(await link());await b.getByText('✓ Tournée mise à jour.').waitFor();await ready(b);s=await seen();assert.deepEqual(s.P,['p1','p2','p3']);assert.equal(s.days.length,14);assert.ok(!/SECRET/.test(s.all));await b.getByRole('button',{name:'Mes jours'}).click();assert.ok(!(await b.locator('[data-on]').evaluateAll(L=>L.map(x=>x.dataset.on))).includes(days.D[1]));await sheet();await shot(a,'8-tout');step('choix « Toute la Tournée » : 14 jours, tous les patients, sans facturation ni pense-bête');
 await b.evaluate(()=>navigator.serviceWorker.ready);if(!wk){await b.close();await B.setOffline(true);b=await page(B,'B','tournee-lecture.html');await ready(b);assert.equal((await seen()).acces,'CODE-QUATRE');await B.setOffline(false);step('mode avion : dernière copie lisible')}
 await app().evaluate(()=>{const o=remGuestReadLocalPhotos;window.__o=o;remGuestReadLocalPhotos=async(...x)=>({...await o(...x),etat:'illisible',nonProuvees:2})});assert.equal(await link(),null);await a.getByText(/2 photo\(s\) non vérifiée/).waitFor();
 await a.getByRole('button',{name:'Envoyer sans ces photos'}).click();await a.getByText(/laissée\(s\) de côté/).waitFor();step('photos non vérifiées : signalées avant l’envoi');
 await app().evaluate(()=>{remGuestReadLocalPhotos=__o});await a.locator('summary',{hasText:'Mode d’emploi'}).click();await a.getByRole('button',{name:'Changer le code'}).click();await a.getByRole('button',{name:/Confirmer : l’ancien code/}).click();await a.getByText(/Nouveau code créé/).waitFor();b=await tap(await link());await b.getByText(/ne correspond pas à ton code/).waitFor();step('code changé : ancien accès coupé pour la suite');
 await b.close();b=await B.newPage();await b.clock.install({time:new Date(Date.now()+30*864e5)});await b.goto(base+'tournee-lecture.html');await b.getByText(/période est terminée/).waitFor();assert.equal(await b.locator('iframe').count(),0);step('période terminée : copie effacée');
 assert.deepEqual(errors,[]);console.log('requêtes externes tentées (bloquées) :',[...new Set(outside.map(x=>new URL(x.slice(2)).host))].join(', ')||'aucune');console.log('OK',wk?'WebKit simulé':'Chromium');
 }catch(e){console.log('erreurs page',errors);try{for(const p of [...A2.pages()])console.log('PKI',(await p.evaluate(()=>document.getElementById('pki').innerText)).slice(0,900))}catch{}throw e}finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)});
