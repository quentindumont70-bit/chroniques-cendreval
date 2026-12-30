// Single dated phone-readable PDF, constructed on device. No network. Plaintext:
// only send to the verified professional via an appropriate secure channel.
import {checkPassation} from './tournee-passation-scope-v4.js';
import {ZEN_ASSETS} from './tournee-passation-zen-assets.mjs';
const E=new TextEncoder(), enc=s=>E.encode(s), MAX=25*1024*1024;
const W=420,H=595, M=24;
const map={'€':128,'’':146,'‘':145,'“':147,'”':148,'…':133,'–':150,'—':151,'œ':156,'Œ':140,'‹':139,'›':155,'•':149};
function text(s){return String(s??'').replace(/⚠/g,'!').replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu,'').replace(/<br\s*\/?\s*>/gi,'\n').replace(/<[^>]+>/g,'').replace(/\r/g,'').replace(/\t/g,' ').replace(/[\x00-\x08\x0b-\x1f]/g,'');}
function win(s){const out=[];for(const c of text(s)){const x=c.codePointAt(0);if(map[c]!==undefined)out.push(map[c]);else if(x>=32&&x<=255)out.push(x);else for(const v of '[U+'+x.toString(16).toUpperCase()+']')out.push(v.charCodeAt(0))}return '<'+out.map(x=>x.toString(16).padStart(2,'0')).join('')+'>'}
// Largeurs Helvetica / Helvetica-Bold (AFM), codes 32 à 126 : retour à la ligne fidèle.
const HW=[278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
const BW=[278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584];
function measureLegacy(s,size,bold){const table=bold?BW:HW;let n=0;for(const c of s){const x=c.normalize('NFD').codePointAt(0);n+=table[x-32]??(bold?667:600)}return n*size/1000}
function linesLegacy(s,size,max,bold=false,measure=measureLegacy){const result=[];for(const paragraph of text(s).split('\n')){let line='';for(const word of paragraph.split(/ +/)){if(!word)continue;const next=line?line+' '+word:word;if(measure(next,size,bold)<=max){line=next;continue}if(line)result.push(line);line='';for(const c of word){if(measure(line+c,size,bold)>max){result.push(line);line=c}else line+=c}}result.push(line)}return result}
const DAYS=['Dimanche','Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi'],MONTHS=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
function dayName(iso){const d=new Date(iso+'T12:00:00Z');return DAYS[d.getUTCDay()]+' '+(d.getUTCDate()===1?'1er':d.getUTCDate())+' '+MONTHS[d.getUTCMonth()]}
const frDates=s=>String(s).replace(/\b(\d{4})-(\d{2})-(\d{2})\b/g,'$3/$2/$1');
function jpeg(url){const bytes=Uint8Array.from(atob(url.slice(url.indexOf(',')+1)),x=>x.charCodeAt(0));if(bytes[0]!==255||bytes[1]!==216||bytes.at(-2)!==255||bytes.at(-1)!==217)throw Error('JPEG illisible : aucun PDF créé.');let p=2;while(p<bytes.length){if(bytes[p++]!==255)throw Error('JPEG illisible');while(bytes[p]===255)p++;const marker=bytes[p++];if(marker===0xda||marker===0xd9)break;if(p+2>bytes.length)break;const l=bytes[p]*256+bytes[p+1];if(l<2||p+l>bytes.length)break;if([0xc0,0xc1,0xc2].includes(marker)){const height=bytes[p+3]*256+bytes[p+4],width=bytes[p+5]*256+bytes[p+6],components=bytes[p+7];if(width<1||height<1||width*height>16000000||![1,3].includes(components))throw Error('Format photo non pris en charge : aucun PDF créé.');return{bytes,width,height,components}}p+=l}throw Error('Dimensions photo illisibles : aucun PDF créé.')}
const parse=(s,fallback)=>{if(s===undefined)return fallback;try{return JSON.parse(s)}catch{return s}};
function pretty(v){if(v===undefined||v===null)return '';if(Array.isArray(v))return v.map(pretty).filter(Boolean).join('\n');if(typeof v==='object')return Object.entries(v).filter(([k,x])=>!['id','pid','k','done'].includes(k)&&x!==null&&x!==undefined&&x!=='').map(([k,x])=>(keyNames[k]?keyNames[k]+' : ':'')+pretty(x)).join(' · ');return String(v)}
const keyNames={fin:'fin le',deb:'début le',debut:'début le',date:'date',h:'à'};
const labels={a:'Adresse',lieu:'Lieu',etage:'Étage',acces:'Accès',alerte:'Alerte',tel:'Téléphone',telNote:'Contact',all:'Allergies',med:'Médecin',medtel:'Téléphone médecin',atcd:'Antécédents',hab:'Habitudes',pil:'Pilulier',labo:'Laboratoire',nais:'Naissance',exc:'Exception',trt:'Traitements',taches:'Tâches',hosp:'Hospitalisations'};
// Versets du Dhammapada (numéros indiqués), adaptés librement en français.
const SAGESSES=[['Goutte après goutte, la jarre se remplit.',122],['La santé est le plus grand des biens, le contentement la plus grande richesse.',204],['Le roc ne bouge pas sous le vent ; le sage ne vacille ni sous le blâme ni sous la louange.',81],['Le parfum des fleurs ne remonte pas le vent ; celui de la bonté, si.',54],['Mieux vaut un seul mot qui apaise que mille mots vides.',100],['La haine ne s’éteint pas par la haine, mais par la bienveillance.',5],['Le charpentier façonne le bois ; le sage se façonne lui-même.',80],['La plus grande victoire est celle sur soi-même.',103]];
export function makePassationPdf(packet,{now=Date.now(),zen=false}={}){
 const g=checkPassation(packet);if(now>g.exp)throw Error('Passation expirée.');const patients=JSON.parse(g.state.tidel_Pl),objs=[null,null,null],pages=[];let photoCount=0;const photoDigests=[];
 const add=x=>(objs.push(x),objs.length-1),fontOf=name=>add(enc(`<< /Type /Font /Subtype /Type1 /BaseFont /${name} /Encoding /WinAnsiEncoding >>`));
 function stream(bytes,extra=''){return [enc(`<< /Length ${bytes.length} ${extra} >>\nstream\n`),bytes,enc('\nendstream')]}
 const bytes64=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0));
 let decor=null,faces=null;let font,bold;
 if(zen){
  const unicode=Object.entries(ZEN_ASSETS.map),mapRows=[];for(let i=0;i<unicode.length;i+=75){const part=unicode.slice(i,i+75);mapRows.push(part.length+' beginbfchar\n'+part.map(([c,u])=>'<'+Number(c).toString(16).padStart(2,'0')+'> <'+u.toString(16).padStart(4,'0')+'>').join('\n')+'\nendbfchar')}
  const cmap=add(stream(enc('/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /TourneeWinAnsi def\n/CMapType 2 def\n1 begincodespacerange\n<20> <FF>\nendcodespacerange\n'+mapRows.join('\n')+'\nendcmap\nCMapName currentdict /CMap defineresource pop\nend\nend')));
  faces=ZEN_ASSETS.fonts.map(f=>{const file=add(stream(bytes64(f.data),'/Filter /FlateDecode /Length1 '+f.length));const descriptor=add(enc(`<< /Type /FontDescriptor /FontName /${f.name} /Flags ${f.flags} /FontBBox [${f.bbox.join(' ')}] /ItalicAngle ${f.italic} /Ascent ${f.ascent} /Descent ${f.descent} /CapHeight ${f.capHeight} /StemV ${f.stemV} /FontFile2 ${file} 0 R >>`));return add(enc(`<< /Type /Font /Subtype /TrueType /BaseFont /${f.name} /FirstChar 32 /LastChar 255 /Widths [${f.widths.join(' ')}] /Encoding /WinAnsiEncoding /FontDescriptor ${descriptor} 0 R /ToUnicode ${cmap} 0 R >>`))});
  const jpg=(a,extra='')=>add(stream(bytes64(a.data),`/Type /XObject /Subtype /Image /Width ${a.width} /Height ${a.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode ${extra}`));
  const ivy=ZEN_ASSETS.ivy,alpha=add(stream(bytes64(ivy.alpha),`/Type /XObject /Subtype /Image /Width ${ivy.width} /Height ${ivy.height} /ColorSpace /DeviceGray /BitsPerComponent 8 /Filter /FlateDecode`));
  decor={paper:jpg(ZEN_ASSETS.paper),lake:jpg(ZEN_ASSETS.lake),ivy:jpg(ivy,'/SMask '+alpha+' 0 R')};
  [font,bold]=faces;
 }else{font=fontOf('Helvetica');bold=fontOf('Helvetica-Bold')}
 const face=(heavy,kind)=>zen?(kind??(heavy?2:1)):(heavy?2:1);
 function measure(s,size,heavy=false,kind){if(!zen)return measureLegacy(s,size,heavy);const ws=ZEN_ASSETS.fonts[face(heavy,kind)-1].widths;let width=0;const hex=win(s).slice(1,-1);for(let i=0;i<hex.length;i+=2)width+=ws[parseInt(hex.slice(i,i+2),16)-32]??600;return width*size/1000}
 const lines=(s,size,max,heavy=false,kind)=>linesLegacy(s,size,max,heavy,(l,z,b)=>measure(l,z,b,kind));
 const draw=(name,x,y,w,h)=>`q ${w} 0 0 ${h} ${x} ${y} cm /${name} Do Q\n`;
 const destinations=new Map(),links=[];
 function page(commands,image=null,nav=[],anchors=[]){const content=add(stream(enc(rect(0,0,W,H,BG)+(zen?draw('Paper',0,0,W,H):'')+commands)));const resources=zen?`/Font << ${faces.map((id,i)=>'/F'+(i+1)+' '+id+' 0 R').join(' ')} >> /XObject << /Paper ${decor.paper} 0 R /Lake ${decor.lake} 0 R /Ivy ${decor.ivy} 0 R${image?' /Im0 '+image+' 0 R':''} >>`:`/Font << /F1 ${font} 0 R /F2 ${bold} 0 R >>`+(image?` /XObject << /Im0 ${image} 0 R >>`:'');const refs=nav.map(item=>{const ref=add(null);links.push({...item,ref});return ref});const id=add(enc(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << ${resources} >> /Contents ${content} 0 R${refs.length?' /Annots ['+refs.map(x=>x+' 0 R').join(' ')+']':''} >>`));pages.push(id);for(const a of anchors){if(destinations.has(a.key))throw Error('Navigation incohérente. Aucun PDF créé.');destinations.set(a.key,{page:id,y:a.y})}}
 // The decorative theme is isolated. The undecorated PDF retains V413 exactly.
 const[BG,CARD,INK,GREY,VIOLET,NIGHT,SOFT]=zen?['0.969 0.965 0.941','0.992 0.992 0.976','0.125 0.227 0.216','0.275 0.380 0.357','0.302 0.431 0.400','1 1 1','0.910 0.937 0.918']:['0.075 0.063 0.133','0.133 0.114 0.220','0.95 0.94 0.99','0.69 0.66 0.80','0.66 0.56 0.96','0.09 0.07 0.16','0.20 0.16 0.33'];
 let wise=0;const sagesse=()=>SAGESSES[wise++%SAGESSES.length];
 const TONES=zen?{access:['0.961 0.922 0.867','0.506 0.341 0.176'],alert:['0.980 0.914 0.918','0.573 0.224 0.290'],care:[CARD,VIOLET],plain:[CARD,VIOLET]}:{access:['0.215 0.165 0.095','1 0.78 0.34'],alert:['0.255 0.090 0.130','1 0.50 0.52'],care:['0.110 0.165 0.290','0.53 0.76 1'],plain:[CARD,VIOLET]};
 const t=(x,y,s,size,color=INK,heavy=false,kind)=>`BT ${color} rg /F${face(heavy,kind)} ${size} Tf 1 0 0 1 ${x} ${y} Tm ${win(s)} Tj ET\n`;
 const line=(x,y,X,Y,color,weight=.5)=>`${weight} w ${color} RG ${x} ${y} m ${X} ${Y} l S\n`;
 function frame(x,y,w,h,body,accent=VIOLET){return rect(x,y,w,h,body,3)+`0.75 w ${accent} RG ${x+.4} ${y+.4} ${w-.8} ${h-.8} re S\n0.38 w 0.64 0.71 0.65 RG ${x+4} ${y+4} ${w-8} ${h-8} re S\n`+line(x+3,y+h-3,x+18,y+h-3,accent,1.05)+line(x+3,y+h-3,x+3,y+h-18,accent,1.05)+line(x+w-18,y+3,x+w-3,y+3,accent,1.05)+line(x+w-3,y+3,x+w-3,y+18,accent,1.05)}
 const ripple=(x,y)=>line(x,y,x+33,y,'0.64 0.71 0.65',.55)+line(x+4,y+4,x+29,y+4,'0.64 0.71 0.65',.55)+line(x+9,y+8,x+24,y+8,'0.64 0.71 0.65',.55);
 function header(h,ivyAllowed,photo=false){const extra=photo?6:0;return draw('Lake',0,H-h-extra,W,h+extra)+frame(12,H-h+3-extra,W-24,h-7+extra,'0.945 0.957 0.929')+(ivyAllowed?draw('Ivy',W-78,H-h+5,62,Math.min(h-13,48)):'')}
 function rect(x,y,w,h,color,r=0){if(!r)return `${color} rg ${x} ${y} ${w} ${h} re f\n`;r=Math.min(r,h/2,w/2);const k=r*.45,X=x+w,Y=y+h;return `${color} rg ${x+r} ${y} m ${X-r} ${y} l ${X-k} ${y} ${X} ${y+k} ${X} ${y+r} c ${X} ${Y-r} l ${X} ${Y-k} ${X-k} ${Y} ${X-r} ${Y} c ${x+r} ${Y} l ${x+k} ${Y} ${x} ${Y-k} ${x} ${Y-r} c ${x} ${y+r} l ${x} ${y+k} ${x+k} ${y} ${x+r} ${y} c f\n`}
 // Boutons et cartes tactiles : liens internes uniquement, aucune adresse externe ni script.
 function button(nav,x,y,w,h,label,target,{color=NIGHT,fill=VIOLET,size=12}={}){nav.push({target,rect:[x,y,x+w,y+h]});return rect(x,y,w,h,fill,10)+t(x+(w-measure(label,size,true))/2,y+h/2-size*.36,label,size,color,true)}
 function document_(title,blocks,{anchor=null,back=null,subtitle='',prev=null,next=null}={}){let y,cmd,nav,anchors,first=true;const FOOT=back?58:M;
  function begin(){cmd='';nav=[];anchors=[];const head=lines(title+(first?'':' (suite)'),19,W-2*M,true,zen?3:undefined),under=first&&subtitle?lines(subtitle,11,W-2*M):[],top=back?46:14,h=top+head.length*23+under.length*14+8;const ivyAllowed=zen&&head.every(l=>measure(l,19,true,3)<W-2*M-78)&&under.every(l=>measure(l,11,false)<W-2*M-78);cmd+=zen?header(h,ivyAllowed):rect(0,H-h,W,h,CARD)+rect(0,H-h,W,2,VIOLET);if(back)cmd+=button(nav,M,H-40,170,30,'‹ Retour à la tournée',back,{color:INK,fill:SOFT,size:12});let yy=H-top-17;for(const l of head){cmd+=t(M,yy,l,19,INK,true,zen?3:undefined);yy-=23}for(const l of under){cmd+=t(M,yy+5,l,11,GREY);yy-=14}if(anchor&&first)anchors.push({key:anchor,y:H});y=H-h-10;first=false}
  // Barre du bas : passer d'un patient à l'autre dans l'ordre de la tournée.
  const foot=()=>{const w=(W-2*M-16)/3;if(prev)cmd+=button(nav,M,12,w,36,'‹ Précédent',prev,{color:INK,fill:SOFT});if(back)cmd+=button(nav,M+w+8,12,w,36,'Tournée',back);if(next)cmd+=button(nav,M+2*(w+8),12,w,36,'Suivant ›',next,{color:INK,fill:SOFT})};
  const flush=()=>{foot();page(cmd,null,nav,anchors);begin()};
  const room=h=>{if(y-h<FOOT)flush()};
  begin();
  for(const b of blocks){
   if(b.type==='buttons'){const w=(W-2*M-(b.items.length>1?8:0))/2;for(let i=0;i<b.items.length;i+=2){room(38);b.items.slice(i,i+2).forEach((item,j)=>cmd+=button(nav,M+j*(w+8),y-34,b.items.length>1?w:W-2*M,34,item.label,item.target,{size:13}));y-=40}}
   else if(b.type==='day'){room(96);if(b.anchor)anchors.push({key:b.anchor,y:Math.min(H,y+4)});cmd+=t(M,y-18,b.text,17,VIOLET,true)+rect(M,y-25,W-2*M,1.5,SOFT);y-=36}
   else if(b.type==='card'){const names=lines(b.name,15,W-2*M-84,true),subs=b.sub?lines(b.sub,11.5,W-2*M-84):[];if(subs.length>2){subs.length=2;subs[1]=subs[1].replace(/.{0,3}$/,'…')}const h=Math.max(44,14+names.length*18+subs.length*14);room(h+6);cmd+=(zen?frame(M,y-h,W-2*M,h,CARD,'0.61 0.68 0.62')+line(M+72,y-h+10,M+72,y-10,'0.54 0.65 0.60',.65):rect(M,y-h,W-2*M,h,CARD,12))+t(M+14,y-21,b.time,15,VIOLET,true);nav.push({target:b.target,rect:[M,y-h,W-M,y]});let yy=y-21;for(const l of names){cmd+=t(M+80,yy,l,15,INK,true);yy-=18}for(const l of subs){cmd+=t(M+80,yy+2,l,11.5,GREY);yy-=14}y-=h+6}
   else if(b.type==='box'){const[fill,accent]=TONES[b.tone||'plain'],rows=[];for(const [label,value] of b.rows){if(label)rows.push({s:label.toUpperCase(),size:9.5,color:accent,heavy:true,step:14,keep:true});const vs=lines(value,13.5,W-2*M-24,b.tone==='access'||b.tone==='alert');vs.forEach((s,i)=>rows.push({s,size:13.5,color:INK,heavy:b.tone==='access'||b.tone==='alert',step:i===vs.length-1?23:17}))}
    let i=0;while(i<rows.length){let h=10,j=i;while(j<rows.length&&y-h-rows[j].step-(rows[j].keep?17:0)>=FOOT){h+=rows[j].step;j++}if(j===i){flush();continue}cmd+=(zen?frame(M,y-h,W-2*M,h,fill,accent):rect(M,y-h,W-2*M,h,fill,12))+rect(M+5,y-h+9,3,h-18,accent);let yy=y-5;for(;i<j;i++){const r=rows[i];cmd+=t(M+14,yy-r.size,r.s,r.size,r.color,r.heavy);yy-=r.step}y-=h+8}}
   else if(b.type==='wise'){const[q,v]=sagesse(),ls=lines('« '+q+' »',12.3,W-2*M-60,false,4),h=ls.length*15+34;if(y-h-8>=FOOT){let yy=y-22;cmd+=ripple((W-33)/2,y-9);for(const l of ls){cmd+=t((W-measure(l,12.3,false,4))/2,yy,l,12.3,GREY,false,4);yy-=15}const ref='Dhammapada, v. '+v+' · adaptation libre';cmd+=t((W-measure(ref,9))/2,yy-1,ref,9,VIOLET);y-=h}}
   else{for(const l of lines(b.text,10.5,W-2*M)){room(14);cmd+=t(M,y-11,l,10.5,GREY);y-=14}y-=6}
  }foot();page(cmd,null,nav,anchors)
 }
 const count=Object.values(g.photos).reduce((n,a)=>n+a.length,0);
 const byId=new Map(patients.map(p=>[p.id,p]));
 const hours=(d,p)=>parse(g.state['tidel_hx_'+d],{})?.[p.id]||p.h||'?';
 const care=(d,p)=>pretty(p.sj?.[d]||p.soins);
 const period=g.days.length>1?`Du ${dayName(g.days[0]).toLowerCase()} au ${dayName(g.days.at(-1)).toLowerCase()} ${g.days.at(-1).slice(0,4)}`:`${dayName(g.days[0])} ${g.days[0].slice(0,4)}`;
 const index=[];
 if(g.days.length>1)index.push({type:'buttons',items:g.days.map(d=>({label:dayName(d),target:'day:'+d}))});
 for(const d of g.days){index.push({type:'day',text:dayName(d),anchor:'day:'+d});if(!g.on[d].length)index.push({type:'note',text:'Aucun passage prévu.'});for(const id of g.on[d]){const p=byId.get(id);index.push({type:'card',time:hours(d,p),name:p.n,sub:care(d,p).replace(/\n/g,' · '),target:'patient:'+id})}}
 index.push({type:'note',text:`${patients.length} fiche(s), ${count} photo(s) d’accès vérifiée(s). Document confidentiel réservé au professionnel autorisé. À supprimer à la fin du remplacement. Cette copie PDF n’est pas synchronisée ni révocable.`});
 if(zen){index.push({type:'wise'});
  // Premium stationery cover: lake, editorial title, paper, botanical accent, personal note.
  const nav=[],mid=W/2;let cmd='';const center=(s,y,size,color=INK,heavy=false,kind)=>t((W-measure(s,size,heavy,kind))/2,y,s,size,color,heavy,kind);
  cmd+=draw('Lake',0,282,W,220)+ripple((W-33)/2,570)+center('TOURNÉE',552,9.5,VIOLET,true)+center('Passation de tournée',524,27,INK,false,3)+line(25,510,W-25,510,'0.54 0.61 0.51',.55)+draw('Ivy',352,528,52,40);
  let y=246;for(const l of lines(period,17,W-2*M,true)){cmd+=center(l,y,17,INK,true);y-=20}cmd+=center(`${patients.length} patient${patients.length>1?'s':''} · ${g.days.length} jour${g.days.length>1?'s':''}`,y-2,12,GREY);
  cmd+=line(116,y-20,304,y-20,'0.83 0.87 0.85',.7)+ripple((W-33)/2,y-29);
  const[q,v]=sagesse();y-=49;for(const l of lines('« '+q+' »',13.2,W-90,false,4)){cmd+=center(l,y,13.2,GREY,false,4);y-=16}cmd+=center('Dhammapada, v. '+v+' · adaptation libre',y-1,9,VIOLET);
  cmd+=button(nav,79,86,262,46,'Commencer la tournée ›','index',{size:14});
  const rawWho=parse(g.state.tidel_who,'');const name=typeof rawWho==='string'?text(rawWho).replace(/\s+/g,' ').trim().slice(0,40):'';const sign=name?'Belle route, '+name+', et prends soin de toi.':'Belle route, et prends soin de toi.';const signLines=lines(sign,17,W-2*M,false,5);for(let i=0;i<signLines.length;i++)cmd+=center(signLines[i],57-i*18,17,VIOLET,false,5);
  page(cmd,null,nav,[])
 }
 document_('Passation de tournée',index,{anchor:'index',subtitle:period+' · touche un patient pour ouvrir sa fiche'});
 const order=[...new Set([...g.days.flatMap(d=>g.on[d]),...patients.map(p=>p.id)])].filter(id=>byId.has(id));
 for(const [n,id] of order.entries()){const p=byId.get(id),blocks=[],photos=g.photos[p.id]||[],used=new Set();
  const val=k=>{used.add(k);return p[k]?frDates(pretty(p[k])):''};
  const box=(tone,rows)=>{rows=rows.filter(r=>r[1]);if(rows.length)blocks.push({type:'box',tone,rows})};
  if(photos.length)blocks.push({type:'buttons',items:photos.map((_,idx)=>({label:`Voir la photo ${idx+1}/${photos.length}`,target:'photo:'+p.id+':'+idx}))});
  box('access',[['Adresse',val('a')],['Lieu',val('lieu')],['Étage',val('etage')],['Accès',val('acces')]]);
  box('alert',[['Alerte',val('alerte')],['Allergies',val('all')],['Exception',val('exc')]]);
  // Soins identiques sur plusieurs jours : écrits une seule fois, avec les horaires de chacun.
  const byCare=new Map();for(const d of g.days.filter(d=>g.on[d].includes(p.id))){const c=care(d,p);if(!byCare.has(c))byCare.set(c,[]);byCare.get(c).push(dayName(d)+' à '+hours(d,p))}
  box('care',[...byCare].map(([c,when])=>[when.join(', '),c||'Soins à vérifier']));
  const notes=[];for(const [prefix,l] of [['pn_','Notes'],['rdv_','Rendez-vous']]){const v=parse(g.state['tidel_'+prefix+p.id],null);if(v&&pretty(v))notes.push([l,frDates(pretty(v))])}
  for(const o of parse(g.state.tidel_ordos,[]).filter(o=>o.pid===p.id))if(pretty(o))notes.push(['Ordonnance',frDates(pretty(o))]);
  box('plain',notes);
  box('plain',[['Traitements',val('trt')],['Pilulier',val('pil')],['À faire',val('taches')],['Habitudes',val('hab')]]);
  box('plain',[['Téléphone',val('tel')],['Contact',val('telNote')],['Médecin',val('med')],['Téléphone médecin',val('medtel')]]);
  const rest=Object.entries(labels).filter(([k])=>!used.has(k)&&k!=='nais'&&p[k]).map(([k,l])=>[l,frDates(pretty(p[k]))]);
  box('plain',rest);
  if(zen)blocks.push({type:'wise'});
  const born=p.nais||parse(g.state['tidel_nais_'+p.id],null);
  document_(p.n,blocks,{anchor:'patient:'+p.id,back:'index',prev:n?'patient:'+order[n-1]:null,next:n<order.length-1?'patient:'+order[n+1]:null,subtitle:born?'Naissance : '+frDates(pretty(born)):''});
  for(const [idx,u] of photos.entries()){const j=jpeg(u),im=add(stream(j.bytes,`/Type /XObject /Subtype /Image /Width ${j.width} /Height ${j.height} /ColorSpace /${j.components===1?'DeviceGray':'DeviceRGB'} /BitsPerComponent 8 /Filter /DCTDecode`));const nav=[],names=lines(p.n,15,W-2*M,true),head=62+names.length*18;let cmd=(zen?header(head,false,true):rect(0,H-head,W,head,CARD))+button(nav,M,H-40,182,30,'‹ Retour à la tournée','index',{color:INK,fill:SOFT})+button(nav,W-M-170,H-40,170,30,'‹ Retour à la fiche','patient:'+p.id);let y=H-60;for(const l of names){cmd+=t(M,y,l,15,INK,true);y-=18}cmd+=t(M,y+3,`Photo d’accès ${idx+1}/${photos.length}`,11,GREY);const top=H-head-8,scale=Math.min((W-16)/j.width,(top-8)/j.height);if(scale<=0)throw Error('Mise en page photo impossible.');const w=j.width*scale,h=j.height*scale;cmd+=`q ${w.toFixed(3)} 0 0 ${h.toFixed(3)} ${((W-w)/2).toFixed(3)} ${(top-h).toFixed(3)} cm /Im0 Do Q\n`;page(cmd,im,nav,[{key:'photo:'+p.id+':'+idx,y:H}]);photoCount++;photoDigests.push({id:p.id,bytes:j.bytes})}
 }
 for(const link of links){const dest=destinations.get(link.target);if(!dest)throw Error('Lien interne non résolu. Aucun PDF créé.');objs[link.ref]=enc(`<< /Type /Annot /Subtype /Link /Rect [${link.rect.join(' ')}] /Border [0 0 0] /H /I /Dest [${dest.page} 0 R /XYZ null ${dest.y} null] >>`)}
 if(photoCount!==count)throw Error('Contrôle photo incomplet. Aucun PDF créé.');objs[1]=enc('<< /Type /Catalog /Pages 2 0 R >>');objs[2]=enc(`<< /Type /Pages /Count ${pages.length} /Kids [${pages.map(x=>x+' 0 R').join(' ')}] >>`);let size=0;const chunks=[],offsets=[0];function push(b){size+=b.length;if(size>MAX)throw Error('Document trop volumineux (25 Mo) ; aucune photo retirée.');chunks.push(b)}push(enc('%PDF-1.4\n'));for(let i=1;i<objs.length;i++){offsets.push(size);push(enc(`${i} 0 obj\n`));for(const b of Array.isArray(objs[i])?objs[i]:[objs[i]])push(b);push(enc('\nendobj\n'))}const xref=size;push(enc(`xref\n0 ${objs.length}\n0000000000 65535 f \n${offsets.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')}trailer\n<< /Size ${objs.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`));const bytes=new Uint8Array(size);let offset=0;for(const b of chunks){bytes.set(b,offset);offset+=b.length}return{bytes,filename:`tournee-${g.days[0]}-${g.days.at(-1)}.pdf`,patients:patients.length,photos:photoCount,pages:pages.length,photoDigests};
}
