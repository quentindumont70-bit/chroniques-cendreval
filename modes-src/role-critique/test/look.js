import { Stage } from '../src/stage.js';
const c=document.createElement('canvas');document.body.style.margin=0;document.body.append(c);
const s=window.S=new Stage(c);const t0=performance.now();for(const x of s.build('kestrel')){} window.T=performance.now()-t0; s.resize(); s.fade=1; window.go=(n,dt=.05)=>{for(let i=0;i<n;i++)s.update(dt)}; window.ok=1;
