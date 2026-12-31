"""Depuis le dépôt, CHROMIUM=/chemin/chromium python modes-src/cockpit/outils/endurance.py 393
Playwright Python. Profil éphémère et vrai public/outbinched/. Ajouter --strict après correction.
"""
import argparse, functools, json, os, time
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright

args = argparse.ArgumentParser()
args.add_argument('width', type=int, choices=[393,1280])
args.add_argument('--strict',action='store_true')
args.add_argument('--start',type=int,default=0,choices=range(8))
args.add_argument('--limit',type=int,default=8,choices=range(1,9))
args.add_argument('--rounds',type=int,default=1)
opts=args.parse_args()
class Local(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

public=Path(__file__).resolve().parents[3]/'public'
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Local,directory=str(public)))
Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}/outbinched/'
# Instrumenter seulement le document hôte. Ne pas conserver les cadres ou les fonctions mesurées.
observer="""if (window===top) {
 localStorage.setItem('cendreval-temoin','intact');
 localStorage.setItem('outbinched-cockpit-render-v1','[50,180]');
 const intervals=new Set(), alarms=new Set();
 const schedule=window.setTimeout, repeat=window.setInterval, clear=window.clearInterval;
 window.setInterval=(fn,ms,...args)=>{const i=repeat(fn,ms,...args);intervals.add(i);return i};
 window.clearInterval=i=>{intervals.delete(i);clear(i)};
 const cancel=window.clearTimeout;
 window.setTimeout=(fn,ms,...args)=>{
   if(ms!==3000||typeof fn!=='function')return schedule(fn,ms,...args);
   const id=schedule(()=>{alarms.delete(id);fn(...args)},ms);alarms.add(id);return id;
 };
 window.clearTimeout=i=>{alarms.delete(i);cancel(i)};
 const raf=window.requestAnimationFrame;
 let calls=0, nodes=0;
 window.requestAnimationFrame=fn=>raf(t=>{calls++;fn(t)});
 const audios=[];
 const Native=window.AudioContext;
 window.AudioContext=class extends Native{constructor(...a){super(...a);audios.push(new WeakRef(this))}};
 new MutationObserver(xs=>{for(const x of xs)nodes+=x.addedNodes.length})
 .observe(document,{childList:true,subtree:true});
 window.stats=()=>({calls,nodes,intervals:intervals.size,alarms:alarms.size,
   audio:audios.map(v=>v.deref()?.state).filter(s=>s&&s!=='closed'),
   frames:document.querySelectorAll('iframe').length,
   containers:document.querySelectorAll('.cadre').length,
   canvases:document.querySelectorAll('canvas').length});
}"""

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),ignore_default_args=['--disable-dev-shm-usage'],
          args=['--disable-gpu-shader-disk-cache','--use-angle=swiftshader','--enable-unsafe-swiftshader','--in-process-gpu','--no-zygote'])
    mobile=opts.width==393
    p=browser.new_page(viewport=dict(width=opts.width,height=852 if mobile else 800),has_touch=mobile,reduced_motion='reduce')
    p.set_default_timeout(35000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('response',lambda r:errors.append(str(r.status)+' '+r.url) if r.status>=400 else None)
    p.add_init_script(observer)
    p.goto(base)
    # La journalisation des sélecteurs par DevTools retient les éléments détachés.
    # Ne remonter que le booléen de visibilité et libérer la poignée.
    def visible(q):
        p.wait_for_function("q => !!document.querySelector(q)?.getClientRects().length",arg=q,polling=75).dispose()
    click=p.tap if mobile else p.click
    click('#t-cabine')
    visible('body[data-lieu=cabine] #interface:not(.efface) #v-modes')
    cdp=p.context.new_cdp_session(p)
    def stats():return p.evaluate('window.stats()')
    def snapshot(label,**kw):
        cdp.send('Runtime.discardConsoleEntries')
        cdp.send('HeapProfiler.collectGarbage')
        counts=cdp.send('Memory.getDOMCounters')
        heap=round(cdp.send('Runtime.getHeapUsage')['usedSize']/1048576,2)
        s=stats()
        print(json.dumps(dict(stage=label,width=opts.width,heapMiB=heap,**counts,**kw,host=s)),flush=True)
        assert len(p.frames)==1 and not s['frames'] and not s['containers']
        assert p.evaluate("localStorage.getItem('cendreval-temoin')==='intact'")
        assert not errors,errors
        return s
    assert p.locator('#pastilles button').count()==17
    start=stats();tic=time.monotonic()
    for i in range(17):click('#apres')
    baseline=snapshot('rail',added=stats()['nodes']-start['nodes'],railMs=round((time.monotonic()-tic)*1000))
    for loop in range(opts.rounds):
        for i in range(opts.start,min(8,opts.start+opts.limit)):
            click('#v-modes')
            choices=p.locator('#repertoire .grille button+button')
            assert choices.count()==8
            choice=choices.nth(i);name=choice.get_attribute('aria-label')
            choice.tap() if mobile else choice.click()
            visible('#hote:not([hidden]) .cadre')
            mode=p.get_attribute('#hote','data-mode')
            if mode=='accalmie': visible('.accalmie-ui')
            else:
                visible('.cadre iframe')
                f=p.frames[1]
                f.wait_for_load_state()
                f.wait_for_function("!!document.querySelector('canvas')||document.body.innerText.trim().length>40")
                assert f.url.startswith(base)
                del f
            s=stats();p.wait_for_timeout(450);live=stats()
            if opts.strict and mode!='accalmie':
                assert live['calls']==s['calls'] and live['intervals']==0 and 'running' not in live['audio'], live
            tic=time.monotonic()
            if p.is_visible('#remonter'): click('#remonter')
            else:
                quit=p.frame_locator('.cadre iframe').get_by_text('Quitter',exact=True).first
                quit.tap() if mobile else quit.click()
            visible('#interface:not(.efface) #v-modes')
            elapsed=round((time.monotonic()-tic)*1000)
            assert p.inner_text('#nom') in name and p.url.endswith('#cabine')
            pending=stats()['alarms']
            if opts.strict: assert pending==0
            click('#options-cabine');click('#reglages-cabine .actions button:last-child')
            click('#v-carte');visible('body[data-lieu=surface] #interface:not(.efface) #v-modes')
            click('#v-journal');assert p.locator('#carnet .liste button').count()==17;click('#carnet .ferme')
            click('#ouvrir-atelier');visible('#atelier li');click('#atelier .tete button')
            click('#v-cabine');visible('body[data-lieu=cabine] #interface:not(.efface) #v-modes')
            out=snapshot(mode,loop=loop,returnMs=elapsed,pending=pending,duringMode=live['calls']-s['calls'],timers=live['intervals'],audio=live['audio'])
            assert out['canvases']==baseline['canvases'] and len(out['audio'])<=1
            if opts.strict:assert out['intervals']==baseline['intervals']
    browser.close()
server.shutdown()
