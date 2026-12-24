"""La Binch · armory. Synthetic local profiles only; block external/media."""
import os,json
from pathlib import Path
from urllib.parse import urlsplit,unquote
from playwright.sync_api import sync_playwright
ROOT=Path(os.environ.get('BASELINE_ROOT',str(Path(__file__).resolve().parents[1])))

def route_local(route):
 u=urlsplit(route.request.url)
 if u.hostname!='127.0.0.1' or route.request.resource_type=='media':return route.abort()
 parts=unquote(u.path).split('/')
 if len(parts)<3 or parts[1] not in ['big-cthu-beta','binch']:return route.abort()
 root=(ROOT/('public/binch' if parts[1]=='binch' else parts[1])).resolve();path=(root/'/'.join(parts[2:])).resolve()
 if path.is_dir():path=path/'index.html'
 if root not in path.parents or not path.is_file() or path.suffix.lower() in ['.mp3','.wav','.ogg','.mp4','.flac','.m4a','.opus']:return route.abort()
 route.fulfill(path=path)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox','--disable-background-networking'])
 for w,h in [(375,812),(844,375),(1280,800)]:
  c=b.new_context(viewport=dict(width=w,height=h),is_mobile=w<1000,has_touch=w<1000,service_workers='block',locale='fr-FR',accept_downloads=True);c.route('**/*',route_local)
  c.add_init_script("Object.defineProperty(navigator,'clipboard',{value:{writeText:t=>{window.copied=t;return Promise.resolve()}}})")
  p=c.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_default_timeout(30000);p.goto('http://127.0.0.1:8129/binch/',wait_until='domcontentloaded');p.wait_for_selector('#binch-gear-set-form',state='attached')
  state=dict(onboarded=True,data=dict(pseudo='Demo',realm='TestA',level='12'),race='Humain',classe='Mage');last=dict(name='Demo',realm='TestA',level=12,zone='Zone A',queueProfile=['Humain','Mage'],updated='2025-02-02T10:00:00Z',capturedAt='2025-02-01T10:00:00Z',equipment=[dict(id=111,slot=1,name='Casque A')],inventory=[dict(id=222,bag=0,slot=1,count=2,name='Sac A')]);ka='binch.gear.sets.v1.scoped:["demo","testa","Humain","Mage"]';kb='binch.gear.sets.v1.scoped:["demo","testb","Humain","Mage"]';legacy='binch.gear.sets.v1.demo-Humain-Mage';old=json.dumps([dict(id='old',name='Ancien non attribué',role='custom',items=last['equipment'])]);
  p.evaluate("s=>localStorage['grimoire.hub.v3']=JSON.stringify(s)",state);p.reload(wait_until='domcontentloaded');p.wait_for_selector('#binch-gear-set-form',state='attached')
  def read(k):return p.evaluate('k=>localStorage.getItem(k)',k)
  def show(realm='TestA',dispatch=True):
   state['data']['realm']=realm;p.evaluate("""([s,l,signal])=>{localStorage["grimoire.hub.v3"]=JSON.stringify(s);localStorage["grimoire.bridge.last"]=JSON.stringify(l);if(signal){document.querySelector('#app nav.nav [data-page="equipment"]').click();document.dispatchEvent(new Event("grimoire:sync"))}}""",[state,last,dispatch])
  p.evaluate('([k,v])=>localStorage[k]=v',[legacy,old]);show();form=p.locator('#binch-gear-set-form');form.locator('input').fill('Brouillon de A');show('TestB');assert form.locator('input').input_value()=='Brouillon de A' and form.locator('button[type=submit]').is_disabled();assert 'Brouillon conservé' in p.locator('#binch-gear-set-status').inner_text();assert read(ka) is None and read(kb) is None;show('TestA');assert form.locator('input').input_value()=='Brouillon de A' and not form.locator('button[type=submit]').is_disabled();p.locator('#binch-gear-draft-cancel').click();assert form.locator('input').input_value()==''
  form.locator('input').fill('Ensemble A');form.locator('button[type=submit]').click();p.wait_for_function('document.querySelector("#binch-gear-set-selected").options.length===2');a=json.loads(read(ka))[0];assert a['capturedAt']==last['capturedAt'] and a['createdAt']!=last['capturedAt'];assert 'relevé' in p.locator('#binch-gear-set-preview').inner_text().lower();assert read(legacy)==old
  p.locator('#binch-gear-resume').click();assert p.locator('#gear-transition-to').input_value()==a['id'];last['capturedAt']='2025-02-03T10:00:00Z';last['equipment'][0]['id']=333;show(dispatch=False);p.locator('#gear-transition-copy').click();assert p.locator('#gear-transition-copytext').is_hidden();assert 'modifiés' in p.locator('#gear-transition-feedback').inner_text();p.locator('#gear-transition-copy').click();assert not p.locator('#gear-transition-copytext').is_hidden();assert '333' in p.locator('#gear-transition-copytext').input_value();assert '111' in p.locator('#gear-transition-copytext').input_value()
  # Same selected ID in another identity: never export or copy the silently switched profile.
  bset=dict(a,name='Ensemble B',items=[dict(slot=1,id=999,name='Casque B')]);p.evaluate('([k,v])=>localStorage[k]=JSON.stringify([v])',[kb,bset]);show('TestB',dispatch=False);p.locator('#binch-gear-set-copy').click();assert p.evaluate('window.copied') is None;assert 'modifiés' in p.locator('#binch-gear-set-status').inner_text();show('TestA');p.locator('#binch-gear-set-selected').select_option(a['id']);show('TestB',dispatch=False);downloads=[];p.on('download',lambda d:downloads.append(d));p.locator('#binch-gear-export').click();assert not downloads;assert 'modifiés' in p.locator('#binch-gear-portability-status').inner_text();show('TestA');p.locator('#binch-gear-set-selected').select_option(a['id'])
  with p.expect_download() as downloaded:p.locator('#binch-gear-export').click()
  payload=json.loads(downloaded.value.path().read_text());assert payload['sets'][0]['capturedAt']==a['capturedAt'].replace('Z','.000Z');assert payload['sets'][0]['createdAt']==a['createdAt'];assert 'testa' in payload['characterKey']
  # Restore an explicit scoped file lacking dates: no fabricated capture/creation timestamp.
  missing=dict(format='binch-gear-sets-v2',characterKey=payload['characterKey'],sets=[dict(id='restore',name='Sans date fictif',role='custom',items=[dict(slot=2,id=555,name='Objet sans date')])]);
  with p.expect_file_chooser() as picker:p.locator('#binch-gear-import-button').click()
  picker.value.set_files(dict(name='sans-date.json',mimeType='application/json',buffer=json.dumps(missing).encode()));p.wait_for_function('document.querySelector("#binch-gear-set-selected").options.length===3');restored=json.loads(read(ka));m=restored[1];assert m['createdAt'] is None and m['capturedAt'] is None and restored[0]==a
  p.locator('#binch-gear-set-selected').select_option(m['id']);assert 'date inconnue' in p.locator('#binch-gear-set-preview').inner_text()
  p.locator('#binch-gear-goals').evaluate('e=>e.open=true');p.locator('#gg-name').fill('Objectif A fictif');p.locator('#gg-item').fill('333');p.locator('#gg-save').click();goals=read('binch.gear.goals.v1');assert goals
  # Actual global backup includes scoped and legacy sets and goals, excludes captures/history.
  p.locator('#app nav.nav [data-page="hub"]').evaluate('e=>e.click()');p.locator('#binch-local-backup').evaluate('e=>e.open=true')
  with p.expect_download() as global_download:p.locator('#binch-backup-export').click()
  file=global_download.value.path();backup=json.loads(file.read_text());entries=backup['entries'];assert entries[legacy]==old and json.loads(entries[ka])==restored and entries['binch.gear.goals.v1']==goals;assert 'grimoire.bridge.last' not in entries and not any(k.startswith('binch.armory.history.') for k in entries)
  fresh=b.new_context(viewport=dict(width=w,height=h),service_workers='block',locale='fr-FR');fresh.route('**/*',route_local);q=fresh.new_page();q.goto('http://127.0.0.1:8129/binch/',wait_until='domcontentloaded');q.evaluate('()=>localStorage["sentinelle-fictive"]="intact"');q.locator('#binch-local-backup').evaluate('e=>e.open=true');q.once('dialog',lambda dialog:dialog.accept());q.locator('#binch-backup-import').set_input_files(file);q.wait_for_function('document.querySelector("#binch-backup-status").textContent.includes("Restauration effectuée")');assert q.evaluate('k=>localStorage[k]',ka)==entries[ka] and q.evaluate('k=>localStorage[k]',legacy)==old and q.evaluate('()=>localStorage["sentinelle-fictive"]')=='intact';assert q.evaluate('()=>localStorage.getItem("grimoire.bridge.last")') is None;fresh.close()
  assert not errors,errors;print(w,'brouillon, copies obsolètes, dates, export/import individuel et coffre global vérifiés',flush=True);c.close()
 b.close()
