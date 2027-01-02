// Figurines originales, une silhouette par combattant. Illustratif : aucune règle ici.
import {Toile,clair,sombre,mix} from './pixel.js';
const L=56,H=60,PIED=56,CX=27,INKY='#141021';
const OR='#ffcf5c',ACIER='#9fb2c9',BOIS='#9a5f35',CUIR='#6d4230',BLANC='#fff3d6';
const RACES={
 Orc:{peau:'#7fae4a',t:[15,12],b:[21,14],j:8,bras:5},
 Nain:{peau:'#eaa67a',t:[14,11],b:[19,12],j:6,bras:5},
 Gobelin:{peau:'#a9cb45',t:[14,11],b:[12,9],j:6,bras:3},
 'Mort-vivant':{peau:'#e9dfc2',t:[12,12],b:[13,12],j:9,bras:3},
 Humaine:{peau:'#f2b68c',t:[12,11],b:[15,13],j:9,bras:4},
 Elfe:{peau:'#eec79d',t:[11,11],b:[12,13],j:10,bras:3},
 Plainsfolk:{peau:'#c98a5b',t:[12,11],b:[13,12],j:10,bras:4},
 'Haut-Elfe':{peau:'#f6dfc8',t:[11,11],b:[11,14],j:11,bras:3},
 Troll:{peau:'#4aa79b',t:[14,11],b:[17,14],j:10,bras:5}
};
// c : couleur principale, k : couleur seconde
const TENUES={
 gorlok:{race:'Orc',c:'#c0462f',k:'#7d8aa0',tete:['cornes'],main:'hache',ecu:'rond',epaules:1},
 bramm:{race:'Nain',c:'#48627f',k:'#d98a34',tete:['lampe'],barbe:'#c9562c',main:'pioche'},
 kevin:{race:'Gobelin',c:'#8449a6',k:'#f0b04a',tete:['capuche'],main:'dague',gauche:'dague'},
 fizzwick:{race:'Gobelin',c:'#d9942c',k:'#6d4230',tete:['lunettes'],main:'fiole',cartouches:1},
 marrow:{race:'Mort-vivant',c:'#6a45ab',k:'#8dffe0',robe:1,tete:['grandchapeau'],main:'baton',orbe:'#8dffe0'},
 maribel:{race:'Humaine',c:'#efe7d2',k:'#e0b34a',robe:1,tete:['voile'],main:'baton',orbe:'#ffdf7a',orbeForme:'soleil'},
 willow:{race:'Elfe',c:'#2f8a55',k:'#b7e35a',robe:1,tete:['feuilles'],cheveux:'#7a4a2c',main:'baton',orbe:'#b7f25e',ronces:1},
 cinderpocket:{race:'Gobelin',c:'#cf5426',k:'#4a4f63',tete:['lunettes','crete'],cheveux:'#e8483a',main:'canon'},
 ossuar:{race:'Mort-vivant',c:'#574a78',k:'#c58bff',tete:['heaume'],main:'epee',ecu:'os',epaules:1,lueur:'#c58bff'},
 sevan:{race:'Humaine',c:'#5b9ac2',k:'#e8eef2',tete:['fourrure'],main:'piolet',corde:1,cape:'#2f5f86'},
 widesky:{race:'Plainsfolk',c:'#c9a74f',k:'#3d8fb5',tete:['plumes'],cheveux:'#2d2030',main:'arccourt',cape:'#3d8fb5'},
 lysander:{race:'Haut-Elfe',c:'#5166bd',k:'#9fe0ff',robe:1,tete:['diademe'],cheveux:'#e9e2ff',main:'orbe',orbe:'#9fe0ff',gauche:'livre'},
 tumba:{race:'Troll',c:'#2d7f6b',k:'#e86f3d',tete:['crete'],cheveux:'#e86f3d',tambour:'#c9562c',main:'maillet'},
 brenna:{race:'Haut-Elfe',c:'#c6d99a',k:'#ffffff',robe:1,tete:['voile'],main:'baton',orbe:'#e9ffd0',orbeForme:'lune'},
 grumsh:{race:'Orc',c:'#8e2530',k:'#4b4358',gros:3,tete:['cornes'],main:'marteau',epaules:2,cape:'#4a1626'},
 fenwick:{race:'Troll',c:'#cf8a4f',k:'#6b3f7a',tete:['nattes'],cheveux:'#6b3f7a',main:'cor'},
 korrin:{race:'Nain',c:'#4d78b8',k:'#7de6ff',tete:['casqueplat'],barbe:'#e8e4da',main:'runes',lueur:'#7de6ff'},
 yuna:{race:'Plainsfolk',c:'#e2a43c',k:'#b0402f',tete:['bandeau'],cheveux:'#3a2430',tresse:1,main:'arclong'},
 thornbark:{race:'Elfe',arbre:1,c:'#7a5535',k:'#6fbf4a'},
 grubnak:{race:'Gobelin',c:'#8a8f7a',k:'#c97a35',tonneau:1,tete:['marmite'],main:'masse',ecu:'ferraille'},
 skarn:{race:'Orc',c:'#5a2a2a',k:'#e04a35',torse:1,tete:['crete'],cheveux:'#2a1a22',main:'couperet',gauche:'couperet',peintures:'#e04a35'},
 rooke:{race:'Plainsfolk',c:'#7f8a4a',k:'#e8d6a0',tete:['feutre'],main:'banniere',gauche:'carte',cheveux:'#5a3a28'},
 bulmog:{race:'Troll',c:'#56687f',k:'#b08a5a',gros:6,ventre:1,tete:['bandeau'],cheveux:'#56687f',main:'poing',gauche:'poing'},
 sylve:{race:'Elfe',c:'#7ed08d',k:'#ffb3d1',robe:1,tete:['fleurs'],cheveux:'#e59a58',main:'lanterne'},
 mc_krash:{race:'Troll',c:'#e08a35',k:'#2f3a5f',tete:['crete','casqueaudio'],cheveux:'#ffd84a',main:'cymbale',gauche:'cymbale'},
 brann:{race:'Nain',c:'#b7702f',k:'#f1e6cf',tete:['bandeau'],barbe:'#8a4a2a',cheveux:'#8a4a2a',tablier:1,main:'mortier'},
 veranne:{race:'Haut-Elfe',c:'#8f74cf',k:'#e6d6ff',robe:1,tete:['voile'],main:'orbe',orbe:'#d7b8ff',ruban:1},
 sevan_leader:{race:'Humaine',c:'#2474a8',k:OR,tete:['plumet'],main:'epee',ecu:'soleil',epaules:1,cape:'#c23b34',barbe:'#8a4f2c',gros:1}
};
function arme(t,nom,x,y,s,sens){
 const p=f=>t.piece(f),k=s.k;
 switch(nom){
 case'hache':p(a=>a.rect(x,y-20,2,28,BOIS));p(a=>{a.poly([x+2,y-21,x+9,y-23,x+11,y-15,x+9,y-8,x+2,y-10],ACIER)});break;
 case'pioche':p(a=>a.rect(x,y-18,2,26,BOIS));p(a=>a.poly([x-8,y-13,x-3,y-19,x+5,y-19,x+11,y-12,x+4,y-15,x-2,y-15],ACIER));break;
 case'dague':p(a=>a.poly([x,y,x+sens*3,y-11,x+sens*5,y-10,x+3,y+1],'#dcecf2'));p(a=>a.rect(x-1,y,5,2,OR));break;
 case'epee':p(a=>a.rect(x,y-23,3,21,'#d6ecf2'));t.rect(x+1,y-22,1,18,'#ffffff');p(a=>a.rect(x-3,y-3,9,2,OR));p(a=>a.rect(x,y-1,3,5,CUIR));break;
 case'couperet':p(a=>a.rect(x,y-3,2,8,BOIS));p(a=>a.poly([x,y-15,x+sens*7+1,y-16,x+sens*7+1,y-5,x,y-3],ACIER));t.rect(x+(sens>0?5:-5),y-13,1,7,'#e04a35');break;
 case'marteau':p(a=>a.rect(x,y-19,2,28,BOIS));p(a=>a.rect(x-6,y-27,15,10,k));t.rect(x-4,y-25,11,2,'#8b7f9c');p(a=>a.rect(x-1,y-23,5,3,'#e04a35'));break;
 case'runes':p(a=>a.rect(x,y-16,2,24,BOIS));p(a=>a.rect(x-5,y-23,12,9,'#6f7f9b'));t.rect(x-2,y-21,2,5,k);t.rect(x+2,y-21,2,5,k);t.rect(x,y-19,2,1,k);break;
 case'masse':p(a=>a.rect(x,y-10,2,17,BOIS));p(a=>a.ell(x+1,y-13,4,4,'#a77a4a'));t.px(x-3,y-16,ACIER);t.px(x+5,y-10,ACIER);break;
 case'piolet':p(a=>a.rect(x,y-18,2,26,BOIS));p(a=>a.poly([x-6,y-15,x,y-20,x+8,y-17,x+10,y-12,x+2,y-16],'#dcecf2'));break;
 case'maillet':p(a=>a.rect(x,y-12,2,16,BOIS));p(a=>a.ell(x+1,y-14,4,3,'#f1e0b8'));break;
 case'cymbale':p(a=>a.ell(x+1,y-3,6,6,OR));t.ell(x+1,y-3,2,2,'#c9852f');break;
 case'poing':p(a=>a.rect(x-3,y-4,9,9,s.k));t.rect(x-3,y-1,9,1,'#6d4f35');t.rect(x-3,y+2,9,1,'#6d4f35');break;
 case'fiole':p(a=>{a.rect(x,y-9,3,4,BLANC);a.ell(x+1,y-2,4,4,'#ff7a3c')});t.rect(x-1,y-3,2,2,'#ffe28a');t.px(x+1,y-12,'#ffb14a');t.px(x+3,y-14,'#ff7a3c');break;
 case'canon':p(a=>a.rect(x-13,y-11,24,9,s.k));p(a=>a.rect(x+8,y-13,5,13,'#6a7088'));t.rect(x+12,y-10,1,7,'#1a1420');t.rect(x-10,y-9,14,2,'#8088a0');p(a=>a.rect(x-6,y-3,5,7,BOIS));t.rect(x+4,y-14,2,3,'#ffcf5c');t.px(x+5,y-16,'#ff8a3c');break;
 case'baton':case'orbe':
  if(nom==='baton')p(a=>a.rect(x,y-20,2,29,BOIS));
  {const oy=nom==='baton'?y-24:y-8;
  if(s.orbeForme==='soleil'){p(a=>{a.rect(x-4,oy,10,2,OR);a.rect(x,oy-4,2,10,OR);a.ell(x+1,oy+1,3,3,OR)});t.rect(x,oy,2,2,'#fff8dc')}
  else if(s.orbeForme==='lune'){p(a=>a.ell(x+1,oy,5,5,'#dfe8b8'));t.ell(x+3,oy-1,3,3,null);t.px(x+2,oy,s.orbe)}
  else{p(a=>a.ell(x+1,oy,4,4,s.orbe));t.rect(x-1,oy-2,2,2,'#ffffff')}
  t.halo=[x+1,oy,s.orbe]}break;
 case'arccourt':case'arclong':{const h=nom==='arclong'?20:13;
  p(a=>{for(let i=-h;i<=h;i++)a.rect(x+1+Math.round(6*(1-(i/h)**2)),y-3+i,2,1,'#a8642f')});t.ligne(x+1,y-3-h,x+1,y-3+h,'#f4ead0');
  t.ligne(x-7,y-3,x+9,y-3,'#e8d6a0');t.px(x+10,y-3,ACIER);t.rect(x-8,y-4,2,3,s.k);break}
 case'cor':p(a=>a.poly([x-9,y-5,x-2,y-9,x+4,y-16,x+11,y-20,x+12,y-9,x+4,y-5,x-5,y-1],'#f0dfb4'));t.rect(x+9,y-18,2,8,'#7a4a2c');t.rect(x,y-10,2,5,OR);break;
 case'banniere':p(a=>a.rect(x,y-28,2,38,BOIS));p(a=>a.poly([x+2,y-28,x+13,y-26,x+10,y-21,x+13,y-15,x+2,y-14],'#d9693a'));t.rect(x+5,y-23,3,3,BLANC);break;
 case'lanterne':p(a=>a.rect(x,y-21,2,30,BOIS));p(a=>a.rect(x+1,y-22,7,2,BOIS));p(a=>a.rect(x+4,y-18,6,8,'#ffe08a'));t.rect(x+6,y-16,2,4,'#fffbe0');t.halo=[x+7,y-14,'#ffd36a'];break;
 case'mortier':p(a=>a.rect(x+1,y-14,2,10,'#e8dcc0'));p(a=>a.poly([x-5,y-6,x+8,y-6,x+5,y+2,x-2,y+2],'#8c7a68'));t.rect(x-3,y-6,9,1,'#a4e08a');t.px(x-1,y-10,'#c9ffb0');t.px(x+6,y-12,'#c9ffb0');break;
 case'livre':p(a=>a.rect(x-5,y-5,9,10,'#7a2f4a'));t.rect(x-3,y-3,5,1,OR);t.rect(x-3,y+1,5,1,OR);break;
 case'carte':p(a=>a.rect(x-6,y-6,11,11,'#f0dcab'));t.ligne(x-4,y+2,x+1,y-3,'#c0462f');t.rect(x-3,y-4,2,1,'#5a7a4a');t.px(x+2,y-4,'#c0462f');break;
 }
}
function chapeau(t,nom,g,s){
 const {x,y,w,h}=g,p=f=>t.piece(f),r=x+w,ch=s.cheveux||'#6d4230';
 switch(nom){
 case'cornes':p(a=>{a.poly([x-1,y+3,x-6,y+1,x-8,y-8,x-4,y-4,x+1,y-2],BLANC)});p(a=>a.poly([r+1,y+3,r+6,y+1,r+8,y-8,r+4,y-4,r-1,y-2],BLANC));p(a=>a.poly([x-1,y+4,x,y-2,x+4,y-5,r-4,y-5,r,y-2,r+1,y+4],s.k));p(a=>a.rect(x-1,y+3,w+2,2,OR));p(a=>a.rect(x+w/2-1,y-4,3,10,s.k));break;
 case'lampe':p(a=>a.poly([x-1,y+4,x,y-1,x+4,y-4,r-4,y-4,r,y-1,r+1,y+4],s.k));p(a=>a.rect(x-2,y+3,w+4,2,s.k));p(a=>a.ell(x+w/2,y-1,3,3,'#fff0a0'));t.halo=[x+w/2,y-1,'#fff0a0'];break;
 case'casqueplat':p(a=>a.poly([x-1,y+4,x,y-2,x+3,y-4,r-3,y-4,r,y-2,r+1,y+4],ACIER));p(a=>a.rect(x-1,y+3,w+2,2,'#3b5d92'));t.rect(x+w/2-1,y-2,2,4,s.k);break;
 case'capuche':p(a=>a.poly([x-3,y+h-1,x-3,y+1,x+3,y-5,r+5,y-8,r+2,y,r+3,y+h-1,r-1,y+h-3,r-1,y+3,x+1,y+3,x+1,y+h-3],s.c));break;
 case'lunettes':p(a=>a.rect(x-1,y+3,w+2,2,CUIR));p(a=>a.ell(x+3.5,y+4,3,3,'#8b5a34'));p(a=>a.ell(r-4.5,y+4,3,3,'#8b5a34'));for(const q of[x+2,r-6]){t.rect(q,y+3,3,3,'#66e4ff');t.px(q,y+3,'#fff')}break;
 case'grandchapeau':p(a=>a.poly([x-7,y+3,x,y,r,y,r+7,y+3,r+2,y+5,x-2,y+5],s.c));p(a=>a.poly([x,y+1,x+3,y-9,x+9,y-15,x+15,y-13,x+10,y-9,r,y+1],s.c));t.rect(x+1,y,w-2,1,OR);t.rect(x+4,y-4,2,2,s.k);break;
 case'voile':p(a=>a.poly([x-3,y+h+4,x-3,y,x+2,y-4,r-2,y-4,r+3,y,r+3,y+h+4,r-1,y+h+2,r-1,y+3,x+1,y+3,x+1,y+h+2],mix(s.c,'#ffffff',.25)));t.rect(x+1,y,w-2,2,s.k);break;
 case'feuilles':p(a=>{a.rect(x-1,y-2,w+2,5,ch);a.rect(x-2,y,3,h,ch);a.rect(r-1,y,3,h,ch)});for(const[q,z,c]of[[x-2,y-1,s.k],[x+3,y-5,'#5fc04a'],[x+7,y-4,s.k],[r,y-1,'#5fc04a']])p(a=>a.poly([q-3,z+2,q,z-4,q+4,z,q+1,z+3],c));break;
 case'fleurs':p(a=>{a.rect(x-1,y-2,w+2,5,ch);a.rect(x-3,y,4,h+5,ch);a.rect(r-1,y,4,h+5,ch)});for(const q of[x,x+5,r-1]){p(a=>a.ell(q,y-2,2,2,s.k));t.px(q,y-2,OR)}break;
 case'heaume':p(a=>a.poly([x-1,y+5,x-1,y-1,x+3,y-4,r-3,y-4,r+1,y-1,r+1,y+5],'#6b6384'));p(a=>a.poly([x+w/2-1,y-4,x+w/2,y-10,x+w/2+2,y-4],s.k));p(a=>a.rect(x+w/2-1,y-2,2,8,'#8f86ad'));break;
 case'fourrure':p(a=>a.poly([x-3,y+h,x-3,y,x+2,y-5,r-2,y-5,r+3,y,r+3,y+h,r-1,y+h,r-1,y+3,x+1,y+3,x+1,y+h],s.c));for(let i=-1;i<=w;i+=2)t.rect(x+i,y+1+(i&2?1:0),2,2,s.k);p(a=>a.rect(x+1,y-3,w-2,3,'#2f3a4c'));t.rect(x+2,y-3,3,2,'#ffb14a');t.rect(r-5,y-3,3,2,'#ffb14a');break;
 case'plumes':p(a=>{a.rect(x-1,y-1,w+2,4,ch);a.rect(x-2,y+1,3,h-1,ch);a.rect(r-1,y+1,3,h-1,ch)});for(const[q,c]of[[x+1,'#f1e6cf'],[x+5,s.k],[x+9,'#e0573a']])p(a=>a.poly([q,y,q-3+ (q-x)/2,y-13,q+1+(q-x)/2,y-12,q+3,y],c));t.rect(x-1,y+1,w+2,2,'#e0573a');break;
 case'diademe':p(a=>{a.rect(x-1,y-2,w+2,5,ch);a.rect(x-3,y,4,h+7,ch);a.rect(r-1,y,4,h+7,ch)});t.rect(x,y+2,w,1,OR);p(a=>a.poly([x+w/2-2,y+2,x+w/2,y-5,x+w/2+3,y+2],OR));t.rect(x+w/2,y-1,1,2,s.k);break;
 case'crete':p(a=>a.poly([x+2,y+2,x,y-7,x+4,y-4,x+6,y-12,x+9,y-5,r+1,y-9,r-1,y+2],ch));break;
 case'nattes':p(a=>{a.rect(x-1,y-2,w+2,5,ch);a.rect(x-4,y+1,4,h+4,ch);a.rect(r,y+1,4,h+4,ch)});t.rect(x-4,y+h,4,2,OR);t.rect(r,y+h,4,2,OR);break;
 case'bandeau':if(s.cheveux)p(a=>{a.rect(x-1,y-3,w+2,5,ch);a.rect(x-2,y,3,h-3,ch);a.rect(r-1,y,3,h-3,ch)});p(a=>a.rect(x-1,y+1,w+2,3,s.k));break;
 case'marmite':p(a=>a.poly([x,y+3,x+1,y-6,r-1,y-6,r,y+3],'#767d8a'));p(a=>a.rect(x-2,y+2,w+4,2,'#767d8a'));p(a=>a.rect(r,y-3,6,2,'#4a4f5c'));t.rect(x+3,y-4,2,3,s.k);break;
 case'feutre':p(a=>{a.rect(x-1,y+2,w+2,4,ch)});p(a=>a.poly([x-6,y+2,x-2,y,r+2,y,r+6,y+1,r+2,y+3,x-2,y+4],'#7a5232'));p(a=>a.poly([x+1,y+1,x+2,y-6,r-3,y-7,r-1,y+1],'#7a5232'));t.rect(x+1,y-1,w-2,1,OR);p(a=>a.poly([r-3,y-1,r+2,y-9,r+3,y-3],'#e0573a'));break;
 case'casqueaudio':p(a=>a.rect(x-3,y+4,4,7,s.k));p(a=>a.rect(r-1,y+4,4,7,s.k));t.rect(x-2,y+6,2,3,'#8dffe0');t.rect(r,y+6,2,3,'#8dffe0');t.rect(x-1,y+1,w+2,2,s.k);break;
 case'plumet':p(a=>a.poly([x+w/2,y-4,x+w/2-3,y-13,x+w/2+4,y-16,r+7,y-13,r+4,y-8,r+7,y-5,r,y-6,x+w/2+3,y-3],'#e5483a'));p(a=>a.poly([x-1,y+4,x,y-2,x+4,y-5,r-4,y-5,r,y-2,r+1,y+4],s.c));p(a=>a.rect(x-1,y+3,w+2,2,OR));p(a=>a.rect(x+w/2-1,y-4,2,9,OR));p(a=>a.rect(x-1,y+4,2,6,s.c));p(a=>a.rect(r-1,y+4,2,6,s.c));break;
 }
}
function arbre(t,s){
 const p=f=>t.piece(f);
 p(a=>a.poly([14,56,17,46,12,57,20,57,24,48,27,57,34,57,31,46,40,57,37,45,16,44],s.c));
 p(a=>a.poly([15,48,16,24,20,17,34,17,38,24,39,48],s.c));
 for(const[x,y,h]of[[19,30,14],[24,38,8],[34,28,17],[30,40,7]])t.rect(x,y,1,h,sombre(s.c,.45));
 p(a=>a.poly([16,28,7,34,5,45,10,46,12,38,18,35],s.c));p(a=>a.poly([38,27,47,31,49,44,44,45,42,37,37,34],s.c));
 for(const[x,y,r]of[[14,17,7],[27,10,10],[40,17,7],[20,11,7],[34,11,7]])p(a=>a.ell(x,y,r,r*.8,x%2?s.k:'#4f9a3d'));
 for(const[x,y]of[[22,7],[31,9],[12,15],[40,14],[26,13],[18,10]])t.rect(x,y,2,2,'#bdf07a');
 t.rect(20,25,5,3,'#1d1420');t.rect(30,25,5,3,'#1d1420');t.rect(22,25,2,2,'#ffe27a');t.rect(31,25,2,2,'#ffe27a');t.rect(24,32,8,2,'#1d1420');
 p(a=>a.ell(8,46,4,4,s.k));p(a=>a.ell(46,45,4,4,s.k))
}
function peindre(id){
 const s=TENUES[id],t=new Toile(L,H);if(!s)return t;
 if(s.arbre){arbre(t,s);return t}
 const q=RACES[s.race],g=s.gros||0,bw=q.b[0]+g,bh=q.b[1]+(g>3?2:0),[tw,th]=q.t,j=q.j;
 const by=PIED-j-bh,bx=CX-Math.floor(bw/2),tx=CX-Math.floor(tw/2)+1,ty=by-th+2,p=f=>t.piece(f),bras=q.bras+(g>2?1:0),epY=by+1;
 if(s.cape)p(a=>a.poly([bx-1,by,bx-5,PIED-2,bx+bw+4,PIED-2,bx+bw+1,by],s.cape));
 if(s.robe)p(a=>a.poly([bx,by,bx-3,PIED,bx+bw+3,PIED,bx+bw,by],s.c));
 else{const lw=Math.max(4,Math.floor(bw/3));p(a=>{a.rect(bx+1,PIED-j,lw,j-2,sombre(s.c,.5));a.rect(bx,PIED-3,lw+2,3,CUIR)});p(a=>{a.rect(bx+bw-lw-1,PIED-j,lw,j-2,sombre(s.c,.5));a.rect(bx+bw-lw-1,PIED-3,lw+2,3,CUIR)})}
 const corps=s.torse?q.peau:s.c;
 if(s.tonneau){p(a=>a.ell(CX,by+bh/2+1,bw/2+5,bh/2+4,s.k));for(const y of[by+1,by+bh-1])t.rect(bx-3,y,bw+6,2,s.c);for(let x=bx;x<bx+bw;x+=4)t.rect(x,by-1,1,bh+2,sombre(s.k));p(a=>a.rect(bx+2,by+3,6,5,ACIER));t.px(bx+3,by+4,INKY);t.px(bx+6,by+6,INKY)}
 else p(a=>s.ventre?a.ell(CX,by+bh/2+1,bw/2,bh/2+1,q.peau):a.poly([bx,by+1,bx+2,by,bx+bw-2,by,bx+bw,by+1,bx+bw-1,by+bh,bx+1,by+bh],corps));
 if(s.robe){t.rect(CX-1,by+3,3,PIED-by-5,s.k);t.rect(bx-2,PIED-2,bw+4,1,s.k);t.rect(bx,by+bh-3,bw,2,OR)}
 else if(!s.tonneau){p(a=>a.rect(bx,by+bh-3,bw,3,s.ventre?s.c:CUIR));t.rect(CX-1,by+bh-3,3,3,OR);if(!s.torse&&!s.ventre)t.rect(CX-1,by+2,2,bh-6,s.k);if(s.torse){t.ligne(bx+2,by+2,bx+bw-4,by+bh-5,CUIR,2);t.rect(bx+4,by+5,3,1,s.k);t.rect(bx+4,by+7,3,1,s.k)}if(s.ventre){t.px(CX,by+bh-6,sombre(q.peau));t.ligne(bx+3,by+3,bx+bw-5,by+bh-6,s.k,2)}}
 if(s.tablier){p(a=>a.poly([bx+4,by+3,bx+bw-4,by+3,bx+bw-2,PIED-4,bx+2,PIED-4],s.k));t.rect(CX-1,by+6,3,1,'#6fae5a');t.rect(CX,by+5,1,3,'#6fae5a')}
 if(s.cartouches)for(let i=0;i<4;i++)t.rect(bx+1+i*3,by+3+i,2,3,i%2?'#ff7a3c':'#66e4ff');
 if(s.corde){for(let i=0;i<bh;i++)t.rect(bx+1+i,by+i,3,1,i%2?'#e8c98a':'#b5884e')}
 if(s.ronces)for(let i=0;i<PIED-by-4;i++)if(i%2)t.px(CX-4+Math.round(Math.sin(i/2)*3),by+3+i,s.k);
 if(s.ruban)p(a=>a.poly([bx-3,by+5,bx-9,by+12,bx-6,by+22,bx-10,by+29,bx-5,by+27,bx-3,by+20,bx-6,by+13,bx,by+8],s.k));
 // bras gauche (à l'écran) puis bouclier ou objet
 const mg=[bx-bras+1,epY+8],md=[bx+bw-1,epY+7];
 p(a=>a.rect(bx-bras+1,epY,bras,9,s.torse||s.ventre?q.peau:s.c));p(a=>a.rect(bx-bras+1,epY+8,bras,4,q.peau));
 if(s.gauche)arme(t,s.gauche,mg[0]+1,mg[1]+2,s,-1);
 if(s.epaules){p(a=>a.ell(bx-1,epY+1,4+s.epaules,3+s.epaules/2,s.k));p(a=>a.ell(bx+bw+1,epY+1,4+s.epaules,3+s.epaules/2,s.k));if(s.epaules>1){p(a=>a.poly([bx-4,epY-3,bx-2,epY-10,bx+1,epY-3],BLANC));p(a=>a.poly([bx+bw-1,epY-3,bx+bw+3,epY-10,bx+bw+5,epY-3],BLANC))}}
 // tête
 const o={x:tx,y:ty,w:tw,h:th};
 if(s.race==='Gobelin'){p(a=>a.poly([tx+1,ty+4,tx-9,ty+1,tx-6,ty+7,tx+1,ty+9],q.peau));p(a=>a.poly([tx+tw-1,ty+4,tx+tw+9,ty+1,tx+tw+6,ty+7,tx+tw-1,ty+9],q.peau))}
 if(s.race==='Elfe'||s.race==='Haut-Elfe'||s.race==='Troll'){const e=s.race==='Haut-Elfe'?7:5;p(a=>a.poly([tx+1,ty+4,tx-e,ty,tx-1,ty+8],q.peau));p(a=>a.poly([tx+tw-1,ty+4,tx+tw+e,ty,tx+tw+1,ty+8],q.peau))}
 if(s.tresse)p(a=>a.rect(tx+tw-1,ty+3,4,17,s.cheveux));
 p(a=>a.poly([tx,ty+1,tx+1,ty,tx+tw-1,ty,tx+tw,ty+1,tx+tw,ty+th-2,tx+tw-2,ty+th,tx+2,ty+th,tx,ty+th-2],q.peau));
 const oy=ty+5,g1=tx+2,g2=tx+tw-5;
 if(s.race==='Mort-vivant'){for(const x of[g1,g2]){t.rect(x,oy,3,4,INKY);t.rect(x+1,oy+1,1,2,s.k)}t.rect(CX,oy+4,2,1,INKY);for(let x=tx+3;x<tx+tw-2;x+=2)t.rect(x,ty+th-3,1,2,INKY)}
 else{for(const x of[g1,g2]){t.rect(x,oy,3,3,INKY);t.rect(x,oy,1,2,'#ffffff')}
  if(s.race==='Orc'||s.race==='Troll'){t.rect(tx+3,ty+th-3,tw-6,1,INKY);p(a=>a.rect(tx+2,ty+th-5,2,4,BLANC));p(a=>a.rect(tx+tw-4,ty+th-5,2,4,BLANC))}
  else if(s.race==='Gobelin'){t.rect(tx+4,ty+th-3,6,1,INKY);t.px(tx+5,ty+th-2,BLANC);t.px(tx+8,ty+th-2,BLANC)}
  else if(!s.barbe){t.rect(CX,ty+th-3,3,1,sombre(q.peau,.5));t.px(tx+1,oy+3,'#f08a70');t.px(tx+tw-2,oy+3,'#f08a70')}}
 if(s.peintures){t.rect(tx+1,oy+3,4,1,s.peintures);t.rect(tx+tw-5,oy+3,4,1,s.peintures);t.rect(CX,ty+1,2,4,s.peintures)}
 if(s.barbe){const court=s.race==='Humaine';p(a=>a.poly([tx-1,ty+7,tx+3,ty+8,tx+tw-3,ty+8,tx+tw+1,ty+7,tx+tw,ty+th+(court?0:3),CX+1,ty+th+(court?3:9),tx,ty+th+(court?0:3)],s.barbe));t.rect(CX-1,ty+9,4,1,INKY);if(!court){t.rect(CX-3,ty+th+3,2,2,OR);t.rect(CX+3,ty+th+3,2,2,OR)}}
 for(const n of s.tete)chapeau(t,n,o,s);
 if(s.tambour){p(a=>a.ell(CX-1,by+bh-2,10,8,s.tambour));p(a=>a.ell(CX-1,by+bh-5,9,4,'#f6e3b8'));for(const x of[-8,-3,3,7])t.ligne(CX-1+x,by+bh,CX+x,by+bh+4,OR)}
 if(s.ecu){const x=bx-6,y=by+7;
  if(s.ecu==='rond'){p(a=>a.ell(x,y+2,8,9,s.k));p(a=>a.ell(x,y+2,5,6,s.c));p(a=>a.ell(x,y+2,2,2,OR))}
  else if(s.ecu==='os'){p(a=>a.poly([x-7,y-8,x+6,y-8,x+6,y+6,x,y+14,x-7,y+6],'#d9cfb4'));t.rect(x-4,y-3,3,4,INKY);t.rect(x+1,y-3,3,4,INKY);t.rect(x-3,y-2,1,2,s.k);t.rect(x+2,y-2,1,2,s.k);t.rect(x-3,y+4,6,1,INKY)}
  else if(s.ecu==='soleil'){p(a=>a.poly([x-7,y-7,x+6,y-7,x+6,y+5,x,y+13,x-7,y+5],s.c));p(a=>a.poly([x-1,y-4,x+4,y+2,x-1,y+9,x-5,y+2],OR));t.rect(x-2,y,3,4,'#58dded')}
  else{p(a=>a.rect(x-6,y-6,12,14,'#8c939f'));p(a=>a.rect(x-5,y-1,8,6,'#b86a35'));for(const[a,b]of[[-5,-5],[4,-5],[-5,6],[4,6]])t.px(x+a,y+b,INKY)}}
 p(a=>a.rect(bx+bw-1,epY,bras,8,s.torse||s.ventre?q.peau:s.c));
 if(s.main)arme(t,s.main,md[0]+1,md[1]+3,s,1);
 p(a=>a.rect(bx+bw-1,epY+7,bras,4,s.main==='poing'?s.k:q.peau));
 if(t.halo)for(const[a,b]of[[-6,-4],[6,-5],[0,-8],[5,5]])if(t.lire(t.halo[0]+a|0,t.halo[1]+b|0)<0)t.px(t.halo[0]+a,t.halo[1]+b,t.halo[2]);
 return t
}
const caches=new Map();
export const FIGURINES=Object.keys(TENUES);
export function image(id){
 if(!caches.has(id))caches.set(id,peindre(id).canvas().toDataURL());
 return caches.get(id)
}
// Un chef non révélé : silhouette de sa race, sans attribut reconnaissable.
export function silhouette(race){
 const cle='?'+race;if(caches.has(cle))return caches.get(cle);
 TENUES[cle]={race,c:'#33415f',k:'#33415f',tete:['capuche'],main:'epee'};const t=peindre(cle);delete TENUES[cle];
 for(let i=0;i<t.d.length;i++)if(t.d[i]>=0)t.d[i]=0x33456f;
 const d=[...t.d];for(let y=0;y<H;y++)for(let x=0;x<L;x++)if(d[y*L+x]>=0&&(!(d[y*L+x-1]>=0)||!(d[(y-1)*L+x]>=0)))t.px(x,y,'#8fa9dd');
 caches.set(cle,t.canvas().toDataURL());return caches.get(cle)
}
// Figurines sculptées : la vraie miniature du Sentier, pré-rendue par son moteur (portraits/, outils/portraits.mjs). Les autres gardent la silhouette dessinée ici.
// La liste est un script classique, chargé à part (index.html) : si elle manque, les menus s’ouvrent avec les silhouettes. Ne pas l’importer ici.
const SCULPTES=globalThis.BRAWLS_PORTRAITS||{};
export const sculptee=id=>Object.hasOwn(SCULPTES,id);
export function figurine(id,classe='',buste=false){
 const s=sculptee(id);
 return `<img class="fig ${s?'sculptee ':''}${classe}" ${s?`data-figure="${id}" `:''}src="${s?`./menus/portraits/${id}${buste?'-buste':''}.webp?v=${SCULPTES[id]}`:image(id)}" alt="" draggable="false" width="${L}" height="${H}">`
}
// Image absente ou illisible : la silhouette dessinée prend sa place, sans case vide.
document.addEventListener('error',e=>{const i=e.target,id=i?.dataset?.figure;if(!id)return;delete i.dataset.figure;i.classList.remove('sculptee');i.src=image(id)},true)
