from playwright.sync_api import sync_playwright
from pathlib import Path
from urllib.parse import urlsplit, unquote

root = (Path(__file__).resolve().parents[1] / 'public').resolve()

def local(route):
 url = urlsplit(route.request.url)
 path = (root / unquote(url.path).lstrip('/')).resolve()
 if url.hostname != '127.0.0.1' or root not in path.parents:
  return route.abort()
 if path.is_dir():
  path = path / 'index.html'
 if not path.is_file() or route.request.resource_type in ('media','image'):
  return route.abort()
 route.fulfill(path=path)
def payload(ts, xp, log, name='Demo'):
 return f'GF6|C:{name},Test,12,MAGE,Human,Alliance,Zone{xp},0,{ts},{xp},200,0|P:|Q:|L:{log}|LS:GetQuestLogTitle|I:|E:|AH:Test,Alliance,0,0|A:'

def upload(p, value):
 p.locator('#grimoire-bridge-file').set_input_files({
  'name':'GrimoireSync.lua','mimeType':'text/plain',
  'buffer':('GrimoireSyncDB = { ["payload"] = "'+value+'" }').encode()
 })

with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-background-networking'])
 c=b.new_context(viewport=dict(width=375,height=812),has_touch=True,is_mobile=True,service_workers='block')
 c.route('**/*',local)
 p=c.new_page()
 p.set_default_timeout(45000)
 errors=[]
 p.on('pageerror',lambda e: errors.append(e.stack))
 p.goto('http://127.0.0.1:8111/binch/',wait_until='domcontentloaded')
 p.evaluate("""() => {
   localStorage.setItem('grimoire.hub.v3',JSON.stringify({onboarded:true,data:{pseudo:'Demo',level:'12'},race:'Humain',classe:'Mage'}))
   localStorage.setItem('binch.custom.objectives.v1.demo.Humain.Mage',JSON.stringify([{id:'fake-1',level:2,type:'Autre',priority:'Normal',title:'Test personnel'},{id:'fake-2',title:'Fini',done:true}]))
 }""")
 first=payload(1700000000,30,'41,Alpha,0;42,Beta,0')
 second=payload(1700001000,90,'41,Alpha,1;43,Gamma,0;44,Delta,0')
 for value in [first,second]:
  with p.expect_navigation(wait_until='domcontentloaded'):
   upload(p,value)
  print('Import OK')
 last="localStorage['grimoire.bridge.last']"
 saved=p.evaluate(last)
 upload(p,second.replace('Gamma,0','Gamma,x'))
 p.wait_for_function("document.querySelector('#grimoire-bridge-status').textContent.includes('Import impossible')")
 assert saved==p.evaluate(last)
 p.once('dialog',lambda d:d.dismiss())
 assert p.evaluate("s=>BinchSync.importCharacter(BinchSync.parsePayload(s))",payload(1700002000,110,'43,Gamma,0','Other')) is False
 assert saved==p.evaluate(last)
 # Switch away, then try importing the same name on another realm. The old
 # realm-less local objective/craft/discovery keys may not be shared.
 p.once('dialog',lambda d:d.accept())
 with p.expect_navigation(wait_until='domcontentloaded'):
  upload(p,payload(1700002000,110,'43,Gamma,0','Other'))
 before=p.evaluate('JSON.stringify(Object.entries(localStorage).sort())')
 upload(p,second.replace(',Test,',',OtherRealm,').replace('1700001000','1700003000'))
 p.wait_for_function("document.querySelector('#grimoire-bridge-status').textContent.includes('Import impossible')")
 assert p.evaluate('JSON.stringify(Object.entries(localStorage).sort())')==before
 p.once('dialog',lambda d:d.accept())
 with p.expect_navigation(wait_until='domcontentloaded'):
  upload(p,second)
 saved=p.evaluate(last)
 source=c.storage_state()
 for width,height in [(375,812),(844,375),(1280,820)]:
  if width==1280:
   desktop=b.new_context(viewport=dict(width=width,height=height),storage_state=source,service_workers='block')
   desktop.route('**/*',local)
   p=desktop.new_page()
   p.on('pageerror',lambda e:errors.append(e.stack))
   p.goto('http://127.0.0.1:8111/binch/',wait_until='domcontentloaded',timeout=45000)
  else:
   p.set_viewport_size(dict(width=width,height=height))
  shortcut=p.locator('.binch-exp-quick-actions button').first
  if width==1280:
   p.locator('#bc-hub-open').press('Enter')
   p.locator('#bq-from-checkpoint').press('Enter')
  else:
   shortcut.tap()
  panel=p.locator('#bq-review')
  panel.locator('fieldset').first.wait_for()
  content=panel.inner_text()
  assert '+60 XP' in content and '#42' in content and 'Alpha' in content,content
  assert panel.evaluate('e=>e.scrollWidth<=e.clientWidth+1&&e.getBoundingClientRect().right<=innerWidth')
  assert not panel.locator('[value="q:41"],[value="p:fake-2"]').count()
  if width!=844:
   for item in ['p:fake-1','q:43']:
    check=panel.locator('[value="'+item+'"]')
    check.tap() if width==375 else check.press('Space')
   send=panel.get_by_role('button',name='Ajouter à la file')
   send.tap() if width==375 else send.press('Enter')
   p.locator('#binch-queue li').nth(1).wait_for()
   assert p.evaluate("JSON.parse(localStorage[Object.keys(localStorage).find(k=>k.startsWith('binch.queue.'))]).rows.map(r=>r.id)")==['p:fake-1','q:43']
   assert saved==p.evaluate(last)
  else:
   assert panel.locator('input').count()==1
  assert not errors,errors
  print(width,'OK')
