/* La Binch — Multi-role gear locker; purely local saved setups. No live gear switching. */
(()=>{'use strict';
const KEY='binch.gear.sets.v1.',$=id=>document.getElementById(id);
const ROLES=[['bear','Ours · tank/offtank'],['cat','Félin · DPS'],['heal','Soigneur'],['custom','Personnalisé']];
const SLOTS={1:'Tête',2:'Cou',3:'Épaules',4:'Chemise',5:'Torse',6:'Taille',7:'Jambes',8:'Pieds',9:'Poignets',10:'Mains',11:'Anneau 1',12:'Anneau 2',13:'Bijou 1',14:'Bijou 2',15:'Dos',16:'Main droite',17:'Main gauche',18:'Distance',19:'Tabard'};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const read=(k,f)=>{try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}};
const legacy=p=>KEY+encodeURIComponent(String(p.data?.pseudo||'').trim().toLocaleLowerCase('fr'))+'-'+encodeURIComponent(String(p.race||''))+'-'+encodeURIComponent(String(p.classe||''));
let observed,draftKey=null,draftDirty=false;
const fmtDate=x=>typeof x==='string'&&Number.isFinite(Date.parse(x))?new Date(x).toLocaleString('fr-FR'):'date inconnue';
function sameDisplay(a,b){return !!a&&!!b&&!a.blocked&&!b.blocked&&a.key===b.key&&a.raw===b.raw}
function character(){
 const core=window.BINCH_GEAR_TRANSITION,p=read('grimoire.hub.v3',{});
 const capture=core.observed(p,localStorage),locker=core.locker(localStorage,p);
 return {...locker,p,same:capture.ok,last:capture.last,name:locker.key?[p.data.pseudo,p.data.realm,p.race,p.classe].join(' · '):null,equip:capture.equipment||[],date:capture.date||null,capture:JSON.stringify(capture.last)};
}
async function persist(expected,sets){
 try{
  await window.BINCH_GEAR_TRANSITION.saveLocker(localStorage,expected,sets,navigator.locks);
  document.dispatchEvent(new Event('binch:gear-sets-updated'));
  return true;
 }catch(e){render();$('binch-gear-set-status').textContent=e.message;return false}
}
const get=()=>String($('binch-gear-set-selected')?.value||'');
function compare(saved,equip){
 const actual=new Map(equip.filter(x=>Number.isInteger(Number(x.slot))&&Number(x.id)>0).map(x=>[Number(x.slot),Number(x.id)]));
 const differences=saved.items.filter(x=>actual.has(x.slot)&&actual.get(x.slot)!==x.id);
 const notAvailable=saved.items.filter(x=>!actual.has(x.slot));
 const matches=saved.items.filter(x=>actual.has(x.slot)&&actual.get(x.slot)===x.id);
 const extra=Array.from(actual.keys()).filter(slot=>!saved.items.some(x=>x.slot===slot));
 return {differences,notAvailable,matches,extra,total:saved.items.length};
}
function render(){
 const host=$('binch-gear-sets');if(!host||!host.isConnected)return;
 const c=character(),entries=c.sets,select=$('binch-gear-set-selected'),changed=observed?.key!==c.key,choice=changed?'':get();
 const form=$('binch-gear-set-form');
 if(changed&&!draftDirty){form.reset();draftKey=c.key;}
 observed=c;
 const mismatched=draftDirty&&draftKey!==c.key;
 form.querySelector('button[type=submit]').disabled=!c.same||!c.equip.length||c.blocked||mismatched;
 $('binch-gear-draft-cancel').hidden=!draftDirty;
 const status=$('binch-gear-set-status');
 status.setAttribute('role','status');
 status.textContent=c.blocked?'Profil incomplet ou ensembles illisibles. Enregistrement bloqué.':
   c.name+' · '+(c.same?window.BinchCapture.label(window.BinchCapture.state(c.last)):'Équipement non confirmé. Ensembles locaux uniquement.');
 if(read(legacy(c.p),null)!==null)status.textContent+=' Anciens ensembles conservés sans attribution de royaume.';
 if(mismatched)status.textContent+=' Brouillon conservé pour un autre profil. Reviens à ce profil ou annule-le ; aucun ensemble attribué.';
 select.replaceChildren(new Option('Choisir un ensemble',''),...entries.map(x=>new Option(x.name+' · '+(ROLES.find(r=>r[0]===x.role)?.[1]||x.role),x.id)));
 select.value=entries.some(x=>x.id===choice)?choice:'';
 const set=entries.find(x=>x.id===select.value);
 $('binch-gear-resume').disabled=!set||!c.same||!c.equip.length;
 $('binch-gear-set-delete').disabled=!set||c.blocked;
 $('binch-gear-set-copy').disabled=!set||c.blocked;
 if(!set){$('binch-gear-set-preview').innerHTML='<p>Crée un ensemble depuis ton équipement importé, ou sélectionne un ensemble existant.</p>';return}
 const normalizedItems=window.BINCH_GEAR_TRANSITION.itemList(set.items),normalizedSet={...set,items:normalizedItems};
 const diff=c.same?compare(normalizedSet,c.equip):null;
 $('binch-gear-set-preview').innerHTML='<h4>'+esc(set.name)+'</h4><p>'+esc(ROLES.find(r=>r[0]===set.role)?.[1]||'Rôle libre')+' · '+set.items.length+' emplacements sauvegardés · '+esc('Enregistré : '+fmtDate(set.createdAt)+' · relevé : '+fmtDate(set.capturedAt))+'</p>'+(diff?'<p>'+diff.matches.length+' identique(s) · '+diff.differences.length+' différent(s) · '+diff.notAvailable.length+' absent(s) de l’export · '+diff.extra.length+' emplacement(s) observés mais non enregistrés. Les absences ne prouvent pas un objet perdu.</p>':'<p>Importe un relevé du personnage correspondant pour comparer cet ensemble.</p>')+
 '<div class="binch-gear-set-list">'+normalizedItems.map(x=>{
  const current=c.same?c.equip.find(v=>Number(v.slot)===x.slot):null,differs=current&&Number(current.id)!==x.id;
  return '<article><small>'+esc(SLOTS[x.slot]||('Emplacement '+x.slot))+'</small><strong>'+esc(x.name||('Objet #'+x.id))+'</strong><span>'+(differs?'Au relevé · '+esc(current.name||('Objet #'+current.id)):current?'Identique au dernier import':c.same?'Slot non fourni par l’import':'Import du personnage requis')+'</span></article>';
 }).join('')+'</div>';
}
function mount(){
 const page=$('page-equipment'),host=page?.querySelector('.binch-equipment');if(!host||$('binch-gear-sets'))return;
 const box=document.createElement('section');box.id='binch-gear-sets';box.className='binch-gear-sets';
 box.innerHTML='<header><div><div class="eyebrow">ARSENAL / SPÉCIALISATIONS</div><h3>Mes ensembles d’équipement</h3><p>Enregistre et compare des équipements de tank, félin ou soins. Ces ensembles sont des repères locaux : aucun changement d’armure dans WoW.</p></div></header><form id="binch-gear-set-form"><input name="name" maxlength="50" required placeholder="Nom du set" aria-label="Nom de l’ensemble"><select name="role" aria-label="Rôle de l’ensemble">'+ROLES.map(r=>'<option value="'+r[0]+'">'+r[1]+'</option>').join('')+'</select><button type="submit">Enregistrer le relevé</button><button type="button" id="binch-gear-draft-cancel" hidden>Annuler le brouillon</button></form><p id="binch-gear-set-status"></p><div class="binch-gear-set-controls"><select id="binch-gear-set-selected" aria-label="Ensemble sauvegardé"></select><button id="binch-gear-resume" type="button">Comparer au relevé</button><button id="binch-gear-set-delete" type="button">Supprimer l’ensemble</button><button id="binch-gear-set-copy" type="button">Copier pour Discord</button></div><div id="binch-gear-set-preview"></div>';
 host.querySelector('.binch-equipment-layout')?.before(box);
 const form=$('binch-gear-set-form');
 const markDraft=()=>{if(!draftDirty)draftKey=observed?.key||null;draftDirty=true;$('binch-gear-draft-cancel').hidden=false;};
 form.addEventListener('input',markDraft);form.addEventListener('change',markDraft);
 $('binch-gear-draft-cancel').onclick=()=>{form.reset();draftDirty=false;draftKey=observed?.key||null;render()};
 $('binch-gear-set-form').onsubmit=async e=>{
  e.preventDefault();const f=e.target,c=observed,name=String(new FormData(f).get('name')||'').trim().slice(0,50),role=String(new FormData(f).get('role')||'custom');
  if(!c||!c.same||!c.equip.length||c.blocked||draftDirty&&draftKey!==c.key){$('binch-gear-set-status').textContent='Profil ou relevé non confirmé. Le brouillon reste intact.';return}
  if(!name||!ROLES.some(r=>r[0]===role))return;
  const current=c.sets.slice();if(current.length>=12){alert('Maximum de 12 ensembles pour ce personnage.');return}
  current.push({id:crypto?.randomUUID?.()||Date.now().toString(36),name,role,createdAt:new Date().toISOString(),capturedAt:c.date,items:c.equip.filter(x=>Number.isInteger(Number(x.slot))&&Number(x.slot)>0&&Number(x.id)>0).map(x=>({slot:Number(x.slot),id:Number(x.id),name:String(x.name||'').slice(0,110)})).slice(0,25)});
  if(await persist(c,current)&&observed.key===c.key){f.reset();draftDirty=false;draftKey=c.key;$('binch-gear-set-selected').value=current.at(-1).id;render()}
 };
 $('binch-gear-set-selected').onchange=render;
 $('binch-gear-resume').onclick=()=>{
  const latest=character(),from=$('gear-transition-from'),to=$('gear-transition-to');
  if(!from||!to||!latest.same||latest.key!==observed.key||latest.raw!==observed.raw||latest.capture!==observed.capture){
   render();$('binch-gear-set-status').textContent='Comparaison indisponible ou données modifiées. Vérifie le profil et le relevé.';return;
  }
  from.value='@capture';to.value=get();to.dispatchEvent(new Event('change'));
  to.focus();to.scrollIntoView({block:'center'});
 };
 $('binch-gear-set-delete').onclick=()=>{const chosen=get(),expected=observed;if(!chosen||!confirm('Supprimer cet ensemble enregistré ?'))return;persist(expected,expected.sets.filter(x=>x.id!==chosen))};
 $('binch-gear-set-copy').onclick=()=>{const latest=character();if(!sameDisplay(latest,observed)){render();$('binch-gear-set-status').textContent='Profil ou ensembles modifiés. Vérifie la liste avant de copier.';return}const x=observed.sets.find(x=>x.id===get());if(!x)return;const text=['LA BINCH · SET '+x.name,'Rôle : '+(ROLES.find(r=>r[0]===x.role)?.[1]||x.role),...x.items.map(i=>(SLOTS[i.slot]||i.slot)+' : '+i.name+' (#'+i.id+')')].join('\n');if(navigator.clipboard?.writeText){navigator.clipboard.writeText(text).catch(()=>prompt('Copier',text))}else prompt('Copier',text)};
 page.addEventListener('click',e=>{if(e.target.closest('#binch-equipment-sync'))render()});
 document.querySelector('#app nav.nav [data-page="equipment"]')?.addEventListener('click',render);
 for(const event of ['grimoire:sync','binch:profile-changed','binch:profile-updated'])document.addEventListener(event,render);
 document.addEventListener('binch:gear-sets-updated',render);
 window.addEventListener('storage',e=>{if(!e.key||e.key==='grimoire.hub.v3'||e.key.startsWith('grimoire.bridge.parked.')||e.key.startsWith(KEY)||e.key==='grimoire.bridge.last')render()});
 render();
}
const start=()=>setTimeout(mount,0);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();