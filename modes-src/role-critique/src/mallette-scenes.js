import * as THREE from 'three';
import {Kit,reveal,paintIn} from './kit.js';import {hash} from './sdf.js';import {plateau,peindre,lueur} from './tente.js';import {Y} from './arena.js';
const WOOD=[[44,31,43],[74,49,49],[117,81,61],[160,116,77]],EDGE=[[69,49,50],[130,91,61],[202,160,96]];
function die(g,x,y,z,r,col='#dbc7af'){const m=new THREE.Mesh(new THREE.IcosahedronGeometry(r,0),paintIn(new THREE.MeshLambertMaterial({color:col,emissive:'#30283f',emissiveIntensity:.3})));m.position.set(x,y,z);m.rotation.set(.24,.35,.1);m.castShadow=true;g.add(m);return m}
function chair(k,x,z){k.box('plank','#705144',x,Y+.08,z,.09,.015,.075).box('plank','#946a4c',x,Y+.14,z-.03,.092,.12,.012);for(let dx of [-.034,.034])for(let dz of [-.025,.025])k.box('plank','#523d38',x+dx,Y+.04,z+dz,.012,.08,.012)}
function candle(k,g,x,z){k.cyl('noise','#bca279',x,Y+.135,z,.013,.013,.035,8);return lueur(g,'#ffc78b',x,Y+.17,z,.18,.55)}
export function buildMalletteScene(kind){if(!['table','mallette','bascule','question'].includes(kind))throw Error('Maquette A6 inconnue');
 const g=plateau(peindre(384,(x,z,i,j,r)=>r>.607?[EDGE,1+hash(i,j)*.8]:[WOOD,1.5+hash(i>>3,j>>3)*1.2+(Math.floor((x+.4)*100)%6===0?-.8:0)]),'#2d2539'),k=new Kit();
 for(let x of [-.24,0,.24])chair(k,x,-.32);for(let x of [-.21,.21])chair(k,x,.29);
 k.box('plank','#956c4a',0,Y+.105,0,.70,.033,.42);for(let x of [-.30,.30])for(let z of [-.17,.17])k.box('plank','#66443e',x,Y+.05,z,.032,.10,.032);
 const lights=[candle(k,g,-.30,.04),candle(k,g,.30,.04)];let d=null;
 if(kind==='table'||kind==='bascule'){k.box('noise','#637086',0,Y+.127,0,.40,.003,.24);for(let x=-.16;x<.18;x+=.05)k.box('noise','#c3b29a',x,Y+.133,-.055,.026,.004,.046);d=die(g,0,Y+.17,.03,.044,kind==='bascule'?'#d8c6e7':'#dbc5a0');if(kind==='bascule')lights.push(lueur(g,'#aba8ea',0,Y+.22,0,.32,.7))}
 else if(kind==='mallette'){k.box('plank','#76524b',0,Y+.14,0,.42,.04,.24).box('plank','#3e374d',0,Y+.155,.004,.39,.015,.21).box('plank','#976c4c',0,Y+.26,-.11,.42,.21,.019);for(let x of [-.17,-.085,0,.085,.17]){k.box('plank','#917251',x,Y+.163,0,.006,.02,.20);die(g,x,Y+.18,.018,.024,x>0?'#eadfc9':'#b8a18e')}lights.push(lueur(g,'#aebce7',0,Y+.20,0,.30,.50))}
 else{k.cyl('noise','#756281',0,Y+.137,0,.13,.13,.012,8).cyl('noise','#ac9db6',0,Y+.145,0,.108,.108,.006,8);d=die(g,0,Y+.197,0,.062,'#f2dcbc');lights.push(lueur(g,'#bacedb',0,Y+.22,0,.36,.78))}
 g.add(k.build());g.visible=false;return{g,kind:'mallette-'+kind,plan:{d:.76,el:.55},update(dt,t){if(d)d.rotation.y=t*.23;for(let [i,b] of lights.entries()){b.visible=reveal.y.value>1;b.material.opacity=.60+.12*Math.sin(t*.8+i)}}};
}
