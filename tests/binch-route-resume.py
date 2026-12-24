import os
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
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox','--disable-background-networking'])
 errors=[]
 for width,height in [(375,812),(844,375),(1280,820)]:
  c=b.new_context(viewport=dict(width=width,height=height),has_touch=width<1000,is_mobile=width<1000,service_workers='block')
  c.route('**/*',local)
  p=c.new_page()
  p.set_default_timeout(20000)
  p.on('pageerror',lambda e: errors.append(e.stack))
  p.goto('http://127.0.0.1:8111/binch/',wait_until='domcontentloaded')
  p.evaluate("""() => {
   localStorage.setItem('grimoire.hub.v3',JSON.stringify({onboarded:true,data:{pseudo:'Demo',level:'12'},race:'Humain',classe:'Mage'}))
   localStorage.setItem('binch.custom.objectives.v1.demo.Humain.Mage',JSON.stringify([{id:'fake',level:2,type:'Autre',priority:'Normal',zone:'elwynn',title:'Test personnel',done:false}]))
  }""")
  with p.expect_navigation(wait_until='domcontentloaded'):
   upload(p,payload(1700001000,90,'41,Alpha,1;43,Gamma,0;44,Delta,0'))
  last="localStorage['grimoire.bridge.last']"
  saved=p.evaluate(last)
  personal="localStorage['binch.custom.objectives.v1.demo.Humain.Mage']"
  saved_personal=p.evaluate(personal)
  route=p.locator('#bq-route')
  card=p.locator('#binch-play-route-resume')
  def press(loc):
   loc.tap() if width<1000 else loc.press('Enter')
  def hit(label):
   press(route.get_by_role('button',name=label,exact=True))
  # No implicit creation during loading or opening.
  assert 'Aucune route préparée' in card.inner_text()
  expected_count=p.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('binch.queue.')).length")
  press(card.get_by_role('button',name='Préparer ma route'))
  p.wait_for_function("document.querySelector('#bq-route').open")
  assert p.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('binch.queue.')).length")==expected_count
  hit('15 min')
  hit('Compléter')
  route.locator('article').nth(2).wait_for()
  assert '0 / 3 étapes cochées' in card.inner_text()
  assert 'Gamma' in card.inner_text()
  key=p.evaluate("Object.keys(localStorage).find(k=>k.startsWith('binch.queue.'))")
  def data():
   return p.evaluate("k=>JSON.parse(localStorage[k])",key)
  plan_before=data()['route']
  assert data()['rows']==[]
  # The single visible button adds one eligible entry and marks it started.
  hit('Ajouter et commencer')
  route.get_by_role('button',name='Terminer l’étape en cours',exact=True).wait_for()
  assert data()['rows']==[{'id':'q:43','state':1}],data()
  assert data()['route']==plan_before
  assert 'À reprendre : Quête · Gamma' in card.inner_text()
  assert card.get_by_role('button',name='Reprendre ma route',exact=True).count()==1
  if os.environ.get('SHOT_DIR'):
   shot=Path(os.environ['SHOT_DIR'])
   shot.mkdir(parents=True,exist_ok=True)
   card.screenshot(path=shot/f'card-{width}.png')
   route.locator('.bq-follow').screenshot(path=shot/f'follow-{width}.png')
  assert p.evaluate(last)==saved and p.evaluate(personal)==saved_personal
  # Reopening from the dashboard restores the correct active route.
  p.reload(wait_until='domcontentloaded')
  card.get_by_role('button',name='Reprendre ma route',exact=True).wait_for()
  press(card.get_by_role('button',name='Reprendre ma route',exact=True))
  assert 'Reprendre' in route.locator('.bq-follow').inner_text()
  hit('Terminer l’étape en cours')
  # Queue writes complete asynchronously after the Web Lock is granted.
  p.wait_for_function("k=>JSON.parse(localStorage[k]).rows[0]?.state===2",arg=key)
  assert data()['rows']==[{'id':'q:43','state':2}]
  assert '1 / 3 étapes cochées' in card.inner_text() and 'Delta' in card.inner_text()
  assert data()['route']==plan_before
  assert card.evaluate('e=>[e,...e.querySelectorAll("button,strong,p,small")].every(x=>x.scrollWidth<=x.clientWidth+1&&x.getBoundingClientRect().right<=innerWidth+1)')
  assert card.locator('button').evaluate('e=>e.getBoundingClientRect().height>=44')
  # Different profile and archived selector never leak its previous route to dashboard.
  if width==375:
   old=data()
   p.once('dialog',lambda d:d.accept())
   with p.expect_navigation(wait_until='domcontentloaded'):
    upload(p,payload(1700002000,110,'43,Gamma,0','Other'))
   assert 'Aucune route préparée' in card.inner_text() and 'Gamma' not in card.inner_text()
   press(card.get_by_role('button',name='Préparer ma route'))
   p.locator('#bq-person').select_option(value=key)
   assert route.locator('article').count()==3
   assert 'Aucune route préparée' in card.inner_text()
   press(card.get_by_role('button',name='Préparer ma route'))
   assert route.locator('article').count()==0
   assert old==data()
  assert not errors,errors
  print(width,'reprise et démarrage direct OK')
  c.close()
