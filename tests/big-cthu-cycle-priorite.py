"""Fresh-profile first real priority, including stale, uncertain and full-view handling."""
import os,json
from pathlib import Path
from urllib.parse import urlsplit,unquote
from playwright.sync_api import sync_playwright
ROOT=Path(os.environ['ROOT']).resolve();OUT=Path(os.environ['OUT']).resolve();BASELINE=os.environ.get('BASELINE')=='1'
URL='http://127.0.0.1:8127/big-cthu-beta/index.html';VIEW='big-cthu-cockpit-view-v1';ACTIVE='big-cthu-cockpit-active-v1';TASK='big-cthu-v2-demo-tasks';CAP='big-cthu-v2-inbox-v1';PINS='big-cthu-v2-favorites-v1'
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
  p=c.new_page();errors=[];alerts=[];p.on('pageerror',lambda e: errors.append(str(e)));p.on('dialog',lambda d:(alerts.append(d.message),d.dismiss()))
  p.goto(URL,wait_until='domcontentloaded');p.locator('#cockpitViewLocal').click()
  read=lambda k:p.evaluate('k=>JSON.parse(localStorage.getItem(k))',k)
  p.locator('#quickPriorityText').fill('Appeler le garage fictif');p.locator('#quickPrioritySubmit').click();one=read(TASK)[0]
  if BASELINE:
   assert p.locator('#localPriorityCycle').count()==0;p.screenshot(path=str(OUT/f'cycle-before-{w}.png'));c.close();continue
  assert p.locator('#localPriorityCycle').is_visible();p.locator('#localCycleTodo button').evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})");p.screenshot(path=str(OUT/f'cycle-after-{w}.png'))
  box=p.locator('#localCycleTodo button').bounding_box();dock=p.locator('#cockpitLocalDock').bounding_box();assert box['height']>=44 and box['y']+box['height']<=(dock['y'] if dock else h)+1,(w,box,dock)
  assert p.locator('#localCycleTodo button').count()==1
  p.locator('#quickPriorityText').fill('Brouillon fictif à garder');p.locator('#localCycleTodo button').click()
  assert read(TASK)==[{**one,'done':True}]
  assert p.locator('#dailyNowList a').count()==0 and '0 à faire' in p.locator('#localCycleCount').inner_text()
  assert p.locator('#localCycleDone button').is_visible() and p.locator('#quickPriorityText').input_value()=='Brouillon fictif à garder'
  assert p.locator('#localCycleDone button').bounding_box()['height']>=44
  p.screenshot(path=str(OUT/f'cycle-done-{w}.png'))
  p.locator('#localCycleDone button').click();assert read(TASK)==[one] and 'Appeler le garage fictif' in p.locator('#localCycleTodo').inner_text() and 'Appeler le garage fictif' not in p.locator('#dailyNowList').inner_text()
  assert not alerts
  # Other tab updates same database while the first tab retains a draft.
  q=c.new_page();q.goto(URL);q.locator('#quickPriorityText').fill('Autre priorité fictive');q.locator('#quickPrioritySubmit').click();q.close()
  p.locator('#quickPriorityReload').wait_for(state='visible');assert not p.locator('#localCycleTodo button').count()
  p.locator('#quickPriorityReload').click();assert p.locator('#localCycleTodo button').count()==2 and p.locator('#quickPriorityText').input_value()=='Brouillon fictif à garder'
  # The storage changes but readback throws: no phantom completion or retry until internal reload.
  p.evaluate("""key=>{const set=Storage.prototype.setItem,get=Storage.prototype.getItem;let armed=true,fail=false;
  Storage.prototype.setItem=function(k,v){const r=set.call(this,k,v);if(armed&&k===key){armed=false;fail=true}return r};
  Storage.prototype.getItem=function(k){if(fail&&k===key){fail=false;throw Error('readback unavailable')}return get.call(this,k)} }""",TASK)
  p.locator('#localCycleTodo button').first.click();stored=read(TASK);assert stored[0]['done'] and not stored[1]['done'];assert not p.locator('#localCycleTodo button').count() and p.locator('#quickPriorityReload').is_visible()
  p.locator('#cockpitViewFull').click();assert p.locator('#localPriorityCycle').is_hidden();p.locator('.cthu-local-entry a[href="#priorities"]').click();p.locator('#priorityReload').click();p.locator('#cockpitViewLocal').click()
  assert p.locator('#localCycleDone button').is_visible() and read(TASK)==stored and 'Autre priorité fictive' not in p.locator('#localCycleTodo').inner_text()
  assert p.locator('#quickPriorityText').input_value()=='Brouillon fictif à garder'
  p.reload(wait_until='domcontentloaded');assert read(TASK)==stored and p.locator('#localCycleTodo button').count()==1
  assert p.evaluate('document.documentElement.scrollWidth <= innerWidth+1') and not errors and not alerts,(w,errors,alerts)
  print(w,'premier ajout, terminer, rouvrir, résumé, brouillon, conflit réel deux onglets, relecture incertaine en complet, reload OK',flush=True)
  c.close()
 b.close()
