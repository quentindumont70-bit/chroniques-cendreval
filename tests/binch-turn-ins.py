import os
from pathlib import Path
from urllib.parse import urlsplit, unquote
from playwright.sync_api import sync_playwright
root = (Path(__file__).resolve().parents[1] / 'public').resolve()
def local(route):
 url = urlsplit(route.request.url)
 path = (root / unquote(url.path).lstrip('/')).resolve()
 if url.hostname != '127.0.0.1' or root not in path.parents:
  return route.abort()
 if path.is_dir(): path = path / 'index.html'
 if not path.is_file() or route.request.resource_type in ('media','image'):
  return route.abort()
 route.fulfill(path=path)
def payload(log,q=''):
 return f'GF6|C:Demo,Test,12,MAGE,Human,Alliance,Zone,0,1700002000,90,200,0|P:|Q:{q}|L:{log}|LS:GetQuestLogTitle|I:|E:|AH:Test,Alliance,0,0|A:'
def upload(p, value):
 p.locator('#grimoire-bridge-file').set_input_files({
  'name':'GrimoireSync.lua','mimeType':'text/plain',
  'buffer':('GrimoireSyncDB = { ["payload"] = "'+value+'" }').encode()
 })
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox','--disable-background-networking'])
 for width,height in [(375,812),(844,375),(1280,820)]:
  c=b.new_context(viewport=dict(width=width,height=height),has_touch=width<1000,is_mobile=width<1000,service_workers='block')
  c.route('**/*',local)
  c.add_init_script("Object.defineProperty(navigator,'clipboard',{value:{writeText:()=>Promise.reject(Error('not granted'))}})")
  p=c.new_page();errors=[];p.on('pageerror',lambda e: errors.append(e.stack));p.set_default_timeout(30000)
  p.goto('http://127.0.0.1:8111/binch/',wait_until='domcontentloaded')
  p.evaluate("""() => {
   localStorage['grimoire.hub.v3']=JSON.stringify({onboarded:true,data:{pseudo:'Demo',level:'12'},race:'Humain',classe:'Mage'})
  }""")
  with p.expect_navigation(wait_until='domcontentloaded'):
   upload(p,payload('41,Alpha,1;42,Beta,1;43,Gamma,0;44,Delta,0','43'))
  key=p.evaluate("""() => {
   const k='binch.queue.v1.'+JSON.stringify(['demo','test','Humain','Mage'])
   localStorage[k]=JSON.stringify({version:1,rows:[{id:'q:42',state:2}],route:{budget:30,steps:[{id:'q:42',minutes:5,zone:'elwynn'}]}})
   return k
  }""")
  def press(loc):
   loc.tap() if width<1000 else loc.press('Enter')
  p.reload(wait_until='domcontentloaded')
  tracked="""k=>JSON.stringify([localStorage[k],localStorage['grimoire.bridge.last'],localStorage['grimoire.hub.v3']])"""
  snapshot=p.evaluate(tracked,key)
  p.locator('#binch-play-turnins').wait_for()
  assert '2 prête(s)' in p.locator('#binch-play-turnins').inner_text(),p.locator('#binch-play-turnins').inner_text()
  assert '1 contradiction(s)' in p.locator('#binch-play-turnins').inner_text()
  press(p.locator('#binch-play-turnins'))
  panel=p.locator('#bq-turn-ins')
  panel.locator('[data-remise="q:42"]').wait_for()
  cards=panel.locator('[data-remise]')
  assert [x.get_attribute('data-remise') for x in cards.all()]==['q:42','q:41','q:43']
  assert 'Capture ancienne' in panel.inner_text()
  assert 'File locale : Fait' in panel.locator('[data-remise="q:42"]').inner_text()
  assert 'Zone de remise non confirmée' in panel.locator('[data-remise="q:41"]').inner_text()
  assert 'Signalée validée et encore au journal (non prête)' in panel.locator('[data-remise="q:43"]').inner_text()
  assert panel.locator('a[href="https://www.wowhead.com/forever/fr/quest=42"]').count()==1
  assert panel.evaluate('e=>[e,...e.querySelectorAll("button,article,a")].every(x=>x.scrollWidth<=x.clientWidth+1&&x.getBoundingClientRect().right<=innerWidth+1)')
  press(panel.get_by_role('button',name='Copier ma liste de remises'))
  box=panel.get_by_role('textbox',name='Liste des remises à copier manuellement')
  box.wait_for();text=box.input_value()
  assert '#42 Beta · Zone choisie : Forêt d’Elwynn' in text and '[?] #43 Gamma' in text and '#44' not in text
  assert snapshot==p.evaluate(tracked,key)
  press(panel.get_by_role('button',name='Voir l’Atlas · Forêt d’Elwynn'))
  p.locator('#zone-return-remises').wait_for()
  assert p.locator('#zone-map-name').inner_text()=='Forêt d’Elwynn'
  press(p.locator('#zone-return-remises'))
  panel.locator('[data-remise="q:42"]').wait_for()
  p.wait_for_function("()=>{const r=document.querySelector('#bq-turn-ins summary').getBoundingClientRect();return r.top>=-1&&r.top<innerHeight}")
  if width==375:p.screenshot(path=str(Path(__file__).resolve().parents[2]/'mobile-remises.png'))
  assert snapshot==p.evaluate(tracked,key)
  # route bridge remains explicit and does not add quests to the queue
  press(p.locator('#binch-play-route-open'))
  press(p.locator('#bq-route .bq-turnins-link'))
  panel.locator('[data-remise="q:42"]').wait_for()
  assert snapshot==p.evaluate(tracked,key)
  # changed complete identity must not attribute old quest evidence to a homonym
  p.evaluate("""()=>{const p=JSON.parse(localStorage['grimoire.hub.v3']);p.data.realm='Other';localStorage['grimoire.hub.v3']=JSON.stringify(p);document.dispatchEvent(new Event('binch:profile-updated'));}""")
  press(p.locator('#binch-play-turnins'))
  assert panel.locator('[data-remise]').count()==0
  assert 'Identité complète' in panel.inner_text()
  assert not errors,errors
  print(width,'OK')
  c.close()
 b.close()
