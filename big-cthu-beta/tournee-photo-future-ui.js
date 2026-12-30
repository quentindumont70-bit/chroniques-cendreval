// Device-only photo copy UI; original v2 backup crypto and additive restore stay unchanged.
(()=>{'use strict';
const by=id=>document.getElementById(id);
let busy=false,preview=null,lastVerified=null,lastGenerated=null,pendingCode=null,codeStore=null,screenEpoch=0;
const show=t=>{by('future-photo-status').textContent=t};
const exclude=d=>Object.entries(d).filter(([,n])=>n>0).map(([k,n])=>n+' '+({legacy:'ancienne(s) sans preuve',unreadable:'illisible(s)',orphan:'orpheline(s)',malformed:'anomalie(s)',locked:'non vérifiable(s)',mismatch:'identité divergente'}[k]||'non incluse(s)')).join(', ')||'aucune';
function copyIndicator(changed=false){
 if(changed){if(lastGenerated)lastGenerated.stale=true;if(lastVerified)lastVerified.stale=true}
 const parts=[];
 if(lastGenerated)parts.push('Fichier généré : '+lastGenerated.count+' photo(s), '+lastGenerated.excluded+' non incluse(s) · '+(lastGenerated.stale?'historique, à refaire après modification':lastGenerated.confirmed?'fichier relu ; garde-le en lieu sûr':'enregistrement à confirmer'));
 if(lastVerified)parts.push('Dernière copie photo contrôlée : '+lastVerified.at+' · '+lastVerified.count+' photo(s) vérifiée(s), '+lastVerified.excluded+' non incluse(s)'+(lastVerified.stale?' · à revérifier.':' · à cet instant, à revérifier après modification.'));
 const text=parts.join(' | ')||'Copie photo : non vérifiée dans cette session';
 for(const id of ['future-photo-confirmed','future-photo-confirmed-detail']){const el=by(id);if(el)el.textContent=text}
}
const excludedCount=x=>Object.values(x||{}).reduce((n,v)=>n+(Number(v)||0),0);
const fileHash=async text=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))),v=>v.toString(16).padStart(2,'0')).join('');
document.addEventListener?.('tournee-photo-copy-changed',()=>copyIndicator(true));
function context(){if(!secureBooted||!secureKey||secureConflictDetected||secureSavedGen!==secureGen)throw Error('Coffre non confirmé');return{cryptoKey:secureKey,patients:JSON.parse(secureState.tidel_Pl||'[]'),gen:secureGen,key:secureKey}}
const active=o=>secureKey===o.key&&secureGen===o.gen&&secureSavedGen===secureGen&&!secureConflictDetected;
function pass(){let value=by('future-photo-pass').value;by('future-photo-pass').value='';return value}
function reset(){preview=null;by('future-photo-apply').disabled=true;by('future-photo-pass').value=''}
function clearSetup(){pendingCode=null;by('future-photo-recovery-code').textContent='';by('future-photo-copy-result').textContent='';by('future-photo-code-kept').checked=false;by('future-photo-setup').hidden=true}
async function moduleAndStore(){const C=await import('./tournee-photo-backup-code.mjs');codeStore=codeStore||C.indexedDbPhotoCodeStore();return {C,store:codeStore}}
async function localCode(o){const {C,store}=await moduleAndStore();return C.readPhotoRecoveryCode(store,o.key)}
async function secretFor(o){const manual=pass();if(manual)return manual;const code=await localCode(o);if(!code)throw Error('Code absent');return code}
async function run(f){if(busy)return;busy=true;try{await f()}catch(e){reset();copyIndicator(true);show(String(e?.message||'').startsWith('Aucune nouvelle photo vérifiée')?'Aucune photo vérifiée à copier. Les anciennes photos restent sur cet appareil ; garde tes originaux. Aucun fichier créé.':'Opération non confirmée. Aucune suppression ni remplacement. Vérifie le fichier, le code et le coffre ; garde la copie précédente.')}finally{busy=false}}
function download(r){
 const u=URL.createObjectURL(new Blob([r.text],{type:'application/json'})),a=document.createElement('a');
 a.href=u;a.download='tournee-nouvelles-photos-chiffrees-'+new Date().toISOString().slice(0,10)+'.json';
 document.body.appendChild(a);a.click();setTimeout(()=>{a.remove();URL.revokeObjectURL(u)},30000)
}
async function makeCopy(o,secret){
 const epoch=screenEpoch;preview=null;by('future-photo-apply').disabled=true;show('Préparation et contrôle des photos…');
 const M=await import('./tournee-photo-future-backup.mjs'),r=await M.exportFuturePhotoBundle(o,secret);
 if(!active(o))throw Error('Contexte changé');
 const check=await M.verifyFuturePhotoCopy(r.text,secret,o);
 if(!active(o)||!check.matches||check.fileVerifiedCount!==r.photoCount||JSON.stringify(check.excluded)!==JSON.stringify(r.excluded))throw Error('Copie non cohérente');
 const digest=await fileHash(r.text);if(!active(o))throw Error('Contexte changé');if(epoch!==screenEpoch)return;
 download(r);lastGenerated={count:r.photoCount,excluded:excludedCount(r.excluded),digest,confirmed:false,stale:false};copyIndicator();
 show('Fichier généré et contrôlé : '+r.photoCount+' photo(s) vérifiée(s). Enregistre-le dans Fichiers privé. Le téléchargement seul ne confirme pas sa conservation hors de Tournée. Exclues et conservées localement : '+exclude(r.excluded)+'.');
}
by('future-photo-auto-save').addEventListener('click',()=>run(async()=>{
 if(pendingCode){by('future-photo-setup-heading').focus();return}
 const epoch=screenEpoch,o=context(),{C,store}=await moduleAndStore();let code;
 try{code=await C.readPhotoRecoveryCode(store,o.key)}catch{show('Code local déjà présent mais non vérifiable. Aucun nouveau code créé. Utilise ton code de secours dans « Vérification, anciennes copies et restauration ».');return}
 if(!active(o))throw Error('Contexte changé');if(epoch!==screenEpoch)return;
 if(code){await makeCopy(o,code);return}
 pendingCode={code:C.generatePhotoRecoveryCode(),o};by('future-photo-recovery-code').textContent=pendingCode.code;by('future-photo-setup').hidden=false;by('future-photo-setup-heading').focus();
}));
by('future-photo-copy-code').addEventListener('click',async()=>{
 if(!pendingCode||!active(pendingCode.o))return;
 try{await navigator.clipboard.writeText(pendingCode.code);by('future-photo-copy-result').textContent='Code copié. Colle-le dans ton gestionnaire de mots de passe, pas dans un message.'}catch{by('future-photo-copy-result').textContent='Copie indisponible : sélectionne le code et conserve-le indépendamment de l’iPhone.'}
});
by('future-photo-code-cancel').addEventListener('click',clearSetup);
by('future-photo-code-activate').addEventListener('click',()=>run(async()=>{
 const p=pendingCode;if(!p||!active(p.o)||!by('future-photo-code-kept').checked){show('Conserve le code indépendamment de l’iPhone puis coche la confirmation.');return}
 const {C,store}=await moduleAndStore();try{await C.activatePhotoRecoveryCode(store,p.o.key,p.code,true,()=>active(p.o)&&pendingCode===p)}catch{clearSetup();show('Activation non confirmée. Ne considère pas ce nouveau code comme actif ; aucun code existant n’a été remplacé. Réessaie la sauvegarde.');return}
 if(pendingCode!==p)return;clearSetup();show('Code de secours activé. Les prochaines sauvegardes ne demandent aucune phrase.');
 await makeCopy(p.o,p.code);
}));
by('future-photo-export').addEventListener('click',()=>run(async()=>{const secret=pass(),o=context();await makeCopy(o,secret)}));
by('future-photo-verify').addEventListener('click',()=>run(async()=>{
 const o=context(),secret=await secretFor(o),file=by('future-photo-file').files?.[0];if(!file||file.size>25*1024*1024)throw Error('Fichier invalide');
 const M=await import('./tournee-photo-future-backup.mjs'),text=await file.text(),r=await M.verifyFuturePhotoCopy(text,secret,o);if(!active(o))throw Error('Contexte changé');
 if(r.matches){const digest=await fileHash(text);if(!active(o))throw Error('Contexte changé');if(lastGenerated&&!lastGenerated.stale&&lastGenerated.digest===digest)lastGenerated.confirmed=true;lastVerified={at:new Date().toLocaleString('fr-FR',{dateStyle:'short',timeStyle:'short'}),count:r.fileVerifiedCount,excluded:excludedCount(r.excluded),stale:false};copyIndicator()}else copyIndicator(true);
 show(r.matches?'Copie contrôlée à cet instant : '+r.fileVerifiedCount+' photo(s) vérifiée(s) correspondent exactement. Exclues du coffre : '+exclude(r.excluded)+'. Garde le fichier indépendant protégé ; vérifie une nouvelle copie après de nouvelles prises.':'Copie différente : '+r.fileVerifiedCount+' dans le fichier, '+r.currentVerifiedCount+' photo(s) vérifiée(s) actuellement. Crée une nouvelle copie, sans supprimer l’ancienne.');
}));
by('future-photo-reuse-code').addEventListener('click',()=>run(async()=>{
 const o=context(),secret=pass(),file=by('future-photo-file').files?.[0],{C,store}=await moduleAndStore();
 if(!C.validPhotoRecoveryCode(secret)||!file||file.size>25*1024*1024)throw Error('Code ou fichier invalide');
 if(await store.get()!=null){show('Un code local existe déjà ; aucun remplacement. Tu peux toujours lire ta copie avec son code de secours.');return}
 const M=await import('./tournee-photo-future-backup.mjs'),r=await M.verifyFuturePhotoCopy(await file.text(),secret,o);
 if(!active(o)||!r.matches){show('Copie non identique aux photos actuelles. Restaure les ajouts utiles puis vérifie, sans supprimer ni remplacer.');return}
 if(!confirm('Conserves-tu déjà ce code de secours indépendamment de cet iPhone ?'))return;
 await C.activatePhotoRecoveryCode(store,o.key,secret,true,()=>active(o));show('Code existant activé sur cet appareil sans remplacement. Les prochaines sauvegardes ne demanderont aucune phrase.');
}));
by('future-photo-preview').addEventListener('click',()=>run(async()=>{
 preview=null;by('future-photo-apply').disabled=true;const o=context(),secret=await secretFor(o),file=by('future-photo-file').files?.[0];if(!file||file.size>25*1024*1024)throw Error('Fichier invalide');
 const M=await import('./tournee-photo-future-backup.mjs'),p=await M.previewFuturePhotoRestore(await file.text(),secret,o);if(!active(o))throw Error('Contexte changé');preview={file,o,p};by('future-photo-apply').disabled=false;
 show(p.add+' photo(s) à ajouter, '+p.identical+' identique(s). Vérifie les fiches ; si nécessaire ressaisis le code puis confirme. Aucune ancienne photo remplacée.');
}));
by('future-photo-apply').addEventListener('click',()=>run(async()=>{
 const v=preview,o=context(),secret=await secretFor(o);reset();if(!v||!active(v.o)||by('future-photo-file').files?.[0]!==v.file)throw Error('Prévisualisation expirée');
 const M=await import('./tournee-photo-future-backup.mjs'),r=await M.restoreFuturePhotoBundle(await v.file.text(),secret,{...v.o,isContextValid:()=>active(v.o)},{...v.p,approved:true});if(r.added>0)copyIndicator(true);
 show(r.added+' photo(s) nouvelle(s) ajoutée(s), '+r.identical+' inchangée(s). Aucun autre dossier modifié.');if(typeof tqEnsureLocalPhotos==='function')await tqEnsureLocalPhotos(true);
}));
by('future-photo-file').addEventListener('change',reset);
by('tour-recovery-close').addEventListener('click',()=>{screenEpoch++;reset();clearSetup()});
})();
