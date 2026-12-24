"""Chronique: actual GF6 imports, identity and chronology; strictly local fictional profiles."""
import os,json
from pathlib import Path
from urllib.parse import urlsplit,unquote
from playwright.sync_api import sync_playwright
ROOT=(Path(__file__).resolve().parents[1]/'public/binch').resolve()
OUT=Path(os.environ.get('SHOT_DIR','/tmp'))
URL='http://127.0.0.1:8129/binch/'
K='binch.command.progress.v2';OLD='binch.command.progress.v1';P='grimoire.hub.v3';L='grimoire.bridge.last'
def serve(route):
 u=urlsplit(route.request.url)
 if u.hostname!='127.0.0.1' or route.request.resource_type=='media' or not u.path.startswith('/binch/'):return route.abort()
 path=(ROOT/unquote(u.path[len('/binch/'):])).resolve()
 if path.is_dir():path=path/'index.html'
 if ROOT not in path.parents or not path.is_file() or path.suffix.lower() in ['.mp3','.wav','.ogg','.mp4','.flac','.m4a','.opus']:return route.abort()
 route.fulfill(path=path)
def payload(ts,xp,log,inv=""):
 return f'GF6|C:Demo,TestA,12,MAGE,Human,Alliance,Zone,0,{ts},{xp},200,0|P:|Q:|L:{log}|LS:GetQuestLogTitle|I:{inv}|E:|AH:TestA,Alliance,0,0|A:'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox','--disable-background-networking'])
 for w,h in [(375,812),(844,375),(1280,800)]:
  c=b.new_context(viewport=dict(width=w,height=h),is_mobile=w<1000,has_touch=w<1000,service_workers='block',locale='fr-FR');c.route('**/*',serve)
  c.add_init_script("Object.defineProperty(navigator,'clipboard',{value:{writeText:t=>{window.copied=t;return Promise.resolve()}}})")
  p=c.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_default_timeout(90000);p.set_default_navigation_timeout(90000);p.goto(URL,wait_until='domcontentloaded');p.wait_for_selector('#binch-command-progress',state='attached')
  state=dict(onboarded=True,data=dict(pseudo='Demo',realm='TestA',level='12'),race='Humain',classe='Mage')
  legacy=json.dumps({'demo-testa':[{'opaque':'ancien fictif conservé','xp':9999}]})
  p.evaluate('([s,o])=>{localStorage["grimoire.hub.v3"]=JSON.stringify(s);localStorage["binch.command.progress.v1"]=o}',[state,legacy]);p.reload(wait_until='domcontentloaded')
  def read(k):return p.evaluate('k=>JSON.parse(localStorage.getItem(k))',k)
  def raw(k):return p.evaluate('k=>localStorage.getItem(k)',k)
  def command():p.locator('#app nav.nav [data-page="command"]').evaluate('e=>e.click()')
  def summary():return p.locator('#binch-command-progress-summary').inner_text()
  def upload(value):
   with p.expect_navigation(wait_until='domcontentloaded'):
    p.locator('#grimoire-bridge-file').set_input_files(dict(name='GrimoireSync.lua',mimeType='text/plain',buffer=('GrimoireSyncDB = { ["payload"] = "'+value+'" }').encode()))
   p.wait_for_selector('#binch-command-progress',state='attached');command()
  def show(s,l,signal=True):
   p.evaluate('''([s,l,signal])=>{localStorage["grimoire.hub.v3"]=JSON.stringify(s);localStorage["grimoire.bridge.last"]=JSON.stringify(l);if(signal){document.querySelector('#app nav.nav [data-page="command"]').click();document.dispatchEvent(new Event('grimoire:sync'))}}''',[s,l,signal])
  # Real GF6 user entry, two captures of exact identity.
  upload(payload(1741000000,30,'41,Alpha,0;42,Beta,0'));assert 'Première capture fiable' in summary()
  upload(payload(1741003600,90,'41,Alpha,1;43,Gamma,0'));assert '+60 XP' in summary()
  key='["demo","testa","Humain","Mage"]';bucket=read(K)[key];assert len(bucket['records'])==2 and bucket['records'][0]['ts']==1741000000000 and bucket['records'][1]['ts']==1741003600000
  assert p.locator('#binch-command-progress-legacy').is_visible() and raw(OLD)==legacy
  p.locator('#binch-command-progress details > summary').click();assert p.locator('#binch-command-progress-from option').count()==2
  p.locator('#binch-command-progress').scroll_into_view_if_needed();p.screenshot(path=str(OUT/f'chronique-valid-{w}.png'))
  p.locator('#binch-command-progress-copy').click();copied=p.evaluate('window.copied');assert 'Demo · TestA · Humain · Mage' in copied and '+60 XP' in copied and 'Aucun temps de jeu déduit' in copied
  state=read(P);last=read(L);before=raw(K)
  # Reimport same game capture at a new import timestamp, no extra point.
  same=dict(last,updated='2026-12-24T11:00:00Z');show(state,same);assert raw(K)==before and '+60 XP' in summary()
  # Same name other class, realm, or no actual capture date: no current progress.
  other=dict(state,classe='Prêtre');show(other,last);assert 'identité non confirmée' in summary() and '+60 XP' not in summary() and raw(K)==before
  otherrealm=dict(state,data=dict(state['data'],realm='TestB'));show(otherrealm,last);assert 'identité non confirmée' in summary() and raw(K)==before
  show(state,dict(last,capturedAt=None));assert 'non daté' in summary() and '+60 XP' not in summary() and raw(K)==before
  # Restore exact capture and silently switch profile after displaying comparison: copy refuses.
  show(state,last);p.evaluate('()=>window.copied=null');show(other,last,False);p.locator('#binch-command-progress-copy').click();assert p.evaluate('window.copied') is None and 'modifié' in p.locator('#binch-command-progress-copy-status').inner_text()
  show(state,last);assert '+60 XP' in summary()
  # Contradictory same game date marks the record, never replaces it.
  show(state,dict(last,xp=91));assert 'contradictoires' in summary() and p.locator('#binch-command-progress-copy').is_disabled()
  marked=read(K)[key];assert marked['records']==bucket['records'] and marked['conflicts']==[1741003600000] and p.locator('#binch-command-progress-from option').count()==1
  p.locator('#binch-command-progress').scroll_into_view_if_needed();p.screenshot(path=str(OUT/f'chronique-conflict-{w}.png'))
  show(state,last);p.reload(wait_until='domcontentloaded');command();assert 'contradictoires' in summary() and read(K)[key]==marked
  # Another genuine GF6 dated import compares only first and third, not the disputed second.
  upload(payload(1741007200,150,'41,Alpha,1;43,Gamma,1'));assert '+120 XP' in summary() and '+60 XP' not in summary()
  assert len(read(K)[key]['records'])==3 and read(K)[key]['conflicts']==[1741003600000] and raw(OLD)==legacy
  if not p.locator('#binch-command-progress details').evaluate('e=>e.open'):p.locator('#binch-command-progress details > summary').click()
  assert p.locator('#binch-command-progress-from option').count()==2 and p.locator('#binch-command-progress-timeline').get_by_text('Relevé de même date contradictoire : exclu des comparaisons.').count()==1
  p.locator('#binch-command-progress-copy').click();assert '+120 XP' in p.evaluate('window.copied')
  # A second exact identity stores its own history; no record gets attributed from name alone.
  last=read(L);other=dict(state,classe='Prêtre');otherlast=dict(last,queueProfile=['Humain','Prêtre'],capturedAt='2026-01-03T10:00:00Z',xp=40);show(other,otherlast);assert 'Première capture fiable' in summary() and len(read(K)['["demo","testa","Humain","Prêtre"]']['records'])==1 and raw(OLD)==legacy
  # Actual GF6 parser's zero fallback remains for other modules, but the
  # raw evidence must prevent false copper savings or gains in chronology.
  show(state,last)
  upload(payload(1741010800,160,'41,Alpha,1','2770,6,0,1,1,0,Cuivre;2770,6,0,1,1,0,Cuivre'))
  dup=read(L);assert len(dup['inventory'])==2 and dup['inventoryObservedValid'] is False
  assert read(K)[key]['records'][-1]['copper'] is None and '+10 XP' in summary()
  upload(payload(1741014400,170,'41,Alpha,1','2770,6,0,1,1,0,Cuivre'))
  assert read(L)['inventoryObservedValid'] is True and read(K)[key]['records'][-1]['copper']==6
  assert '+10 XP' in summary() and 'cuivre' not in summary()
  upload(payload(1741018000,180,'41,Alpha,1','2770,0,0,1,1,0,Cuivre'))
  zero=read(L);assert zero['inventory'][0]['count']==1 and zero['inventoryObservedValid'] is False
  assert read(K)[key]['records'][-1]['copper'] is None and 'cuivre' not in summary() and '+10 XP' in summary()
  upload(payload(1741021600,190,'41,Alpha,1','2770,6,0,1,1,0,Cuivre;2770,6,0,2,1,0,Cuivre'))
  assert read(K)[key]['records'][-1]['copper']==12 and 'cuivre' not in summary()
  upload(payload(1741025200,200,'41,Alpha,1','2770,6,0,1,1,0,Cuivre'))
  assert '-6 minerai' in summary() and 'cuivre observé' in summary()
  upload(payload(1741028800,200,'41,Alpha,1','2770,1,0,1,1,0,Cuivre'))
  before=raw(L);beforeChron=raw(K)
  invalid=payload(1741028800,200,'41,Alpha,1','2770,0,0,1,1,0,Cuivre')
  evidence=p.evaluate('raw=>{const s=BinchSync.parsePayload(raw);let rejection=false;try{BinchSync.assertImportFreshness(s)}catch{rejection=true}return {duplicate:BinchSync.isAlreadyImported(s),rejection}}',invalid)
  assert evidence==dict(duplicate=False,rejection=True) and raw(L)==before and raw(K)==beforeChron

  assert not errors,errors;print(w,'GF6 x3, identité, réimport, date absente, contradiction durable, historique v1 et copie stricte OK',flush=True);c.close()
 b.close()
