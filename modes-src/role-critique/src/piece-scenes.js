import * as THREE from 'three';
import {Kit,reveal} from './kit.js';import {hash} from './sdf.js';import {plateau,peindre,lueur} from './tente.js';import {Y} from './arena.js';
const FLOOR=[[52,35,48],[88,54,60],[132,83,75],[179,125,94]],BRASS=[[84,52,43],[139,95,59],[207,157,94]];
function seat(k,x,z,s=1){k.at(x,Y,z,0,s);k.box('plank','#64433d',0,.055,0,.082,.021,.065).box('noise','#963f53',0,.068,0,.073,.012,.06).box('noise','#9b4d5c',0,.102,-.03,.073,.064,.014);for(let a of [-.031,.031])for(let b of [-.023,.023])k.box('plank','#4b3034',a,.025,b,.01,.05,.01);k.world()}
function lamp(k,g,x,z,h=.21){k.box('noise','#9d7751',x,Y+h,z,.026,.032,.026);k.box('noise','#f6d29a',x,Y+h,z+.015,.018,.02,.004);return lueur(g,'#ffd092',x,Y+h,z+.02,.25,.6)}
function arch(k,x,z,w,h){for(let side of [-1,1]){let X=x+side*w*.5;k.box('brick','#987853',X,Y+h*.5,z,.045,h,.05).box('noise','#e6bd77',X,Y+.02,z,.06,.025,.06).box('noise','#c59b67',X,Y+h,z,.06,.026,.061)}const radius=w*.5;for(let i=0;i<13;i++){let a=i*Math.PI/12;let cx=x+Math.cos(a)*radius,cy=Y+h+Math.sin(a)*radius*.62;k.box('noise',i%2?'#b58c5a':'#d8ae6f',cx,cy,z,.052,.045,.055,[0,0,a])}}
function curtain(k,x,z){for(let i=0;i<9;i++){let px=x+(i-4)*.012,d=.02+Math.sin(i*1.6)*.008;k.box('noise',i%3?'#713248':'#a44b5d',px,Y+.19,z+d/2,.016,.32,d)}k.box('noise','#d1ac6e',x,Y+.15,z+.024,.115,.011,.01)}
export function buildPieceScene(kind){if(!['theatre','coulisses','repetition','scene'].includes(kind))throw Error('Maquette A8 inconnue');const g=plateau(peindre(384,(x,z,i,j,r)=>r>.607?[BRASS,1+hash(i,j)*.8]:[FLOOR,1.3+hash(i>>4,j>>4)*1.8+(Math.floor((x+.4)*85)%5===0?-.7:0)]),'#2d2337'),k=new Kit(),lights=[];
 if(kind==='coulisses'){for(let x of [-.35,.35]){for(let y of [.08,.17,.26]){k.box('plank','#ba8a50',x,Y+y,-.26,.24,.02,.09);for(let j=0;j<8;j++){const h=.04+hash(j,3)*.035;k.box('noise',j%3?'#78545d':'#707889',x-.10+j*.027,Y+y+h/2,-.26,.023,h,.053)}}for(let a of [-.12,.12])k.box('plank','#543a39',x+a,Y+.16,-.26,.02,.32,.1)}
 k.box('plank','#b07b47',0,Y+.1,.03,.35,.024,.20);for(let x of [-.15,.15])for(let z of [-.05,.11])k.box('plank','#5d3b3b',x,Y+.05,z,.02,.10,.02);k.box('noise','#d8be90',0,Y+.12,.02,.09,.006,.07);lights.push(lamp(k,g,0,-.28,.28))}
 else{
  // Théâtre ouvert à l'avant : proscenium, rideaux moirés et lumière de rampe.
  k.box('plank','#8f6048',0,Y+.045,-.20,.84,.09,.34).box('plank','#bb8256',0,Y+.095,-.20,.85,.009,.35);arch(k,0,-.37,.78,.26);arch(k,0,-.32,.62,.22);curtain(k,-.34,-.24);curtain(k,.34,-.24);
  for(let i=0;i<9;i++)lights.push(lamp(k,g,-.36+i*.09,-.028,.105));
  if(kind==='theatre'){for(let r=0;r<3;r++)for(let j=0;j<7;j++)seat(k,-.30+j*.10,.11+r*.105,.75)}
  else if(kind==='repetition'){for(let x of [-.23,.23])seat(k,x,-.16,.85);k.box('plank','#8f6248',0,Y+.19,-.15,.11,.13,.06).box('noise','#e0c596',0,Y+.26,-.15,.09,.006,.06)}
  else {k.box('noise','#8c5774',0,Y+.105,-.18,.40,.003,.20);for(let x of [-.22,.22])lights.push(lamp(k,g,x,-.21,.28))}
 }
 g.add(k.build());g.visible=false;return{g,kind:'piece-'+kind,plan:{d:kind==='theatre'?.95:.82,el:.55},update(dt,t){for(let [i,b] of lights.entries()){b.visible=reveal.y.value>1;b.material.opacity=.60+.10*Math.sin(t*.75+i)}}};
}
