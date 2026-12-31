// Petit atelier de pixel art : on peint dans un tampon, jamais d'image externe.
export const INK=0x141021;
export const hex=c=>typeof c==='number'?c:parseInt(c.slice(1),16);
export function mix(a,b,t){a=hex(a);b=hex(b);const f=s=>Math.round((a>>s&255)*(1-t)+(b>>s&255)*t)<<s;return f(16)|f(8)|f(0)}
export const clair=(c,t=.28)=>mix(c,0xfff2c8,t);
export const sombre=(c,t=.34)=>mix(c,0x1a1238,t);
export function hasard(graine){let s=graine>>>0;return(n=1)=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296*n}}
const BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];

export class Toile{
 constructor(w,h){this.w=w;this.h=h;this.d=new Int32Array(w*h).fill(-1);this.cible=this.d}
 px(x,y,c){x=Math.round(x);y=Math.round(y);if(x>=0&&y>=0&&x<this.w&&y<this.h)this.cible[y*this.w+x]=c===null?-1:hex(c)}
 lire(x,y){return x>=0&&y>=0&&x<this.w&&y<this.h?this.cible[y*this.w+x]:-1}
 rect(x,y,w,h,c){for(let j=0;j<h;j++)for(let i=0;i<w;i++)this.px(x+i,y+j,c)}
 ell(cx,cy,rx,ry,c){for(let y=Math.floor(cy-ry);y<=cy+ry;y++)for(let x=Math.floor(cx-rx);x<=cx+rx;x++)if(((x-cx)/(rx+.3))**2+((y-cy)/(ry+.3))**2<=1)this.px(x,y,c)}
 poly(p,c){
  let a=1e9,b=-1e9;for(let i=1;i<p.length;i+=2){a=Math.min(a,p[i]);b=Math.max(b,p[i])}
  for(let y=Math.floor(a);y<=b;y++){const xs=[];
   for(let i=0;i<p.length;i+=2){const x1=p[i],y1=p[i+1],x2=p[(i+2)%p.length],y2=p[(i+3)%p.length];
    if(y1<=y+.5&&y2>y+.5||y2<=y+.5&&y1>y+.5)xs.push(x1+(y+.5-y1)/(y2-y1)*(x2-x1))}
   xs.sort((m,n)=>m-n);for(let i=0;i+1<xs.length;i+=2)for(let x=Math.round(xs[i]);x<=Math.round(xs[i+1])-1;x++)this.px(x,y,c)}
 }
 ligne(x1,y1,x2,y2,c,e=1){const n=Math.max(Math.abs(x2-x1),Math.abs(y2-y1),1);for(let i=0;i<=n;i++)this.rect(Math.round(x1+(x2-x1)*i/n),Math.round(y1+(y2-y1)*i/n),e,e,c)}
 // Une pièce reçoit son volume (lumière en haut à gauche) puis son contour.
 piece(f,contour=true){
  const t=this.cible=new Int32Array(this.w*this.h).fill(-1);f(this);this.cible=this.d;
  const a=(x,y)=>x>=0&&y>=0&&x<this.w&&y<this.h&&t[y*this.w+x]>=0,sortie=[];
  for(let y=0;y<this.h;y++)for(let x=0;x<this.w;x++){
   if(a(x,y)){let c=t[y*this.w+x];if(!a(x,y+1)||!a(x+1,y))c=sombre(c);else if(!a(x,y-1)||!a(x-1,y))c=clair(c);sortie.push(x,y,c)}
   else if(contour&&(a(x-1,y)||a(x+1,y)||a(x,y-1)||a(x,y+1)))sortie.push(x,y,INK)}
  for(let i=0;i<sortie.length;i+=3)this.px(sortie[i],sortie[i+1],sortie[i+2])
 }
 // Dégradé tramé, à la manière des fonds 16 bits.
 degrade(y0,y1,couleurs,garde){
  const n=couleurs.length-1;
  for(let y=Math.max(0,y0);y<Math.min(this.h,y1);y++)for(let x=0;x<this.w;x++){if(garde&&!garde(x,y))continue;
   const v=(y-y0)/(y1-y0)*n,i=Math.min(n-1,Math.floor(v)),pas=5,u=(v-i)*pas,b=Math.floor(u)+(u%1>(BAYER[(y&3)*4+(x&3)]+.5)/16?1:0);
   this.px(x,y,mix(couleurs[i],couleurs[i+1],b/pas))}
 }
 lueur(cx,cy,r,c,force=.6){
  for(let y=Math.max(0,Math.floor(cy-r));y<Math.min(this.h,cy+r);y++)for(let x=Math.max(0,Math.floor(cx-r));x<Math.min(this.w,cx+r);x++){
   const d=Math.hypot(x-cx,y-cy)/r;if(d>=1)continue;const k=Math.floor(((1-d)**2*force)*8+(BAYER[(y&3)*4+(x&3)]+.5)/16)/8,b=this.lire(x,y);if(k>0&&b>=0)this.px(x,y,mix(b,c,Math.min(1,k)))}
 }
 canvas(){
  const c=document.createElement('canvas');c.width=this.w;c.height=this.h;const g=c.getContext('2d'),m=g.createImageData(this.w,this.h);
  for(let i=0;i<this.d.length;i++){const v=this.d[i];if(v<0)continue;m.data[i*4]=v>>16;m.data[i*4+1]=v>>8&255;m.data[i*4+2]=v&255;m.data[i*4+3]=255}
  g.putImageData(m,0,0);return c
 }
}
