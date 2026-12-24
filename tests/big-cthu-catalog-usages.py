"""Parcours découverte réel : profil vierge et données fictives, sans réseau ni médias."""
import os,json
from pathlib import Path
from urllib.parse import urlsplit,unquote
from playwright.sync_api import sync_playwright
ROOT=Path(os.environ.get('BASELINE_ROOT',str(Path(__file__).resolve().parents[1]/'big-cthu-beta'))).resolve()
OUT=Path(os.environ.get('SHOT_DIR','/tmp'))
URL='http://127.0.0.1:8127/big-cthu-beta/index.html';BASELINE=os.getenv('BASELINE')=='1'
F='big-cthu-v2-favorites-v1';K='big-cthu-cockpit-active-v1';A='big-cthu-v2-agenda-v1';SHOP='big-cthu-kitchen-shopping-v1'
def serve(route):
 u=urlsplit(route.request.url)
 if u.hostname!='127.0.0.1' or not u.path.startswith('/big-cthu-beta/'):return route.abort()
 file=(ROOT/unquote(u.path[len('/big-cthu-beta/'):])).resolve()
 if ROOT not in file.parents or not file.is_file() or file.suffix.lower() in ['.mp3','.wav','.ogg','.mp4','.flac','.m4a','.opus'] or route.request.resource_type=='media':return route.abort()
 route.fulfill(path=file)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox','--disable-background-networking'])
 for w,h in [(320,568),(390,844),(1280,800)]:
  c=b.new_context(viewport=dict(width=w,height=h),is_mobile=w<1000,has_touch=w<1000,service_workers='block',locale='fr-FR');c.route('**/*',serve)
  p=c.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_default_timeout(30000);p.goto(URL,wait_until='domcontentloaded')
  read=lambda k:p.evaluate('k=>JSON.parse(localStorage.getItem(k))',k)
  raw=lambda k:p.evaluate('k=>localStorage.getItem(k)',k)
  p.locator('#cockpitViewLocal').click();p.locator('.local-tentacles-catalog').click()
  p.locator('#tentacleSearch').fill('courses')
  result=p.locator('#tiles .tile');assert result.count()==1 and 'Mes courses' in result.inner_text()
  assert 'Non active' in result.inner_text() and read(K) is None and read(F) is None
  p.locator('#catalogue').evaluate('e=>e.scrollIntoView({block:\'start\',behavior:\'instant\'})');p.screenshot(path=str(OUT/f'catalog-{"before" if BASELINE else "after"}-{w}.png'))
  if BASELINE:
   assert p.locator('#catalogFamilyAction').count()==0
   print(w,'BASE recherche courses : aucun ajout de la famille depuis le résultat',flush=True);c.close();continue
  assert p.locator('#catalogFamilyTitle').inner_text()=='Cuisine et nutrition · disponible, non active'
  p.locator('#catalogFamilyAction').click();assert read(K)==['agenda','budget','nutrition'] and read(F) is None and read(SHOP) is None
  assert p.locator('#catalogFamilyTitle').inner_text()=='Cuisine et nutrition · active sur mon accueil'
  assert 'Non active' not in result.inner_text() and p.locator('#tentacleSearch').input_value()=='courses'
  result.click();p.wait_for_url('**/kitchen.html#courses');assert read(SHOP) is None
  p.locator('#name').fill('Pommes fictives');p.locator('#group').select_option('La Vie Claire · frais');p.locator('#add button').click();shop=read(SHOP);assert len(shop)==1
  p.goto(URL+'#catalogue',wait_until='domcontentloaded');assert p.locator('#tiles').is_visible() and p.locator('#catalogFamilyTabs').is_visible()
  tabs=p.locator('#catalogFamilyTabs')
  tabs.get_by_role('button',name='Cuisine et nutrition').click();assert p.locator('#tiles .tile').count()==3 and not p.locator('#tiles').get_by_text('Discobinch').count()
  assert 'active sur mon accueil' in p.locator('#catalogFamilyTitle').inner_text()
  p.locator('#catalogFamilyAction').click();assert read(K)==['agenda','budget'] and read(SHOP)==shop and read(F) is None
  assert 'disponible, non active' in p.locator('#catalogFamilyTitle').inner_text()
  tabs.get_by_role('button',name='Collection',exact=True).click();p.locator('#catalogLocalFamilies').evaluate('e=>e.scrollIntoView({block:\'start\',behavior:\'instant\'})');p.screenshot(path=str(OUT/f'catalog-families-{w}.png'));assert p.locator('#tiles .tile').count()==1
  p.locator('#catalogFamilyAction').click();assert read(K)==['agenda','budget','collection']
  # A still-open family form must not be bypassed by a catalogue write.
  p.locator('#localTentaclesConfigure').click();p.locator('[data-family="sport"] input').check();assert p.locator('#catalogFamilyAction').is_disabled()
  p.locator('#localTentaclesCancel').click();assert not p.locator('#catalogFamilyAction').is_disabled() and read(K)==['agenda','budget','collection']
  # Silent same-tab storage change before the catalog button receives the click.
  p.evaluate('k=>localStorage.setItem(k,JSON.stringify(["agenda","budget","sport"]))',K)
  p.locator('#catalogFamilyAction').click();assert read(K)==['agenda','budget','sport'] and 'modifié ailleurs' in p.locator('#catalogFamilyStatus').inner_text()
  p.locator('#catalogFamilyAction').click();assert read(K)==['agenda','budget','sport','collection']
  # Corrupt preference stays untouched; catalogue still consultable and cannot write.
  p.evaluate('k=>localStorage.setItem(k,"broken")',K);p.reload();assert raw(K)=='broken'
  p.locator('#tentacleSearch').fill('vinyles');assert p.locator('#catalogFamilyAction').is_disabled() and p.locator('#tiles .tile').count()==1 and read(SHOP)==shop
  assert p.locator('a[href*="chatgpt.site"]:visible,a[href*="tournee-complete.html"]:visible,a[href*="idel-echeances.html"]:visible').count()==0
  assert p.evaluate('document.documentElement.scrollWidth <= innerWidth+1') and not errors,errors
  p.locator('#cockpitViewFull').click();assert p.locator('#catalogLocalFamilies').is_hidden() and raw(K)=='broken' and read(SHOP)==shop
  print(w,'activation depuis recherche, famille structurée, panier préservé, brouillon/conflit, corruption et vue complète OK',flush=True);c.close()
 b.close()
