// La Pièce sans Fin — décor théâtral original, aucune piste/canon ajouté.
import {placeFor} from './piece-data.js';
const W=384,H=216;
const r=(c,x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)))};
function p(c,points,col){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(Math.round(x),Math.round(y)):c.moveTo(Math.round(x),Math.round(y)));c.closePath();c.fillStyle=col;c.fill()}
function glow(c,x,y,rad,col){let g=c.createRadialGradient(x,y,0,x,y,rad);g.addColorStop(0,col);g.addColorStop(1,'#0000');c.fillStyle=g;c.fillRect(x-rad,y-rad,rad*2,rad*2)}
function lamp(c,x,y,rad=42){r(c,x-4,y-8,8,2,'#674b3c');r(c,x-5,y-6,10,14,'#5d4434');r(c,x-2,y-4,4,10,'#ffc075');r(c,x-5,y+7,10,2,'#443037');glow(c,x,y,rad,'#ffb35d48')}
function arch(c,x,y,w,h){const steps=15,inner=w*.4;for(let i=0;i<steps;i++){let a=Math.PI+i*Math.PI/(steps-1),X=x+Math.cos(a)*w*.5,Y=y+Math.sin(a)*h*.27;let a2=Math.PI+(i+1)*Math.PI/(steps-1);let x2=x+Math.cos(a2)*w*.5,y2=y+Math.sin(a2)*h*.27;let ax=x+Math.cos(a)*inner,ay=y+Math.sin(a)*h*.22,ax2=x+Math.cos(a2)*inner,ay2=y+Math.sin(a2)*h*.22;p(c,[[X,Y],[x2,y2],[ax2,ay2],[ax,ay]],i%2?'#9c7355':'#c6a16c');r(c,X,Y,2,2,'#ead2a0')}for(let side of [-1,1]){let X=x+side*w*.5;r(c,X-5,y,10,h,'#85664e');r(c,X-3,y,3,h,'#d1a96c');r(c,X+3,y,3,h,'#543b3b');r(c,X-9,y+h-5,18,5,'#c7a576')}}
function velvet(c,x,y,w,h,side){p(c,[[x,y],[x+w,y],[x+w*.78,y+h*.52],[x+w*.98,y+h],[x,y+h]],'#662a42');for(let i=0;i<11;i++){let px=x+i*w/11;let wave=Math.sin(i*1.7)*3;p(c,[[px,y],[px+w*.04,y],[px+w*.08+wave,y+h*.58],[px+w*.05,y+h]],i%3===0?'#ab5060':'#3e213c')}let Y=y+h*.57;r(c,x,Y,w*.90,4,'#c49765');r(c,x+side*2,Y-1,w*.86,1,'#ecd19a')}
function floor(c){for(let y=116;y<H;y++)r(c,0,y,W,1,['#352737','#49313d','#5f3f42','#75524a'][Math.min(3,Math.floor((y-116)/26))]);for(let i=-13;i<=13;i++)p(c,[[192+i*18,116],[194+i*18,116],[194+i*40,216],[191+i*40,216]],'#271f2d');for(let y of [125,140,159,184,215])r(c,0,y,W,1,'#2d212b')}
function chair(c,x,y,s=1){r(c,x-9*s,y-15*s,18*s,17*s,'#7f3549');r(c,x-7*s,y-13*s,14*s,13*s,'#a24f57');r(c,x-10*s,y+1*s,20*s,6*s,'#663343');r(c,x-8*s,y+7*s,3*s,9*s,'#4e383b');r(c,x+5*s,y+7*s,3*s,9*s,'#4e383b')}
function ledger(c,x,y){p(c,[[x-23,y],[x-3,y-3],[x,y],[x+5,y-3],[x+23,y],[x+17,y+14],[x,y+11],[x-17,y+14]],'#d5bc8d');for(let i=0;i<4;i++){r(c,x-18+i,y+3+i*2,10,1,'#946d50');r(c,x+5,y+3+i*2,13-i,1,'#946d50')}r(c,x,y,1,11,'#60483e')}
function stage(c,kind){for(let y=0;y<216;y++)r(c,0,y,W,1,['#1d1b32','#293047','#3d374f','#4e4359'][Math.min(3,Math.floor(y/56))]);for(let i=0;i<6;i++)for(let j=0;j<20;j++){let x=j*22+(i%2)*11-10,y=i*18;r(c,x,y,21,17,['#4a4052','#554858','#40374b'][(i+j)%3]);r(c,x,y,20,1,'#625262')}
 floor(c);arch(c,192,42,270,103);arch(c,192,56,222,79);r(c,75,136,234,7,'#b98b59');r(c,66,144,252,4,'#e1ba7b');velvet(c,8,14,78,143,-1);velvet(c,298,14,78,143,1);
 for(let x=28;x<W;x+=36){r(c,x,14,7,4,'#cb9a66');r(c,x,15,4,2,'#f5d399')}r(c,0,9,W,4,'#c29861');r(c,0,198,W,18,'#211d31');
 const beam=kind==='repetition'?'#f6b96325':'#d7c6f22a';p(c,[[155,0],[170,0],[245,146],[105,146]],beam);p(c,[[220,0],[232,0],[285,146],[146,146]],'#d1a9c918');glow(c,192,135,105,'#dfba9b2b');
 for(let i=0;i<11;i++){let x=96+i*19;lamp(c,x,149,18)}
 if(kind==='theatre'){for(let row=0;row<3;row++)for(let i=0;i<9;i++)chair(c,34+i*40,160+row*18,.65+row*.16)}
 else if(kind==='repetition'){for(let x of [115,267])chair(c,x,127,.9);r(c,181,99,22,32,'#735949');r(c,180,99,24,3,'#caa16a');ledger(c,192,97)}
 else {p(c,[[100,136],[192,116],[284,136],[192,154]],'#6c4558');p(c,[[122,135],[192,120],[262,135],[192,149]],'#936477');for(let x of [122,262])lamp(c,x,93,37)}
}
function backstage(c){for(let y=0;y<216;y++)r(c,0,y,W,1,['#252235','#372b3d','#523b43','#614542'][Math.min(3,Math.floor(y/57))]);floor(c);for(let x of [12,122,258,370]){r(c,x,0,12,120,'#382b38');r(c,x+3,0,3,118,'#ac7953')}for(let row=0;row<3;row++){let y=21+row*34;r(c,23,y+24,111,4,'#a2764d');for(let i=0;i<9;i++){let x=27+i*11,rh=14+(i*7+row)%10;r(c,x,y+24-rh,8,rh,['#7d4556','#5b6274','#926c4c'][i%3]);r(c,x+1,y+25-rh,6,1,'#d4b68b')}}
 for(let x of [287,322,350]){r(c,x,21,22,41,'#c29d70');r(c,x+2,23,18,37,'#e4c49b');for(let i=0;i<5;i++)r(c,x+5,28+i*5,12-i,1,'#855c45')}
 p(c,[[146,120],[248,120],[264,138],[130,138]],'#c2945a');r(c,130,138,134,6,'#75503e');for(let x of [140,250])r(c,x,144,7,32,'#523c3e');ledger(c,195,124);lamp(c,194,61,73)}
export function drawPiece(canvas,node){canvas.width=W;canvas.height=H;const c=canvas.getContext('2d',{alpha:false});c.imageSmoothingEnabled=false;const kind=placeFor(node);if(kind==='coulisses')backstage(c);else stage(c,kind);return kind}
