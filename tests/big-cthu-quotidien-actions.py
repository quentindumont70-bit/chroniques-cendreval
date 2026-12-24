"""Profil local fictif, vérifie le fil d'action réel et sa cohérence avec les tentacules."""
import os,json
from pathlib import Path
from urllib.parse import urlsplit,unquote
from playwright.sync_api import sync_playwright
ROOT=Path(os.environ['ROOT']).resolve();OUT=Path(os.environ['OUT']).resolve();BASELINE=os.environ.get('BASELINE')=='1'
URL='http://127.0.0.1:8127/big-cthu-beta/index.html';VIEW='big-cthu-cockpit-view-v1';ACTIVE='big-cthu-cockpit-active-v1';TASK='big-cthu-v2-demo-tasks';HOUSE='big-cthu-v2-maison-v1';MUSIC='big-cthu-v2-passions-v1';PINS='big-cthu-v2-action-favorites-v1'
def serve(route):
 u=urlsplit(route.request.url)
 if u.hostname!='127.0.0.1' or not u.path.startswith('/big-cthu-beta/'):return route.abort()
 file=(ROOT/unquote(u.path[len('/big-cthu-beta/'):])).resolve()
 if ROOT not in file.parents or not file.is_file() or file.suffix.lower() in ['.mp3','.wav','.ogg','.mp4','.flac','.m4a','.opus'] or route.request.resource_type=='media':return route.abort()
 route.fulfill(path=file)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox','--disable-background-networking'])
 for w,h in [(320,568),(390,844),(1280,800)]:
  c=b.new_context(viewport=dict(width=w,height=h),is_mobile=w<1000,has_touch=w<1000,service_workers='block',locale='fr-FR');c.route('**/*',serve)
  p=c.new_page();errors=[];p.on('pageerror',lambda e: errors.append(str(e)))
  p.goto(URL,wait_until='domcontentloaded')
  p.evaluate("""([v,a,t,house,music,pins])=>{
   const today=new Date(),date=[today.getFullYear(),String(today.getMonth()+1).padStart(2,'0'),String(today.getDate()).padStart(2,'0')].join('-');
   const set=(k,o)=>localStorage.setItem(k,JSON.stringify(o));
   set(v,'local');set(a,['agenda']);set(pins,['Maison:h1','Musique:m1','Priorités:p1']);set(t,[{id:'p1',text:'Envoyer un devis fictif',done:false},{id:'p2',text:'Tâche terminée fictive',done:true}]);
   set('big-cthu-v2-agenda-v1',[{id:'rdv1',title:'Rendez-vous fictif',date,category:'perso',time:'',notes:''}]);
   set(house,[{id:'h1',name:'Repeindre le mur fictif',status:'doing',due:date}]);
   set(music,[{id:'m1',mode:'musique',title:'Projet studio fictif',status:'active'}]);
   set('big-cthu-v2-inbox-v1',[{id:'c1',title:'Capture fictive',target:'inbox',status:'new'}]);
   set('big-cthu-v2-next-session-v1',[{id:'g1',game:'Jeu fictif',text:'Quête fictive',done:false}]);
   set('big-cthu-v2-pantry-v1',[{id:'s1',name:'Yaourt fictif',kind:'DLC',date}]);
  }""",[VIEW,ACTIVE,TASK,HOUSE,MUSIC,PINS])
  p.reload(wait_until='domcontentloaded')
  p.screenshot(path=str(OUT/f'daily-{"before" if BASELINE else "after"}-{w}.png'))
  if BASELINE:
   p.locator('#cockpitLocalWelcome a[href="#activePulse"]').click()
   assert 'Projet studio fictif' in p.locator('#activePulseList').inner_text() and 'Repeindre le mur fictif' in p.locator('#activePulseList').inner_text()
   print(w,'BASE : détail visible avec Studio et Maison non actives; aucun résumé première page',flush=True)
   c.close();continue
  # The actual rank and direct target are reused; the summary is independent of detailed filter state.
  assert p.locator('#dailyNow').is_visible()
  now=p.locator('#dailyNowList');assert now.locator('a').count()==1
  assert 'Rendez-vous fictif' in now.inner_text() and 'Envoyer un devis fictif' not in now.inner_text() and 'Envoyer un devis fictif' in p.locator('#localCycleTodo').inner_text()
  assert 'Yaourt fictif' not in now.text_content() and 'Projet studio fictif' not in now.text_content()
  assert now.locator('a').first.get_attribute('href')=='./agenda.html#event=rdv1'
  assert p.locator('#dailyNowAll').is_visible()
  assert p.locator('#cockpitLocalWelcome .cthu-local-first a[href="#activePulse"]').is_hidden()
  # A real action from the first screen opens and focuses the exact priority.
  p.locator('#localCycleTodo').get_by_text('Envoyer un devis fictif').click();assert p.locator('#priority-p1').is_visible()
  p.once('dialog',lambda dialog: dialog.accept() if dialog.message=='Marquer cette priorité comme terminée ?' else dialog.dismiss())
  p.locator('#priority-p1 input[type=checkbox]').check();assert p.evaluate('k=>JSON.parse(localStorage.getItem(k))[0].done',TASK)
  assert 'Envoyer un devis fictif' not in now.inner_text() and '0 à faire' in p.locator('#localCycleCount').inner_text();p.locator('#dailyNowTabs').get_by_role('button',name='À classer · 1',exact=True).click();assert 'Capture fictive' in now.inner_text();p.locator('#dailyNowTabs').get_by_role('button',name='Aujourd’hui · 1',exact=True).click()
  p.locator('#dailyNowAll').click();assert p.locator('#activePulseList').is_visible()
  detail=p.locator('#activePulseList')
  assert 'Projet studio fictif' not in detail.inner_text() and 'Repeindre le mur fictif' not in detail.inner_text() and 'Yaourt fictif' not in detail.inner_text()
  assert 'Repeindre le mur fictif' not in p.locator('#radar').inner_text()
  assert p.locator('#activePulseCategory option[value="Musique"]').evaluate("(e)=>e.disabled && e.hidden"),p.locator('#activePulseCategory').evaluate("(e)=>Array.from(e.options).map(x=>[x.value,x.hidden,x.disabled])")
  assert all(not x.startswith(('Musique:','Maison:')) for x in p.locator('#activePulsePinPick option').evaluate_all('(nodes)=>nodes.map(n=>n.value)'))
  p.locator('#activePulseSearch').fill('introuvable');assert 'Rendez-vous fictif' in now.inner_text()
  p.locator('#dailyNowAll').click();assert p.locator('#activePulseSearch').input_value()=='' and 'Rendez-vous fictif' in detail.inner_text()
  # Activate existing Maison through real catalogue, then remove without affecting its saved content.
  p.locator('.local-tentacles-catalog').click();p.locator('#catalogFamilyTabs').get_by_role('button',name='Maison',exact=True).click()
  p.locator('#catalogFamilyAction').click();assert 'Repeindre le mur fictif' in detail.inner_text() and 'Repeindre le mur fictif' in p.locator('#radar').text_content()
  assert 'Repeindre le mur fictif' in now.inner_text()
  p.locator('#catalogFamilyAction').click();assert 'Repeindre le mur fictif' not in detail.inner_text() and 'Repeindre le mur fictif' not in now.inner_text() and 'Repeindre le mur fictif' not in p.locator('#radar').text_content()
  assert p.evaluate('k=>JSON.parse(localStorage.getItem(k))[0].name',HOUSE)=='Repeindre le mur fictif'
  assert p.evaluate('k=>JSON.parse(localStorage.getItem(k))',PINS)==['Maison:h1','Musique:m1','Priorités:p1']
  # Choosing full restores all historical scopes; corrupt local selection narrows to guaranteed transverse actions.
  p.locator('#cockpitViewFull').click();assert p.locator('#dailyNow').is_hidden() and 'Projet studio fictif' in detail.text_content() and 'Repeindre le mur fictif' in detail.text_content() and 'Repeindre le mur fictif' in p.locator('#radar').text_content()
  p.locator('#cockpitViewLocal').click();p.evaluate('k=>localStorage.setItem(k,"broken")',ACTIVE);p.reload()
  assert 'Choix des tentacules illisible' in p.locator('#dailyNowStatus').inner_text()
  assert 'Rendez-vous fictif' not in p.locator('#dailyNowList').inner_text() and 'Capture fictive' in p.locator('#dailyNowList').inner_text()
  assert 'Rendez-vous fictif' not in p.locator('#radar').text_content() and 'illisible' in p.locator('#radar').text_content()
  assert p.evaluate('k=>localStorage.getItem(k)',ACTIVE)=='broken'
  # Empty because only disabled families contain records: not because those records were deleted.
  p.evaluate("([a,t])=>{localStorage.setItem(a,'[]');localStorage.setItem(t,'[]');localStorage.setItem('big-cthu-v2-inbox-v1','[]')}",[ACTIVE,TASK]);p.reload()
  assert p.locator('#dailyNowList a').count()==0 and 'Aucune action' in p.locator('#dailyNowStatus').inner_text()
  assert 'Projet studio fictif' not in p.locator('#activePulseList').text_content() and 'Repeindre le mur fictif' not in p.locator('#radar').text_content()
  assert p.evaluate('k=>JSON.parse(localStorage.getItem(k))[0].name',HOUSE)=='Repeindre le mur fictif'
  assert p.evaluate('k=>JSON.parse(localStorage.getItem(k))',PINS)==['Maison:h1','Musique:m1','Priorités:p1']
  assert p.locator('#radarAgendaLink').is_hidden()

  assert p.evaluate('document.documentElement.scrollWidth <= innerWidth+1') and not errors,errors
  print(w,'fil d’action depuis l’accueil, priorité réelle cochée, filtre indépendant, activation/retrait Maison, vue complète, préférence illisible OK',flush=True)
  c.close()
  # Empty profile explicitly chooses local; no invented completion or fabricated activity.
  c=b.new_context(viewport=dict(width=w,height=h),is_mobile=w<1000,has_touch=w<1000,service_workers='block',locale='fr-FR');c.route('**/*',serve);p=c.new_page();p.goto(URL);p.locator('#cockpitViewLocal').click()
  assert p.locator('#dailyNowList a').count()==0 and 'Aucune action' in p.locator('#dailyNowStatus').inner_text()
  assert p.locator('#dailyNowAll').is_visible();p.screenshot(path=str(OUT/f'daily-empty-{w}.png'));c.close()
 b.close()
