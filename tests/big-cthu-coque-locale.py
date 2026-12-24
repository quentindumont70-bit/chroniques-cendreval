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
  p=c.new_page();errors=[];p.on('pageerror',lambda e: errors.append(str(e)));p.set_default_timeout(12000);p.clock.install(time=datetime(2026,12,24,9,0,tzinfo=timezone.utc));p.goto(URL);p.locator('#cockpitViewLocal').click()
  if BASELINE:
   assert p.locator('#cockpitLocalDock a').count()==5;p.screenshot(path=str(OUT/f'shell-before-home-{w}.png'));p.goto(URL.replace('index.html','maison.html'));p.screenshot(path=str(OUT/f'shell-before-maison-{w}.png'));c.close();continue
  read=lambda k:p.evaluate('k=>JSON.parse(localStorage.getItem(k))',k);raw=lambda k:p.evaluate('k=>localStorage.getItem(k)',k)
  def nav():return p.locator('.cthu-shared-nav:visible')
  def check(active):
   n=nav();assert n.count()==1,(w,p.url,n.count());links=n.locator('a');assert [a.inner_text() for a in links.all()]==['Accueil','Actions','Outils','Capture'];assert all(a.bounding_box()['height']>=44 for a in links.all());assert n.locator('a[aria-current]').count()==1 and n.locator('a[aria-current]').inner_text()==active;assert p.evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth+1')
  def click(name):nav().get_by_role('link',name=name,exact=True).click()
  def chooser():
   click('Outils');p.wait_for_function("location.hash==='#catalogue'");check('Outils');assert p.locator('#catalogFamilyTabs').is_visible();p.locator('#localShellChoose').click();assert p.locator('#localTentaclesForm').is_visible();assert p.locator('#localTentaclesChoices input').count()>=8
  check('Accueil');p.screenshot(path=str(OUT/f'shell-after-home-{w}.png'));chooser()
  for family in ['agenda','maison']:p.locator('[data-family="'+family+'"] input').check()
  p.locator('#localTentaclesSave').click();assert set(read(ACTIVE))=={'agenda','maison'} or {'agenda','maison'}.issubset(read(ACTIVE));assert p.locator('#localTentaclesCards a[data-tentacle="agenda"]').is_visible()
  p.locator('#localTentaclesCards a[data-tentacle="agenda"]').click();p.wait_for_url('**/agenda.html');check('Outils')
  assert not p.locator('.cthu-daily-flow a[href="./capture.html"]').is_visible() and p.locator('.cthu-daily-flow a[href="./sauvegardes.html"]').is_visible()
  p.screenshot(path=str(OUT/f'shell-agenda-{w}.png'))
  p.locator('#title').fill('Rendez-vous fictif');p.locator('#date').fill('2026-12-24');p.locator('#time').fill('18:30');p.locator('#form button[type=submit]').click();events=read('big-cthu-v2-agenda-v1');assert len(events)==1
  click('Capture');p.wait_for_url('**/capture.html');check('Capture');p.locator('#title').fill('Changer filtre fictif');p.locator('#captureMore summary').click();p.locator('#target').select_option('maison');p.locator('#notes').fill('Note fictive');p.locator('#capture-submit').click();p.wait_for_function("JSON.parse(localStorage['big-cthu-v2-inbox-v1']).length===1");cap=read('big-cthu-v2-inbox-v1')[0]
  # Clicking the active Capture tab scrolls home within the same document, preserving form data.
  p.locator('#title').fill('Brouillon fictif');click('Capture');assert p.locator('#title').input_value()=='Brouillon fictif';p.get_by_role('button',name='Créer le chantier Maison',exact=True).click();p.wait_for_function("JSON.parse(localStorage['big-cthu-v2-inbox-v1'])[0].status==='sent'");p.locator('#capture-form-status').get_by_role('link',name='Ouvrir le chantier Maison').click();p.wait_for_url('**/maison.html#job=*');check('Outils');assert p.locator('.job.is-focused').count()==1
  jobs=read(HOUSE);assert len(jobs)==1 and jobs[0]['id']=='capture-maison-'+cap['id'];assert p.locator('.local-shell-collectes-hint').is_visible() and p.locator('[data-collectes-next]').is_hidden();assert p.locator('#collectesReglage summary').is_visible();p.locator('#collectesReglage summary').click();assert p.locator('[data-collectes-form]').is_visible();p.locator('#collectesReglage summary').click()
  p.evaluate("window.scrollTo({top:0,behavior:'instant'})");p.screenshot(path=str(OUT/f'shell-after-maison-{w}.png'))
  click('Actions');p.wait_for_url('**/index.html#activePulse');check('Actions');assert p.locator('#activePulseList').is_visible() and 'Rendez-vous fictif' in p.locator('#activePulseList').inner_text();p.go_back(wait_until='domcontentloaded');check('Outils');assert p.locator('.job.is-focused').count()==1
  chooser();p.locator('[data-family="agenda"] input').uncheck();p.locator('#localTentaclesSave').click();assert 'agenda' not in read(ACTIVE);assert read('big-cthu-v2-agenda-v1')==events
  click('Accueil');p.wait_for_url('**/index.html#haut');check('Accueil');assert p.locator('#localTentaclesCards a[data-tentacle="agenda"]').count()==0
  p.goto(URL.replace('index.html','agenda.html#event='+events[0]['id']));check('Outils');assert p.locator('.event.is-focused').count()==1
  chooser();p.locator('[data-family="agenda"] input').check();p.locator('#localTentaclesSave').click();assert 'agenda' in read(ACTIVE) and read('big-cthu-v2-agenda-v1')==events
  p.locator('#cockpitViewFull').click();assert nav().count()==0 and p.locator('.topinner>.nav:not(.cthu-local-topnav)').is_visible() if w>=1151 else nav().count()==0
  p.goto(URL.replace('index.html','maison.html#job='+jobs[0]['id']));assert nav().count()==0 and p.locator('header a.back').is_visible() and p.locator('[data-collectes-next]').is_visible() and p.locator('.local-shell-collectes-hint').is_hidden();assert p.locator('.job.is-focused').count()==1 and read(HOUSE)==jobs
  # An unreadable preference must not inject local navigation or conceal the old page.
  p.evaluate('k=>localStorage.setItem(k,"broken")',VIEW);p.reload(wait_until='domcontentloaded');assert nav().count()==0 and p.locator('header a.back').is_visible() and raw(VIEW)=='broken'
  assert not errors,errors;print(w,'coque 4 liens exacts, accès choix en deux gestes, créer Agenda/Capture→Maison, back, désactivation/réactivation, deep links, plein historique, corruption et aucun débordement OK',flush=True);c.close()
 b.close()
