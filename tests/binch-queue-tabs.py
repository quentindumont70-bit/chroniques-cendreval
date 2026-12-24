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
    # Both tabs see the same route. A stale transfer must not overwrite a newer plan.
    for page in [a, b]:
        page.locator('#bq-route > summary').click()
    a.locator('#bq-route').get_by_role('button',name='Compléter').click()
    b.locator('#bq-route article').nth(1).wait_for()
    a.evaluate("key=>{navigator.locks.request(key,()=>new Promise(resolve=>window.releaseRoute=resolve))}",key)
    a.wait_for_function('!!window.releaseRoute')
    b.locator('.bq-transfer').click()
    a.evaluate('''key=>{
       const data=JSON.parse(localStorage[key]);
       data.route.budget=15;
       localStorage[key]=JSON.stringify(data);
       releaseRoute();
    }''',key)
    b.wait_for_function("document.querySelector('#bq-route summary').textContent.includes('/ 15 min')")
    b.evaluate("key=>navigator.locks.request(key,()=>true)",key)
    assert b.evaluate("key=>JSON.parse(localStorage[key]).rows.length",key)==1
    assert b.evaluate("key=>JSON.parse(localStorage[key]).route.budget",key)==15
    b.locator('.bq-transfer').click()
    a.locator('#binch-queue li').nth(1).wait_for()
    a.locator('[data-move=remove]').last.click()
    b.wait_for_function("document.querySelectorAll('#binch-queue li').length===1")
    assert b.evaluate("key=>JSON.parse(localStorage[key]).route.steps.length",key)==2
    # Hold a route-state mutation while another tab changes that row: no stale
    # completion may overwrite the newer local decision.
    if not b.locator('#bq-route').evaluate('e=>e.open'):
        b.locator('#bq-route > summary').click()
    b.locator('#bq-route').get_by_role('button',name='Commencer · Perso · A').wait_for()
    a.evaluate("key=>{navigator.locks.request(key,()=>new Promise(resolve=>window.releasePlay=resolve))}",key)
    a.wait_for_function('!!window.releasePlay')
    b.locator('#bq-route').get_by_role('button',name='Fait ✓ · Perso · A').click()
    a.evaluate("""key=>{const data=JSON.parse(localStorage[key]);data.rows[0].state=1;localStorage[key]=JSON.stringify(data);releasePlay()}""",key)
    b.wait_for_function("document.querySelector('#bq-route .bq-follow').textContent.includes('1 en cours')")
    b.evaluate("key=>navigator.locks.request(key,()=>true)",key)
    assert b.evaluate("key=>JSON.parse(localStorage[key]).rows[0].state",key)==1
    # A newer queue snapshot wins over a pending decision, with no phantom undo.
    b.locator('#bq-return > summary').click()
    a.evaluate("key=>{navigator.locks.request(key,()=>new Promise(resolve=>window.releaseDecision=resolve))}",key)
    a.wait_for_function('!!window.releaseDecision')
    b.locator('[data-decision="p:a"]').click()
    a.evaluate('''key=>{
       const data=JSON.parse(localStorage[key])
       data.rows[0].state=0
       localStorage[key]=JSON.stringify(data)
       releaseDecision()
    }''',key)
    b.evaluate("key=>navigator.locks.request(key,()=>true)",key)
    assert b.evaluate("key=>JSON.parse(localStorage[key]).rows[0].state",key)==0
    assert b.evaluate("key=>!JSON.parse(localStorage[key]).decisions",key)
    b.locator('[data-decision="p:a"]').click()
    b.get_by_role('button',name='Annuler ma dernière décision').wait_for()
    a.wait_for_function("document.querySelector('li select').selectedIndex===2")
    a.locator('li select').select_option(index=0)
    b.wait_for_function("document.querySelector('li select').selectedIndex===0")
    assert b.evaluate("key=>JSON.parse(localStorage[key]).decisions.length",key)==0
    # Hold a queued edit while another writer replaces the original snapshot.
    a.evaluate("""key => {navigator.locks.request(key,()=>new Promise(resolve=>window.release=resolve))}""",key)
    a.wait_for_function('!!window.release')
    b.locator('[data-move=remove]').click()
    a.evaluate("""key => {localStorage[key]=JSON.stringify({version:1,rows:[{id:'p:a',state:1}]});release()}""",key)
    b.locator('#binch-queue > [role=status]').filter(has_text='Données modifiées ailleurs').wait_for()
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
