"""Actual V3 UI export/restore + explicit developer transfer to isolated HTTP bench.
This is not a synchronization feature, login, deployment, or real account.
"""
import json, os, selectors, subprocess, tempfile
from pathlib import Path
from datetime import datetime,timezone
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
UI=ROOT/'public/big-cthu-decouverte'
KEY='big-cthu-decouverte-v1'
tls=tempfile.TemporaryDirectory(prefix='bigcthu-v3-fixture-')
cert=Path(tls.name)/'fixture.crt';key=Path(tls.name)/'fixture.key'
subprocess.run(['openssl','req','-x509','-newkey','rsa:2048','-nodes','-days','1','-subj','/CN=localhost','-addext','subjectAltName=IP:127.0.0.1,DNS:localhost','-keyout',str(key),'-out',str(cert)],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
fixture=subprocess.Popen(['node',str(ROOT/'tests/fixtures/big-cthu-http-bench.mjs'),'--tls',str(key),str(cert)],cwd=ROOT,stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True,bufsize=1)
def line():
 with selectors.DefaultSelector() as s:
  s.register(fixture.stdout,selectors.EVENT_READ)
  if not s.select(10):raise RuntimeError('Fixture unavailable')
  return json.loads(fixture.stdout.readline())
def portable(obj):return json.dumps(obj,ensure_ascii=False)
try:
 f=line();base=f['base'];endpoint='/api/me/workspace'
 def local(route):
  u=urlsplit(route.request.url)
  if not route.request.url.startswith(base+'/'):return route.abort()
  if u.path in ['/ui/','/ui/index.html','/ui/decouverte.css','/ui/decouverte.js']:
   return route.fulfill(path=UI/('index.html' if u.path=='/ui/' else u.path.rsplit('/',1)[1]))
  if u.path in ['/bench',endpoint,endpoint+'/export']:return route.continue_()
  route.abort()
 def api(p,command=None,path=endpoint):
  return p.evaluate("""async ({path,command})=>{
    const r=await fetch(path,{credentials:'same-origin',...(command?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(command)}:{})});
    return {status:r.status,payload:await r.json(),cache:r.headers.get('Cache-Control')};
  }""",dict(path=path,command=command))
 def expect(r,status=200):
  assert r['status']==status,r
  assert r['cache']=='no-store, private'
  return r['payload']
 def restore_api(p,revision,backup,replace=False):
  return api(p,dict(op='import',expectedRevision=revision,backup=backup,replaceExisting=replace))
 def export_api(p):return expect(api(p,path=endpoint+'/export'))['backup']
 def state(p):return p.evaluate("JSON.parse(localStorage['"+KEY+"'])")
 def restore_ui(p,backup):
  p.locator('#data-link').click();p.locator('#data').wait_for()
  p.locator('#import-file').set_input_files({'name':'test-backup.json','mimeType':'application/json','buffer':backup.encode()})
  p.locator('#restore').click()
  assert 'restaurée' in p.locator('#import-info').inner_text()
  assert state(p)==json.loads(backup)
  p.locator('#data .back').click();p.locator('#cockpit').wait_for()
 def export_ui(p):
  p.locator('#data-link').click();p.locator('#data').wait_for()
  with p.expect_download() as downloaded:p.locator('#export').click()
  data=downloaded.value.path().read_text()
  assert state(p)==json.loads(data)
  p.locator('#data .back').click();p.locator('#cockpit').wait_for()
  return data
 def detail(p):
  p.locator('#daily-groups [data-item="dossier"] a').last.click()
  row=p.locator('#items [data-item="dossier"]');row.wait_for();return row
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox','--disable-background-networking'])
  contexts=[];errors=[]
  def device(handle,w,h):
   c=b.new_context(viewport=dict(width=w,height=h),is_mobile=w<1000,has_touch=w<1000,timezone_id='Europe/Paris',ignore_https_errors=True,accept_downloads=True,service_workers='block')
   contexts.append(c);c.route('**/*',local)
   c.add_cookies([dict(name=f['cookieName'],value=handle,url=base,httpOnly=True,secure=True,sameSite='Strict')])
   p=c.new_page();p.set_default_timeout(12000);p.on('dialog',lambda d:d.accept());p.on('pageerror',lambda e:errors.append(str(e)))
   p.clock.install(time=datetime(2026,12,24,7,0,tzinfo=timezone.utc));p.goto(base+'/ui/',wait_until='domcontentloaded')
   assert f['cookieName'] not in p.evaluate('document.cookie')
   assert p.evaluate('Object.keys(localStorage).length')==0
   return p
  a=device(f['A'],375,812);a2=device(f['A2'],844,375);other=device(f['B'],1280,800)
  s=dict(version=1,active=['maison','courses'],items=[dict(id='dossier',tool='maison',title='Dossier fictif',date='',done=False)])
  restore_ui(a,portable(s));row=detail(a);row.locator('.follow-setup summary').click()
  for id,title in [('follow-action-dossier','Préparer une pièce fictive'),('follow-first-dossier','Réponse fictive A'),('follow-second-dossier','Réponse fictive B')]:row.locator('#'+id).fill(title)
  row.get_by_role('button',name='Démarrer le suivi').click()
  row.locator('.follow-status').wait_for();row.get_by_role('button',name='Marquer faite : Préparer une pièce fictive').click()
  original=export_ui(a);first=json.loads(original)
  # Explicit developer steps — never an implicit fetch by the preview.
  assert expect(restore_api(a,0,original))['state']==first
  assert expect(api(other))['exists']==False
  bravo=json.loads(original);bravo['items'][0]['title']='Dossier autre identité fictive'
  restore_ui(other,portable(bravo));assert expect(restore_api(other,0,export_ui(other)))['state']==bravo
  assert expect(api(a2))['state']==first
  restore_ui(a2,export_api(a2));row2=detail(a2)
  assert 'En attente' in row2.locator('.follow-status').inner_text()
  # Divergent actual UI interactions from the same revision in two browsers.
  row=detail(a);row.get_by_role('button',name='Noter une relance Réponse fictive A').click()
  saved_a=export_ui(a);assert expect(restore_api(a,1,saved_a,True))['revision']==2
  row2.get_by_role('button',name='Réponse reçue Réponse fictive B').click()
  stale=export_ui(a2);assert expect(restore_api(a2,1,stale,True),409)['error']['code']=='CONFLICT'
  assert json.loads(export_api(a2))==json.loads(saved_a)
  # Explicit reload via normal V3 restore, then reapply the still desired action.
  restore_ui(a2,export_api(a2));row2=detail(a2)
  row2.get_by_role('button',name='Réponse reçue Réponse fictive B').click()
  combined=export_ui(a2);assert expect(restore_api(a2,2,combined,True))['revision']==3
  both=json.loads(combined)['followups'][0]
  assert both['action']['done'] and both['replies'][0]['remindedAt']=='2026-12-24' and both['replies'][0]['receivedAt']==''
  assert both['replies'][1]['receivedAt']=='2026-12-24'
  restore_ui(a,export_api(a));row=detail(a)
  assert 'En attente : Réponse fictive A' in row.locator('.follow-status').inner_text()
  assert row.get_by_role('button',name='Noter une relance Réponse fictive A').is_disabled()
  assert row.get_by_role('button',name='Réouvrir l’attente Réponse fictive B').is_visible()
  assert row.get_by_role('button',name='Clore la démarche Dossier fictif').count()==0
  if os.getenv('SHOT_DIR'):a.screenshot(path=str(Path(os.environ['SHOT_DIR'])/'reprise-375.png'))
  assert expect(api(other))['state']==bravo and state(other)==bravo
  assert state(a)==json.loads(combined)==state(a2)
  for c in contexts:c.close()
  assert not errors,errors
  b.close()
  print('Chromium 375/844/1280: vrai export V3, restauration sur deux appareils, conflit 409, reprise des deux réponses indépendantes, troisième identité isolée. Transfert explicite du banc uniquement.',flush=True)
finally:
 if fixture.poll() is None:
  try:fixture.stdin.write('stop\n');fixture.stdin.flush();fixture.stdin.close();fixture.wait(timeout=5)
  except Exception:fixture.terminate();fixture.wait(timeout=5)
 tls.cleanup()
