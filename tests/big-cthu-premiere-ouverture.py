"""Fresh-profile local first-contact user journey. No external traffic or media."""
import os,json
from pathlib import Path
from urllib.parse import urlsplit,unquote
from playwright.sync_api import sync_playwright
ROOT=Path(os.environ['ROOT']).resolve()
OUT=Path(os.environ['OUT']).resolve()
BASELINE=os.environ.get('BASELINE')=='1'
URL='http://127.0.0.1:8127/big-cthu-beta/index.html'
VIEW='big-cthu-cockpit-view-v1'; ACTIVE='big-cthu-cockpit-active-v1'; F='big-cthu-v2-favorites-v1'; SHOP='big-cthu-kitchen-shopping-v1'
def serve(route):
 u=urlsplit(route.request.url)
 if u.hostname!='127.0.0.1' or not u.path.startswith('/big-cthu-beta/'):return route.abort()
 file=(ROOT/unquote(u.path[len('/big-cthu-beta/'):])).resolve()
 if ROOT not in file.parents or not file.is_file() or file.suffix.lower() in ['.mp3','.wav','.ogg','.mp4','.flac','.m4a','.opus'] or route.request.resource_type=='media':return route.abort()
 route.fulfill(path=file)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox','--disable-background-networking'])
 for w,h in [(320,568),(390,844),(1280,800)]:
  def ctx():
   c=b.new_context(viewport=dict(width=w,height=h),is_mobile=w<1000,has_touch=w<1000,service_workers='block',locale='fr-FR');c.route('**/*',serve);return c
  c=ctx();p=c.new_page();errors=[];p.on('pageerror',lambda e: errors.append(str(e)));p.goto(URL,wait_until='domcontentloaded')
  read=lambda k:p.evaluate('k=>JSON.parse(localStorage.getItem(k))',k)
  raw=lambda k:p.evaluate('k=>localStorage.getItem(k)',k)
  p.screenshot(path=str(OUT/f'entry-{"before" if BASELINE else "after"}-{w}.png'))
  if BASELINE:
   assert p.locator('#cockpitViewFull').get_attribute('aria-pressed')=='true'
   print(w,'BASE ouvre cockpit historique, accès privé visible',p.locator('a[href*="tournee-complete.html"]:visible').count(),flush=True)
   c.close();continue
  assert p.locator('#cockpitIntro').is_visible() and p.locator('body').get_attribute('data-cockpit-intro')=='true'
  assert read(VIEW) is None and read(ACTIVE) is None and read(F) is None
  assert p.locator('a[href*="chatgpt.site"]:visible,a[href*="tournee-complete.html"]:visible,a[href*="idel-echeances.html"]:visible').count()==0
  assert p.locator('#cockpitViewLocal').bounding_box()['height']>=44
  assert p.locator('#cockpitViewFull').bounding_box()['height']>=44
  for selector in ('#cockpitViewLocal','#cockpitViewFull'):
   bounds=p.locator(selector).bounding_box();assert bounds['y']+bounds['height']<=h,(w,selector,bounds)
  assert p.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
  # Explicitly choose local, then find and activate the nutrition family and enter the actual tool.
  p.locator('#cockpitViewLocal').click();assert read(VIEW)=='local' and p.locator('#cockpitIntro').is_hidden()
  assert p.locator('#cockpitLocalWelcome').is_visible()
  assert p.locator('#cockpitLocalWelcome').bounding_box()['y'] < p.locator('#cockpitViewChoice').bounding_box()['y']
  assert p.locator('a[href*="chatgpt.site"]:visible,a[href*="tournee-complete.html"]:visible').count()==0
  p.screenshot(path=str(OUT/f'entry-local-{w}.png'))
  p.locator('.local-tentacles-catalog').click()
  p.locator('#tentacleSearch').fill('courses')
  p.locator('#catalogFamilyAction').click();assert read(ACTIVE)==['agenda','budget','nutrition']
  p.locator('#tiles .tile').click();p.wait_for_url('**/kitchen.html#courses');assert read(SHOP) is None
  p.locator('#name').fill('Pommes fictives');p.locator('#group').select_option('La Vie Claire · frais');p.locator('#add button').click()
  shop=read(SHOP);assert len(shop)==1 and shop[0]['name']=='Pommes fictives'
  p.go_back(wait_until='domcontentloaded');assert p.url.startswith(URL) and read(VIEW)=='local' and read(SHOP)==shop
  assert p.locator('#cockpitIntro').is_hidden()

  p.goto(URL,wait_until='domcontentloaded');assert p.locator('#cockpitIntro').is_hidden() and read(VIEW)=='local' and read(SHOP)==shop
  assert p.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
  p.locator('#cockpitViewFull').click();assert read(VIEW)=='full' and read(SHOP)==shop and p.locator('#cockpitIntro').is_hidden()
  p.reload();assert read(VIEW)=='full' and read(SHOP)==shop and p.locator('#cockpitViewFull').get_attribute('aria-pressed')=='true'
  assert not errors,errors;c.close()
  # Unrelated historical local data means we never intercept the existing cockpit, even without a preference.
  c=ctx();p=c.new_page();p.add_init_script("localStorage.setItem('big-cthu-v2-demo-tasks','[]')");p.goto(URL,wait_until='domcontentloaded')
  assert p.locator('#cockpitIntro').is_hidden() and p.locator('#cockpitViewFull').get_attribute('aria-pressed')=='true'
  assert p.evaluate("localStorage.getItem('big-cthu-cockpit-view-v1')") is None
  c.close()
  # Fresh but explicitly deep-linked: old navigation untouched.
  c=ctx();p=c.new_page();p.goto(URL+'#priorities',wait_until='domcontentloaded')
  assert p.locator('#cockpitIntro').is_hidden() and p.locator('#priorities').is_visible();c.close()
  # Fresh visitor can choose the historical cockpit directly, persists after reload.
  c=ctx();p=c.new_page();p.goto(URL,wait_until='domcontentloaded');p.locator('#cockpitViewFull').click();p.reload()
  assert p.locator('#cockpitIntro').is_hidden() and p.evaluate("JSON.parse(localStorage.getItem('big-cthu-cockpit-view-v1'))")=='full';c.close()
  # Another tab writes a legitimate preference while the first-choice screen is open.
  c=ctx();p=c.new_page();p.goto(URL,wait_until='domcontentloaded');assert p.locator('#cockpitIntro').is_visible()
  q=c.new_page();q.goto(URL,wait_until='domcontentloaded');q.locator('#cockpitViewFull').click()
  p.locator('#cockpitIntro').wait_for(state='hidden');assert p.evaluate("JSON.parse(localStorage.getItem('big-cthu-cockpit-view-v1'))")=='full';c.close()
  # A new item appears in the same context before choosing; do not silently overwrite.
  c=ctx();p=c.new_page();p.goto(URL,wait_until='domcontentloaded')
  p.evaluate("localStorage.setItem('big-cthu-v2-demo-tasks','[]')")
  p.locator('#cockpitViewLocal').click();assert p.locator('#cockpitIntro').is_hidden()
  assert p.evaluate("localStorage.getItem('big-cthu-cockpit-view-v1')") is None
  assert 'ailleurs' in p.locator('#cockpitViewStatus').inner_text();c.close()
  # When reading the cockpit preference fails, the first-run evidence is unknown.
  c=ctx();p=c.new_page();p.add_init_script("const actual=Storage.prototype.getItem; Storage.prototype.getItem=function(k){if(k==='big-cthu-cockpit-view-v1')throw Error('blocked');return actual.apply(this,arguments)}")
  p.goto(URL,wait_until='domcontentloaded');assert p.locator('#cockpitIntro').is_hidden() and p.locator('#cockpitViewLocal').is_disabled();c.close()

  print(w,'choix initial sans écriture implicite, local→courses→activation→article→retour, cockpit complet et historique préservés, aucune erreur',flush=True)
 b.close()
