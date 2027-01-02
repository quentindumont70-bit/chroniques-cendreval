"""Synthetic data only. Run at the repository root using Python Playwright + Chromium."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright,expect
import os
from functools import partial

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass

server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory='big-cthu-beta'))
Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:%d/'%server.server_port
out=os.environ.get('PROOF')
original='\r\n  Note libre fictive   \r\nContexte A & B <repère>\n\nFin   '
patients=[
    dict(id='palpha',n='ALPHA · FICTIF',a='Adresse de démonstration',h='08:00',soins='Exercice A',atcd=original,
         all='Repère fictif A',hab='Consigne de démonstration',
         trt=[dict(n='Traitement fictif A',q=['0','0','0','0'],r='Exercice uniquement',extra='à conserver')],
         hosp=[dict(a='2026-05-06',z='2026-05-07',lieu='Unité fictive',motif='Séjour fictif récent',res='Repère A',extra=42),
               dict(a='2025-01-01',z='2025-01-01',motif='Séjour fictif ancien')]),
    dict(id='pbeta',n='BÊTA · FICTIF',a='Adresse fictive B',h='—',soins='Exercice B')]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'))
    for w,h in [(393,852),(320,568),(1366,900)]:
        ctx=browser.new_context(locale='fr-FR',viewport=dict(width=w,height=h),is_mobile=w<600,has_touch=w<600,service_workers='block')
        errors=[]
        def route(r):
            if r.request.method=='GET' and r.request.url.startswith(url):r.continue_()
            else:r.abort()
        ctx.route('**/*',route)
        page=ctx.new_page()
        page.on('pageerror',lambda err:(print(str(err),flush=True),errors.append(str(err))))
        page.set_default_timeout(6000)
        def shot(name):
            if out:
                page.locator('#toast.on').wait_for(state='hidden')
                page.wait_for_timeout(350)
                page.screenshot(path=str(Path(out)/f'{w}-{name}.png'))
        def ready():
            page.wait_for_function('typeof secureBooted!=="undefined"&&secureBooted')
        def open_file(pid):
            page.locator('button[data-t=pat]').first.click()
            page.locator('[data-tq-patient-id='+pid+']').click()
            page.locator('#sheet.on #history-open').wait_for()
            assert not errors,errors
        def read():
            return page.evaluate('P')
        def fits():
            assert page.eval_on_selector('#sheet','s=>s.scrollWidth<=s.clientWidth+1')
        def field(k):
            return page.locator('#history-edit [name='+k+']')
        def click(k):
            page.locator('#history-'+k).click()
        page.goto(url+'tournee-complete.html')
        ready()
        page.evaluate("""async rows=>{
          P=rows;
          TOUR_STORE.setItem('tidel_Pl',JSON.stringify(P));
          st.set('guided',1);st.set('news',NEWS);st.set('edit',1);
          await ensureVaultSaved()
        }""",patients)
        page.reload()
        ready()
        open_file('palpha')
        shot('fiche')
        click('open')
        area=page.locator('.history')
        expect(area).to_contain_text('Séjour fictif récent')
        expect(area).not_to_contain_text('Séjour fictif ancien')
        expect(area).to_contain_text('Traitement fictif A')
        expect(area).to_contain_text('Contexte A & B <repère>')
        expect(area).to_contain_text('À vérifier')
        shot('historique')
        assert read()==patients
        click('modify')
        fits()
        if w==393:
            field('story').fill('A'*6001)
            click('save')
            expect(page.locator('#history-message')).to_contain_text('6 000')
            assert read()==patients
        field('story').fill('Brouillon à annuler')
        click('cancel')
        assert read()==patients
        click('modify')
        field('story').fill('03/01/2026 · Début du suivi fictif.\n14/02/2026 · Point de situation.')
        field('medical').fill('Repère médical fictif A')
        field('surgery').fill('Repère chirurgical fictif B')
        field('help').fill('Accompagnement fictif')
        field('prevention').fill('Vigilance de démonstration')
        field('status').select_option(label='Validé par le soignant')
        click('save')
        expect(page.locator('#history-message')).to_contain_text('date')
        assert read()==patients
        field('source').fill('Document fictif')
        field('date').fill('2026-02-14')
        expect(field('status')).to_have_value('À vérifier')
        field('status').select_option(label='Validé par le soignant')
        field('date').evaluate('e=>e.closest(".history").parentElement.scrollTop=0')
        shot('saisie')
        click('save')
        expect(page.locator('.history-badge')).to_have_text('Validé par le soignant')
        expect(area).to_contain_text('Document fictif')
        first,second=read()
        assert first['atcd'].startswith(original+'\n\n')
        assert {**first,'atcd':original}==patients[0] and second==patients[1]
        fits()
        shot('dossier')
        if w==393:
            page.locator('.history-card').last.scroll_into_view_if_needed()
            shot('lecture')
            click('return')
            page.locator('#sheet [aria-label=Modifier]').first.click()
            expect(page.locator('#e_atcd')).to_have_value(first['atcd'].replace('\r\n','\n'))
            page.evaluate('edGrab()')
            assert page.evaluate('DR.atcd')==first['atcd']
            page.locator('#e_atcd').fill(first['atcd'].replace('Point de situation','Changement fictif'))
            page.evaluate('edGrab()')
            assert page.evaluate('historyRead(DR.atcd).values.status')=='À vérifier'
            page.locator('#sheet [aria-label=Fermer]').first.click()
            open_file('palpha')
            click('open')
            assert read()[0]==first
        click('modify')
        field('story').fill('Deuxième version fictive')
        expect(field('status')).to_have_value('À vérifier')
        click('save')
        expect(area).to_contain_text('Deuxième version fictive')
        expect(page.locator('.history-badge')).to_have_text('À vérifier')
        saved=read()
        assert saved[0]['atcd'].count('── Synthèse clinique ──')==1
        assert saved[0]['atcd'].startswith(original)
        click('return')
        page.locator('#sheet [aria-label="Retour"]').first.click()
        open_file('pbeta')
        click('open')
        expect(area).not_to_contain_text('Document fictif')
        expect(area).to_contain_text('Non renseigné')
        shot('vide')
        click('modify')
        field('story').fill('Contexte de B')
        click('save')
        expect(area).to_contain_text('Contexte de B')
        assert read()[0]==saved[0]
        assert {k:v for k,v in read()[1].items() if k!='atcd'}==patients[1]
        reread=read()
        page.evaluate('ensureVaultSaved()')
        page.reload()
        ready()
        open_file('palpha')
        click('open')
        expect(area).to_contain_text('Deuxième version fictive')
        assert read()==reread
        click('return')
        page.locator('#sheet [aria-label="Retour"]').first.click()
        page.evaluate('editTog(0)')
        open_file('pbeta')
        click('open')
        expect(area).to_contain_text('Contexte de B')
        expect(page.locator('#history-modify')).to_have_count(0)
        assert not errors,errors
        print('PASS',w,h,flush=True)
        ctx.close()
    browser.close()
server.shutdown()
