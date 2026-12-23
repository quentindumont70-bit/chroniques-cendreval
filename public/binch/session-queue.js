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
   for (const q of journal(read('grimoire.bridge.last'),name,realm))
     titles.set('q:'+q.id, 'Quête · '+clean(q.title).slice(0,160));
   const personal = read('binch.custom.objectives.v1.'+[name,race,cls].map(encodeURIComponent).join('.'));
   if (Array.isArray(personal)) for (const item of personal.slice(0,120)) {
     if (valid('p:'+item?.id) && item?.id && clean(item.title) && !item.done)
       titles.set('p:'+item.id,'Perso · '+clean(item.title).slice(0,100));
   }
   return titles;
 }
 function mount() {
   const anchor = document.getElementById('binch-resume');
   if (!anchor || document.getElementById('binch-queue')) return;
   const box = document.createElement('details');
   box.id = 'binch-queue';
   box.innerHTML = `<summary>Prochaine session <span></span></summary>
    <p>Sur cet appareil · Les états de la file ne changent ni WoW ni tes objectifs.</p>
    <label>Personnage<select id="bq-person"></select></label>
    <div><select aria-label="Quête ou objectif personnel" id="bq-choice"></select><button type="button">Ajouter</button></div>
    <p role="status"></p><ol></ol>`;
   anchor.after(box);
   const [person,choice] = box.querySelectorAll('select');
   const add = box.querySelector('button'), list = box.querySelector('ol');
   const status = box.querySelector('[role=status]'), summary = box.querySelector('span');
   let current, selected;
   function render(message = '') {
     const previous = choice.value;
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
       async function edit(id,action) {
         const commit = () => {
           if (selected !== key || active() !== profile || localStorage.getItem(key) !== raw ||
               (action === 'add' && sources(key).get(id) !== titles.get(id)))
             return render('Données modifiées ailleurs. Vérifie la file et réessaie.');
           const next = change(rows,id,action);
           localStorage.setItem(key,JSON.stringify({version:1,rows:next}));
           render('File enregistrée sur cet appareil.');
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
         e.key.startsWith(prefix) || e.key.startsWith('binch.custom.objectives.')) render('Données locales actualisées.');
   });
   box.ontoggle = () => { if (box.open) render(); };
   render();
 }
 const observer = new MutationObserver(() => {
   if (document.getElementById('binch-resume')) { observer.disconnect(); mount(); }
 });
 if (document.getElementById('binch-resume')) mount();
 else observer.observe(document.documentElement,{childList:true,subtree:true});
})();
