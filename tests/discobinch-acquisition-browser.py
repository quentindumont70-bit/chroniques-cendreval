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
  c=b.new_context(viewport=dict(width=w,height=h),is_mobile=w<1000,has_touch=w<1000,service_workers='block',locale='fr-FR',timezone_id='Europe/Paris');c.route('**/*',route_local)
  p=c.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_default_timeout(12000);p.goto(URL);p.locator('#tentacleSearch').fill('Discobinch');p.locator('#tiles button').filter(has_text='Discobinch').click();p.wait_for_url('**/discobinch.html');key='big-cthu-v2-discobinch-v1'
  def read():return p.evaluate('k=>JSON.parse(localStorage.getItem(k))',key)
  def restore():p.locator('#discoFocusReturn').click();assert p.locator('#discoFocusBar').is_hidden()
  def add(art,album,fmt='Vinyle'):
   p.locator('#discoAddLink').click();p.locator('#artist').fill(art);p.locator('#album').fill(album);p.locator('#format').select_option(fmt)
  assert read() is None and 'Aucun disque chargé ici' in p.locator('#discoCount').inner_text();p.locator('#records').get_by_role('button',name='Ajouter mon premier disque').click();assert p.locator('#artist').evaluate('e=>document.activeElement===e');assert not p.locator('#discoScan').evaluate('e=>e.open') and not p.locator('#discoAddOptions').evaluate('e=>e.open');print(w,'artist y',p.locator('#artist').bounding_box()['y'],flush=True);p.screenshot(path=str(OUT/f'after-first-add-{w}.png'))
  # Explicit scanner link reveals input; no camera/scan/lookup started.
  p.locator('#discoScanLink').click();assert p.locator('#discoScan').evaluate('e=>e.open');assert p.locator('#barcode').evaluate('e=>document.activeElement===e');p.locator('#discoScan summary').click();assert read() is None
  p.locator('#filter').select_option('wish');p.locator('#search').fill('introuvable');p.locator('#sort').select_option('year');add('Artiste fictif','Album fictif');p.locator('#wishadd').click();first=read();assert len(first['wish'])==1 and first['d']==[];assert 'Rien' in p.locator('#discoReceiptText').inner_text();p.locator('#discoReceiptOpen').click();assert p.locator('#records .record').count()==1 and 'support à choisir' in p.locator('#records').inner_text();assert 'Vinyle' not in p.locator('#records').inner_text();p.screenshot(path=str(OUT/f'after-wish-{w}.png'));restore();assert p.locator('#filter').input_value()=='wish' and p.locator('#search').input_value()=='introuvable' and p.locator('#sort').input_value()=='year';assert read()==first
  p.locator('#search').fill('Album fictif');p.locator('#records').get_by_role('button',name='Préparer la fiche : Artiste fictif — Album fictif').click();assert p.locator('#artist').input_value()=='Artiste fictif' and p.locator('#album').input_value()=='Album fictif';p.locator('#format').select_option('CD');p.locator('#discoAddOptions summary').click();p.locator('#edition').fill('Édition fictive');p.locator('#catalog').fill('TEST-01');p.locator('#form button[type=submit]').click();result=read();assert len(result['d'])==1 and result['d'][0]['fmt']=='CD' and result['d'][0]['catalog']=='TEST-01' and result['wish']==first['wish'];assert 'souhait correspondant reste conservé' in p.locator('#discoReceiptText').inner_text();p.locator('#discoReceiptOpen').click();assert p.locator('#records .record').count()==1 and p.locator('#records .record').get_attribute('data-record-id')==result['d'][0]['id'];p.screenshot(path=str(OUT/f'after-acquired-{w}.png'));restore();assert p.locator('#search').input_value()=='Album fictif' and p.locator('#filter').input_value()=='wish' and p.locator('#sort').input_value()=='year';assert 'Même titre' in p.locator('#records').inner_text();p.locator('#records').get_by_role('button',name='Voir le titre possédé').click();assert p.locator('#records .record').get_attribute('data-record-id')==result['d'][0]['id'];restore();assert read()==result
  add('Artiste fictif','Album fictif','CD');p.locator('#form button[type=submit]').click();assert read()==result and p.locator('#artist').input_value()=='Artiste fictif';assert 'déjà présent' in p.locator('#discoReceiptText').inner_text();p.locator('#discoReceiptOpen').click();assert p.locator('#records .record').count()==1;restore()
  p.locator('#format').select_option('Vinyle');p.locator('#form button[type=submit]').click();assert len(read()['d'])==2 and read()['wish']==first['wish'];p.locator('#records').get_by_role('button',name='Voir le titre possédé').click();assert p.locator('#records .record').count()==2;restore()
  # Actual old collection plus unknown extension; the temporary exact focus does not change the filtered view.
  old={'d':[dict(id='legacy-'+str(i),art='Artiste fictif historique',alb='Album historique '+str(i),fmt='Vinyle',fav=i==42,extension='garder') for i in range(45)],'wish':first['wish'],'unknown':'intact'};p.evaluate('([k,v])=>localStorage.setItem(k,JSON.stringify(v))',[key,old]);p.reload();p.locator('#filter').select_option('fav');p.locator('#search').fill('historique 42');p.locator('#sort').select_option('album');add('Autre artiste fictif','Nouveau disque','CD');changed=dict(old,d=old['d']+[dict(id='external',art='Ajout autre onglet',alb='Disque fictif',fmt='CD',fav=False)]);p.evaluate('([k,v])=>localStorage.setItem(k,JSON.stringify(v))',[key,changed]);p.once('dialog',lambda d:d.accept());p.locator('#form button[type=submit]').click();assert read()==changed and p.locator('#artist').input_value()=='Autre artiste fictif';p.locator('#form button[type=submit]').click();saved=read();assert saved['d'][:-1]==changed['d'] and saved['unknown']=='intact';p.locator('#discoReceiptOpen').click();assert p.locator('#records .record').count()==1 and p.locator('#records .record').get_attribute('data-record-id')==saved['d'][-1]['id'];restore();assert p.locator('#filter').input_value()=='fav' and p.locator('#search').input_value()=='historique 42' and p.locator('#sort').input_value()=='album';assert p.locator('#records .record').get_attribute('data-record-id')=='legacy-42'
  assert not errors,errors;print(w,'souhait → achat saisi explicitement → fiche exacte → recherche intacte, historique et conflit OK',flush=True);c.close()
 b.close()
