"""Actual Discobinch entrypoint, fictional data and isolated browser contexts.
Standalone mode is explicitly simulated; no physical iPhone or actual PWA storage claim.
"""
import os,json
from pathlib import Path
from urllib.parse import urlsplit,quote
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]/'big-cthu-beta'
OUT=Path(os.environ.get('SHOT_DIR','/tmp'))
URL='http://127.0.0.1:8126/big-cthu-beta/discobinch.html'
KEY='big-cthu-v2-discobinch-v1'
HREF=URL+'#fiche='+quote(json.dumps({'v':1,'records':[{'art':'Artiste fictif','alb':'Disque fictif A','fmt':'Vinyle','an':'2025'},{'art':'Artiste fictif','alb':'Disque fictif B','fmt':'CD'}]}),safe='')
DATA={'d':[{'id':'prior','art':'Autre artiste fictif','alb':'Disque déjà présent fictif','fmt':'Vinyle','fav':True}],'wish':[{'id':'wish','art':'Autre artiste fictif','alb':'Souhait fictif'}]}
SENTINEL='intact fictif'
def serve(route):
 u=urlsplit(route.request.url)
 if u.hostname=='127.0.0.1' and u.path=='/big-cthu-beta/discobinch.html':return route.fulfill(path=ROOT/'discobinch.html')
 route.abort()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox','--disable-background-networking'])
 for w,h in [(375,812),(844,375),(1280,800)]:
  c=b.new_context(viewport=dict(width=w,height=h),is_mobile=w<1000,has_touch=w<1000,service_workers='block');c.route('**/*',serve)
  c.add_init_script("Object.defineProperty(navigator,'clipboard',{value:{writeText:()=>Promise.reject(Error('not granted'))}})")
  p=c.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_default_timeout(12000);p.goto(HREF,wait_until='domcontentloaded')
  p.locator('#ficheLink').wait_for()
  if os.getenv('BASELINE')=='1':
   print(w,'initial direct link after parsing',p.url,'paste field visible',p.locator('#fichePaste').is_visible(),'top controls',p.locator('.disco-actions a').all_inner_texts(),flush=True)
   p.screenshot(path=str(OUT/f'before-{w}.png'))
   assert p.evaluate("localStorage.getItem('"+KEY+"')") is None
  else:
   def press(loc):loc.tap() if w<1000 else loc.click()
   assert p.locator('#discoContextMode').inner_text()=='Page dans un navigateur'
   assert '0 disques' in p.locator('#discoContextStatus').inner_text()
   assert '0 disques avant ajout' in p.locator('#ficheDestination').inner_text()
   assert 'copie le lien pour ton icône' in p.locator('#ficheDestination').inner_text()
   assert p.locator('#ficheDestination').get_attribute('data-warning')=='true'
   assert p.locator('#ficheAdd').inner_text()=='Ajouter à cette collection (0 disques)'
   p.screenshot(path=str(OUT/f'after-{w}.png'))
   assert p.evaluate("localStorage.getItem('"+KEY+"')") is None
   # Deliberately denied clipboard: manually selectable exact link, no data changed.
   press(p.locator('#ficheCopy'));fallback=p.locator('#ficheCopyFallback');fallback.wait_for()
   copied=fallback.input_value();assert copied==HREF
   assert p.evaluate("localStorage.getItem('"+KEY+"')") is None
   # A separate, simulated icon storage context. Distinct from browser A.
   icon=b.new_context(viewport=dict(width=w,height=h),is_mobile=w<1000,has_touch=w<1000,service_workers='block');icon.route('**/*',serve)
   icon.add_init_script("Object.defineProperty(navigator,'standalone',{value:true});Object.defineProperty(navigator,'clipboard',{value:{writeText:link=>{window.copiedLink=link;return Promise.resolve()}}});localStorage["+json.dumps(KEY)+"]="+json.dumps(json.dumps(DATA))+";localStorage['other-app-fictif']="+json.dumps(SENTINEL))
   q=icon.new_page();q.on('pageerror',lambda e:errors.append(str(e)));q.set_default_timeout(12000);q.goto(URL,wait_until='domcontentloaded')
   assert q.locator('#discoContextMode').inner_text()=='Icône / mode application'
   assert '1 disque' in q.locator('#discoContextStatus').inner_text()
   assert not q.locator('#fichePaste').is_visible()
   press(q.locator('#discoImportLink'));field=q.locator('#fichePaste');field.wait_for()
   assert field.evaluate("e=>document.activeElement===e")
   field.fill(copied);press(q.locator('#fichePasteLoad'));q.locator('#ficheLink').wait_for()
   assert '1 disque avant ajout' in q.locator('#ficheDestination').inner_text()
   assert q.locator('#ficheAdd').inner_text()=='Ajouter à cette collection (1 disque)'
   assert q.evaluate("JSON.parse(localStorage['"+KEY+"'])")==DATA
   press(q.locator('#ficheCopy'));assert q.evaluate("window.copiedLink")==HREF
   q.screenshot(path=str(OUT/f'icon-preview-{w}.png'))
   # Simulate another tab updating the same collection after preview: no silent write.
   changed=json.loads(json.dumps(DATA));changed['d'].append(dict(id='other-tab',art='Ajout fictif autre onglet',alb='Disque autre onglet fictif',fmt='CD',fav=False))
   q.evaluate("(v)=>localStorage.setItem("+json.dumps(KEY)+",JSON.stringify(v))",changed)
   press(q.locator('#ficheAdd'))
   assert 'La collection a changé' in q.locator('#ficheStatus').inner_text()
   assert q.evaluate("JSON.parse(localStorage['"+KEY+"'])")==changed
   assert q.locator('#ficheAdd').inner_text()=='Ajouter à cette collection (2 disques)'
   press(q.locator('#ficheAdd'))
   result=q.evaluate("JSON.parse(localStorage['"+KEY+"'])")
   assert len(result['d'])==4 and result['d'][:2]==changed['d'] and result['wish']==DATA['wish']
   assert '2 fiche(s) ajoutée(s)' in q.locator('#ficheStatus').inner_text()
   assert '4 disques' in q.locator('#discoContextStatus').inner_text()
   press(q.locator('#discoImportLink'));field.fill(copied);press(q.locator('#fichePasteLoad'));press(q.locator('#ficheAdd'))
   assert q.evaluate("JSON.parse(localStorage['"+KEY+"'])")==result
   assert '2 doublon(s)' in q.locator('#ficheStatus').inner_text()
   assert q.evaluate("localStorage['other-app-fictif']")==SENTINEL
   assert p.evaluate("localStorage.getItem('"+KEY+"')") is None
   # A foreign-origin link or wrong path must not show a new import preview.
   press(q.locator('#discoImportLink'));field.fill(copied.replace('127.0.0.1','foreign.invalid'));press(q.locator('#fichePasteLoad'))
   assert 'pas une fiche' in q.locator('#fichePasteStatus').inner_text()
   assert q.evaluate("JSON.parse(localStorage['"+KEY+"'])")==result
   # Bad local data must not be interpreted as a known empty collection.
   q.evaluate("localStorage.setItem("+json.dumps(KEY)+",'{}')");q.goto(HREF,wait_until='domcontentloaded')
   assert 'non lisible' in q.locator('#discoContextStatus').inner_text()
   assert q.locator('#ficheAdd').is_disabled()
   assert q.evaluate("localStorage['"+KEY+"']")=='{}'
   assert not errors,errors
   print(w,'browser context/copy fallback → simulated icon, explicit target + stale preview guard, duplicates, malformed storage OK',flush=True)
   icon.close()
  c.close()
 b.close()
