import {decodeLocalLot,localCandidates,associate,checkAssociation,canCommit,commitLocalLot,summarize,retryAssociation,discardAssociation,releaseLot} from './tournee-photo-lot.mjs';
// All UI data remains in the caller's local DOM/memory. No upload or inference.
export function mountPhotoLot(host,{getPatients,contextValid,decode,write,onClose,onProtect,afterCommit}){
 let disposed=false,busy=false,decoding=false,savedAny=false,selection=0,rows=[];
 const guard=()=>!disposed&&host.isConnected&&contextValid();
 const add=(p,t,v)=>{const n=document.createElement(t);if(v!==undefined)n.textContent=v;p.append(n);return n};
 const root=add(host,'section');root.className='blk';
 const heading=add(root,'h3','Ajouter plusieurs photos');heading.id='tour-photo-lot-title';heading.tabIndex=-1;
 add(root,'p','Choisis uniquement les photos d’accès et de lieux depuis Photos ou Fichiers. Elles restent ici, sur cet appareil, et seront proposées aux remplaçants autorisés de la période. Ne sélectionne pas une plaie ou un dossier médical. Vérifie la fiche pour chaque image. Aucun nom ne sera deviné.');
 add(root,'p','Le JPEG réduit de la Tournée est enregistré; les fichiers d’origine restent dans Photos/Fichiers.');
 const sel=add(root,'label','Sélectionner plusieurs images');const input=add(sel,'input');input.type='file';input.multiple=true;input.accept='image/*';input.style.display='block';input.style.maxWidth='100%';
 const status=add(root,'p','Aucun fichier sélectionné.');status.setAttribute('role','status');
 const list=add(root,'div');
 const actions=add(root,'div');actions.className='acts';
 const commit=add(actions,'button','Enregistrer les photos confirmées');commit.type='button';commit.className='btn';commit.disabled=true;
 const close=add(actions,'button','Fermer');close.type='button';close.className='btn ghost';
 const next=add(actions,'button','Nouveau lot');next.type='button';next.className='btn ghost';next.hidden=true;
 const protect=add(actions,'button','Protéger mes nouvelles photos');protect.type='button';protect.className='btn';protect.hidden=true;protect.disabled=true;protect.style.display='none';
 const protectNote=add(root,'p','');protectNote.className='sub';protectNote.hidden=true;protectNote.style.display='none';
 function refreshSummary(){
  const s=summarize(rows),discarded=rows.filter(r=>r.state==='discarded').length;
  input.disabled=busy||decoding||rows.length>0;
  close.disabled=busy;next.hidden=busy||decoding||!rows.length||s.remaining>0;
  if(s.saved>0)savedAny=true;
  protect.hidden=!savedAny||typeof onProtect!=='function';protect.style.display=protect.hidden?'none':'';protect.disabled=protect.hidden||busy||decoding||!guard();
  protectNote.hidden=protect.hidden||!s.remaining;protectNote.style.display=protectNote.hidden?'none':'';protectNote.textContent=s.remaining?'Les '+s.remaining+' photo(s) non enregistrée(s) restent dans Photos/Fichiers. Ouvrir la protection ferme cette sélection.':'';
  commit.disabled=!guard()||busy||decoding||!canCommit(rows);
  commit.textContent='Enregistrer '+rows.filter(r=>(r.state==='ready'||r.state==='failed')&&r.verified).length+' photo(s) confirmée(s)';
  if(rows.length)status.textContent=s.total+' sélectionnée(s) · '+s.saved+' enregistrée(s) · '+s.duplicate+' doublon(s) dans le lot · '+s.uncertain+' écriture(s) incertaine(s) · '+s.failed+' erreur(s) · '+discarded+' exclue(s) · '+s.remaining+' à traiter.';
 }
 function render(){
  list.replaceChildren();const candidates=localCandidates(getPatients());
  if(!candidates.length&&rows.some(r=>r.state==='ready'||r.state==='failed'))add(list,'p','Aucune fiche identifiable sans ambiguïté. Ouvre ou corrige la fiche titulaire, puis recommence.');
  for(const row of rows){
   const section=add(list,'section');section.className='blk';add(section,'h4','Photo '+row.index);
   if(row.url){const img=add(section,'img');img.src=row.url;img.alt='Aperçu local de la photo '+row.index;img.style.maxWidth='100%';img.style.maxHeight='240px';}
   const state=add(section,'p',row.message||'Associe cette photo à sa fiche.');
   if(row.state==='ready'||row.state==='failed'){
    if(row.state==='failed'){
     const retry=add(section,'button','Vérifier à nouveau cette association');retry.type='button';retry.className='btn ghost';retry.onclick=()=>{retryAssociation(row);render()};
    }else{
     const label=add(section,'label','Choisis la fiche (nom et adresse)');const select=add(label,'select');select.style.width='100%';select.style.minHeight='44px';
     const initial=add(select,'option','Sélection obligatoire');initial.value='';
     for(const p of candidates){const option=add(select,'option',p.n+' · '+p.a);option.value=p.id;}
     select.value=row.target?.id||'';
     const verifiedLabel=add(section,'label','');const checkbox=add(verifiedLabel,'input');checkbox.type='checkbox';checkbox.disabled=!row.target;checkbox.checked=row.verified;verifiedLabel.append(document.createTextNode(' Je confirme que cette photo correspond à cette fiche.'));
     select.addEventListener('change',()=>{associate(row,candidates.find(p=>p.id===select.value)||null);checkbox.checked=false;checkbox.disabled=!row.target;state.textContent=row.target?'Vérifie cette identité avant de confirmer.':'Associe cette photo à sa fiche.';refreshSummary()});
     checkbox.addEventListener('change',()=>{checkAssociation(row,checkbox.checked);refreshSummary()});
    }
    const discard=add(section,'button','Exclure cette image');discard.type='button';discard.className='btn ghost';discard.onclick=()=>{discardAssociation(row);render()};
   }
  }
  refreshSummary();
 }
 input.addEventListener('change',async()=>{
  if(decoding||busy||rows.length||!guard())return;
  const files=Array.from(input.files||[]);input.value='';if(!files.length)return;
  decoding=true;const token=++selection;input.disabled=true;commit.disabled=true;status.textContent='Préparation locale des images…';
  try{
   rows=await decodeLocalLot(files,{decode,guard:()=>guard()&&token===selection});
   if(!guard()||token!==selection){releaseLot(rows);rows=[];return}render();
  }catch(e){if(guard())status.textContent=e.message||'Sélection impossible.'}
  finally{decoding=false;if(guard()){input.disabled=rows.length>0;refreshSummary()}}
 });
 commit.onclick=async()=>{
  if(busy||decoding||!guard()||!canCommit(rows))return;
  busy=true;for(const control of list.querySelectorAll('input,select,button'))control.disabled=true;
  refreshSummary();status.textContent='Enregistrement local en cours…';
  try{
   const report=await commitLocalLot(rows,{getPatients,guard,write,onProgress:()=>{const s=summarize(rows);status.textContent=s.saved+' enregistrée(s), '+s.failed+' refusée(s), '+s.uncertain+' incertaine(s).'}});
   if(!disposed){render();status.textContent=report.saved+' photo(s) enregistrée(s) · '+report.duplicate+' doublon(s) évité(s) · '+report.uncertain+' écriture(s) incertaine(s) · '+report.failed+' erreur(s). Les fichiers d’origine sont conservés.'}
   if((report.saved||report.uncertain)&&guard())await afterCommit(report);
  }catch(e){if(!disposed)status.textContent=e.message||'Enregistrement interrompu; vérifie le rapport.'}
  finally{busy=false;if(!disposed){render();refreshSummary()}}
 };
 const dispose=()=>{disposed=true;selection++;releaseLot(rows);rows=[];root.replaceChildren()};
 close.onclick=()=>{if(busy)return;dispose();onClose()};
 protect.onclick=()=>{if(busy||decoding||!savedAny||!guard()||typeof onProtect!=='function')return;dispose();onProtect()};
 next.onclick=()=>{if(busy||decoding)return;releaseLot(rows);rows=[];render();status.textContent='Prêt pour une nouvelle sélection.';input.focus()};
 heading.focus();
 return{dispose,isBusy:()=>busy};
}
