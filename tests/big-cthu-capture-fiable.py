"""Actual daily capture to Agenda/Priorities, with synthetic records only."""
import os,json
from pathlib import Path
from urllib.parse import urlsplit,unquote
from playwright.sync_api import sync_playwright
ROOT=(Path(__file__).resolve().parents[1]/'big-cthu-beta').resolve()
OUT=Path(os.environ.get('SHOT_DIR','/tmp'))
BASE='http://127.0.0.1:8127/big-cthu-beta/'
C='big-cthu-v2-inbox-v1';A='big-cthu-v2-agenda-v1';T='big-cthu-v2-demo-tasks';M='big-cthu-v2-maison-v1'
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
  p=c.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_default_timeout(12000);p.goto(BASE+'index.html')
  p.locator('#cockpitViewLocal').click();assert p.locator('#localCaptureStart').is_visible();p.screenshot(path=str(OUT/f'capture-entry-{w}.png'))
  p.locator('#localCaptureStart').click();p.wait_for_url('**/capture.html')
  q=c.new_page();q.on('pageerror',lambda e:errors.append(str(e)));q.goto(BASE+'capture.html')
  def read(k,page=None):return (page or p).evaluate('k=>JSON.parse(localStorage.getItem(k))',k)
  def write(k,v,page=None):(page or p).evaluate('([k,v])=>localStorage.setItem(k,JSON.stringify(v))',[k,v])
  def find(title,page=None):return (page or p).locator('#list .item').filter(has_text=title)
  def submit(title,target='inbox',due='',page=None,notes=''):
   page=page or p
   if not page.locator('#captureMore').evaluate('e=>e.open'):page.locator('#captureMore > summary').click()
   page.locator('#target').select_option(target);page.locator('#due').fill(due);page.locator('#notes').fill(notes);page.locator('#title').fill(title);page.locator('#capture-submit').click()
  # A genuinely stale tab refuses overwrite, draft survives refresh.
  q.locator('#title').fill('Déclaration B fictive')
  p.locator('#title').fill('Déclaration A fictive');p.locator('#capture-submit').click()
  q.locator('#capture-submit').click();assert q.locator('#title').input_value()=='Déclaration B fictive' and len(read(C))==1 and read(C)[0]['title']=='Déclaration A fictive'
  assert 'changé ailleurs' in q.locator('#capture-storage-status').inner_text() and q.locator('#capture-storage').evaluate('e=>e.getBoundingClientRect().top>=0&&e.getBoundingClientRect().bottom<=innerHeight+1');q.screenshot(path=str(OUT/f'capture-conflict-{w}.png'))
  q.locator('#capture-reload').click();assert q.locator('#title').input_value()=='Déclaration B fictive';q.locator('#capture-submit').click();assert sorted(x['title'] for x in read(C))==['Déclaration A fictive','Déclaration B fictive']
  p.close();p=q
  # Oversized title kept as capture; never poisons Agenda.
  long='x'*130;submit(long,'agenda','2026-12-29',p);assert read(A) is None and read(C)[0]['status']=='new'
  assert '120 caractères' in p.locator('#capture-form-status').inner_text();p.screenshot(path=str(OUT/f'capture-too-long-{w}.png'))
  find(long).get_by_role('button',name='Modifier').click();p.locator('#title').fill('Bibliothèque fictive');p.locator('#capture-submit').click()
  find('Bibliothèque fictive').get_by_role('button',name='Ajouter à Agenda').click();agenda=read(A);assert len(agenda)==1 and agenda[0]['title']=='Bibliothèque fictive' and read(C)[0]['status']=='sent'
  link=p.locator('#capture-form-status a').get_by_text('Ouvrir le rendez-vous');assert 'event='+agenda[0]['id'] in link.get_attribute('href')
  assert p.locator('#capture-form-status').evaluate('e=>e.getBoundingClientRect().top>=0&&e.getBoundingClientRect().bottom<=innerHeight+1');p.screenshot(path=str(OUT/f'capture-transfer-{w}.png'));link.click();p.wait_for_url('**/agenda.html#event=*');assert p.locator('#eventFeedback').inner_text()=='' or 'illisible' not in p.locator('#eventFeedback').inner_text();assert 'Bibliothèque fictive' in p.locator('#events').inner_text()
  p.goto(BASE+'capture.html')
  # New priority auto-transfer, exact link and idempotent retry of partially recorded send.
  submit('Appel fictif','task','2026-12-29',page=p,notes='Détail fictif conservé');assert 'Seul le titre' in p.locator('#capture-form-status').inner_text() and read(C)[0]['notes']=='Détail fictif conservé';task=read(T);assert len(task)==1 and read(C)[0]['status']=='sent'
  p.locator('#capture-form-status a').get_by_text('Ouvrir la priorité').click();p.wait_for_url('**/index.html#priority-*');assert p.locator('#priority-'+task[0]['id']).is_visible() and task[0]['text'] in p.locator('#priority-'+task[0]['id']).inner_text()
  p.goto(BASE+'capture.html');pending=read(C);pending[0]['status']='new';write(C,pending);p.reload();find('Appel fictif').get_by_role('button',name='Envoyer aux priorités').click();assert read(T)==task and read(C)[0]['status']=='sent'
  # Independent review reproduction: date A written to Agenda, capture-status write fails.
  submit('Date partielle fictive','agenda',page=p);partial=read(C)[0];assert partial['due']=='' and partial['status']=='new'
  p.evaluate('''([key,id])=>{const original=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k===key&&JSON.parse(v).some(r=>r.id===id&&r.status==="sent")){Storage.prototype.setItem=original;throw new DOMException("Test fictif de quota","QuotaExceededError")}return original.call(this,k,v)}}''',[C,partial['id']])
  item=find('Date partielle fictive');item.locator('input[type=date]').fill('2026-12-27');item.get_by_role('button',name='Ajouter à Agenda').click()
  linked=[row for row in read(A) if row.get('captureId')==partial['id']];assert len(linked)==1 and linked[0]['date']=='2026-12-27' and read(C)[0]['status']=='new' and read(C)[0]['due']==''
  item=find('Date partielle fictive');item.locator('input[type=date]').fill('2026-12-28');item.get_by_role('button',name='Ajouter à Agenda').click()
  assert read(C)[0]['status']=='new' and read(C)[0]['due']=='' and [row for row in read(A) if row.get('captureId')==partial['id']]==linked
  assert 'ancien contenu différent' in p.locator('#capture-form-status').inner_text() and linked[0]['id'] in p.locator('#capture-form-status a').get_by_text('Voir le rendez-vous déjà lié',exact=False).get_attribute('href')
  p.screenshot(path=str(OUT/f'capture-divergence-{w}.png'));p.reload();item=find('Date partielle fictive');assert item.locator('input[type=date]').input_value()=='2026-12-27';item.get_by_role('button',name='Ajouter à Agenda').click()
  assert read(C)[0]['status']=='sent' and read(C)[0]['due']=='2026-12-27' and [row for row in read(A) if row.get('captureId')==partial['id']]==linked
  # Restore an old partial capture with different destination; do not make a new linked priority.
  originalC=read(C);changed=[dict(x,target='task',title='Titre divergent fictif',status='new') if x['id']==partial['id'] else x for x in originalC];write(C,changed);p.reload();find('Titre divergent fictif').get_by_role('button',name='Envoyer aux priorités').click()
  assert read(T)==task and read(C)==changed and 'autre destination' in p.locator('#capture-form-status').inner_text()
  assert linked[0]['id'] in p.locator('#capture-form-status a').get_by_text('Voir le rendez-vous déjà lié',exact=False).get_attribute('href')
  # Different notes in the same Agenda capture are a conflict; existing row must not be changed.
  changed=[dict(x,notes='Notes divergentes fictives',status='new') if x['id']==partial['id'] else x for x in originalC];write(C,changed);p.reload();find('Date partielle fictive').get_by_role('button',name='Ajouter à Agenda').click()
  assert read(C)==changed and [row for row in read(A) if row.get('captureId')==partial['id']]==linked and 'ancien contenu différent' in p.locator('#capture-form-status').inner_text()
  write(C,originalC);p.reload()
  # Captured legacy malformed date is editable; never transferred until a real date is entered.
  pending=read(C);pending.insert(0,dict(id='legacy-date-fictive',title='Ancien rendez-vous fictif',target='agenda',due='2026-02-31',notes='',status='new',createdAt='2026-12-24T09:00:00Z'));write(C,pending);p.reload()
  item=find('Ancien rendez-vous fictif');assert 'Échéance à vérifier' in item.inner_text();item.locator('input[type=date]').fill('2026-12-30');item.get_by_role('button',name='Ajouter à Agenda').click();assert len(read(A))==3 and read(A)[0]['date']=='2026-12-30'
  # Invalid destination is not overwritten; capture retained. Repair fixture then explicit retry.
  good=read(A);invalid=[dict(good[0],title='x'*121)];write(A,invalid);submit('Réservation fictive','agenda','2026-12-31',p);assert read(A)==invalid and read(C)[0]['status']=='new' and 'reste à traiter' in p.locator('#capture-form-status').inner_text()
  write(A,good);find('Réservation fictive').get_by_role('button',name='Ajouter à Agenda').click();assert len(read(A))==4 and read(C)[0]['status']=='sent'
  # Long notes do not get silently truncated to the destination limit.
  previous=read(A);longnote='n'*801;submit('Notes longues fictives','agenda','2026-12-31',p,notes=longnote);assert read(A)==previous and read(C)[0]['notes']==longnote and read(C)[0]['status']=='new' and '800 caractères' in p.locator('#capture-form-status').inner_text()
  # A category without a transfer does not claim a new module record.
  submit('Fenêtre fictive','maison',page=p);assert read(M) is None and read(C)[0]['status']=='new' and 'aucun transfert automatique' in p.locator('#capture-form-status').inner_text()
  # Previously corrupt source cannot be silently filtered/truncated on the next save.
  goodC=read(C);bad=[goodC[0],dict(id='bad-fictive',target='garbage',title='Fictif',status='new')];write(C,bad);p.reload();assert p.locator('#capture-submit').is_disabled() and 'illisibles' in p.locator('#capture-storage-status').inner_text() and read(C)==bad
  write(C,goodC);p.locator('#capture-reload').click();assert not p.locator('#capture-submit').is_disabled() and read(C)==goodC
  # Data remains visible via actual cockpit recovery and last captures.
  p.goto(BASE+'index.html');p.locator('#cockpitLocalWelcome a[href="#activePulse"]').click();p.locator('#activePulse').wait_for();assert 'Fenêtre fictive' in p.locator('#activePulse').inner_text()
  assert not errors,errors;print(w,'capture directe, conflit brouillon, agenda protégé, liens exacts, reprise/déduplication, date legacy, classement et corruption OK',flush=True);c.close()
 b.close()
