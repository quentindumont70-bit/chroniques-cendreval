import os
from pathlib import Path
from urllib.parse import urlsplit, unquote
from playwright.sync_api import sync_playwright
root=(Path(__file__).resolve().parents[1]/'public').resolve()
def local(route):
 url=urlsplit(route.request.url)
 path=(root/unquote(url.path).lstrip('/')).resolve()
 if url.hostname!='127.0.0.1' or root not in path.parents:return route.abort()
 if path.is_dir():path=path/'index.html'
 if not path.is_file() or route.request.resource_type in ('media','image'):return route.abort()
 route.fulfill(path=path)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox','--disable-background-networking'])
 for w,h in [(375,812),(844,375),(1280,820)]:
  c=b.new_context(viewport=dict(width=w,height=h),has_touch=w<1000,is_mobile=w<1000,service_workers='block')
  c.route('**/*',local)
  c.add_init_script("Object.defineProperty(navigator,'clipboard',{value:{writeText:()=>Promise.reject(Error('not granted'))}})")
  p=c.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_default_timeout(30000)
  p.goto('http://127.0.0.1:8120/binch/',wait_until='domcontentloaded')
  p.evaluate("""()=>{localStorage['grimoire.hub.v3']=JSON.stringify({onboarded:true,data:{pseudo:'Demo',level:'12'},race:'Humain',classe:'Mage'})}""")
  entry='GF6|C:Demo,Test,12,MAGE,Human,Alliance,Zone,0,1700002000,90,200,0|P:|Q:42|L:41,Alpha,0;42,Beta,1;43,Gamma,1;44,Delta,0|LS:GetQuestLogTitle|I:|E:|AH:Test,Alliance,0,0|A:'
  with p.expect_navigation(wait_until='domcontentloaded'):
   p.locator('#grimoire-bridge-file').set_input_files({'name':'GrimoireSync.lua','mimeType':'text/plain','buffer':('GrimoireSyncDB = { ["payload"] = "'+entry+'" }').encode()})
  key=p.evaluate("""()=>{
   const k='binch.queue.v1.'+JSON.stringify(['demo','test','Humain','Mage'])
   localStorage[k]=JSON.stringify({version:1,rows:[{id:'q:41',state:1}],route:{budget:30,steps:[{id:'q:41',minutes:5,zone:'elwynn'}]}})
   const id='quest:41:'+encodeURIComponent(JSON.stringify(['demo','other','Humain','Mage']))
   localStorage['binch.route.pins.v1.demo-humain-mage']=JSON.stringify({[id]:{id,t:'Autre royaume',n:12,c:'Quête importée'},'quest:41':{id:'quest:41',t:'Ancienne épingle',n:12,c:'Quête importée'}})
   return k}""")
  p.reload(wait_until='domcontentloaded')
  def press(loc):
   loc.tap() if w<1000 else loc.press('Enter')
  press(p.locator('#binch-play-command'))
  panel=p.locator('#binch-command-questlog');panel.wait_for()
  status=panel.locator('#binch-command-quest-status')
  assert 'demo · test · Humain · Mage' in status.inner_text()
  assert '1 prête(s)' in status.inner_text() and '1 contradiction(s)' in status.inner_text()
  assert 'Capture ancienne' in status.inner_text()
  assert 'Route · étape 1 · File : En cours' in panel.locator('#binch-quest-pin-41').locator('..').inner_text()
  assert panel.locator('#binch-quest-pin-41').get_attribute('aria-pressed')=='false'
  # No mutation when filtering/copying or navigating to a route.
  snapshot=p.evaluate("k=>JSON.stringify([localStorage[k],localStorage['grimoire.bridge.last'],localStorage['binch.route.pins.v1.demo-humain-mage']])",key)
  panel.locator('#binch-command-quest-filter').select_option('unplanned')
  assert panel.locator('.binch-command-quest-entry strong').all_inner_texts()==['Delta']
  panel.locator('#binch-command-quest-filter').select_option('conflicts')
  assert panel.locator('.binch-command-quest-entry strong').all_inner_texts()==['Beta']
  press(panel.locator('#binch-command-quest-copy'))
  text=panel.locator('#binch-command-quest-export').input_value()
  assert '[À vérifier] #42 Beta' in text and '#43' not in text
  assert p.evaluate("k=>JSON.stringify([localStorage[k],localStorage['grimoire.bridge.last'],localStorage['binch.route.pins.v1.demo-humain-mage']])",key)==snapshot
  press(panel.locator('#binch-command-quest-route'))
  p.locator('#bq-route[open]').wait_for()
  assert p.evaluate("k=>JSON.stringify([localStorage[k],localStorage['grimoire.bridge.last'],localStorage['binch.route.pins.v1.demo-humain-mage']])",key)==snapshot
  press(p.locator('#binch-play-command'))
  panel.locator('#binch-command-quest-filter').select_option('all')
  press(panel.locator('#binch-quest-pin-41'))
  assert panel.locator('#binch-quest-pin-41').get_attribute('aria-pressed')=='true'
  assert p.evaluate("""()=>{const v=JSON.parse(localStorage['binch.route.pins.v1.demo-humain-mage']);return Object.keys(v).length===3&&!!v['quest:41']&&!!v['quest:41:'+encodeURIComponent(JSON.stringify(['demo','other','Humain','Mage']))]}""")
  assert p.evaluate("k=>JSON.stringify([localStorage[k],localStorage['grimoire.bridge.last']])",key)==p.evaluate("s=>JSON.stringify(JSON.parse(s).slice(0,2))",snapshot)
  p.evaluate("""()=>{const d=JSON.parse(localStorage['grimoire.hub.v3']);d.data.realm='Other';localStorage['grimoire.hub.v3']=JSON.stringify(d);document.dispatchEvent(new Event('binch:profile-updated'))}""")
  assert panel.locator('.binch-command-quest-entry').count()==0
  assert 'Identité complète non confirmée' in status.inner_text()
  assert panel.locator('#binch-command-quest-copy').is_disabled()
  assert not errors,errors
  print(w,'OK')
  c.close()
 b.close()
