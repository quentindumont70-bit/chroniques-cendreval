import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const js=readFileSync(new URL('../public/binch/command-session.js',import.meta.url),'utf8');
const KEY='binch.command.progress.v2',LEGACY='binch.command.progress.v1';
const pkey=(name='TaurenTest',realm='Fictif',race='Tauren',classe='Druide')=>JSON.stringify([name.toLowerCase(),realm.toLowerCase(),race,classe]);
function open(raw,legacy){
 const data=new Map([['grimoire.hub.v3',JSON.stringify({data:{pseudo:'TaurenTest',realm:'Fictif'},race:'Tauren',classe:'Druide'})]]);
 if(raw!==undefined)data.set(KEY,raw);if(legacy!==undefined)data.set(LEGACY,legacy);
 const handlers={},nodes={'binch-command-progress-summary':{},'binch-command-progress-count':{},'page-command':{querySelector(){return {after(el){nodes[el.id]=el}}}}};
 let writes=0;
 const set=(day,xp,name='TaurenTest',realm='Fictif',fields={})=>{const date=day.includes('-')?day+'T12:00:00Z':'2026-11-'+day+'T12:00:00Z';data.set('grimoire.bridge.last',JSON.stringify({name,realm,queueProfile:['Tauren','Druide'],level:21,xp,xpMax:2000,inventory:[],capturedAt:date,updated:'2026-12-01T12:00:00Z',...fields}))};
 const profile=(name='TaurenTest',realm='Fictif',race='Tauren',classe='Druide')=>data.set('grimoire.hub.v3',JSON.stringify({data:{pseudo:name,realm},race,classe}));
 set('09',900);
 runInNewContext(js,{localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>{writes++;data.set(k,v)}},document:{getElementById:id=>nodes[id],createElement:()=>({}),readyState:'complete',addEventListener:(k,fn)=>handlers[k]=fn},window:{addEventListener(){}}});
 return {set,profile,updated:()=>handlers['grimoire:sync'](),text:()=>nodes['binch-command-progress-summary'].textContent,count:()=>nodes['binch-command-progress-count'].textContent,data,writes:()=>writes};
}
test('Comparaison au vrai point antérieur de capture et dédoublonnage des réimports',()=>{
 const f=open();f.set('03',300);f.updated();assert.match(f.text(),/Capture ancienne : aucune capture antérieure/);
 f.set('06',600);f.updated();assert.match(f.text(),/Capture ancienne · \+300 XP/);
 f.set('09',900,'TaurenTest','Fictif',{updated:'2026-12-02T12:00:00Z'});f.updated();assert.match(f.text(),/^\+300 XP/);assert.equal(f.writes(),3);assert.match(f.count(),/^3 capture/);
});
test('Historique v2 illisible préservé à l’octet près, ancien v1 intact et non attribué',()=>{
 const f=open('{broken','ancien-brut');f.updated();assert.equal(f.data.get(KEY),'{broken');assert.equal(f.data.get(LEGACY),'ancien-brut');assert.equal(f.writes(),0);assert.match(f.text(),/conservé sans modification/);
 const g=open(undefined,'{"ancien":[{"opaque":true}]}');g.updated();assert.equal(g.data.get(LEGACY),'{"ancien":[{"opaque":true}]}');assert.equal(JSON.parse(g.data.get(KEY))[pkey()].records.length,1);
});
test('Limite de 60 captures et isolation des royaumes, noms et classes',()=>{
 const f=open();
 const date=i=>new Date(Date.UTC(2026,0,i+1)).toISOString().slice(0,10);
 for(let i=64;i>=0;i--){f.set(date(i),i);f.updated()}
 const first=JSON.parse(f.data.get(KEY))[pkey()].records;
 assert.equal(first.length,60);assert.deepEqual(first.slice(0,2).map(x=>x.xp),[6,7]);assert.match(f.text(),/trop ancienne/);
 f.set('08',800,'TaurenTest','Ailleurs');f.updated();assert.doesNotMatch(f.text(),/ XP /);
 assert.equal(JSON.parse(f.data.get(KEY))[pkey('TaurenTest','Ailleurs')],undefined);
 f.profile('TaurenTest','Ailleurs');f.updated();assert.equal(JSON.parse(f.data.get(KEY))[pkey('TaurenTest','Ailleurs')].records.length,1);
 f.set('10',1000,'DruideTest','Fictif');f.updated();assert.match(f.text(),/identité non confirmée/);
 f.profile('DruideTest','Fictif');f.updated();assert.equal(JSON.parse(f.data.get(KEY))[pkey('DruideTest','Fictif')].records.length,1);
 f.profile('DruideTest','Fictif','Tauren','Chaman');f.updated();assert.match(f.text(),/identité non confirmée/);assert.equal(JSON.parse(f.data.get(KEY))[pkey('DruideTest','Fictif','Tauren','Chaman')],undefined);
 assert.deepEqual(JSON.parse(f.data.get(KEY))[pkey()].records,first);
});
test('Relevé sans date et conflit même date ne fabriquent aucun progrès; contradiction persistante',()=>{
 const f=open();f.set('10',1000,'TaurenTest','Fictif',{capturedAt:null});f.updated();assert.match(f.text(),/non daté/);assert.equal(f.writes(),1);
 f.set('09',999);f.updated();let bucket=JSON.parse(f.data.get(KEY))[pkey()];assert.equal(bucket.records[0].xp,900);assert.equal(bucket.conflicts.length,1);assert.match(f.text(),/contradictoires/);
 f.set('10',1000);f.updated();assert.match(f.text(),/Première capture fiable/);bucket=JSON.parse(f.data.get(KEY))[pkey()];assert.equal(bucket.records.length,2);assert.equal(bucket.conflicts.length,1);
 f.set('09',900);f.updated();assert.match(f.text(),/contradictoires/);
});
test('Un bucket malformé bloque toute mutation sans écraser ses bytes',()=>{
 const raw=JSON.stringify({[pkey()]:{records:[{ts:123,level:10,updated:'invalide',copper:1}],conflicts:[]},other:[]});
 const f=open(raw);f.set('10',500);f.updated();
 assert.equal(f.writes(),0);assert.equal(f.data.get(KEY),raw);assert.match(f.text(),/conservé sans modification/);
});

test('La Binch : copier les quêtes de la vue sans écrire',async()=>{
 const js=readFileSync(new URL('../public/binch/command-questlog.js',import.meta.url),'utf8');
 const e=()=>({children:[],append(...x){this.children.push(...x)},setAttribute(){},addEventListener(k,f){this[k]=f},focus(){this.focused=true},select(){this.selected=true}}),nodes={},events={};
 for(const id of ['search','filter','import','status','list','copy','copy-status','export'])nodes['binch-command-quest-'+id]=e();
 nodes['page-command']={querySelector:()=>({querySelector:()=>({after(){}})})};let writes=0,clip=[],reject=false;
 const values={'grimoire.hub.v3':JSON.stringify({data:{pseudo:'DemoFictif',realm:'Test'},race:'Humain',classe:'Mage'}),'grimoire.bridge.last':JSON.stringify({name:'DemoFictif',realm:'Test',queueProfile:['Humain','Mage'],capturedAt:'2026-01-01T00:00:00Z',questIdList:['12'],questLogAPI:'GetQuestLogTitle',questLog:[{id:10,title:'Étoile du matin',complete:true},{id:11,title:'Sommet fictif',complete:false},{id:12,title:'Contradiction',complete:false}]})};
 runInNewContext(js,{document:{readyState:'complete',getElementById:id=>nodes[id],createElement:e,addEventListener(k,f){events[k]=f}},window:{addEventListener(){}},navigator:{clipboard:{writeText:async str=>{if(reject)throw Error('refus');clip.push(str)}}},localStorage:{getItem:k=>values[k],setItem(){writes++}}});
 const n=id=>nodes['binch-command-quest-'+id];n('filter').change({target:{value:'ready'}});n('search').input({target:{value:'etoile matin'}});await n('copy').click();
 assert.match(clip[0],/\[À rendre\] #10 Étoile du matin/);assert.doesNotMatch(clip[0],/#11|#12/);assert.match(clip[0],/demofictif · test · Humain · Mage/);
 n('search').input({target:{value:''}});n('filter').change({target:{value:'conflicts'}});reject=true;await n('copy').click();
 assert.equal(n('export').hidden,false);assert.equal(n('export').selected,true);assert.match(n('export').value,/\[À vérifier\] #12/);assert.doesNotMatch(n('export').value,/#10|Erreur/);
 n('search').input({target:{value:'absente'}});assert.equal(n('copy').disabled,true);assert.equal(n('export').hidden,true);
 n('search').input({target:{value:''}});values['grimoire.hub.v3']=JSON.stringify({data:{pseudo:'AutreFictif'}});events['grimoire:sync']();assert.equal(n('copy').disabled,true);assert.equal(n('export').value,'');await n('copy').click();assert.equal(clip.length,1);assert.equal(writes,0);
});

test('La Binch : état réel des épingles, filtre et échec de stockage',()=>{
 const js=readFileSync(new URL('../public/binch/command-questlog.js',import.meta.url),'utf8');
 let fail=false,calls=0;const pin=id=>'quest:'+id+':'+encodeURIComponent(JSON.stringify(['demo','test','Humain','Mage']));const pinned=new Set([pin(10)]),listeners={},nodes={};
 const el=()=>({children:[],attr:{},append(...x){this.children.push(...x)},set textContent(v){this.text=v;if(v==='')this.children=[]},setAttribute(k,v){this.attr[k]=v},addEventListener(k,f){this[k]=f},focus(){this.focused=true}});
 for(const id of ['search','filter','import','status','list','copy','copy-status','export','pin-status'])nodes['binch-command-quest-'+id]=el();
 nodes['page-command']={querySelector:()=>({querySelector:()=>({after(){}})})};
 const n=id=>nodes['binch-command-quest-'+id],btn=()=>n('list').children[0]?.children[2];
 const values={'grimoire.hub.v3':JSON.stringify({data:{pseudo:'Demo',realm:'Test'},race:'Humain',classe:'Mage'}),'grimoire.bridge.last':JSON.stringify({name:'Demo',realm:'Test',queueProfile:['Humain','Mage'],capturedAt:'2026-01-01T00:00:00Z',questIdList:[],questLogAPI:'GetQuestLogTitle',questLog:[{id:10,title:'Quête fictive',complete:true},{id:11,title:'Deuxième',complete:false}]})};
 const win={addEventListener(){},BinchPinned:{has:id=>pinned.has(id),set({id}){calls++;if(!fail){if(pinned.has(id))pinned.delete(id);else pinned.add(id)}listeners['binch:pins-changed']?.()}}};
 runInNewContext(js,{document:{readyState:'complete',getElementById:id=>nodes[id]??n('list').children.find(x=>x.children?.[2]?.id===id)?.children[2],createElement:el,addEventListener:(k,fn)=>listeners[k]=fn},window:win,localStorage:{getItem:k=>values[k]}});
 assert.equal(btn().attr['aria-pressed'],'true');fail=true;btn().click();assert.equal(btn().attr['aria-pressed'],'true');assert.match(n('pin-status').text,/Aucun changement/);
 fail=false;n('filter').change({target:{value:'pinned'}});assert.equal(n('list').children.length,1);btn().click();assert.equal(btn(),undefined);assert.equal(n('filter').focused,true);assert.equal(pinned.has(pin(10)),false);
 pinned.add(pin(11));listeners['binch:pins-changed']();assert.equal(btn().attr['aria-pressed'],'true');assert.equal(calls,2);
});


test('La Binch : annuler une coche de session sans réinitialiser les autres étapes',()=>{
const a=assert;let fail=false,writes=0;const nodes={},n=id=>nodes[id]??={value:'',prepend(){},addEventListener(k,f){this[k]=f},focus(){this.focused=true}};const d=new Map([['grimoire.hub.v3',JSON.stringify({data:{pseudo:'Demo',level:21},race:'Tauren',classe:'Druide'})]]);d.set('binch.session.plan.v1.demo.tauren.druide',JSON.stringify({done:{'autre-etape':true},notes:'Note fictive'}));runInNewContext(readFileSync(new URL('../public/binch/session-planner.js',import.meta.url),'utf8'),{document:{readyState:'complete',getElementById:id=>['binch-session-planner','binch-adventure-home'].includes(id)?null:n(id),createElement:()=>({}),addEventListener(){},dispatchEvent(){}},window:{addEventListener(){}},Event:class{},confirm:()=>true,localStorage:{getItem:k=>d.get(k)||null,setItem(k,v){if(fail)throw Error('quota');writes++;d.set(k,v)}}});const route=n('binch-session-route'),undo=n('binch-session-undo'),feedback=n('binch-session-feedback');const id=route.innerHTML.match(/data-session-complete="([^"]+)/)[1],click=()=>route.click({target:{closest:()=>({dataset:{sessionComplete:id}})}});a.equal(undo.hidden,true);fail=true;click();a.equal(writes,0);a.equal(undo.hidden,true);a.match(feedback.textContent,/indisponible/);fail=false;click();a.equal(writes,1);a.equal(undo.hidden,false);a.equal(undo.focused,true);const key=[...d.keys()].find(k=>k.startsWith('binch.session'));a.equal(JSON.parse(d.get(key)).done[id],true);fail=true;undo.onclick();a.equal(writes,1);a.equal(undo.hidden,false);a.equal(JSON.parse(d.get(key)).done[id],true);fail=false;undo.onclick();a.equal(writes,2);a.equal(undo.hidden,true);a.equal(JSON.parse(d.get(key)).done[id],undefined);a.equal(JSON.parse(d.get(key)).done['autre-etape'],true);a.equal(JSON.parse(d.get(key)).notes,'Note fictive');a.match(route.innerHTML,new RegExp('data-session-complete="'+id));

const duration=n('binch-session-duration'),focus=n('binch-session-focus'),note=n('binch-session-note'),retry=n('binch-session-note-retry'),reset=n('binch-session-reset');
fail=true;duration.value='90';duration.onchange({target:duration});a.equal(duration.value,'60');
focus.value='Métiers';focus.onchange({target:focus});a.equal(focus.value,'Mixte');
note.value='Brouillon fictif';note.oninput({target:note});a.equal(retry.hidden,false);
reset.onclick();a.equal(JSON.parse(d.get(key)).done['autre-etape'],true);a.equal(writes,2);
n('binch-session-refresh').onclick();a.equal(note.value,'Brouillon fictif');
fail=false;d.set('grimoire.hub.v3',JSON.stringify({data:{pseudo:'Autre',level:21},race:'Tauren',classe:'Druide'}));
retry.onclick();a.equal(writes,2);a.equal(note.value,'');a.equal(retry.hidden,true);
d.set('grimoire.hub.v3',JSON.stringify({data:{pseudo:'Demo',level:21},race:'Tauren',classe:'Druide'}));
n('binch-session-refresh').onclick();a.equal(note.value,'Brouillon fictif');retry.onclick();a.equal(writes,3);a.equal(JSON.parse(d.get(key)).notes,'Brouillon fictif');
reset.onclick();a.equal(writes,4);a.deepEqual(JSON.parse(d.get(key)).done,{});a.equal(JSON.parse(d.get(key)).notes,'Brouillon fictif');
});

const prepSource=readFileSync(new URL('../public/binch/dungeon-prep.js',import.meta.url),'utf8');
const prepModule={exports:{}};
runInNewContext(prepSource,{module:prepModule},{timeout:1000});
const prep=prepModule.exports;
const plain=v=>JSON.parse(JSON.stringify(v));
const prepEvent=(id,date,fields={})=>({id,date,time:'20:30',title:'Ragefeu guilde fictive',kind:'Donjon',size:5,attendees:[],done:false,...fields});
test('Donjon : une sortie garde ses propres coches et notes, sans migration destructrice du libre',()=>{
 const old={dungeon:'Ragefeu',notes:{Ragefeu:'Ancien préparatif'},checked:{Ragefeu:{gear:true}},other:{safe:true}};
 const base=prep.parse(JSON.stringify(old));
 let next=prep.changedState(base,'Ragefeu','sortie-a','select');
 next=prep.changedState(next,'Ragefeu','sortie-a','check',{id:'quests',value:true});
 next=prep.changedState(next,'Ragefeu','sortie-a','note','Quêtes de vendredi');
 next=prep.changedState(next,'Ragefeu','sortie-b','select');
 assert.deepEqual(plain(next.checked),{Ragefeu:{gear:true},[prep.contextKey('Ragefeu','sortie-a')]:{quests:true}});
 assert.equal(next.notes[prep.contextKey('Ragefeu','sortie-b')],undefined);
 assert.equal(next.notes.Ragefeu,'Ancien préparatif');
 next=prep.changedState(next,'Ragefeu','sortie-a','clear');
 assert.deepEqual(plain(next.notes),old.notes);assert.deepEqual(plain(next.checked),old.checked);assert.deepEqual(plain(next.other),old.other);
 assert.notEqual(prep.contextKey('Ragefeu','a'),prep.contextKey('sortie:Ragefeu:a'));
 assert.deepEqual(plain(prep.parse(JSON.stringify(next))),plain(next));
});
test('Donjon : sorties valides seulement, identité stable et doublons refusés',()=>{
 const dungeon={name:'Ragefeu'};
 const a=prepEvent('first','2026-12-22'),b=prepEvent('second','2026-12-23');
 const rows=[b,a,prepEvent('past','2026-12-21'),prepEvent('week','2026-12-22',{kind:'Raid'}),prepEvent('invalid','2026-02-31'),prepEvent('done','2026-12-22',{done:true}),prepEvent('dup','2026-12-24'),prepEvent('dup','2026-12-25')];
 assert.deepEqual(plain(prep.matchingEvents(dungeon,rows,'2026-12-22')).map(v=>v.id),['first','second']);
 assert.equal(prep.matchingEvents(dungeon,Array.from({length:101},()=>a),'2026-12-22').length,0);
});
test('Donjon : rôle flexible ne comble aucun poste automatiquement ; rôles ambigus et tailles atypiques',()=>{
 const attendees=[{name:'T fictif',role:'Tank',status:'Confirmé'},{name:'F fictif',role:'Flexible',status:'Confirmé'},{name:'D fictif',role:'DPS',status:'Confirmé'},{name:'S fictif',role:'Soigneur',status:'Incertain'}];
 const event=prepEvent('a','2026-12-22',{attendees}),r=prep.rosterCoverage(event);
 assert.deepEqual(plain(r.gaps),{Tank:0,Soigneur:1,DPS:2});assert.equal(r.remaining,2);
 assert.match(prep.coverageLines(event,r).join(' '),/Flexible 1 \(non assigné\)/);
 const duplicate=prepEvent('b','2026-12-22',{attendees:[...attendees,{...attendees[0],role:'Soigneur'}]});
 assert.equal(prep.rosterCoverage(duplicate).ambiguous,true);assert.equal(prep.rosterCoverage(duplicate).gaps,null);
 assert.equal(prep.rosterCoverage({...event,size:10}).gaps,null);
 assert.equal(prep.rosterCoverage({...event,size:2}).excess,1);
});
test('Donjon : import malformed bloqué, sauvegarde locale autorise seulement les deux clés Donjon exactes',()=>{
 for(const bad of ['{corrompu','[]',JSON.stringify({dungeon:'x',checked:{x:{gear:'oui'}}}),JSON.stringify({notes:{x:1}}),JSON.stringify({contexts:{x:'?'}}),'x'.repeat(200001)])assert.throws(()=>prep.parse(bad));
 const backup=readFileSync(new URL('../public/binch/local-backup.js',import.meta.url),'utf8');const keys=name=>[...backup.match(new RegExp('const '+name+'=\\[([^\\]]*)\\]'))[1].matchAll(/'([^']+)'/g)].map(m=>m[1]);
 assert.deepEqual(keys('EXACT').filter(k=>k.startsWith('binch.dungeon.')).sort(),['binch.dungeon.journal.v1','binch.dungeon.prep.v1']);
 assert.equal(keys('PREFIXES').some(p=>'binch.dungeon.unlisted.v1'.startsWith(p)||'binch.dungeon.prep.v1.extra'.startsWith(p)||'binch.dungeon.journal.v1.extra'.startsWith(p)),false);
 const index=readFileSync(new URL('../public/binch/index.html',import.meta.url),'utf8');
 assert.match(index,/dungeon-prep\.js\?v=005/);assert.match(index,/dungeon-prep\.css\?v=003/);assert.match(index,/local-backup\.js\?v=007/);assert.match(index,/dungeon-journal\.js\?v=001/);
});

const progressModule={exports:{}};runInNewContext(js,{module:progressModule});
const progress=progressModule.exports;
const profile={data:{pseudo:'TaurenTest',realm:'Fictif'},race:'Tauren',classe:'Druide'};
const snap=(day,fields={})=>progress.snapshot(profile,{name:'TaurenTest',realm:'Fictif',queueProfile:['Tauren','Druide'],level:21,xp:450,xpMax:1000,zone:'Champ fictif',inventoryObservedValid:true,inventory:[{id:2770,count:3,bag:0,slot:1}],questLogAPI:'GetQuestLogTitle',questIdList:[],questLog:[{id:10,title:'Alpha',complete:true},{id:11,title:'Beta',complete:false}],updated:'2026-12-15T10:00:00Z',capturedAt:'2026-12-'+day+'T10:00:00Z',...fields});
test('Chronique : captures exactes agrégées, pas de quêtes ou de sac bruts ni de quantité inventée',()=>{
 const s=snap('01');assert.equal(s.copper,3);assert.equal(s.questCount,2);assert.equal(s.questReady,1);assert.equal(s.inventoryKnown,true);assert.equal(s.xp,450);assert.equal(s.questLog,undefined);assert.equal(s.inventory,undefined);
 const unknown=snap('02',{xp:null,xpMax:null,inventory:[],questLogAPI:'unavailable'});assert.equal(unknown.xp,null);assert.equal(unknown.copper,null);assert.equal(unknown.questCount,null);assert.equal(unknown.questReady,null);assert.equal(unknown.inventoryKnown,false);
 assert.equal(snap('03',{realm:'Autre'}),null);assert.equal(snap('03',{queueProfile:['Tauren','Chaman']}),null);assert.equal(snap('03',{capturedAt:'2026-02-31T10:00:00Z'}),null);
 assert.equal(snap('03',{questLog:[{id:10,title:'Alpha',complete:'false'}]}).questCount,null);
 assert.equal(snap('04',{questLog:[]}).questCount,0);assert.equal(snap('04',{inventory:[{id:2770}]}).copper,null);
 assert.equal(snap('04',{questIdList:['10']}).questReady,null);assert.equal(snap('04',{questIdList:null}).questReady,null);
});
test('Chronique : comparaison par date de capture et solde, aucune comparaison de relevé ancien non daté',()=>{
 const a=snap('01'),b=snap('02',{xp:800,zone:'Mont fictif',inventory:[{id:2770,count:6,bag:0,slot:1}],questLog:[{id:10,title:'Alpha',complete:false}]});
 let d=progress.compare(a,b);assert.match(d.lines.join(' '),/\+350 XP/);assert.match(d.lines.join(' '),/\+3 minerai/);assert.match(d.lines.join(' '),/-1 quête\(s\) dans le journal/);assert.match(d.lines.join(' '),/Mont fictif/);assert.match(d.warning,/soldes/);
 const level=snap('03',{level:22,xp:100});d=progress.compare(b,level);assert.match(d.lines.join(' '),/\+1 niveau/);assert.doesNotMatch(d.lines.join(' '),/XP/);
 const stale=snap('03',{capturedAt:'2026-12-01T10:00:00Z'});assert.equal(progress.compare(b,stale).lines.length,0);
 const old={...a,capturedAt:undefined};d=progress.compare(old,b);assert.equal(d.lines.length,0);assert.match(d.warning,/captures distinctes/);
 assert.equal(progress.compare(a,snap('02',{level:20})).lines.length,0);
});
test('Chronique : conflit de même date conserve le premier record, et les buckets voisins restent intacts',()=>{
 const a=snap('01'),b=snap('02');const db={[a.id]:{records:[a],conflicts:[]},unrelated:[{opaque:true}]},next=progress.observeState(db,b);
 assert.deepEqual(plain(next[a.id].records[0]),plain(a));assert.deepEqual(plain(next.unrelated),db.unrelated);assert.equal(db[a.id].records.length,1);assert.equal(progress.observeState(next,b),null);
 assert.equal(progress.bucketFor({[a.id]:{records:[a,a],conflicts:[]}},a.id),null);
 const conflict=progress.observeState(next,{...a,xp:300});assert.deepEqual(plain(conflict[a.id].records),plain(next[a.id].records));assert.deepEqual(plain(conflict[a.id].conflicts),[a.ts]);assert.equal(progress.observeState(conflict,a),null);
 assert.equal(progress.readHistory('{broken'),null);
});

test('Journal: identité/date/API complètes, contradictions et planification distinctes',()=>{
 const mod={exports:{}};runInNewContext(readFileSync(new URL('../public/binch/command-questlog.js',import.meta.url),'utf8'),{module:mod});
 const {inspect,questPinId}=mod.exports,now=Date.parse('2026-01-02T00:00:00Z');
 const p={data:{pseudo:'Fictif',realm:'Test'},race:'Humain',classe:'Mage'},last={name:'Fictif',realm:'Test',queueProfile:['Humain','Mage'],capturedAt:'2026-01-01T00:00:00Z',questLogAPI:'GetQuestLogTitle',questIdList:['2'],questLog:[{id:1,title:'Ouverte',complete:false},{id:2,title:'Prête',complete:true},{id:3,title:'Neuve',complete:false}]};
 const queue=JSON.stringify({version:1,rows:[{id:'q:1',state:2}],route:{budget:30,steps:[{id:'q:1',minutes:5,zone:''}]}});
 const r=inspect(p,last,queue,now);
 assert.equal(r.known,true);assert.equal(r.old,true);assert.equal(r.quests[0].state,2);assert.equal(r.quests[0].rank,1);assert.equal(r.quests[1].conflict,true);assert.equal(r.quests[2].rank,undefined);
 assert.equal(inspect({...p,data:{...p.data,realm:'Other'}},last,queue,now).known,false);
 assert.equal(inspect({...p,classe:'Druide'},last,queue,now).known,false);
 assert.equal(inspect(p,{...last,capturedAt:'2026-02-01T00:00:00Z'},queue,now).known,false);
 assert.equal(inspect(p,{...last,questLogAPI:'unknown'},queue,now).known,false);
 assert.equal(inspect(p,{...last,questLog:[last.questLog[0],last.questLog[0]]},queue,now).known,false);
 assert.equal(inspect(p,last,'broken',now).localKnown,false);
 assert.equal(inspect(p,{...last,questIdList:null},queue,now).flagsKnown,false);
 assert.notEqual(questPinId({id:1},r.identity),questPinId({id:1},['fictif','other','Humain','Mage']));
});

test('Chronique : cuivre inconnu sans preuve brute, doublons, compte zéro et coordonnées invalides, autres agrégats conservés',()=>{
 const row={id:2770,count:6,bag:0,slot:1};
 for(const fields of [{inventoryObservedValid:undefined},{inventoryObservedValid:false},{inventory:[row,{...row}]},{inventory:[row,{...row,id:123}]},{inventory:[{...row,count:0}]},{inventory:[{...row,count:-1}]},{inventory:[{...row,bag:5}]},{inventory:[{...row,slot:0}]},{inventory:[{...row,slot:101}]}]){
  const a=snap('01',{inventory:[row],...fields}),b=snap('02',{xp:800,inventory:[row]});
  assert.equal(a.copper,null);assert.equal(a.inventoryKnown,false);assert.equal(a.questCount,2);assert.equal(a.xp,450);
  assert.match(progress.compare(a,b).lines.join(' '),/\+350 XP/);assert.doesNotMatch(progress.compare(a,b).lines.join(' '),/cuivre/);
 }
 assert.equal(snap('01',{inventory:[row,{...row,slot:2}]}).copper,12);
 const a=snap('01'),b=snap('02');assert.equal(progress.compare({...a,ts:null,capturedAt:null},b).lines.length,0);
 assert.equal(progress.bucketFor({[a.id]:{records:[{...a,ts:null,capturedAt:null}],conflicts:[]}},a.id),null);
});
