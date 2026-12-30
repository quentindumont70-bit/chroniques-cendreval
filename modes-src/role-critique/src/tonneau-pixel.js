// Table du Tonneau Percé. Décors originaux, seulement les lieux déjà présents dans le texte.
import {placeFor} from './tonneau-data.js';
const W=320,H=180;
function rect(c,x,y,w,h,col){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)))}
function poly(c,p,col){c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=col;c.fill()}
function glow(c,x,y,r,col){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,'#0000');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)}
function barrel(c,x,y,s=1){let R=(a,b,w,h,col)=>rect(c,x+a*s,y+b*s,w*s,h*s,col);poly(c,[[x-9*s,y-15*s],[x-12*s,y-8*s],[x-12*s,y+10*s],[x-8*s,y+14*s],[x+8*s,y+14*s],[x+12*s,y+10*s],[x+12*s,y-8*s],[x+9*s,y-15*s]],'#6b422d');R(-9,-12,6,23,'#9b683e');R(-2,-13,4,26,'#b58246');R(5,-11,5,21,'#795133');for(let z of [-8,7]){R(-12,z,24,3,'#383d40');R(-11,z,22,1,'#82837b')}R(-6,-15,12,2,'#d3a15b')}
function lantern(c,x,y){rect(c,x-4,y-8,8,2,'#493338');rect(c,x-5,y-6,10,14,'#5d4434');rect(c,x-2,y-4,4,10,'#ffc075');rect(c,x-5,y+7,10,2,'#443037');glow(c,x,y,40,'#ffb35d44')}
function board(c,x,y){rect(c,x,y,38,26,'#402e31');rect(c,x+2,y+2,34,22,'#ac8153');for(let i=0;i<5;i++){rect(c,x+6,y+5+i*4,25-(i%3)*6,1,'#64452f');rect(c,x+30,y+5+i*4,2,1,'#402e31')}}
function furniture(c,x,y,s){let R=(a,b,w,h,col)=>rect(c,x+a*s,y+b*s,w*s,h*s,col);poly(c,[[x-28*s,y],[x+28*s,y],[x+35*s,y+8*s],[x-35*s,y+8*s]],'#b77e45');R(-34,8,68,4,'#653e32');for(let a of [-27,24]){R(a,11,5,19,'#503532');R(a+1,12,2,14,'#91623d')}R(-35,25,70,2,'#49333366')}
function floor(c){for(let y=88;y<H;y++){let col=['#382c30','#433136','#543b36','#5c4337'][Math.min(3,Math.floor((y-88)/24))];rect(c,0,y,W,1,col)}for(let i=-9;i<=9;i++){poly(c,[[160+i*13,88],[162+i*13,88],[162+i*40,180],[158+i*40,180]],'#251e27')}for(let y of [100,113,132,156,179])rect(c,0,y,W,1,'#231d24')}
function room(c){rect(c,0,0,W,H,'#211d26');for(let i=0;i<6;i++)for(let j=0;j<13;j++){let x=j*27+(i%2)*13-10,y=i*15;rect(c,x,y,26,14,['#694839','#76553f','#5b4138'][((i+j)%3+3)%3]);rect(c,x,y,26,1,'#91674b');rect(c,x,y+13,26,1,'#432e30')}for(let x of [0,83,237,307]){rect(c,x,0,13,91,'#362931');rect(c,x+2,0,4,89,'#8a5c3a');rect(c,x+7,0,4,89,'#584036')}rect(c,0,10,W,10,'#3b292c');rect(c,0,12,W,2,'#97633d');floor(c);for(let x of [48,272])lantern(c,x,44);rect(c,0,174,W,6,'#1c1c25')}
function hearth(c,x){rect(c,x-24,24,48,62,'#44373a');rect(c,x-20,28,40,58,'#896552');rect(c,x-13,45,26,40,'#201e29');rect(c,x-19,40,38,5,'#b08762');poly(c,[[x-9,83],[x-12,74],[x-7,65],[x-4,76],[x+1,59],[x+6,76],[x+10,68],[x+12,82]],'#e88143');rect(c,x-5,76,11,7,'#ffd57f');glow(c,x,76,66,'#ffb46645')}
function dishes(c,x,y){rect(c,x-3,y,6,3,'#d1ac69');rect(c,x-9,y+3,18,2,'#b08a55');rect(c,x+16,y-8,7,10,'#976038');rect(c,x+18,y-6,3,6,'#e1b779')}
function account(c,x,y){poly(c,[[x-26,y],[x-3,y-4],[x,y],[x+4,y-4],[x+26,y],[x+17,y+14],[x,y+12],[x-18,y+14]],'#e0c596');for(let i=0;i<5;i++){rect(c,x-21+i,y+2+i*2,12-i,1,'#8b6947');rect(c,x+6,y+2+i*2,14-i,1,'#8b6947')}rect(c,x,y,1,13,'#6a483d')}
export function drawTonneau(canvas,node){canvas.width=W;canvas.height=H;const c=canvas.getContext('2d',{alpha:false});c.imageSmoothingEnabled=false;const k=placeFor(node);room(c);
 if(k==='auberge'){hearth(c,160);for(let x of [38,83,230,282])barrel(c,x,86,.88);furniture(c,74,114,.9);dishes(c,70,109);furniture(c,233,128,1.08);dishes(c,239,123)}
 else if(k==='comptoir'){for(let i=0;i<5;i++){barrel(c,108+i*26,47,.65);barrel(c,17+i*26,82,.6)}rect(c,90,54,151,7,'#432a29');rect(c,90,54,151,2,'#a06b44');poly(c,[[56,110],[266,110],[284,121],[38,121]],'#bc8a50');rect(c,38,121,246,24,'#59352c');for(let i=0;i<9;i++)rect(c,40+i*26,124,3,17,'#845335');account(c,154,104);lantern(c,257,100);board(c,218,49)}
 else if(k==='memoires'){hearth(c,156);furniture(c,160,119,1.3);barrel(c,56,89,1.2);barrel(c,267,91,1.2);dishes(c,148,112);lantern(c,160,31);for(let i=0;i<20;i++)rect(c,70+i*9,99+(i*19)%58,1,1,'#edc78666')}
 else{hearth(c,160);furniture(c,160,116,1.5);dishes(c,110,110);dishes(c,190,110);barrel(c,46,99,1);barrel(c,275,99,1);lantern(c,108,38);lantern(c,211,38)}
 return k}
