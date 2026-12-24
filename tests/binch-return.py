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
  p.set_default_timeout(45000)
  p.goto('http://127.0.0.1:8111/binch/',wait_until='domcontentloaded')
  p.evaluate("""() => {
   localStorage['grimoire.hub.v3']=JSON.stringify({onboarded:true,data:{pseudo:'Demo',level:'12'},race:'Humain',classe:'Mage'})
   localStorage['binch.custom.objectives.v1.demo.Humain.Mage']=JSON.stringify([{id:'fake',level:2,type:'Autre',priority:'Normal',title:'Test personnel',done:false}])
  }""")
  before=payload(1700001000,30,'41,Alpha,0;42,Beta,0;43,Gamma,0;44,Delta,0')
  after=payload(1700002000,90,'41,Alpha,1;44,Delta,0;45,Bravo,0').replace('|Q:','|Q:42;45')
  with p.expect_navigation(wait_until='domcontentloaded'):
   upload(p,before)
  key=p.evaluate("""() => {
   const k='binch.queue.v1.'+JSON.stringify(['demo','test','Humain','Mage'])
   const rows=['q:41','q:42','q:43','q:44','p:fake','q:45'].map((id,i)=>({id,state:i===1?1:i===3?2:0}))
   localStorage[k]=JSON.stringify({version:1,rows,route:{budget:30,steps:rows.map(({id})=>({id,minutes:5,zone:''}))}})
   return k
  }""")
  def data():
   return p.evaluate("k=>JSON.parse(localStorage[k])",key)
  def press(loc):
   loc.tap() if width<1000 else loc.press('Enter')
  initial=data()
  with p.expect_navigation(wait_until='domcontentloaded'):
   upload(p,after)
  source="JSON.stringify([localStorage['grimoire.bridge.last'],localStorage['binch.custom.objectives.v1.demo.Humain.Mage']])"
  saved=p.evaluate(source)
  press(p.locator('#binch-play-return'))
  panel=p.locator('#bq-return')
  check=panel.locator('[data-decision="q:42"]')
  check.wait_for()
  content=panel.inner_text()
  assert all(t in content for t in ['Capture ancienne','+60 XP','Beta','signalée validée','Plus au journal · issue inconnue','Devenue prête','Objectif personnel ouvert','encore dans le journal']),content
  assert 'rendue' not in content and initial==data()
  assert panel.evaluate('e=>[e,...e.querySelectorAll("button,article")].every(x=>x.scrollWidth<=x.clientWidth+1&&x.getBoundingClientRect().right<=innerWidth+1)')
  press(panel.get_by_role('button',name='Écarts',exact=True))
  assert panel.locator('article').count()==3
  press(check)
  undo=panel.get_by_role('button',name='Annuler ma dernière décision')
  undo.wait_for()
  assert data()['rows'][1]['state']==2 and data()['route']==initial['route']
  if width==375:
   p.reload(wait_until='domcontentloaded')
   press(p.locator('#binch-play-return'))
   undo.wait_for()
   upload(p,before)
   p.wait_for_function("document.querySelector('#grimoire-bridge-status').textContent.includes('Import impossible')")
   assert saved==p.evaluate(source)
  press(undo)
  undo.wait_for(state='hidden')
  assert initial['rows']==data()['rows'] and p.evaluate(source)==saved
  press(panel.locator('.bq-jump'))
  assert p.locator('#bq-route').evaluate('e=>e.open')
  assert 'Test personnel' in p.locator('.bq-follow').inner_text()
  assert initial['rows']==data()['rows'] and initial['route']==data()['route']
  assert not errors,errors
  print(width,'OK')
  c.close()
