"""Fresh cockpit to Maison and La Binch. Synthetic local profiles only; block external/media."""
import os,json
from datetime import datetime,timezone
from pathlib import Path
from urllib.parse import urlsplit,unquote
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
OUT=Path(os.environ.get('SHOT_DIR','/tmp'))
URL='http://127.0.0.1:8129/big-cthu-beta/index.html'
def route_local(route):
 u=urlsplit(route.request.url)
 if u.hostname!='127.0.0.1' or route.request.resource_type=='media':return route.abort()
 parts=unquote(u.path).split('/')
 if len(parts)<3 or parts[1] not in ['big-cthu-beta','binch']:return route.abort()
 root=(ROOT/('public/binch' if parts[1]=='binch' else parts[1])).resolve();path=(root/'/'.join(parts[2:])).resolve()
 if path.is_dir():path=path/'index.html'
 if root not in path.parents or not path.is_file() or path.suffix.lower() in ['.mp3','.wav','.ogg','.mp4','.flac','.m4a','.opus']:return route.abort()
 route.fulfill(path=path)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox','--disable-background-networking'])
 for w,h in [(375,812),(844,375),(1280,800)]:
  c=b.new_context(viewport=dict(width=w,height=h),is_mobile=w<1000,has_touch=w<1000,service_workers='block',timezone_id='Europe/Paris');c.route('**/*',route_local)
  p=c.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_default_timeout(12000);p.clock.install(time=datetime(2026,12,24,9,0,tzinfo=timezone.utc));p.goto(URL,wait_until='domcontentloaded')
  task='big-cthu-v2-demo-tasks';house='big-cthu-v2-maison-v1';agenda='big-cthu-v2-agenda-v1';tid='priorité test'
  fixtures={task:[dict(id=tid,text='Action fictive à finir',done=False,extra='conserver'),dict(id='archive-test',text='Ancienne action fictive',done=True)],house:[dict(id='job-test',name='Chantier fictif',status='todo',priority='haute',amount=10,due='2026-12-23',room='Atelier fictif',notes='Note test',extra='conserver')],agenda:[dict(id='event-test',title='Rendez-vous fictif à déplacer',date='2026-12-24',time='12:30',category='perso',notes='Note test',extra='conserver'),dict(id='passed-test',title='Rendez-vous passé fictif',date='2026-12-24',time='08:30',category='perso',notes='') ]}
  def read(k):return p.evaluate('k=>JSON.parse(localStorage.getItem(k))',k)
  def top():p.locator('.cthu-local-entry a[href="#activePulse"]').click();p.locator('#activePulseList').wait_for()
  def new_external(k,row):
   other=c.new_page();other.goto(URL);other.evaluate('([k,row])=>{const rows=JSON.parse(localStorage.getItem(k));localStorage.setItem(k,JSON.stringify([...rows,row]))}',[k,row]);other.close()
  p.evaluate('f=>Object.entries(f).forEach(([k,v])=>localStorage.setItem(k,JSON.stringify(v)))',fixtures);p.reload();assert '3 actions à reprendre' in p.locator('#cockpitLocalCount').inner_text();p.locator('.cthu-local-entry').scroll_into_view_if_needed();p.screenshot(path=str(OUT/f'after-entry-{w}.png'));top();assert 'Rendez-vous passé fictif' not in p.locator('#activePulseList').inner_text();assert 'Rendez-vous passé fictif' not in p.locator('#radar').inner_text();assert p.locator('#radar a').filter(has_text='Rendez-vous fictif à déplacer').get_attribute('href')=='./agenda.html#event=event-test';p.screenshot(path=str(OUT/f'after-pulse-{w}.png'))
  p.locator('#activePulseList a').filter(has_text='Action fictive à finir').click();row=p.locator('[id="priority-'+tid+'"]');p.wait_for_function("document.activeElement.id.startsWith('priority-')");p.screenshot(path=str(OUT/f'after-priority-{w}.png'));box=row.bounding_box();print(w,'priority focus y',box['y'],p.evaluate('({sy:scrollY,ih:innerHeight,vh:visualViewport.height,body:document.body.scrollHeight})'),flush=True);assert box['y']>=-5 and box['y']<h
  row.get_by_role('button',name='Modifier la priorité : Action fictive à finir').click();p.locator('#newtask').fill('Action fictive corrigée');new_external(task,dict(id='ext-task',text='Ajout autre onglet',done=False));p.locator('#prioritySave').click();assert read(task)[0]==fixtures[task][0] and p.locator('#newtask').input_value()=='Action fictive corrigée';p.locator('#priorityReload').click();assert p.locator('#newtask').input_value()=='Action fictive corrigée';p.locator('#prioritySave').click();assert read(task)[0]==dict(fixtures[task][0],text='Action fictive corrigée') and len(read(task))==3
  p.once('dialog',lambda d:d.accept());row.locator('input').check();assert read(task)[0]['done'] and read(task)[0]['extra']=='conserver';top();assert 'Action fictive corrigée' not in p.locator('#activePulseList').inner_text()
  p.locator('#activePulseList a').filter(has_text='Chantier fictif').click();p.wait_for_url('**/maison.html#job=job-test');job=p.locator('.job.is-focused');job.get_by_role('button',name='Modifier Chantier fictif').click();p.locator('#due').fill('2026-12-27');new_external(house,dict(id='ext-job',name='Autre chantier',status='todo',amount=0));p.locator('#saveJob').click();assert read(house)[0]==fixtures[house][0] and p.locator('#due').input_value()=='2026-12-27';p.locator('#jobReload').click();assert p.locator('#due').input_value()=='2026-12-27';p.locator('#saveJob').click();assert read(house)[0]==dict(fixtures[house][0],due='2026-12-27') and len(read(house))==2
  job.locator('select').select_option('doing');assert read(house)[0]['status']=='doing';job.locator('select').select_option('done');assert read(house)[0]['status']=='done';p.get_by_role('link',name='Revenir aux actions').click();p.wait_for_url('**/index.html#activePulse');assert 'Chantier fictif' not in p.locator('#activePulseList').inner_text()
  p.locator('#activePulseList a').filter(has_text='Rendez-vous fictif à déplacer').click();p.wait_for_url('**/agenda.html#event=event-test');event=p.locator('.event.is-focused');event.get_by_role('button',name='Modifier : Rendez-vous fictif à déplacer').click();p.locator('#date').fill('2026-12-27');p.locator('#time').fill('09:45');p.screenshot(path=str(OUT/f'after-agenda-edit-{w}.png'))
  new_external(agenda,dict(id='ext-event',title='Autre événement',date='2026-12-26',time='',category='perso',notes=''));p.locator('#form .btn').click();assert read(agenda)[0]==fixtures[agenda][0] and p.locator('#date').input_value()=='2026-12-27';p.locator('#eventReload').click();assert p.locator('#time').input_value()=='09:45';p.locator('#form .btn').click();assert read(agenda)[0]==dict(fixtures[agenda][0],date='2026-12-27',time='09:45') and len(read(agenda))==3
  # Target conflict is not re-based blindly; draft survives until explicit cancel.
  event.get_by_role('button',name='Modifier : Rendez-vous fictif à déplacer').click();p.locator('#title').fill('Brouillon à préserver');other=c.new_page();other.goto(URL);other.evaluate('k=>{const rows=JSON.parse(localStorage.getItem(k));rows[0].title="Modification autre onglet";localStorage.setItem(k,JSON.stringify(rows))}',agenda);other.close();p.locator('#form .btn').click();p.locator('#eventReload').click();assert p.locator('#title').input_value()=='Brouillon à préserver' and read(agenda)[0]['title']=='Modification autre onglet';assert 'a changé ailleurs' in p.locator('#eventFeedback').inner_text()
  p.once('dialog',lambda d:d.accept());p.locator('#cancelEvent').click();p.locator('#eventReload').click();assert 'Modification autre onglet' in p.locator('#events').inner_text();p.locator('#filter').select_option('past');assert 'Rendez-vous passé fictif' in p.locator('#events').inner_text();assert 'Modification autre onglet' not in p.locator('#events').inner_text()
  p.get_by_role('link',name='Revenir aux actions').click();p.wait_for_url('**/index.html#activePulse');assert 'Modification autre onglet' in p.locator('#activePulseList').inner_text();p.screenshot(path=str(OUT/f'after-return-{w}.png'))
  assert not errors,errors;print(w,'priorité corrigée/terminée, chantier replanifié/terminé, rendez-vous déplacé, conflits et retours OK',flush=True);c.close()
 b.close()
