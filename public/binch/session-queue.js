/* Local intentions only. Source records are never written or embedded. */
(() => {
 'use strict';
 const prefix = 'binch.queue.v1.';
 const states = ['À faire', 'En cours', 'Fait'];
 const clean = x => typeof x === 'string' ? x.trim() : '';
 const fold = x => clean(x).normalize('NFC').toLowerCase();
 const valid = id => typeof id === 'string' && /^(q:[1-9]\d{0,15}|p:[\w-]{1,100})$/.test(id);
 function decode(raw) {
   if (raw === null) return [];
   const data = JSON.parse(raw);
   if (data?.version !== 1 || !Array.isArray(data.rows) || data.rows.length > 220 ||
       !data.rows.every(r => valid(r?.id) && [0,1,2].includes(r.state)) ||
       new Set(data.rows.map(r => r.id)).size !== data.rows.length) throw Error('Invalid queue');
   return data.rows;
 }
 function change(rows, id, action) {
   const next = rows.slice();
   const i = rows.findIndex(r => r.id === id);
   if (i < 0) {
     if (action === 'add' && valid(id) && rows.length < 220) next.push({id,state:0});
   } else if (action === 'remove') next.splice(i,1);
   else if ([0,1,2].includes(action)) next[i] = {id,state:action};
   else {
     const j = i + (action === 'up' ? -1 : action === 'down' ? 1 : 0);
     if (next[j]) [next[i],next[j]] = [next[j],next[i]];
   }
   return next;
 }
 function journal(last, name, realm) {
   if (!fold(name) || fold(last?.name) !== fold(name) || fold(last.realm) !== fold(realm) ||
       !['GetQuestLogTitle','C_QuestLog.GetInfo'].includes(last.questLogAPI) ||
       !Array.isArray(last.questLog)) return [];
   return last.questLog.slice(0,100).filter(q => Number.isSafeInteger(q?.id) && q.id > 0 && clean(q.title));
 }
 if (typeof document === 'undefined') {
   module.exports = {decode,change,journal};
   return;
 }
 const read = key => {
   const raw = localStorage.getItem(key);
   try { return JSON.parse(raw); } catch { return null; }
 };
 // Legacy profiles omit realm even after a bridge import.
 function active() {
   const profile = read('grimoire.hub.v3') || {};
   const last = read('grimoire.bridge.last');
   const name = clean(profile.data?.pseudo) || 'Aventurier';
   const realm = clean(profile.data?.realm) || (fold(last?.name) === fold(name) ? clean(last.realm) : '');
   return prefix + JSON.stringify([name.toLowerCase(),fold(realm),clean(profile.race),clean(profile.classe)]);
 }
 function identity(key) {
   const parts = JSON.parse(key.slice(prefix.length));
   if (!Array.isArray(parts) || parts.length !== 4 || !parts.every(v => typeof v === 'string' && v.length <= 120)) throw Error();
   return parts;
 }
 function sources(key) {
   const [name,realm,race,cls] = identity(key);
   const titles = new Map();
   for (const q of journal(capture(key),name,realm))
     titles.set('q:'+q.id, 'Quête · '+clean(q.title).slice(0,160));
   const personal = read('binch.custom.objectives.v1.'+[name,race,cls].map(encodeURIComponent).join('.'));
   if (Array.isArray(personal)) for (const item of personal.slice(0,120)) {
     if (valid('p:'+item?.id) && item?.id && clean(item.title) && !item.done)
       titles.set('p:'+item.id,'Perso · '+clean(item.title).slice(0,100));
   }
   return titles;
 }
 // Resolve archived references only for the character shown in the selector.
 function capture(key){
   const [name,realm,race,cls]=identity(key);
   const matches=x=>x&&fold(x.name)===fold(name)&&fold(x.realm)===fold(realm);
   const last=read('grimoire.bridge.last');
   if(matches(last)&&(last.queueProfile?JSON.stringify(last.queueProfile)===JSON.stringify([race,cls]):key===active()))return last;
   const parked=read('grimoire.bridge.parked.v1.'+JSON.stringify([fold(name),fold(realm)]));
   return matches(parked)&&JSON.stringify(parked.queueProfile)===JSON.stringify([race,cls])?parked:null;
 }
 function candidates(last,titles,rows){
   const inFile=new Set(rows.map(r=>r.id));
   const available=new Map();
   if(window.BinchCaptureDelta?.readableLog(last)){
     const done=new Set((Array.isArray(last.questIdList)?last.questIdList:[]).map(String));
     for(const q of last.questLog){
       const id='q:'+q.id;
       if(q.complete===false&&!done.has(String(q.id))&&titles.has(id)&&!inFile.has(id))
         available.set(id,titles.get(id));
     }
   }
   for(const [id,title] of titles)if(id.startsWith('p:')&&!inFile.has(id))available.set(id,title);
   return available;
 }
 function review(host,last,available,capacity,commit){
   const el=(tag,text)=>{const node=document.createElement(tag);node.textContent=text;return node};
   const report=el('details','');
   report.className='bq-report';
   const header=el('summary','Bilan des imports · préparer la file');
   report.append(header,el('strong','Observé dans GrimoireSync'));
   const api=window.BinchCaptureDelta;
   const lines=last&&api?.summary?api.summary(last):['Aucune capture correspondante sur cet appareil.'];
   for(const line of lines)report.append(el('p',line));
   const selected=new Set();
   const send=el('button','Ajouter à la file');
   send.type='button';
   send.disabled=true;
   const hint=el('p','');
   hint.setAttribute('role','status');
   for(const [prefix,name] of [['q:','Quêtes encore en cours'],['p:','Intentions locales · objectifs ouverts']]){
     const group=el('fieldset','');
     group.append(el('legend',name));
     for(const [id,title] of available){
       if(!id.startsWith(prefix))continue;
       const label=el('label',''),input=document.createElement('input');
       input.type='checkbox';
       input.value=id;
       input.onchange=()=>{
         if(input.checked)selected.add(id);else selected.delete(id);
         send.disabled=!selected.size||selected.size>capacity;
         hint.textContent=selected.size>capacity?'Places restantes : '+capacity:selected.size+' sélectionné(s) · ajout dans l’ordre des coches';
       };
       label.append(input,el('span',title));
       group.append(label);
     }
     if(group.children.length===1)group.append(el('p',prefix==='q:'&&!api?.readableLog(last)?'Journal non lisible.':'Aucun nouvel élément à ajouter.'));
     report.append(group);
   }
   if(available.size){
     send.onclick=()=>{if(!send.disabled){send.disabled=true;commit([...selected])}};
     report.append(hint,send);
   }
   report.append(el('p','Les entrées déjà dans la file et les quêtes prêtes à rendre sont exclues de la sélection.'));
   host.replaceChildren(report);
 }
 function mount() {
   const anchor = document.getElementById('binch-resume');
   if (!anchor || document.getElementById('binch-queue')) return;
   const box = document.createElement('details');
   box.id = 'binch-queue';
   box.innerHTML = `<summary>Prochaine session <span></span></summary>
    <p>Sur cet appareil · Les états de la file ne changent ni WoW ni tes objectifs.</p>
    <label>Personnage<select id="bq-person"></select></label>
    <section id="bq-review"></section>
    <div><select aria-label="Quête ou objectif personnel" id="bq-choice"></select><button type="button">Ajouter</button></div>
    <p role="status"></p><ol></ol>`;
   anchor.after(box);
   const [person,choice] = box.querySelectorAll('select');
   const add = box.querySelector('button'), list = box.querySelector('ol');
   const status = box.querySelector('[role=status]'), summary = box.querySelector('span');
   const host=box.querySelector('#bq-review');
   const openReport=()=>{
     box.open=true;
     const report=host.firstElementChild;
     if(!report){box.querySelector('summary').focus();return;}
     report.open=true;
     report.querySelector('summary').focus();
     report.scrollIntoView({block:'start'});
   };
   document.addEventListener('binch:review-session',()=>{
     current=null;
     render();
     openReport();
   });
   // The optional manual checkpoint remains independent of the last two imports.
   const connect=()=>{
     const footer=document.querySelector('#binch-command-checkpoint .bc-footer');
     if(!footer||document.getElementById('bq-from-checkpoint'))return;
     const jump=document.createElement('button');
     jump.id='bq-from-checkpoint';
     jump.type='button';
     jump.textContent='Préparer ma file depuis les derniers imports';
     jump.onclick=()=>{
       document.querySelector('#app nav.nav button[data-page="hub"]')?.click();
       requestAnimationFrame(()=>document.dispatchEvent(new Event('binch:review-session')));
     };
     footer.prepend(jump);
   };
   connect();
   window.addEventListener('load',connect);
   let current, selected;
   function render(message = '') {
     const previous = choice.value;
     const expanded=host.firstElementChild?.open;
     host.replaceChildren();
     list.replaceChildren();
     add.disabled = true;
     choice.replaceChildren();
     try {
       const profile = active();
       if (current !== profile) selected = profile;
       current = profile;
       const keys = new Set([profile]);
       for (let i=0; i<localStorage.length; i++) {
         const key = localStorage.key(i);
         if(key?.startsWith('grimoire.bridge.parked.v1.')){
           const old=read(key),parts=old?.queueProfile;
           if(Array.isArray(parts)&&parts.length===2&&fold(old.name)&&fold(old.realm)){
             const other=prefix+JSON.stringify([clean(old.name).toLowerCase(),fold(old.realm),...parts]);
             try{identity(other);keys.add(other)}catch{/* ignore malformed profiles */}
           }
         }
         if (!key?.startsWith(prefix)) continue;
         try { identity(key); keys.add(key); } catch { /* unrelated or damaged */ }
       }
       if (!keys.has(selected)) selected = profile;
       person.replaceChildren(...Array.from(keys,key => new Option(identity(key).filter(Boolean).join(' · '),key)));
       person.value = selected;
       const key = selected, raw = localStorage.getItem(key);
       const rows = decode(raw), titles = sources(key);
       const title = id => titles.get(id) || (id.startsWith('q:') ? 'Quête #'+id.slice(2)+' · capture indisponible' : 'Objectif terminé ou absent · '+id.slice(2));
       const pending = rows.filter(r => r.state !== 2);
       summary.textContent = identity(key)[0]+' · '+(pending.length ? pending.length+' à finir · '+title(pending[0].id) : rows.length ? 'Tout est fait' : 'Choisir mes priorités');
       for (const [id,label] of titles) if (!rows.some(r => r.id === id)) choice.add(new Option(label,id));
       if ([...choice.options].some(o => o.value === previous)) choice.value = previous;
       choice.disabled = add.disabled = !choice.length || rows.length >= 220;
       status.textContent = message || (rows.length >= 220 ? 'File pleine.' : !titles.size ? 'Ajoute un objectif personnel ou importe un journal GrimoireSync.' : !choice.length ? 'Tous les choix disponibles sont dans la file.' : '');
       const last=capture(key),available=candidates(last,titles,rows);
       review(host,last,available,220-rows.length,ids=>edit(ids[0],'batch',ids));
       host.firstElementChild.open=!!expanded;
       async function edit(id,action,ids=[]) {
         const commit = () => {
           if (selected !== key || active() !== profile || localStorage.getItem(key) !== raw ||
               (action === 'add' && sources(key).get(id) !== titles.get(id)))
             return render('Données modifiées ailleurs. Vérifie la file et réessaie.');
           let next;
           if(action==='batch'){
             const fresh=capture(key),allowed=candidates(fresh,sources(key),rows);
             if(JSON.stringify(fresh)!==JSON.stringify(last)||!ids.length||ids.length+rows.length>220||
               new Set(ids).size!==ids.length||ids.some(k=>!available.has(k)||allowed.get(k)!==available.get(k)))
               return render('Sources modifiées. Vérifie le bilan et sélectionne à nouveau.');
             next=ids.reduce((acc,k)=>change(acc,k,'add'),rows);
           }else next=change(rows,id,action);
           localStorage.setItem(key,JSON.stringify({version:1,rows:next}));
           if(action==='batch')host.firstElementChild.open=false;
           render(action==='batch'?ids.length+' priorité(s) ajoutée(s) à la file locale.':'File enregistrée sur cet appareil.');
           const index = next.findIndex(r => r.id === id);
           const row = list.children[index < 0 ? Math.min(rows.findIndex(r => r.id === id),next.length-1) : index];
           const target = row?.querySelector('[data-move="'+action+'"]:enabled') || row?.querySelector('select') || person;
           target.focus();
         };
         try {
           if (navigator.locks) await navigator.locks.request(key,commit);
           else commit();
         } catch { render('Écriture impossible. Vérifie le stockage local.'); }
       }
       add.onclick = () => { if (choice.value) edit(choice.value,'add'); };
       rows.forEach(({id,state},i) => {
         const li = document.createElement('li'), label = document.createElement('strong');
         label.textContent = (i+1)+'. '+title(id);
         li.dataset.state = state;
         const select = document.createElement('select');
         states.forEach(s => select.add(new Option(s)));
         select.selectedIndex = state;
         select.setAttribute('aria-label','État de '+label.textContent);
         select.onchange = () => edit(id,select.selectedIndex);
         li.append(label,select);
         for (const [action,text,hint,disabled] of [['up','↑','Monter',i===0],['down','↓','Descendre',i===rows.length-1],['remove','×','Retirer',false]]) {
           const button = document.createElement('button');
           button.type = 'button';
           button.textContent = text;
           button.dataset.move = action;
           button.disabled = disabled;
           button.setAttribute('aria-label',hint+' '+label.textContent);
           button.onclick = () => edit(id,action);
           li.append(button);
         }
         list.append(li);
       });
     } catch {
       summary.textContent = 'File indisponible';
       status.textContent = 'Stockage inaccessible ou format inconnu. Aucune donnée remplacée.';
     }
   }
   person.onchange = () => { selected = person.value; render(); };
   for (const event of ['grimoire:sync','binch:profile-updated','binch:objectives-change'])
     document.addEventListener(event,() => render());
   window.addEventListener('storage',e => {
     if (!e.key || [selected,'grimoire.hub.v3','grimoire.bridge.last'].includes(e.key) ||
         e.key.startsWith('grimoire.bridge.parked.v1.') || e.key.startsWith(prefix) || e.key.startsWith('binch.custom.objectives.')) render('Données modifiées ailleurs. File actualisée, vérifie tes choix.');
   });
   box.ontoggle = () => { if (box.open&&!host.firstElementChild?.open) render(); };
   render();
 }
 const observer = new MutationObserver(() => {
   if (document.getElementById('binch-resume')) { observer.disconnect(); mount(); }
 });
 if (document.getElementById('binch-resume')) mount();
 else observer.observe(document.documentElement,{childList:true,subtree:true});
})();
