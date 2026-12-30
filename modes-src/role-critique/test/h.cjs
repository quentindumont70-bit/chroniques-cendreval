// harnais : S.update sans rendu, rendu seulement pour les captures
const {chromium}=require('playwright');
module.exports=async(o={})=>{
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const c=await b.newContext({viewport:{width:o.w||1280,height:o.h||720},hasTouch:!!o.touch,isMobile:!!o.touch,deviceScaleFactor:o.dpr||1});
 const p=await c.newPage();const errs=[];
 p.on('pageerror',e=>errs.push('PAGEERR '+e.message+(e.stack||'').slice(0,400)));p.on('console',m=>{if(m.type()=='error')errs.push('CONSOLE '+m.text().slice(0,400))});
 await p.addInitScript(([t,ls])=>{window.__test=t;window.__hold=1;if(ls)localStorage.setItem('outbinched-role-critique',JSON.stringify(ls))},[o.test||{},o.ls||null]);
 await p.goto('file://'+process.cwd()+'/dist/role-critique.html');
 await p.waitForFunction(()=>window.__rc?.ready,null,{timeout:120000});
 await p.evaluate(()=>{const {S,ui}=window.__rc;window.__spd=1;window.__iv=setInterval(()=>{if(window.__froze)return;for(let i=0;i<window.__spd;i++)S.update(.033);ui.frame()},33)});
 const shot=async(n)=>{await p.evaluate(()=>{const {S,ui}=window.__rc;window.__froze=1;S.render();S.nImg=0;S.render();ui.frame()});await p.screenshot({path:process.cwd()+'/shots/'+n+'.png',timeout:60000});await p.evaluate(()=>window.__froze=0)};
 return {b,p,errs,shot,spd:n=>p.evaluate(n=>window.__spd=n,n),ms:n=>p.waitForTimeout(n)};
};
