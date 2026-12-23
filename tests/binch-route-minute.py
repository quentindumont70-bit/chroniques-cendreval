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
 errors=[]
 for width,height in [(375,812),(844,375),(1280,820)]:
  c=b.new_context(viewport=dict(width=width,height=height),has_touch=width<1000,is_mobile=width<1000,service_workers='block')
  c.route('**/*',local)
  p=c.new_page()
  p.set_default_timeout(30000)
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
  route=p.locator('#bq-route')
  def press(loc):
   loc.tap() if width<1000 else loc.press('Enter')
  def hit(label):
   press(route.get_by_role('button',name=label,exact=True))
  press(p.locator('.binch-exp-quick-actions button').first)
  press(route.locator('summary'))
  p.wait_for_function("document.querySelector('#bq-route').open")
  assert 'Capture ancienne' in route.inner_text(),route.inner_text()
  assert 'Alpha' not in route.inner_text()
  if width==375:
   # A damaged/future local snapshot must not become an observed quest source.
   p.evaluate("""() => {
    const value=JSON.parse(localStorage['grimoire.bridge.last']);
    value.capturedAt='2099-01-01T10:00:00Z';
    localStorage['grimoire.bridge.last']=JSON.stringify(value);
    document.dispatchEvent(new Event('grimoire:sync'));
   }""")
   assert 'Journal non daté' in route.inner_text() and 'Position non confirmée' in route.inner_text()
   assert route.get_by_role('combobox',name='Étape à prévoir').locator('option').count()==1
   assert route.get_by_role('combobox',name='Étape à prévoir').input_value()=='p:fake'
   assert p.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('binch.queue.')).length")==0
   p.evaluate("value=>{localStorage['grimoire.bridge.last']=value;document.dispatchEvent(new Event('grimoire:sync'))}",saved)
  hit('15 min')
  hit('Compléter')
  cards=route.locator('article')
  cards.nth(2).wait_for()
  assert 'Zone inconnue' in route.inner_text() and 'Elwynn' in route.inner_text()
  assert route.evaluate('e=>[e,...e.querySelectorAll("article,div")].every(x=>x.scrollWidth<=x.clientWidth+1)&&e.getBoundingClientRect().right<=innerWidth')
  cards.first.locator('select').first.select_option('elwynn')
  cards.first.locator('select').last.select_option('10')
  route.get_by_text('En réserve · Hors budget',exact=True).wait_for()
  hit('Regrouper par zone')
  cards.nth(1).get_by_text('Test personnel',exact=False).wait_for()
  assert 'Test personnel' in cards.nth(1).inner_text()
  hit('Monter · Perso · Test personnel')
  cards.first.get_by_text('Test personnel',exact=False).wait_for()
  assert 'Test personnel' in cards.first.inner_text()
  key=p.evaluate("Object.keys(localStorage).find(k=>k.startsWith('binch.queue.'))")
  def data():
   return p.evaluate("k=>JSON.parse(localStorage[k])",key)
  assert data()['rows']==[]
  if width==375:
   p.reload(wait_until='domcontentloaded')
   press(p.locator('#binch-queue > summary'))
   press(route.locator('summary'))
   assert data()['route']['budget']==15 and 'Test personnel' in cards.first.inner_text()
  hit('Vers la file · 2 ajout(s)')
  p.locator('#binch-queue li').nth(1).wait_for()
  assert [r['id'] for r in data()['rows']]==['p:fake','q:43'],data()
  press(route.locator('summary'))
  assert route.locator('.bq-transfer').is_disabled()
  hit('60 min')
  route.get_by_role('button',name='Vers la file · 1 ajout(s)').wait_for()
  hit('Vers la file · 1 ajout(s)')
  p.locator('#binch-queue li').nth(2).wait_for()
  assert len(data()['rows'])==3 and p.evaluate(last)==saved
  press(route.locator('summary'))
  follow=route.locator('.bq-follow')
  assert '0 / 3' in follow.inner_text()
  plan_before=data()['route']
  hit('Commencer l’étape suivante')
  follow.get_by_text('Reprendre',exact=True).wait_for()
  assert data()['rows'][0]['state']==1 and data()['route']==plan_before
  hit('Terminer l’étape en cours')
  follow.get_by_text('1 / 3 étape(s) cochée(s) localement',exact=True).wait_for()
  assert data()['rows'][0]['state']==2 and p.evaluate(last)==saved
  assert cards.first.locator('button[aria-label^="Remettre à faire"]').count()==1
  assert route.evaluate('e=>[e,...e.querySelectorAll("article,div,section")].every(x=>x.scrollWidth<=x.clientWidth+1)&&e.getBoundingClientRect().right<=innerWidth')
  if width==375:
   p.reload(wait_until='domcontentloaded')
   press(p.locator('#binch-queue > summary'))
   press(route.locator('summary'))
   follow.get_by_text('1 / 3 étape(s) cochée(s) localement',exact=True).wait_for()
  press(cards.first.get_by_role('button',name='Remettre à faire · Perso · Test personnel',exact=True))
  follow.get_by_text('0 / 3 étape(s) cochée(s) localement',exact=True).wait_for()
  hit('Commencer l’étape suivante')
  follow.get_by_text('Reprendre',exact=True).wait_for()
  assert data()['rows'][0]['state']==1 and data()['route']==plan_before
  assert p.evaluate(last)==saved
  if width==375:
   before=data()
   p.once('dialog',lambda d:d.accept())
   with p.expect_navigation(wait_until='domcontentloaded'):
    upload(p,payload(1700002000,110,'43,Gamma,0','Other'))
   press(p.locator('#binch-queue > summary'))
   press(route.locator('summary'))
   assert cards.count()==0 and '30 min' in route.inner_text()
   p.locator('#bq-person').select_option(value=key)
   assert cards.count()==3 and data()==before
   upload(p,payload(1700000000,30,'41,Alpha,0'))
   p.wait_for_function("document.querySelector('#grimoire-bridge-status').textContent.includes('Import impossible')")
   assert before==data()
  assert not errors,errors
  print(width,'OK')
  c.close()
