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

with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for width in [375,1280]:
  c=b.new_context(viewport=dict(width=width,height=820),has_touch=width<500,is_mobile=width<500)
  c.route('**/*',local)
  p=c.new_page()
  p.set_default_timeout(30000)
  errors=[]
  p.on('pageerror',lambda e: errors.append(e.stack))
  p.goto('http://127.0.0.1:8111/binch/',wait_until='domcontentloaded')
  p.evaluate("""() => {
   localStorage.setItem('grimoire.hub.v3',JSON.stringify({onboarded:true,data:{pseudo:'TestA',level:'9'},race:'Humain',classe:'Mage'}))
   localStorage.setItem('grimoire.bridge.last',JSON.stringify({name:'TestA',realm:'TestRealm',questLogAPI:'GetQuestLogTitle',questLog:[{id:999999,title:'Test <x>',complete:true}]}))
   localStorage.setItem('binch.custom.objectives.v1.testa.Humain.Mage',JSON.stringify([{id:'fake-1',level:2,type:'Autre',priority:'Normal',title:'Test personnel'}]))
  }""")
  p.reload(wait_until='domcontentloaded')
  p.locator("#binch-queue").wait_for()
  q=p.locator('#binch-queue')
  p.locator('.binch-exp-quick-actions button').first.click()
  add=q.get_by_role('button',name='Ajouter',exact=True)
  add.tap() if width < 500 else add.click()
  q.locator('li').wait_for()
  add.tap() if width < 500 else add.click()
  q.locator('li').nth(1).wait_for()
  q.locator('[data-move=up]').last.press('Enter')
  p.wait_for_function("document.querySelector('#binch-queue li strong').textContent.includes('Test personnel')")
  q.locator('li select').first.select_option(label='En cours')
  q.locator('li[data-state="1"]').wait_for()
  assert q.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
  p.reload(wait_until='domcontentloaded')
  q.locator(':scope > summary').click()
  q.locator('li[data-state="1"]').wait_for()
  c.set_offline(True)
  q.locator('li select').first.select_option(label='Fait')
  q.locator('li[data-state="2"]').wait_for()
  assert not p.evaluate("JSON.parse(localStorage['binch.custom.objectives.v1.testa.Humain.Mage'])[0].done || false")
  assert not q.locator('x').count()
  assert not errors, errors
  print(width,'OK')
  c.close()
