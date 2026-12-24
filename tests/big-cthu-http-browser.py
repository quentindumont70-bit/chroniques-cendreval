"""Actual Chromium HTTP boundary test. Fictional sessions only, no login UI."""
import json
import os
import selectors
import subprocess
import tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
# A disposable self-signed loopback certificate is generated for this
# test only. Do not retain or use it for any real authentication/service.
tls_dir=tempfile.TemporaryDirectory(prefix='bigcthu-http-fixture-')
cert=Path(tls_dir.name)/'fixture.crt';key=Path(tls_dir.name)/'fixture.key'
subprocess.run(['openssl','req','-x509','-newkey','rsa:2048','-nodes','-days','1','-subj','/CN=localhost','-addext','subjectAltName=IP:127.0.0.1,DNS:localhost','-keyout',str(key),'-out',str(cert)],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
fixture=subprocess.Popen(['node',str(root/'tests/fixtures/big-cthu-http-bench.mjs'),'--tls',str(key),str(cert)],cwd=root,stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True,bufsize=1)
def line(timeout=10):
    selector=selectors.DefaultSelector()
    try:
        selector.register(fixture.stdout,selectors.EVENT_READ)
        if not selector.select(timeout):raise RuntimeError('Local fixture did not respond.')
        value=fixture.stdout.readline()
        if not value:raise RuntimeError('Local fixture exited.')
        return json.loads(value)
    finally:selector.close()

try:
    f=line()
    endpoint='/api/me/workspace'
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox','--disable-background-networking'])
        contexts=[]
        def account(handle,w,h):
            c=browser.new_context(viewport=dict(width=w,height=h),is_mobile=w<600,has_touch=w<600,service_workers='block',ignore_https_errors=True)
            contexts.append(c)
            c.route('**/*',lambda route:route.continue_() if route.request.url.startswith((f['base']+'/',f['otherBase']+'/')) else route.abort())
            # Playwright injects the fictional opaque cookie into an isolated
            # browser context (NOT a real sign-in). The loopback server uses
            # disposable TLS; the future provider must supply trusted HTTPS.
            c.add_cookies([dict(name=f['cookieName'],value=handle,url=f['base'],httpOnly=True,secure=True,sameSite='Strict')])
            p=c.new_page();p.goto(f['base']+'/bench',wait_until='domcontentloaded')
            assert f['cookieName'] not in p.evaluate('document.cookie')
            return p
        a=account(f['A'],375,812)
        b=account(f['B'],1280,800)
        def api(page,command=None,path=endpoint):
            return page.evaluate("""async ({path,command})=>{
              const options=command?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(command)}:{};
              const r=await fetch(path,{...options,credentials:'same-origin'});
              return {status:r.status,cache:r.headers.get('Cache-Control'),body:await r.json()};
            }""",dict(path=path,command=command))
        def expect(result,status):
            assert result['status']==status,result
            assert result['cache']=='no-store, private'
            return result['body']
        assert expect(api(a),200)=={'revision':0,'exists':False,'state':None}
        assert expect(api(b),200)=={'revision':0,'exists':False,'state':None}
        original={'version':1,'active':['agenda','courses'],'items':[{'id':'shared-id','tool':'courses','title':'Pomme fictive Alpha','date':'','done':False}]}
        imported=expect(api(a,{'op':'import','expectedRevision':0,'backup':json.dumps(original),'replaceExisting':False}),200)
        assert imported['state']==original
        assert expect(api(b),200)['exists']==False
        bravo={'version':1,'active':['maison'],'items':[{'id':'shared-id','tool':'maison','title':'Balcon fictif Bravo','date':'','done':False}]}
        expect(api(b,{'op':'import','expectedRevision':0,'backup':json.dumps(bravo),'replaceExisting':False}),200)
        assert expect(api(a,{'op':'mutate','expectedRevision':1,'change':{'kind':'toggle','id':'shared-id'}}),200)['state']['items'][0]['done']
        assert expect(api(b),200)['state']==bravo
        # A stale write from the same browser cannot overwrite the revision.
        assert expect(api(a,{'op':'mutate','expectedRevision':1,'change':{'kind':'toggle','id':'shared-id'}}),409)['error']['code']=='CONFLICT'
        assert json.loads(expect(api(b,path=endpoint+'/export'),200)['backup'])==bravo
        # Cross-origin from an actual different port: cookies are not proof
        # of same origin. Browser-generated Origin and preflight are refused.
        a.goto(f['otherBase']+'/bench',wait_until='domcontentloaded')
        result=a.evaluate("""async ({target})=>{
          const get=await fetch(target,{credentials:'include',mode:'cors'}).then(()=>false,()=>true);
          const post=await fetch(target,{method:'POST',credentials:'include',mode:'cors',headers:{'Content-Type':'application/json'},
            body:JSON.stringify({op:'mutate',expectedRevision:2,change:{kind:'toggle',id:'shared-id'}})}).then(()=>false,()=>true);
          return {get,post};
        }""",dict(target=f['base']+endpoint))
        assert result=={'get':True,'post':True},result
        a.goto(f['base']+'/bench',wait_until='domcontentloaded')
        assert expect(api(a),200)['revision']==2
        # Revoke the simulated credential on the test server, no UI login.
        fixture.stdin.write('revoke-alpha\n');fixture.stdin.flush()
        assert line()=={'revoked':True}
        assert expect(api(a),401)['error']['code']=='AUTH_REQUIRED'
        assert expect(api(a,{'op':'delete','expectedRevision':2,'confirmation':'DELETE_WORKSPACE'}),401)['error']['code']=='AUTH_REQUIRED'
        assert expect(api(b),200)['state']==bravo
        a2=account(f['A2'],844,375)
        assert expect(api(a2),200)['state']['items'][0]['done']
        assert expect(api(a2,{'op':'delete','expectedRevision':2,'confirmation':'DELETE_WORKSPACE'}),200)=={'revision':3,'exists':False,'state':None}
        assert expect(api(b),200)['state']==bravo
        for c in contexts:c.close()
        browser.close()
        print('Chromium loopback 375/844/1280: isolation, cookie HttpOnly, cross-origin GET/POST, conflict, files, revoke and delete OK',flush=True)
finally:
    if fixture.poll() is None:
        try:fixture.stdin.write('stop\n');fixture.stdin.flush();fixture.stdin.close();fixture.wait(timeout=5)
        except Exception:fixture.terminate();fixture.wait(timeout=5)
    tls_dir.cleanup()
