"""Run with Python Playwright and Chromium from the repository root."""
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from threading import Thread
from shutil import which
import os
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
ThreadingHTTPServer.request_queue_size=64
server=ThreadingHTTPServer(('127.0.0.1',0),Quiet)
Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/big-cthu-beta/'
screens=os.environ.get('MASSAGE_SHOTS')
key='big-cthu-massage-skills-v1'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=which('chromium'))
 for width,height in [(393,852),(320,568),(1366,900)]:
  c=b.new_context(viewport=dict(width=width,height=height),has_touch=width<600,service_workers='block',reduced_motion='reduce')
  c.route('https://**',lambda route:route.abort())
  p=c.new_page()
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.set_default_timeout(8000)
  def shot(name):
   if screens:p.screenshot(path=str(Path(screens)/f'{width}-{name}.png'))
  def fits():
   assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
  p.goto(url)
  p.locator('#cockpitViewLocal').click()
  p.locator('#compactMassage').evaluate('e=>e.scrollIntoView({block:"center"})')
  shot('cockpit')
  fits()
  p.locator('#compactMassage').click()
  expect(p.locator('h1')).to_have_text('École Massage')
  fits()
  shot('ecole')
  assert p.locator('#lessons details').count()==12
  assert p.locator('#preview figure').count()==4
  assert p.evaluate('k=>localStorage.getItem(k)',key)==None
  p.locator('#start').click()
  p.locator('#next').click()
  expect(p.locator('#phaseCount')).to_contain_text('1 sur 4')
  p.locator('#pause').click()
  t=p.locator('#clock').inner_text()
  p.wait_for_timeout(1100)
  assert p.locator('#clock').inner_text()==t
  p.locator('#pause').click()
  p.wait_for_timeout(1200)
  assert p.locator('#clock').inner_text()!=t
  p.locator('#next').click()
  shot('guide')
  assert p.locator('#guide').evaluate('e=>e.scrollWidth<=e.clientWidth')
  p.locator('#stop').click()
  expect(p.locator('#guide')).to_be_hidden()
  p.locator('header a').click()
  expect(p.locator('#compactMassage')).to_be_visible()
  p.locator('#compactMassage').click()
  for d in [20,30,10]:
   p.locator(f'button[data-plan="{d//10-1}"]').click()
   p.locator('#start').click()
   for i in range(4):
    p.locator('#next').click()
    expect(p.locator('#phaseCount')).to_contain_text(f'{i+1} sur 4')
   p.locator('#next').click()
   expect(p.locator('#guide')).to_be_hidden()
  for i in range(12):
   row=p.locator('#lessons details').nth(i)
   row.locator('summary').click()
   fits()
   assert row.locator('svg').bounding_box()['width']>=240
   if i==6:
    row.evaluate('e=>e.scrollIntoView()')
    shot('epaules')
   row.locator('summary').click()
  p.locator('summary').first.click()
  p.locator('#lessons input').first.check()
  p.reload()
  expect(p.locator('#score')).to_have_text('1 / 12')
  p.once('dialog',lambda d:d.dismiss())
  p.locator('#reset').click()
  expect(p.locator('#score')).to_have_text('1 / 12')
  p.once('dialog',lambda d:d.accept())
  p.locator('#reset').click()
  expect(p.locator('#score')).to_have_text('0 / 12')
  for name in ['organic','medical','garden','tidecrypt','premium']:
   p.locator('#cthuThemeToggle').click()
   p.locator('button[data-palette='+name+']').click()
   p.locator('.palette-actions button').last.click()
   expect(p.locator('html')).to_have_attribute('data-cthu-theme',name)
   assert p.evaluate("getComputedStyle(document.body,'::before').position==='fixed'")
   fits()
   if name=='garden':shot('jardin')
  p.locator('header a').click()
  p.locator('#daySettings > summary').click()
  p.locator('#localTentaclesConfigure').click()
  p.locator('[data-family="massage"] input').check()
  p.locator('#localTentaclesSave').click()
  p.locator('#localTentaclesCards [data-tentacle="massage"]').click()
  expect(p.locator('h1')).to_have_text('École Massage')
  assert not errors,errors
  print('PASS',width,flush=True)
  c.close()
 c=b.new_context(service_workers='block')
 p=c.new_page()
 p.add_init_script("Object.defineProperty(window,'localStorage',{get(){throw Error('unavailable')}})")
 p.goto(url+'massage.html')
 expect(p.locator('#storage')).to_contain_text('indisponible')
 p.locator('#start').click()
 p.keyboard.press('Escape')
 expect(p.locator('#guide')).to_be_hidden()
 print('PASS unavailable storage')
 c.close()
 c=b.new_context(service_workers='block')
 c.route('https://**',lambda route:route.abort())
 p=c.new_page()
 p.set_default_timeout(9000)
 p.goto(url)
 p.locator('#cockpitViewFull').click()
 p.locator('#cthu-explore > summary').click()
 p.locator('[data-cockpit-module=massage]').click()
 expect(p.locator('h1')).to_have_text('École Massage')
 p.clock.install()
 p.locator('#start').click()
 p.locator('#next').click()
 p.clock.fast_forward(121000)
 expect(p.locator('#clock')).to_have_text('00:00')
 expect(p.locator('#phaseCount')).to_contain_text('1 sur 4')
 expect(p.locator('#notice')).to_contain_text('accord')
 p.keyboard.press('Escape')
 expect(p.locator('#guide')).to_be_hidden()
 print('PASS full view, clock expiry, no automatic phase change')
 b.close()
server.shutdown()
