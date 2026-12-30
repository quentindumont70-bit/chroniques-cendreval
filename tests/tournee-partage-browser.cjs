// Deux téléphones, patients fictifs. Relais simulé en mémoire, liaison WebRTC réelle entre deux navigateurs.
// RELAIS=reel : utilise les vrais relais publics (à lancer là où le réseau est ouvert, ex. GitHub Actions).
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium,webkit,devices}=require('playwright');
const root=path.resolve(__dirname,'../big-cthu-beta'),real=process.env.RELAIS==='reel',shots=process.env.SHOTS;
const MIME={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png'};
const server=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(new URL(q.url,'http://x').pathname));if(!f.startsWith(root)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404).end();return}r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});r.end(fs.readFileSync(f))});
// Relais MQTT minimal : garde ce qui passe pour vérifier qu'aucun texte lisible n'y circule.
const subs=new Set(),seen=[],retained=new Map();
function relay(ws){let topic=null;const me={send:b=>ws.send(b)};
 ws.onMessage(m=>{const b=Buffer.from(m),t=b[0]>>4;let i=1,n=0,k=1,x;do{x=b[i++];n+=(x&127)*k;k*=128}while(x&128);const body=b.subarray(i,i+n);
  if(t===1)ws.send(Buffer.from([0x20,2,0,0]));
  else if(t===8){const l=body.readUInt16BE(2);topic=body.subarray(4,4+l).toString();me.topic=topic;subs.add(me);ws.send(Buffer.from([0x90,3,0,1,0]));const r=retained.get(topic);if(r)ws.send(r)}
  else if(t===3){seen.push(Buffer.from(b));const l=body.readUInt16BE(0),tt=body.subarray(2,2+l).toString();if(b[0]&1)retained.set(tt,b);for(const s of subs)if(s.topic===tt)try{s.send(b)}catch{}}});
 ws.onClose(()=>subs.delete(me))}
// FICHIER=1 : aucune liaison entre les téléphones, du premier partage à la fin. Tout passe par le fichier.
const FICHIER=!!process.env.FICHIER,RELAI=!!process.env.RELAI,ACCES=process.env.ACCES||`[ { urls: "stun:stun.exemple.test:80" }, { urls: "turn:127.0.0.1:3479", username: "essai", credential: "motdepasse", }, { urls: "turn:127.0.0.1:3479?transport=tcp", username: "essai", credential: "motdepasse" } ]`;
const S=JSON.stringify,step=n=>console.log('✓',n);
const until=async(f,what,ms=30000)=>{const t=Date.now();for(;;){let v;try{v=await f()}catch(e){v=false}if(v)return v;if(Date.now()-t>ms)throw Error('Attente dépassée : '+what);await new Promise(r=>setTimeout(r,250))}};
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://localhost:'+server.address().port+'/tournee-complete.html';
 const engine=process.env.MOTEUR==='webkit'?webkit:chromium;
 const args=engine===chromium?['--disable-features=WebRtcHideLocalIpsWithMdns','--allow-loopback-in-peer-connection']:[];
 const browser=await engine.launch({args});const errors=[];
 async function phone(name){const c=await browser.newContext({...devices['iPhone 13'],...(engine===chromium?{defaultBrowserType:undefined}:{}),serviceWorkers:'block',acceptDownloads:true});
  if(FICHIER)await c.routeWebSocket(/^wss:/,w=>w.close());else if(!real)await c.routeWebSocket(/^wss:/,relay);
  await c.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  if(process.env.LOG)await c.addInitScript(()=>{const t0=Date.now(),log=(...x)=>console.log('[diag]',((Date.now()-t0)/1000).toFixed(1),...x);
   const W=WebSocket;window.WebSocket=class extends W{constructor(u,q){super(u,q);const n=new URL(u).host,at=Date.now();let k=0;this.addEventListener('open',()=>log(n,'ouvert en',Date.now()-at,'ms'));this.addEventListener('close',e=>log(n,'fermé',e.code));this.addEventListener('message',m=>{const b=new Uint8Array(m.data);if(b[0]>>4!==13&&k++<40)log(n,'reçu type',b[0]>>4,b.length,'o')});const send=this.send.bind(this);this.send=b=>{const x=new Uint8Array(b.buffer||b);if(x[0]>>4!==12)log(n,'envoi type',x[0]>>4,x.length,'o');send(b)}}};
   const R=RTCPeerConnection;window.RTCPeerConnection=class extends R{constructor(...a){super(...a);log('rtc créé');this.addEventListener('connectionstatechange',()=>log('rtc',this.connectionState));this.addEventListener('iceconnectionstatechange',()=>log('ice',this.iceConnectionState));this.addEventListener('icecandidate',e=>e.candidate&&log('candidat',e.candidate.type,e.candidate.protocol,/\.local/.test(e.candidate.candidate)?'mdns':''))}}});
  // RELAI=1 : tout passage direct est retiré des deux côtés, seul le relais reste.
  if(RELAI)await c.addInitScript(()=>{const R=RTCPeerConnection,cut=d=>d&&{type:d.type,sdp:d.sdp.replace(/a=candidate.*\r\n/g,x=>/ typ relay /.test(x)?x:'')};window.RTCPeerConnection=class extends R{constructor(c){super(c.iceServers.length&&c.iceServers.some(s=>s.credential)?{...c,iceTransportPolicy:'relay'}:c)}get localDescription(){return cut(super.localDescription)}setRemoteDescription(d){return super.setRemoteDescription(cut(d))}}});
  const p=await c.newPage();p.on('pageerror',e=>errors.push(name+': '+e.message));p.on('console',m=>{if(process.env.LOG)console.log(name,m.text())});p.on('dialog',d=>d.accept());return p}
 const ready=p=>p.waitForFunction(()=>window.TOURNEE_PARTAGE&&window.TOURNEE_PARTAGE_HOST.ready());
 const A=await phone('A'),B=await phone('B');
 const pat=(p,id)=>p.evaluate(i=>P.find(x=>x.id===i),id);
 const shot=async(p,n)=>{if(shots)await p.screenshot({path:path.join(shots,n+'.png')})};
 try{
 await A.goto(url);await ready(A);
 const JPG=await A.evaluate(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.fillStyle='#c33';x.fillRect(0,0,64,64);return c.toDataURL('image/jpeg')});
 await A.evaluate(async({jpg})=>{
  const mk=(id,n,x)=>({id,n,a:'1 rue Fictive',h:'8h00',soins:'Pansement',acces:'',taches:[],tel:[],...x});
  st.set('guided',1);st.set('news',NEWS);document.getElementById('pk').classList.remove('on');st.set('theme','nuit');
  P=[mk('p1','CANARI-UN',{acces:'<span class="code">A12</span>'}),mk('p2','CANARI-DEUX',{h:'9h15'}),mk('p3','CANARI-TROIS',{h:'10h30'})];await cfgSave();st.set('pn_p1','note du titulaire');st.set('pb',[{k:'pb1',t:'pense-bête',at:1}]);await ensureVaultSaved();
  await tqEnsureLocalPhotos(true);const I=await import('./tournee-photo-identity.mjs');for(const p of [P[0],P[0],P[1]])await I.addVerifiedLocalPhoto({cryptoKey:secureKey,patient:p,url:jpg});render()},{jpg:JPG});
 // Appairage par l'écran.
 await A.evaluate(()=>document.querySelector('[data-t=remp]').click());await A.getByRole('button',{name:/Tournée à deux · partager/}).click();
 await A.getByRole('button',{name:/Guide étape par étape/}).click();await A.getByText('Étape 1 sur 7').waitFor();await shot(A,'g1');await A.locator('#tour-partage').getByRole('button',{name:'Suivant'}).click();
 await A.getByLabel('Ton prénom').fill('Alix');await A.getByLabel('Prénom de la personne').fill('Camille');await A.getByRole('button',{name:'Créer le code d’accès'}).click();await A.getByText('✓ C’est fait').waitFor();await A.locator('#tour-partage').getByRole('button',{name:'Suivant'}).click();
 // Bouton copier : presse-papiers normal, puis bloqué (repli).
 await A.evaluate(()=>{window.__c='';Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async t=>{window.__c=t}}})});await A.getByRole('button',{name:/Copier le lien/}).click();await A.getByText(/Lien copié/).waitFor();assert.equal(await A.evaluate(()=>window.__c),url.replace('complete','rejoindre'));await shot(A,'g3');
 await A.evaluate(()=>{window.__e='';navigator.clipboard.writeText=async()=>{throw Error('refus')};document.execCommand=()=>{window.__e=document.activeElement.value;return true}});await A.getByRole('button',{name:/Copier le lien/}).click();await until(()=>A.evaluate(()=>/tournee-rejoindre\.html$/.test(window.__e)),'copie de repli');
 await A.locator('#tour-partage').getByRole('button',{name:'Suivant'}).click();await A.getByText('Étape 4 sur 7').waitFor();await shot(A,'g4');await A.locator('#tour-partage').getByRole('button',{name:'Suivant'}).click();await A.getByText('Étape 5 sur 7').waitFor();await shot(A,'g5');
 await A.getByRole('button',{name:'Fermer',exact:true}).click();await A.evaluate(()=>closePk()/* accueil du premier lancement */);await A.getByRole('button',{name:/Guide : connecter/}).click();await A.getByText('Étape 5 sur 7').waitFor();await A.locator('#tour-partage').getByRole('button',{name:'Suivant'}).click();await A.getByText('Étape 6 sur 7').waitFor();await shot(A,'g6');await A.locator('#tour-partage').getByRole('button',{name:'Suivant'}).click();await shot(A,'g7');await A.locator('#tour-partage').getByRole('button',{name:'Terminé'}).click();step('guide pas à pas et copie du lien');
 if(RELAI){await A.locator('summary',{hasText:/Sans fichier/}).click();await A.getByRole('button',{name:/Régler la 4G/}).click();await A.getByLabel(/Colle ici/).fill('rien');await A.getByRole('button',{name:/Vérifier et activer/}).click();await A.getByText(/Il manque une partie/).waitFor();await A.getByLabel(/Colle ici/).fill(ACCES);await A.getByRole('button',{name:/Vérifier et activer/}).click();await A.getByText('✓ La 4G est réglée.').waitFor();step('relais vérifié et activé');await A.evaluate(()=>TOURNEE_PARTAGE.open())}
 const code=await A.locator('#tp-show-code').textContent();await shot(A,'1-code');step('code créé');
 await B.goto(url+'?partage=1');await ready(B);await B.getByLabel('Code d’accès').fill('AAAA-BBBB-CCCC-DDDD-EEEE');await B.getByLabel('Ton prénom').fill('Camille');await shot(B,'2-rejoindre');await B.getByRole('button',{name:'Rejoindre'}).click();
 await until(()=>B.getByText('Ce code n’est pas bon').isVisible(),'code refusé');
 // BLOQUE=1 : réseau sans passage direct. Les téléphones se trouvent, l'écran doit le dire au lieu d'« attendre ».
 if(process.env.BLOQUE)await B.evaluate(()=>{const R=RTCPeerConnection,cut=d=>d&&{type:d.type,sdp:d.sdp.replace(/a=candidate.*\r\n/g,'')};window.RTCPeerConnection=class extends R{get localDescription(){return cut(super.localDescription)}setRemoteDescription(d){return super.setRemoteDescription(cut(d))}}});
 await B.getByLabel('Code d’accès').fill(code.toLowerCase().replaceAll('-',' '));await B.getByRole('button',{name:'Rejoindre'}).click();
 const file=async p=>{await p.evaluate(()=>TOURNEE_PARTAGE.open());const d=p.waitForEvent('download');await p.getByRole('button',{name:/Envoyer la mise à jour/}).click();const f=path.join(require('node:os').tmpdir(),'synchro-'+Math.random().toString(36).slice(2)+'.txt');await (await d).saveAs(f);return f};
 if(FICHIER){
  const open=async(p,f,who)=>{await p.evaluate(()=>TOURNEE_PARTAGE.open());await p.locator('#tp-file').setInputFiles(f);await until(()=>p.getByText(new RegExp('Mise à jour de '+who+' reçue')).isVisible(),'fichier de '+who)};
  await until(()=>B.getByText(/Code accepté/).isVisible(),'code accepté sans réseau');await shot(B,'f1');assert.equal(await B.getByRole('button',{name:/Envoyer la mise à jour/}).count(),0);
  await A.evaluate(()=>{TOURNEE_PARTAGE.open()});await shot(A,'f2');
  // Le téléphone refuse la feuille de partage au premier appui : le fichier est gardé, le second suffit.
  await A.evaluate(()=>{window.__n=0;navigator.canShare=()=>true;navigator.share=async()=>{if(!window.__n++)throw new DOMException('geste','NotAllowedError')}});
  await A.getByRole('button',{name:/Envoyer la mise à jour/}).click();await A.getByText(/Touche encore le bouton/).waitFor();await A.getByRole('button',{name:/Envoyer la mise à jour/}).click();await A.getByText(/Une fois reçu/).waitFor();assert.equal(await A.evaluate(()=>window.__n),2);await A.evaluate(()=>{navigator.canShare=undefined});step('second appui après refus du partage');
  const a1=await file(A);assert.ok(!/CANARI/.test(fs.readFileSync(a1,'utf8')));await open(B,a1,'Alix');
  assert.equal(await B.evaluate(()=>P.length),3);assert.equal(await B.evaluate(()=>st.get('pn_p1')),'note du titulaire');await until(()=>B.evaluate(()=>(PH.p1||[]).length===2&&(PH.p2||[]).length===1),'photos par fichier');await shot(B,'f3');step('premier fichier : fiches, notes et photos chez B');
  await B.evaluate(async()=>{P=P.map(p=>p.id==='p1'?{...p,acces:'CODE-NEUF'}:p).concat({id:'p9',n:'CANARI-NEUF',a:'2 rue Fictive',h:'11h',soins:'Injection',acces:'',taches:[],tel:[]});await cfgSave();const id=LOCALPH.p1[0].id;await localPhotoDel('p1',id);closeF()});
  await B.evaluate(async j=>{const I=await import('./tournee-photo-identity.mjs');await I.addVerifiedLocalPhoto({cryptoKey:secureKey,patient:P.find(p=>p.id==='p9'),url:j})},JPG);
  await open(A,await file(B),'Camille');assert.equal((await pat(A,'p1')).acces,'CODE-NEUF');assert.ok(await pat(A,'p9'));await until(()=>A.evaluate(()=>(PH.p1||[]).length===1&&(PH.p9||[]).length===1),'photos de retour');step('fichier retour : patient, code, photo ajoutée et photo supprimée chez A');
  const small=await file(A);assert.ok(fs.statSync(small).size<fs.statSync(a1).size);await A.evaluate(async()=>{P=P.map(p=>p.id==='p2'?{...p,h:'9h45'}:p);await cfgSave()});const last=await file(A);
  await open(B,last,'Alix');await open(B,small,'Alix');await open(B,a1,'Alix');assert.equal((await pat(B,'p2')).h,'9h45');assert.equal((await pat(B,'p1')).acces,'CODE-NEUF');assert.equal(await B.evaluate(()=>P.length),4);step('fichier sauté, anciens fichiers rouverts : rien ne recule');
  assert.deepEqual(errors,[]);console.log('FICHIER OK');return}
 if(process.env.BLOQUE){for(const p of [A,B])await until(()=>p.locator('#tour-partage').getByText(/Votre réseau bloque la liaison/).isVisible(),'réseau bloqué signalé',45000);assert.equal(await B.evaluate(()=>P.length),0);await shot(A,'bloque');await A.getByRole('button',{name:/Régler la 4G/}).click();await A.getByText(/À faire seulement si/).waitFor();await shot(A,'regler');assert.equal(await B.getByRole('button',{name:/Régler la 4G/}).count(),0);console.log('RÉSEAU BLOQUÉ SIGNALÉ');return}
 await until(()=>B.evaluate(()=>P.length===3),'fiches reçues',real?90000:40000);step('premier partage en direct');
 await until(()=>B.evaluate(()=>(PH.p1||[]).length===2&&(PH.p2||[]).length===1),'photos reçues');step('photos reçues et vérifiées');
 assert.equal(await B.evaluate(()=>st.get('pn_p1')),'note du titulaire');assert.equal(await B.evaluate(()=>st.get('theme','auto')),'auto');
 assert.deepEqual(await B.evaluate(()=>equipePeople().map(p=>p.n)),['Alix','Camille']);
 await until(()=>A.locator('#tour-partage').getByText(/Relié à Camille · à jour/).isVisible(),'état à jour');await shot(A,'3-relie');
 for(const p of [A,B])await p.evaluate(()=>{document.getElementById('tour-partage').hidden=true;closePk();document.querySelector('[data-t=tour]').click()});
 // Les deux sens, en automatique.
 await B.evaluate(async()=>{P=P.map(p=>p.id==='p1'?{...p,acces:'<span class="code">B99</span>'}:p).concat({id:'p9',n:'CANARI-NEUF',a:'2 rue Fictive',h:'11h',soins:'Injection',acces:'',taches:[],tel:[]});await cfgSave()});
 await until(async()=>/B99/.test((await pat(A,'p1')).acces)&&await pat(A,'p9'),'modifs de B chez A');step('nouveau patient et code changé : B → A');
 // Saisie en cours : rien ne la recouvre.
 await B.evaluate(()=>{fiche('p2');const t=document.createElement('textarea');t.id='essai';document.body.append(t);t.focus()});
 await A.evaluate(async()=>{P=P.map(p=>p.id==='p2'?{...p,a:'9 rue Changée'}:p).filter(p=>p.id!=='p3');await cfgSave()});
 await B.waitForTimeout(6000);assert.equal((await pat(B,'p2')).a,'1 rue Fictive');await B.evaluate(()=>{document.getElementById('essai').remove();closeF()});
 await until(async()=>(await pat(B,'p2')).a==='9 rue Changée'&&!await pat(B,'p3'),'adresse et suppression chez B');step('saisie protégée, puis adresse et suppression : A → B');
 await until(()=>B.evaluate(()=>(PH.p2||[]).length===1),'photo suit la nouvelle adresse');step('photo conservée après changement d’adresse');
 await B.evaluate(async()=>{const id=LOCALPH.p1[0].id;await localPhotoDel('p1',id);closeF()});await until(()=>A.evaluate(()=>(PH.p1||[]).length===1),'photo supprimée chez A');step('photo supprimée des deux côtés');
 // Planning par l'écran.
 await A.evaluate(()=>document.querySelector('[data-t=equipe]').click());await A.locator('.eq-who button').nth(1).click();const today=await A.evaluate(()=>TODAY);await A.locator('.eq-day.today').click();
 await until(()=>B.evaluate(d=>(st.get('planning_v1',{})[d]||[]).join()==='i2',today),'planning chez B');
 await A.locator('summary',{hasText:'Remplir une période'}).click();await A.locator('#eq-who').selectOption('i1');await A.locator('#eq-from').fill('2027-01-04');await A.locator('#eq-to').fill('2027-01-17');for(const v of ['6','0'])await A.locator('#eq-fill input[value="'+v+'"]').evaluate(x=>x.click());await A.getByRole('button',{name:'Remplir',exact:true}).click();
 await A.locator('.eq-who button').nth(1).click();for(const d of [9,10,13])await A.locator('.eq-day').nth(d-1).click();await A.waitForTimeout(1700);await shot(A,'4-planning');
 await until(()=>B.evaluate(()=>(st.get('planning_v1',{})['2027-01-13']||[]).join()==='i1,i2'),'planning rempli chez B');step('planning synchronisé');
 await A.evaluate(()=>document.querySelector('[data-t=tour]').click());await A.evaluate(()=>{day=TODAY;render()});await shot(A,'5-tournee');
 // Rechargement : rien ne se perd, la liaison revient, pas de faux changement.
 await B.reload();await ready(B);await until(()=>B.locator('#tour-partage-chip[data-state=ok]').isVisible(),'reconnexion',real?90000:40000);assert.equal(await B.evaluate(()=>P.length),3);step('reconnexion après rechargement');
 // Désaccord hors ligne, puis fichier chiffré.
 await A.evaluate(()=>Object.defineProperty(document,'hidden',{get:()=>window.__h??false,configurable:true}));await B.evaluate(()=>Object.defineProperty(document,'hidden',{get:()=>window.__h??false,configurable:true}));
 const away=(p,h)=>p.evaluate(h=>{window.__h=h;document.dispatchEvent(new Event('visibilitychange'))},h);
 await away(B,true);await away(A,true);
 await A.evaluate(async()=>{P=P.map(p=>p.id==='p1'?{...p,acces:'CODE-A'}:p);await cfgSave();st.set('pn_p1','note du titulaire\nligne A')});await A.waitForTimeout(300);
 await B.evaluate(async()=>{P=P.map(p=>p.id==='p1'?{...p,acces:'CODE-B'}:p);await cfgSave();st.set('pn_p1','note du titulaire\nligne B')});
 for(const p of [A,B])await p.evaluate(()=>{delete Navigator.prototype.share;delete Navigator.prototype.canShare});
 const f1=await file(A);assert.ok(!/CANARI|CODE-A/.test(fs.readFileSync(f1,'utf8')),'fichier illisible sans clé');
 await B.evaluate(()=>TOURNEE_PARTAGE.open());await B.locator('#tp-file').setInputFiles(f1);await until(()=>B.getByText(/Mise à jour de Alix reçue/).isVisible(),'fichier intégré');
 assert.equal((await pat(B,'p1')).acces,'CODE-B');await until(()=>B.getByText('Autre version : CODE-A').isVisible(),'désaccord affiché');await shot(B,'6-desaccord');
 assert.deepEqual((await B.evaluate(()=>st.get('pn_p1'))).split('\n').sort(),['ligne A','ligne B','note du titulaire']);step('fichier chiffré : désaccord visible, notes des deux gardées');
 await A.locator('#tp-file').setInputFiles(f1);await until(()=>A.getByText(/vient de ce téléphone/).isVisible(),'son propre fichier refusé');
 await B.getByRole('button',{name:'Prendre l’autre version'}).click();await until(async()=>(await pat(B,'p1')).acces==='CODE-A','autre version reprise');
 await away(A,false);await away(B,false);await until(async()=>(await pat(A,'p1')).acces==='CODE-A'&&/ligne B/.test(await A.evaluate(()=>st.get('pn_p1')))&&await A.locator('#tour-partage-chip[data-state=ok]').count(),'retour en direct',real?90000:40000);step('retour en direct, coffres identiques');
 const canon=p=>p.evaluate(async()=>{const C=await import('./tournee-partage-core.js');return JSON.stringify([...C.atomize(TOURNEE_PARTAGE_HOST.state())].filter(([k])=>!/\u0001#/.test(k)).sort(([a],[b])=>a<b?-1:1))});
 await until(async()=>await canon(A)===await canon(B),'coffres identiques');
 // Troisième téléphone avec le même code : refusé.
 const X=await phone('X');await X.goto(url+'?partage=1');await ready(X);await X.getByLabel('Code d’accès').fill(code);await X.getByLabel('Ton prénom').fill('Intrus');await X.getByRole('button',{name:'Rejoindre'}).click();
 await until(()=>A.evaluate(()=>/autre téléphone a essayé/.test(document.getElementById('tour-partage').textContent)),'intrus signalé');await X.waitForTimeout(1500);assert.equal(await X.evaluate(()=>P.length),0);await X.close();step('code déjà utilisé : troisième téléphone refusé');
 // Coupure, B a un changement non envoyé.
 await away(B,true);await B.evaluate(async()=>{P=P.map(p=>p.id==='p9'?{...p,h:'11h45'}:p);await cfgSave()});
 await A.evaluate(()=>TOURNEE_PARTAGE.open());await A.getByRole('button',{name:/Couper l’accès/}).click();await A.getByRole('button',{name:/Confirmer : couper/}).click();await until(()=>A.getByText(/L’accès de Camille est coupé/).isVisible(),'coupé');await shot(A,'7-coupe');
 await away(B,false);await until(()=>B.getByText(/n’a pas reçus/).isVisible(),'fin chez B');await shot(B,'8-fin');assert.equal(await B.locator('#app').isVisible(),false);
 const d=B.waitForEvent('download');await B.getByRole('button',{name:/Envoyer la mise à jour/}).click();const f2=f1+'.fin';await (await d).saveAs(f2);
 await B.getByRole('button',{name:'C’est envoyé, effacer Tournée'}).click();await until(()=>B.getByText(/ont été effacées/).isVisible(),'effacé');
 await B.reload();await until(()=>B.evaluate(()=>secureBooted),'relance');assert.equal(await B.evaluate(()=>P.length),0);assert.equal(await B.evaluate(async()=>(await (await import('./tournee-photo-store.js')).indexedDbBackend().keys('')).length),0);
 await A.locator('#tp-file').setInputFiles(f2);await until(async()=>(await pat(A,'p9')).h==='11h45','derniers changements récupérés');step('accès coupé : derniers changements récupérés, téléphone effacé');
 if(!real){const all=Buffer.concat(seen).toString('latin1');for(const w of ['CANARI','Fictive','B99','Alix','Camille','candidate'])assert.ok(!all.includes(w),'relais : '+w);assert.ok(seen.length>5);step('relais : '+seen.length+' messages, aucun texte lisible')}
 assert.deepEqual(errors,[]);console.log('PARTAGE OK');
 }catch(e){for(const [n,p] of [['A',A],['B',B]]){console.log(n,await p.evaluate(()=>[document.getElementById('tour-partage')?.innerText.slice(0,500),document.getElementById('tour-partage-chip')?.textContent,document.activeElement.outerHTML.slice(0,150),sheet.className,pk.className,String(tqStickySavePromise),tqPending,tab]).catch(()=>''))}console.log(errors);throw e}
 finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)});
