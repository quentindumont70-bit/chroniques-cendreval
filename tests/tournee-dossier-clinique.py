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
        # Pure in-memory comparison. No copy, model call, file, link or download.
        def projections():
            return page.evaluate("""async()=>{
              const p=P[0], {pickPatient}=await import('./tournee-passation-scope-v4.js');
              const link=await import('./tournee-passation-link.js');
              const {makePassationPdf}=await import('./tournee-passation-pdf.mjs');
              const scoped=pickPatient(p), d='2026-12-30', now=Date.parse(d+'T08:00:00Z');
              const packet={version:3,days:[d],exp:now+3600000,on:{[d]:[p.id]},
                state:{tidel_Pl:JSON.stringify([scoped])},photos:{}};
              const pdf=makePassationPdf(packet,{now}).bytes;
              return [P,allData().P,scoped,link.pickPatient(p),dossText(p),urgText(p),
                synthText(p),askCtx(p),Array.from(pdf)];
            }""")
        before=projections()
        assert before[2]['atcd']==before[3]['atcd']==original
        assert all(original in v for v in before[4:8])
        click('open')
        area=page.locator('.history')
        expect(area).to_contain_text('Séjour fictif récent')
        expect(area).not_to_contain_text('Séjour fictif ancien')
        expect(area).to_contain_text('Traitement fictif A')
        expect(area).to_contain_text('Contexte A & B <repère>')
        expect(area).to_contain_text('Texte présent · à relire')
        expect(area.locator('input,textarea,select,form,[contenteditable],a')).to_have_count(0)
        fits()
        shot('dossier')
        area.locator('summary').click()
        expect(area.locator('ol')).to_be_visible()
        area.locator('details').evaluate('e=>{e.scrollIntoView();document.getElementById("sheet").scrollTop-=78}')
        fits()
        shot('trame')
        # The template has no input. Place a synthetic marker in rendered text only.
        area.locator('li').first.evaluate("e=>e.textContent='DEMO_ONLY_655'")
        assert projections()==before
        click('return')
        assert projections()==before
        page.locator('#sheet [aria-label="Retour"]').first.click()
        open_file('pbeta')
        click('open')
        expect(area).to_contain_text('Antécédents non renseignés')
        expect(area).to_contain_text('Non renseigné')
        expect(area).not_to_contain_text('Contexte A')
        expect(area).not_to_contain_text('DEMO_ONLY_655')
        fits()
        shot('vide')
        page.locator('.history-back').click()
        assert read()==patients
        page.reload()
        ready()
        page.evaluate('editTog(0)')
        open_file('palpha')
        click('open')
        expect(area).to_contain_text('Contexte A & B <repère>')
        expect(area).not_to_contain_text('DEMO_ONLY_655')
        assert read()==patients
        assert not errors,errors
        print('PASS',w,h,flush=True)
        ctx.close()
    browser.close()
server.shutdown()
