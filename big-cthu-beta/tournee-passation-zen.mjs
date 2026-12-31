// Habillage « ambiance zen » du PDF de passation : une photographie différente par page,
// papier washi translucide, cadres variés et végétaux détourés. Dessin seulement :
// contenus, liens, périmètre et contrôles photo restent dans tournee-passation-pdf.mjs.
import {ZEN_ASSETS} from './tournee-passation-zen-assets.mjs';
import {ZEN_AUTHORS,ZEN_IMAGES} from './tournee-passation-zen-scenes.mjs';
const W=420,H=595,M=22,CW=W-2*M,INDENT=38,PAD=14;
// F1 texte, F2 gras, F3 titre, F4 citation italique, F5 manuscrit.
const TEXT=1,BOLD=2,TITLE=3,VERSE=4,SCRIPT=5;
const CREAM='1 0.988 0.949',MIST='0.86 0.90 0.86',INK='0.110 0.180 0.150',GREY='0.290 0.370 0.325',FOREST='0.086 0.239 0.192',NIGHT='0.035 0.075 0.058',GOLD='0.835 0.733 0.510';
// Deux papiers alternés d'un patient à l'autre, comme repère.
const PAPERS=['0.988 0.976 0.941','0.937 0.961 0.929'];
const TONES={care:['0.918 0.953 0.929','0.129 0.392 0.318','goutte'],access:['0.988 0.949 0.867','0.541 0.365 0.094','cle'],alert:['1 0.933 0.918','0.682 0.153 0.180','alerte'],plain:[null,'0.302 0.443 0.373','feuille']};
// Ordre des paysages et végétal qui accompagne chacun.
const SCENES=[['lac','rameau'],['nenuphar','azure'],['ruisseau','liane'],['brume','rameau'],['cerisier','prunier'],['bambous','liane'],['etang','azure'],['lotus','monarque'],['crepuscule','rameau'],['fougere','azure'],['papillon','liane'],['sakura','prunier']];
const ALPHAS=[.05,.3,.42,.55,.72,.95];
const n2=v=>+v.toFixed(2);

export function zenTheme({add,stream,enc,text,win,wrap,emit,wise,weekday,month}){
 const bytes64=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0));
 const rows=Object.entries(ZEN_ASSETS.map),mapRows=[];
 for(let i=0;i<rows.length;i+=75){const part=rows.slice(i,i+75);mapRows.push(part.length+' beginbfchar\n'+part.map(([c,u])=>'<'+Number(c).toString(16).padStart(2,'0')+'> <'+u.toString(16).padStart(4,'0')+'>').join('\n')+'\nendbfchar')}
 const cmap=add(stream(enc('/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /TourneeWinAnsi def\n/CMapType 2 def\n1 begincodespacerange\n<20> <FF>\nendcodespacerange\n'+mapRows.join('\n')+'\nendcmap\nCMapName currentdict /CMap defineresource pop\nend\nend')));
 const faces=ZEN_ASSETS.fonts.map(f=>{const file=add(stream(bytes64(f.data),'/Filter /FlateDecode /Length1 '+f.length));const descriptor=add(enc(`<< /Type /FontDescriptor /FontName /${f.name} /Flags ${f.flags} /FontBBox [${f.bbox.join(' ')}] /ItalicAngle ${f.italic} /Ascent ${f.ascent} /Descent ${f.descent} /CapHeight ${f.capHeight} /StemV ${f.stemV} /FontFile2 ${file} 0 R >>`));return add(enc(`<< /Type /Font /Subtype /TrueType /BaseFont /${f.name} /FirstChar 32 /LastChar 255 /Widths [${f.widths.join(' ')}] /Encoding /WinAnsiEncoding /FontDescriptor ${descriptor} 0 R /ToUnicode ${cmap} 0 R >>`))});
 const fontRes='/Font << '+faces.map((id,i)=>`/F${i+1} ${id} 0 R`).join(' ')+' >> /ExtGState << '+ALPHAS.map((a,i)=>`/G${i} << /ca ${a} /CA ${a} >>`).join(' ')+' >>';

 // Images : écrites une seule fois, et seulement si une page les utilise.
 const placed=new Map();let used=new Set();
 const imageObject=(a,space,filter,extra='')=>add(stream(typeof a.data==='string'?bytes64(a.data):a.data,`/Type /XObject /Subtype /Image /Width ${a.width} /Height ${a.height} /ColorSpace /${space} /BitsPerComponent 8 ${filter?'/Filter /'+filter:''} ${extra}`));
 function image(name){
  if(!placed.has(name)){let id;
   if(name==='voile'){ // dégradé sombre : opaque en haut, transparent en bas
    const mask=imageObject({width:1,height:64,data:Uint8Array.from({length:64},(_,i)=>Math.round(255*(1-i/63)**1.5))},'DeviceGray');
    id=imageObject({width:1,height:1,data:Uint8Array.of(8,20,15)},'DeviceRGB','',`/SMask ${mask} 0 R`)}
   else if(name==='encre'){const a=ZEN_IMAGES.enso,mask=imageObject({...a,data:a.alpha},'DeviceGray','FlateDecode');id=imageObject({width:1,height:1,data:Uint8Array.of(18,56,45)},'DeviceRGB','',`/SMask ${mask} 0 R`)}
   else{const a=name==='aurore'?ZEN_ASSETS.nature:ZEN_IMAGES[name],mask=a.alpha?imageObject({...a,data:a.alpha},'DeviceGray','FlateDecode'):0;id=imageObject(a,'DeviceRGB','DCTDecode',mask?`/SMask ${mask} 0 R`:'')}
   placed.set(name,id)}
  used.add(name);return name}
 const place=(name,a,b,c,d,e,f)=>`q ${[a,b,c,d,e,f].map(n2).join(' ')} cm /${image(name)} Do Q\n`;
 const draw=(name,x,y,w,h,flip=false)=>flip?place(name,-w,0,0,h,x+w,y):place(name,w,0,0,h,x,y);
 const ratio=name=>ZEN_IMAGES[name].height/ZEN_IMAGES[name].width;
 function turned(name,x,y,w,deg){const h=w*ratio(name),r=deg*Math.PI/180,c=Math.cos(r),s=Math.sin(r);return place(name,w*c,w*s,-h*s,h*c,x,y)}

 // Texte et tracés.
 const width=(s,size,f=TEXT)=>{const ws=ZEN_ASSETS.fonts[f-1].widths,hex=win(s).slice(1,-1);let n=0;for(let i=0;i<hex.length;i+=2)n+=ws[parseInt(hex.slice(i,i+2),16)-32]??600;return n*size/1000};
 const lines=(s,size,max,f=TEXT)=>wrap(s,max,l=>width(l,size,f));
 const t=(x,y,s,size,color=INK,f=TEXT)=>`BT ${color} rg /F${f} ${size} Tf 1 0 0 1 ${n2(x)} ${n2(y)} Tm ${win(s)} Tj ET\n`;
 const mid=(x,w,y,s,size,color,f=TEXT)=>t(x+(w-width(s,size,f))/2,y,s,size,color,f);
 const line=(x,y,X,Y,color,weight=.5)=>`${weight} w ${color} RG ${n2(x)} ${n2(y)} m ${n2(X)} ${n2(Y)} l S\n`;
 const veil=(g,body)=>`q /G${g} gs ${body}Q\n`;
 // Contour à quatre coins ; rayon négatif = coin rentrant.
 function shape(x,y,w,h,[tl,tr,br,bl]){const X=x+w,Y=y+h,p=(...v)=>v.map(n2).join(' '),a=Math.abs,k=.45;
  const c=(r,x1,y1,cx,cy,x2,y2)=>r>=0?`${p(x1+(cx-x1)*(1-k),y1+(cy-y1)*(1-k),x2+(cx-x2)*(1-k),y2+(cy-y2)*(1-k),x2,y2)} c `:(()=>{const ix=x1+x2-cx,iy=y1+y2-cy;return `${p(x1+(ix-x1)*(1-k),y1+(iy-y1)*(1-k),x2+(ix-x2)*(1-k),y2+(iy-y2)*(1-k),x2,y2)} c `})();
  return `${p(x+a(bl),y)} m ${p(X-a(br),y)} l `+c(br,X-a(br),y,X,y,X,y+a(br))+`${p(X,Y-a(tr))} l `+c(tr,X,Y-a(tr),X,Y,X-a(tr),Y)+`${p(x+a(tl),Y)} l `+c(tl,x+a(tl),Y,x,Y,x,Y-a(tl))+`${p(x,y+a(bl))} l `+c(bl,x,y+a(bl),x,y,x+a(bl),y)+'h '}
 const CORNERS=[[-7,-7,-7,-7],[17,4,17,4],[9,9,9,9]];
 const fill=(x,y,w,h,color,r=8)=>`${color} rg `+shape(x,y,w,h,Array.isArray(r)?r:[r,r,r,r])+'f\n';
 const outline=(x,y,w,h,color,weight,r)=>`${weight} w ${color} RG `+shape(x,y,w,h,Array.isArray(r)?r:[r,r,r,r])+'S\n';
 // Feuille de papier : ombre douce, washi à peine translucide, double filet.
 function sheet(x,y,w,h,color,accent,style){const r=CORNERS[style].map(v=>Math.sign(v)*Math.min(Math.abs(v),h/3)),inner=r.map(v=>v>0?Math.max(2,v-3):v);
  let s='';for(const e of [4,2.6,1.2])s+=fill(x-e,y-e-2,w+2*e,h+2*e,'0 0 0',r.map(v=>v<0?v:v+e));
  return veil(0,s)+veil(5,fill(x,y,w,h,color,r))+veil(3,outline(x+3.2,y+3.2,w-6.4,h-6.4,accent,.55,inner))}
 const ICONS={
  feuille:'-4 -4 m -4 2 0 5 5 5 c 5 0 2 -4 -4 -4 c h S -5.5 -5.5 m 1.5 1.5 l S',
  goutte:'0 6 m -2 2.5 -4 .5 -4 -2 c -4 -4.4 -2 -5.6 0 -5.6 c 2 -5.6 4 -4.4 4 -2 c 4 .5 2 2.5 0 6 c h S',
  cle:'-1 2.4 m -1 4 -2 5 -3.2 5 c -4.6 5 -5.6 4 -5.6 2.4 c -5.6 1 -4.6 0 -3.2 0 c -2 0 -1 1 -1 2.4 c h S -1.6 .8 m 4.4 -5 l S 2.2 -2.8 m 4 -1 l S',
  alerte:'0 5 m 5.4 -4.4 l -5.4 -4.4 l h S 0 2 m 0 -1.2 l S 0 -2.7 m 0 -3 l S',
  lieu:'0 -6 m -3 -2 -4.2 0 -4.2 1.8 c -4.2 4.2 -2.3 5.8 0 5.8 c 2.3 5.8 4.2 4.2 4.2 1.8 c 4.2 0 3 -2 0 -6 c h S -1.2 1.8 m 1.2 1.8 l S',
  tel:'-4.6 4.6 m -4.8 -.6 -.6 -4.8 4.6 -4.6 c 4.6 -2 l 2 -1.2 l .6 -2.4 l -1 -1.6 -1.6 -1 -2.4 .6 c -1.2 2 l -2 4.6 l h S',
  equipe:'0 5 m 0 -5 l S -5 0 m 5 0 l S'};
 const medal=(x,y,icon,accent)=>fill(x-10,y-10,20,20,accent,10)+`q 1 0 0 1 ${n2(x)} ${n2(y)} cm 1 J 1 j 1.25 w ${CREAM} RG ${ICONS[icon]} Q\n`;

 // État de page.
 let scene=0,cmd,nav,anchors,look;
 function open(){const [photo,plant]=SCENES[scene%SCENES.length];look={plant,style:scene%3};scene++;used=new Set();cmd=draw(photo,0,0,W,H);nav=[];anchors=[]}
 function close(extra=''){emit(cmd,`${fontRes} /XObject << ${[...used].map(n=>`/${n} ${placed.get(n)} 0 R`).join(' ')} ${extra} >>`,nav,anchors)}
 function pill(x,y,w,h,label,target,solid=false,size=11.5){nav.push({target,rect:[x,y,x+w,y+h].map(n2)});return (solid?fill(x,y,w,h,CREAM,h/2):veil(3,fill(x,y,w,h,NIGHT,h/2))+veil(3,outline(x+.4,y+.4,w-.8,h-.8,CREAM,.6,h/2-.4)))+mid(x,w,y+h/2-size*.35,label,size,solid?FOREST:CREAM,BOLD)}
 // Végétal du haut de page ; « free » = largeur libre à droite du titre.
 function botanical(free){const big=free>118;
  if(look.plant==='liane')return draw('liane',W-31,H-132,42,42*ratio('liane'),true)+draw('liane',-17,44,42,42*ratio('liane'));
  if(look.plant==='rameau'){const w=big?124:62;return draw('rameau',W-w+6,H-w*ratio('rameau')+(big?4:12),w,w*ratio('rameau'),true)}
  if(look.plant==='prunier'){const w=big?150:78;return draw('prunier',W-w+10,H-w*ratio('prunier')+6,w,w*ratio('prunier'),true)}
  const w=big?56:36;return turned(look.plant,W-w-20,H-(big?66:42),w,look.plant==='monarque'?14:4)}

 function document(title,blocks,{anchor=null,back=null,subtitle='',prev=null,next=null,patientTone=0}={}){
  const FOOT=back?58:20,PAPER=PAPERS[patientTone];let y,first=true;
  function begin(){open();
   let size=first?(lines(title,26,CW,TITLE).length>1?22:26):18;const full=title+(first?'':' (suite)');while(!first&&size>15&&width(full,size,TITLE)>CW)size-=.5;const step=size*1.18,head=lines(title+(first?'':' (suite)'),size,CW,TITLE),us=first&&subtitle?Math.max(10,Math.min(11.5,CW*11.45/width(subtitle,11.5))):11.5,under=first&&subtitle?lines(subtitle,us,CW):[];
   const top=back?48:22,h=top+head.length*step+under.length*15+(first?12:4),free=W-M-Math.max(...head.map(l=>width(l,size,TITLE)),...under.map(l=>width(l,us)));
   cmd+=draw('voile',0,H-h-46,W,h+46)+botanical(free);
   if(back)cmd+=pill(M,H-40,156,28,'‹ Retour à la tournée',back);
   let yy=H-top-size*.86;for(const l of head){cmd+=t(M,yy,l,size,CREAM,TITLE);yy-=step}
   yy+=step-19;for(const l of under){cmd+=t(M,yy,l,us,MIST);yy-=15}
   if(first){cmd+=line(M,H-h+4,M+46,H-h+4,GOLD,1.1);if(anchor)anchors.push({key:anchor,y:H})}
   y=H-h-10;first=false}
  function foot(){if(!back)return;const w=CW/3,X=M+w;cmd+=draw('voile',0,72,W,-72)+veil(3,fill(M,12,CW,36,NIGHT,18))+veil(2,outline(M+.4,12.4,CW-.8,35.2,CREAM,.6,17.6))+fill(X+4,15,w-8,30,CREAM,15)+mid(X,w,26,'Tournée',12.5,FOREST,BOLD);
   nav.push({target:back,rect:[X,12,X+w,48].map(n2)});
   if(prev){nav.push({target:prev,rect:[M,12,X,48].map(n2)});cmd+=mid(M,w,26,'‹ Précédent',12.5,CREAM,BOLD)}
   if(next){nav.push({target:next,rect:[X+w,12,W-M,48].map(n2)});cmd+=mid(X+w,w,26,'Suivant ›',12.5,CREAM,BOLD)}}
  const flush=()=>{foot();close();begin()},room=h=>{if(y-h<FOOT)flush()};
  // Carte d'information avec boutons d'action à droite de chaque ligne.
  function info({label,icon,tone='plain',items,notes=[]}){const accent=TONES[tone][1],gap=6;
   const list=items.map(i=>{const actions=(i.actions||[]).map(a=>({...a,w:width(a.label,10.6,BOLD)+22})),aw=actions.reduce((n,a)=>n+a.w+gap,0),rs=lines(i.value,13.5,CW-INDENT-PAD-aw,i.bold?BOLD:TEXT);return{...i,actions,rs,h:Math.max(actions.length?33:0,rs.length*17+5)}});
   const small=notes.flatMap(s=>lines(s,9.2,CW-INDENT-PAD+6)),h=24+list.reduce((n,i)=>n+i.h,0)+(small.length?small.length*12+3:0)+4;
   room(h+7);if(y-h<FOOT)throw Error('Coordonnées trop longues pour une fiche PDF. Vérifie les champs du patient et de l’équipe de soins.');
   cmd+=sheet(M,y-h,CW,h,PAPER,accent,look.style)+medal(M+20,y-20,icon,accent)+t(M+INDENT,y-17,label.toUpperCase(),9.5,accent,BOLD);let yy=y-22;
   for(const i of list){const base=yy-i.h/2+(i.rs.length-1)*8.5-4.6;i.rs.forEach((s,j)=>cmd+=t(M+INDENT,base-j*17,s,13.5,INK,i.bold?BOLD:TEXT));
    let x=W-M-PAD+2+gap-i.actions.reduce((n,a)=>n+a.w+gap,0);for(const a of i.actions){const by=yy-i.h/2-14.5;nav.push({uri:a.uri,rect:[x,by,x+a.w,by+29].map(n2)});cmd+=(a.soft?outline(x+.5,by+.5,a.w-1,28,FOREST,.9,8):fill(x,by,a.w,29,FOREST,8))+mid(x,a.w,by+10.8,a.label,10.6,a.soft?FOREST:CREAM,BOLD);x+=a.w+gap}
    yy-=i.h}
   for(const s of small){cmd+=t(M+INDENT,yy-9,s,9.2,GREY);yy-=12}
   y-=h+7}
  const kinds={
   calendar(b){const gap=6,w=(CW-6*gap)/7;for(let i=0;i<b.items.length;i+=7){room(60);b.items.slice(i,i+7).forEach((item,j)=>{const x=M+j*(w+gap);nav.push({target:item.target,rect:[x,y-52,x+w,y].map(n2)});cmd+=sheet(x,y-52,w,52,PAPERS[0],GOLD,2)+mid(x,w,y-14,weekday(item.date),9,GREY,BOLD)+mid(x,w,y-33,String(+item.date.slice(8)),20,FOREST,TITLE)+mid(x,w,y-44,month(item.date),8.5,GREY)});y-=62}},
   buttons(b){for(let i=0;i<b.items.length;i+=2){room(40);const row=b.items.slice(i,i+2),w=(CW-(row.length-1)*8)/row.length;row.forEach((item,j)=>{const x=M+j*(w+8);nav.push({target:item.target,rect:[x,y-34,x+w,y].map(n2)});cmd+=veil(5,fill(x,y-34,w,34,FOREST,CORNERS[look.style]))+veil(3,outline(x+3,y-31,w-6,28,GOLD,.6,CORNERS[look.style].map(v=>v>0?Math.max(2,v-3):v)))+t(x+16,y-21.5,item.label,13,CREAM,BOLD)+t(x+w-20,y-22.5,'›',18,GOLD,TITLE)});y-=41}},
   day(b){room(98);if(b.anchor)anchors.push({key:b.anchor,y:Math.min(H,n2(y+4))});const w=width(b.text,17,TITLE)+28;cmd+=veil(3,fill(M,y-27,w,26,NIGHT,13))+t(M+14,y-19.5,b.text,17,CREAM,TITLE)+veil(4,line(M+w+8,y-14,W-M,y-14,CREAM,.6));y-=35},
   card(b){const x=M+80,max=CW-80-28,names=lines(b.name,14.5,max,BOLD),subs=b.sub?lines(b.sub,11.5,max):[],times=lines(String(b.time),17,58,TITLE);if(subs.length>2){subs.length=2;subs[1]=subs[1].replace(/.{0,3}$/,'…')}
    const h=Math.max(46,17+names.length*17+subs.length*14,14+times.length*19);room(h+7);cmd+=sheet(M,y-h,CW,h,PAPERS[0],FOREST,look.style);nav.push({target:b.target,rect:[M,y-h,W-M,y].map(n2)});
    times.forEach((s,i)=>cmd+=mid(M+6,62,y-h/2+(times.length-1)*9.5-6-i*19,s,17,TONES.plain[1],TITLE));cmd+=line(M+70,y-h+11,M+70,y-11,GOLD,.9);
    let yy=y-(h-names.length*17-subs.length*14)/2-12.5;for(const l of names){cmd+=t(x,yy,l,14.5,INK,BOLD);yy-=17}for(const l of subs){cmd+=t(x,yy+1.5,l,11.5,GREY);yy-=14}
    cmd+=t(W-M-19,y-h/2-6,'›',20,TONES.plain[1],TITLE);y-=h+7},
   address(b){const gps=b.gps?'https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(b.gps):'';info({label:'Adresse',icon:'lieu',items:[{value:b.address,bold:true,actions:gps?[{label:'Itinéraire GPS',uri:gps}]:[]},...(b.more||[]).map(([l,v])=>({value:l+' : '+v}))],notes:gps&&!b.hasPhones?['Si le lien ne s’ouvre pas, copie l’adresse.']:[]})},
   contact(b){const a=b.actions,mobile=n=>/^\+33[67]\d{8}$/.test(n),all=a.entries;
    for(let i=0;i<all.length;i+=5){const last=i+5>=all.length,notes=[];if(last&&a.phones.some(mobile))notes.push('Message à copier : Bonjour, je suis un peu en retard. Merci de votre patience.');if(last&&a.phones.length)notes.push('Si le lien ne s’ouvre pas, copie le numéro ou l’adresse. Aucun appel ni SMS automatique.');
     info({label:'Téléphone',icon:'tel',items:all.slice(i,i+5).map(({display,number:n})=>({value:display,bold:true,actions:n?[{label:'Appeler',uri:'tel:'+n},...(mobile(n)?[{label:'SMS de retard',uri:'sms:'+n,soft:true}]:[])]:[]})),notes})}},
   provider(b){info({label:b.label,icon:'equipe',items:b.values.map(v=>({value:v.value,actions:v.uri?[{label:v.action,uri:v.uri}]:[]}))})},
   professional(b){info({label:b.label,icon:'equipe',items:[{value:b.value,actions:b.uri?[{label:'Appeler',uri:b.uri}]:[]}]})},
   box(b){const [tint,accent,icon]=TONES[b.tone||'plain'],strong=b.tone==='alert'||b.tone==='access',care=b.tone==='care',max=CW-INDENT-PAD,rs=[];
    // Deux informations courtes tiennent côte à côte.
    if(b.tone==='alert'&&b.rows.length===2&&b.rows.every(([l,v])=>l&&!v.includes('\n')&&width(v,13.5,BOLD)<max/2-14)){room(54);cmd+=sheet(M,y-47,CW,47,tint,accent,look.style)+medal(M+20,y-23,icon,accent)+line(M+INDENT+max/2-8,y-38,M+INDENT+max/2-8,y-10,accent,.5);b.rows.forEach(([l,v],i)=>{const x=M+INDENT+i*(max/2+4);cmd+=t(x,y-18,l.toUpperCase(),9.5,accent,BOLD)+t(x,y-34,v,13.5,INK,BOLD)});y-=54;return}
    for(const [label,value] of b.rows){if(label)for(const s of lines(care?label:label.toUpperCase(),care?11.4:9.5,max,BOLD))rs.push({s,size:care?11.4:9.5,color:accent,f:BOLD,step:care?16:14,keep:true});const vs=lines(value,13.5,max,strong?BOLD:TEXT);vs.forEach((s,i)=>rs.push({s,size:13.5,color:INK,f:strong?BOLD:TEXT,step:i===vs.length-1?23:17}))}
    let i=0;while(i<rs.length){let h=13,j=i;while(j<rs.length&&y-h-rs[j].step-(rs[j].keep?17:0)>=FOOT){h+=rs[j].step;j++}if(j===i){flush();continue}h=Math.max(h+(j<rs.length&&rs[j-1].step===17?3:-3),40);if(y-h<FOOT-4){flush();continue}
     cmd+=sheet(M,y-h,CW,h,tint||PAPER,accent,look.style)+medal(M+20,y-20,icon,accent);let yy=y-8;for(;i<j;i++){const r=rs[i];cmd+=t(M+INDENT,yy-r.size,r.s,r.size,r.color,r.f);yy-=r.step}y-=h+7}},
   // Citation posée en bas de page : la photo respire au-dessus.
   wise(){const [q,v]=wise(),size=14.5,ls=lines('« '+q+' »',size,CW-56,VERSE),h=ls.length*18+34;if(y-h-8<FOOT)return;const base=FOOT+10,X=M+10,w=CW-20;
    if(y-base-h>52){const s=['azure','monarque'].includes(look.plant)?'fleur':scene%2?'azure':'monarque';cmd+=s==='fleur'?draw('fleur',W-M-80,base+h-7,66,66*ratio('fleur')):turned(s,W-M-(s==='azure'?56:74),base+h-(s==='azure'?6:2),s==='azure'?42:54,s==='azure'?-8:18)}
    cmd+=veil(4,fill(X,base,w,h,NIGHT,CORNERS[1]))+veil(3,outline(X+3.5,base+3.5,w-7,h-7,GOLD,.6,CORNERS[1].map(r=>Math.max(2,r-3))));let yy=base+h-24;for(const l of ls){cmd+=mid(X,w,yy,l,size,CREAM,VERSE);yy-=18}cmd+=mid(X,w,yy+1,'Dhammapada, v. '+v+' · adaptation libre',9,GOLD);y=base},
   note(b){const ls=lines(b.text,b.small?7.6:10.3,CW-24),step=b.small?9.6:13.4,h=ls.length*step+13;room(h+6);cmd+=veil(4,fill(M,y-h,CW,h,NIGHT,8));let yy=y-(b.small?13:16);for(const l of ls){cmd+=t(M+12,yy,l,b.small?7.6:10.3,b.small?MIST:CREAM);yy-=step}y-=h+6}};
  begin();for(const b of arrange(blocks))kinds[b.type](b);foot();close()}

 // Étage et lieu rejoignent l'adresse ; alertes et allergies ouvrent la fiche.
 function arrange(blocks){const out=[...blocks],i=out.findIndex(b=>b.type==='address'),place=out[i+1];
  if(i>=0&&place?.type==='box'&&place.rows.every(([l])=>l==='Lieu'||l==='Étage')){out.splice(i,2,{...out[i],more:place.rows})}
  const a=out.findIndex(b=>b.tone==='alert');if(a>0)out.unshift(...out.splice(a,1));return out}

 function cover({period,count,days,who}){
  used=new Set();nav=[];anchors=[];const a=ZEN_ASSETS.nature,w=Math.max(W,H*a.width/a.height),h=w*a.height/a.width;
  cmd=`q 0 0 ${W} ${H} re W n\n`+draw('aurore',(W-w)/2,(H-h)/2,w,h)+'Q\n'+draw('voile',0,330,W,-330)+draw('voile',0,240,W,-240);
  const cx=W/2,cy=372,r=98;cmd+=draw('encre',cx-r*1.14,cy-r*1.14,r*2.28,r*2.28);
  cmd+=mid(0,W,cy+34,'CARNET DE RELÈVE',8.5,FOREST,BOLD)+mid(0,W,cy+2,'Passation',30,FOREST,TITLE)+mid(0,W,cy-22,'de tournée',21,FOREST,VERSE)+line(cx-14,cy-38,cx+14,cy-38,FOREST,.8);
  cmd+=draw('fleur',cx+34,cy-r-20,84,84*ratio('fleur'))+turned('azure',cx-r-28,cy+36,48,10);
  let size=16;while(size>11&&width(period,size,BOLD)>CW-20)size-=.5;let y=226;for(const l of lines(period,size,CW-20,BOLD)){cmd+=mid(0,W,y,l,size,CREAM,BOLD);y-=20}
  cmd+=mid(0,W,y-1,`${count} patient${count>1?'s':''} · ${days} jour${days>1?'s':''}`,11.5,MIST);
  const [q,v]=wise();y-=30;for(const l of lines('« '+q+' »',16,CW-40,VERSE)){cmd+=mid(0,W,y,l,16,CREAM,VERSE);y-=18}cmd+=mid(0,W,y+1,'Dhammapada, v. '+v+' · adaptation libre',9,GOLD);
  const bx=66,bw=W-132;nav.push({target:'index',rect:[bx,66,bx+bw,112]});cmd+=fill(bx,66,bw,46,CREAM,CORNERS[0])+outline(bx+3.5,69.5,bw-7,39,GOLD,.8,CORNERS[0])+mid(bx,bw,83.5,'Commencer la tournée  ›',17,FOREST,TITLE);
  const name=typeof who==='string'?text(who).replace(/\s+/g,' ').trim().slice(0,40):'',sign=name?'Belle route, '+name+', et prends soin de toi.':'Belle route, et prends soin de toi.';let ss=18;while(ss>13&&width(sign,ss,SCRIPT)>CW)ss-=.5;const sl=lines(sign,ss,CW,SCRIPT);sl.forEach((l,i)=>cmd+=mid(0,W,(sl.length>1?42:35)-i*17,l,ss,CREAM,SCRIPT));
  close()}

 // Photo d'accès : passe-partout clair, jamais recouverte par le décor.
 function photo({title,caption,back,jpeg:j,object,anchor}){open();const names=lines(title,17,CW,TITLE),head=52+names.length*20+18;
  cmd+=draw('voile',0,H-head-46,W,head+46)+pill(M,H-40,178,28,'‹ Retour à la tournée','index')+pill(W-M-178,H-40,178,28,'‹ Retour à la fiche',back,true);
  let y=H-64;for(const l of names){cmd+=t(M,y,l,17,CREAM,TITLE);y-=20}cmd+=t(M,y+3,caption,11.5,MIST);
  const top=H-head-12,bottom=22,mat=9,s=Math.min((W-2*14-2*mat)/j.width,(top-bottom-2*mat)/j.height);if(s<=0)throw Error('Mise en page photo impossible.');
  const w=j.width*s,h=j.height*s,x=(W-w)/2,yy=bottom+mat+(top-bottom-2*mat-h)*.62;
  if(yy>bottom+70)cmd+=draw('rameau',x-mat-8,yy-mat-62,104,104*ratio('rameau'));if(yy+h+mat+34<H-head)cmd+=turned('monarque',x+w-62,yy+h+mat-4,56,16);
  cmd+=sheet(x-mat,yy-mat,w+2*mat,h+2*mat,'0.992 0.984 0.961',GOLD,2)+`q ${w.toFixed(3)} 0 0 ${h.toFixed(3)} ${x.toFixed(3)} ${yy.toFixed(3)} cm /Im0 Do Q\n`;
  anchors.push({key:anchor,y:H});close(`/Im0 ${object} 0 R`)}

 const credits={type:'note',small:true,text:'Photographies : '+ZEN_AUTHORS.join(', ')+' (Flickr, licence CC BY 2.0, creativecommons.org/licenses/by/2.0), recadrées et retouchées.'};
 return {document,cover,photo,credits};
}
