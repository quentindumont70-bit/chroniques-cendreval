// Quatre maquettes de motifs d'Aventure IV. Géométrie originale, aucun nouveau personnage ni indice.
import * as THREE from 'three';
import {Kit,paintIn,reveal} from './kit.js';import {hash} from './sdf.js';import {plateau,peindre,lueur} from './tente.js';import {Y} from './arena.js';
const TERRE=[[42,47,51],[65,65,58],[89,85,66],[118,108,79],[148,132,95]], PIERRE=[[35,47,66],[53,67,84],[77,91,101],[110,119,124],[144,150,151]], OR=[[83,60,37],[128,90,51],[167,123,72],[209,170,102],[235,204,137]];
const mat=(col,emit=0)=>paintIn(new THREE.MeshLambertMaterial({color:col,emissive:emit?col:'#000',emissiveIntensity:emit}));
function mesh(g,geom,col,x,y,z,emit=0){const m=new THREE.Mesh(geom,mat(col,emit));m.position.set(x,y,z);m.castShadow=!emit;m.receiveShadow=true;g.add(m);return m}
function ground(kind){let open=kind==='plaine'||kind==='caravane';return plateau(peindre(384,(x,z,i,j,r)=>{const n=hash(i>>1,j>>1),q=hash(i,j);if(r>.606)return[OR,.8+n*1.1];if(open){let trail=Math.abs(x-.1*Math.sin(z*12))<.055;return[TERRE,(trail?3.0:1.9)+n*.7+(q>.96?.7:0)]}let a=Math.atan2(x,z);if(Math.abs(r-.45)<.004||Math.abs(r-.24)<.003)return[OR,2+n];return[PIERRE,1.2+n*1.8+(Math.sin(a*20)*Math.cos(r*120)>.7?.5:0)]}),'#27313e')}
function tower(k,g,x,z,h=.46){k.at(x,Y,z);k.cyl('brick','#879398',0,h*.48,0,.062,.083,h*.96,12).cyl('plaster','#b0babb',0,h*.98,0,.089,.073,.028,12).cyl('noise','#4d646b',0,h*1.02,0,.091,.091,.013,12);
 for(let a=0;a<8;a++){let angle=a*Math.PI/4;let X=Math.cos(angle)*.076,Z=Math.sin(angle)*.076;k.box('noise','#8c7557',X,h*1.13,Z,.009,.09,.009);k.box('noise','#d3c7a5',X,h*1.23,Z,.014,.017,.014)}
 k.cyl('plaster','#c1c2b5',0,h*1.24,0,.088,.09,.018,12).add(new THREE.ConeGeometry(.096,.055,12),'shingle','#395760',[0,h*1.31,0]);k.world();let lens=mesh(g,new THREE.SphereGeometry(.044,16,10),'#c4ebcc',x,Y+h*1.13,z,.55);return lens;}
function wagon(k,x,z,rot){k.at(x,Y,z,rot);k.box('plank','#705b40',0,.044,0,.125,.036,.22).box('plank','#8f7750',0,.081,0,.134,.05,.22);k.roof('plaster','#a69c78',0,.11,0,.143,.05,.226);for(let sx of [-.079,.079])for(let sz of [-.07,.07]){k.cyl('plank','#3e4246',sx,.032,sz,.037,.037,.008,12,[0,0,Math.PI/2]).cyl('noise','#b79a66',sx,.032,sz,.008,.008,.011,8,[0,0,Math.PI/2])}for(let a of [-.02,.02])k.box('plank','#7c6042',a,.027,-.17,.008,.008,.12);k.world()}
export function buildPhareScene(kind){if(!['plaine','caravane','spirale','lentille'].includes(kind))throw Error('Maquette A4 inconnue');const g=ground(kind),k=new Kit();let lens=null,beam=null;
 if(kind==='plaine'||kind==='caravane'){
  const h=kind==='plaine'?.41:.39; lens=tower(k,g,.03,-.31,h);beam=lueur(g,'#d7f0bc',.03,Y+h*1.13,-.31,.42,.8);
  for(let i=0;i<92;i++){let x=(hash(i,55)-.5)*1.12,z=(hash(i,56)-.5)*1.02;if(Math.hypot(x,z)>.56||Math.abs(x-.1*Math.sin(z*12))<.08||Math.hypot(x-.03,z+.31)<.14)continue;const y=.008+hash(i,57)*.022;for(let j of [-1,1])k.box('noise',i%3?'#8f8759':'#b9a577',x+j*.004,Y+y/2,z,.0025,y,.003,[.1,0,j*.24]);if(i%7===0)k.ball('noise','#6b7369',x,Y+.008,z,.017,.007,.012,6)}
  if(kind==='caravane'){for(let [x,z,r] of [[-.23,.07,-.15],[.19,.18,.3],[-.04,.38,.35]])wagon(k,x,z,r);for(let [x,z] of [[-.25,.25],[.24,.34],[-.33,-.03],[.12,.05]]){k.cyl('noise','#a5a18e',x,Y+.035,z,.009,.013,.055,6).ball('noise','#b8a78c',x,Y+.067,z,.011,.013,.011,8)}}
 }else if(kind==='spirale'){
  const count=21;for(let i=0;i<count;i++){const a=i*.34-.9,h=.012+i*.017,x=Math.cos(a)*.215,z=Math.sin(a)*.215;k.at(x,Y,z,-a);k.box('brick','#83939b',0,h/2,0,.09,h,.14).box('plaster','#b8c5c6',0,h+.004,0,.095,.008,.145);if(i%3===0)k.box('noise','#bda478',-.044,h+.023,.052,.006,.04,.008);k.world()}
  for(let i=0;i<10;i++){let a=1.95+i*.24,x=Math.cos(a)*.39,z=Math.sin(a)*.39;k.at(x,Y,z,-a);k.box('brick','#607886',0,.18,0,.10,.36,.065);if(i%2===0)for(let j=0;j<4;j++)k.box('noise','#b3bab0',-.025+j*.016,.21+j*.024,.037,.004,.013,.002);k.world()}k.cyl('brick','#6e8891',0,Y+.19,0,.045,.055,.38,10);
 }else{
  k.cyl('brick','#687d87',0,Y+.02,0,.32,.35,.04,16).cyl('plaster','#b2bfc0',0,Y+.05,0,.29,.31,.02,16);for(let i=0;i<12;i++){let a=i*Math.PI/6,x=Math.cos(a)*.3,z=Math.sin(a)*.3;k.cyl('noise','#a68d60',x,Y+.145,z,.011,.018,.23,7);k.box('noise','#d5ba7a',x,Y+.26,z,.035,.02,.035)}
  k.cyl('noise','#baa474',0,Y+.081,0,.083,.1,.036,10).cyl('noise','#a28d63',0,Y+.17,0,.014,.024,.15,8);lens=mesh(g,new THREE.IcosahedronGeometry(.096,1),'#c5edcd',0,Y+.28,0,.65);beam=lueur(g,'#dbf5c2',0,Y+.28,0,.43,1);const ring=mesh(g,new THREE.TorusGeometry(.117,.006,6,32),'#e1c98e',0,Y+.28,0,.1);ring.rotation.x=Math.PI/2;
 }
 g.add(k.build());g.visible=false;const self={g,kind:'phare-'+kind,plan:{d:kind==='spirale'?.7:.84,el:.55},update(dt,t){if(lens)lens.rotation.y=t*.24;if(beam){beam.visible=reveal.y.value>1;beam.material.opacity=.62+.14*Math.sin(t*.85)}}};return self;
}
