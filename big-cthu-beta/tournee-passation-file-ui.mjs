import {makePassationPdf} from './tournee-passation-pdf.mjs';
// DOM controls for the local encrypted replacement dossier. No remote storage.
import {makePassationFile,openPassationFile,MAX_FILE_BYTES} from './tournee-passation-file-v1.mjs';
function node(parent,tag,text){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;parent.append(n);return n}
function button(parent,text){const b=node(parent,'button',text);b.type='button';b.className='btn ghost';return b}
function inputLabel(parent,text,type){const l=node(parent,'label',text),i=node(l,'input');i.type=type;i.style.display='block';i.style.width='100%';return i}
export function mountPassationFileExport(host,{packet,valid,partial=false,validateFresh=async()=>true}){
 const count=Object.values(packet.photos).reduce((n,L)=>n+L.length,0);
 const pdfTitle=node(host,'h4','PDF daté · prêt à ouvrir');
 node(host,'p','Le PDF s’ouvre dans un lecteur PDF, sans ChatGPT. Il n’est pas chiffré par lui-même : privilégie la messagerie professionnelle sécurisée (MonSisra/MSSanté) et vérifie le destinataire autorisé. Évite les liens publics, messageries ordinaires et sauvegardes non sécurisées.');
 const pdfState=node(host,'p','Vérification du document…');pdfState.setAttribute('role','status');
 // Décor désactivable avant d'enregistrer.
 let zen=true;
 const zenLabel=node(host,'label'),zenBox=node(zenLabel,'input');zenBox.type='checkbox';zenBox.checked=zen;node(zenLabel,'span',' 🍃 Ambiance zen (accueil, feuilles, proverbes)');
 try{let pdf;const build=()=>{pdf=makePassationPdf(packet,{zen});pdfState.textContent='PDF prêt · '+pdf.patients+' fiche(s) · '+pdf.photos+' photo(s) · '+pdf.pages+' pages. Aucun envoi effectué.'};build();
  zenBox.onchange=()=>{zen=zenBox.checked;try{build()}catch(e){pdfState.textContent=e.message||'PDF non créé.'}};
  const freshPdf=async()=>{try{if(!host.isConnected||!valid()||!await validateFresh())throw Error('Source modifiée : ferme et génère à nouveau. Aucun PDF transmis.');return host.isConnected&&valid()}catch(e){pdfState.textContent=e.message;return false}};
  const savePdf=button(host,'Enregistrer le PDF');savePdf.onclick=async()=>{if(!await freshPdf())return;const u=URL.createObjectURL(new Blob([pdf.bytes],{type:'application/pdf'}));const a=document.createElement('a');a.href=u;a.download=pdf.filename;a.rel='noopener';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000)};
  // Native share requires a live user gesture; use saved PDF in MonSisra when the
  // device does not allow an async verification before navigator.share.
  if(typeof File==='function'&&navigator.share&&navigator.canShare){const makeFile=()=>new File([pdf.bytes],pdf.filename,{type:'application/pdf'});if(navigator.canShare({files:[makeFile()]})){const share=button(host,'Partager le PDF vers la messagerie sécurisée…');share.onclick=async()=>{if(!await freshPdf())return;try{await navigator.share({files:[makeFile()],title:'Passation de tournée'})}catch{pdfState.textContent='Partage non confirmé. Enregistre le PDF puis joins-le dans la messagerie professionnelle.'}}}}
 }catch(e){pdfState.textContent=e.message||'PDF non créé.'}
 const title=node(host,'h4','Alternative · dossier chiffré');
 node(host,'p','Ce dossier conserve les '+count+' photo(s) sélectionnée(s), sans les réduire une seconde fois. '+(partial?'La sélection est partielle ; des photos restent exclues. ':'')+'Le fichier chiffré et son code doivent être transmis séparément à la personne autorisée, par un canal adapté. Le lien d’ouverture seul ne contient aucune donnée. Ce n’est ni un accès nominatif, ni une synchronisation, ni un hébergement HDS.');
 const make=button(host,'Préparer le dossier et son code');
 const status=node(host,'p','Rien n’a été envoyé.');status.setAttribute('role','status');
 const output=node(host,'div');
 const live=()=>host.isConnected&&valid();
 let generation=0;
 make.onclick=async()=>{
  if(!live())return;
  const mine=++generation;make.disabled=true;output.replaceChildren();status.textContent='Préparation locale…';
  try{
   if(!await validateFresh())throw Error('Source modifiée : ferme et génère à nouveau.');
   const r=await makePassationFile(packet);
   if(!live()||mine!==generation)return;
   status.textContent='Dossier préparé et vérifié · '+r.patients+' fiche(s) · '+r.photos+' photo(s). Garde le code en dehors du fichier.';
   const save=button(output,'Enregistrer le fichier chiffré dans Fichiers');
   save.onclick=async()=>{
    if(!live()||mine!==generation)return;
    try{if(!await validateFresh())throw Error('Source modifiée. Génère à nouveau.')}catch(e){status.textContent=e.message;return}
    if(!live()||mine!==generation)return;
    const url=URL.createObjectURL(new Blob([r.bytes],{type:'application/octet-stream'}));
    const a=document.createElement('a');a.href=url;a.download=r.filename;a.rel='noopener';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
    status.textContent='Téléchargement demandé. Vérifie que le fichier est présent dans Fichiers. Aucun envoi effectué.';
   };
   const show=button(output,'Afficher le code séparé');
   const code=node(output,'input');code.type='text';code.readOnly=true;code.autocomplete='off';code.spellcheck=false;code.hidden=true;code.setAttribute('aria-label','Code séparé du dossier');
   show.onclick=()=>{if(!live()||mine!==generation)return;code.hidden=!code.hidden;code.value=code.hidden?'':r.code;show.textContent=code.hidden?'Afficher le code séparé':'Masquer le code';if(!code.hidden){code.focus();code.select()}};
   const copy=button(output,'Copier uniquement le code');
   copy.onclick=async()=>{if(!live()||mine!==generation)return;try{await navigator.clipboard.writeText(r.code);status.textContent='Code copié. Transmets-le séparément au destinataire autorisé.'}catch{code.hidden=false;code.value=r.code;code.focus();code.select();status.textContent='Sélectionne et copie le code.'}};
   const openURL=new URL(location.href);openURL.hash='';openURL.search='?passation-fichier=1';
   const base=node(output,'input');base.readOnly=true;base.value=openURL.href;base.setAttribute('aria-label','Lien public ouvrant le dossier local');base.style.width='100%';
   const copyLink=button(output,'Copier le lien d’ouverture (aucune donnée)');
   copyLink.onclick=async()=>{if(!live()||mine!==generation)return;try{await navigator.clipboard.writeText(openURL.href);status.textContent='Lien d’ouverture copié. Il ne contient ni le dossier ni son code.'}catch{base.focus();base.select()}};
   node(output,'p','Après la période, l’application refuse le dossier. Cela ne peut pas retirer une copie déjà reçue : vérifier l’identité du destinataire et lui demander de supprimer le fichier à la fin.');
  }catch(e){if(live())status.textContent=e.message||'Dossier non préparé.'}finally{if(live())make.disabled=false}
 };
 return title;
}
export function mountPassationFileOpen(host,{onOpen}){
 const title=node(host,'h1','Ouvrir une passation chiffrée');title.tabIndex=-1;
 node(host,'p','Ouvre uniquement le fichier reçu du titulaire autorisé. Le code séparé reste dans cet appareil, n’est pas envoyé et n’est pas conservé. Lecture seule, sans modifier une Tournée locale.');
 const file=inputLabel(host,'Fichier chiffré reçu','file');file.accept='.tournee,application/octet-stream';
 const code=inputLabel(host,'Code reçu séparément','password');code.autocomplete='off';code.spellcheck=false;code.maxLength=60;
 const go=button(host,'Ouvrir en lecture seule');
 const status=node(host,'p','Aucun dossier ouvert.');status.setAttribute('role','status');
 let busy=false;
 go.onclick=async()=>{
  if(busy||!host.isConnected)return;
  const f=file.files?.[0],value=code.value;
  if(!f||f.size>MAX_FILE_BYTES){status.textContent='Sélectionne un dossier chiffré de 25 Mo maximum.';return}
  busy=true;go.disabled=file.disabled=code.disabled=true;status.textContent='Vérification locale du fichier…';
  try{
   const g=await openPassationFile(await f.arrayBuffer(),value);
   if(!host.isConnected)return;
   code.value='';file.value='';onOpen(g);
  }catch(e){if(host.isConnected)status.textContent=e.message||'Dossier non ouvert.'}finally{if(host.isConnected){go.disabled=file.disabled=code.disabled=false;busy=false}}
 };
 title.focus();
}
