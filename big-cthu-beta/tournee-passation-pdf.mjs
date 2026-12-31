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
// Explicit actions only. The content is already scoped by checkPassation.
// French national and canonical international phone syntax; never extract a
// number from notes, access codes or the doctor's contact field.
function normalizedPhone(value){
 if(typeof value!=='string'||!/^\+?[0-9 .()\u00a0\u202f-]{8,26}$/.test(value.trim()))return null;
 let n=value.trim().replace(/[ .()\u00a0\u202f-]/g,'');
 if(n.startsWith('00'))n='+'+n.slice(2);
 if(/^0[1-9]\d{8}$/.test(n))n='+33'+n.slice(1);
 if(!/^\+[1-9]\d{7,14}$/.test(n)||n.startsWith('+33')&&!/^\+33[1-9]\d{8}$/.test(n))return null;
 return n;
}
function contactActions(p){
 const entries=[],seen=new Set();
 for(const raw of Array.isArray(p.tel)?p.tel:[]){const display=text(raw).trim();if(!display)continue;const number=normalizedPhone(display),key=number||display;if(seen.has(key))continue;seen.add(key);entries.push({display,number})}
 const a=typeof p.a==='string'?text(p.a).replace(/\s+/g,' ').trim():'';
 const address=a.length>=5&&/[\p{L}]/u.test(a)&&!/^[-?]+$/.test(a)&&!/^https?:|^www\./i.test(a)?a:'';
 return {entries,phones:entries.map(x=>x.number).filter(Boolean),address};
}
const nextIso=d=>new Date(Date.parse(d+'T00:00:00Z')+86400000).toISOString().slice(0,10);
function shortDate(iso){const d=new Date(iso+'T12:00:00Z');return (d.getUTCDate()===1?'1er':d.getUTCDate())+' '+MONTHS[d.getUTCMonth()];}
function careIntervals(days,p,care,hours){
 const runs=[];for(const d of days){const c=care(d,p),h=String(hours(d,p)),last=runs.at(-1);
  if(last&&last.c===c&&last.h===h&&nextIso(last.end)===d)last.end=d;
  else runs.push({start:d,end:d,c,h});}
 return runs.map(({start,end,c,h})=>{
  const label=start===end?dayName(start):'Tous les jours du '+(start.slice(0,7)===end.slice(0,7)?(start.endsWith('-01')?'1er':Number(start.slice(8)).toString()):shortDate(start)+(start.slice(0,4)!==end.slice(0,4)?' '+start.slice(0,4):''))+' au '+shortDate(end)+(start.slice(0,4)!==end.slice(0,4)?' '+end.slice(0,4):'');
  return [label+' · '+h,c||'Soins à vérifier'];
 });
}
const frDates=s=>String(s).replace(/\b(\d{4})-(\d{2})-(\d{2})\b/g,'$3/$2/$1');
function jpeg(url){const bytes=Uint8Array.from(atob(url.slice(url.indexOf(',')+1)),x=>x.charCodeAt(0));if(bytes[0]!==255||bytes[1]!==216||bytes.at(-2)!==255||bytes.at(-1)!==217)throw Error('JPEG illisible : aucun PDF créé.');let p=2;while(p<bytes.length){if(bytes[p++]!==255)throw Error('JPEG illisible');while(bytes[p]===255)p++;const marker=bytes[p++];if(marker===0xda||marker===0xd9)break;if(p+2>bytes.length)break;const l=bytes[p]*256+bytes[p+1];if(l<2||p+l>bytes.length)break;if([0xc0,0xc1,0xc2].includes(marker)){const height=bytes[p+3]*256+bytes[p+4],width=bytes[p+5]*256+bytes[p+6],components=bytes[p+7];if(width<1||height<1||width*height>16000000||![1,3].includes(components))throw Error('Format photo non pris en charge : aucun PDF créé.');return{bytes,width,height,components}}p+=l}throw Error('Dimensions photo illisibles : aucun PDF créé.')}
const parse=(s,fallback)=>{if(s===undefined)return fallback;try{return JSON.parse(s)}catch{return s}};
function pretty(v){if(v===undefined||v===null)return '';if(Array.isArray(v))return v.map(pretty).filter(Boolean).join('\n');if(typeof v==='object')return Object.entries(v).filter(([k,x])=>!['id','pid','k','done'].includes(k)&&x!==null&&x!==undefined&&x!=='').map(([k,x])=>(keyNames[k]?keyNames[k]+' : ':'')+pretty(x)).join(' · ');return String(v)}
const keyNames={fin:'fin le',deb:'début le',debut:'début le',date:'date',h:'à'};
const labels={a:'Adresse',lieu:'Lieu',etage:'Étage',acces:'Accès',alerte:'Alerte',tel:'Téléphone',telNote:'Contact',all:'Allergies',med:'Médecin',medtel:'Téléphone médecin',atcd:'Antécédents',hab:'Habitudes',pil:'Pilulier',labo:'Laboratoire',nais:'Naissance',exc:'Exception',trt:'Traitements',taches:'Tâches',hosp:'Hospitalisations'};
// Versets du Dhammapada (numéros indiqués), adaptés librement en français.
const SAGESSES=[['Goutte après goutte, la jarre se remplit.',122],['La santé est le plus grand des biens, le contentement la plus grande richesse.',204],['Le roc ne bouge pas sous le vent ; le sage ne vacille ni sous le blâme ni sous la louange.',81],['Le parfum des fleurs ne remonte pas le vent ; celui de la bonté, si.',54],['Mieux vaut un seul mot qui apaise que mille mots vides.',100],['La haine ne s’éteint pas par la haine, mais par la bienveillance.',5],['Le charpentier façonne le bois ; le sage se façonne lui-même.',80],['La plus grande victoire est celle sur soi-même.',103]];
// Separate PDF-only option. Look up only the current, already scoped patient.
function providerBlocks(equipeParId,id){
 if(!equipeParId||!Object.hasOwn(equipeParId,id))return [];
 const rows=equipeParId[id],types={specialiste:'Spécialiste',hopital:'Hôpital / service',autre:'Intervenant'};
 if(!Array.isArray(rows))throw Error('Équipe de soins invalide.');
 const out=[];
 for(const row of rows){
  if(!row||!Object.hasOwn(types,row.type)||![row.nom,row.role,row.tel,row.email].every(v=>typeof v==='string'))throw Error('Contact professionnel invalide.');
  const name=[row.nom,row.role].map(v=>text(v).trim()).filter(Boolean).join(' · ');
  const tel=row.tel.trim(),email=row.email.trim();
  if(!name&&!tel&&!email)continue;
  const values=[];
  if(name)values.push({value:name});
  if(tel){
   const n=normalizedPhone(tel);
   values.push({value:tel,uri:n?'tel:'+n:null,action:'Appeler'});
  }
  if(email){
   const ok=email.length<=254&&!email.includes('..')&&/^[a-z0-9_+-]+(?:\.[a-z0-9_+-]+)*@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,63}$/i.test(email);
   values.push({value:email,uri:ok?'mailto:'+email:null,action:'Écrire'});
  }
  out.push({type:'provider',label:'Équipe de soins · '+types[row.type],values});
 }
 return out;
}
export function makePassationPdf(packet,{now=Date.now(),zen=false,equipeParId}={}){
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
  decor={nature:jpg(ZEN_ASSETS.nature)};
  [font,bold]=faces;
 }else{font=fontOf('Helvetica');bold=fontOf('Helvetica-Bold')}
 const face=(heavy,kind)=>zen?(kind??(heavy?2:1)):(heavy?2:1);
 function measure(s,size,heavy=false,kind){if(!zen)return measureLegacy(s,size,heavy);const ws=ZEN_ASSETS.fonts[face(heavy,kind)-1].widths;let width=0;const hex=win(s).slice(1,-1);for(let i=0;i<hex.length;i+=2)width+=ws[parseInt(hex.slice(i,i+2),16)-32]??600;return width*size/1000}
 const lines=(s,size,max,heavy=false,kind)=>linesLegacy(s,size,max,heavy,(l,z,b)=>measure(l,z,b,kind));
 const draw=(name,x,y,w,h)=>`q ${w} 0 0 ${h} ${x} ${y} cm /${name} Do Q\n`;
 const destinations=new Map(),links=[];
 function page(commands,image=null,nav=[],anchors=[],design={}){const content=add(stream(enc(rect(0,0,W,H,BG)+(zen?natureBackdrop()+(design.cover?'':paperSurface(design.airy,design.patientTone)): '')+commands)));const resources=zen?`/Font << ${faces.map((id,i)=>'/F'+(i+1)+' '+id+' 0 R').join(' ')} >> /XObject << /Nature ${decor.nature} 0 R${image?' /Im0 '+image+' 0 R':''} >>`:`/Font << /F1 ${font} 0 R /F2 ${bold} 0 R >>`+(image?` /XObject << /Im0 ${image} 0 R >>`:'');const refs=nav.map(item=>{const ref=add(null);links.push({...item,ref});return ref});const id=add(enc(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << ${resources} >> /Contents ${content} 0 R${refs.length?' /Annots ['+refs.map(x=>x+' 0 R').join(' ')+']':''} >>`));pages.push(id);for(const a of anchors){if(destinations.has(a.key))throw Error('Navigation incohérente. Aucun PDF créé.');destinations.set(a.key,{page:id,y:a.y})}}
 // The decorative theme is isolated. The undecorated PDF also gains care intervals and explicit actions.
 const[BG,CARD,INK,GREY,VIOLET,NIGHT,SOFT]=zen?['0.973 0.961 0.925','0.992 0.980 0.949','0.137 0.224 0.184','0.325 0.412 0.361','0.302 0.443 0.373','1 1 1','0.906 0.933 0.898']:['0.075 0.063 0.133','0.133 0.114 0.220','0.95 0.94 0.99','0.69 0.66 0.80','0.66 0.56 0.96','0.09 0.07 0.16','0.20 0.16 0.33'];
 const patientPaper=tone=>zen&&tone===1?'0.925 0.949 0.921':BG;
 const FOREST='0.086 0.239 0.192',CREAM='1 0.992 0.961',PALE='0.906 0.933 0.886',LINE='0.663 0.737 0.663';
 let wise=0;const sagesse=()=>SAGESSES[wise++%SAGESSES.length];
 const TONES=zen?{access:['0.961 0.941 0.882','0.451 0.341 0.133'],alert:['1 0.976 0.949','0.553 0.227 0.255'],care:[PALE,VIOLET],plain:[CARD,VIOLET]}:{access:['0.215 0.165 0.095','1 0.78 0.34'],alert:['0.255 0.090 0.130','1 0.50 0.52'],care:['0.110 0.165 0.290','0.53 0.76 1'],plain:[CARD,VIOLET]};
 const t=(x,y,s,size,color=INK,heavy=false,kind)=>`BT ${color} rg /F${face(heavy,kind)} ${size} Tf 1 0 0 1 ${x} ${y} Tm ${win(s)} Tj ET\n`;
 const line=(x,y,X,Y,color,weight=.5)=>`${weight} w ${color} RG ${x} ${y} m ${X} ${Y} l S\n`;
 // The original photorealistic lake fills the sheet, while opaque warm paper
 // protects the clinical text. Only the decorative image flows outside it.
 function natureBackdrop(){const a=ZEN_ASSETS.nature,w=Math.max(W,H*a.width/a.height),h=w*a.height/a.width;return `q 0 0 ${W} ${H} re W n\n`+draw('Nature',(W-w)/2,(H-h)/2,w,h)+'Q\n'}
 function paperSurface(airy=false,patientTone=0){const top=airy?H-84:H-5;return `${patientPaper(patientTone)} rg 14 32 m 16 14 34 8 53 8 c ${W-47} 8 l ${W-22} 8 ${W-14} 24 ${W-14} 47 c ${W-14} ${top} l ${W-16} ${top-14} ${W-49} ${top-15} ${W-73} ${top-11} c 280 ${top+3} 150 ${top-8} 65 ${top-5} c 31 ${top-3} 14 ${top-13} 14 ${top-33} c h f\n`}
 // Shoreline-inspired continuous outlines, different per block, no double frame or artificial corner marks.
 function frame(x,y,w,h,body,accent=VIOLET,kind='access'){const X=x+w,Y=y+h,r=Math.min(14,h/4),l=Math.min(30,w/8);let path;
  if(kind==='care')path=`${x+l} ${y} m ${x+8} ${y} ${x+1} ${y+9} ${x} ${y+r} c ${x} ${Y-r} l ${x} ${Y-5} ${x+6} ${Y} ${x+r} ${Y} c ${x+l} ${Y+1} ${X-40} ${Y} ${X-l} ${Y} c ${X-7} ${Y} ${X} ${Y-11} ${X} ${Y-r} c ${X} ${y+r} l ${X} ${y+4} ${X-20} ${y} ${X-l} ${y} c h`;
  else if(kind==='plain')path=`${x+r} ${y} m ${x+3} ${y} ${x} ${y+4} ${x} ${y+r} c ${x} ${Y-r} l ${x} ${Y-5} ${x+11} ${Y} ${x+l} ${Y} c ${X-50} ${Y} l ${X-18} ${Y} ${X-3} ${Y-11} ${X} ${Y-r} c ${X} ${y+r} l ${X} ${y+4} ${X-7} ${y} ${X-20} ${y} c h`;
  else path=`${x+r} ${y} m ${X-r} ${y} l ${X-4} ${y} ${X} ${y+4} ${X} ${y+r} c ${X} ${Y-r} l ${X} ${Y-4} ${X-4} ${Y} ${X-r} ${Y} c ${x+l} ${Y} l ${x+10} ${Y} ${x} ${Y-5} ${x} ${Y-r} c ${x} ${y+r} l ${x} ${y+6} ${x+6} ${y} ${x+r} ${y} c h`;
  return `0.9 w ${accent} RG ${body} rg ${path} B\n`}
 function header(h,patientTone=0){return rect(12,H-h+3,W-24,h-7,patientPaper(patientTone),8)}
 function badge(label){return rect(0,H-44,222,25,FOREST)+t(27,H-35,label,9,CREAM,true)}
 function textLink(nav,x,y,w,h,label,target,align='center'){nav.push({target,rect:[x,y,x+w,y+h]});const sz=12,width=measure(label,sz,true),xx=align==='left'?x+1:align==='right'?x+w-width-1:x+(w-width)/2,yy=y+h/2-4;return t(xx,yy,label,sz,VIOLET,true)+line(xx,yy-3,xx+width,yy-3,LINE,.55)}
 function rect(x,y,w,h,color,r=0){if(!r)return `${color} rg ${x} ${y} ${w} ${h} re f\n`;r=Math.min(r,h/2,w/2);const k=r*.45,X=x+w,Y=y+h;return `${color} rg ${x+r} ${y} m ${X-r} ${y} l ${X-k} ${y} ${X} ${y+k} ${X} ${y+r} c ${X} ${Y-r} l ${X} ${Y-k} ${X-k} ${Y} ${X-r} ${Y} c ${x+r} ${Y} l ${x+k} ${Y} ${x} ${Y-k} ${x} ${Y-r} c ${x} ${y+r} l ${x} ${y+k} ${x+k} ${y} ${x+r} ${y} c f\n`}
 // Navigation interne et actions URI explicites, aucun script ni appel automatique.
 function button(nav,x,y,w,h,label,target,{color=NIGHT,fill=VIOLET,size=12}={}){nav.push({target,rect:[x,y,x+w,y+h]});return rect(x,y,w,h,fill,zen?4:10)+t(zen&&label.startsWith('Voir la photo')?x+14:x+(w-measure(label,size,true))/2,y+h/2-size*.36,label,size,color,true)+(zen&&label.startsWith('Voir la photo')?t(x+w-17,y+h/2-5,'›',18,color,false,3):'')}
 function document_(title,blocks,{anchor=null,back=null,subtitle='',prev=null,next=null,patientTone=0}={}){let y,cmd,nav,anchors,first=true,cardIndex=0;const FOOT=back?58:M;
  // Spacious magazine header for concise day sheets; dense/multi-day packets use
  // the existing geometry to preserve all destinations, long text and page breaks.
  const complexity=blocks.reduce((n,b)=>n+(b.type==='calendar'?Math.ceil(b.items.length/7)*60:b.type==='address'?70:b.type==='contact'?36+b.actions.entries.length*54+42:b.type==='professional'?54:b.type==='buttons'?Math.ceil(b.items.length/2)*40:b.type==='day'?36:b.type==='card'?64:b.type==='box'?b.rows.reduce((v,r)=>v+37+Math.max(0,lines(r[1],13.5,W-2*M-24).length-1)*17,10):b.type==='wise'?34:lines(b.text,10.5,W-2*M).length*14+6),0);
  const airy=zen&&g.days.length===1&&complexity<390&&measure(title,24,false,3)<W-2*M;
  function begin(){cmd='';nav=[];anchors=[];const titleSize=zen&&back?28:airy?24:19,head=lines(title+(first?'':' (suite)'),titleSize,W-2*M,true,zen?3:undefined),under=first&&subtitle?lines(subtitle,11,W-2*M):[],top=airy?(back?118:100):(back?54:14),step=zen&&back?32:airy?28:23,h=top+head.length*step+under.length*14+8;
   if(zen){if(airy)cmd+=badge(back?'TOURNÉE / FICHE':'TOURNÉE / SOMMAIRE');else cmd+=header(h,patientTone)}else cmd+=rect(0,H-h,W,h,CARD)+rect(0,H-h,W,2,VIOLET);
   if(back)cmd+=zen?textLink(nav,M,airy?H-115:H-40,170,30,'‹ Retour à la tournée',back,'left'):button(nav,M,H-40,170,30,'‹ Retour à la tournée',back,{color:INK,fill:SOFT,size:12});
   let yy=H-top-17;for(const l of head){cmd+=t(M,yy,l,titleSize,INK,true,zen?3:undefined);yy-=step}for(const l of under){cmd+=t(M,yy+5,l,11,GREY);yy-=14}if(anchor&&first)anchors.push({key:anchor,y:H});y=H-h-10;first=false}
  const foot=()=>{const w=(W-2*M-16)/3;if(prev)cmd+=zen?textLink(nav,M,12,w,36,'‹ Précédent',prev,'left'):button(nav,M,12,w,36,'‹ Précédent',prev,{color:INK,fill:SOFT});if(back)cmd+=zen?textLink(nav,M+w+8,12,w,36,'Tournée',back):button(nav,M+w+8,12,w,36,'Tournée',back);if(next)cmd+=zen?textLink(nav,M+2*(w+8),12,w,36,'Suivant ›',next,'right'):button(nav,M+2*(w+8),12,w,36,'Suivant ›',next,{color:INK,fill:SOFT})};
  const flush=()=>{foot();page(cmd,null,nav,anchors,{airy,patientTone});begin()};
  const room=h=>{if(y-h<FOOT)flush()};
  begin();
  for(const b of blocks){
   if(b.type==='calendar'&&zen){
    const gap=5,w=(W-2*M-6*gap)/7;
    for(let i=0;i<b.items.length;i+=7){room(62);const row=b.items.slice(i,i+7);
     row.forEach((item,j)=>{const d=new Date(item.date+'T12:00:00Z'),x=M+j*(w+gap),cx=x+w/2,weekday=DAYS[d.getUTCDay()].slice(0,3),date=String(d.getUTCDate()),month=MONTHS[d.getUTCMonth()].slice(0,3)+'.';
      nav.push({target:item.target,rect:[x,y-52,x+w,y]});
      cmd+=rect(x,y-52,w,52,CARD,3)+line(x+4,y-51,x+w-4,y-51,LINE,1)+t(cx-measure(weekday,9,true)/2,y-13,weekday,9,VIOLET,true)+t(cx-measure(date,21,false,3)/2,y-33,date,21,FOREST,false,3)+t(cx-measure(month,8.5)/2,y-44,month,8.5,GREY);});
     y-=60;
    }
   }else if(b.type==='address'){
    const gps=b.gps?'https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(b.gps):'',w=W-2*M,buttonW=105,rows=lines(b.address,13.5,w-(gps?buttonW+33:28)),h=Math.max(54,34+rows.length*17);room(h+7);
    cmd+=(zen?rect(M,y-h,w,h,CARD,3)+line(M,y,W-M,y,LINE,.75)+line(M,y-h,W-M,y-h,LINE,.45):rect(M,y-h,w,h,CARD,8))+t(M+14,y-14,'ADRESSE',9.5,VIOLET,true);
    for(let i=0;i<rows.length;i++)cmd+=t(M+14,y-32-i*17,rows[i],13.5,INK);
    if(gps){const x=W-M-buttonW-8,by=y-h/2-14;nav.push({uri:gps,rect:[x,by,x+buttonW,by+28]});cmd+=rect(x,by,buttonW,28,zen?PALE:SOFT,3)+t(x+(buttonW-measure('Itinéraire GPS',10.4,true))/2,by+10,'Itinéraire GPS',10.4,zen?FOREST:INK,true)}
    y-=h+7;
    if(gps&&!b.hasPhones){for(const l of lines('Si le lien ne s’ouvre pas, copie l’adresse.',9.5,W-2*M)){room(13);cmd+=t(M,y-10,l,9.5,GREY);y-=13}}
   }else if(b.type==='contact'){
    const a=b.actions, link=(x,w,label,uri)=>{nav.push({uri,rect:[x,y-28,x+w,y]});const sz=10.4;return rect(x,y-28,w,28,zen?CARD:SOFT,3)+t(x+(w-measure(label,sz,true))/2,y-17,label,sz,zen?FOREST:INK,true)+line(x+7,y-27,x+w-7,y-27,zen?LINE:VIOLET,.8)};
    const mobile=n=>/^\+33[67]\d{8}$/.test(n);
    for(const entry of a.entries){const n=entry.number,ds=lines(entry.display,11,W-2*M,true);room((n?54:24)+Math.max(0,ds.length-1)*15);for(const l of ds){cmd+=t(M,y-10,l,11,INK,true);y-=15}y-=1;if(!n){y-=5;continue}
     const sms=mobile(n),buttons=[['Appeler','tel:'+n],...(sms?[['SMS de retard','sms:'+n]]:[])],w=(W-2*M-(buttons.length-1)*8)/buttons.length;
     buttons.forEach(([label,uri],i)=>cmd+=link(M+i*(w+8),w,label,uri));y-=34;
    }
    if(a.phones.some(mobile)){for(const l of lines('Message à copier : Bonjour, je suis un peu en retard. Merci de votre patience.',10.5,W-2*M)){room(14);cmd+=t(M,y-11,l,10.5,GREY);y-=14}}
    if(a.phones.length){for(const l of lines('Si le lien ne s’ouvre pas, copie le numéro ou l’adresse. Aucun appel ni SMS automatique.',9.5,W-2*M)){room(13);cmd+=t(M,y-10,l,9.5,GREY);y-=13}}y-=6;
   }else if(b.type==='provider'){
    const items=b.values.map(item=>({...item,rows:lines(item.value,12.5,W-2*M-(item.uri?134:28))}));
    const height=24+items.reduce((sum,item)=>sum+Math.max(item.uri?34:21,16*item.rows.length+5),0);
    room(height+6);
    if(y-height<FOOT)throw Error('Coordonnées trop longues pour une fiche PDF. Vérifie les champs de l’équipe de soins.');
    cmd+=rect(M,y-height,W-2*M,height,CARD,3)+line(M,y,W-M,y,zen?LINE:VIOLET,.55)+t(M+14,y-14,b.label,9.5,VIOLET,true);
    y-=20;
    for(const item of items){
     const h=Math.max(item.uri?34:21,16*item.rows.length+5);
     item.rows.forEach((v,i)=>cmd+=t(M+14,y-h/2+8*(item.rows.length-1)-4-i*16,v,12.5,INK));
     if(item.uri){
      const x=W-M-100,by=y-h/2-14;
      nav.push({uri:item.uri,rect:[x,by,x+90,by+28]});
      cmd+=rect(x,by,90,28,zen?PALE:SOFT,3)+t(x+(90-measure(item.action,10.4,true))/2,by+10,item.action,10.4,zen?FOREST:INK,true);
     }
     y-=h;
    }
    y-=10;
   }else if(b.type==='professional'){
    const n=normalizedPhone(b.value),rows=lines(b.value,12.5,W-2*M-(n?105:28)),h=Math.max(44,23+rows.length*16);room(h+6);
    cmd+=rect(M,y-h,W-2*M,h,CARD,3)+line(M,y,W-M,y,zen?LINE:VIOLET,.55)+t(M+14,y-13,b.label,9.5,VIOLET,true);rows.forEach((v,i)=>cmd+=t(M+14,y-29-i*16,v,12.5,INK));
    if(n){const x=W-M-98,by=y-h/2-14;nav.push({uri:'tel:'+n,rect:[x,by,x+90,by+28]});cmd+=rect(x,by,90,28,zen?PALE:SOFT,3)+t(x+(90-measure('Appeler',10.4,true))/2,by+10,'Appeler',10.4,zen?FOREST:INK,true)}y-=h+6;
   }else if(b.type==='buttons'){const w=(W-2*M-(b.items.length>1?8:0))/2;for(let i=0;i<b.items.length;i+=2){room(38);b.items.slice(i,i+2).forEach((item,j)=>cmd+=button(nav,M+j*(w+8),y-34,b.items.length>1?w:W-2*M,34,item.label,item.target,{size:13,...(zen?{fill:FOREST,color:CREAM}:{})}));y-=40}}
   else if(b.type==='day'){room(96);if(b.anchor)anchors.push({key:b.anchor,y:Math.min(H,y+4)});cmd+=t(M,y-18,b.text,17,zen?FOREST:VIOLET,true,zen?3:undefined)+rect(M,y-25,W-2*M,zen?.65:1.5,zen?LINE:SOFT);y-=36}
   else if(b.type==='card'){const names=lines(b.name,15,W-2*M-84,true),subs=b.sub?lines(b.sub,11.5,W-2*M-84):[];if(subs.length>2){subs.length=2;subs[1]=subs[1].replace(/.{0,3}$/,'…')}const timeLines=lines(String(b.time),15,56,true,zen?3:undefined);const h=Math.max(airy?72:44,14+names.length*18+subs.length*14,12+timeLines.length*18);room(h+6);cmd+=(zen?frame(M,y-h,W-2*M,h,CARD,'0.61 0.68 0.62',cardIndex++%2?'plain':'access')+line(M+72,y-h+10,M+72,y-10,LINE,.65):rect(M,y-h,W-2*M,h,CARD,12));for(let i=0;i<timeLines.length;i++)cmd+=t(M+14,y-21-i*18,timeLines[i],15,VIOLET,true,zen?3:undefined);nav.push({target:b.target,rect:[M,y-h,W-M,y]});let yy=y-21;for(const l of names){cmd+=t(M+80,yy,l,15,INK,true);yy-=18}for(const l of subs){cmd+=t(M+80,yy+2,l,11.5,GREY);yy-=14}if(zen&&names.every(l=>measure(l,15,true)<W-2*M-105)&&subs.every(l=>measure(l,11.5)<W-2*M-105))cmd+=t(W-M-17,y-h/2-5,'›',19,VIOLET,false,3);y-=h+6}
   else if(b.type==='box'){const[fill,accent]=TONES[b.tone||'plain'],rows=[];
    if(airy&&b.tone==='care'&&b.rows.length===1&&lines(b.rows[0][1],13.2,W-2*M-28).length===1&&measure(b.rows[0][0],11.2,true)<W-2*M-28){const h=67;room(h+8);cmd+=frame(M,y-h,W-2*M,h,fill,accent,'care')+t(M+14,y-17,'SOINS DU JOUR',9.5,VIOLET,true)+t(M+14,y-35,b.rows[0][0],11.2,GREY,true)+t(M+14,y-53,b.rows[0][1],13.2,INK);y-=h+8;continue}
    const inline=airy&&b.rows.every(([label,value])=>label&&!value.includes('\n')&&measure(label,10.3,true)<72&&measure(value,12.5,b.tone==='alert')<W-2*M-116)&&['access','alert'].includes(b.tone);
    if(inline){const h=24+b.rows.length*23;room(h+8);cmd+=frame(M,y-h,W-2*M,h,fill,accent,b.tone);const cap=b.tone==='access'?'ACCÈS':'ALERTE / ALLERGIES';if(b.tone==='alert')cmd+=rect(M+4,y-22,W-2*M-8,17,accent,3);cmd+=t(M+14,y-17,cap,9.5,b.tone==='alert'?CREAM:accent,true);for(const [i,[lab,value]] of b.rows.entries()){const yy=y-35-i*23;cmd+=t(M+14,yy,lab,10.3,accent,true)+t(M+91,yy,value,12.5,INK,b.tone==='alert');if(i<b.rows.length-1)cmd+=line(M+14,yy-8,W-M-14,yy-8,LINE,.45)}y-=h+8;continue}
    for(const [label,value] of b.rows){if(label){const clinical=b.tone==='care',sz=clinical?11.2:9.5;const labels=zen||clinical?lines(clinical?label:label.toUpperCase(),sz,W-2*M-28,true):[label.toUpperCase()];for(const s of labels)rows.push({s,size:sz,color:accent,heavy:true,step:clinical?16:14,keep:true})}const vs=lines(value,13.5,W-2*M-24,(!zen&&b.tone==='access')||b.tone==='alert');vs.forEach((s,i)=>rows.push({s,size:13.5,color:INK,heavy:(!zen&&b.tone==='access')||b.tone==='alert',step:i===vs.length-1?23:17}))}
    let i=0;while(i<rows.length){let h=10,j=i;while(j<rows.length&&y-h-rows[j].step-(rows[j].keep?17:0)>=FOOT){h+=rows[j].step;j++}if(j===i){flush();continue}cmd+=(zen?(b.tone==='plain'?rect(M,y-h,W-2*M,h,CARD,3)+line(M,y,W-M,y,LINE,.75)+line(M,y-h,W-M,y-h,LINE,.45):frame(M,y-h,W-2*M,h,fill,accent,b.tone)):rect(M,y-h,W-2*M,h,fill,12)+rect(M+5,y-h+9,3,h-18,accent));let yy=y-5;for(;i<j;i++){const r=rows[i];cmd+=t(M+14,yy-r.size,r.s,r.size,r.color,r.heavy);yy-=r.step}y-=h+8}}
   else if(b.type==='wise'){const[q,v]=sagesse(),ls=lines('« '+q+' »',12.3,W-2*M-60,false,4),h=ls.length*15+34;if(y-h-8>=FOOT){let yy=y-22;cmd+=line(73,y-9,W-73,y-9,LINE,.65);for(const l of ls){cmd+=t((W-measure(l,12.3,false,4))/2,yy,l,12.3,GREY,false,4);yy-=15}const ref='Dhammapada, v. '+v+' · adaptation libre';cmd+=t((W-measure(ref,9))/2,yy-1,ref,9,VIOLET);y-=h}}
   else{for(const l of lines(b.text,10.5,W-2*M)){room(14);cmd+=t(M,y-11,l,10.5,GREY);y-=14}y-=6}
  }foot();page(cmd,null,nav,anchors,{airy,patientTone})
 }
 const count=Object.values(g.photos).reduce((n,a)=>n+a.length,0);
 const byId=new Map(patients.map(p=>[p.id,p]));
 const hours=(d,p)=>parse(g.state['tidel_hx_'+d],{})?.[p.id]||p.h||'?';
 const care=(d,p)=>pretty(p.sj?.[d]||p.soins);
 const period=g.days.length>1?`Du ${dayName(g.days[0]).toLowerCase()} au ${dayName(g.days.at(-1)).toLowerCase()} ${g.days.at(-1).slice(0,4)}`:`${dayName(g.days[0])} ${g.days[0].slice(0,4)}`;
 const index=[];
 if(g.days.length>1)index.push({type:zen?'calendar':'buttons',items:g.days.map(d=>({date:d,label:dayName(d),target:'day:'+d}))});
 for(const d of g.days){index.push({type:'day',text:dayName(d),anchor:'day:'+d});if(!g.on[d].length)index.push({type:'note',text:'Aucun passage prévu.'});for(const id of g.on[d]){const p=byId.get(id);index.push({type:'card',time:hours(d,p),name:p.n,sub:care(d,p).replace(/\n/g,' · '),target:'patient:'+id})}}
 index.push({type:'note',text:`${patients.length} fiche(s), ${count} photo(s) d’accès vérifiée(s). Document confidentiel réservé au professionnel autorisé. À supprimer à la fin du remplacement. Cette copie PDF n’est pas synchronisée ni révocable.`});
 if(zen){index.push({type:'wise'});
  // Immersion lake cover: full-page photo and high-contrast forest editorial
  // panel; the personal note uses the selected replacement's existing first name.
  const nav=[],mid=W/2;let cmd='';const center=(s,y,size,color=INK,heavy=false,kind)=>t((W-measure(s,size,heavy,kind))/2,y,s,size,color,heavy,kind);
  cmd+=rect(0,529,190,49,FOREST)+t(26,560,'TOURNÉE',12,CREAM,true)+t(27,542,'CARNET DE RELÈVE',9,CREAM,true)+`${FOREST} rg 0 0 m ${W} 0 l ${W} 222 l 322 210 177 238 0 223 c h f\n`;
  cmd+=t(24,178,'Passation de tournée',27.5,CREAM,false,3);
  const ps=Math.min(15.8,Math.max(11,(W-52)*15.8/Math.max(1,measure(period,15.8,true))));let y=150;for(const l of lines(period,ps,W-52,true)){cmd+=t(26,y,l,ps,CREAM,true);y-=17}
  cmd+=t(26,y-3,`${patients.length} patient${patients.length>1?'s':''} · ${g.days.length} jour${g.days.length>1?'s':''}`,11,'0.812 0.867 0.816');
  cmd+=line(26,119,W-26,119,'0.553 0.682 0.588',.6);
  const[q,v]=sagesse();let qy=100;for(const l of lines('« '+q+' »',13.5,W-52,false,4)){cmd+=t(26,qy,l,13.5,CREAM,false,4);qy-=15}cmd+=t(26,qy,'Dhammapada, v. '+v+' · adaptation libre',8.4,'0.788 0.851 0.796');
  nav.push({target:'index',rect:[26,40,W-26,78]});
  cmd+=line(26,76,W-26,76,'0.553 0.682 0.588',.7)+line(26,40,W-26,40,'0.553 0.682 0.588',.7)+t(27,52,'Commencer la tournée',17.2,CREAM,false,3)+rect(W-65,44,32,28,PALE,14)+t(W-56,51,'›',22,FOREST,false,3);
  const rawWho=parse(g.state.tidel_who,'');const name=typeof rawWho==='string'?text(rawWho).replace(/\s+/g,' ').trim().slice(0,40):'';const sign=name?'Belle route, '+name+', et prends soin de toi.':'Belle route, et prends soin de toi.';const ss=Math.min(16.5,Math.max(12,(W-52)*16.5/Math.max(1,measure(sign,16.5,false,5))));const signLines=lines(sign,ss,W-52,false,5);for(let i=0;i<signLines.length;i++)cmd+=center(signLines[i],signLines.length>1?25-i*15:19,ss,CREAM,false,5);
  page(cmd,null,nav,[],{cover:true})
 }
 document_('Passation de tournée',index,{anchor:'index',subtitle:period+' · touche un patient pour ouvrir sa fiche'});
 const order=[...new Set([...g.days.flatMap(d=>g.on[d]),...patients.map(p=>p.id)])].filter(id=>byId.has(id));
 for(const [n,id] of order.entries()){const p=byId.get(id),blocks=[],photos=g.photos[p.id]||[],used=new Set();
  const val=k=>{used.add(k);return p[k]?frDates(pretty(p[k])):''};
  const box=(tone,rows)=>{rows=rows.filter(r=>r[1]);if(rows.length)blocks.push({type:'box',tone,rows})};
  const actions=contactActions(p),address=val('a');if(address)blocks.push({type:'address',address,gps:actions.address,hasPhones:actions.phones.length>0});
  box('plain',[['Lieu',val('lieu')],['Étage',val('etage')]]);
  used.add('tel');if(actions.entries.length)blocks.push({type:'contact',actions});
  box('access',[['Accès',val('acces')]]);
  if(photos.length)blocks.push({type:'buttons',items:photos.map((_,idx)=>({label:`Voir la photo ${idx+1}/${photos.length}`,target:'photo:'+p.id+':'+idx}))});
  box('alert',[['Alerte',val('alerte')],['Allergies',val('all')],['Exception',val('exc')]]);
  // Un intervalle ne couvre que des jours consécutifs réellement planifiés,
  // avec heures et texte de soins strictement identiques.
  box('care',careIntervals(g.days.filter(d=>g.on[d].includes(p.id)),p,care,hours));
  const notes=[];for(const [prefix,l] of [['pn_','Notes'],['rdv_','Rendez-vous']]){const v=parse(g.state['tidel_'+prefix+p.id],null);if(v&&pretty(v))notes.push([l,frDates(pretty(v))])}
  for(const o of parse(g.state.tidel_ordos,[]).filter(o=>o.pid===p.id))if(pretty(o))notes.push(['Ordonnance',frDates(pretty(o))]);
  box('plain',notes);
  box('plain',[['Traitements',val('trt')],['Pilulier',val('pil')],['À faire',val('taches')],['Habitudes',val('hab')]]);
  box('plain',[['Contact',val('telNote')]]);
  box('plain',[['Équipe de soins · Médecin',val('med')]]);
  const medtel=val('medtel');if(medtel)blocks.push({type:'professional',label:'Téléphone médecin',value:medtel});
  blocks.push(...providerBlocks(equipeParId,id));
  const rest=Object.entries(labels).filter(([k])=>!used.has(k)&&k!=='nais'&&p[k]).map(([k,l])=>[l,frDates(pretty(p[k]))]);
  box('plain',rest);
  if(zen)blocks.push({type:'wise'});
  const born=p.nais||parse(g.state['tidel_nais_'+p.id],null);
  document_(p.n,blocks,{anchor:'patient:'+p.id,back:'index',prev:n?'patient:'+order[n-1]:null,next:n<order.length-1?'patient:'+order[n+1]:null,subtitle:born?'Naissance : '+frDates(pretty(born)):'',patientTone:n%2});
  for(const [idx,u] of photos.entries()){const j=jpeg(u),im=add(stream(j.bytes,`/Type /XObject /Subtype /Image /Width ${j.width} /Height ${j.height} /ColorSpace /${j.components===1?'DeviceGray':'DeviceRGB'} /BitsPerComponent 8 /Filter /DCTDecode`));const nav=[],names=lines(p.n,15,W-2*M,true),head=62+names.length*18;let cmd=(zen?rect(10,H-head+1,W-20,head-3,patientPaper(n%2),7):rect(0,H-head,W,head,CARD))+button(nav,M,H-40,182,30,'‹ Retour à la tournée','index',{color:INK,fill:SOFT})+button(nav,W-M-170,H-40,170,30,'‹ Retour à la fiche','patient:'+p.id);let y=H-60;for(const l of names){cmd+=t(M,y,l,15,INK,true);y-=18}cmd+=t(M,y+3,`Photo d’accès ${idx+1}/${photos.length}`,11,GREY);const top=H-head-8,scale=Math.min((W-16)/j.width,(top-8)/j.height);if(scale<=0)throw Error('Mise en page photo impossible.');const w=j.width*scale,h=j.height*scale;cmd+=`q ${w.toFixed(3)} 0 0 ${h.toFixed(3)} ${((W-w)/2).toFixed(3)} ${(top-h).toFixed(3)} cm /Im0 Do Q\n`;page(cmd,im,nav,[{key:'photo:'+p.id+':'+idx,y:H}],{patientTone:n%2});photoCount++;photoDigests.push({id:p.id,bytes:j.bytes})}
 }
 for(const link of links){if(link.uri){const uri='<'+Array.from(enc(link.uri),x=>x.toString(16).padStart(2,'0')).join('')+'>';objs[link.ref]=enc(`<< /Type /Annot /Subtype /Link /Rect [${link.rect.join(' ')}] /Border [0 0 0] /H /I /A << /S /URI /URI ${uri} >> >>`);continue}const dest=destinations.get(link.target);if(!dest)throw Error('Lien interne non résolu. Aucun PDF créé.');objs[link.ref]=enc(`<< /Type /Annot /Subtype /Link /Rect [${link.rect.join(' ')}] /Border [0 0 0] /H /I /Dest [${dest.page} 0 R /XYZ null ${dest.y} null] >>`)}
 if(photoCount!==count)throw Error('Contrôle photo incomplet. Aucun PDF créé.');objs[1]=enc('<< /Type /Catalog /Pages 2 0 R >>');objs[2]=enc(`<< /Type /Pages /Count ${pages.length} /Kids [${pages.map(x=>x+' 0 R').join(' ')}] >>`);let size=0;const chunks=[],offsets=[0];function push(b){size+=b.length;if(size>MAX)throw Error('Document trop volumineux (25 Mo) ; aucune photo retirée.');chunks.push(b)}push(enc('%PDF-1.4\n'));for(let i=1;i<objs.length;i++){offsets.push(size);push(enc(`${i} 0 obj\n`));for(const b of Array.isArray(objs[i])?objs[i]:[objs[i]])push(b);push(enc('\nendobj\n'))}const xref=size;push(enc(`xref\n0 ${objs.length}\n0000000000 65535 f \n${offsets.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')}trailer\n<< /Size ${objs.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`));const bytes=new Uint8Array(size);let offset=0;for(const b of chunks){bytes.set(b,offset);offset+=b.length}return{bytes,filename:`tournee-${g.days[0]}-${g.days.at(-1)}.pdf`,patients:patients.length,photos:photoCount,pages:pages.length,photoDigests};
}
