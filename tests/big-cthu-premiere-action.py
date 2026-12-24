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
  p=c.new_page();errors=[];p.on('pageerror',lambda e: errors.append(str(e)))
  p.goto(URL,wait_until='domcontentloaded');p.locator('#cockpitViewLocal').click()
  p.screenshot(path=str(OUT/f'first-{"before" if BASELINE else "after"}-{w}.png'))
  raw=lambda k:p.evaluate('k=>localStorage.getItem(k)',k)
  read=lambda k:p.evaluate('k=>JSON.parse(localStorage.getItem(k))',k)
  assert read(VIEW)=='local' and raw(TASK) is None and raw(ACTIVE) is None
  if BASELINE:
   assert p.locator('#newtask').is_hidden()
   p.locator('#cockpitLocalWelcome a[href="#priorities"]').click()
   p.locator('#newtask').wait_for(state='visible')
   print(w,'BASE : il faut ouvrir les priorités loin du premier écran avant le premier ajout',flush=True)
   c.close();continue
  assert p.locator('#quickPriorityForm').is_visible()
  assert p.locator('#quickPriorityText').bounding_box()['height']>=44
  assert p.locator('#quickPrioritySubmit').bounding_box()['height']>=44
  for selector in ('#quickPriorityText','#quickPrioritySubmit'):
   bounds=p.locator(selector).bounding_box();assert bounds['y']+bounds['height']<=h,(w,selector,bounds)
  assert p.locator('a[href*="chatgpt.site"]:visible,a[href*="tournee-complete.html"]:visible').count()==0
  # User creates first actual item without leaving the dashboard and receives exact link.
  p.locator('#quickPriorityText').fill('Appeler le garage fictif');p.locator('#quickPrioritySubmit').click()
  rows=read(TASK);assert len(rows)==1 and rows[0]['text']=='Appeler le garage fictif' and rows[0]['done'] is False
  assert raw(ACTIVE) is None and raw(CAP) is None and raw(PINS) is None
  assert p.locator('#quickPriorityText').input_value()=='' and p.locator('#quickPriorityResult').is_visible()
  assert p.locator('#quickPriorityResult').get_attribute('href')=='#priority-'+rows[0]['id']
  assert p.evaluate('document.activeElement.id')=='quickPriorityResult'
  result_box=p.locator('#quickPriorityResult').bounding_box();dock_top=p.locator('#cockpitLocalDock').bounding_box()['y'] if w<701 else h
  assert result_box['y']+result_box['height']<=dock_top+1,(w,result_box,dock_top)
  assert 'Appeler le garage fictif' in p.locator('#localCycleTodo').inner_text() and 'Appeler le garage fictif' not in p.locator('#dailyNowList').inner_text()
  p.screenshot(path=str(OUT/f'first-saved-{w}.png'))
  p.locator('#quickPriorityResult').click();assert p.locator('#priority-'+rows[0]['id']).is_visible()
  p.once('dialog',lambda dialog: dialog.accept() if dialog.message=='Marquer cette priorité comme terminée ?' else dialog.dismiss())
  p.locator('#priority-'+rows[0]['id']+' input[type=checkbox]').check()
  assert read(TASK)[0]['done'] and p.locator('#dailyNowList a').count()==0
  # New quick draft kept on same-tab mode switching and on conflict.
  p.locator('#quickPriorityText').fill('Deuxième action fictive')
  p.locator('#cockpitViewFull').click();assert p.locator('#quickPriorityForm').is_hidden()
  p.locator('#cockpitViewLocal').click();assert p.locator('#quickPriorityText').input_value()=='Deuxième action fictive'
  # Silent concurrent storage write must not be overwritten; reload leaves the draft.
  p.evaluate('([k,row])=>{let rows=JSON.parse(localStorage.getItem(k));rows.push(row);localStorage.setItem(k,JSON.stringify(rows))}',[TASK,{'id':'other','text':'Action ailleurs fictive','done':False}])
  p.locator('#quickPrioritySubmit').click();assert len(read(TASK))==2 and p.locator('#quickPriorityText').input_value()=='Deuxième action fictive'
  assert p.locator('#quickPriorityReload').is_visible() and p.locator('#quickPrioritySubmit').is_disabled()
  p.locator('#quickPriorityReload').click();assert p.locator('#quickPriorityText').input_value()=='Deuxième action fictive' and p.locator('#quickPrioritySubmit').is_enabled()
  p.locator('#quickPrioritySubmit').click();assert len(read(TASK))==3
  p.reload(wait_until='domcontentloaded');assert 'Deuxième action fictive' in p.locator('#localCycleTodo').inner_text()
  assert p.evaluate('document.documentElement.scrollWidth <= innerWidth+1') and not errors,errors
  # Separate local profile: a real browser write succeeds but its immediate verifying read fails.
  c.close();c=b.new_context(viewport=dict(width=w,height=h),is_mobile=w<1000,has_touch=w<1000,service_workers='block',locale='fr-FR');c.route('**/*',serve)
  p=c.new_page();alerts=[];p.on('dialog',lambda dialog:(alerts.append(dialog.message),dialog.dismiss()));p.goto(URL);p.locator('#cockpitViewLocal').click()
  p.evaluate("""key=>{const set=Storage.prototype.setItem,get=Storage.prototype.getItem;let armed=true,fail=false;
  Storage.prototype.setItem=function(k,v){const r=set.call(this,k,v);if(armed&&k===key){armed=false;fail=true}return r};
  Storage.prototype.getItem=function(k){if(fail&&k===key){fail=false;throw Error('readback unavailable')}return get.call(this,k)} }""",TASK)
  p.locator('#quickPriorityText').fill('Action incertaine fictive');p.locator('#quickPrioritySubmit').click()
  stored=read(TASK);assert len(stored)==1 and stored[0]['text']=='Action incertaine fictive'
  assert not alerts and p.locator('#quickPrioritySubmit').is_disabled() and p.locator('#quickPriorityResult').is_hidden()
  assert 'Actualiser les priorités ici' in p.locator('#quickPriorityStatus').inner_text()
  assert p.locator('#quickPriorityText').input_value()=='Action incertaine fictive'
  p.locator('#cockpitViewFull').click();assert p.locator('#dailyNow').is_hidden()
  p.locator('.cthu-local-entry a[href="#priorities"]').click()
  p.locator('#priorityReload').click()
  assert read(TASK)==stored and 'Action incertaine fictive' in p.locator('#activePulseList').text_content()
  p.locator('#cockpitViewLocal').click()
  assert 'Action incertaine fictive' in p.locator('#localCycleTodo').inner_text()
  assert p.locator('#quickPriorityResult').get_attribute('href')=='#priority-'+stored[0]['id'] and p.locator('#quickPriorityText').input_value()==''
  assert not alerts and read(TASK)==stored
  print(w,'premier geste réel, conflit, readback incertain sans alert/reload, relecture en complet et résumé local à jour, pas de doublon OK',flush=True)
  c.close()
 b.close()
