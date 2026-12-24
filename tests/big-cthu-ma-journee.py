"""Profil local fictif, vérifie le fil d'action réel et sa cohérence avec les tentacules."""
import os,json
from pathlib import Path
from urllib.parse import urlsplit,unquote
from playwright.sync_api import sync_playwright
ROOT=Path(os.environ['ROOT']).resolve();OUT=Path(os.environ['OUT']).resolve();BASELINE=os.environ.get('BASELINE')=='1'
URL='http://127.0.0.1:8127/big-cthu-beta/index.html';VIEW='big-cthu-cockpit-view-v1';ACTIVE='big-cthu-cockpit-active-v1';TASK='big-cthu-v2-demo-tasks';HOUSE='big-cthu-v2-maison-v1';MUSIC='big-cthu-v2-passions-v1';PINS='big-cthu-v2-action-favorites-v1'
def serve(route):
 u=urlsplit(route.request.url)
 if u.hostname!='127.0.0.1' or not u.path.startswith('/big-cthu-beta/'):return route.abort()
 file=(ROOT/unquote(u.path[len('/big-cthu-beta/'):])).resolve()
 if ROOT not in file.parents or not file.is_file() or file.suffix.lower() in ['.mp3','.wav','.ogg','.mp4','.flac','.m4a','.opus'] or route.request.resource_type=='media':return route.abort()
 route.fulfill(path=file)
from datetime import datetime,timezone
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox','--disable-background-networking'])
 for w,h in [(320,568),(390,844),(1280,800)]:
  c=b.new_context(viewport=dict(width=w,height=h),is_mobile=w<1000,has_touch=w<1000,service_workers='block',locale='fr-FR',timezone_id='Europe/Paris');c.route('**/*',serve)
  p=c.new_page();errors=[];p.on('pageerror',lambda e: errors.append(str(e)));p.clock.install(time=datetime(2026,12,24,9,0,tzinfo=timezone.utc));p.goto(URL);p.locator('#cockpitViewLocal').click()
  p.evaluate("k=>localStorage.setItem(k,JSON.stringify(['agenda','maison']))",ACTIVE);p.reload(wait_until='domcontentloaded')
  raw=lambda k:p.evaluate('k=>localStorage.getItem(k)',k);read=lambda k:json.loads(raw(k)) if raw(k) else None
  p.locator('#quickPriorityText').fill('Appel fictif');p.locator('#quickPrioritySubmit').click()
  p.goto(URL.replace('index.html','agenda.html'));agenda='big-cthu-v2-agenda-v1';cap='big-cthu-v2-inbox-v1'
  for title,date,time in [('RDV du matin fictif','2026-12-24','08:00'),('RDV du soir fictif','2026-12-24','18:00'),('RDV demain fictif','2026-12-25','09:30')]:
   p.locator('#title').fill(title);p.locator('#date').fill(date);p.locator('#time').fill(time);p.locator('#form button[type=submit]').click()
  assert len(read(agenda))==3
  p.goto(URL.replace('index.html','maison.html'))
  for title,date in [('Vérifier fuite fictive','2026-12-22'),('Ranger étagère fictive','')]:
   p.locator('#name').fill(title)
   if not p.locator('#due').is_visible():p.locator('#maisonAddOptions summary').click()
   p.locator('#due').fill(date);p.locator('#saveJob').click()
  assert len(read(HOUSE))==2
  p.goto(URL.replace('index.html','capture.html'));p.locator('#title').fill('Idée fictive à classer');p.locator('#capture-submit').click();assert len(read(cap))==1
  keys=[agenda,cap,HOUSE,TASK,ACTIVE];before={k:raw(k) for k in keys};p.goto(URL);now=p.locator('#dailyNowList');tabs=p.locator('#dailyNowTabs')
  if BASELINE:
   assert tabs.count()==0;p.screenshot(path=str(OUT/f'day-before-{w}.png'));c.close();continue
  assert p.locator('#dailyNowTitle').inner_text()=='Ma journée';assert 'RDV du soir fictif' in now.inner_text() and '18:00' in now.inner_text() and 'Heure passée · 08:00' in now.inner_text();assert 'Appel fictif' not in now.inner_text() and 'Appel fictif' in p.locator('#localCycleTodo').inner_text()
  assert [b.inner_text() for b in tabs.locator('button').all()]==['Aujourd’hui · 2','Retards · 1','À venir · 1','Sans date · 1','À classer · 1']
  assert all(b.bounding_box()['height']>=44 for b in tabs.locator('button').all());p.locator('#dailyNow').evaluate("e=>e.scrollIntoView({block:'start',behavior:'instant'})");p.screenshot(path=str(OUT/f'day-after-{w}.png'))
  def tab(name):tabs.get_by_role('button',name=name,exact=True).click()
  tab('Retards · 1');assert 'Vérifier fuite fictive' in now.inner_text() and '22/12/2026' in now.inner_text();assert 'RDV' not in now.inner_text()
  tab('À venir · 1');assert 'RDV demain fictif' in now.inner_text() and '09:30' in now.inner_text();link=now.locator('a').first.get_attribute('href');now.locator('a').first.click();assert link.startswith('./agenda.html#event=') and 'RDV demain fictif' in p.locator('body').inner_text();p.go_back(wait_until='domcontentloaded')
  tab('Sans date · 1');assert 'Ranger étagère fictive' in now.inner_text();tab('À classer · 1');assert 'Idée fictive à classer' in now.inner_text() and 'Capture à classer' in now.inner_text();assert 'Appel fictif' not in now.inner_text();p.locator('#dailyNow').evaluate("e=>e.scrollIntoView({block:'start',behavior:'instant'})");p.screenshot(path=str(OUT/f'day-capture-{w}.png'))
  # Return to full: same legacy sources and filters. No writes by presentation.
  p.locator('#dailyNowAll').click();p.locator('#activePulseSearch').fill('introuvable');assert 'Idée fictive à classer' in now.inner_text();p.locator('#cockpitViewFull').click();assert p.locator('#dailyNow').is_hidden();p.locator('#cockpitViewLocal').click();assert {k:raw(k) for k in keys}==before
  # Confirm real quick-priority completion still works and remains reversible.
  p.locator('#localCycleTodo button').click();assert read(TASK)[0]['done'] and '0 à faire' in p.locator('#localCycleCount').inner_text();p.locator('#localCycleDone button').click();assert read(TASK)[0]['done'] is False
  # New actual bridge: a dated capture becomes exactly one Maison job, not two actions.
  p.goto(URL.replace('index.html','capture.html'));p.locator('#title').fill('Changer filtre fictif');p.locator('#captureMore summary').click();p.locator('#target').select_option('maison');p.locator('#due').fill('2026-12-25');p.locator('#notes').fill('Note fictive préservée');p.locator('#capture-submit').click();p.wait_for_function("JSON.parse(localStorage['big-cthu-v2-inbox-v1']).some(x=>x.title==='Changer filtre fictif')")
  new_capture=next(x for x in read(cap) if x['title']=='Changer filtre fictif');p.goto(URL);tab('À classer · 2');assert 'Changer filtre fictif' in now.inner_text();now.get_by_text('Changer filtre fictif').click();p.get_by_role('button',name='Créer le chantier Maison',exact=True).click();p.wait_for_function("JSON.parse(localStorage['big-cthu-v2-inbox-v1']).some(x=>x.title==='Changer filtre fictif'&&x.status==='sent')")
  jobs=read(HOUSE);linked=[j for j in jobs if j['id']=='capture-maison-'+new_capture['id']];assert len(linked)==1 and linked[0]['due']=='2026-12-25' and linked[0]['notes']=='Note fictive préservée'
  p.goto(URL);tab('À classer · 1');assert 'Changer filtre fictif' not in now.inner_text();tab('À venir · 2');assert now.get_by_text('Changer filtre fictif',exact=True).count()==1 and '25/12/2026' in now.inner_text();p.reload(wait_until='domcontentloaded');tab('À venir · 2');assert now.get_by_text('Changer filtre fictif',exact=True).count()==1 and read(HOUSE)==jobs
  p.locator('#dailyNow').evaluate("e=>e.scrollIntoView({block:'start',behavior:'instant'})");p.screenshot(path=str(OUT/f'day-transfer-{w}.png'))
  # Browser with absent Web Locks keeps source pending and destination unchanged.
  p.goto(URL.replace('index.html','capture.html'));p.evaluate("Object.defineProperty(navigator,'locks',{value:undefined,configurable:true})");p.locator('#title').fill('Transfert sans verrou fictif');p.locator('#captureMore summary').click();p.locator('#target').select_option('maison');p.locator('#capture-submit').click();p.get_by_role('button',name='Créer le chantier Maison',exact=True).click();assert 'ne permet pas de sécuriser' in p.locator('#capture-storage-status').inner_text();assert read(HOUSE)==jobs and any(x['title']=='Transfert sans verrou fictif' and x['status']=='new' for x in read(cap))
  p.goto(URL);tab('À classer · 2');assert 'Transfert sans verrou fictif' in now.inner_text();assert p.evaluate('document.documentElement.scrollWidth <= innerWidth+1') and not errors,errors
  print(w,'vraies créations, heures, retards, groupes, lien exact, retour complet, priorité réversible, transfert unique Capture→Maison, absence Web Locks OK',flush=True);c.close()
 b.close()
