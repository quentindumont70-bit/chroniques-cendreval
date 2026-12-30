import * as THREE from 'three';
import {Kit,reveal} from './kit.js';import {hash} from './sdf.js';import {plateau,peindre,lueur} from './tente.js';import {Y} from './arena.js';
const BOIS=[[43,29,30],[73,45,35],[114,73,47],[154,105,66],[190,140,91]],PIERRE=[[51,40,43],[85,59,48],[117,83,58],[147,109,77]],OR=[[78,50,37],[128,82,44],[205,151,82],[245,195,112]];
function barrel(k,x,z,s=1){k.at(x,Y,z,0,s);k.cyl('plank','#80552e',0,.067,0,.053,.044,.115,12).cyl('noise','#505052',0,.035,0,.054,.054,.009,12).cyl('noise','#5e6267',0,.092,0,.055,.055,.009,12).cyl('plank','#bb874b',0,.126,0,.047,.047,.006,12).world()}
function table(k,x,z,s=1){k.at(x,Y,z,0,s);k.box('plank','#996638',0,.116,0,.23,.014,.14).box('plank','#583a29',0,.102,0,.21,.018,.12);for(let a of [-.092,.092])for(let b of [-.043,.043])k.box('plank','#62422b',a,.047,b,.017,.098,.017);k.world()}
function lamp(k,g,x,z,h=.21){k.box('noise','#73583e',x,Y+h,z,.03,.046,.03);k.box('noise','#edc48b',x,Y+h,z+.017,.022,.027,.008);return lueur(g,'#ffc383',x,Y+h,z+.02,.25,.6)}
function counter(k,x,z){k.box('plank','#795136',x,Y+.072,z,.48,.145,.12).box('plank','#b68449',x,Y+.153,z,.51,.018,.15);for(let i=0;i<7;i++)k.box('plank','#b17d48',x-.20+i*.067,Y+.073,z+.062,.01,.115,.008)}
export function buildTonneauScene(kind){if(!['auberge','comptoir','memoires','mediation'].includes(kind))throw Error('Maquette A5 inconnue');const g=plateau(peindre(384,(x,z,i,j,r)=>r>.607?[OR,1+hash(i,j)*.8]:[BOIS,1.2+hash(Math.floor(x*25),2)*1.8+(Math.floor((x+.4)*100)%4===0?-.8:0)]),'#382b31'),k=new Kit(),lights=[];
 // Murs ouverts à l'avant : vue de la table, foyer et poutres.
 for(let i=0;i<12;i++){let x=-.44+i*.08;for(let j=0;j<5;j++)k.box('brick','#987355',x,Y+.036+j*.06,-.39,.077,.056,.045)}
 for(let x of [-.46,-.23,.23,.46])k.box('plank','#5a3c2a',x,Y+.158,-.355,.033,.316,.044);
 k.box('plank','#a16b3f',0,Y+.316,-.355,.96,.04,.05);
 k.box('brick','#614b40',0,Y+.092,-.30,.17,.184,.10).box('brick','#b68b65',0,Y+.185,-.285,.20,.027,.12).box('noise','#e99545',0,Y+.05,-.241,.08,.063,.008);
 lights.push(lueur(g,'#f5ac68',0,Y+.10,-.22,.30,.75));
 for(let x of [-.31,.31])lights.push(lamp(k,g,x,-.32));
 if(kind==='auberge'){for(let z of [-.08,.24])for(let x of [-.25,.25])table(k,x,z,.88);for(let x of [-.38,.38])barrel(k,x,-.27,.93)}
 else if(kind==='comptoir'){counter(k,.04,.05);for(let i=0;i<5;i++)barrel(k,-.28+i*.14,-.27,.7);k.box('noise','#d3c09d',.02,Y+.166,.045,.09,.006,.056,[0,.09,0]);lights.push(lamp(k,g,.24,.05,.19))}
 else{table(k,0,.06,1.55);for(let x of [-.35,.35])barrel(k,x,-.13,1.1);for(let x of [-.09,.09]){k.cyl('noise','#9e7447',x,Y+.2,.04,.014,.013,.024,8)}if(kind==='mediation')for(let x of [-.18,.18])lights.push(lamp(k,g,x,-.26,.24))}
 g.add(k.build());g.visible=false;return{g,kind:'tonneau-'+kind,plan:{d:.76,el:.55},update(dt,t){for(let [i,b] of lights.entries()){b.visible=reveal.y.value>1;b.material.opacity=.65+.11*Math.sin(t*.78+i)}}}}
