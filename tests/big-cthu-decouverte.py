from pathlib import Path
from urllib.parse import urlsplit,unquote
from playwright.sync_api import sync_playwright
import json,os
root=(Path(__file__).resolve().parents[1]/'public/big-cthu-decouverte').resolve()
output=Path(os.environ.get('SCREENSHOT_DIR','/tmp'))
URL='http://127.0.0.1:8122/big-cthu-decouverte/'
def local(route):
 u=urlsplit(route.request.url);path=(root/unquote(u.path).split('/big-cthu-decouverte/')[-1]).resolve()
 if u.hostname!='127.0.0.1' or (path!=root and root not in path.parents):return route.abort()
 if path.is_dir():path=path/'index.html'
 if not path.is_file() or route.request.resource_type=='media':return route.abort()
 route.fulfill(path=path)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox','--disable-background-networking'])
 for w,h in [(375,812),(844,375),(1280,800)]:
  c=b.new_context(viewport=dict(width=w,height=h),is_mobile=w<1000,has_touch=w<1000,service_workers='block',accept_downloads=True)
  c.route('**/*',local);p=c.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_default_timeout(10000);p.on('dialog',lambda d:d.accept())
  p.goto(URL,wait_until='domcontentloaded')
  assert p.evaluate('Object.keys(localStorage).length')==0
  p.screenshot(path=str(output/f'after-welcome-{w}.png'))
  # Sentinel is synthetic data from a different Big Cthu space. The preview
  # must never read it into its content or its export or modify it.
  p.evaluate("localStorage['big-cthu-v2-maison-v1']='FICTIF-SENTINEL-MUST-NOT-BE-READ'")
  def press(loc):
   loc.tap() if w<1000 else loc.press('Enter')
  press(p.locator('#discover'));p.locator('#catalogue').wait_for()
  assert p.locator('#activate').is_disabled()
  p.screenshot(path=str(output/f'after-choice-{w}.png'))
  for id in ['agenda','courses','maison']:p.locator(f'input[value="{id}"]').check()
  press(p.locator('#activate'));p.locator('#cockpit').wait_for()
  assert '3 outils actifs · 0 éléments' in p.locator('#summary').inner_text()
  assert p.locator('.module-card').count()==3
  p.screenshot(path=str(output/f'after-empty-{w}.png'))
  p.locator('#quick-card summary').click()
  def add(tool,title,date=''):
   press(p.locator(f'#modules a[href="#{tool}"]')) 
   p.locator('#tool').wait_for()
   p.locator('#item-title').fill(title)
   if date:p.locator('#item-date').fill(date)
   press(p.locator('#save-item'));p.locator('#items').get_by_text(title,exact=True).wait_for()
   press(p.locator('#tool .back'));p.locator('#cockpit').wait_for()
  add('agenda','Bibliothèque fictive','2026-12-27')
  add('courses','Pommes fictives')
  add('maison','Balcon fictif','2026-12-28')
  assert '3 éléments à faire' in p.locator('#summary').inner_text()
  assert p.locator('#daily-groups').get_by_text('Bibliothèque fictive').count()==1
  assert p.locator('#daily-groups').get_by_text('Balcon fictif').count()==1
  assert 'Pommes fictives' in p.locator('#modules').inner_text()
  assert p.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
  assert p.locator('#cockpit .summary-bar .secondary').bounding_box()['height']<=65
  p.screenshot(path=str(output/f'after-cockpit-{w}.png'))
  press(p.locator('#dock a[href="#courses"]'));p.locator('#tool').wait_for()
  press(p.get_by_role('button',name='Modifier Pommes fictives'));p.locator('#item-title').fill('Poires fictives');press(p.locator('#save-item'))
  press(p.get_by_role('button',name='Terminer Poires fictives'))
  assert '0 à faire · 1 terminé' in p.locator('#list-count').inner_text()
  p.locator('#filter').select_option('done');p.get_by_role('button',name='Rouvrir Poires fictives').wait_for()
  p.screenshot(path=str(output/f'after-courses-{w}.png'))
  press(p.get_by_role('button',name='Rouvrir Poires fictives'));p.locator('#filter').select_option('open')
  press(p.locator('#tool .back'));press(p.locator('#cockpit a[href="#catalogue"]').first)
  p.locator('input[value="courses"]').uncheck();press(p.locator('#activate'))
  assert p.locator('.module-card').count()==2
  p.reload(wait_until='domcontentloaded');assert p.locator('.module-card').count()==2
  press(p.locator('#cockpit a[href="#catalogue"]').first);p.locator('input[value="courses"]').check();press(p.locator('#activate'))
  assert 'Poires fictives' in p.locator('#modules').inner_text()
  # Verify data portability and no other-origin data.
  press(p.locator('#data-link'));p.locator('#data').wait_for()
  with p.expect_download() as downloaded:press(p.locator('#export'))
  path=downloaded.value.path();txt=path.read_text();saved=json.loads(txt)
  assert len(saved['items'])==3 and 'FICTIF-SENTINEL' not in txt
  p.locator('#import-file').set_input_files({'name':'other.json','mimeType':'application/json','buffer':b'{"version":1,"jobs":[]}'})
  p.locator('#import-info').get_by_text('Fichier refusé',exact=False).wait_for();assert p.locator('#restore').is_disabled()
  p.locator('#import-file').set_input_files({'name':'backup.json','mimeType':'application/json','buffer':txt.encode()})
  p.locator('#restore').wait_for();press(p.locator('#restore'));assert 'restaurée' in p.locator('#import-info').inner_text()
  assert p.evaluate("localStorage['big-cthu-v2-maison-v1']")=='FICTIF-SENTINEL-MUST-NOT-BE-READ'
  press(p.locator('#data .back'));p.locator('#cockpit').wait_for();assert p.locator('.module-card').count()==3
  assert p.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
  assert p.evaluate("!document.body.innerText.includes('FICTIF-SENTINEL')")
  # New browser context: it starts empty; restoration is explicit and portable.
  other=b.new_context(viewport=dict(width=w,height=h),is_mobile=w<1000,has_touch=w<1000,service_workers='block')
  other.route('**/*',local);q=other.new_page();q.on('dialog',lambda d:d.accept());q.goto(URL,wait_until='domcontentloaded')
  assert q.locator('#welcome').is_visible() and q.evaluate('Object.keys(localStorage).length')==0
  q.locator('#data-link').click();q.locator('#import-file').set_input_files({'name':'backup.json','mimeType':'application/json','buffer':txt.encode()})
  q.locator('#restore').click();q.locator('#data .back').click();q.locator('#cockpit').wait_for()
  assert 'Poires fictives' in q.locator('#modules').inner_text() and q.locator('.module-card').count()==3
  assert q.evaluate("Object.keys(localStorage).join()")=='big-cthu-decouverte-v1'
  other.close()
  assert not errors,errors
  print(w,'OK')
  c.close()
 b.close()
