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
  c=b.new_context(viewport=dict(width=w,height=h),is_mobile=w<1000,has_touch=w<1000,service_workers='block',timezone_id='Europe/Paris',accept_downloads=True);c.route('**/*',route_local)
  p=c.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_default_timeout(12000);p.clock.install(time=datetime(2026,12,24,9,0,tzinfo=timezone.utc));p.goto(URL,wait_until='domcontentloaded')
  p.locator('#favoriteSettings > summary').click();p.locator('[data-favorite="maison"] input').check();p.locator('#favoriteGuideTabs button').filter(has_text='Loisirs et passions').click();p.locator('[data-favorite="wow-companion"] input').check();p.locator('#favoriteGuideSave').click()
  p.locator('#favoriteLinks a').filter(has_text='Maison').click();p.wait_for_url('**/maison.html')
  p.locator('[data-collectes-next] .cthu-collecte-row').first.wait_for()
  if os.getenv('BASELINE')=='1':
   print(w,'Maison',p.locator('#collectes').inner_text()[:250],flush=True);p.screenshot(path=str(OUT/f'before-maison-{w}.png'))
   p.locator('a.back').click();p.locator('#favoriteLinks a').filter(has_text='La Binch · WoW Forever').click();p.wait_for_url('**/binch/')
   p.locator('#binch-first-visit').wait_for();print(w,'WoW welcome y',p.locator('#binch-first-visit').bounding_box()['y'],'first next y',p.locator('#next').bounding_box()['y'],flush=True)
   p.screenshot(path=str(OUT/f'before-wow-{w}.png'))
   p.locator('[data-race="Humain"]').click();p.locator('#next').click();p.locator('[data-classe="Mage"]').click();p.locator('#next').click();p.locator('#next').click()
   p.locator('#binch-play-today').wait_for()
   print(w,'WoW first play y',p.locator('#binch-play-today').bounding_box()['y'],'objective y',p.locator('#binch-personal-objectives').bounding_box(),flush=True)
   p.screenshot(path=str(OUT/f'before-wow-hub-{w}.png'))
  else:
   key='big-cthu-v2-collectes-reglage-v1'
   def pref():return p.evaluate("JSON.parse(localStorage.getItem('"+key+"'))")
   source=p.locator('[data-collectes-source]')
   assert 'Calendrier non configuré' in source.inner_text()
   assert 'pas une collecte attribuée' in source.inner_text()
   assert pref() is None
   historic=p.locator('[data-collectes-next] .cthu-collecte-row').all_inner_texts()
   assert '24 décembre' in historic[0] and '28 décembre' in historic[1]
   p.screenshot(path=str(OUT/f'after-maison-{w}.png'))
   p.locator('[data-collectes-activate]').click();assert pref()['mode']=='official'
   assert 'activés' in source.inner_text()
   p.locator('a.back').click();p.wait_for_function("document.querySelector('[data-collectes-source]')?.textContent.includes('activés')")
   p.locator('a[href="./maison.html#collectesReglage"]').click();p.wait_for_url('**/maison.html#collectesReglage')
   settings=p.locator('#collectesReglage');p.wait_for_function("document.querySelector('#collectesReglage')?.open")
   form=p.locator('[data-collectes-form]')
   form.locator('[name="orduresDate"]').fill('2026-12-25');form.locator('[name="orduresInterval"]').select_option('7')
   form.locator('[name="triDate"]').fill('2026-12-29');form.locator('[name="triInterval"]').select_option('14')
   form.locator('button[type="submit"]').click()
   assert pref()['mode']=='manual';manual=pref()['manual'];assert 'rythme manuel' in source.inner_text()
   assert '25 décembre' in p.locator('[data-collectes-next] .cthu-collecte-row').first.inner_text()
   assert '29 décembre' in p.locator('[data-collectes-next] .cthu-collecte-row').last.inner_text()
   assert p.locator('[data-collectes-official-details]').is_hidden()
   p.locator('#collectes').screenshot(path=str(OUT/f'manual-maison-{w}.png'))
   p.locator('a.back').click();p.wait_for_function("document.querySelector('[data-collectes-source]')?.textContent.includes('rythme manuel')")
   p.locator('a[href="./maison.html#collectesReglage"]').click();p.wait_for_function("document.querySelector('#collectesReglage')?.open");p.locator('[data-collectes-hide]').click()
   assert pref()['mode']=='off' and pref()['manual']==manual
   p.locator('a.back').click();p.wait_for_function("document.querySelector('[data-collectes-source]')?.textContent.includes('masquées')");assert p.locator('[data-collectes-next] .cthu-collecte-row').count()==0
   p.locator('a[href="./maison.html#collectesReglage"]').click();p.wait_for_function("document.querySelector('#collectesReglage')?.open");assert p.locator('[name="orduresDate"]').input_value()=='2026-12-25'
   p.locator('[data-collectes-form] button[type="submit"]').click();assert pref()['mode']=='manual' and pref()['manual']==manual
   # Compare the preserved historical dates after explicit return.
   p.locator('[data-collectes-official]').click();assert pref()['mode']=='official' and pref()['manual']==manual
   rows=p.locator('[data-collectes-next] .cthu-collecte-row').all_inner_texts()
   assert all(a.replace('Aperçu · ','')==b for a,b in zip(historic,rows))
   assert p.evaluate("localStorage.getItem('big-cthu-v2-maison-v1')") is None
   # Stale edits never overwrite a newer setting.
   p.locator('[name="orduresDate"]').fill('2026-12-26')
   old=pref();modified={**old,'mode':'off'}
   p.evaluate("(v)=>localStorage.setItem('"+key+"',JSON.stringify(v))",modified)
   p.locator('[data-collectes-form] button[type="submit"]').click()
   assert pref()==modified and 'changé ailleurs' in p.locator('[data-collectes-settings-status]').inner_text()
   p.locator('[data-collectes-reload]').click();p.locator('[data-collectes-official]').click()
   # Genuine existing Coffre export/import, including the selected WoW shortcut and new optional cadence.
   p.goto(URL.replace('index.html','sauvegardes.html'),wait_until='domcontentloaded')
   with p.expect_download() as downloaded:p.locator('#export').click()
   backup=json.loads(downloaded.value.path().read_text());assert backup['favorites']==['tour','agenda','budget','maison','wow-companion']
   assert backup['collectes']['mode']=='official' and backup['collectes']['manual']==manual
   def restore(backup):
    if not p.locator('#restoreOptions').evaluate('e=>e.open'):p.locator('#restoreOptions summary').click()
    p.locator('#file').set_input_files({'name':'test.json','mimeType':'application/json','buffer':json.dumps(backup).encode()})
    p.wait_for_function("document.querySelector('#preview')?.textContent.includes('Fichier valide')")
    p.locator('#consent').check();p.locator('#restore').click()
    p.wait_for_function("document.querySelector('#preview')?.textContent.includes('Restauration réussie')")
   p.evaluate("(v)=>localStorage.setItem('"+key+"',JSON.stringify(v))",modified)
   old_backup={k:v for k,v in backup.items() if k!='collectes'};restore(old_backup);assert pref()==modified
   restore({'app':'big-cthu-v2-backup','version':1,'tasks':[],'jobs':[]});assert pref()==modified
   assert p.evaluate("JSON.parse(localStorage['big-cthu-v2-favorites-v1'])")==backup['favorites']
   p.evaluate("localStorage.setItem('big-cthu-v2-favorites-v1','[\"agenda\"]')")
   restore(backup);assert pref()==backup['collectes'] and p.evaluate("JSON.parse(localStorage['big-cthu-v2-favorites-v1'])")==backup['favorites']
   p.goto(URL,wait_until='domcontentloaded')
   p.locator('#favoriteLinks a').filter(has_text='La Binch · WoW Forever').click();p.wait_for_url('**/binch/')
   p.locator('#binch-first-visit').wait_for()
   welcome_y=p.locator('#binch-first-visit').bounding_box()['y'];next_y=p.locator('#next').bounding_box()['y']
   assert welcome_y<next_y;assert 'Aucun compte externe' in p.locator('#binch-first-visit').inner_text()
   p.screenshot(path=str(OUT/f'after-wow-{w}.png'))
   p.locator('[data-race="Humain"]').click();p.locator('#next').click();p.locator('[data-classe="Mage"]').click();p.locator('#next').click();p.locator('#next').click()
   first=p.locator('#binch-play-first');first.wait_for()
   p.wait_for_function("()=>{const r=document.querySelector('#binch-play-first').getBoundingClientRect();return r.top>=0&&r.top<innerHeight*2}")
   y=first.bounding_box()['y'];print(w,'welcome y',round(welcome_y),'first gesture y',round(y),flush=True)
   p.screenshot(path=str(OUT/f'after-wow-hub-{w}.png'))
   assert p.evaluate("localStorage.getItem('grimoire.bridge.last')") is None
   assert 'Renseigne ton nom' in first.inner_text()
   first.locator('#binch-play-first-action').click()
   p.wait_for_function("document.activeElement?.id==='pseudo'")
   p.locator('#pseudo').fill('PersonnageFictif')
   p.wait_for_function("document.querySelector('#binch-play-first-action').textContent.includes('objectif')")
   first.locator('#binch-play-first-action').click()
   form=p.locator('#binch-objective-form');form.wait_for()
   p.wait_for_function("document.activeElement?.name==='title'")
   assert p.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('binch.custom.objectives')).length")==0
   form.locator('input[name="title"]').fill('Objectif local fictif')
   form.locator('button[type="submit"]').click()
   assert 'Objectif local fictif' in p.locator('#binch-objective-list').inner_text()
   first.locator('#binch-play-first-route').click()
   route=p.locator('#bq-route');route.wait_for();picker=route.get_by_label('Étape à prévoir')
   assert 'Objectif local fictif' in picker.inner_text()
   route.get_by_role('button',name='Inclure',exact=True).click()
   p.wait_for_function("document.querySelector('#binch-play-first-title').textContent==='Mon prochain geste de route'")
   assert 'Objectif local fictif' in first.inner_text()
   first.locator('#binch-play-first-route').click()
   assert route.locator('.bq-follow').is_visible()
   assert p.evaluate("localStorage.getItem('grimoire.bridge.last')") is None
   assert p.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('binch.queue.v1.')).length")==1
   assert not errors,errors
   print(w,'Maison aperçu/activation/manuelle/masquage/reprise + WoW profil réel/objectif local/route, OK',flush=True)
  c.close()
 b.close()
