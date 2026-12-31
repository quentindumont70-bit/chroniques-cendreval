import os,threading,http.server,functools
from playwright.sync_api import sync_playwright,expect
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
httpd=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory='big-cthu-beta'))
threading.Thread(target=httpd.serve_forever,daemon=True).start()
url="http://127.0.0.1:"+str(httpd.server_port)+"/"
errors=[];writes=[]
pw=sync_playwright().start()
browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'))
profile=os.getenv("PROFILE","iPhone 13")
ctx=browser.new_context(user_agent=pw.devices[profile]["user_agent"],viewport={'width':393,'height':852},is_mobile=True,has_touch=True,service_workers='block')
def intercept(r):
 req=r.request
 if req.method!='GET' or not req.url.startswith(url):
  writes.append((req.method,req.url.split('?')[0][:80]));r.abort()
 else:r.continue_()
ctx.route('**/*',intercept)
p=ctx.new_page();p.set_default_timeout(4000)
p.on("pageerror",lambda e:errors.append(str(e)))
p.on("response",lambda r:print('HTTP',r.status,r.url) if r.status>=400 else None)
p.add_init_script("""window.links=[];document.addEventListener('click',e=>{
 const a=e.target.closest('a[href]');
 if(a&&/^(tel:|sms:|mailto:|https:)/.test(a.getAttribute("href"))){e.preventDefault();links.push(a.getAttribute('href'))}
},true);Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>window.copied=t}})""")
def ready():
 p.wait_for_function('typeof secureBooted!=="undefined"&&secureBooted')
def open_patient():
 p.locator('button[data-t=pat]').first.click()
 p.locator('[data-tq-patient-id=palpha]').click()
 p.wait_for_selector('.tq-patient-title')
p.goto(url+'tournee-complete.html')
ready()
p.evaluate("""async()=>{
 P=[{id:'palpha',n:'ALPHA FICTIF',a:"Rue d’essai & place #A",h:'08:00',soins:'Exercice fictif',alerte:'Repère fictif',tel:['06 39 98 00 00','+33 (0)6 39 98 00 01'],med:'Dr Exemple',medtel:'01 99 00 00 02'},
    {id:'pbeta',n:'BETA FICTIF',a:'ZONE B',h:'10:00',soins:'EXERCICE'}];
 TOUR_STORE.setItem('tidel_Pl',JSON.stringify(P)); st.set('guided',1);st.set('edit',1);st.set('news',NEWS);
 await ensureVaultSaved();
 const M=await import('./tournee-photo-store.js'), I=await import('./tournee-photo-identity.mjs'),db=M.indexedDbBackend();
 await db.keys('');
 for(const color of ['teal','red','blue','purple']){
  const c=document.createElement('canvas'),g=c.getContext('2d');g.fillStyle=color;g.fillRect(0,0,300,150);
  await I.addVerifiedLocalPhoto({cryptoKey:secureKey,patient:P[color==='purple'?1:0],url:c.toDataURL('image/jpeg')});
 }
}""")
p.reload();ready()
print(errors,writes[:3])
open_patient()
p.wait_for_selector('.tq-delete-photo')
C='#sheet .tq-contact '
def shot(n):
 if os.getenv('PROOF'):p.screenshot(path=os.getenv('PROOF')+'/'+n+'.png')
for width in (320,393):
 p.set_viewport_size({'width':width,'height':852})
 p.wait_for_timeout(350)
 print(width,p.locator(C.strip()).bounding_box(),errors)
 assert p.eval_on_selector('#sheet','el=>el.scrollWidth<=el.clientWidth')
 shot('fiche-'+str(width))
for a in p.locator(C+'a:visible').all():a.click()
assert p.evaluate('links')==['https://www.google.com/maps/dir/?api=1&destination=Rue%20d%E2%80%99essai%20%26%20place%20%23A','tel:0639980000','sms:0639980000','tel:+33639980001','sms:+33639980001']
p.click(C+'summary');p.get_by_role('button',name='20 min',exact=True).click()
p.click(C+'details .btn:text("Copier le texte")')
assert p.evaluate('copied')=='Bonjour, je suis en retard. J’arrive dans environ 20 minutes. Merci de votre patience.'
p.locator(C+'details a').last.click()
assert p.evaluate('links.at(-1)')=='sms:+33639980001'
p.click('#sheet [aria-label=Modifier]')
expect(p.locator('#e_med')).to_have_value('Dr Exemple')
for i,kind in enumerate(['Spécialiste','Spécialiste','Hôpital / service','Autre intervenant']):
 p.locator('.tq-team button').filter(has_text=kind).click()
 box=p.locator('#tq-providers fieldset').last
 box.locator('[data-care=nom]').fill('Exemple '+str(i))
 box.locator('[data-care=role]').fill('Rôle fictif')
box.locator('[data-care=tel]').fill('01 99 00 00 03')
save=p.locator('#sheet button[onclick="edSave()"]').first
box.locator('[data-care=email]').fill('test@example.invalid?subject=test')
save.click();expect(box).to_be_visible()
box.locator('[data-care=email]').fill('test@example.invalid')
save.click()
expect(p.locator('.tq-provider')).to_have_count(4)
p.evaluate('ensureVaultSaved()')
p.reload();ready();open_patient()
expect(p.locator('.tq-provider')).to_have_count(4)
p.click('.tq-provider a[href^="tel:"]');p.click('.tq-provider a[href^="mailto:"]')
assert p.evaluate('links')==['tel:0199000003','mailto:test@example.invalid']
assert p.evaluate("""()=>!TOURNEE_PARTAGE_HOST.state().tidel_equipeSoinsV1&&carePdfSelection([P[0]],careBook()).palpha.length===4&&!carePdfSelection([P[1]],careBook()).palpha""")
p.locator(".tq-team").evaluate("el=>el.scrollIntoView({block:'center'})")
p.wait_for_timeout(350);shot("equipe")
print('contacts+team OK',errors)
assert p.evaluate("""()=> {
 const root=document.createElement('div');
 root.innerHTML=patientContact({tel:['123','0639980000?body=x','<img src=x>'],a:'',telNote:'<img src=x>'});
 if(root.querySelector('a,img,details'))return false;
 root.innerHTML=patientContact({a:'<img src=x>&origin=secret',tel:[]});
 return !root.querySelector('img')&&[...new URL(root.querySelector('a').href).searchParams.keys()].join()==='api,destination'
}""")
p.evaluate("""async()=>{
 const B=await import('./tournee-photo-future-backup.mjs');
 window.oldBundle=await B.exportFuturePhotoBundle({patients:P,cryptoKey:secureKey},'UNIQUEMENT TEST FICTIF');
 window.keysBefore=await tqPhotoBackend.keys('');
}""")
D=p.locator('.tq-delete-photo')
expect(D).to_have_count(3)
D.nth(1).evaluate("el=>el.closest('.ph').scrollIntoView({block:'center'})")
p.wait_for_timeout(400);shot('photos')
dialogs=[]
def deny(d):
 dialogs.append(d.message);d.dismiss()
p.once('dialog',deny);D.nth(1).click()
assert 'Accès & lieux · photo 2 sur 3' in dialogs[0]
assert p.evaluate("async()=>JSON.stringify(keysBefore)===JSON.stringify(await tqPhotoBackend.keys(''))")
assert p.evaluate("""async()=>{
 const M=await import('./tournee-photo-store.js'),db=tqPhotoBackend,photo=LOCALPH.palpha[1];
 const reject=async(patient,item,ok)=>{try{await M.removeVerifiedLocalPhoto(db,secureKey,patient,item,ok);return false}catch{return true}};
 let count=0;
 return await reject({...P[0],n:'MISMATCH'},photo,()=>true)&&
 await reject(P[0],{...photo,url:LOCALPH.palpha[0].url},()=>true)&&
 await reject(P[0],photo,()=>++count<3)&&count===3&&
 JSON.stringify(keysBefore)===JSON.stringify(await db.keys(''));
}""")
target=D.nth(1).get_attribute('data-id')
p.once('dialog',lambda d:d.accept());D.nth(1).click()
expect(D).to_have_count(2)
p.wait_for_function('!localPhotoWriting')
assert p.evaluate(r"""async id=>{
 const B=await import('./tournee-photo-future-backup.mjs'),after=await tqPhotoBackend.keys(''),
 r=await B.previewFuturePhotoRestore(oldBundle.text,'UNIQUEMENT TEST FICTIF',{patients:P,cryptoKey:secureKey});
 return JSON.stringify(after)===JSON.stringify(keysBefore.filter(k=>k!=='palpha\0'+id))&&r.add===1&&r.identical===3;
}""",target)
p.reload();ready();open_patient();expect(D).to_have_count(2)
assert p.evaluate("LOCALPH.pbeta.length===1")
snapshot=p.evaluate("""async()=>{
 for(const i of [0,1,4,6,7,13,14,29,30,59]){
  const d=addD(day,-i);
  st.set('cs_'+d,{palpha:[{at:'08h30',ta:(110+i)+'/70',t:'36,5'},{at:'10h20',t:'37abc'},{at:'10h25',eva:'0'}]})
 }
 await ensureVaultSaved();
 return JSON.stringify(Object.entries(secureState).filter(([k])=>k.startsWith('tidel_cs_')))
}""")
p.reload();ready();open_patient()
trend=p.locator('.tq-trend')
expect(trend.locator('circle')).to_have_count(8)
assert trend.locator('path').first.get_attribute('d').count('M')==3
for days,count in [(14,12),(30,16),(60,20),(7,8)]:
 trend.locator('button[data-days="'+str(days)+'"]').click()
 expect(trend.locator('circle')).to_have_count(count)
trend.evaluate("el=>el.scrollIntoView({block:'center'})")
p.wait_for_timeout(400);shot('courbe')
for measure in ('t','eva'):
 trend.locator('button[data-measure="'+measure+'"]').click()
 expect(trend.locator('circle')).to_have_count(4)
trend.locator('summary').click()
expect(trend.locator('tbody tr')).to_have_count(4)
expect(trend.locator('td').first).to_have_text('0')
assert snapshot==p.evaluate("""JSON.stringify(Object.entries(secureState).filter(([k])=>k.startsWith('tidel_cs_')))""")
assert p.evaluate("""()=>!careRows(P[1]).length&&JSON.parse(readPortableVault(JSON.parse(serializePortableVault(secureState))).tidel_equipeSoinsV1)[0].rows.length===4""")
print("trends and recovery OK")
# Legacy key is not a patient identity. One unproven photo and one verified, on beta only.
p.evaluate(r"""async()=>{
 const M=await import('./tournee-photo-store.js'), B=await import('./tournee-photo-future-backup.mjs');
 const c=document.createElement('canvas'),g=c.getContext('2d');g.fillStyle='#456';g.fillRect(0,0,300,150);
 g.fillStyle='white';g.font='18px sans-serif';g.fillText('ANCIENNE · TEST',54,80);
 window.legacyUrl=c.toDataURL('image/jpeg');
 window.verifiedKeys=await tqPhotoBackend.keys('');
 window.legacyKey='pbeta\0'+await M.addLocalPhoto(tqPhotoBackend,secureKey,'pbeta',legacyUrl);
 const pass=await remGuestReadLocalPhotos([P[1]],secureKey,()=>true,true);
 window.checkedCopy=await B.exportFuturePhotoBundle({patients:P,cryptoKey:secureKey},'TEST COPIE SANS IMAGE ANCIENNE');
 if(pass.inscrites!==2||pass.lisibles!==1||pass.nonProuvees!==1||pass.map.get('pbeta').includes(legacyUrl)||
    checkedCopy.photoCount!==3||checkedCopy.excluded.legacy!==1)throw Error('legacy scope');
}""")
p.reload();ready();p.locator('button[data-t=pat]').first.click()
p.locator('[data-tq-patient-id=pbeta]').click()
review=p.locator('[data-legacy-pid=pbeta]')
legacy=p.locator('.legacy-photo-review button')
review.click();expect(legacy).to_be_enabled()
p.locator('.legacy-photo-review').evaluate("el=>el.scrollIntoView({block:'center'})")
p.wait_for_timeout(400);shot('ancienne')
# No cross-patient action and no mutation of the vault, calendar or caches.
assert p.evaluate("""async()=>{
 const row=LOCALPH.palpha[0],other=LOCALPH.pbeta[0];
 const M=await import('./tournee-photo-store.js');
 try{await M.removeVerifiedLocalPhoto(tqPhotoBackend,secureKey,P[1],row,()=>true);return false}catch{}
 const keys=await tqPhotoBackend.keys('');
 if(keys.length!==4||!keys.some(k=>k.endsWith(other.id)))return false;
 const old=curF;
 curF='palpha';
 document.querySelector('.legacy-photo-review button').click();
 curF=old;
 return JSON.stringify(keys)===JSON.stringify(await tqPhotoBackend.keys(''));
}""")
p.once('dialog',deny);legacy.click()
assert 'identité non prouvée' in dialogs[-1]
assert p.evaluate(r"""async()=>{
 const keys=await tqPhotoBackend.keys('pbeta\0'),k=keys.find(x=>!x.endsWith(LOCALPH.pbeta[0].id));
 if(keys.length!==2||!k)return false;
 window.selected=k;
 const old=await tqPhotoBackend.get(k);
 await tqPhotoBackend.put(k,{...old,at:old.at+1});
 return true
}""")
p.once('dialog',lambda d:d.accept());legacy.click()
expect(legacy).to_contain_text('refusée')
assert p.evaluate("async()=>!!await tqPhotoBackend.get(selected)")
review.click();expect(legacy).to_be_enabled()
p.evaluate("""async()=>{
 window.beforeVault=localStorage.getItem(SECURE_KEY);window.beforePlan=JSON.stringify(secureState);window.beforeCaches=JSON.stringify(await caches.keys());
 window.beforeLegacy=await tqPhotoBackend.keys('');
 const B=await import('./tournee-photo-future-backup.mjs');
 window.savedVerified=await B.exportFuturePhotoBundle({patients:P,cryptoKey:secureKey},'TEST COPIE SANS IMAGE ANCIENNE');
}""")
p.once('dialog',lambda d:d.accept());legacy.click()
expect(review).to_have_count(0)
expect(D).to_have_count(1)
assert p.evaluate("""async()=>{
 const B=await import('./tournee-photo-future-backup.mjs');
 const preview=await B.previewFuturePhotoRestore(savedVerified.text,'TEST COPIE SANS IMAGE ANCIENNE',{patients:P,cryptoKey:secureKey});
 return JSON.stringify(await tqPhotoBackend.keys(''))===JSON.stringify(beforeLegacy.filter(k=>k!==selected))&&
 beforeVault===localStorage.getItem(SECURE_KEY)&&beforePlan===JSON.stringify(secureState)&&beforeCaches===JSON.stringify(await caches.keys())&&
 LOCALPH_STATUS.pbeta.unproven===0&&LOCALPH_STATUS.pbeta.total===1&&preview.add===0&&preview.identical===3
}""")
p.reload();ready();p.locator('button[data-t=pat]').first.click()
p.locator('[data-tq-patient-id=pbeta]').click()
expect(D).to_have_count(1);expect(review).to_have_count(0)
print('legacy cancel, stale, removal, verified backup and passation scopes OK')
assert not errors and all(m=='GET' and u.startswith('https://api.open-meteo.com/') for m,u in writes),(errors,writes)
print('photos+backup OK. No writes or external navigation.',len(writes),'blocked weather requests')
browser.close();pw.stop();httpd.shutdown()
