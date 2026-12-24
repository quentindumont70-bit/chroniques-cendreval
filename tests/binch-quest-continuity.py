import os
from pathlib import Path
from urllib.parse import urlsplit,unquote
from playwright.sync_api import sync_playwright
root=(Path(__file__).resolve().parents[1]/'public').resolve()
baseline=os.getenv('BASELINE')=='1'
def local(route):
 url=urlsplit(route.request.url); path=(root/unquote(url.path).lstrip('/')).resolve()
 if url.hostname!='127.0.0.1' or root not in path.parents:return route.abort()
 if path.is_dir():path=path/'index.html'
 if not path.is_file() or route.request.resource_type in ('media','image'):return route.abort()
 route.fulfill(path=path)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox','--disable-background-networking'])
 for w,h in [(375,812),(844,375),(1280,820)]:
  c=b.new_context(viewport=dict(width=w,height=h),has_touch=w<1000,is_mobile=w<1000,service_workers='block');c.route('**/*',local)
  p=c.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_default_timeout(12000)
  p.goto('http://127.0.0.1:8120/binch/',wait_until='domcontentloaded')
  p.evaluate("""()=>{localStorage['grimoire.hub.v3']=JSON.stringify({onboarded:true,data:{pseudo:'Demo',level:'12'},race:'Humain',classe:'Mage'})}""")
  entry='GF6|C:Demo,Test,12,MAGE,Human,Alliance,Zone,0,1700002000,90,200,0|P:|Q:42|L:41,Alpha,0;42,Beta,1;43,Gamma,1;44,Delta,0|LS:GetQuestLogTitle|I:|E:|AH:Test,Alliance,0,0|A:'
  with p.expect_navigation(wait_until='domcontentloaded'):
   p.locator('#grimoire-bridge-file').set_input_files({'name':'GrimoireSync.lua','mimeType':'text/plain','buffer':('GrimoireSyncDB = { ["payload"] = "'+entry+'" }').encode()})
  key=p.evaluate("""()=>{const k='binch.queue.v1.'+JSON.stringify(['demo','test','Humain','Mage']);localStorage[k]=JSON.stringify({version:1,rows:[{id:'q:41',state:1}],route:{budget:30,steps:[{id:'q:41',minutes:5,zone:'elwynn'},{id:'q:43',minutes:5,zone:'elwynn'},{id:'q:44',minutes:5,zone:'elwynn'}]}});return k}""")
  p.reload(wait_until='domcontentloaded')
  def hit(loc):loc.tap() if w<1000 else loc.click()
  def shot(name,loc): 
   if os.getenv('SHOT_DIR'):loc.screenshot(path=str(Path(os.environ['SHOT_DIR'])/(name+'-'+str(w)+'.png')))
  def data():return p.evaluate("k=>JSON.stringify([localStorage[k],localStorage['grimoire.bridge.last'],localStorage['grimoire.hub.v3']])",key)
  snap=data();hit(p.locator('#binch-play-route-open'));route=p.locator('#bq-route')
  route.locator('.bq-follow').wait_for()
  if baseline:
   print(w,'route controls',route.locator('.bq-follow button').all_inner_texts(),'next y',route.locator('.bq-follow').bounding_box()['y'])
   shot('before-route',route.locator('.bq-follow'))
   hit(route.locator('.bq-turnins-link'));panel=p.locator('#bq-turn-ins')
   panel.locator('[data-remise="q:43"]').wait_for()
   print(w,'remises actions',panel.locator('[data-remise="q:43"] button').all_inner_texts())
   shot('before-remise',panel.locator('[data-remise="q:43"]'))
  else:
   follow=route.locator('.bq-follow')
   p.wait_for_function("""()=>{const r=document.querySelector('.bq-follow').getBoundingClientRect();return r.top>=-1&&r.top<innerHeight}""")
   shot('after-route',follow)
   hit(follow.get_by_role('button',name='Voir cette quête dans le journal'))
   row=p.locator('#binch-journal-entry-41');row.wait_for()
   assert row.locator('strong').inner_text()=='Alpha'
   assert row.locator('#binch-command-quest-back').is_visible()
   p.wait_for_function("""()=>{const r=document.querySelector('#binch-journal-entry-41').getBoundingClientRect();return r.top>=-1&&r.top<innerHeight}""")
   shot('after-journal',row)
   assert data()==snap
   hit(row.locator('#binch-command-quest-back'));card=route.locator('[data-route-item="q:41"]');card.wait_for()
   p.wait_for_function("""()=>{const r=document.querySelector('[data-route-item="q:41"]').getBoundingClientRect();return r.top>=-1&&r.top<innerHeight}""")
   assert route.evaluate('e=>e.open') and data()==snap
   hit(route.locator('.bq-turnins-link'));panel=p.locator('#bq-turn-ins')
   remise=panel.locator('[data-remise="q:43"]');remise.wait_for()
   hit(remise.get_by_role('button',name='Voir cette quête dans le journal'));row=p.locator('#binch-journal-entry-43');row.wait_for()
   assert 'Prête à rendre au relevé' in row.inner_text()
   hit(row.locator('#binch-command-quest-back'));remise.wait_for()
   p.wait_for_function("""()=>{const r=document.querySelector('[data-remise="q:43"]').getBoundingClientRect();return r.top>=-1&&r.top<innerHeight}""")
   assert data()==snap
   # Direct call with a different realm never navigates.
   p.evaluate("""()=>document.dispatchEvent(new CustomEvent('binch:journal-quest',{detail:{id:'q:43',source:'remises',identity:['demo','other','Humain','Mage']}}))""")
   assert p.locator('#page-hub').evaluate("e=>e.classList.contains('active')")
   hit(remise.get_by_role('button',name='Voir cette quête dans le journal'));row.wait_for()
   p.evaluate("""()=>{const d=JSON.parse(localStorage['grimoire.hub.v3']);d.data.realm='Other';localStorage['grimoire.hub.v3']=JSON.stringify(d);document.dispatchEvent(new Event('binch:profile-updated'))}""")
   assert p.locator('#binch-command-quest-back').is_hidden()
   assert p.locator('#binch-command-quest-list .binch-command-quest-entry').count()==0
   p.evaluate("""()=>{const d=JSON.parse(localStorage['grimoire.hub.v3']);d.data.realm='Test';localStorage['grimoire.hub.v3']=JSON.stringify(d);document.dispatchEvent(new Event('binch:profile-updated'))}""")
   # No changes to queue or imported journal. The profile was deliberately switched for the guard check.
   snap=data()
   print(w,'exact journal + route/remise return, current realm guard OK')
  assert data()==snap
  assert not errors,errors
  c.close()
 b.close()
