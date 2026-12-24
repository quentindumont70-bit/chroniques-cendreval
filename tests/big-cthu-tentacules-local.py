"""Activate cockpit tentacle families on three viewport sizes, with synthetic local data only."""
import os,json,time
from pathlib import Path
from urllib.parse import urlsplit,unquote
from playwright.sync_api import sync_playwright
ROOT=Path(os.environ.get('BASELINE_ROOT',str(Path(__file__).resolve().parents[1]/'big-cthu-beta'))).resolve()
OUT=Path(os.environ.get('SHOT_DIR','/tmp'))
URL='http://127.0.0.1:8127/big-cthu-beta/index.html'
V='big-cthu-cockpit-view-v1';F='big-cthu-v2-favorites-v1';K='big-cthu-cockpit-active-v1';A='big-cthu-v2-agenda-v1';T='big-cthu-v2-demo-tasks'
def serve(route):
 u=urlsplit(route.request.url)
 if u.hostname!='127.0.0.1' or not u.path.startswith('/big-cthu-beta/'):return route.abort()
 file=(ROOT/unquote(u.path[len('/big-cthu-beta/'):])).resolve()
 if ROOT not in file.parents or not file.is_file() or file.suffix.lower() in ['.mp3','.wav','.ogg','.mp4','.flac','.m4a','.opus'] or route.request.resource_type=='media':return route.abort()
 route.fulfill(path=file)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox','--disable-background-networking'])
 for w,h in [(375,812),(844,375),(1280,800)]:
  c=b.new_context(viewport=dict(width=w,height=h),is_mobile=w<1000,has_touch=w<1000,service_workers='block',locale='fr-FR',accept_downloads=True);c.route('**/*',serve)
  p=c.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_default_timeout(12000);p.goto(URL,wait_until='domcontentloaded')
  p.locator('#favoriteLinks a').first.wait_for()
  def read(k,page=p):return page.evaluate('k=>JSON.parse(localStorage.getItem(k))',k)
  def write(k,v,page=p):page.evaluate('([k,v])=>localStorage.setItem(k,JSON.stringify(v))',[k,v])
  def active(page=p):return page.locator('#localTentaclesCards a').evaluate_all('xs=>xs.map(x=>x.dataset.tentacle)')
  def choice(id,page=p):return page.locator('[data-family="'+id+'"] input')
  def configure(page=p):page.locator('#localTentaclesConfigure').click();page.locator('#localTentaclesChoices input').first.wait_for()
  def save(page=p):page.locator('#localTentaclesSave').click()
  def visible_private():return p.locator('a[href*="chatgpt.site"]:visible,a[href*="tournee-complete.html"]:visible,a[href*="idel-echeances.html"]:visible').count()
  p.locator('#cockpitViewLocal').click();assert read(V)=='local' and visible_private()==0
  if os.getenv('BASELINE')=='1':
   print(w,'base : sélecteur de familles',p.locator('#localTentaclesConfigure').count(),'épingles',p.locator('#favoriteLinks a').all_inner_texts(),flush=True);c.close();continue
  assert active()==['agenda','budget'] and read(K) is None and read(F) is None
  p.locator('#localTentacles').scroll_into_view_if_needed();p.screenshot(path=str(OUT/f'tentacles-first-{w}.png'))
  # Existing module: real local event, then remove this family from the accueil without loss.
  p.locator('#localTentaclesCards [data-tentacle="agenda"]').click();p.wait_for_url('**/agenda.html');p.locator('#title').fill('Lecture fictive');p.locator('#date').fill('2026-12-29');p.locator('#form button[type="submit"]').click();event=read(A);assert len(event)==1
  p.goto(URL,wait_until='domcontentloaded');configure();choice('agenda').uncheck();choice('budget').uncheck();choice('nutrition').check();choice('maison').check()
  p.locator('#localTentaclesForm').scroll_into_view_if_needed();p.screenshot(path=str(OUT/f'tentacles-chooser-{w}.png'))
  assert read(K) is None;save();assert read(K)==['nutrition','maison'] and active()==['nutrition','maison'] and read(A)==event and read(F) is None
  assert p.locator('#favoriteLinks a').count()==0 and p.locator('#cockpitLocalWelcome a[href="./agenda.html"]').is_hidden()
  p.locator('#localTentaclesCards [data-tentacle="nutrition"]').click();p.wait_for_url('**/kitchen.html')
  p.locator('#name').fill('Pommes fictives');p.locator('#group').select_option('La Vie Claire · frais');p.locator('#add button').click()
  shop=read('big-cthu-kitchen-shopping-v1');assert len(shop)==1 and shop[0]['name']=='Pommes fictives'
  p.goto(URL,wait_until='domcontentloaded');assert active()==['nutrition','maison']
  # Explicit discovery: non-active still visible by search and opens the real module.
  p.locator('.local-tentacles-catalog').click();assert p.locator('#tiles').is_visible()
  p.locator('#tentacleSearch').fill('agenda');item=p.locator('#tiles .tile').filter(has_text='Agenda');assert 'Non active' in item.inner_text();item.click();p.wait_for_url('**/agenda.html');assert read(A)==event
  p.goto(URL,wait_until='domcontentloaded');assert visible_private()==0
  # Restore an existing professional and Agenda pin, but activation does not erase it.
  legacy=['tourfull','agenda','academy','budget'];write(F,legacy);p.reload();assert read(F)==legacy and p.locator('#favoriteLinks a').count()==0
  configure();choice('agenda').check();save();assert active()==['nutrition','maison','agenda'] and p.locator('#favoriteLinks a').all_inner_texts()==['Agenda'] and read(F)==legacy
  p.locator('#cockpitViewFull').click();assert p.locator('#localTentacles').is_hidden() and p.locator('#favoriteLinks a').all_inner_texts()==['Tournée (chiffrée)','Agenda','Bobinch Academy','Budget'] and read(F)==legacy
  p.locator('#cockpitViewLocal').click();assert active()==['nutrition','maison','agenda'] and read(F)==legacy
  # Concurrent edits: do not overwrite another tab's explicit settings.
  q=c.new_page();q.goto(URL,wait_until='domcontentloaded');configure();choice('budget').check();configure(q);choice('sport',q).check();save(q)
  p.wait_for_function('document.querySelector("#localTentaclesSave").disabled');assert 'autre écran' in p.locator('#localTentaclesFeedback').inner_text() and read(K)==['nutrition','maison','agenda','sport']
  p.locator('#localTentaclesRefresh').click();assert choice('sport').is_checked();choice('budget').check();save();assert active()==['nutrition','maison','agenda','sport','budget'];q.close()
  # Deactivate all. Universal productivity and backup remain accessible.
  configure()
  for id in active():choice(id).uncheck()
  save();assert read(K)==[] and p.locator('#localTentaclesEmpty').is_visible() and p.locator('#cockpitLocalWelcome a[href="#priorities"]').is_visible()
  p.reload();assert active()==[] and read(K)==[] and read(A)==event and read('big-cthu-kitchen-shopping-v1')==shop
  p.locator('#cockpitLocalWelcome a[href="#priorities"]').click();p.locator('#newtask').fill('Tâche fictive');p.locator('#prioritySave').click();assert len(read(T))==1
  # Export and older import leave the choice intact; new export restores explicit empty.
  p.locator('#cockpitLocalWelcome a[href="./sauvegardes.html"]').click();p.wait_for_url('**/sauvegardes.html')
  with p.expect_download() as downloaded:p.locator('#export').click()
  file=downloaded.value.path();payload=json.loads(file.read_text());assert payload['cockpitTentacles']==[] and payload['favorites']==legacy
  p.locator('#restoreOptions > summary').click();write(K,['sport']);old=dict(payload);old.pop('cockpitTentacles')
  p.locator('#file').set_input_files(dict(name='ancien.json',mimeType='application/json',buffer=json.dumps(old).encode()));p.wait_for_function('document.querySelector("#preview").textContent.includes("Fichier valide")');p.locator('#consent').check();p.locator('#restore').click();assert read(K)==['sport']
  p.locator('#file').set_input_files(file);p.wait_for_function('document.querySelector("#preview").textContent.includes("Fichier valide")');p.locator('#consent').check();p.locator('#restore').click();assert read(K)==[] and read(F)==legacy and read(A)==event
  invalid=dict(payload,cockpitTentacles=['sport','sport']);p.locator('#file').set_input_files(dict(name='invalide.json',mimeType='application/json',buffer=json.dumps(invalid).encode()));p.wait_for_function('document.querySelector("#preview").textContent.includes("invalides")');assert p.locator('#restore').is_disabled()
  p.goto(URL,wait_until='domcontentloaded');p.evaluate('k=>localStorage.setItem(k,"invalid")',K);p.reload();assert p.locator('#localTentaclesConfigure').is_disabled() and p.evaluate('k=>localStorage.getItem(k)',K)=='invalid';assert visible_private()==0 and not errors,errors
  print(w,'initialisation, activation, panier/agenda fictifs, catalogue, retour, conflit, zéro actif et sauvegarde OK',flush=True);c.close()
 b.close()
