"""Depuis la racine, avec Chromium et playwright Python, lancer python tests/kitchen-bulk.py."""
import json
import shutil
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright, expect

key = 'big-cthu-kitchen-shopping-v1'
rows = [dict(id=str(i), group=g, done=i == 1, name='Test '+str(i), extra=i)
        for i, g in enumerate(['Boucher', 'Boucher', 'Fromager'])]
server = ThreadingHTTPServer(('127.0.0.1', 0), SimpleHTTPRequestHandler)
threading.Thread(target=server.serve_forever, daemon=True).start()
url = f'http://127.0.0.1:{server.server_port}/big-cthu-beta/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    for width in (375, 1366):
        context = browser.new_context(viewport=dict(width=width, height=800), has_touch=width == 375, service_workers='block')
        page = context.new_page()
        page.set_default_timeout(3500)
        page.on('dialog', lambda d: d.accept())
        page.goto(url+'kitchen.html#courses')
        def write(data):
            page.evaluate('([k,v])=>localStorage.setItem(k,v)', [key, json.dumps(data)])
        def read():
            return json.loads(page.evaluate('k=>localStorage.getItem(k)', key))
        write(rows)
        page.reload()
        page.select_option('#shopStore', 'Boucher')
        page.click('#bulkPanel summary')
        expect(page.locator('#bulkRows input')).to_have_count(2)
        def select(action):
            page.click('#bulkAll')
            page.select_option('#bulkAction', action)
        select('check')
        assert read() == rows
        page.click('#bulkApply')
        assert read() == [dict(rows[0], done=True), *rows[1:]]
        page.click('#bulkUndo')
        assert read() == rows
        select('Fromager')
        page.fill('#shopFind', 'Test 1')
        expect(page.locator('#bulkApply')).to_be_disabled()
        select('Fromager')
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        page.click('#bulkApply')
        moved = [rows[0], dict(rows[1], group='Fromager'), rows[2]]
        assert read() == moved
        page.reload()
        page.click('#bulkPanel summary')
        select('uncheck')
        other = page.context.new_page()
        other.goto(url+'kitchen.html#courses')
        other.evaluate('([k,v])=>localStorage.setItem(k,v)', [key, json.dumps(rows)])
        other.close()
        page.click('#bulkApply')
        expect(page.locator('#shopReload')).to_be_visible()
        assert read() == rows
        print(width, 'OK')
        context.close()
    browser.close()
server.shutdown()
