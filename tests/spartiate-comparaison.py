"""Run with Playwright and local Chromium, using only synthetic browser storage."""
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

root = (Path(__file__).resolve().parents[1] / 'big-cthu-beta').resolve()
key = 'big-cthu-spartiate-carnet-v1'
url = 'http://localhost/spartiate.html'
row = dict(date='2001-01-01', name='Test A', variant='Fictive', tempo='Test',
           load='2,5 kg', unit='reps', propre=True, note='Test', series=[2, 4])
rows = [row, dict(row, date='2001-01-02', series=[4, 5, 6]),
        dict(row, date='2001-01-03', series=[8, 3]),
        dict(row, date='2001-01-04', series=[99], propre=False),
        dict(row, name='Test B', load='Sans charge', series=[1])]


def local(route):
    parsed = urlsplit(route.request.url)
    path = (root / parsed.path.lstrip('/')).resolve()
    if parsed.hostname == 'localhost' and root in path.parents and path.is_file():
        return route.fulfill(path=path)
    route.abort()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    for width in [375, 1280]:
        context = browser.new_context(viewport=dict(width=width, height=812),
                                      is_mobile=width == 375, has_touch=width == 375,
                                      service_workers='block')
        context.route('**/*', local)
        page = context.new_page()
        page.set_default_timeout(5000)
        errors = []
        page.on('pageerror', lambda e: errors.append(e.stack))
        page.goto(url)
        page.evaluate('([k,r])=>localStorage.setItem(k, JSON.stringify(r))', [key, rows])
        page.reload()
        panel = page.locator('#sp-review')
        before = page.evaluate('JSON.stringify(localStorage)')
        rest = page.locator('#sp-rhythm-manual')
        assert rest.get_attribute('aria-pressed') == 'true'
        summary = panel.locator('summary')
        summary.tap() if width == 375 else summary.press('Enter')
        report = panel.locator('#sp-review-report')
        report.locator('table').wait_for()
        assert '2001-01-04' in panel.inner_text() and '99' not in report.inner_text()
        assert '27,5' in report.inner_text() and '-10' in report.inner_text()
        assert panel.evaluate('p=>p.scrollWidth<=p.clientWidth+1 && p.getBoundingClientRect().right<=innerWidth')
        page.select_option('#sp-review-start', '2001-01-01')
        assert '+12,5' in report.inner_text()
        page.select_option('#sp-review-move', index=1)
        assert 'Sans charge' in panel.inner_text()
        page.select_option('#sp-review-move', index=0)
        form = page.locator('#sp-route-form')
        results = form.locator('[name=results]')
        results.fill('7')
        page.once('dialog', lambda d: d.dismiss())
        page.click('#sp-review-use')
        assert results.input_value() == '7'
        page.once('dialog', lambda d: d.accept())
        page.click('#sp-review-use')
        assert results.input_value() == '' and results.evaluate('e=>e===document.activeElement')
        assert form.locator('[name=load]').input_value() == '2,5 kg'
        assert not form.locator('[name=propre]').is_checked()
        hint = page.locator('#sp-review-hint')
        assert '2001-01-03' in hint.inner_text() and '8 / 3' in hint.inner_text()
        form.locator('[name=tempo]').fill('Modifié')
        assert hint.is_hidden()
        assert page.evaluate('JSON.stringify(localStorage)') == before
        other = context.new_page()
        other.goto(url)
        other.evaluate('([k,r])=>localStorage[k]=JSON.stringify(r)', [key, rows[:1]])
        page.wait_for_function("document.querySelector('#sp-review-last').textContent.includes('2001-01-01')")
        assert rest.get_attribute('aria-pressed') == 'true'
        assert form.locator('[name=tempo]').input_value() == 'Modifié'
        other.evaluate("k=>localStorage[k]='broken'", key)
        page.locator('#sp-review-empty').get_by_text('Carnet indisponible', exact=False).wait_for()
        assert not panel.locator('#sp-review-use').is_visible()
        assert page.evaluate('k=>localStorage[k]', key) == 'broken'
        assert not errors, errors
        print(width, 'OK')
        context.close()
