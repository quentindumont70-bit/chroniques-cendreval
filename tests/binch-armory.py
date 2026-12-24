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
 baseline=bool(os.environ.get('BASELINE_ROOT'))
 for w,h in [(375,812),(844,375),(1280,800)]:
  c=b.new_context(viewport=dict(width=w,height=h),is_mobile=w<1000,has_touch=w<1000,service_workers='block',locale='fr-FR')
  c.route('**/*',route_local)
  p=c.new_page()
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.set_default_timeout(45000)
  p.goto('http://127.0.0.1:8129/binch/',wait_until='domcontentloaded')
  p.wait_for_selector('#binch-gear-set-form',state='attached')
  state=dict(onboarded=True,data=dict(pseudo='Demo',realm='TestB',level='12'),race='Humain',classe='Mage')
  last=dict(name='Demo',realm='TestA',level=12,zone='Zone A',queueProfile=['Humain','Mage'],updated='2025-02-02T10:00:00Z',capturedAt='2025-02-01T10:00:00Z',equipment=[dict(id=111,slot=1,name='Casque A')],inventory=[dict(id=222,bag=0,slot=1,count=2,name='Sac A')])
  old='binch.gear.sets.v1.demo-Humain-Mage'
  legacy=json.dumps([dict(id='old',name='Ancien A',role='custom',items=last['equipment'])])
  p.evaluate('([k,v])=>localStorage[k]=v',[old,legacy])
  p.evaluate("s=>localStorage['grimoire.hub.v3']=JSON.stringify(s)",state)
  p.reload(wait_until="domcontentloaded")
  p.wait_for_selector("#binch-gear-set-form",state="attached")
  def show():
   p.evaluate("""([s,l])=>{
    localStorage['grimoire.hub.v3']=JSON.stringify(s)
    localStorage['grimoire.bridge.last']=JSON.stringify(l)
    document.querySelector('#app nav.nav [data-page="equipment"]').click()
    document.dispatchEvent(new Event('grimoire:sync'))
   }""",[state,last])
  def leaks():
   return ['Casque A' in p.locator('#binch-equipment-slots').text_content(),'Sac A' in p.locator('#binch-bag-list').text_content(),'Ancien A' in p.locator('#binch-gear-set-selected').text_content(),p.locator('#gear-transition-from option[value="@capture"]').count()>0]
  history='binch.armory.history.v2.testa.demo'
  p.evaluate('([k,v])=>localStorage[k]=v',[history,legacy])
  show()
  print(w,'homonyme',leaks())
  if not baseline:assert not any(leaks())
  state['data']['realm']='TestA'
  state['classe']='Prêtre'
  show()
  print(w,'classe',leaks())
  if not baseline:assert not any(leaks())
  state['classe']='Mage'
  date=last.pop('capturedAt')
  show()
  print(w,'sans date',leaks())
  if not baseline:assert not any(leaks())
  if baseline:
   c.close()
   continue
  last['capturedAt']=date
  show()
  assert leaks()==[True,True,False,True],leaks()
  assert 'Capture ancienne' in p.locator('#binch-equipment-summary').inner_text()
  assert p.evaluate("k=>localStorage[k]",old)==legacy
  form=p.locator('#binch-gear-set-form')
  assert form.is_visible(),p.locator('body').inner_text()[:250]
  assert p.locator('#binch-gear-export').count()==1
  form.locator('input').fill('Test nouveau')
  form.locator('button[type=submit]').tap() if w<1000 else form.locator('button[type=submit]').press('Enter')
  p.wait_for_function("document.querySelector('#binch-gear-set-selected').options.length===2")
  resume=p.locator('#binch-gear-resume')
  resume.tap() if w<1000 else resume.press('Enter')
  assert p.locator('#gear-transition-from').input_value()=='@capture'
  assert p.locator('#gear-transition-to').input_value()
  assert '1 identique' in p.locator('#gear-transition-summary').text_content()
  assert p.evaluate('k=>localStorage[k]',history)==legacy
  with p.expect_download() as downloaded:
   p.locator('#binch-gear-export').press('Enter')
  file=downloaded.value.path()
  payload=json.loads(file.read_text())
  assert payload['format']=='binch-gear-sets-v2'
  assert json.loads(payload['characterKey'].split(':',1)[1])==['demo','testa','Humain','Mage']
  p.locator('#binch-gear-goals').evaluate("e=>e.open=true")
  p.locator('#gg-name').fill('Butin témoin')
  p.locator('#gg-item').fill('111')
  p.locator('#gg-save').press('Enter')
  assert 'Observé parmi les pièces' in p.locator('#gg-list').text_content()
  p.locator('#gg-name').fill('Brouillon')
  c.route('**/tab.html',lambda r:r.fulfill(content_type='text/html',body='<title>Test</title>'))
  other=c.new_page()
  other.goto('http://127.0.0.1:8129/tab.html')
  state['data']['realm']='TestB'
  other.evaluate("s=>localStorage['grimoire.hub.v3']=JSON.stringify(s)",state)
  p.wait_for_function("document.querySelector('#binch-gear-set-selected').options.length===1")
  assert not any(leaks())
  assert p.locator('#binch-gear-set-selected option').count()==1
  assert p.locator('#gear-transition-to option').count()==1
  assert form.locator('button[type=submit]').is_disabled()
  assert 'Butin témoin' not in p.locator('#gg-list').text_content()
  assert p.locator('#gg-save').is_disabled()
  assert p.locator('#gg-name').input_value()=='Brouillon'
  p.locator('#gg-cancel').press('Enter')
  with p.expect_file_chooser() as picker:
   p.locator('#binch-gear-import-button').press('Enter')
  picker.value.set_files(file)
  p.wait_for_function("document.querySelector('#binch-gear-portability-status').textContent.includes('autre profil')")
  assert p.locator('#binch-gear-set-selected option').count()==1
  assert p.evaluate("k=>localStorage[k]",old)==legacy
  state['data']['realm']='TestA'
  show()
  p.reload(wait_until='domcontentloaded')
  p.wait_for_selector('#binch-gear-set-form',state='attached')
  show()
  assert 'Test nouveau' in p.locator('#binch-gear-set-selected').text_content()
  assert p.locator('#binch-equipment-summary').evaluate('e=>e.getBoundingClientRect().right<=innerWidth+1')
  assert 'Butin témoin' in p.locator('#gg-list').text_content()
  parked='grimoire.bridge.parked.v1.["demo","testa"]'
  other.evaluate('''([k,l])=>{
    localStorage[k]=JSON.stringify(l)
    localStorage['grimoire.bridge.last']=JSON.stringify({...l,realm:'TestB',equipment:[]})
  }''',[parked,last])
  p.wait_for_function("document.querySelector('#binch-equipment-summary').textContent.includes('Archive locale')")
  assert leaks()==[True,True,False,True]
  last['capturedAt']='2025-02-02T10:00:00Z'
  last['equipment'][0]['id']=333
  show()
  trail=p.locator('#binch-armory-history-list')
  assert '1 changement' in trail.text_content(),trail.text_content()
  last['equipment'][0]['id']=444
  show()
  assert 'même date' in trail.text_content()
  last['capturedAt']=date
  show()
  assert 'plus récent' in trail.text_content()
  assert p.evaluate('k=>localStorage[k]',history)==legacy
  p.locator('#binch-equipment-sync').press('Enter')
  assert p.locator('#page-sync').is_visible()
  assert p.evaluate("document.activeElement.id")=='binch-direct-import'
  gf6='GF6|C:Demo,TestA,12,MAGE,Human,Alliance,Zone,0,1741000000,1,100,0|P:|Q:|L:|LS:test|I:777,1,0,2,1,0,SacGF|E:888,1,1,CasqueGF|AH:|A:'
  with p.expect_navigation(wait_until='domcontentloaded'):
   p.locator('#grimoire-bridge-file').set_input_files(dict(name='test.lua',mimeType='text/plain',buffer=gf6.encode()))
  p.wait_for_selector('#binch-gear-set-form',state='attached')
  p.locator('#app nav.nav [data-page=equipment]').evaluate('b=>b.click()')
  assert 'CasqueGF' in p.locator('#binch-equipment-slots').text_content()
  assert 'SacGF' in p.locator('#binch-bag-list').text_content()
  assert 'Test nouveau' in p.locator('#binch-gear-set-selected').text_content()
  assert not errors,errors
  print(w,'OK')
  c.close()
