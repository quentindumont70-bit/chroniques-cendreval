/* Big Cthu Néo · noyau de données. Aucun DOM, aucun réseau : tout est testable sous Node.
   Mêmes clés et mêmes formats que big-cthu-beta ; les champs ajoutés sont facultatifs (due, doneAt).
   Le magasin est préfixé : le prototype ne peut pas toucher aux vraies données. */
(function(root){'use strict';
const K={taches:'big-cthu-v2-demo-tasks',agenda:'big-cthu-v2-agenda-v1',captures:'big-cthu-v2-inbox-v1',maison:'big-cthu-v2-maison-v1',entretiens:'big-cthu-v2-maintenance-v1',jeux:'big-cthu-v2-next-session-v1',passions:'big-cthu-v2-passions-v1',stock:'big-cthu-v2-pantry-v1',courses:'big-cthu-kitchen-shopping-v1',menu:'big-cthu-kitchen-week-v1',repasDates:'big-cthu-v2-meals-v1',recettes:'big-cthu-v2-recipes-v1',recettesPerso:'big-cthu-kitchen-personal-recipes-v1',collectes:'big-cthu-v2-collectes-reglage-v1',routine:'big-cthu-v2-personal-routine-v1',anniversaires:'big-cthu-anniversaires-v1',meteo:'big-cthu-v2-daily-weather-v1',meteoCache:'big-cthu-v2-daily-weather-cache-v1',spartiate:'big-cthu-spartiate-rythme-v1',
 sorties:'big-cthu-neo-collectes-sorties-v1',reglages:'big-cthu-neo-reglages-v1'};
const PREFIXE='cthu-neo-essai:';

/* ---------- dates (journée de Paris, comme les modules actuels) ---------- */
const jour=(now=new Date())=>{const p=new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);const v=k=>p.find(x=>x.type===k).value;return v('year')+'-'+v('month')+'-'+v('day')};
const heure=(now=new Date())=>new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Paris',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(now);
const dateOK=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+'T12:00:00Z'))&&new Date(s+'T12:00:00Z').toISOString().slice(0,10)===s;
const plus=(s,n)=>{const d=new Date(s+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
const ecart=(a,b)=>Math.round((Date.parse(b+'T12:00:00Z')-Date.parse(a+'T12:00:00Z'))/864e5);
const sem=s=>(new Date(s+'T12:00:00Z').getUTCDay()+6)%7;          // 0 = lundi
const lundi=s=>plus(s,-sem(s));
const fmt=(s,o)=>new Intl.DateTimeFormat('fr-FR',{timeZone:'UTC',...o}).format(new Date(s+'T12:00:00Z'));
const humain=(s,t)=>{const n=ecart(t,s);if(n===0)return'aujourd’hui';if(n===1)return'demain';if(n===-1)return'hier';if(n>1&&n<7)return fmt(s,{weekday:'long'});return fmt(s,{weekday:'short',day:'numeric',month:'short'})};
const sansAccent=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/œ/g,'oe').replace(/æ/g,'ae').replace(/[’`]/g,"'");
const nid=()=>root.crypto?.randomUUID?.()||'n-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9);

/* ---------- validation : une liste illisible n'est jamais réécrite ---------- */
const txt=(v,n,plein)=>typeof v==='string'&&v.length<=n&&(!plein||v.trim().length>0);
const GROUPES=['Sans préférence','Supermarché','Marché','Produits frais','Épicerie','Boucher','Fromager','La Vie Claire · frais','La Vie Claire · épicerie','Poissonnerie'];
const LIEUX=['frigo','congelateur','placard','autre'];
const V={
 taches:x=>x&&txt(x.id,120,1)&&txt(x.text,160)&&(x.done===undefined||typeof x.done==='boolean'),
 agenda:x=>x&&typeof x.id==='string'&&txt(x.title,120,1)&&dateOK(x.date)&&(!x.time||/^([01]\d|2[0-3]):[0-5]\d$/.test(x.time))&&['perso','maison','musique','sport','travail','autre'].includes(x.category)&&(!x.notes||String(x.notes).length<=800),
 captures:x=>x&&txt(x.id,120,1)&&txt(x.title,140,1)&&['inbox','task','maison','agenda','nutrition','sport','musique','gaming'].includes(x.target)&&(!x.notes||txt(x.notes,1000))&&(!x.due||/^\d{4}-\d{2}-\d{2}$/.test(x.due))&&['new','sent','done'].includes(x.status),
 maison:x=>x&&typeof x.id==='string'&&txt(x.name,120)&&['todo','doing','done'].includes(x.status)&&Number.isFinite(Number(x.amount))&&Number(x.amount)>=0&&Number(x.amount)<=1e8,
 entretiens:x=>x&&typeof x.id==='string'&&txt(x.title,120,1)&&dateOK(x.next),
 jeux:x=>x&&txt(x.id,80,1)&&txt(x.game,60,1)&&txt(x.text,180,1)&&typeof x.done==='boolean',
 passions:x=>x&&typeof x.id==='string'&&txt(x.title,140,1)&&typeof x.mode==='string'&&['planned','active','done'].includes(x.status),
 stock:x=>x&&typeof x.id==='string'&&txt(x.name,90,1)&&txt(x.quantity,40)&&LIEUX.includes(x.place)&&['DLC','DDM','inconnue'].includes(x.kind)&&typeof x.date==='string'&&(!x.date||dateOK(x.date)),
 courses:x=>x&&txt(x.id,100)&&txt(x.name,120,1)&&GROUPES.includes(x.group)&&typeof x.done==='boolean',
 repasDates:x=>x&&typeof x.id==='string'&&txt(x.recipe,140,1)&&typeof x.date==='string',
 recettes:x=>x&&typeof x.id==='string'&&txt(x.title,120,1)&&txt(x.ingredients,1500,1)&&txt(x.steps,2500,1),
 anniversaires:x=>x&&txt(x.name,80,1)&&Number.isInteger(x.day)&&Number.isInteger(x.month)
};
const MAX={taches:500,agenda:1000,captures:500,maison:1000,entretiens:1000,jeux:100,passions:1500,stock:1000,courses:500,repasDates:1000,recettes:500,anniversaires:250};
const listeOK=(nom,a)=>Array.isArray(a)&&a.length<=MAX[nom]&&a.every(V[nom])&&(nom==='anniversaires'||new Set(a.map(x=>x.id)).size===a.length);

/* ---------- magasin ---------- */
function memoire(){const m=new Map();return{getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>{m.set(k,String(v))},removeItem:k=>{m.delete(k)},cles:()=>[...m.keys()]}}
function magasin(brut,prefixe=PREFIXE){
 let base=brut,persistant=true;try{const t=prefixe+'?';base.setItem(t,'1');base.removeItem(t)}catch{base=memoire();persistant=false}
 const api={persistant,prefixe,
  getItem:k=>base.getItem(prefixe+k),setItem:(k,v)=>base.setItem(prefixe+k,v),removeItem:k=>base.removeItem(prefixe+k),
  vider(){for(const k of Object.values(K))base.removeItem(prefixe+k)},
  liste(nom){try{const raw=api.getItem(K[nom]),v=raw===null?[]:JSON.parse(raw);return listeOK(nom,v)?{ok:true,raw,v}:{ok:false,raw,v:[]}}catch{return{ok:false,raw:null,v:[]}}},
  objet(cle,defaut,ok=()=>true){try{const raw=api.getItem(cle);if(raw===null)return{ok:true,raw,v:defaut};const v=JSON.parse(raw);return ok(v)?{ok:true,raw,v}:{ok:false,raw,v:defaut}}catch{return{ok:false,raw:null,v:defaut}}},
  // Une action = un lot de clés, relu après écriture. Le retour permet d'annuler sans perdre une modification faite ailleurs.
  lot(changes){const avant=[];
   for(const c of changes)if(api.getItem(c.cle)!==c.attendu)throw Error('Modifié ailleurs. Rien n’a été remplacé : réessaie.');
   try{for(const c of changes){avant.push({cle:c.cle,raw:c.attendu});api.setItem(c.cle,c.raw);if(api.getItem(c.cle)!==c.raw)throw Error()}}
   catch{for(const a of avant)try{a.raw===null?api.removeItem(a.cle):api.setItem(a.cle,a.raw)}catch{}throw Error('Enregistrement impossible. Rien n’a changé.')}
   return()=>{for(const c of changes)if(api.getItem(c.cle)!==c.raw)throw Error('Déjà modifié depuis : annulation impossible.');for(const a of avant)a.raw===null?api.removeItem(a.cle):api.setItem(a.cle,a.raw)}},
  changer(nom,fn){const l=api.liste(nom);if(!l.ok)throw Error('Cette liste est illisible. Elle est laissée intacte.');const v=fn(l.v);if(!listeOK(nom,v))throw Error('Saisie refusée : format ou limite dépassée.');return{cle:K[nom],attendu:l.raw,raw:JSON.stringify(v)}}
 };return api}

/* ---------- To-do unique ----------
   Une seule liste à l'écran, mais chaque ligne reste dans son module d'origine : pas de copie, pas de synchro. */
const SOURCES={taches:'Perso',captures:'À classer',maison:'Maison',entretiens:'Entretien',jeux:'Jeux',stock:'Frigo'};
function todo(m,t){const out=[],illisibles=[];
 const lire=nom=>{const l=m.liste(nom);if(!l.ok)illisibles.push(SOURCES[nom]||nom);return l.v};
 for(const x of lire('taches'))if(!x.done&&x.text.trim())out.push({src:'taches',id:x.id,titre:x.text,due:dateOK(x.due)?x.due:'',coche:true});
 for(const x of lire('captures'))if(x.status==='new')out.push({src:'captures',id:x.id,titre:x.title,due:dateOK(x.due)?x.due:'',coche:true,note:x.notes||''});
 for(const x of lire('maison'))if(x.status!=='done'&&x.name.trim())out.push({src:'maison',id:x.id,titre:x.name,due:dateOK(x.due)?x.due:'',coche:true,note:x.status==='doing'?'En cours':'',fort:x.priority==='haute'});
 for(const x of lire('entretiens'))if(x.next<=plus(t,7))out.push({src:'entretiens',id:x.id,titre:x.title,due:x.next,coche:false});
 for(const x of lire('jeux'))if(!x.done)out.push({src:'jeux',id:x.id,titre:x.text,due:'',coche:true,note:x.game});
 for(const x of lire('stock'))if(x.kind==='DLC'&&x.date&&x.date<=plus(t,2))out.push({src:'stock',id:x.id,titre:(x.date<t?'Vérifier : ':'À manger : ')+x.name,due:x.date,coche:false});
 const poids={taches:0,maison:1,entretiens:2,stock:2,captures:3,jeux:4};
 for(const x of out)x.moment=x.due?(x.due<=t?'maintenant':x.due<=plus(t,6)?'semaine':'plus tard'):x.src==='taches'||x.fort?'maintenant':'quand tu veux';
 out.sort((a,b)=>(a.due||'9999').localeCompare(b.due||'9999')||poids[a.src]-poids[b.src]);
 return{lignes:out,illisibles}}
function faites(m){return m.liste('taches').v.filter(x=>x.done).sort((a,b)=>String(b.doneAt||'').localeCompare(String(a.doneAt||'')))}
function terminer(m,l,t){
 const fin={taches:x=>({...x,done:true,doneAt:t}),captures:x=>({...x,status:'done'}),maison:x=>({...x,status:'done'}),jeux:x=>({...x,done:true})}[l.src];
 if(!fin)throw Error('Cette ligne se règle dans son module.');
 return m.lot([m.changer(l.src,v=>{if(!v.some(x=>x.id===l.id))throw Error('Cette ligne a déjà changé.');return v.map(x=>x.id===l.id?fin(x):x)})])}
const rouvrir=(m,id)=>m.lot([m.changer('taches',v=>v.map(x=>{if(x.id!==id)return x;const{doneAt,...r}=x;return{...r,done:false}}))]);
const planifier=(m,id,due)=>m.lot([m.changer('taches',v=>v.map(x=>{if(x.id!==id)return x;const{due:_,...r}=x;return due?{...r,due}:r}))]);
const renommer=(m,id,text)=>{const s=text.trim();if(!s)throw Error('Écris au moins un mot.');return m.lot([m.changer('taches',v=>v.map(x=>x.id===id?{...x,text:s.slice(0,160)}:x))])};
const retirer=(m,id)=>m.lot([m.changer('taches',v=>v.filter(x=>x.id!==id))]);

/* ---------- saisie unique : une phrase, une destination proposée ---------- */
const JOURS=['lundi','mardi','mercredi','jeudi','vendredi','samedi','dimanche'],MOIS=['janvier','fevrier','mars','avril','mai','juin','juillet','aout','septembre','octobre','novembre','decembre'];
function comprendre(phrase,t){let s=String(phrase||'').replace(/\s+/g,' ').trim(),due='',time='',type='tache',titre=s;
 const essayer=(re,fn)=>{const n=sansAccent(titre);if(n.length!==titre.length)return;const r=re.exec(n);if(!r)return;if(fn(r)===false)return;titre=(titre.slice(0,r.index)+' '+titre.slice(r.index+r[0].length)).replace(/\s+/g,' ').trim()};
 // les ligatures changent la longueur : on compare sur une version de même taille
 titre=titre.replace(/œ/g,'oe').replace(/Œ/g,'Oe');
 essayer(/(^|\s)(?:a |vers )?([01]?\d|2[0-3])\s?(?:h|:)\s?([0-5]\d)?(?=$|[\s,.])/,r=>{time=r[2].padStart(2,'0')+':'+(r[3]||'00')});
 essayer(/(^|\s)(?:le )?(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?(?=$|[\s,.])/,r=>{let y=r[4]||t.slice(0,4),d=y+'-'+r[3].padStart(2,'0')+'-'+r[2].padStart(2,'0');if(!dateOK(d))return false;if(!r[4]&&d<t)d=(+y+1)+d.slice(4);due=d});
 if(!due)essayer(new RegExp('(^|\\s)(?:le )?(\\d{1,2})(?:er)? ('+MOIS.join('|')+')(?=$|[\\s,.])'),r=>{let d=t.slice(0,4)+'-'+String(MOIS.indexOf(r[3])+1).padStart(2,'0')+'-'+r[2].padStart(2,'0');if(!dateOK(d))return false;if(d<t)d=(+t.slice(0,4)+1)+d.slice(4);due=d});
 if(!due)essayer(/(^|\s)(apres[- ]demain|demain|aujourd'hui|ce soir|ce matin|cet apres-midi)(?=$|[\s,.])/,r=>{due=plus(t,/^apres/.test(r[2])?2:r[2]==='demain'?1:0)});
 if(!due)essayer(new RegExp('(^|\\s)(?:ce |le )?('+JOURS.join('|')+')(?: prochain)?(?=$|[\\s,.])'),r=>{let n=(JOURS.indexOf(r[2])-sem(t)+7)%7||7;due=plus(t,n)});
 const n=sansAccent(titre);
 if(/^(acheter|racheter|prendre du|prendre de la|prendre des|courses?\s*:)/.test(n)){type='courses';titre=titre.replace(/^(r?acheter|prendre|courses?\s*:)\s*/i,'').replace(/^(du|de la|des|de l['’]|de|d['’]|un|une|le|la|les)\s+/i,'')}
 else if(/^(idee|note)\s*:/.test(n)){type='idee';titre=titre.replace(/^[^:]*:\s*/,'')}
 else if(time||/^(rdv|rendez-vous)\b/.test(n)){type='rdv';titre=titre.replace(/^(rdv|rendez-vous)\s*/i,'')||titre;if(!due)due=t}
 titre=titre.replace(/oe(?=u)/g,'œ').replace(/Oe(?=u)/g,'Œ');titre=titre.replace(/^[\s,.:-]+|[\s,:-]+$/g,'');if(titre)titre=titre[0].toUpperCase()+titre.slice(1);
 return{type,titre,due,time}}
const decouper=s=>s.split(/\s*[,;\n]\s*|\s+et\s+/).map(x=>x.trim()).filter(Boolean);
function ajouter(m,p,t){const titre=p.titre.trim();if(!titre)throw Error('Écris au moins un mot.');
 if(p.type==='courses')return ajouterCourses(m,decouper(titre));
 if(p.type==='rdv')return m.lot([m.changer('agenda',v=>[...v,{id:nid(),title:titre.slice(0,120),date:dateOK(p.due)?p.due:t,time:p.time||'',category:'perso',notes:''}])]);
 if(p.type==='idee')return m.lot([m.changer('captures',v=>[{id:nid(),title:titre.slice(0,140),target:'inbox',notes:'',due:p.due||'',status:'new'},...v])]);
 const x={id:nid(),text:titre.slice(0,160),done:false};if(p.due)x.due=p.due;return m.lot([m.changer('taches',v=>[...v,x])])}

/* ---------- Kitchen ---------- */
const VIDES=new Set(['de','du','des','la','le','les','l','d','a','au','aux','en','et','sans','coquille','jus','cru','cuit','frais','fraiche','entier','entiere','nature']);
const mots=s=>sansAccent(s).split(/[^a-z]+/).filter(x=>x.length>1&&!VIDES.has(x)).map(x=>x.length>3?x.replace(/[sx]$/,''):x);
const memeAliment=(a,b)=>{const x=mots(a),y=mots(b);if(!x.length||!y.length)return false;const[c,l]=x.length<=y.length?[x,y]:[y,x];return c.every(w=>l.includes(w))};
function rayon(nom){const n=sansAccent(nom);
 if(/boeuf|entrecote|rumsteck|bavette|poulet|jambon|agneau|porc|canard|dinde/.test(n))return'Boucher';
 if(/saumon|maquereau|truite|cabillaud|crevette|saint.jacques|moules/.test(n))return'Poissonnerie';
 if(/comte|bleu|parmesan|chevre|feta|mozzarella|beurre|cheddar|roquefort|ricotta|mascarpone|creme/.test(n))return'Fromager';
 if(/huile|sardine|thon|amande|noix|noisette|graine|cacao|pesto|coco|moutarde|olive|tahini|tamari|paprika|cumin|curry|cannelle|vanille|vinaigre|farine|chocolat|cafe|the\b/.test(n))return'Épicerie';
 if(/avocat|brocoli|courgette|tomate|laitue|epinard|champignon|oignon|ail\b|citron|poivron|chou|concombre|fruit|pomme|banane|salade|oeuf|yaourt/.test(n))return'Produits frais';
 return'Sans préférence'}
const lieu=nom=>{const g=rayon(nom);return g==='Épicerie'?'placard':g==='Sans préférence'?'placard':'frigo'};
function ajouterCourses(m,noms){let ajoutes=0;const c=m.changer('courses',v=>{const out=[...v];for(const brut of noms){const name=brut.trim().slice(0,120);if(!name)continue;const i=out.findIndex(x=>sansAccent(x.name)===sansAccent(name));if(i>=0){if(out[i].done){out[i]={...out[i],done:false};ajoutes++}continue}out.push({id:nid(),group:rayon(name),name:name[0].toUpperCase()+name.slice(1),done:false});ajoutes++}return out});
 if(!ajoutes)throw Error('Déjà dans ta liste.');return m.lot([c])}
const cocherCourse=(m,id,done)=>m.lot([m.changer('courses',v=>v.map(x=>x.id===id?{...x,done}:x))]);
// Les articles cochés quittent la liste et entrent dans le garde-manger. Date inconnue : jamais inventée.
function rangerCourses(m){const faits=m.liste('courses').v.filter(x=>x.done);if(!faits.length)throw Error('Coche d’abord ce que tu as pris.');
 return m.lot([m.changer('stock',v=>[...v,...faits.map(x=>({id:nid(),name:x.name.slice(0,90),quantity:'',place:lieu(x.name),kind:'inconnue',date:''}))]),m.changer('courses',v=>v.filter(x=>!x.done))])}
const ajouterStock=(m,x)=>m.lot([m.changer('stock',v=>[...v,{id:nid(),name:x.name.trim(),quantity:x.quantity.trim(),place:x.place,kind:x.date?x.kind:'inconnue',date:x.date||''}])]);
const finirStock=(m,id,racheter)=>{const x=m.liste('stock').v.find(y=>y.id===id);if(!x)throw Error('Déjà retiré.');const ch=[m.changer('stock',v=>v.filter(y=>y.id!==id))];if(racheter)ch.push(m.changer('courses',v=>{const i=v.findIndex(y=>sansAccent(y.name)===sansAccent(x.name));return i>=0?v.map((y,j)=>j===i?{...y,done:false}:y):[...v,{id:nid(),group:rayon(x.name),name:x.name,done:false}]}));return m.lot(ch)};
const etatDate=(x,t)=>!x.date?{rang:9,texte:'Sans date'}:(n=>({rang:n<0?0:n<=2?1:n<=6?3:6,texte:n<0?(x.kind==='DLC'?'Date limite dépassée':'DDM dépassée, à vérifier'):n===0?'À manger aujourd’hui':n===1?'Encore demain':'Encore '+n+' jours',jours:n}))(ecart(t,x.date));
const CRENEAUX=['Petit déjeuner','Déjeuner','Dîner'];
function menu(m,B,t){const vide={date:lundi(t),portions:1,meals:Array.from({length:7},()=>['','',''])};const l=m.objet(K.menu,null,p=>p===null||(B?B.validPlan(p):!!p&&dateOK(p.date)&&Array.isArray(p.meals)&&p.meals.length===7));
 return{ok:l.ok,raw:l.raw,existe:!!l.v,plan:l.v||vide,offset:l.v?ecart(l.v.date,t):sem(t)}}
function placer(m,B,t,offset,slot,id){const e=menu(m,B,t);if(!e.ok)throw Error('Le menu enregistré est illisible. Il est laissé intact.');const plan=JSON.parse(JSON.stringify(e.plan));if(!plan.meals[offset])throw Error('Ce jour est hors du menu.');plan.meals[offset][slot]=id;if(!B.validPlan(plan))throw Error('Recette inconnue du menu.');return m.lot([{cle:K.menu,attendu:e.raw,raw:JSON.stringify(plan)}])}
// Semaine terminée : on repart d'une semaine vide ou de la même, au choix ; l'ancienne reste annulable.
function nouvelleSemaine(m,B,t,garder){const e=menu(m,B,t);if(!e.ok)throw Error('Le menu enregistré est illisible. Il est laissé intact.');const plan={date:lundi(t),portions:e.plan.portions,meals:garder?e.plan.meals:Array.from({length:7},()=>['','',''])};return m.lot([{cle:K.menu,attendu:e.raw,raw:JSON.stringify(plan)}])}
const recette=(B,id)=>B.recipes.find(r=>r[0]===id);
function manque(m,r){const st=m.liste('stock').v,co=m.liste('courses').v;return r[4].map(([nom,g])=>({nom,g,stock:st.some(x=>memeAliment(x.name,nom)),liste:co.some(x=>!x.done&&memeAliment(x.name,nom))}))}
function chercher(B,q,{chapitre='',minutes=0}={}){const w=sansAccent(q).split(/\s+/).filter(Boolean);return B.recipes.filter(r=>(!chapitre||r[2]===chapitre)&&(!minutes||r[3]<=minutes)&&w.every(x=>sansAccent(r[1]+' '+r[2]+' '+r[4].map(i=>i[0]).join(' ')).includes(x)))}
function avecMonStock(m,B,t){const st=m.liste('stock').v.filter(x=>!(x.kind==='DLC'&&x.date&&x.date<t));if(!st.length)return[];
 return B.recipes.map(r=>{let a=0,u=0;for(const[nom]of r[4]){const h=st.filter(x=>memeAliment(x.name,nom));if(h.length){a++;if(h.some(x=>x.date&&ecart(t,x.date)<=3))u++}}return{r,a,u,part:a/r[4].length}}).filter(x=>x.a>=2||x.u).sort((x,y)=>y.u-x.u||y.part-x.part||x.r[3]-y.r[3])}

/* ---------- collectes ---------- */
function collectes(m,C,t){let p;try{p=C.decode(m.getItem(K.collectes))}catch{return{mode:'illisible',prochaines:[]}}
 const s=p.mode==='manual'?C.manualSchedule(p.manual,t):p.mode==='official'?C.makeSchedule():[],f=C.upcoming(s,t);
 const sorties=m.objet(K.sorties,{},v=>v&&typeof v==='object'&&!Array.isArray(v)).v;
 return{mode:p.mode,pref:p,prochaines:['ordures','tri'].map(k=>f.find(x=>x.kind===k)).filter(Boolean).sort((a,b)=>a.date.localeCompare(b.date)).map(x=>({...x,quand:x.date===t?'matin':x.evening===t?'soir':'',sorti:sorties[x.kind]===x.date}))}}
function sortir(m,x){const l=m.objet(K.sorties,{});return m.lot([{cle:K.sorties,attendu:l.raw,raw:JSON.stringify({...l.v,[x.kind]:x.date})}])}
function reglerCollectes(m,C,p){if(!C.validPref(p))throw Error('Indique au moins une date et un rythme.');const raw=m.getItem(K.collectes);C.decode(raw);return m.lot([{cle:K.collectes,attendu:raw,raw:JSON.stringify(p)}])}

/* ---------- routines et récap de la semaine ---------- */
const routines=(m,R,t)=>{const s=R.read(m);if(!s)return{ok:false,du:[],faites:0};const c=new Set(s.state.checks.map(x=>x.id+'|'+x.day));const du=R.planned(s.state,t).map(r=>({id:r.id,nom:r.revision.name,minutes:r.revision.minutes,fait:c.has(r.id+'|'+t)}));return{ok:true,raw:s.raw,state:s.state,du,faites:du.filter(x=>x.fait).length}};
function agirRoutine(m,R,action,t){const avant=R.read(m);if(!avant)throw Error('Routines illisibles. Rien n’a été remplacé.');const apres=R.write(m,avant.raw,action,t);return()=>{if(m.getItem(R.KEY)!==apres.raw)throw Error('Déjà modifié depuis : annulation impossible.');avant.raw===null?m.removeItem(R.KEY):m.setItem(R.KEY,avant.raw)}}
function serie(R,state,id,t){const c=new Set(state.checks.filter(x=>x.id===id).map(x=>x.day)),r=state.rules.find(x=>x.id===id);let n=0,d=c.has(t)?t:plus(t,-1);for(let i=0;i<400;i++){const v=R.effective(r,d);if(!v)break;if(v.enabled&&v.days.includes(sem(d)+1)){if(!c.has(d))break;n++}d=plus(d,-1)}return n}
function recap(m,R,t,debut){const fin=plus(debut,6),r=routines(m,R,t),dans=d=>dateOK(d)&&d>=debut&&d<=fin;const w=r.ok?R.week(r.state,debut,t):null;
 const habitudes=r.ok?r.state.rules.map(x=>{const j=Array.from({length:7},(_,i)=>{const d=plus(debut,i),v=R.effective(x,d),p=!!v&&v.enabled&&v.days.includes(i+1);return{d,prevu:p,futur:d>t,fait:r.state.checks.some(c=>c.id===x.id&&c.day===d)}});return{id:x.id,nom:(R.effective(x,fin<t?fin:t)||x.revisions[0]).name,j}}).filter(x=>x.j.some(y=>y.prevu)):[];
 return{debut,fin,semaine:w,habitudes,taches:m.liste('taches').v.filter(x=>x.done&&dans(x.doneAt)),rdv:m.liste('agenda').v.filter(x=>dans(x.date))}}

/* ---------- agenda, anniversaires ---------- */
const prochainRdv=(m,t,h)=>m.liste('agenda').v.filter(x=>x.date>t||x.date===t&&(!x.time||x.time>=h)).sort((a,b)=>(a.date+(a.time||'00:00')).localeCompare(b.date+(b.time||'00:00')));
const retirerRdv=(m,id)=>m.lot([m.changer('agenda',v=>v.filter(x=>x.id!==id))]);
function anniversaires(m,t){return m.liste('anniversaires').v.map(x=>{const md='-'+String(x.month).padStart(2,'0')+'-'+String(x.day).padStart(2,'0');const an=a=>dateOK(a+md)?a+md:a+'-02-28';let d=an(t.slice(0,4));if(d<t)d=an(+t.slice(0,4)+1);return{nom:x.name,date:d,dans:ecart(t,d)}}).sort((a,b)=>a.dans-b.dans)}

/* ---------- météo (mêmes réglages et même format que daily-weather.js) ---------- */
const nb=(x,a,b)=>typeof x==='number'&&Number.isFinite(x)&&x>=a&&x<=b;
const placeOK=x=>x&&txt(x.label,100,1)&&nb(x.lat,-90,90)&&nb(x.lon,-180,180);
function lirePrevision(x,t){const d=x?.daily,c=x?.current;if(!d||!c||d.time?.[0]!==t||!nb(c.temperature_2m,-100,70)||!nb(d.temperature_2m_min?.[0],-100,70)||!nb(d.temperature_2m_max?.[0],-100,70)||!nb(d.precipitation_probability_max?.[0],0,100)||!Number.isInteger(c.weather_code))throw Error('Prévision indisponible');return{day:t,temp:c.temperature_2m,min:d.temperature_2m_min[0],max:d.temperature_2m_max[0],rain:d.precipitation_probability_max[0],code:c.weather_code}}
const ciel=c=>c===0?'Ciel clair':c<=2?'Éclaircies':c===3?'Couvert':c<=48?'Brouillard':c<=67?'Pluie':c<=77?'Neige':c<=82?'Averses':c<=86?'Averses de neige':'Orage';

/* ---------- réglages du prototype ---------- */
const BRAS=['todo','agenda','kitchen','maison','routines','sport','studio','jeux','budget','voyages','apprendre','collection','outils'];
// Les trois premiers bras sont prioritaires : grands, en bas, sous le pouce. Les anciens réglages (sans v:2) sont relus et complétés, jamais refusés.
const TRIO=['todo','kitchen','routines'],BLOCS=['afaire','cuisine','routines','repere','semaine'],CHOIX={vue:['tentacules','liste'],mouvement:['auto','vivant','calme'],teinte:['prune','abysse','braise','spectre'],ambiance:['heure','aube','jour','soir','nuit'],texte:['normal','grand'],main:['droite','gauche']};
const reglagesDefaut={v:2,bras:[...TRIO,'agenda','maison','studio','jeux','sport'],vue:'tentacules',mouvement:'auto',teinte:'prune',ambiance:'heure',texte:'normal',main:'droite',blocs:BLOCS,masques:[],astuce:true};
const unique=(a,base)=>Array.isArray(a)&&new Set(a).size===a.length&&a.every(x=>base.includes(x));
const reglagesOK=r=>!!r&&unique(r.bras,BRAS)&&r.bras.length>=3&&r.bras.length<=8&&Object.entries(CHOIX).every(([k,l])=>r[k]===undefined||l.includes(r[k]))&&(r.blocs===undefined||unique(r.blocs,BLOCS))&&(r.masques===undefined||unique(r.masques,BLOCS));
const completer=r=>{const x={...reglagesDefaut,...r};if(r.v!==2){x.bras=[...TRIO.filter(k=>r.bras.includes(k)),...r.bras.filter(k=>!TRIO.includes(k))];x.v=2}x.blocs=[...x.blocs,...BLOCS.filter(k=>!x.blocs.includes(k))];return x};
const reglages=m=>completer(m.objet(K.reglages,reglagesDefaut,reglagesOK).v);
function regler(m,delta){const v={...reglages(m),...delta};if(!reglagesOK(v))throw Error('Garde entre 3 et 8 tentacules.');return m.lot([{cle:K.reglages,attendu:m.getItem(K.reglages),raw:JSON.stringify(v)}])}
const echanger=(liste,a,b)=>liste.map(x=>x===a?b:x===b?a:x);

/* ---------- copie d'essai depuis un fichier du Coffre (V28) ou de Ma routine ---------- */
const COFFRE={tasks:'taches',events:'agenda',captures:'captures',jobs:'maison',maintenance:'entretiens',nextSession:'jeux',passions:'passions',pantry:'stock',meals:'repasDates',recipes:'recettes'};
function importer(m,texte,R,C){if(typeof texte!=='string'||texte.length>5e6)throw Error('Fichier trop lourd.');let x;try{x=JSON.parse(texte)}catch{throw Error('Ce fichier n’est pas un JSON lisible.')}
 const pris=[],ignores=[],ch=[];
 if(x?.format==='big-cthu-routine-v1'){if(!R.valid(x.state))throw Error('Routine invalide.');ch.push({cle:K.routine,attendu:m.getItem(K.routine),raw:JSON.stringify(x.state)});pris.push('Routines')}
 else if(x?.app==='big-cthu-v2-partial-backup'&&x.modules&&typeof x.modules==='object'){
  for(const[champ,v]of Object.entries(x.modules)){const nom=COFFRE[champ];if(nom&&listeOK(nom,v)){ch.push({cle:K[nom],attendu:m.getItem(K[nom]),raw:JSON.stringify(v)});pris.push(champ)}else if(champ==='collectes'&&C.validPref(v)){ch.push({cle:K.collectes,attendu:m.getItem(K.collectes),raw:JSON.stringify(v)});pris.push(champ)}else ignores.push(champ)}}
 else throw Error('Format non reconnu. Utilise un export du Coffre V28 ou de Ma routine.');
 if(!ch.length)throw Error('Aucun module utilisable dans ce fichier.');return{annuler:m.lot(ch),pris,ignores}}

const api={K,PREFIXE,GROUPES,LIEUX,CRENEAUX,BRAS,SOURCES,jour,heure,dateOK,plus,ecart,sem,lundi,fmt,humain,sansAccent,nid,listeOK,memoire,magasin,todo,faites,terminer,rouvrir,planifier,renommer,retirer,comprendre,decouper,ajouter,memeAliment,rayon,ajouterCourses,cocherCourse,rangerCourses,ajouterStock,finirStock,etatDate,menu,placer,nouvelleSemaine,recette,manque,chercher,avecMonStock,collectes,sortir,reglerCollectes,routines,agirRoutine,serie,recap,prochainRdv,retirerRdv,anniversaires,placeOK,lirePrevision,ciel,reglages,reglagesDefaut,regler,echanger,BLOCS,importer};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Noyau=api;
})(typeof globalThis!=='undefined'?globalThis:this);
