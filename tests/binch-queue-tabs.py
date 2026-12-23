"""Isolated two-tab test with synthetic records, no server or network."""
from pathlib import Path
from playwright.sync_api import sync_playwright

script = (Path(__file__).resolve().parents[1] / 'public/binch/session-queue.js').read_text()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    context = browser.new_context()
    context.set_default_timeout(4000)
    context.route('**/*', lambda r: r.fulfill(content_type='text/html', body='<section id="binch-resume"></section>'))
    a, b = context.new_page(), context.new_page()
    for page in [a, b]:
        page.goto('https://test.invalid/')
        if page == a:
            page.evaluate("""() => {
              localStorage['grimoire.hub.v3']=JSON.stringify({data:{pseudo:'Fake'}})
              localStorage['binch.custom.objectives.v1.fake..']=JSON.stringify([{id:'a',title:'A'},{id:'b',title:'B'}])
            }""")
        page.add_script_tag(content=script)
        page.locator('#binch-queue > summary').click()
    a.locator('#binch-queue > div button').first.click()
    b.locator('li').wait_for()
    key = a.evaluate("Object.keys(localStorage).find(k=>k.startsWith('binch.queue.'))")
    # Hold a queued edit while another writer replaces the original snapshot.
    a.evaluate("""key => {navigator.locks.request(key,()=>new Promise(resolve=>window.release=resolve))}""",key)
    a.wait_for_function('!!window.release')
    b.locator('[data-move=remove]').click()
    a.evaluate("""key => {localStorage[key]=JSON.stringify({version:1,rows:[{id:'p:a',state:1}]});release()}""",key)
    b.get_by_text('Données modifiées ailleurs', exact=False).wait_for()
    assert b.locator('li select').input_value() == 'En cours'
    a.evaluate("""() => {localStorage['grimoire.hub.v3']=JSON.stringify({data:{pseudo:'Other'}})}""")
    b.wait_for_function("document.querySelector('summary').textContent.includes('other')")
    assert b.locator('li').count() == 0
    b.locator('#bq-person').select_option(value=key)
    assert b.locator('li select').input_value() == 'En cours'
    a.evaluate("key => localStorage[key]='broken'",key)
    b.get_by_text('File indisponible').wait_for()
    assert b.locator('#binch-queue > div button').first.is_disabled()
    print('Two tabs OK')
