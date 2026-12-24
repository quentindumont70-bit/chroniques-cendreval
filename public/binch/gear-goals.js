/* La Binch · cibles de butin personnelles, observation du relevé en lecture seule. */
(()=>{'use strict';
const KEY='binch.gear.goals.v1',MAX=100,MAX_TOTAL=400,ROLES=['Ours / Tank','Félin / DPS','Polyvalent','Autre'],STATES=['À viser','Obtenu','Archivé'],PRIORITIES=['Haute','Normale'];
const norm=x=>String(x??'').trim().normalize('NFC').toLocaleLowerCase('fr');
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k)?o[k]:undefined;
function identity(profile){
 const parts=globalThis.BINCH_GEAR_TRANSITION.identity(profile);
 return parts?encodeURIComponent(JSON.stringify(parts)):null;
}
function validKey(parts,k){
 if(!Array.isArray(parts)||![2,4].includes(parts.length)||!parts.every(x=>typeof x==='string'&&x.trim()))return false;
 if(parts.length===2)return parts.every(x=>norm(x)===x&&x.length<=80)&&encodeURIComponent(JSON.stringify(parts))===k;
 return identity({data:{pseudo:parts[0],realm:parts[1]},race:parts[2],classe:parts[3]})===k;
}
function validEntry(x){
 return !!x&&typeof x.id==='string'&&/^[a-z0-9-]{1,60}$/.test(x.id)&&typeof x.name==='string'&&x.name.trim()&&x.name.length<=100&&(x.itemId===null||Number.isSafeInteger(x.itemId)&&x.itemId>0&&x.itemId<=999999999)&&ROLES.includes(x.role)&&STATES.includes(x.state)&&PRIORITIES.includes(x.priority)&&typeof x.source==='string'&&x.source.length<=220;
}
function parse(raw){
 if(raw===null)return {version:1,characters:{}};
 if(typeof raw!=='string'||raw.length>200000)throw Error('Liste trop volumineuse');
 const s=JSON.parse(raw);
 if(!s||s.version!==1||!s.characters||typeof s.characters!=='object'||Array.isArray(s.characters))throw Error('Liste illisible');
 const groups=Object.entries(s.characters);let total=0;
 for(const [k,rows] of groups){let pair;try{pair=JSON.parse(decodeURIComponent(k))}catch{throw Error('Identité invalide')}
  if(!validKey(pair,k)||!Array.isArray(rows)||rows.length>MAX||!rows.every(validEntry)||new Set(rows.map(x=>x.id)).size!==rows.length)throw Error('Liste illisible');
  total+=rows.length;
 }
 if(total>MAX_TOTAL)throw Error('Liste trop volumineuse');
 return s;
}
function change(raw,char,action,x){
 const s=parse(raw);if(!char)throw Error('Personnage non confirmé');const rows=own(s.characters,char)||[];let next;
 if(action==='add'||action==='edit'){
  if(!validEntry(x)||action==='add'&&rows.some(r=>r.id===x.id)||action==='edit'&&!rows.some(r=>r.id===x.id))throw Error('Cible invalide');
  if(rows.some(r=>r.id!==x.id&&r.role===x.role&&(x.itemId!==null&&r.itemId===x.itemId||norm(r.name)===norm(x.name))))throw Error('Cible déjà présente pour ce rôle');
  next=action==='add'?[...rows,x]:rows.map(r=>r.id===x.id?{...r,...x}:r);
 }else if(action==='delete'){if(!rows.some(r=>r.id===x))throw Error('Cible absente');next=rows.filter(r=>r.id!==x)}
 else throw Error('Action inconnue');
 const out={...s,characters:{...s.characters,[char]:next}};parse(JSON.stringify(out));return out;
}
function persist(storage,expected,char,action,x){
 if(storage.getItem(KEY)!==expected)throw Error('Liste modifiée dans un autre onglet');
 const raw=JSON.stringify(change(expected,char,action,x));storage.setItem(KEY,raw);
 if(storage.getItem(KEY)!==raw)throw Error('Écriture non confirmée');return raw;
}
function observation(goal,capture){
 if(!goal.itemId)return 'manual';
 if(!capture?.ok)return 'unknown';
 if(capture.equipment.some(x=>x.id===goal.itemId))return 'equipped';
 if(capture.bag?.get(goal.itemId)>0)return 'bag';
 return 'not-confirmed';
}
function filter(rows,role,state,query,observed,capture){
 const terms=norm(query).split(/\s+/).filter(Boolean);
 return rows.filter(x=>(!role||x.role===role)&&(!state||x.state===state)&&terms.every(t=>norm([x.name,x.source,x.itemId??''].join(' ')).includes(t))&&(!observed||['equipped','bag'].includes(observation(x,capture)))).slice().sort((a,b)=>Number(b.priority==='Haute')-Number(a.priority==='Haute')||a.name.localeCompare(b.name,'fr'));
}
if(typeof module!=='undefined'&&module.exports){module.exports={KEY,identity,validEntry,parse,change,persist,observation,filter};return}
const $=id=>document.getElementById(id),read=(k,f)=>{try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}};
const labels={manual:'ID non renseigné : vérification manuelle',unknown:'Import non confirmé',equipped:'Observé parmi les pièces équipées',bag:'Observé dans les sacs','not-confirmed':'Présence non confirmée dans le relevé'};
function mount(){
 const host=$('binch-gear-transition');if(!host||$('binch-gear-goals'))return;
 const el=document.createElement('details');el.id='binch-gear-goals';el.className='panel section';
 el.innerHTML='<summary>🎯 Cibles d’équipement et de butin</summary><p class="muted">Ta liste de chasse par personnage et royaume. Ajoute les objets que tu veux réellement obtenir ou tester. Un ID WoW facultatif permet de comparer au dernier import sans recherche ni attribution automatique.</p><p id="gg-character"></p>'+
 '<div class="gg-fields"><label>Nom de l’objet<input id="gg-name" maxlength="100" placeholder="Nom à vérifier en jeu"></label><label>ID exact (facultatif)<input id="gg-item" type="text" inputmode="numeric" maxlength="9"></label><label>Rôle<select id="gg-role"></select></label><label>Priorité<select id="gg-priority"></select></label><label>Statut<select id="gg-state"></select></label><label>Provenance / note<input id="gg-source" maxlength="220" placeholder="Donjon, quête, métier…"></label></div>'+
 '<div class="gg-actions"><button type="button" id="gg-save">Ajouter la cible</button><button type="button" id="gg-cancel">Annuler le brouillon</button></div><p id="gg-status" role="status" aria-live="polite"></p>'+
 '<div class="gg-fields"><label>Rôle affiché<select id="gg-filter-role"></select></label><label>Statut affiché<select id="gg-filter-state"></select></label><label>Rechercher<input id="gg-query" type="search" maxlength="100"></label><label class="gg-check"><input id="gg-observed" type="checkbox"> Seulement les ID observés dans le relevé</label></div><p id="gg-capture" class="muted"></p><p id="gg-summary"></p><div id="gg-list"></div>'+
 '<div class="gg-actions"><button type="button" id="gg-copy">Préparer la liste de chasse affichée</button></div><label id="gg-copybox" hidden>Résumé à copier<textarea id="gg-copytext" readonly rows="6"></textarea></label><p class="muted">« Observé » ne signifie pas encore obtenu dans ton suivi : confirme toi-même le statut. Un import incomplet ou ancien n’est jamais une preuve d’absence. Aucune action dans WoW.</p>';
 host.after(el);
 const profile=()=>read('grimoire.hub.v3',{}),capture=()=>globalThis.BINCH_GEAR_TRANSITION?.observed(profile(),localStorage)||{ok:false};
 let state=parse(null),raw=null,bad=false,editing=null,dirty=false,stale=false,formChar=null,renderedChar=null,renderedCapture=null;
 const status=t=>{$('gg-status').textContent=t};
 function node(tag,text){const n=document.createElement(tag);n.textContent=text;return n}
 function options(id,values,empty){const e=$(id);if(empty){const o=node('option',empty);o.value='';e.append(o)}for(const v of values){const o=node('option',v);o.value=v;e.append(o)}}
 options('gg-role',ROLES);options('gg-state',STATES);options('gg-priority',PRIORITIES);options('gg-filter-role',ROLES,'Tous les rôles');options('gg-filter-state',STATES,'Tous les statuts');$('gg-filter-state').value='À viser';
 function load(){try{const next=localStorage.getItem(KEY);state=parse(next);raw=next;bad=false;return true}catch{state=parse(null);bad=true;status('Liste illisible : aucune écriture autorisée.');return false}}
 function clear(){editing=null;dirty=false;stale=false;formChar=identity(profile());for(const k of ['name','item','source'])$('gg-'+k).value='';$('gg-role').value=ROLES[0];$('gg-state').value=STATES[0];$('gg-priority').value='Normale'}
 function view(){const char=identity(profile()),rows=char?own(state.characters,char)||[]:[],c=capture();return {char,rows,c,visible:filter(rows,$('gg-filter-role').value,$('gg-filter-state').value,$('gg-query').value,$('gg-observed').checked,c)}}
 function render(){
  const {char,rows,c,visible}=view(),p=profile();renderedChar=char;renderedCapture=JSON.stringify(c.last||null);const mismatched=formChar!==char;
  $('gg-character').textContent=char?'Personnage : '+p.data.pseudo+' · '+p.data.realm+' · '+p.race+' · '+p.classe:'Renseigne le nom, le royaume, la race et la classe.';
  if(char&&own(state.characters,encodeURIComponent(JSON.stringify([norm(p.data.pseudo),norm(p.data.realm)]))))
   $('gg-character').textContent+=' · Anciennes cibles conservées à part, race et classe inconnues.';
  $('gg-capture').textContent=c.ok?(c.parked?'Archive locale · ':'')+window.BinchCapture.label(window.BinchCapture.state(c.last))+(c.bag?' · sacs exploitables':' · sac non confirmé'):'Dernier relevé indisponible ou identité non confirmée.';
  $('gg-summary').textContent=rows.filter(r=>r.state==='À viser').length+' cible(s) à viser · '+rows.filter(r=>r.state==='Obtenu').length+' obtenue(s) notée(s) · '+visible.length+' affichée(s).';
  $('gg-save').disabled=bad||!char||stale||mismatched;$('gg-save').textContent=editing?'Enregistrer la modification':'Ajouter la cible';$('gg-cancel').disabled=!dirty&&!editing&&!stale;
  $('gg-copy').disabled=bad||!char||!visible.some(r=>r.state==='À viser');$('gg-copybox').hidden=true;$('gg-copytext').value='';
  const list=$('gg-list');list.replaceChildren();
  if(!visible.length)list.append(node('p','Aucune cible dans ce filtre.'));
  for(const x of visible){const card=node('article','');card.className='gg-card';card.append(node('h3',x.name),node('p',x.role+' · '+x.priority+' · '+x.state),node('p',labels[observation(x,c)]+(x.itemId?' · ID '+x.itemId:'')));if(x.source)card.append(node('p',x.source));
   const row=node('div','');row.className='gg-actions';const button=(txt,fn)=>{const b=node('button',txt);b.type='button';b.disabled=bad||dirty||stale;b.onclick=fn;row.append(b)};
   button('Modifier',()=>{if(dirty||bad||identity(profile())!==char)return;if(localStorage.getItem(KEY)!==raw){load();render();status('Liste actualisée, recommence.');return}editing=x.id;dirty=true;formChar=char;$('gg-name').value=x.name;$('gg-item').value=x.itemId??'';$('gg-role').value=x.role;$('gg-state').value=x.state;$('gg-priority').value=x.priority;$('gg-source').value=x.source;render();$('gg-name').focus()});
   if(x.state==='À viser')button('Marquer obtenu',()=>{try{if(identity(profile())!==char)throw Error('Personnage changé');raw=persist(localStorage,raw,char,'edit',{...x,state:'Obtenu'});state=parse(raw);render();status('Cible marquée obtenue manuellement.')}catch(e){load();render();status(e.message)}});
   button('Retirer',()=>{if(!confirm('Retirer cette cible personnelle ?'))return;try{if(identity(profile())!==char)throw Error('Personnage changé');raw=persist(localStorage,raw,char,'delete',x.id);state=parse(raw);render();status('Cible retirée.')}catch(e){load();render();status(e.message)}});
   card.append(row);list.append(card);
  }
  if(mismatched&&dirty)status('Personnage changé : ton brouillon reste ici, aucune écriture. Annule avant de changer de personnage.');
 }
 load();clear();render();
 for(const k of ['name','item','role','state','priority','source'])$('gg-'+k).addEventListener('input',()=>{if(!dirty){dirty=true;render()}});
 for(const k of ['filter-role','filter-state','query','observed'])$('gg-'+k).addEventListener('input',render);
 $('gg-save').onclick=()=>{try{const char=identity(profile()),idText=$('gg-item').value.trim();if(char!==formChar||bad||stale)throw Error('Brouillon non enregistrable');if(idText&&!/^\d{1,9}$/.test(idText))throw Error('ID exact invalide');
  const id=editing||Date.now().toString(36)+'-'+Array.from(crypto.getRandomValues(new Uint32Array(2)),n=>n.toString(36)).join('-');
  const x={id,name:$('gg-name').value.trim(),itemId:idText?Number(idText):null,role:$('gg-role').value,state:$('gg-state').value,priority:$('gg-priority').value,source:$('gg-source').value.trim()};
  raw=persist(localStorage,raw,char,editing?'edit':'add',x);state=parse(raw);clear();render();status('Cible enregistrée sur cet appareil.');
 }catch(e){status(e.message||'Sauvegarde non confirmée. Brouillon conservé.')}};
 $('gg-cancel').onclick=()=>{load();clear();render();status(bad?'Liste illisible : aucune écriture.':'Brouillon annulé.')};
 $('gg-copy').onclick=()=>{try{if(localStorage.getItem(KEY)!==raw){if(!dirty){load();render()}status('Liste actualisée : recommence avant de copier.');return}const latest=view();if(latest.char!==renderedChar||JSON.stringify(latest.c.last||null)!==renderedCapture){render();status('Profil ou relevé modifiés : vérifie la liste avant de copier.');return}const {visible}=latest,t=['LA BINCH — CIBLES À VISER',...visible.filter(x=>x.state==='À viser').map(x=>'- [ ] '+x.name+(x.itemId?' (ID '+x.itemId+')':'')+' · '+x.role+' · '+x.priority+(x.source?' · '+x.source:'')),'Liste personnelle ; provenance et disponibilité à vérifier en jeu.'].join('\n');$('gg-copytext').value=t;$('gg-copybox').hidden=false;$('gg-copytext').focus();$('gg-copytext').select();status('Liste sélectionnable. Aucun envoi automatique.')}catch{status('Copie indisponible.')}};
 function profileChanged(){if(!dirty)clear();render()}
 for(const evt of ['grimoire:sync','binch:profile-changed','binch:profile-updated'])document.addEventListener(evt,profileChanged);
 window.addEventListener('storage',e=>{if(e.key===KEY||e.key===null){if(dirty){stale=true;render();status('Liste modifiée ailleurs : brouillon conservé. Annule après avoir copié tes notes.');return}load();clear();render()}else if(e.key.startsWith('grimoire.bridge.parked.')||['grimoire.hub.v3','grimoire.bridge.last'].includes(e.key))profileChanged()});
 window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
}
function start(){mount();if($('binch-gear-goals'))return;const page=$('app');if(page){const ob=new MutationObserver(()=>{mount();if($('binch-gear-goals'))ob.disconnect()});ob.observe(page,{childList:true,subtree:true});setTimeout(()=>ob.disconnect(),15000)}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
