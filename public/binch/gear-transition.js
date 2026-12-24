/* La Binch · préparer manuellement le passage d'un set à un autre. Local, sans écriture. */
(()=>{'use strict';
const core=window.BINCH_GEAR_TRANSITION;if(!core)return;
const $=id=>document.getElementById(id);
const read=(k,f)=>{try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const roles={bear:'Tank / ours',cat:'DPS / félin',heal:'Soins',custom:'Libre'};
const availability={
 'not-targeted':'Non prévu dans le set cible','unknown':'Dernier import non confirmé','equipped':'Porté à cet emplacement au relevé','worn-or-bag':'Observé sur le personnage ou dans ses sacs','bag':'Observé dans les sacs','not-confirmed':'Quantité ou présence non confirmée par le relevé'
};
const states={same:'Identique',change:'À changer','unknown-source':'Source non renseignée','not-targeted':'Cible non renseignée'};
const item=x=>x?(x.name||'Objet #'+x.id)+' (#'+x.id+')':'Non renseigné';
let identity='',current=null;
function model(){
 const profile=read('grimoire.hub.v3',{}),capture=core.observed(profile,localStorage),locker=core.locker(localStorage,profile);
 return {profile,capture,sets:locker.sets,identity:locker.key,raw:locker.raw,stamp:JSON.stringify([locker.raw,capture.last||null])};
}
function render(){
 const host=$('binch-gear-transition');if(!host?.isConnected)return;
 const m=model(),from=$('gear-transition-from'),to=$('gear-transition-to'),changed=m.identity!==identity;
 {identity=m.identity;$('gear-transition-copytext').hidden=true;$('gear-transition-copytext').value='';$('gear-transition-feedback').textContent='';}
 const fm=changed?'':from.value,tm=changed?'':to.value;
 from.replaceChildren(new Option('Choisir la source',''),...(m.capture.ok?[new Option('Équipement au relevé','@capture')]:[]),...m.sets.map(s=>new Option(s.name+' · '+(roles[s.role]||'Libre'),s.id)));
 to.replaceChildren(new Option('Choisir le set cible',''),...m.sets.map(s=>new Option(s.name+' · '+(roles[s.role]||'Libre'),s.id)));
 from.value=changed?(m.capture.ok?'@capture':''):[...from.options].some(o=>o.value===fm)?fm:'';
 to.value=[...to.options].some(o=>o.value===tm)?tm:'';
 $('gear-transition-capture').textContent=m.capture.ok?(m.capture.parked?'Archive locale · ':'')+window.BinchCapture.label(window.BinchCapture.state(m.capture.last))+(m.capture.bag?' · équipement et contenu des sacs relevés.':' · équipement relevé, sacs non confirmés.'):m.capture.reason+' La comparaison entre ensembles reste disponible.';
 const source=from.value==='@capture'?{name:'Équipement au relevé',items:m.capture.equipment}:m.sets.find(s=>s.id===from.value),target=m.sets.find(s=>s.id===to.value);
 let data=source&&target&&core.compare(source.items,target.items,m.capture);
 current=data?{data,source,target,identity:m.identity,stamp:m.stamp}:null;
 $('gear-transition-copy').disabled=!data;
 $('gear-transition-summary').textContent=data?data.counts.change+' changement(s) confirmé(s) entre les deux listes · '+data.counts.same+' identique(s) · '+(data.counts['unknown-source']+data.counts['not-targeted'])+' emplacement(s) non renseigné(s).':'Choisis deux ensembles, ou ton équipement importé et un ensemble cible.';
 const all=$('gear-transition-all').checked;
 $('gear-transition-list').innerHTML=data?data.rows.filter(r=>all||r.state!=='same').map(r=>'<article><div class="gt-slot"><strong>'+esc(r.label)+'</strong><span class="gt-state gt-'+r.state+'">'+esc(states[r.state])+'</span></div><div class="gt-items"><div><small>Source</small><span>'+esc(item(r.source))+'</span></div><span class="gt-arrow" aria-hidden="true">→</span><div><small>Cible</small><span>'+esc(item(r.target))+'</span></div></div><p class="gt-availability gt-'+r.availability+'">'+esc(availability[r.availability])+'</p></article>').join('')||'<p class="muted">Aucune différence entre ces listes.</p>':'';
}
function mount(){
 const gear=$('binch-gear-sets');if(!gear||$('binch-gear-transition'))return;
 const host=document.createElement('section');host.id='binch-gear-transition';host.className='binch-gear-transition';
 host.innerHTML='<header><div class="eyebrow">ARSENAL / CHANGEMENT DE RÔLE</div><h3>Préparer le changement de set</h3><p>Comparer Ours, Félin et autres ensembles sauvegardés, emplacement par emplacement. Aucun équipement n’est modifié.</p></header><div class="gt-selectors"><label>Équipement de départ<select id="gear-transition-from"></select></label><label>Ensemble cible<select id="gear-transition-to"></select></label></div><p id="gear-transition-capture" class="muted"></p><p class="gt-limit">Un emplacement non renseigné n’est jamais déclaré vide. Le relevé n’est pas un inventaire en direct : vérifie les pièces dans WoW.</p><div class="gt-tools"><label><input id="gear-transition-all" type="checkbox"> Afficher les emplacements identiques</label><button id="gear-transition-copy" type="button" disabled>Préparer la checklist</button></div><p id="gear-transition-summary" aria-live="polite"></p><div id="gear-transition-list"></div><label id="gear-transition-feedback" for="gear-transition-copytext" role="status"></label><textarea id="gear-transition-copytext" readonly hidden aria-label="Checklist locale à copier"></textarea>';
 gear.insertAdjacentElement('afterend',host);
 for(const id of ['gear-transition-from','gear-transition-to','gear-transition-all'])$(id).addEventListener('change',()=>{$('gear-transition-copytext').hidden=true;$('gear-transition-copytext').value='';$('gear-transition-feedback').textContent='';render()});
 $('gear-transition-copy').addEventListener('click',()=>{
  const latest=model();if(!current||latest.identity!==current.identity||latest.stamp!==current.stamp){render();$('gear-transition-feedback').textContent='Profil, ensembles ou relevé modifiés. Vérifie le nouvel affichage avant de copier.';return}
  const {data,source,target}=current;
  const t=['LA BINCH · CHANGEMENT DE SET',source.name+' → '+target.name,'Vérification manuelle ; aucun objet déplacé.',...data.rows.filter(r=>r.state!=='same').map(r=>'- [ ] '+r.label+' : '+item(r.source)+' → '+item(r.target)+' · '+availability[r.availability])].join('\n');
  const area=$('gear-transition-copytext');area.value=t;area.hidden=false;area.focus();area.select();$('gear-transition-feedback').textContent='Checklist prête : copie-la si tu le souhaites.';
 });
 for(const evt of ['grimoire:sync','binch:profile-updated','binch:profile-changed','binch:gear-sets-updated'])document.addEventListener(evt,render);
 window.addEventListener('storage',e=>{if(!e.key||e.key.startsWith('grimoire.bridge.parked.')||e.key.startsWith('binch.gear.sets.v1.')||e.key==='grimoire.hub.v3'||e.key==='grimoire.bridge.last')render()});
 // Old local set editor persists silently; its selected-list DOM is a reliable local change signal.
 const sourceSelector=$('binch-gear-set-selected');if(sourceSelector)new MutationObserver(render).observe(sourceSelector,{childList:true});
 document.querySelectorAll('[data-page="equipment"]').forEach(b=>b.addEventListener('click',render));
 render();
}
function start(){mount();if($('binch-gear-transition'))return;const page=$('app');if(page){const ob=new MutationObserver(()=>{mount();if($('binch-gear-transition'))ob.disconnect()});ob.observe(page,{childList:true,subtree:true});setTimeout(()=>ob.disconnect(),15000);}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
