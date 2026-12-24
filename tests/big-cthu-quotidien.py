import os,json,time
from pathlib import Path
from datetime import datetime,timezone
from urllib.parse import urlsplit,unquote
from playwright.sync_api import sync_playwright
ROOT=(Path(__file__).resolve().parents[1]/'public/big-cthu-decouverte').resolve()
OUT=Path(os.environ.get('SCREENSHOT_DIR','/tmp'));URL='http://127.0.0.1:8124/'
KEY='big-cthu-decouverte-v1';SENTINEL='sentinelle-ancienne-app-fictive'
def local(route):
 u=urlsplit(route.request.url);path=(ROOT/unquote(u.path).lstrip('/')).resolve()
 if u.hostname!='127.0.0.1' or (path!=ROOT and ROOT not in path.parents):return route.abort()
 if path.is_dir():path=path/'index.html'
 if not path.is_file() or route.request.resource_type=='media':return route.abort()
 route.fulfill(path=path)
def context(b,w,h):
 c=b.new_context(viewport=dict(width=w,height=h),is_mobile=w<1000,has_touch=w<1000,timezone_id='Europe/Paris',service_workers='block',accept_downloads=True)
 c.route('**/*',local);return c
def item(id,tool,title,date='',done=False):return dict(id=id,tool=tool,title=title,date=date,done=done)
v1=dict(version=1,active=['agenda','courses','maison'],items=[
 item('a','agenda','Bibliothèque aujourd’hui','2026-03-29'),
 item('b','agenda','Rendez-vous demain','2026-03-30'),
 item('c','maison','Ranger le balcon','2026-03-28'),
 item('d','courses','Pommes'),item('x','courses','Déjà rangé','',True)])
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox','--disable-background-networking'])
 for w,h in [(375,812),(844,375),(1280,800)]:
  c=context(b,w,h);p=c.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_default_timeout(10000);p.on('dialog',lambda d:d.accept())
  p.clock.install(time=datetime(2026,3,29,6,0,tzinfo=timezone.utc));p.goto(URL,wait_until='domcontentloaded')
  p.evaluate("localStorage['big-cthu-v2-maison-v1']="+json.dumps(SENTINEL))
  def press(loc):
   loc.tap() if w<1000 else loc.press('Enter')
  start=time.monotonic()
  press(p.locator('#discover'));p.locator('#catalogue').wait_for()
  for id in ['agenda','courses','maison']:p.locator(f'input[value="{id}"]').check()
  press(p.locator('#activate'));p.locator('#cockpit').wait_for()
  assert p.locator('#quick-card').evaluate('e=>e.open')
  assert p.locator('#quick-date').input_value()=='2026-03-29'
  p.locator('#quick-title').fill('Bibliothèque aujourd’hui');press(p.locator('#quick-add'))
  p.locator('[data-bucket="today"]').get_by_text('Bibliothèque aujourd’hui',exact=True).wait_for()
  assert time.monotonic()-start<120
  print(w,'first action seconds',round(time.monotonic()-start,1),flush=True)
  assert p.url.endswith('#cockpit')
  def add(tool,title,date=''):
   p.locator('#quick-tool').select_option(tool)
   p.locator('#quick-title').fill(title)
   if date:p.locator('#quick-date').fill(date)
   press(p.locator('#quick-add'))
  add('agenda','Rendez-vous demain','2026-03-30')
  add('maison','Ranger le balcon','2026-03-28')
  add('courses','Pommes')
  p.locator('#quick-card summary').click();p.reload(wait_until='domcontentloaded')
  assert not p.locator('#quick-card').evaluate('e=>e.open')
  for key,title in [('today','Bibliothèque aujourd’hui'),('late','Ranger le balcon'),('future','Rendez-vous demain'),('courses','Pommes')]:
   assert p.locator(f'[data-bucket="{key}"]').get_by_text(title,exact=True).count()==1
  assert p.locator('#daily-date').inner_text()=='DIMANCHE 29 MARS'
  assert p.locator('#summary').inner_text()=='3 outils actifs · 4 éléments à faire'
  assert p.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
  p.evaluate("window.scrollTo({top:0,behavior:'instant'})")
  now_box=p.locator('[data-bucket="today"]').bounding_box();print(w,'today y',round(now_box['y']),flush=True)
  if h>=800:assert now_box['y']<h-60
  if h<500:
   assert p.locator('#dock').bounding_box()['x']>=w-82
   assert p.get_by_role('button',name='Terminer Bibliothèque aujourd’hui').bounding_box()['y']+44<=h
  p.screenshot(path=str(OUT/f'after-matin-{w}.png'))
  # Complete from cockpit, undo immediately, then finish it again.
  press(p.get_by_role('button',name='Terminer Bibliothèque aujourd’hui'))
  assert p.url.endswith('#cockpit') and p.locator('[data-bucket="today"]').get_by_text('Bibliothèque aujourd’hui',exact=True).count()==0
  press(p.locator('#daily-undo'));p.locator('[data-bucket="today"]').get_by_text('Bibliothèque aujourd’hui',exact=True).wait_for()
  press(p.get_by_role('button',name='Terminer Bibliothèque aujourd’hui'))
  assert p.evaluate("JSON.parse(localStorage['"+KEY+"']).items.find(x=>x.title==='Bibliothèque aujourd’hui').done")
  # HTML-looking titles are rendered as text, no markup or behavior.
  p.locator('#quick-card summary').click()
  malicious='<img src=x onerror=window.bad=true>'
  add('courses',malicious);assert p.locator('[data-bucket="courses"]').get_by_text(malicious,exact=True).count()==1
  assert p.locator('#daily-groups img').count()==0 and p.evaluate('window.bad===undefined')
  # Bounded initial lists with expansion.
  for title in ['Lait','Café','Pain','Riz']:add('courses',title)
  assert p.locator('[data-bucket="courses"] .daily-row').count()==3
  press(p.locator('[data-bucket="courses"] .daily-more'))
  assert p.locator('[data-bucket="courses"] .daily-row').count()==6
  # A pending title is not silently assigned to another tool if its tool is hidden.
  p.locator('#quick-title').fill('Brouillon fictif à conserver')
  # Deactivation removes the tool from navigation, quick selector and daily buckets, but not data.
  press(p.locator('#cockpit a[href="#catalogue"]').first);p.locator('input[value="courses"]').uncheck();press(p.locator('#activate'));p.locator('#cockpit').wait_for()
  assert p.locator('[data-bucket="courses"]').count()==0
  assert p.locator('#quick-tool option[value="courses"]').count()==0
  assert p.locator('#quick-title').input_value()=='Brouillon fictif à conserver'
  assert p.locator('#quick-tool').input_value()=='' and p.locator('#quick-add').is_disabled()
  p.locator('#quick-title').fill('')
  p.locator('#quick-tool').select_option('agenda')
  assert p.locator('#dock a[href="#courses"]').count()==0
  assert p.evaluate("JSON.parse(localStorage['"+KEY+"']).items.filter(x=>x.tool==='courses').length")==6
  press(p.locator('#cockpit a[href="#catalogue"]').first);p.locator('input[value="courses"]').check();press(p.locator('#activate'));p.locator('#cockpit').wait_for()
  assert p.locator('[data-bucket="courses"]').count()==1
  # Old V1 backup imports without migration; exact storage and export shape.
  press(p.locator('#data-link'));p.locator('#data').wait_for()
  oldtext=json.dumps(v1,ensure_ascii=False)
  p.locator('#import-file').set_input_files({'name':'v1.json','mimeType':'application/json','buffer':oldtext.encode()})
  press(p.locator('#restore'));assert 'restaurée' in p.locator('#import-info').inner_text()
  assert p.evaluate("JSON.parse(localStorage['"+KEY+"'])")==v1
  with p.expect_download() as downloaded:press(p.locator('#export'))
  assert json.loads(downloaded.value.path().read_text())==v1
  p.locator('#import-file').set_input_files({'name':'invalid.json','mimeType':'application/json','buffer':b'{"version":1,"active":["agenda"],"items":[{"x":true}]}'})
  p.locator('#import-info').get_by_text('Fichier refusé',exact=False).wait_for();assert p.locator('#restore').is_disabled()
  assert p.evaluate("JSON.parse(localStorage['"+KEY+"'])")==v1
  assert p.evaluate("localStorage['big-cthu-v2-maison-v1']")==SENTINEL
  assert not errors,errors
  c.close()
 # Explicitly exercise rollover while cockpit remains open across Paris DST.
 c=context(b,375,812);p=c.new_page();p.clock.install(time=datetime(2026,3,29,21,59,tzinfo=timezone.utc));p.goto(URL,wait_until='domcontentloaded')
 p.evaluate("(state)=>localStorage['"+KEY+"']=JSON.stringify(state)",v1);p.reload(wait_until='domcontentloaded')
 assert p.locator('[data-bucket="today"]').get_by_text('Bibliothèque aujourd’hui',exact=True).count()==1
 p.clock.fast_forward(120000)
 assert p.locator('#daily-date').inner_text()=='LUNDI 30 MARS'
 assert p.locator('[data-bucket="today"]').get_by_text('Rendez-vous demain',exact=True).count()==1
 assert p.locator('[data-bucket="history"]').get_by_text('Bibliothèque aujourd’hui',exact=True).count()==1
 assert p.locator('[data-bucket="late"]').get_by_text('Bibliothèque aujourd’hui',exact=True).count()==0
 assert p.evaluate("JSON.parse(localStorage['"+KEY+"'])")==v1
 c.close();print('DST rollover OK',flush=True)
 # Two tabs: external same-space change blocks writes instead of overwriting.
 c=context(b,1280,800);p=c.new_page();p.goto(URL);p.evaluate("(s)=>localStorage['"+KEY+"']=JSON.stringify(s)",v1);p.reload()
 other=c.new_page();other.goto(URL);changed={**v1,'items':v1['items']+[item('extra','courses','Nouvelle ligne fictive')]}
 other.evaluate("(s)=>localStorage['"+KEY+"']=JSON.stringify(s)",changed)
 p.wait_for_function("document.querySelector('#quick-add').disabled")
 assert p.get_by_role('button',name='Terminer Pommes').is_disabled()
 assert p.evaluate("JSON.parse(localStorage['"+KEY+"'])")==changed
 c.close();b.close();print('Concurrence onglet OK',flush=True)
