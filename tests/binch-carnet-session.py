"""Mode jeu -> carnet: real GF6 import, exact character, resume, uncertain readback, local fixture."""
import os,json
from pathlib import Path
from urllib.parse import urlsplit,unquote
from playwright.sync_api import sync_playwright
ROOT=Path(os.environ.get('ROOT',str(Path(__file__).resolve().parents[1]/'public/binch'))).resolve();OUT=Path(os.environ['OUT']);BASELINE=os.environ.get('BASELINE')=='1';URL='http://127.0.0.1:8129/binch/'
P='grimoire.hub.v3';L='grimoire.bridge.last';OLD='binch.ultimate.session.v1.demo.humain.mage';K=lambda realm,cls='Mage':'binch.ultimate.session.v2:'+json.dumps(['demo',realm.lower(),'Humain',cls],separators=(',',':'))
def serve(route):
 u=urlsplit(route.request.url)
 if u.hostname!='127.0.0.1' or route.request.resource_type=='media' or not u.path.startswith('/binch/'):return route.abort()
 path=(ROOT/unquote(u.path[len('/binch/'):])).resolve()
 if path.is_dir():path=path/'index.html'
 if ROOT not in path.parents or not path.is_file() or path.suffix.lower() in ['.mp3','.wav','.ogg','.flac','.m4a','.opus']:return route.abort()
 route.fulfill(path=path)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox','--disable-background-networking'])
 for w,h in [(320,568),(390,844),(1280,800)]:
  c=b.new_context(viewport=dict(width=w,height=h),is_mobile=w<1000,has_touch=w<1000,service_workers='block',locale='fr-FR');c.route('**/*',serve)
  c.add_init_script("Object.defineProperty(navigator,'clipboard',{value:{writeText:t=>{window.copied=t;return Promise.resolve()}}})")
  p=c.new_page();errors=[];p.on('pageerror',lambda e: errors.append(str(e)));p.set_default_timeout(12000);p.goto(URL,wait_until='domcontentloaded')
  state=dict(onboarded=True,data=dict(pseudo='Demo',realm='TestA',level='12'),race='Humain',classe='Mage');legacy=json.dumps({'duration':30,'checked':['action:import']});p.evaluate('([s,k,v])=>{localStorage.setItem("grimoire.hub.v3",JSON.stringify(s));localStorage.setItem(k,v)}',[state,OLD,legacy]);p.reload(wait_until='domcontentloaded')
  raw=lambda k:p.evaluate('k=>localStorage.getItem(k)',k);read=lambda k:json.loads(raw(k)) if raw(k) else None
  payload='GF6|C:Demo,TestA,12,MAGE,Human,Alliance,ZoneA,0,1741000000,30,200,0|P:|Q:|L:41,Alpha,1;42,Beta,0|LS:GetQuestLogTitle|I:|E:|AH:TestA,Alliance,0,0|A:'
  with p.expect_navigation(wait_until='domcontentloaded'):
   p.locator('#grimoire-bridge-file').set_input_files(dict(name='GrimoireSync.lua',mimeType='text/plain',buffer=('GrimoireSyncDB = { ["payload"] = "'+payload+'" }').encode()))
  p.locator('#app nav.nav [data-page="hub"]').evaluate('e=>e.click()');capture=raw(L);state=read(P)
  p.locator('#binch-play-today').wait_for(state='visible')
  if BASELINE:
   assert p.locator('#binch-play-session-resume').count()==0;p.locator('#binch-play-today').evaluate("e=>e.scrollIntoView({block:'start',behavior:'instant'})");p.screenshot(path=str(OUT/f'session-before-{w}.png'));c.close();continue
  card=p.locator('#binch-play-session-resume');card.wait_for();assert 'TestA' in card.inner_text();assert 'Ancien carnet sans royaume' in card.inner_text() and raw(K('TestA')) is None
  card.evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})");p.screenshot(path=str(OUT/f'session-after-{w}.png'))
  p.locator('#binch-play-session-open').click();p.locator('#binch-session-start').wait_for(state='visible');assert p.locator('#binch-ultimate-session').evaluate('e=>e.open')
  p.locator('#binch-ultimate-session-duration').select_option('30');p.locator('#binch-session-start').click();active=read(K('TestA'));assert active and active['duration']==30 and active['active']['rows']
  boxes=p.locator('#binch-session-list input[type=checkbox]');boxes.first.check();a=read(K('TestA'));assert len(a['active']['checked'])==1 and raw(OLD)==legacy and raw(L)==capture
  assert '1 / ' in card.inner_text() and 'À reprendre' in card.inner_text();p.locator('#binch-play-session-open').evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})");p.screenshot(path=str(OUT/f'session-active-{w}.png'))
  def switch(realm,cls='Mage'):
   v=dict(state,data=dict(state['data'],realm=realm),classe=cls);p.evaluate('s=>localStorage.setItem("grimoire.hub.v3",JSON.stringify(s))',v);p.reload(wait_until='domcontentloaded');p.locator('#binch-play-session-resume').wait_for();return v
  switch('TestB');assert 'TestB' in card.inner_text() and 'Pas encore' in card.inner_text() and raw(K('TestB')) is None
  p.locator('#binch-play-session-open').click();assert 'niveau du profil manuel' in p.locator('#binch-ultimate-level').inner_text();p.locator('#binch-session-start').click();assert read(K('TestB'))['active']['checked']==[] and read(K('TestA'))==a
  switch('TestA','Prêtre');assert 'Pas encore' in card.inner_text()
  switch('TestA');assert '1 / ' in card.inner_text();p.locator('#binch-play-session-open').click()
  # Stale DOM after silent profile switch: first click cannot edit other identity.
  v=dict(state,data=dict(state['data'],realm='TestB'));p.evaluate('s=>localStorage.setItem("grimoire.hub.v3",JSON.stringify(s))',v);before=read(K('TestB'));p.locator('#binch-session-list input[type=checkbox]').last.click();assert read(K('TestA'))==a and read(K('TestB'))==before
  assert 'modifié ailleurs' in p.locator('#binch-session-message').inner_text()
  switch('TestA');p.locator('#binch-play-session-open').click();p.locator('#binch-session-finish').click();p.locator('#binch-session-finish').click();saved=read(K('TestA'));assert saved['active'] is None and len(saved['history'])==1
  p.reload(wait_until='domcontentloaded');assert '1 bilan' in card.inner_text();p.locator('#binch-play-session-open').click();p.locator('.binch-session-receipt summary').click();p.locator('[data-session-resume]').click();assert read(K('TestA'))['active']['checked']==[]
  # Write is committed but immediate readback unavailable; internal re-read shows true state.
  p.evaluate("""key=>{const set=Storage.prototype.setItem,get=Storage.prototype.getItem;let armed=true,fail=false;Storage.prototype.setItem=function(k,v){const r=set.call(this,k,v);if(armed&&k===key){armed=false;fail=true}return r};Storage.prototype.getItem=function(k){if(fail&&k===key){fail=false;throw Error('readback unavailable')}return get.call(this,k)} }""",K('TestA'))
  p.locator('#binch-session-list input[type=checkbox]').first.check();assert len(read(K('TestA'))['active']['checked'])==1 and '1 / ' in card.inner_text();assert 'non confirmée' in p.locator('#binch-session-message').inner_text()
  assert raw(OLD)==legacy and raw(L)==capture and not errors,errors
  assert p.evaluate("document.querySelector('#binch-play-session-resume').scrollWidth<=document.querySelector('#binch-play-session-resume').clientWidth+1")
  print(w,'Mode jeu direct, vrai GF6, démarrage/coches/bilan/reprise, royaume/classe, clic périmé, legacy et capture inchangés OK',flush=True);c.close()
 b.close()
