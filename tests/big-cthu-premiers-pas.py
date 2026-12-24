"""Optional first-run guide: actual local tools, no sample data or external requests."""
import os,json,time
from pathlib import Path
from urllib.parse import urlsplit,unquote
from playwright.sync_api import sync_playwright
ROOT=Path(os.environ.get('BASELINE_ROOT',str(Path(__file__).resolve().parents[1]/'big-cthu-beta'))).resolve()
OUT=Path(os.environ.get('SHOT_DIR','/tmp'))
URL='http://127.0.0.1:8127/big-cthu-beta/index.html'
# The preview's recognized exercise keys must stay aligned with the actual Spartiate render rule.
if os.getenv('BASELINE')!='1':
 src=(ROOT/'spartiate.html').read_text();start=src.index('D=[',src.index('const E={'));days=json.JSONDecoder().raw_decode(src[start+2:])[0]
 expected=[['wheel' if row[0]=='wheel' else str(i) for i,row in enumerate(day[4])] for day in days]
 cockpit=(ROOT/'index.html').read_text();start=cockpit.index('const FIRST_GUIDE_SPARTIATE_IDS=')+len('const FIRST_GUIDE_SPARTIATE_IDS=')
 actual=json.JSONDecoder().raw_decode(cockpit[start:])[0]
 assert "e[0]==='wheel'?'wheel':i" in src and actual==expected and len(actual)==7
V='big-cthu-cockpit-view-v1';F='big-cthu-v2-favorites-v1';K='big-cthu-cockpit-active-v1';G='big-cthu-cockpit-guide-v1';A='big-cthu-v2-agenda-v1';T='big-cthu-v2-demo-tasks';S='big-cthu-kitchen-shopping-v1';R='big-cthu-spartiate-rythme-v1'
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
  def write(k,v,page=p):page.evaluate('([k,v])=>localStorage.setItem(k,JSON.stringify(v))',[k,v])
  def evidence(id):return p.locator('[data-first-evidence="'+id+'"]')
  def action(id):return p.locator('[data-first-action="'+id+'"]')
  def visible_private():return p.locator('a[href*="chatgpt.site"]:visible,a[href*="tournee-complete.html"]:visible,a[href*="idel-echeances.html"]:visible').count()
  p.locator('#cockpitViewLocal').click();assert visible_private()==0
  if os.getenv('BASELINE')=='1':
   print(w,'base : guide',p.locator('#localFirstGuide').count(),flush=True);c.close();continue
  assert p.locator('#firstGuideSteps').is_visible() and p.locator('#firstGuideSelection').inner_text().startswith('2 famille(s) proposées')
  for key in [G,K,F,A,T,S,R]:assert read(key) is None,key
  assert 'aucun enregistrement' in evidence('priority').inner_text() and 'aucun enregistrement' in evidence('agenda').inner_text()
  assert action('nutrition').count()==0
  p.locator('#localFirstGuide').scroll_into_view_if_needed();p.screenshot(path=str(OUT/f'guide-before-{w}.png'))
  # First explicit configuration uses the existing real toggle; no samples created.
  p.locator('#firstGuideKeep').click();assert read(K)==['agenda','budget'] and read(G)=='open'
  assert 'enregistrée' in p.locator('#firstGuideSelection').inner_text() and read(F) is None
  for key in [A,T,S,R]:assert read(key) is None
  # Real guided chooser adds two new families, then returns to actual actions.
  p.locator('#firstGuideChoose').click();assert p.locator('#localTentaclesForm').is_visible()
  p.locator('[data-family="nutrition"] input').check();p.locator('[data-family="sport"] input').check();p.locator('#localTentaclesSave').click()
  assert read(K)==['agenda','budget','nutrition','sport'] and read(G)=='open'
  assert p.evaluate('document.activeElement.dataset.firstAction')=='priority'
  assert action('nutrition').count()==1 and 'aucun enregistrement' in evidence('nutrition').inner_text()
  p.locator('#firstGuideActions').scroll_into_view_if_needed();p.screenshot(path=str(OUT/f'guide-choices-{w}.png'))
  # Actual module entry with a real synthetic record, not a wizard phantom.
  start=time.monotonic();action('nutrition').click();p.wait_for_url('**/kitchen.html#courses');p.locator('#name').fill('Pomme fictive');p.locator('#group').select_option('La Vie Claire · frais');p.locator('#add button').click()
  shop=read(S);assert len(shop)==1 and shop[0]['name']=='Pomme fictive';p.goto(URL,wait_until='domcontentloaded')
  assert p.locator('#firstGuideSteps').is_visible() and '1 article(s)' in evidence('nutrition').inner_text() and read(A) is None
  print(w,'premier produit réel en 4 gestes; secondes scriptées',round(time.monotonic()-start,2),flush=True)
  action('agenda').click();p.wait_for_url('**/agenda.html#form');p.locator('#title').fill('Bibliothèque fictive');p.locator('#date').fill('2026-12-29');p.locator('#form button[type="submit"]').click();event=read(A);assert len(event)==1
  p.goto(URL,wait_until='domcontentloaded');assert '1 événement(s)' in evidence('agenda').inner_text()
  # Counterexample from independent review: no matching checkbox in the real program.
  bad={'mode':'manual','position':0,'checks':{'00':{'fake':True}}};write(R,bad);p.reload();assert 'illisibles' in evidence('sport').inner_text() and read(R)==bad
  action('sport').click();p.wait_for_url('**/spartiate.html#sp-entry');p.locator('#sp-entry-combat').click();assert p.locator('#list input[type=checkbox]:checked').count()==0;p.locator('#sp-combat-dialog').press('Escape')
  p.goto(URL,wait_until='domcontentloaded')
  for checks in [{'0':{'fake':True}},{'0':{'wheel':True}},{'2':{'5':True}},{'3':{'0':True}},{'84':{'0':True}},{'00':{'0':True}},{'0':{'0':1}}]:
   bad={'mode':'manual','position':0,'checks':checks};write(R,bad);p.reload();assert 'illisibles' in evidence('sport').inner_text() and read(R)==bad
  p.evaluate('k=>localStorage.removeItem(k)',R);p.reload();assert 'aucun enregistrement' in evidence('sport').inner_text()
  # A real routine exercise through the existing game-style flow; count only persisted checks.
  action('sport').click();p.wait_for_url('**/spartiate.html#sp-entry');p.locator('#sp-entry-combat').click();assert p.locator('#sp-combat-dialog').is_visible();p.locator('#list input[type=checkbox]').first.check();rhythm=read(R);assert any(rhythm['checks']['0'].values());p.locator('#sp-combat-dialog').press('Escape')
  p.goto(URL,wait_until='domcontentloaded');assert '1 case(s) cochée(s)' in evidence('sport').inner_text()
  action('priority').click();p.locator('#newtask').fill('Appel fictif');p.locator('#prioritySave').click();assert len(read(T))==1 and '1 priorité(s)' in evidence('priority').inner_text()
  p.locator('#firstGuideEvidence').evaluate('e=>e.scrollIntoView({block:"center",behavior:"instant"})');p.wait_for_timeout(120);p.screenshot(path=str(OUT/f'guide-evidence-{w}.png'))
  # Other counters count validated unique rows, never arbitrary keys or malformed entries.
  tasks=read(T);invalidtasks=[tasks[0],dict(tasks[0],unknown=True)];write(T,invalidtasks);p.reload();assert 'illisibles' in evidence('priority').inner_text() and read(T)==invalidtasks
  write(T,tasks);invalidshop=[dict(shop[0],group='Groupe fictif inconnu')];write(S,invalidshop);p.reload();assert 'illisibles' in evidence('nutrition').inner_text() and read(S)==invalidshop;invalidshop=[dict(shop[0],id='x'*101)];write(S,invalidshop);p.reload();assert 'illisibles' in evidence('nutrition').inner_text() and read(S)==invalidshop;write(S,shop);p.reload()
  # Existing invalid data is never counted or overwritten; a date invalid in calendar is rejected.
  malformed=[dict(event[0],date='2026-02-31')];write(A,malformed);p.reload();assert 'illisibles' in evidence('agenda').inner_text() and read(A)==malformed
  write(A,event);p.reload();assert '1 événement(s)' in evidence('agenda').inner_text()
  # Close/reload/open and view changes remain reversible with all real local data preserved.
  p.locator('#firstGuideDone').click();assert read(G)=='closed' and p.locator('#firstGuideSteps').is_hidden();p.reload();assert p.locator('#firstGuideSteps').is_hidden()
  p.locator('#firstGuideToggle').click();assert read(G)=='open' and p.locator('#firstGuideSteps').is_visible()
  p.locator('#cockpitViewFull').click();assert p.locator('#localFirstGuide').is_hidden();p.locator('#cockpitViewLocal').click();assert visible_private()==0 and '1 article(s)' in evidence('nutrition').inner_text()
  # Inactive family is not offered or counted in the guide; saved records still present.
  p.locator('#firstGuideChoose').click();p.locator('[data-family="agenda"] input').uncheck();p.locator('#localTentaclesSave').click();assert evidence('agenda').count()==0 and read(A)==event
  # Preferences round-trip in actual V27 backup, old file without guide leaves current setting.
  p.locator('#cockpitLocalWelcome a[href="./sauvegardes.html"]').click();p.wait_for_url('**/sauvegardes.html')
  with p.expect_download() as downloaded:p.locator('#export').click()
  file=downloaded.value.path();payload=json.loads(file.read_text());assert payload['cockpitGuide']=='open'
  p.locator('#restoreOptions > summary').click();write(G,'closed');old=dict(payload);old.pop('cockpitGuide')
  p.locator('#file').set_input_files(dict(name='ancien.json',mimeType='application/json',buffer=json.dumps(old).encode()));p.wait_for_function('document.querySelector("#preview").textContent.includes("Fichier valide")');p.locator('#consent').check();p.locator('#restore').click();assert read(G)=='closed'
  p.locator('#file').set_input_files(file);p.wait_for_function('document.querySelector("#preview").textContent.includes("Fichier valide")');p.locator('#consent').check();p.locator('#restore').click();assert read(G)=='open' and read(A)==event and len(read(T))==1
  # Existing configured user without preference is not interrupted; no automatic write.
  p.evaluate('k=>localStorage.removeItem(k)',G);p.goto(URL,wait_until='domcontentloaded');assert p.locator('#firstGuideSteps').is_hidden() and read(G) is None
  p.locator('#firstGuideToggle').click();assert p.locator('#firstGuideSteps').is_visible();p.evaluate('k=>localStorage.setItem(k,"invalid")',G);p.reload();assert p.locator('#firstGuideToggle').is_disabled() and p.evaluate('k=>localStorage.getItem(k)',G)=='invalid'
  assert not errors,errors;print(w,'guide réel, 4 modules, données invalides, désactivation, choix historique et sauvegarde OK',flush=True);c.close()
 b.close()
