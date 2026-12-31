// Single dated phone-readable PDF, constructed on device. No network. Plaintext:
// only send to the verified professional via an appropriate secure channel.
import {checkPassation} from './tournee-passation-scope-v4.js';
import {zenTheme} from './tournee-passation-zen.mjs';
const E=new TextEncoder(), enc=s=>E.encode(s), MAX=25*1024*1024;
const W=420,H=595, M=24;
const map={'€':128,'’':146,'‘':145,'“':147,'”':148,'…':133,'–':150,'—':151,'œ':156,'Œ':140,'‹':139,'›':155,'•':149};
function text(s){return String(s??'').replace(/⚠/g,'!').replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu,'').replace(/<br\s*\/?\s*>/gi,'\n').replace(/<[^>]+>/g,'').replace(/\r/g,'').replace(/\t/g,' ').replace(/[\x00-\x08\x0b-\x1f]/g,'');}
function win(s){const out=[];for(const c of text(s)){const x=c.codePointAt(0);if(map[c]!==undefined)out.push(map[c]);else if(x>=32&&x<=255)out.push(x);else for(const v of '[U+'+x.toString(16).toUpperCase()+']')out.push(v.charCodeAt(0))}return '<'+out.map(x=>x.toString(16).padStart(2,'0')).join('')+'>'}
// Largeurs Helvetica / Helvetica-Bold (AFM), codes 32 à 126 : retour à la ligne fidèle.
const HW=[278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
const BW=[278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584];
function measure(s,size,bold){const table=bold?BW:HW;let n=0;for(const c of s){const x=c.normalize('NFD').codePointAt(0);n+=table[x-32]??(bold?667:600)}return n*size/1000}
// Retour à la ligne selon une mesure donnée ; aucun caractère perdu.
function wrap(s,max,width){const result=[];for(const paragraph of text(s).split('\n')){let line='';for(const word of paragraph.split(/ +/)){if(!word)continue;const next=line?line+' '+word:word;if(width(next)<=max){line=next;continue}if(line)result.push(line);line='';for(const c of word){if(width(line+c)>max){result.push(line);line=c}else line+=c}}result.push(line)}return result}
const lines=(s,size,max,bold=false)=>wrap(s,max,l=>measure(l,size,bold));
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
 const font=zen?0:fontOf('Helvetica'),bold=zen?0:fontOf('Helvetica-Bold');
 const destinations=new Map(),links=[];
 // Page brute : contenu, ressources, liens et destinations.
 function emit(commands,resources,nav=[],anchors=[]){const content=add(stream(enc(commands)));const refs=nav.map(item=>{const ref=add(null);links.push({...item,ref});return ref});const id=add(enc(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << ${resources} >> /Contents ${content} 0 R${refs.length?' /Annots ['+refs.map(x=>x+' 0 R').join(' ')+']':''} >>`));pages.push(id);for(const a of anchors){if(destinations.has(a.key))throw Error('Navigation incohérente. Aucun PDF créé.');destinations.set(a.key,{page:id,y:a.y})}}
 const page=(commands,image=null,nav=[],anchors=[])=>emit(rect(0,0,W,H,BG)+commands,`/Font << /F1 ${font} 0 R /F2 ${bold} 0 R >>`+(image?` /XObject << /Im0 ${image} 0 R >>`:''),nav,anchors);
 // Version sobre : couleurs de l'appli. L'ambiance zen vit dans tournee-passation-zen.mjs.
 const[BG,CARD,INK,GREY,VIOLET,NIGHT,SOFT]=['0.075 0.063 0.133','0.133 0.114 0.220','0.95 0.94 0.99','0.69 0.66 0.80','0.66 0.56 0.96','0.09 0.07 0.16','0.20 0.16 0.33'];
 let wise=0;const sagesse=()=>SAGESSES[wise++%SAGESSES.length];
 const TONES={access:['0.215 0.165 0.095','1 0.78 0.34'],alert:['0.255 0.090 0.130','1 0.50 0.52'],care:['0.110 0.165 0.290','0.53 0.76 1'],plain:[CARD,VIOLET]};
 const t=(x,y,s,size,color=INK,heavy=false)=>`BT ${color} rg /F${heavy?2:1} ${size} Tf 1 0 0 1 ${x} ${y} Tm ${win(s)} Tj ET\n`;
 const line=(x,y,X,Y,color,weight=.5)=>`${weight} w ${color} RG ${x} ${y} m ${X} ${Y} l S\n`;
 function rect(x,y,w,h,color,r=0){if(!r)return `${color} rg ${x} ${y} ${w} ${h} re f\n`;r=Math.min(r,h/2,w/2);const k=r*.45,X=x+w,Y=y+h;return `${color} rg ${x+r} ${y} m ${X-r} ${y} l ${X-k} ${y} ${X} ${y+k} ${X} ${y+r} c ${X} ${Y-r} l ${X} ${Y-k} ${X-k} ${Y} ${X-r} ${Y} c ${x+r} ${Y} l ${x+k} ${Y} ${x} ${Y-k} ${x} ${Y-r} c ${x} ${y+r} l ${x} ${y+k} ${x+k} ${y} ${x+r} ${y} c f\n`}
 // Navigation interne et actions URI explicites, aucun script ni appel automatique.
 function button(nav,x,y,w,h,label,target,{color=NIGHT,fill=VIOLET,size=12}={}){nav.push({target,rect:[x,y,x+w,y+h]});return rect(x,y,w,h,fill,10)+t(x+(w-measure(label,size,true))/2,y+h/2-size*.36,label,size,color,true)}
 function document_(title,blocks,{anchor=null,back=null,subtitle='',prev=null,next=null}={}){let y,cmd,nav,anchors,first=true;const FOOT=back?58:M;
  function begin(){cmd='';nav=[];anchors=[];const titleSize=19,head=lines(title+(first?'':' (suite)'),titleSize,W-2*M,true),under=first&&subtitle?lines(subtitle,11,W-2*M):[],top=back?54:14,step=23,h=top+head.length*step+under.length*14+8;
   cmd+=rect(0,H-h,W,h,CARD)+rect(0,H-h,W,2,VIOLET);
   if(back)cmd+=button(nav,M,H-40,170,30,'‹ Retour à la tournée',back,{color:INK,fill:SOFT,size:12});
   let yy=H-top-17;for(const l of head){cmd+=t(M,yy,l,titleSize,INK,true);yy-=step}for(const l of under){cmd+=t(M,yy+5,l,11,GREY);yy-=14}if(anchor&&first)anchors.push({key:anchor,y:H});y=H-h-10;first=false}
  const foot=()=>{const w=(W-2*M-16)/3;if(prev)cmd+=button(nav,M,12,w,36,'‹ Précédent',prev,{color:INK,fill:SOFT});if(back)cmd+=button(nav,M+w+8,12,w,36,'Tournée',back);if(next)cmd+=button(nav,M+2*(w+8),12,w,36,'Suivant ›',next,{color:INK,fill:SOFT})};
  const flush=()=>{foot();page(cmd,null,nav,anchors);begin()};
  const room=h=>{if(y-h<FOOT)flush()};
  begin();
  for(const b of blocks){
   if(b.type==='address'){
    const gps=b.gps?'https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(b.gps):'',w=W-2*M,buttonW=105,rows=lines(b.address,13.5,w-(gps?buttonW+33:28)),h=Math.max(54,34+rows.length*17);room(h+7);
    cmd+=rect(M,y-h,w,h,CARD,8)+t(M+14,y-14,'ADRESSE',9.5,VIOLET,true);
    for(let i=0;i<rows.length;i++)cmd+=t(M+14,y-32-i*17,rows[i],13.5,INK);
    if(gps){const x=W-M-buttonW-8,by=y-h/2-14;nav.push({uri:gps,rect:[x,by,x+buttonW,by+28]});cmd+=rect(x,by,buttonW,28,SOFT,3)+t(x+(buttonW-measure('Itinéraire GPS',10.4,true))/2,by+10,'Itinéraire GPS',10.4,INK,true)}
    y-=h+7;
    if(gps&&!b.hasPhones){for(const l of lines('Si le lien ne s’ouvre pas, copie l’adresse.',9.5,W-2*M)){room(13);cmd+=t(M,y-10,l,9.5,GREY);y-=13}}
   }else if(b.type==='contact'){
    const a=b.actions, link=(x,w,label,uri)=>{nav.push({uri,rect:[x,y-28,x+w,y]});const sz=10.4;return rect(x,y-28,w,28,SOFT,3)+t(x+(w-measure(label,sz,true))/2,y-17,label,sz,INK,true)+line(x+7,y-27,x+w-7,y-27,VIOLET,.8)};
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
    cmd+=rect(M,y-height,W-2*M,height,CARD,3)+line(M,y,W-M,y,VIOLET,.55)+t(M+14,y-14,b.label,9.5,VIOLET,true);
    y-=20;
    for(const item of items){
     const h=Math.max(item.uri?34:21,16*item.rows.length+5);
     item.rows.forEach((v,i)=>cmd+=t(M+14,y-h/2+8*(item.rows.length-1)-4-i*16,v,12.5,INK));
     if(item.uri){
      const x=W-M-100,by=y-h/2-14;
      nav.push({uri:item.uri,rect:[x,by,x+90,by+28]});
      cmd+=rect(x,by,90,28,SOFT,3)+t(x+(90-measure(item.action,10.4,true))/2,by+10,item.action,10.4,INK,true);
     }
     y-=h;
    }
    y-=10;
   }else if(b.type==='professional'){
    const n=normalizedPhone(b.value),rows=lines(b.value,12.5,W-2*M-(n?105:28)),h=Math.max(44,23+rows.length*16);room(h+6);
    cmd+=rect(M,y-h,W-2*M,h,CARD,3)+line(M,y,W-M,y,VIOLET,.55)+t(M+14,y-13,b.label,9.5,VIOLET,true);rows.forEach((v,i)=>cmd+=t(M+14,y-29-i*16,v,12.5,INK));
    if(n){const x=W-M-98,by=y-h/2-14;nav.push({uri:'tel:'+n,rect:[x,by,x+90,by+28]});cmd+=rect(x,by,90,28,SOFT,3)+t(x+(90-measure('Appeler',10.4,true))/2,by+10,'Appeler',10.4,INK,true)}y-=h+6;
   }else if(b.type==='buttons'){const w=(W-2*M-(b.items.length>1?8:0))/2;for(let i=0;i<b.items.length;i+=2){room(38);b.items.slice(i,i+2).forEach((item,j)=>cmd+=button(nav,M+j*(w+8),y-34,b.items.length>1?w:W-2*M,34,item.label,item.target,{size:13}));y-=40}}
   else if(b.type==='day'){room(96);if(b.anchor)anchors.push({key:b.anchor,y:Math.min(H,y+4)});cmd+=t(M,y-18,b.text,17,VIOLET,true)+rect(M,y-25,W-2*M,1.5,SOFT);y-=36}
   else if(b.type==='card'){const names=lines(b.name,15,W-2*M-84,true),subs=b.sub?lines(b.sub,11.5,W-2*M-84):[];if(subs.length>2){subs.length=2;subs[1]=subs[1].replace(/.{0,3}$/,'…')}const timeLines=lines(String(b.time),15,56,true);const h=Math.max(44,14+names.length*18+subs.length*14,12+timeLines.length*18);room(h+6);cmd+=rect(M,y-h,W-2*M,h,CARD,12);for(let i=0;i<timeLines.length;i++)cmd+=t(M+14,y-21-i*18,timeLines[i],15,VIOLET,true);nav.push({target:b.target,rect:[M,y-h,W-M,y]});let yy=y-21;for(const l of names){cmd+=t(M+80,yy,l,15,INK,true);yy-=18}for(const l of subs){cmd+=t(M+80,yy+2,l,11.5,GREY);yy-=14}y-=h+6}
   else if(b.type==='box'){const[fill,accent]=TONES[b.tone||'plain'],rows=[];
    for(const [label,value] of b.rows){if(label){const clinical=b.tone==='care',sz=clinical?11.2:9.5;const labels=clinical?lines(clinical?label:label.toUpperCase(),sz,W-2*M-28,true):[label.toUpperCase()];for(const s of labels)rows.push({s,size:sz,color:accent,heavy:true,step:clinical?16:14,keep:true})}const vs=lines(value,13.5,W-2*M-24,b.tone==='access'||b.tone==='alert');vs.forEach((s,i)=>rows.push({s,size:13.5,color:INK,heavy:b.tone==='access'||b.tone==='alert',step:i===vs.length-1?23:17}))}
    let i=0;while(i<rows.length){let h=10,j=i;while(j<rows.length&&y-h-rows[j].step-(rows[j].keep?17:0)>=FOOT){h+=rows[j].step;j++}if(j===i){flush();continue}cmd+=rect(M,y-h,W-2*M,h,fill,12)+rect(M+5,y-h+9,3,h-18,accent);let yy=y-5;for(;i<j;i++){const r=rows[i];cmd+=t(M+14,yy-r.size,r.s,r.size,r.color,r.heavy);yy-=r.step}y-=h+8}}
   else{for(const l of lines(b.text,10.5,W-2*M)){room(14);cmd+=t(M,y-11,l,10.5,GREY);y-=14}y-=6}
  }foot();page(cmd,null,nav,anchors)
 }
 const theme=zen?zenTheme({add,stream,enc,text,win,wrap,emit,wise:sagesse,weekday:iso=>DAYS[new Date(iso+'T12:00:00Z').getUTCDay()].slice(0,3),month:iso=>['janv.','févr.','mars','avril','mai','juin','juil.','août','sept.','oct.','nov.','déc.'][+iso.slice(5,7)-1]}):null;
 const write=theme?theme.document:document_;
 const count=Object.values(g.photos).reduce((n,a)=>n+a.length,0);
 const byId=new Map(patients.map(p=>[p.id,p]));
 const hours=(d,p)=>parse(g.state['tidel_hx_'+d],{})?.[p.id]||p.h||'?';
 const care=(d,p)=>pretty(p.sj?.[d]||p.soins);
 const period=g.days.length>1?`Du ${dayName(g.days[0]).toLowerCase()} au ${dayName(g.days.at(-1)).toLowerCase()} ${g.days.at(-1).slice(0,4)}`:`${dayName(g.days[0])} ${g.days[0].slice(0,4)}`;
 const index=[];
 if(g.days.length>1)index.push({type:zen?'calendar':'buttons',items:g.days.map(d=>({date:d,label:dayName(d),target:'day:'+d}))});
 for(const d of g.days){index.push({type:'day',text:dayName(d),anchor:'day:'+d});if(!g.on[d].length)index.push({type:'note',text:'Aucun passage prévu.'});for(const id of g.on[d]){const p=byId.get(id);index.push({type:'card',time:hours(d,p),name:p.n,sub:care(d,p).replace(/\n/g,' · '),target:'patient:'+id})}}
 index.push({type:'note',text:`${patients.length} fiche(s), ${count} photo(s) d’accès vérifiée(s). Document confidentiel réservé au professionnel autorisé. À supprimer à la fin du remplacement. Cette copie PDF n’est pas synchronisée ni révocable.`});
 if(theme){index.push(theme.credits,{type:'wise'});theme.cover({period,count:patients.length,days:g.days.length,who:parse(g.state.tidel_who,'')})}
 write('Passation de tournée',index,{anchor:'index',subtitle:period+' · touche un patient pour ouvrir sa fiche'});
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
  const medtel=val('medtel');if(medtel){const n=normalizedPhone(medtel);blocks.push({type:'professional',label:'Téléphone médecin',value:medtel,uri:n?'tel:'+n:null})}
  blocks.push(...providerBlocks(equipeParId,id));
  const rest=Object.entries(labels).filter(([k])=>!used.has(k)&&k!=='nais'&&p[k]).map(([k,l])=>[l,frDates(pretty(p[k]))]);
  box('plain',rest);
  if(zen)blocks.push({type:'wise'});
  const born=p.nais||parse(g.state['tidel_nais_'+p.id],null);
  write(p.n,blocks,{anchor:'patient:'+p.id,back:'index',prev:n?'patient:'+order[n-1]:null,next:n<order.length-1?'patient:'+order[n+1]:null,subtitle:born?'Naissance : '+frDates(pretty(born)):'',patientTone:n%2});
  for(const [idx,u] of photos.entries()){const j=jpeg(u),im=add(stream(j.bytes,`/Type /XObject /Subtype /Image /Width ${j.width} /Height ${j.height} /ColorSpace /${j.components===1?'DeviceGray':'DeviceRGB'} /BitsPerComponent 8 /Filter /DCTDecode`)),key='photo:'+p.id+':'+idx;photoCount++;photoDigests.push({id:p.id,bytes:j.bytes});
   if(theme){theme.photo({title:p.n,caption:`Photo d’accès ${idx+1}/${photos.length}`,back:'patient:'+p.id,jpeg:j,object:im,anchor:key,patientTone:n%2});continue}
   const nav=[],names=lines(p.n,15,W-2*M,true),head=62+names.length*18;let cmd=rect(0,H-head,W,head,CARD)+button(nav,M,H-40,182,30,'‹ Retour à la tournée','index',{color:INK,fill:SOFT})+button(nav,W-M-170,H-40,170,30,'‹ Retour à la fiche','patient:'+p.id);let y=H-60;for(const l of names){cmd+=t(M,y,l,15,INK,true);y-=18}cmd+=t(M,y+3,`Photo d’accès ${idx+1}/${photos.length}`,11,GREY);const top=H-head-8,scale=Math.min((W-16)/j.width,(top-8)/j.height);if(scale<=0)throw Error('Mise en page photo impossible.');const w=j.width*scale,h=j.height*scale;cmd+=`q ${w.toFixed(3)} 0 0 ${h.toFixed(3)} ${((W-w)/2).toFixed(3)} ${(top-h).toFixed(3)} cm /Im0 Do Q\n`;page(cmd,im,nav,[{key,y:H}])}
 }
 for(const link of links){if(link.uri){const uri='<'+Array.from(enc(link.uri),x=>x.toString(16).padStart(2,'0')).join('')+'>';objs[link.ref]=enc(`<< /Type /Annot /Subtype /Link /Rect [${link.rect.join(' ')}] /Border [0 0 0] /H /I /A << /S /URI /URI ${uri} >> >>`);continue}const dest=destinations.get(link.target);if(!dest)throw Error('Lien interne non résolu. Aucun PDF créé.');objs[link.ref]=enc(`<< /Type /Annot /Subtype /Link /Rect [${link.rect.join(' ')}] /Border [0 0 0] /H /I /Dest [${dest.page} 0 R /XYZ null ${dest.y} null] >>`)}
 if(photoCount!==count)throw Error('Contrôle photo incomplet. Aucun PDF créé.');objs[1]=enc('<< /Type /Catalog /Pages 2 0 R >>');objs[2]=enc(`<< /Type /Pages /Count ${pages.length} /Kids [${pages.map(x=>x+' 0 R').join(' ')}] >>`);let size=0;const chunks=[],offsets=[0];function push(b){size+=b.length;if(size>MAX)throw Error('Document trop volumineux (25 Mo) ; aucune photo retirée.'+(zen?' Décoche l’ambiance zen pour l’alléger.':''));chunks.push(b)}push(enc('%PDF-1.4\n'));for(let i=1;i<objs.length;i++){offsets.push(size);push(enc(`${i} 0 obj\n`));for(const b of Array.isArray(objs[i])?objs[i]:[objs[i]])push(b);push(enc('\nendobj\n'))}const xref=size;push(enc(`xref\n0 ${objs.length}\n0000000000 65535 f \n${offsets.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')}trailer\n<< /Size ${objs.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`));const bytes=new Uint8Array(size);let offset=0;for(const b of chunks){bytes.set(b,offset);offset+=b.length}return{bytes,filename:`tournee-${g.days[0]}-${g.days.at(-1)}.pdf`,patients:patients.length,photos:photoCount,pages:pages.length,photoDigests};
}
