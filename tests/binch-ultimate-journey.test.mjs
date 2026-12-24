import test from 'node:test';
import assert from 'node:assert/strict';
import '../public/binch/journey-engine.js';
const generate=globalThis.BinchJourneyEngine?.generate;
test('Ultimate: class-specific druid talent advice without inventing player talents',()=>{
 const p=generate({className:'Druide',race:'Tauren',level:14,imported:false,discoveries:[{id:'bag-quest',title:'Sac 12 places Horde',level:14,rec:16,priority:110,verified:true,available:true,category:'Secret majeur',source:'https://example.org',sourceName:'Guide sourcé'}]});
 assert.equal(p.profile.level,14);
 assert.ok(p.actions.some(x=>x.id==='discovery:bag-quest'));
 assert.ok(p.actions.some(x=>x.id==='action:talents'));
 assert.ok(p.actions.some(x=>x.id==='action:import'));
 assert.ok(p.next);
 assert.match(p.notice,/Pas de synchronisation WoW en direct/);
});
test('Ultimate: completed/hidden suggestions are not recommended again',()=>{
 const data=[{id:'quest-one',title:'Sac',priority:100,level:10,category:'Sac gratuit',verified:true,available:true}];
 const p=generate({level:18,discoveries:data,completed:['discovery:quest-one']});
 assert.equal(p.actions.some(x=>x.id==='discovery:quest-one'),false);
});
test('Ultimate: professions and modes affect ranking, no fictional economy data',()=>{
 const a=generate({className:'Druide',level:25,professions:['Dépeçage','Travail du cuir'],mode:'profession'});
 const b=generate({className:'Druide',level:25,professions:['Dépeçage','Travail du cuir'],mode:'solo'});
 const crafting=x=>x.actions.find(z=>z.id==='action:leather');
 assert.ok(crafting(a).score>crafting(b).score);
 assert.equal(JSON.stringify(a).includes('prix en cuivre'),false);
});
test('Ultimate: respect manual objective state and bound input',()=>{
 const p=generate({level:11,objectives:[{title:'Fabriquer une tente',id:'tent',level:12,done:false,priority:'Essentiel',type:'Métier'},{title:'Déjà fait',id:'done',done:true}]});
 assert.ok(p.actions.some(x=>x.id==='objective:tent'));
 assert.ok(!p.actions.some(x=>x.id==='objective:done'));
 assert.equal(p.actions.length<=12,true);
});

test('Ultimate: real local guild duties are ranked but never marked as Discord-confirmed',()=>{
 const p=generate({level:21,mode:'dungeon',guildTasks:[{id:'boss',title:'Préparer le groupe de donjon',priority:'urgent',status:'todo'},{id:'finished',title:'Raid terminé',priority:'urgent',status:'done'}]});
 const task=p.actions.find(x=>x.id==='guild:boss');
 assert.ok(task);
 assert.equal(task.page,'gm');
 assert.match(task.description,/pas une confirmation Discord/);
 assert.equal(p.actions.some(x=>x.id==='guild:finished'),false);
});


// Integration of the actual session module with an isolated DOM/storage fixture.
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
const sessionModule=readFileSync(new URL('../public/binch/ultimate-session.js',import.meta.url),'utf8');

function fakeSession(storage, plan, options={}){
 const nodes=new Map();
 const make=()=>({
  hidden:false, open:true, textContent:'', dataset:{}, parentElement:{}, handlers:{},
  addEventListener(type, cb){this.handlers[type]=cb},
  querySelectorAll(){return []},
  append(child){nodes.set(child.id,child)}
 });
 const $=id=>{if(id==='binch-ultimate-session')return nodes.get(id);if(!nodes.has(id))nodes.set(id,make());return nodes.get(id)};
 $('binch-ultimate-actions').after=x=>nodes.set(x.id,x);
 const subscribers=make(), storageSubscribers=make(), opened=[];
 const window={...storageSubscribers,BinchUltimate:{getPlan:()=>{const p=JSON.parse(storage.get('grimoire.hub.v3')||'{}');return {actions:plan.current,sessionIdentity:options.planIdentity??(p.data?.realm?'binch.ultimate.session.v2:'+JSON.stringify([p.data.pseudo.toLowerCase(),p.data.realm.toLowerCase(),p.race,p.classe]):null)}},open:x=>opened.push(x)}};
 const localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>{if(options.failWrites)throw Error('quota');storage.set(k,v)}};
 runInNewContext(sessionModule,{window,localStorage,document:{...subscribers,readyState:'complete',getElementById:$,createElement:make},navigator:{}});
 $('binch-ultimate-session').handlers.toggle();
 return { $, opened, summary:()=>window.BinchUltimateSession.summary(), open:key=>window.BinchUltimateSession.open(key), changed:()=>subscribers.handlers['binch:ultimate-updated'](),
  resume(id){$('binch-ultimate-session').handlers.click({target:{closest:selector=>selector==='[data-session-resume]'?{dataset:{sessionResume:id}}:null}})},
  check(id){const box={dataset:{sessionDone:id},checked:true};$('binch-ultimate-session').handlers.change({target:{closest:()=>box}})}
 };
}
const row=(id)=>({id,title:'Tâche '+id,page:'progression',when:'now',category:'Quêtes',origin:'Test'});
const profile=name=>JSON.stringify({data:{pseudo:name},race:'Tauren',classe:'Druide'});

test('session WoW : la liste active résiste aux recommandations et reprend au premier geste non coché',()=>{
 const storage=new Map([['grimoire.hub.v3',profile('A')]]);
 const plan={current:[row('a'),row('b'),row('c'),row('d')]};
 const ui=fakeSession(storage,plan), pick=ui.$('binch-ultimate-session-duration');
 pick.onchange({target:{value:'30'}});ui.$('binch-session-start').onclick();
 assert.equal(pick.disabled,true);
 ui.check('a');
 plan.current=[row('nouvelle')];ui.changed();
 assert.match(ui.$('binch-session-progress').textContent,/^1 \/ 3/);
 assert.equal(ui.$('binch-session-next-title').textContent,'Tâche b');
 ui.$('binch-session-next').onclick();assert.deepEqual(ui.opened,['progression']);
 const resumed=fakeSession(storage,plan);
 assert.equal(resumed.$('binch-session-next-title').textContent,'Tâche b');
 assert.match(resumed.$('binch-session-list').innerHTML,/Tâche c/);
 assert.doesNotMatch(resumed.$('binch-session-list').innerHTML,/Tâche (nouvelle|d)/);
 resumed.$('binch-session-finish').onclick();
 resumed.$('binch-session-keep').onclick();
 assert.match(resumed.$('binch-session-progress').textContent,/^1 \/ 3/);
 resumed.$('binch-session-finish').onclick();resumed.$('binch-session-finish').onclick();
 assert.match(resumed.$('binch-session-list').innerHTML,/Tâche nouvelle/);
 assert.equal(resumed.$('binch-ultimate-session-duration').disabled,false);
});
test('session WoW : isolation des personnages, migration des coches et aucun import implicite',()=>{
 const storage=new Map([['grimoire.hub.v3',profile('A')],['binch.ultimate.session.v1.a.tauren.druide',JSON.stringify({duration:30,checked:['a']})]]);
 const plan={current:[row('a'),row('b')]};
 const ui=fakeSession(storage,plan);
 assert.match(ui.$('binch-session-progress').textContent,/^1 \/ 2/);
 ui.$('binch-session-start').onclick();
 storage.set('grimoire.hub.v3',profile('B'));ui.changed();
 assert.match(ui.$('binch-session-progress').textContent,/^0 \/ 2/);
 assert.equal(ui.$('binch-session-next').hidden,true);
 storage.set('grimoire.hub.v3',profile('A'));ui.changed();
 assert.match(ui.$('binch-session-progress').textContent,/^1 \/ 2/);
 assert.equal(ui.$('binch-session-next-title').textContent,'Tâche b');
 assert.deepEqual([...storage.keys()].sort(),['binch.ultimate.session.v1.a.tauren.druide','grimoire.hub.v3']);
});

const sessionKey='binch.ultimate.session.v1.a.tauren.druide';
const finish=ui=>{ui.$('binch-session-finish').onclick();ui.$('binch-session-finish').onclick()};
const saved=storage=>JSON.parse(storage.get(sessionKey));
test('Bilan WoW : la confirmation conserve les tâches et la reprise plafonnée ne les coche jamais automatiquement',()=>{
 const storage=new Map([['grimoire.hub.v3',profile('A')]]),plan={current:[row('a'),row('b'),row('c'),row('d')]};
 const ui=fakeSession(storage,plan);
 ui.$('binch-ultimate-session-duration').onchange({target:{value:'30'}});ui.$('binch-session-start').onclick();ui.check('a');
 ui.$('binch-session-finish').onclick();ui.$('binch-session-keep').onclick();
 assert.equal(saved(storage).history.length,0);assert.ok(saved(storage).active);
 finish(ui);const first=saved(storage).history[0];
 assert.equal(saved(storage).active,null);assert.deepEqual(first.rows.map(x=>x.id),['a','b','c']);assert.deepEqual(first.checked,['a']);
 assert.match(ui.$('binch-session-history-list').innerHTML,/1 \/ 3 cochées/);
 assert.match(ui.$('binch-session-history-list').innerHTML,/Reprendre 2 \/ 2 tâches restantes/);
 plan.current=[row('a'),row('b'),row('d'),row('e')];
 const resumed=fakeSession(storage,plan);resumed.resume(first.id);
 assert.deepEqual(saved(storage).active.rows.map(x=>x.id),['b','c','d']);assert.deepEqual(saved(storage).active.checked,[]);
 assert.equal(saved(storage).history.length,1);
 resumed.check('b');finish(resumed);
 assert.match(resumed.$('binch-session-history-list').innerHTML,/Non cochée alors \(cochée ensuite\) : Tâche b/);
 resumed.resume(first.id);assert.deepEqual(saved(storage).active.rows.map(x=>x.id),['c','d','e']);
 assert.deepEqual(saved(storage).active.checked,[]);assert.deepEqual(saved(storage).history[1],first);
 assert.deepEqual([...storage.keys()].sort(),[sessionKey,'grimoire.hub.v3']);
});
test('Bilan WoW : historique limité à cinq, isolé par personnage et texte échappé',()=>{
 const storage=new Map([['grimoire.hub.v3',profile('A')]]),plan={current:[row('a')]};const ui=fakeSession(storage,plan);
 for(let i=0;i<6;i++){
  plan.current=[{...row('task-'+i),title:i===5?'<img src=x onerror=alert(1)>':'Tâche '+i}];
  ui.changed();ui.$('binch-session-start').onclick();finish(ui);
 }
 assert.equal(saved(storage).history.length,5);
 assert.equal(saved(storage).history.some(x=>x.rows[0].id==='task-0'),false);
 assert.doesNotMatch(ui.$('binch-session-history-list').innerHTML,/<img src=/);
 assert.match(ui.$('binch-session-history-list').innerHTML,/&lt;img src=/);
 storage.set('grimoire.hub.v3',profile('B'));ui.changed();assert.match(ui.$('binch-session-history-list').innerHTML,/Aucun bilan/);
 storage.set('grimoire.hub.v3',profile('A'));ui.changed();assert.match(ui.$('binch-session-history-count').textContent,/^5 \/ 5/);
});
test('Bilan WoW : un échec de stockage ou une autre page ne doit pas écraser la session',()=>{
 const storage=new Map([['grimoire.hub.v3',profile('A')]]),plan={current:[row('a'),row('b')]},options={failWrites:false};const ui=fakeSession(storage,plan,options);
 ui.$('binch-session-start').onclick();ui.check('a');const initial=storage.get(sessionKey);
 options.failWrites=true;finish(ui);
 assert.equal(storage.get(sessionKey),initial);assert.equal(ui.$('binch-session-finish').hidden,false);assert.match(ui.$('binch-session-message').textContent,/Bilan non confirmé/);
 options.failWrites=false;ui.$('binch-session-keep').onclick();
 const elsewhere={...saved(storage),checked:['new']};storage.set(sessionKey,JSON.stringify(elsewhere));
 finish(ui);assert.deepEqual(saved(storage),elsewhere);assert.equal(ui.$('binch-session-finish').hidden,false);
});
test('Bilan WoW : données locales illisibles conservées sans écriture',()=>{
 const storage=new Map([['grimoire.hub.v3',profile('A')],[sessionKey,'{illisible']]);
 const ui=fakeSession(storage,{current:[row('a')]});assert.equal(ui.$('binch-session-start').disabled,true);
 ui.$('binch-session-start').onclick();ui.check('a');assert.equal(storage.get(sessionKey),'{illisible');assert.match(ui.$('binch-session-message').textContent,/conservé sans modification/);
});

test('Bilan WoW : reprendre 30 minutes depuis une longue session garde le reste dans le bilan',()=>{
 const storage=new Map([['grimoire.hub.v3',profile('A')]]),plan={current:Array.from({length:8},(_,i)=>row('task-'+i))};const ui=fakeSession(storage,plan);
 ui.$('binch-ultimate-session-duration').onchange({target:{value:'120'}});ui.$('binch-session-start').onclick();ui.check('task-0');finish(ui);
 const first=saved(storage).history[0];assert.equal(first.rows.length,8);
 ui.$('binch-ultimate-session-duration').onchange({target:{value:'30'}});
 assert.match(ui.$('binch-session-history-list').innerHTML,/Reprendre 3 \/ 7 tâches restantes/);
 ui.resume(first.id);assert.deepEqual(saved(storage).active.rows.map(x=>x.id),['task-1','task-2','task-3']);
 assert.deepEqual(saved(storage).history[0],first);
});

test('Carnet exact : homonymes de royaume, race/classe, legacy sans attribution et reprise réelle',()=>{
 const pr=(realm,classe='Druide')=>JSON.stringify({data:{pseudo:'A',realm},race:'Tauren',classe});
 const keyA='binch.ultimate.session.v2:'+JSON.stringify(['a','testa','Tauren','Druide']);
 const legacy=JSON.stringify({duration:30,checked:['a']});const storage=new Map([['grimoire.hub.v3',pr('TestA')],[sessionKey,legacy]]),plan={current:[row('a'),row('b')]};
 const ui=fakeSession(storage,plan);assert.equal(ui.summary().legacy,true);assert.equal(ui.summary().active,false);assert.equal(storage.has(keyA),false);assert.match(ui.$('binch-session-progress').textContent,/^0 \/ 2/);
 ui.$('binch-session-start').onclick();ui.check('a');assert.equal(ui.summary().next,'Tâche b');assert.equal(ui.summary().done,1);const original=storage.get(keyA);
 storage.set('grimoire.hub.v3',pr('TestB'));ui.changed();assert.equal(ui.summary().active,false);assert.equal(ui.open(keyA),false);assert.doesNotMatch(ui.$('binch-session-identity').textContent,/TestA/);
 ui.$('binch-session-start').onclick();assert.equal(storage.get(keyA),original);assert.equal(ui.summary().done,0);
 storage.set('grimoire.hub.v3',pr('TestA','Mage'));ui.changed();assert.equal(ui.summary().active,false);
 storage.set('grimoire.hub.v3',pr('TestA'));ui.changed();assert.equal(ui.open(keyA),true);assert.equal(ui.summary().next,'Tâche b');finish(ui);
 const restored=fakeSession(storage,plan);assert.equal(restored.summary().blocked,false);assert.equal(restored.summary().history,1);assert.equal(storage.get(sessionKey),legacy);
 restored.resume(JSON.parse(storage.get(keyA)).history[0].id);assert.equal(restored.summary().next,'Tâche b');assert.equal(restored.summary().done,0);
});
test('Carnet exact : clic périmé après changement silencieux de personnage ne modifie aucun carnet',()=>{
 const pr=realm=>JSON.stringify({data:{pseudo:'A',realm},race:'Tauren',classe:'Druide'});const storage=new Map([['grimoire.hub.v3',pr('TestA')]]),plan={current:[row('a'),row('b')]},ui=fakeSession(storage,plan);
 ui.$('binch-session-start').onclick();const original=storage.get(ui.summary().key);storage.set('grimoire.hub.v3',pr('TestB'));ui.check('a');assert.equal(storage.size,2);assert.equal(ui.summary().active,false);assert.match(ui.$('binch-session-message').textContent,/modifié ailleurs/);
 storage.set('grimoire.hub.v3',pr('TestA'));ui.changed();assert.equal(storage.get(ui.summary().key),original);assert.equal(ui.summary().done,0);
});
test('Carnet exact : aucune coche fantôme et aucun effacement sur échec de stockage ou format inconnu',()=>{
 const key='binch.ultimate.session.v2:'+JSON.stringify(['a','testa','Tauren','Druide']),storage=new Map([['grimoire.hub.v3',JSON.stringify({data:{pseudo:'A',realm:'TestA'},race:'Tauren',classe:'Druide'})]]),options={failWrites:true},plan={current:[row('a')]};const ui=fakeSession(storage,plan,options);
 ui.$('binch-session-start').onclick();assert.equal(ui.summary().active,false);assert.equal(storage.has(key),false);assert.match(ui.$('binch-session-message').textContent,/non confirmée/);
 options.failWrites=false;ui.$('binch-session-start').onclick();options.failWrites=true;ui.check('a');assert.equal(ui.summary().done,0);assert.equal(ui.$('binch-session-next-title').textContent,'Tâche a');
 storage.set(key,JSON.stringify({duration:30,checked:['a'],history:[{invalid:true}],active:null}));const raw=storage.get(key);const bad=fakeSession(storage,plan);assert.equal(bad.summary().blocked,true);bad.$('binch-session-start').onclick();assert.equal(storage.get(key),raw);
});

test('Carnet exact : une proposition du briefing périmée ne devient pas une session dans un autre royaume',()=>{
 const key='binch.ultimate.session.v2:'+JSON.stringify(['a','testa','Tauren','Druide']),storage=new Map([['grimoire.hub.v3',JSON.stringify({data:{pseudo:'A',realm:'TestB'},race:'Tauren',classe:'Druide'})]]),options={planIdentity:key},plan={current:[row('a')]};const ui=fakeSession(storage,plan,options);
 assert.equal(ui.$('binch-session-start').disabled,true);ui.$('binch-session-start').onclick();assert.equal(storage.size,1);
 options.planIdentity=ui.summary().key;ui.changed();assert.equal(ui.$('binch-session-start').disabled,false);ui.$('binch-session-start').onclick();assert.equal(ui.summary().active,true);
});
test('Carnet : sauvegarde volontaire inclut les deux espaces session, pas les captures WoW',()=>{
 const text=readFileSync(new URL('../public/binch/local-backup.js',import.meta.url),'utf8'),index=readFileSync(new URL('../public/binch/index.html',import.meta.url),'utf8');const prefixes=text.match(/const PREFIXES=\[[^\]]*\]/)[0];assert.match(prefixes,/'binch\.ultimate\.session\.v1\.'/);assert.match(prefixes,/'binch\.ultimate\.session\.v2:'/);assert.doesNotMatch(text.match(/const EXACT=\[[^\]]*\]/)[0],/grimoire\.bridge\.last/);assert.match(index,/local-backup\.js\?v=008/);
});
