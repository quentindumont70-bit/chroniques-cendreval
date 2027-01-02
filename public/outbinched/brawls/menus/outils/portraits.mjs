// NODE_PATH=$(npm root -g) node outils/portraits.mjs [id…] : rend les portraits des menus avec le moteur du Sentier (m1/), hors jeu.
// Écrit portraits/<id>.webp (pied), <id>-buste.webp, liste.js et PROVENANCE.json. Aucune image extérieure n'entre ici.
import http from 'node:http';import path from 'node:path';import {createRequire} from 'node:module';import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {SCRIPTS,POSE,ANGLE,empreintes,fiches} from './modeles.mjs';
const {chromium}=createRequire(import.meta.url)('playwright'),M1=new URL('../../m1/',import.meta.url).pathname,DOSSIER=new URL('../portraits/',import.meta.url);
mkdirSync(DOSSIER,{recursive:true});
const srv=http.createServer((q,r)=>{const f=path.join(M1,path.basename(q.url));if(q.url==='/')return r.setHeader('content-type','text/html').end('<!doctype html>'+SCRIPTS.map(s=>`<script src="${s}"></script>`).join(''));if(!existsSync(f))return r.writeHead(404).end();r.end(readFileSync(f))}).listen(0,'127.0.0.1');
await new Promise(r=>srv.once('listening',r));
const nav=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),page=await nav.newPage();
await page.goto(`http://127.0.0.1:${srv.address().port}/`);
// Dans la page : deux rendus sur deux fonds opposés disent où est la figurine (le fond change du tout au tout, elle à peine). Le troisième, sous la lumière du jeu, donne l’image.
const rendre=({ids,tous,pose,angle,fiches})=>{
 const {creerGL,Lot,M4}=M1_3D,{Pile,dessinerFigurine,hauteurFigurine}=M1_FIG;M1_FIG.fiches(fiches);
 const cv=document.createElement('canvas'),G=creerGL(cv),lot=new Lot(),m=new Pile(lot);if(!G)throw Error('WebGL 2 requis');
 const taille=Math.max(...tous.map(hauteurFigurine));
 const image=(vp,oeil,w,h,fond)=>{cv.width=w;cv.height=h;G.rendre({lot,vp,oeil,near:.1,far:40,amb:{sol:[.5,.8,.7],solC:[1.3,1.15,.9],brume:fond,ciel:[.66,.72,.9]},w,h,decor:false,t:0,brumeDist:[90,99]});const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(cv,0,0);return x.getImageData(0,0,w,h)};
 const detourer=(vp,oeil,w,h)=>{const a=image(vp,oeil,w,h,[.16,.2,.28]),f=image(vp,oeil,w,h,[1,0,1]).data,b=image(vp,oeil,w,h,[0,1,0]).data;let g=w,d=0,t=h,s=0;for(let i=0;i<a.data.length;i+=4){const plein=Math.max(Math.abs(f[i]-b[i]),Math.abs(f[i+1]-b[i+1]),Math.abs(f[i+2]-b[i+2]))<110;if(!plein){a.data.fill(0,i,i+4);continue}const x=i/4%w,y=i/4/w|0;if(x<g)g=x;if(x>d)d=x;if(y<t)t=y;if(y>s)s=y}return{img:a,g,d:d+1,t,s:s+1}};
 const exporter=(img,w,h)=>{const c=document.createElement('canvas');c.width=img.width;c.height=img.height;c.getContext('2d').putImageData(img,0,0);const e=document.createElement('canvas');e.width=w;e.height=h;const x=e.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(c,0,0,w,h);return e.toDataURL('image/webp',.8).split(',')[1]};
 // Recadre sans changer la perspective : x,y,zoom sont appliqués après la projection.
 const cadre=(vp,z,x,y)=>M4.mul([z,0,0,0,0,z,0,0,0,0,1,0,x,y,0,1],vp);
 return ids.map(id=>{
  lot.vider();m.m=[1,0,0,0,0,1,0,0,0,0,1,0];m.flash=m.fantome=0;m.push().ry(angle);dessinerFigurine(m,id,pose,{camp:0,drap:false,socle:false});m.pop();
  const H=hauteurFigurine(id),W=672,Ht=720,A=W/Ht;
  // En pied : toute l'arme dans le cadre, pieds sur la même ligne, les petits gardent une taille un peu moindre.
  const d=H*3.2+.5,hy=H*.55,e=[0,hy+d*.2,d],vp=M4.mul(M4.persp(.5,A,.1,40),M4.vue(e,[0,hy,0])),r=detourer(vp,e,W,Ht);
  const bw=(r.d-r.g)/W,bh=(r.s-r.t)/Ht,z=Math.min(.95/bw,.9*(.84+.16*H/taille)/bh);
  // Corps centré sur le socle, décalé seulement si l'arme sortirait.
  const pied=M4.proj(vp,0,0,0)[0],gx=(r.g/W*2-1)*z,dx=(r.d/W*2-1)*z;let x=-pied*z;x=Math.max(-.97-gx,Math.min(.97-dx,x));
  const y=-.885-(1-r.s/Ht*2)*z,P=detourer(cadre(vp,z,x,y),e,W,Ht);
  const bd=H*1.28+.42,bh2=H*.74,be=[0,bh2+bd*.14,bd],B=detourer(M4.mul(M4.persp(.5,A,.1,40),M4.vue(be,[0,bh2,0])),be,448,480);
  return{id,pied:exporter(P.img,336,360),buste:exporter(B.img,168,180),bornes:[P.g/W,P.d/W,P.t/Ht,P.s/Ht].map(v=>+v.toFixed(3))}
 })
};
const versions=empreintes(),tous=Object.keys(versions),ids=process.argv.slice(2).length?process.argv.slice(2):tous,images={},sha=b=>createHash('sha256').update(b).digest('hex');
for(const r of await page.evaluate(rendre,{ids,tous,pose:POSE,angle:ANGLE,fiches:fiches()})){
 for(const[k,f]of[['pied',r.id+'.webp'],['buste',r.id+'-buste.webp']])writeFileSync(new URL(f,DOSSIER),Buffer.from(r[k],'base64'));
 console.log(r.id,versions[r.id],r.bornes.join(' '))}
for(const id of tous)for(const f of[id+'.webp',id+'-buste.webp']){const b=readFileSync(new URL(f,DOSSIER));images[f]={octets:b.length,sha256:sha(b)}}
if(ids.length===tous.length){
writeFileSync(new URL('liste.js',DOSSIER),`// Généré par outils/portraits.mjs. Figurines sculptées et version de leur modèle. Lu par les menus et par play.html.\nglobalThis.BRAWLS_PORTRAITS=${JSON.stringify(versions)};\n`);
writeFileSync(new URL('PROVENANCE.json',DOSSIER),JSON.stringify({origine:'Rendus originaux des figurines sculptées du Sentier, produits par le moteur du jeu. Aucune image extérieure, aucun générateur d’images.',methode:'menus/outils/portraits.mjs',sources:Object.fromEntries(SCRIPTS.map(s=>['m1/'+s,sha(readFileSync(M1+s))])),pose:POSE,angle:ANGLE,pied:[336,360],buste:[168,180],navigateur:'Chromium '+nav.version(),modeles:versions,images},null,1)+'\n')}
await nav.close();srv.close();
