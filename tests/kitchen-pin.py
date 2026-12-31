"""Run from repository root with Python Playwright and Chromium."""
import json
import shutil
import threading
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import quote
from playwright.sync_api import sync_playwright, expect

key = 'big-cthu-kitchen-shopping-v1'
seed = dict(id='seed', name='Ancien', done=True, group='Fromager', extra=1)
groups = ['Marché', 'Fromager', 'Épicerie']
command = '\n'.join(f'Courses : {groups[i % 3]} | Article {i}' for i in range(18))
ThreadingHTTPServer.request_queue_size = 64
server = ThreadingHTTPServer(('127.0.0.1', 0), SimpleHTTPRequestHandler)
threading.Thread(target=server.serve_forever, daemon=True).start()
url = f'http://127.0.0.1:{server.server_port}/big-cthu-beta/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    for width in (list(map(int, sys.argv[1:])) or [320, 393, 1366]):
        for mode in ('local', 'full'):
            context = browser.new_context(viewport=dict(width=width, height=852),
                                          has_touch=width <= 393, service_workers='block')
            context.route('https://**', lambda route: route.abort())
            context.set_default_timeout(15000)
            home = context.new_page()
            home.goto(url)
            home.evaluate("""([mode,key,rows])=>{
              localStorage.setItem('big-cthu-cockpit-view-v1', JSON.stringify(mode));
              localStorage.setItem(key,JSON.stringify(rows))
            }""", [mode, key, [seed]])
            home.reload()
            expect(home.locator('body')).to_have_attribute('data-cockpit-view', mode)
            card = home.locator('#shoppingPinCard')
            expect(card).to_be_hidden()
            kitchen = context.new_page()
            kitchen.goto(url+'kitchen.html#commande='+quote(command))

            def rows():
                return json.loads(home.evaluate('key=>localStorage.getItem(key)', key))

            assert rows() == [seed]
            kitchen.click('#commandApply')
            kitchen.click('#commandOpen')
            saved = rows()
            assert len(saved) == 19 and saved[0] == seed
            kitchen.click('#shoppingPin')
            assert saved == rows()
            expect(card).to_be_visible()
            expect(card).to_contain_text('18 restants')
            expect(card).to_be_in_viewport()
            for item in ('compactAgenda', 'compactPriority', 'compactBirthdays', 'dailyWeather'):
                expect(home.locator('#'+item)).to_be_visible()
            assert home.evaluate('document.documentElement.scrollWidth <= innerWidth')
            home.locator('#compactDay').screenshot(path=f'/tmp/courses-{width}-{mode}.png')
            toggle = card.locator('button')
            details = card.locator('#shoppingPinList')

            def expand(expected):
                expect(details).to_be_hidden()
                expect(toggle).to_have_text('Voir toute la liste')
                toggle.click()
                expect(toggle).to_have_text('Replier')
                expect(details).to_be_visible()
                assert details.locator('h3').all_text_contents() == groups
                for group, ul in zip(groups, details.locator('ul').all(), strict=True):
                    names = [r['name'] for r in expected if not r['done'] and r['group'] == group]
                    assert ul.locator('li').all_text_contents() == names
                assert rows() == expected
                assert home.evaluate('document.documentElement.scrollWidth <= innerWidth')
                assert card.evaluate('el=>el.scrollWidth <= el.clientWidth')
                assert home.url == url

            expand(saved)
            card.screenshot(path=f'/tmp/liste-{width}-{mode}.png')
            toggle.click()
            expect(details).to_be_hidden()
            expand(saved)
            check = kitchen.locator('#groups label').filter(has_text='Article 0').locator('input')
            check.click()
            expect(card).to_contain_text('17 restants')
            expect(details.locator('li')).to_have_count(17)
            home.reload()
            expect(card).to_contain_text('17 restants')
            kitchen.reload()
            expect(check).to_be_checked()
            check.click()
            expect(card).to_contain_text('18 restants')
            kitchen.click('[aria-label="Corriger Article 0"]')
            kitchen.fill('#shopEditName', 'Correction')
            kitchen.click('#shopEditSave')
            expect(card).to_contain_text('Correction')
            card.get_by_role('link', name='Ouvrir Courses').click()
            expect(home).to_have_url(url+'kitchen.html#courses')
            expect(home.locator('#shop')).to_be_visible()
            home.locator('#groups label').filter(has_text='Correction').click()
            home.go_back()
            expect(card).to_contain_text('17 restants')
            before = rows()
            kitchen.click('#shoppingPin')
            expect(card).to_be_hidden()
            home.reload()
            expect(card).to_be_hidden()
            assert rows() == before and before[0] == seed
            kitchen.click('#shoppingPin')
            home.evaluate('key=>localStorage.setItem(key,"invalid")', key)
            home.reload()
            expect(card).to_contain_text('Liste à vérifier')
            assert home.evaluate('key=>localStorage.getItem(key)', key) == 'invalid'
            home.evaluate('key=>localStorage.removeItem(key)', key)
            home.reload()
            expect(card).to_contain_text('Ajouter un premier article')
            expect(toggle).to_be_hidden()
            many = [dict(id=str(i), group=groups[i % 3], done=False,
                         name='X'*120 if i == 0 else f'Test {i}') for i in range(100)]

            def write(data):
                kitchen.evaluate('([k,v])=>localStorage.setItem(k,JSON.stringify(v))', [key, data])

            write(many)
            expect(card).to_contain_text('100 restants')
            expand(many)
            toggle.click()
            expect(details).to_be_hidden()
            write([seed])
            expect(card).to_contain_text('Tout est coché')
            expect(toggle).to_be_hidden()
            write([])
            expect(card).to_contain_text('Liste vide')
            write([seed, seed])
            expect(card).to_contain_text('Liste à vérifier')
            expect(toggle).to_be_hidden()
            print('PASS', width, mode, flush=True)
            context.close()
    browser.close()
