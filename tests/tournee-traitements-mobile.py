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
ctx=browser.new_context(viewport={'width':393,'height':852},is_mobile=True,has_touch=True,service_workers='block')
def intercept(r):
 req=r.request
 if req.method!='GET' or not req.url.startswith(url):
  writes.append((req.method,req.url.split('?')[0][:80]));r.abort()
 else:r.continue_()
ctx.route('**/*',intercept)
p=ctx.new_page();p.set_default_timeout(4000)
p.on("pageerror",lambda e:errors.append(str(e)))
p.on("response",lambda r:print('HTTP',r.status,r.url) if r.status>=400 else None)
def state():
 print(p.locator("body").inner_text()[:500],errors,writes[:2])
p.goto(url+'tournee-complete.html')
p.wait_for_function('typeof secureBooted!=="undefined"&&secureBooted')
p.evaluate("""async()=>{P=[{id:'palpha',n:'ALPHA FICTIF',a:'ZONE FICTIVE',h:'08:00',soins:'EXERCICE',trt:[{n:'Ligne fictive',q:['','0','a-b',''],r:'repère | fictif'}],pil:'Pilulier test'},{id:'pbeta',n:'BETA FICTIF',a:'ZONE B',h:'10:00',soins:'EXERCICE'}]; TOUR_STORE.setItem('tidel_Pl',JSON.stringify(P)); st.set('guided',1);st.set('edit',1);await ensureVaultSaved()}""")
p.reload()
def open_patient():
 p.locator('button[data-t=pat]').first.click()
 p.locator('[data-tq-patient-id=palpha]').click()
 p.click('#rx-open')
open_patient()
import base64
from pathlib import Path
def slots():return p.locator('#rx-fields textarea')
def verify(v):
 assert [x.input_value() for x in slots().all()]==v
 assert p.evaluate('document.querySelector("#rx-editor").scrollWidth<=document.querySelector("#rx-editor").clientWidth&&document.documentElement.scrollWidth<=393')
def save():
 p.click('#rx-save')
 expect(p.locator('#rx-editor')).to_have_count(0)
def reopen():
 p.reload()
 open_patient()
 expect(p.locator('#rx-save')).to_be_enabled()
def add_photo(label):
 data=p.evaluate("""label=>{let c=document.createElement('canvas');c.width=600;c.height=270;let x=c.getContext('2d');x.fillStyle='#e1f3f2';x.fillRect(0,0,600,270);x.fillStyle='#073c37';x.font='bold 34px sans-serif';x.fillText('ORDONNANCE FICTIVE',34,76);x.font='26px sans-serif';x.fillText(label,34,145);x.fillText('TEST • AUCUNE PRESCRIPTION',34,210);return c.toDataURL()}""",label)
 with p.expect_file_chooser() as fc:p.click('#rx-gallery')
 fc.value.set_files({'name':'exercice.png','mimeType':'image/png','buffer':base64.b64decode(data.split(',')[1])})
 expect(p.locator('#rx-photo-state')).to_contain_text('Aperçu')
def proof(name):
 if os.environ.get('RX_PROOFS'):
  p.screenshot(path=str(Path(os.environ['RX_PROOFS'])/(name+'.png')))
verify(['']*4)
old=p.evaluate('JSON.stringify(P)')
v=['Matin fictif | A-B\nLigne deux','','0','<test> & texte fictif']
for i,x in enumerate(v):slots().nth(i).fill(x)
add_photo('Fiche ALPHA • 01')
save()
reopen();verify(v)
expect(p.locator('#rx-image')).to_be_visible()
assert p.evaluate('JSON.stringify(P)')==old
assert p.evaluate('!JSON.stringify(localStorage).includes("Matin fictif") && photosOf(P[0]).length===0')
assert p.evaluate('readPortableVault(JSON.parse(serializePortableVault(secureState)))[RX_KEY]===secureState[RX_KEY]')
assert p.evaluate("""async()=>{const {db}=await rxPhotos();const [k]=await db.keys('');const r=await db.get(k);return !!r.cipher&&!!r.provenance&&!JSON.stringify(r).includes('data:image')}""")
p.locator('#rx-editor').evaluate('d=>d.scrollTop=0');proof('01-moments')
p.locator('#rx-editor').evaluate('d=>d.scrollTop=d.scrollHeight');proof('02-ordonnance')
p.click('#rx-zoom')
assert p.evaluate('document.querySelector(".rx-scroll").scrollWidth>document.querySelector(".rx-scroll").clientWidth')
p.click('#rx-zoom')
print('OK Patients > ALPHA > Traitements, 393 px, 4 textes, cases vides, caractères, ancien tableau et pilulier intacts, photo chiffrée vérifiée séparée, rechargement, sauvegarde complète des textes')
slots().nth(1).fill('Midi fictif');v[1]='Midi fictif'
add_photo('Fiche ALPHA • 02')
first=p.evaluate('rxRead(secureState[RX_KEY])[0].photo')
p.once('dialog',lambda d:d.accept());save();reopen();verify(v)
assert p.evaluate('rxRead(secureState[RX_KEY])[0].photo')!=first
assert p.evaluate("async()=> (await rxBackend.keys('')).length===1")
p.once('dialog',lambda d:d.dismiss());p.click('#rx-remove');expect(p.locator('#rx-image')).to_be_visible()
p.once('dialog',lambda d:d.accept());p.click('#rx-remove');save();reopen();verify(v)
expect(p.locator('#rx-image')).to_be_hidden()
assert p.evaluate("async()=> (await (await rxPhotos()).db.keys('')).length===0")
print('OK modification, remplacement confirmé, suppression annulée puis confirmée et relue')
slots().nth(0).fill('Test persistance impossible')
add_photo('ÉCHEC SIMULÉ')
p.evaluate("""()=>{window.originalWrite=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k===SECURE_KEY){Storage.prototype.setItem=window.originalWrite;throw new Error('quota simulé')}return window.originalWrite.call(this,k,v)}}""")
p.click('#rx-save')
expect(p.locator('#rx-status')).to_contain_text('rétablies')
reopen();verify(v)
assert p.evaluate("async()=> (await (await rxPhotos()).db.keys('')).length===0")
print('OK panne après écriture image, rollback vérifié après rechargement et nettoyage image provisoire')
p.click('#rx-cancel')
p.locator('#sheet [aria-label=Modifier]').first.click()
p.locator('#sheet button[onclick="edSave()"]').first.click()
expect(p.locator('#rx-open')).to_be_visible()
p.evaluate('ensureVaultSaved()')
assert p.evaluate('P[0].trt[0].q[2] === "a-b" && P[0].trt[0].r==="repère | fictif"')
p.click('#rx-open')
verify(v)
p.click('#rx-cancel')
print('OK aller-retour formulaire historique sans reparsing des séparateurs')
p.locator('#sheet [aria-label=Retour]').first.click()
p.locator('[data-tq-patient-id=pbeta]').click()
p.click('#rx-open');verify(['']*4)
p.click('#rx-cancel')
p.reload();open_patient()
verify(v)
p.evaluate("P[0].a='AUTRE ZONE FICTIVE'")
slots().first.fill('Écriture périmée')
p.click('#rx-save')
expect(p.locator('#rx-status')).to_contain_text('bloqué')
reopen();verify(v)
print('OK changement identité pendant édition refusé')
assert not errors,errors
assert all(m=='GET' for m,u in writes),writes
print('OK isolation deuxième fiche, zéro écriture réseau, requêtes externes bloquées',sorted(set(writes)))
browser.close();pw.stop();httpd.shutdown()
