"""Comparable V2/V3 browser scenario, eight fictional entries, no actual messages."""
import os,json,time
from pathlib import Path
from datetime import datetime,timezone
from urllib.parse import urlsplit,unquote
from playwright.sync_api import sync_playwright
ROOT=(Path(__file__).resolve().parents[1]/'public/big-cthu-decouverte').resolve()
BASELINE=Path(os.environ['V2_ROOT']).resolve() if os.environ.get('V2_ROOT') else None
OUT=Path(os.environ.get('SCREENSHOT_DIR','/tmp'));URL='http://127.0.0.1:8125/'
KEY='big-cthu-decouverte-v1';SENTINEL='espace-different-fictif-intact'
def serve(root):
 def local(route):
  u=urlsplit(route.request.url);path=(root/unquote(u.path).lstrip('/')).resolve()
  if u.hostname!='127.0.0.1' or (path!=root and root not in path.parents):return route.abort()
  if path.is_dir():path=path/'index.html'
  if not path.is_file() or route.request.resource_type=='media':return route.abort()
  route.fulfill(path=path)
 return local
def item(id,tool,title,date='',done=False):return dict(id=id,tool=tool,title=title,date=date,done=done)
legacy=dict(version=1,active=['agenda','courses','maison'],items=[
 item('past','agenda','Rendez-vous passé fictif','2026-03-28'),
 item('today','agenda','Bibliothèque fictive','2026-03-29'),
 item('future','agenda','Rendez-vous demain fictif','2026-03-30'),
 item('late','maison','Ranger le balcon fictif','2026-03-28'),
 item('house1','maison','Changer une ampoule fictive','2026-03-29'),
 item('house2','maison','Trier les cartons fictifs'),
 item('dossier','maison','Dossier stationnement fictif'),
 item('apple','courses','Pommes fictives')])
fixture_text=json.dumps(legacy,ensure_ascii=False)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox','--disable-background-networking'])
 for w,h in [(375,812),(844,375),(1280,800)]:
  for ver,root in [('V2',BASELINE),('V3',ROOT)]:
   if not root:continue
   c=b.new_context(viewport=dict(width=w,height=h),is_mobile=w<1000,has_touch=w<1000,timezone_id='Europe/Paris',service_workers='block',accept_downloads=True)
   c.route('**/*',serve(root));p=c.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_default_timeout(12000);p.on('dialog',lambda d:d.accept())
   p.clock.install(time=datetime(2026,3,29,6,0,tzinfo=timezone.utc));p.goto(URL,wait_until='domcontentloaded')
   p.evaluate("localStorage['big-cthu-v2-maison-v1']="+json.dumps(SENTINEL))
   def press(loc):
    loc.tap() if w<1000 else loc.press('Enter')
   # Eight-entry V1/V2 portable fixture imported explicitly through the UI.
   press(p.locator('#data-link'));p.locator('#data').wait_for()
   p.locator('#import-file').set_input_files({'name':'v1.json','mimeType':'application/json','buffer':fixture_text.encode()})
   press(p.locator('#restore'));assert 'restaurée' in p.locator('#import-info').inner_text()
   press(p.locator('#data .back'));p.locator('#cockpit').wait_for()
   assert p.evaluate("JSON.parse(localStorage['"+KEY+"'])")==legacy
   p.evaluate("window.scrollTo({top:0,behavior:'instant'})")
   p.screenshot(path=str(OUT/f'{ver}-matin-{w}.png'))
   # Navigation comparison: actual click on dossier's daily 'Voir', explicit
   # scroll gesture only if needed to expose the target card in V2.
   gestures=0;start=time.monotonic()
   def step(loc):
    global gestures
    gestures+=1;press(loc)
   step(p.locator('#daily-groups [data-item="dossier"] a').last)
   p.locator('#tool').wait_for();row=p.locator('#items [data-item="dossier"]');row.wait_for()
   y=row.bounding_box()['y'];visible=(y>=0 and y+44<h-(80 if w<600 else 0))
   focused=p.evaluate("document.activeElement?.dataset?.item==='dossier'")
   if not visible:
    gestures+=1;row.scroll_into_view_if_needed()
   nav_seconds=round(time.monotonic()-start,3)
   assert row.is_visible()
   if ver=='V3':
    assert focused and visible,(w,y,focused)
    assert p.url.endswith('#maison/item/dossier')
   print(json.dumps({'version':ver,'width':w,'navigation_actions':gestures,'navigation_seconds':nav_seconds,'initial_target_visible':visible,'exact_target_focused':focused,'initial_y':round(y)},ensure_ascii=False),flush=True)
   p.screenshot(path=str(OUT/f'{ver}-detail-{w}.png'))
   press(row.locator('.target-return') if ver=='V3' else p.locator('#tool .back'));p.locator('#cockpit').wait_for()
   if ver=='V3':assert p.evaluate("document.activeElement?.dataset?.item==='dossier'")
   if ver=='V2':
    assert p.locator('[data-bucket="late"]').get_by_text('Rendez-vous passé fictif',exact=True).count()==1
    # Manual workaround: three unrelated tasks in Maison. Same underlying
    # goal, no structured dependency or individual receipt state.
    gestures=0;start=time.monotonic()
    step(p.locator('#quick-card summary'));p.locator('#quick-tool').select_option('maison');gestures+=1
    for label in ['Envoyer les justificatifs fictifs','Attendre réponse A fictive','Attendre réponse B fictive']:
     p.locator('#quick-title').fill(label);gestures+=1;step(p.locator('#quick-add'))
    state=p.evaluate("JSON.parse(localStorage['"+KEY+"'])")
    assert len(state['items'])==11 and 'followups' not in state
    print(json.dumps({'version':ver,'width':w,'setup_actions':gestures,'setup_seconds':round(time.monotonic()-start,3),'structured_followup':False},ensure_ascii=False),flush=True)
   else:
    # Past agenda goes to history, not late or completion UI.
    assert p.locator('[data-bucket="late"]').get_by_text('Rendez-vous passé fictif',exact=True).count()==0
    history=p.locator('[data-bucket="history"]');assert history.count()==1
    press(history.locator('summary'))
    press(history.locator('[data-item="past"] a'));p.locator('#tool').wait_for()
    assert p.locator('#filter').input_value()=='history'
    assert p.evaluate("document.activeElement?.dataset?.item==='past'")
    assert p.get_by_role('button',name='Terminer Rendez-vous passé fictif').count()==0
    press(p.locator('#items [data-item="past"] .target-return'));assert history.evaluate('e=>e.open')
    assert p.evaluate("document.activeElement?.dataset?.item==='past'")
    # V3 structured setup on the existing Maison dossier.
    gestures=0;start=time.monotonic()
    step(p.locator('#daily-groups [data-item="dossier"] a').last)
    row=p.locator('#items [data-item="dossier"]');row.wait_for()
    step(row.locator('.follow-setup summary'))
    for id,title in [('follow-action-dossier','Envoyer les justificatifs fictifs'),('follow-first-dossier','Réponse A fictive'),('follow-second-dossier','Réponse B fictive')]:
     p.locator('#'+id).fill(title);gestures+=1
    step(row.get_by_role('button',name='Démarrer le suivi'))
    row.locator('.follow-status').wait_for()
    state=p.evaluate("JSON.parse(localStorage['"+KEY+"'])")
    assert state['version']==2 and state['items']==legacy['items']
    assert len(state['followups'])==1 and len(state['followups'][0]['replies'])==2
    print(json.dumps({'version':ver,'width':w,'setup_actions':gestures,'setup_seconds':round(time.monotonic()-start,3),'structured_followup':True},ensure_ascii=False),flush=True)
    assert 'Prochaine action' in row.locator('.follow-status').inner_text()
    assert row.get_by_role('button',name='Clore la démarche Dossier stationnement fictif').count()==0
    p.screenshot(path=str(OUT/f'{ver}-demarche-{w}.png'))
    # Independent actions, relaunch and receive. These record ONLY local state.
    press(row.get_by_role('button',name='Marquer faite : Envoyer les justificatifs fictifs'))
    assert 'En attente' in row.locator('.follow-status').inner_text()
    press(row.get_by_role('button',name='Noter une relance Réponse A fictive'))
    assert row.get_by_role('button',name='Noter une relance Réponse A fictive').is_disabled()
    press(row.get_by_role('button',name='Réponse reçue Réponse B fictive'))
    f=p.evaluate("JSON.parse(localStorage['"+KEY+"']).followups[0]")
    assert f['action']['done'] and f['replies'][0]['remindedAt']=='2026-03-29' and f['replies'][0]['receivedAt']==''
    assert f['replies'][1]['receivedAt']=='2026-03-29' and f['replies'][1]['remindedAt']==''
    assert row.locator('.follow-status').get_by_text('En attente : Réponse A fictive',exact=True).count()==1
    p.screenshot(path=str(OUT/f'{ver}-attente-{w}.png'))
    press(p.locator('#tool .back'))
    assert p.locator('#daily-groups [data-item="dossier"]').get_by_text('En attente : Réponse A fictive',exact=True).count()==1
    press(p.locator('#daily-groups [data-item="dossier"] a').last)
    press(row.get_by_role('button',name='Réponse reçue Réponse A fictive'))
    assert row.locator('.follow-status').get_by_text('Prêt à clôturer',exact=True).count()==1
    press(row.get_by_role('button',name='Réouvrir l’attente Réponse B fictive'))
    assert 'En attente : Réponse B fictive' in row.locator('.follow-status').inner_text()
    press(row.get_by_role('button',name='Réponse reçue Réponse B fictive'))
    press(row.get_by_role('button',name='Clore la démarche Dossier stationnement fictif'))
    assert p.evaluate("JSON.parse(localStorage['"+KEY+"']).items.find(x=>x.id==='dossier').done")
    press(p.locator('#tool .back'));assert p.locator('#daily-groups [data-item="dossier"]').count()==0
    # Hide Maison, preserve all item and follow-up data; restore selection.
    press(p.locator('#cockpit a[href="#catalogue"]').first);p.locator('input[value="maison"]').uncheck();press(p.locator('#activate'))
    assert p.locator('#dock a[href="#maison"]').count()==0
    p.evaluate("location.hash='#maison/item/dossier'");p.locator('#cockpit').wait_for();assert p.locator('#daily-groups [data-item="dossier"]').count()==0
    saved=p.evaluate("JSON.parse(localStorage['"+KEY+"'])");assert len(saved['followups'])==1
    press(p.locator('#cockpit a[href="#catalogue"]').first);p.locator('input[value="maison"]').check();press(p.locator('#activate'))
    # V3 export; explicit compatibility backup V1/V2 has same tasks and no followup metadata.
    press(p.locator('#data-link'));p.locator('#data').wait_for()
    with p.expect_download() as downloaded:press(p.locator('#export'))
    v3=json.loads(downloaded.value.path().read_text());assert v3['version']==2 and len(v3['followups'])==1
    with p.expect_download() as downloaded:press(p.locator('#export-legacy'))
    v1=json.loads(downloaded.value.path().read_text());assert v1=={'version':1,'active':v3['active'],'items':v3['items']}
    assert p.evaluate("JSON.parse(localStorage['"+KEY+"'])")==v3
    # Restore V3 in a new browser, then V1 explicitly; no state from unrelated app.
    other=b.new_context(viewport=dict(width=w,height=h),is_mobile=w<1000,has_touch=w<1000,timezone_id='Europe/Paris',service_workers='block')
    other.route('**/*',serve(root));q=other.new_page();q.on('dialog',lambda d:d.accept());q.goto(URL,wait_until='domcontentloaded')
    assert q.evaluate('Object.keys(localStorage).length')==0
    q.locator('#data-link').click()
    markup=json.loads(json.dumps(v3));markup['followups'][0]['replies'][0]['label']='<img src=x onerror=window.bad=true>'
    for data in [v3,markup,v1]:
     q.locator('#import-file').set_input_files({'name':'backup.json','mimeType':'application/json','buffer':json.dumps(data,ensure_ascii=False).encode()})
     q.locator('#restore').click()
     assert q.evaluate("JSON.parse(localStorage['"+KEY+"'])")==data
     if data is markup:
      q.locator('#data .back').click();q.evaluate("location.hash='#maison/item/dossier'")
      q.locator('#items [data-item="dossier"] .follow-card').get_by_text('<img src=x onerror=window.bad=true>',exact=True).wait_for()
      assert q.locator('.follow-card img').count()==0 and q.evaluate('window.bad===undefined')
      q.locator('#data-link').click()
    assert q.evaluate("Object.keys(localStorage).join()")==KEY
    other.close()
   assert p.evaluate("localStorage['big-cthu-v2-maison-v1']")==SENTINEL
   assert not errors,errors
   c.close()
 b.close()
