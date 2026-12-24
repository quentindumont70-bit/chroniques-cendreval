"""Actual cockpit and backup with fictional local data; block all external traffic/media."""
import os,json,time
from pathlib import Path
from urllib.parse import urlsplit,unquote
from playwright.sync_api import sync_playwright
ROOT=Path(os.environ.get('BASELINE_ROOT',str(Path(__file__).resolve().parents[1]/'big-cthu-beta'))).resolve()
OUT=Path(os.environ.get('SHOT_DIR','/tmp'))
URL='http://127.0.0.1:8127/big-cthu-beta/index.html'
V='big-cthu-cockpit-view-v1';F='big-cthu-v2-favorites-v1';T='big-cthu-v2-demo-tasks';A='big-cthu-v2-agenda-v1';P='big-cthu-v2-demo-profile'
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
  def raw(k,page=p):return page.evaluate('k=>localStorage.getItem(k)',k)
  def write(k,v,page=p):return page.evaluate('([k,v])=>localStorage.setItem(k,JSON.stringify(v))',[k,v])
  def private_visible():return p.locator('a[href*="chatgpt.site"]:visible,a[href*="tournee-complete.html"]:visible,a[href*="idel-echeances.html"]:visible').count()
  old_links=private_visible()
  assert old_links>=4 and read(V) is None and read(F) is None
  p.screenshot(path=str(OUT/f'local-before-{w}.png'))
  if os.getenv('BASELINE')=='1':
   print(w,'liens privés/pro visibles',old_links,'premier accès',p.locator('.cthu-start-links a').first.inner_text(),flush=True);c.close();continue
  start=time.monotonic();p.locator('#cockpitViewLocal').click();assert read(V)=='local' and read(F) is None
  assert p.locator('#cockpitLocalWelcome').is_visible() and private_visible()==0 and p.locator('#profile').is_hidden()
  assert p.locator('#favoriteLinks a').all_inner_texts()==['Agenda','Budget']
  assert p.locator('[data-cthu-collectes]').is_hidden()
  p.screenshot(path=str(OUT/f'local-after-{w}.png'))
  assert p.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
  # First action on the actual cockpit. Persist it, not just a demonstration.
  p.locator('#cockpitLocalWelcome a[href="#priorities"]').click()
  p.locator('#newtask').fill('Appeler bibliothèque fictive');p.locator('#prioritySave').click()
  assert len(read(T))==1 and read(T)[0]['text']=='Appeler bibliothèque fictive'
  print(w,'premier geste (3 actions) secondes scriptées',round(time.monotonic()-start,2),flush=True)
  p.reload(wait_until='domcontentloaded');assert read(V)=='local' and private_visible()==0 and p.locator('#cockpitLocalWelcome').is_visible()
  p.locator('#cockpitLocalWelcome a[href="./agenda.html"]').click();p.wait_for_url('**/agenda.html')
  p.locator('#title').fill('Bibliothèque fictive');p.locator('#date').fill('2026-12-29');p.locator('#form button[type="submit"]').click()
  event=read(A);assert len(event)==1
  p.goto(URL,wait_until='domcontentloaded')
  # User can discover a local tool even if not selected. No private result on a search for a specialty.
  p.locator('#tentacleSearch').fill('topaze');p.locator('#tiles').wait_for();assert p.locator('#tiles .tile').count()==0
  p.locator('#tentacleReset').click();p.locator('#cthuCatalogToggle').click()
  assert p.locator('#tiles .tile').count()>=10 and private_visible()==0
  p.locator('#tentacleSearch').fill('agenda');p.locator('#tiles .tile').filter(has_text='Agenda').click();p.wait_for_url('**/agenda.html');assert read(A)==event
  p.goto(URL,wait_until='domcontentloaded')
  # Existing selected pro links and prior "profile" preserved, as well as manual calendar.
  legacy=['tourfull','agenda','academy','budget'];write(F,legacy);p.evaluate('k=>localStorage.setItem(k,"steph")',P);p.reload()
  assert p.locator('#favoriteLinks a').all_inner_texts()==['Agenda','Budget'];assert read(F)==legacy
  p.locator('#favoriteSettings > summary').click();p.locator('[data-favorite="maison"] input').check();p.locator('[data-favorite="agenda"] input').uncheck()
  p.locator('#favoriteGuideTabs button').filter(has_text='Outils spécialisés').click();assert p.locator('[data-favorite="tour"]').count()==0
  p.locator('#favoriteGuideSave').click();saved=read(F);assert saved==['tour','academy','budget','maison'] and raw(P)=='steph'
  p.locator('#cockpitViewFull').click();assert read(V)=='full' and read(F)==saved and read(A)==event
  assert p.locator('#favoriteLinks a').all_inner_texts()==['Tournée (chiffrée)','Bobinch Academy','Budget','Maison'] and private_visible()>=old_links
  assert p.locator('#profile').inner_text()=='👤 Steph'
  p.locator('#cockpitViewLocal').click();assert read(F)==saved
  # Multi-tab changes to view, without overwriting pins.
  q=c.new_page();q.goto(URL,wait_until='domcontentloaded');q.locator('#cockpitViewFull').click()
  p.wait_for_function('document.body.dataset.cockpitView==="full"');assert read(F)==saved and read(A)==event
  p.locator('#cockpitViewLocal').click();q.wait_for_function('document.body.dataset.cockpitView==="local"');q.close()
  # Real backup export/import; old versions with missing field preserve current preference.
  p.locator('#cockpitLocalWelcome a[href="./sauvegardes.html"]').click();p.wait_for_url('**/sauvegardes.html')
  with p.expect_download() as downloaded:p.locator('#export').click()
  file=downloaded.value.path();payload=json.loads(file.read_text());assert payload['cockpitView']=='local' and payload['favorites']==saved
  p.locator('#restoreOptions > summary').click();write(V,'full');old=dict(payload);old.pop('cockpitView');p.locator('#file').set_input_files(dict(name='ancien.json',mimeType='application/json',buffer=json.dumps(old).encode()));p.wait_for_function('document.querySelector("#preview").textContent.includes("Fichier valide")');p.locator('#consent').check();p.locator('#restore').click();assert 'Restauration réussie' in p.locator('#preview').inner_text();assert read(V)=='full'
  p.locator('#file').set_input_files(file);p.wait_for_function('document.querySelector("#preview").textContent.includes("Fichier valide")');p.locator('#consent').check();p.locator('#restore').click();assert read(V)=='local' and read(F)==saved and read(A)==event and len(read(T))==1
  invalid=dict(payload,cockpitView='impossible');p.locator('#file').set_input_files(dict(name='invalide.json',mimeType='application/json',buffer=json.dumps(invalid).encode()));assert p.locator('#restore').is_disabled() and read(V)=='local'
  p.goto(URL,wait_until='domcontentloaded');assert private_visible()==0
  p.evaluate('k=>localStorage.setItem(k,"invalid")',V);p.reload();assert p.locator('#cockpitViewLocal').is_disabled() and raw(V)=='invalid'
  assert not errors,errors
  print(w,'local/complet, choix conservés, recherche, agenda et priorité réels, reload, autre onglet et sauvegarde OK',flush=True);c.close()
 b.close()
