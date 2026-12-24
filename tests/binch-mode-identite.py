"""Fresh cockpit to Maison and La Binch. Synthetic local profiles only; block external/media."""
import os,json
from datetime import datetime,timezone
from pathlib import Path
from urllib.parse import urlsplit,unquote
from playwright.sync_api import sync_playwright
ROOT=Path(os.environ.get('BASELINE_ROOT',str(Path(__file__).resolve().parents[1])))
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
  c=b.new_context(viewport=dict(width=w,height=h),is_mobile=w<1000,has_touch=w<1000,service_workers='block',locale='fr-FR',timezone_id='Europe/Paris');c.route('**/*',route_local)
  p=c.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_default_timeout(12000);p.clock.install(time=datetime(2026,12,24,9,0,tzinfo=timezone.utc));p.goto('http://127.0.0.1:8129/binch/',wait_until='domcontentloaded');state=dict(onboarded=True,data=dict(pseudo='Demo',realm='Royaume A',level='12',zone='Zone manuelle A'),race='Humain',classe='Mage');last=dict(name='Demo',realm='Royaume A',level=12,zone='Zone capture A',xp=55,xpMax=100,queueProfile=['Humain','Mage'],capturedAt='2026-12-24T08:00:00Z');old='binch.play-session.v2:'+json.dumps(['demo',12],separators=(',',':'));oldValue=json.dumps(dict(done=dict(route=True,jobs=True)));p.evaluate('([s,l,k,v])=>{localStorage.setItem("grimoire.hub.v3",JSON.stringify(s));localStorage.setItem("grimoire.bridge.last",JSON.stringify(l));localStorage.setItem(k,v)}',[state,last,old,oldValue]);
  def read(k):return p.evaluate('k=>localStorage.getItem(k)',k)
  def open_check():
   p.locator('#binch-play-today details > summary').click();p.locator('#binch-play-check-route').wait_for()
  def switch(realm,zone,classe='Mage'):
   state['data']['realm']=realm;state['data']['zone']=zone;state['classe']=classe;p.evaluate('s=>localStorage.setItem("grimoire.hub.v3",JSON.stringify(s))',state);p.reload(wait_until='domcontentloaded');open_check()
  def key(realm,classe='Mage'):return 'binch.play-session.v3:'+json.dumps(['demo',realm.lower(),'Humain',classe,12],ensure_ascii=False,separators=(',',':'))
  p.reload(wait_until='domcontentloaded');open_check();p.locator('#binch-home-xp').wait_for(state='attached')
  if os.getenv('BASELINE')=='1':
   p.locator('#binch-play-check-route').check();switch('Royaume B','Zone manuelle B');print(w,'baseline B',p.locator('#binch-play-character').inner_text(),'check',p.locator('#binch-play-check-route').is_checked(),'XP',p.locator('#binch-home-xp').inner_text()[:100],flush=True);c.close();continue
  assert 'Royaume A' in p.locator('#binch-play-character').inner_text() and 'Zone capture A' in p.locator('#binch-play-character').inner_text();assert '55' in p.locator('#binch-home-xp').inner_text();assert not p.locator('#binch-play-check-route').is_checked();assert 'Anciennes coches conservées' in p.locator('#binch-play-check-status').inner_text();assert read(key('Royaume A')) is None
  p.locator('#binch-play-check-route').check();assert json.loads(read(key('Royaume A')))['done']['route'];assert read(old)==oldValue
  switch('Royaume B','Zone manuelle B');assert 'Royaume B' in p.locator('#binch-play-character').inner_text() and 'Zone manuelle B' in p.locator('#binch-play-character').inner_text();assert 'Zone capture A' not in p.locator('#binch-home-zone').inner_text();p.wait_for_function("document.querySelector('#binch-home-xp')?.textContent.includes('Progression manuelle')");assert 'non attribuée' in p.locator('#binch-play-status').inner_text();assert not p.locator('#binch-play-check-route').is_checked();assert read(key('Royaume B')) is None;p.screenshot(path=str(OUT/f'after-b-{w}.png'))
  p.locator('#binch-play-check-jobs').check();assert json.loads(read(key('Royaume B')))['done']=={'jobs':True};assert json.loads(read(key('Royaume A')))['done']=={'route':True}
  # Same realm, other class: no XP and no reused local checklist.
  switch('Royaume A','Zone manuelle A','Guerrier');p.wait_for_function("document.querySelector('#binch-home-xp')?.textContent.includes('Progression manuelle')");assert not p.locator('#binch-play-check-route').is_checked();assert read(key('Royaume A','Guerrier')) is None
  switch('Royaume A','Zone manuelle A');assert p.locator('#binch-play-check-route').is_checked() and not p.locator('#binch-play-check-jobs').is_checked();assert '55' in p.locator('#binch-home-xp').inner_text()
  # Stale mutation between display and click: preserve newer snapshot, and never write malformed state.
  newer=json.dumps(dict(done=dict(route=True,sync=True),extra='garder'));p.evaluate('([k,v])=>localStorage.setItem(k,v)',[key('Royaume A'),newer]);p.locator('#binch-play-check-jobs').click();assert read(key('Royaume A'))==newer;assert 'aucune coche remplacée' in p.locator('#binch-play-check-status').inner_text();p.locator('#binch-play-check-jobs').check();assert json.loads(read(key('Royaume A')))['extra']=='garder';p.evaluate('k=>localStorage.setItem(k,"broken")',key('Royaume A'));p.reload(wait_until='domcontentloaded');open_check();assert p.locator('#binch-play-check-route').is_disabled() and read(key('Royaume A'))=='broken'
  switch('','Zone manuelle seule');p.wait_for_function("document.querySelector('#binch-home-xp')?.textContent.includes('Progression manuelle')");assert not p.locator('#binch-play-check-route').is_checked();p.locator('#binch-play-check-route').check();assert json.loads(read(key('')))['done']['route'];assert read(old)==oldValue and json.loads(read('grimoire.bridge.last'))==last
  assert not errors,errors;print(w,'royaume/classe homonyme isolé, XP non attribuée refusée, capture exacte, manuel, legacy et conflit OK',flush=True);c.close()
 b.close()
