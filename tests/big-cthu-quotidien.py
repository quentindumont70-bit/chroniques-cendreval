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
  shop='big-cthu-kitchen-shopping-v1';rhythm='big-cthu-spartiate-rythme-v1'
  def read(k):return p.evaluate('k=>JSON.parse(localStorage.getItem(k))',k)
  assert p.locator('#dailyResume').is_hidden()
  p.locator('#favoriteSettings > summary').click();p.locator('[data-favorite="kitchen"] input').check();p.locator('#favoriteGuideTabs button').filter(has_text='Loisirs et passions').click();p.locator('[data-favorite="spartiate"] input').check();p.locator('#favoriteGuideSave').click()
  cards=p.locator('#dailyResume a');assert cards.count()==2 and 'Créer ma vraie liste' in cards.first.inner_text();assert read(shop) is None and read(rhythm) is None
  p.screenshot(path=str(OUT/f'after-cockpit-{w}.png'))
  cards.first.click();p.wait_for_url('**/kitchen.html#courses');assert '0 / 0 articles' in p.locator('#count').inner_text();assert read(shop) is None
  assert '35 aliments' in p.locator('#shopStarting').inner_text();print(w,'premier champ courses y',p.locator('#name').bounding_box()['y'],flush=True)
  p.screenshot(path=str(OUT/f'after-kitchen-{w}.png'))
  p.locator('#name').fill('Fruits test');p.locator('#group').select_option('La Vie Claire · frais');p.locator('#add button').click();assert len(read(shop))==1 and read(shop)[0]['name']=='Fruits test'
  p.locator('a[href="./index.html"]').first.click();p.wait_for_url('**/index.html');assert '1 article à acheter' in cards.first.inner_text()
  cards.first.click();p.wait_for_url('**/kitchen.html#courses');p.locator('#groups input[type=checkbox]').first.check();assert read(shop)[0]['done']
  old=read(shop);p.once('dialog',lambda d:d.dismiss());p.locator('#restoreBase').click();assert read(shop)==old
  p.once('dialog',lambda d:d.accept());p.locator('#restoreBase').click();assert len(read(shop))==36 and read(shop)[0]==old[0]
  p.reload();assert len(read(shop))==36
  p.locator('a[href="./index.html"]').first.click();p.wait_for_url('**/index.html');assert '35 articles à acheter' in cards.first.inner_text()
  # Une session de recette démarre dans la vraie interface; le cockpit ne révèle ni ne crée de recette.
  cards.first.click();p.wait_for_url('**/kitchen.html#courses');p.locator('#tabRecipes').click();p.locator('#recipes details summary').first.click();p.locator('#recipes details').first.get_by_role('button',name='Cuisiner',exact=True).click();p.wait_for_url('**/kitchen.html#cook');p.locator('#cookNext').click();cookkey='big-cthu-kitchen-cook-v1';session=read(cookkey);assert session['step']==1
  p.locator('a[href="./index.html"]').first.click();p.wait_for_url('**/index.html');assert 'étape 2' in cards.filter(has_text='Cuisine').inner_text();cards.filter(has_text='Cuisine').click();p.wait_for_url('**/kitchen.html#cook');assert read(cookkey)==session and 'ÉTAPE 2' in p.locator('#cookCount').inner_text();p.screenshot(path=str(OUT/f'after-cook-{w}.png'))
  p.locator('a[href="./index.html"]').first.click();p.wait_for_url('**/index.html')
  cards.filter(has_text='Spartiate').click();p.wait_for_url('**/spartiate.html#sp-entry');assert read(rhythm) is None
  p.screenshot(path=str(OUT/f'after-spartiate-{w}.png'));p.locator('#sp-entry-combat').click();assert p.locator('#sp-combat-dialog').is_visible();p.locator('#list input[type=checkbox]').first.check();assert read(rhythm)['position']==0 and any(read(rhythm)['checks']['0'].values());p.locator('#sp-combat-dialog').press('Escape')
  p.locator('a[href="./index.html"]').first.click();p.wait_for_url('**/index.html');assert 'semaine 1' in cards.filter(has_text='Spartiate').inner_text();before=read(rhythm)
  cards.filter(has_text='Spartiate').click();p.wait_for_url('**/spartiate.html#sp-entry');assert 'Reprendre en mode combat' in p.locator('#sp-entry-combat').inner_text();assert read(rhythm)==before
  p.locator('a[href="./index.html"]').first.click();p.wait_for_url('**/index.html');p.locator('#favoriteSettings > summary').click();p.locator('#favoriteGuideTabs button').filter(has_text='Loisirs et passions').click();p.locator('[data-favorite="spartiate"] input').uncheck();p.locator('#favoriteGuideSave').click();assert cards.filter(has_text='Spartiate').count()==0 and read(rhythm)==before
  # older saved list survives, including extra field; corrupted storage does not get overwritten
  old=[dict(id='old',group='Boucher',name='Article historique fictif',done=False,extra='preserved')];p.evaluate('([k,v])=>localStorage.setItem(k,JSON.stringify(v))',[shop,old]);p.reload();assert '1 article à acheter' in cards.first.inner_text();cards.first.click();p.wait_for_url('**/kitchen.html#courses');assert read(shop)==old
  p.evaluate('k=>localStorage.setItem(k,"broken")',shop);p.reload();assert p.evaluate('k=>localStorage.getItem(k)',shop)=='broken';assert 'illisible' in p.locator('#status').inner_text().lower()
  assert not errors,errors
  print(w,'nouveau + ancien + modèle + reprise Spartiate + retrait raccourci OK',flush=True);c.close()
 b.close()
