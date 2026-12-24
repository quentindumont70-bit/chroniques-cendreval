"""Existing cockpit, fictional local state. No private service, media, or external traffic."""
import json,os,time
from pathlib import Path
from urllib.parse import urlsplit,unquote
from playwright.sync_api import sync_playwright
ROOT=(Path(__file__).resolve().parents[1]/'big-cthu-beta').resolve()
OUT=Path(os.environ.get('SHOT_DIR','/tmp'))
URL='http://127.0.0.1:8127/big-cthu-beta/index.html'
KEY='big-cthu-v2-favorites-v1'
def serve(route):
 u=urlsplit(route.request.url)
 if u.hostname!='127.0.0.1' or not u.path.startswith('/big-cthu-beta/'):return route.abort()
 file=(ROOT/unquote(u.path[len('/big-cthu-beta/'):])).resolve()
 if ROOT not in file.parents or not file.is_file() or file.suffix.lower() in ['.mp3','.wav','.ogg','.mp4','.flac','.m4a','.opus'] or route.request.resource_type=='media':return route.abort()
 route.fulfill(path=file)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox','--disable-background-networking'])
 for w,h in [(375,812),(844,375),(1280,800)]:
  c=b.new_context(viewport=dict(width=w,height=h),is_mobile=w<1000,has_touch=w<1000,service_workers='block');c.route('**/*',serve)
  p=c.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_default_timeout(12000);p.goto(URL,wait_until='domcontentloaded')
  p.locator('#favoriteLinks a').first.wait_for()
  if os.getenv('BASELINE')=='1':
   print(w,'favorite position',p.locator('#fastAccess').bounding_box(),'catalog position',p.locator('#catalogue').bounding_box(),'preferences',p.evaluate("localStorage.getItem('"+KEY+"')"),flush=True)
   p.screenshot(path=str(OUT/f'before-{w}.png'))
   p.locator('#favoriteSettings summary').click();p.locator('#favoriteSelect').wait_for()
   p.locator('#favoriteSettings').screenshot(path=str(OUT/f'before-chooser-{w}.png'))
  else:
   def press(loc):loc.tap() if w<1000 else loc.click()
   def read(page=p):return page.evaluate("JSON.parse(localStorage.getItem('"+KEY+"'))")
   def select(id,checked=True,page=p):
    loc=page.locator('[data-favorite="'+id+'"] input')
    loc.set_checked(checked)
   def group(label,page=p):press(page.locator('#favoriteGuideTabs button').filter(has_text=label))
   def open_guide(page=p):
    press(page.locator('#favoriteSettings > summary'));page.locator('#favoriteGuideCards .favorite-guide-card').first.wait_for()
   box=p.locator('#fastAccess').bounding_box();summary_y=p.locator('#favoriteSettings > summary').bounding_box()['y']
   print(w,'favorite position',box,'chooser y',summary_y,flush=True)
   assert box['y']<p.locator('#catalogue').bounding_box()['y']
   assert read() is None
   p.screenshot(path=str(OUT/f'after-{w}.png'))
   fixed=p.locator('.cthu-start-links a').count()
   # Brownfield defaults stay untouched until explicit save, even opening/canceling.
   open_guide();assert '3 raccourcis choisis' in p.locator('#favoriteGuideSummary').inner_text()
   assert 'petit chantier' in p.locator('[data-favorite="maison"]').inner_text()
   select('maison');select('kitchen');assert read() is None
   press(p.locator('#favoriteGuideCancel'));assert read() is None
   # Count actual gestures from opening to applying 3 useful choices and retiring one.
   start=time.monotonic();open_guide();select('maison');select('kitchen');p.locator('#favoriteSettings > summary').scroll_into_view_if_needed();p.screenshot(path=str(OUT/f'daily-chooser-{w}.png'));group('Loisirs et passions');select('discobinch');group('Outils spécialisés');select('tour',False)
   assert '5 raccourcis choisis' in p.locator('#favoriteGuideSummary').inner_text()
   assert read() is None
   p.locator('#favoriteSettings > summary').scroll_into_view_if_needed();p.screenshot(path=str(OUT/f'chooser-{w}.png'))
   press(p.locator('#favoriteGuideSave'));assert read()==['agenda','budget','maison','kitchen','discobinch']
   print(w,'chooser 8 gestures; scripted seconds',round(time.monotonic()-start,3),flush=True)
   assert p.locator('#favoriteLinks a').all_inner_texts()==['Agenda','Budget','Maison','Bobinch Kitchen','Discobinch']
   assert p.locator('.cthu-start-links a').count()==fixed
   p.reload(wait_until='domcontentloaded');assert read()==['agenda','budget','maison','kitchen','discobinch']
   # Real first action through an actual selected tentacle, no personal data.
   press(p.locator('#favoriteLinks a').get_by_text('Agenda',exact=True));p.wait_for_url('**/agenda.html')
   p.locator('#title').fill('Rendez-vous bibliothèque fictif');p.locator('#date').fill('2026-12-29');press(p.locator('#form button[type="submit"]'))
   event=p.evaluate("JSON.parse(localStorage['big-cthu-v2-agenda-v1'])")
   assert len(event)==1 and event[0]['title']=='Rendez-vous bibliothèque fictif'
   p.goto(URL,wait_until='domcontentloaded')
   open_guide();select('agenda',False);press(p.locator('#favoriteGuideSave'))
   assert 'agenda' not in read() and p.evaluate("JSON.parse(localStorage['big-cthu-v2-agenda-v1'])")==event
   # Restore user through existing searchable public catalogue, without favorites.
   p.locator('#tentacleSearch').fill('agenda');p.locator('#tiles').wait_for()
   press(p.locator('#tiles button').filter(has_text='Agenda').first);p.wait_for_url('**/agenda.html')
   assert p.evaluate("JSON.parse(localStorage['big-cthu-v2-agenda-v1'])")==event
   p.goto(URL,wait_until='domcontentloaded')
   # Existing favorites order preserved + stale draft on another actual tab.
   q=c.new_page();q.goto(URL,wait_until='domcontentloaded')
   open_guide();select('agenda')
   open_guide(q);select('voyages',True,q);press(q.locator('#favoriteGuideSave'))
   p.wait_for_function("document.querySelector('#favoriteGuideSave').disabled")
   assert 'changé sur un autre écran' in p.locator('#favoriteGuideStatus').inner_text()
   assert read()==['budget','maison','kitchen','discobinch','voyages']
   press(p.locator('#favoriteGuideReset'));select('agenda');press(p.locator('#favoriteGuideSave'))
   assert read()==['budget','maison','kitchen','discobinch','voyages','agenda']
   # Retire all shortcuts without deleting actual module records or access.
   open_guide()
   for id in ['budget','maison','kitchen','voyages','agenda']:select(id,False)
   group('Loisirs et passions');select('discobinch',False);press(p.locator('#favoriteGuideSave'))
   assert read()==[];assert p.locator('#favoriteEmpty').is_visible();assert p.locator('#favoriteLinks a').count()==0
   assert p.evaluate("JSON.parse(localStorage['big-cthu-v2-agenda-v1'])")==event
   assert p.locator('.cthu-start-links a').count()==fixed
   p.reload(wait_until='domcontentloaded');assert read()==[] and p.locator('#favoriteEmpty').is_visible()
   # Unknown stored IDs are not silently erased during a read or a choice.
   sentinel='["unknown-future-favorite"]';p.evaluate("v=>localStorage.setItem("+json.dumps(KEY)+",v)",sentinel);p.reload(wait_until='domcontentloaded')
   open_guide();assert p.locator('#favoriteGuideSave').is_disabled()
   assert 'non lisibles' in p.locator('#favoriteGuideStatus').inner_text()
   assert p.evaluate("localStorage.getItem('"+KEY+"')")==sentinel
   assert not errors,errors
   print(w,'guided selection, real Agenda action, removal without data loss, tab conflict, empty/corrupt preferences OK',flush=True)
  c.close()
 b.close()
