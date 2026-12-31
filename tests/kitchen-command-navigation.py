"""Run from pages-dist after staging, using Playwright Python and Chromium."""
import json
import shutil
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import quote
from playwright.sync_api import sync_playwright, expect

key = 'big-cthu-kitchen-shopping-v1'
seed = dict(id='old', name='Ancien', done=True, group='Fromager', extra=1)
text = 'Courses : Marché | Test manuel'
command = '\n'.join(f'Courses : Marché | Article {i}' for i in range(18))
ThreadingHTTPServer.request_queue_size = 128
server = ThreadingHTTPServer(('127.0.0.1', 0), SimpleHTTPRequestHandler)
threading.Thread(target=server.serve_forever, daemon=True).start()
url = f'http://localhost:{server.server_port}/big-cthu-beta/kitchen.html'
link = url + '#commande=' + quote(command)

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'), args=[
        '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost', '--no-proxy-server'])
    for width, height in [(320, 667), (393, 852), (1366, 850)]:
        context = browser.new_context(viewport=dict(width=width, height=height),
                                      has_touch=width < 500, service_workers='block')
        page = context.new_page()
        page.set_default_timeout(12000)
        page.goto(url)
        page.evaluate('([k,v])=>localStorage.setItem(k,JSON.stringify(v))', [key, [seed]])
        page.reload()

        def read():
            return json.loads(page.evaluate('k=>localStorage.getItem(k)', key))

        def visible(selector, focus):
            expect(page.locator(focus)).to_be_focused()
            page.wait_for_function("""selector=>{
              const r=document.querySelector(selector).getBoundingClientRect();
              return r.top>=document.querySelector('nav.nav').getBoundingClientRect().bottom
                && r.top<innerHeight && document.documentElement.scrollWidth<=innerWidth;
            }""", arg=selector)

        def assistant():
            expect(page).to_have_url(url + '#commande')
            visible('#commandPanel h2', '#commandPanel h2')
            expect(page.locator('#commandText')).not_to_be_focused()

        def confirm():
            page.click('#commandApply')
            expect(page.locator('#commandApply')).to_be_disabled()
            expect(page.locator('#commandOpen')).to_be_in_viewport()
            page.click('#commandOpen')
            expect(page).to_have_url(url + '#courses')
            visible('#shop h2', '#shop')

        for _ in range(2):
            page.evaluate('scrollTo(0,0)')
            page.click('a[href="#commande"]')
            assistant()
            expect(page.locator('#commandText')).to_have_value('' if _ == 0 else text)
            page.fill('#commandText', text)
        page.click('#commandPreview')
        visible('#commandResult', '#commandResult')
        assert read() == [seed]
        confirm()
        saved = read()
        assert len(saved) == 2 and saved[0] == seed and saved[1]['name'] == 'Test manuel'
        page.goto('about:blank')
        page.goto(link)
        assistant()
        expect(page.locator('#commandText')).to_have_value(command)
        expect(page.locator('#commandApply')).to_be_enabled()
        assert read() == saved
        page.screenshot(path=f'/tmp/assistant-{width}.png')
        confirm()
        page.screenshot(path=f'/tmp/resultat-{width}.png')
        after = read()
        assert after[:2] == saved and len(after) == 20
        page.goto(link)
        assistant()
        expect(page.locator('#commandApply')).to_be_disabled()
        assert read() == after
        page.goto(url + '#commande=%ZZ')
        assistant()
        expect(page.locator('#commandResult')).to_contain_text('invalide')
        expect(page.locator('#commandApply')).to_be_disabled()
        assert read() == after
        page.reload()
        assistant()
        assert read() == after
        print('PASS', width, 'manual, same hash, link, confirm, result, duplicate, invalid, reload', flush=True)
        context.close()
    browser.close()
