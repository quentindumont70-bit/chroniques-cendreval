import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {join,resolve} from 'node:path';
import {once} from 'node:events';

const require=createRequire(join(process.env.PLAYWRIGHT_DIR,'package.json'));
const {webkit,devices}=require('playwright');
const root=resolve('big-cthu-beta');
const allowed=new Set(['spartiate.html','spartiate-suivi.html','force.html','manifest.webmanifest']);
const server=createServer(async(req,res)=>{
 const name=new URL(req.url,'http://localhost').pathname.slice(1);
 if(!allowed.has(name)){res.writeHead(404);res.end();return}
 try{const b=await readFile(join(root,name));res.writeHead(200,{'Content-Type':name.endsWith('.html')?'text/html; charset=utf-8':'application/manifest+json','Cache-Control':'no-store'});res.end(b)}
 catch{res.writeHead(404);res.end()}
});
server.listen(0,'127.0.0.1');await once(server,'listening');
const origin='http://127.0.0.1:'+server.address().port;
let browser,context;
const errors=[];
try{
 browser=await webkit.launch();
 context=await browser.newContext({...devices['iPhone 13'],timezoneId:'Europe/Paris',acceptDownloads:true});
 const page=await context.newPage();page.setDefaultTimeout(12000);
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 await page.clock.setFixedTime(new Date('2026-12-07T10:00:00+01:00'));
 const text=async(sel,expected)=>page.waitForFunction(({sel,expected})=>document.querySelector(sel)?.textContent.includes(expected),{sel,expected},{timeout:12000});
 const fit=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+2),'horizontal overflow');
 await page.goto(origin+'/spartiate.html');
 await text('#title','Bouclier');
 await fit();
 await page.locator('#sp-coach select[name=sleep]').selectOption('4');
 await page.locator('#sp-coach select[name=energy]').selectOption('4');
 await page.locator('#sp-coach select[name=sore]').selectOption('1');
 await page.locator('#sp-coach select[name=pain]').selectOption('no');
 await page.locator('#sp-coach button[type=submit]').click();
 await text('#sp-adaptive-decision','Séance habituelle');
 console.log('PASS coach: actual form and adaptive update');
 await page.locator('#sp-combat-open').click();
 await page.locator('#sp-combat-dialog[open]').waitFor();
 const article=page.locator('#sp-combat-host #list article:visible').first();
 await article.locator('input[name=weight]').fill('0');
 await article.locator('input[name=reps]').fill('8');
 await article.locator('input[name=count]').fill('1');
 await article.locator('button[type=submit]').click();
 await text('#sp-hud-sets','1');
 await text('#sp-combat-timer-status','Repos lancé');
 await page.locator('#sp-combat-stop').click();
 await text('#sp-combat-clock','00:00');
 await page.locator('#sp-combat-finish').click();
 await text('#sp-hud-done','1 /');
 await page.locator('#sp-combat-close').click();
 await page.locator('#sp-combat-dialog[open]').waitFor({state:'detached'});
 await text('#av-total','1');
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('big-cthu-v2-strength-v1')).length),1);
 await page.reload();
 await text('#av-total','1');
 assert.equal(await page.locator('#list article').first().locator('input[type=checkbox]').isChecked(),true);
 console.log('PASS combat: actual set saved, rest started, movement checked, restored on reload');
 await page.goto(origin+'/force.html');
 await text('#sets','1');
 console.log('PASS shared force journal');
 await page.goto(origin+'/spartiate-suivi.html');
 await text('#dbStatus','Stockage local disponible');
 // Only synthetic images and measurements, never real user data.
 async function createPhoto(color){
  const b64=await page.evaluate(color=>{const c=document.createElement('canvas');c.width=48;c.height=64;const ctx=c.getContext('2d');ctx.fillStyle=color;ctx.fillRect(0,0,48,64);return c.toDataURL('image/png').split(',')[1]},color);
  await page.locator('#file-face').setInputFiles({name:'synthetic.png',mimeType:'image/png',buffer:Buffer.from(b64,'base64')});
  await text('#status','Photo préparée');
 }
 await page.locator('#date').fill('2026-12-05');await page.locator('#weight').fill('65');await createPhoto('#aa8866');
 await page.locator('#save').click();await text('#status','Bilan enregistré');
 await page.locator('#new').click();
 await page.locator('#date').fill('2026-12-07');await page.locator('#weight').fill('65.5');await createPhoto('#ccbbaa');
 await page.locator('#save').click();await text('#status','Bilan enregistré');
 await page.locator('#gallery-endpoints').click();
 await text('#gallery-count','2');
 await text('#gallery-gap','2 j');
 await page.locator('#gallery-wipe').click();
 await page.locator('.gallery-stage').waitFor();
 await page.locator('#gallery-range').evaluate(el=>{el.value='30';el.dispatchEvent(new Event('input',{bubbles:true}))});
 await text('#gallery-split-label','70 %');
 assert.equal(await page.locator('.gallery-stage img').count(),2);
 await text('#metrics','+0,5');
 await page.reload();await text('#dbStatus','Stockage local disponible');await text('#gallery-count','2');await fit();
 console.log('PASS photo gallery: real IndexedDB, local image conversion, before/after slider, persistence');
 assert.deepEqual(errors,[],'uncaught browser JavaScript errors');
 console.log('PASS no uncaught JavaScript errors, no horizontal overflow on the two sports screens');
}finally{await context?.close();await browser?.close();await new Promise(r=>server.close(r))}
