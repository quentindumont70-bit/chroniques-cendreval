import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const script=fs.readFileSync(new URL('../big-cthu-beta/active-pulse.js',import.meta.url),'utf8');
const K={tasks:'big-cthu-v2-demo-tasks',agenda:'big-cthu-v2-agenda-v1',captures:'big-cthu-v2-inbox-v1',maison:'big-cthu-v2-maison-v1',music:'big-cthu-v2-passions-v1',pantry:'big-cthu-v2-pantry-v1',games:'big-cthu-v2-next-session-v1'};
function fixture(scope,view='local',overrides={}){
 const today=new Date(),date=[today.getFullYear(),String(today.getMonth()+1).padStart(2,'0'),String(today.getDate()).padStart(2,'0')].join('-');
 const records={[K.tasks]:[{id:'t',text:'Fictive',done:false}],[K.agenda]:[{id:'a',title:'RDV fictif',date}], [K.captures]:[{id:'c',title:'Capture fictive',status:'new'}], [K.maison]:[{id:'m',name:'Maison fictive',status:'doing',due:date}],[K.music]:[{id:'x',title:'Studio fictif',mode:'musique',status:'active'}],[K.pantry]:[{name:'Stock fictif',kind:'DLC',date}],[K.games]:[{game:'Jeu fictif',text:'Session fictive',done:false}]};
 Object.assign(records,overrides);const queried=[];let writes=0;
 const els=new Map();const node=()=>({children:[],textContent:'',hidden:false,append(...x){this.children.push(...x)},replaceChildren(...x){this.children=x},setAttribute(){}});for(const id of ['activePulseList','dailyNow','dailyNowList','dailyNowStatus','dailyNowAll','dailyNowTabs','dailyNowMore','dailyScopeNotice','dailyScopeText','activePulseCategory','activePulsePinPick','activePulsePinButton'])els.set(id,node());
 const document={body:{dataset:{cockpitView:view,localPulseScope:scope}},getElementById:id=>els.get(id),createElement:node,readyState:'loading',addEventListener(){}};
 const box={document,window:{addEventListener(){},BigCthuActionFavorites:{read:()=>({ids:['Maison:m','Musique:x','Priorités:t'],blocked:false})}},localStorage:{getItem(k){queried.push(k);return JSON.stringify(records[k]??null)},setItem(){writes++}},Date};
 vm.runInNewContext(script.slice(0,script.lastIndexOf('})();'))+'globalThis.collectScoped=(kind="all",term="")=>collect(false,8,kind,term,[],scopedKinds());globalThis.render=render;})();',box);
 return{box,els,queried,writes:()=>writes,collect:(...args)=>JSON.parse(JSON.stringify(box.collectScoped(...args)))}
}
test('local scope only reads selected families and transverse actions; top digest independent of detailed filter',()=>{
 const f=fixture('["agenda"]'),d=f.collect('all','introuvable');
 assert.deepEqual(d.items,[]);assert.deepEqual(d.summaryItems.map(x=>x.kind),['Agenda','Priorités']);assert.equal(d.total,3);
 assert.deepEqual(new Set(f.queried),new Set([K.agenda,K.tasks,K.captures]));
 assert.equal(f.writes(),0);
 f.box.render();const pick=f.els.get('activePulsePinPick');assert.ok(pick.children.every(x=>!String(x.value).startsWith('Maison:')&&!String(x.value).startsWith('Musique:')));
 assert.equal(f.els.get('dailyNowList').children.length,1);assert.deepEqual(d.dailyGroups.today.map(x=>x.kind),['Agenda']);assert.deepEqual(d.dailyGroups.captures.map(x=>x.kind),['Captures']);assert.equal(f.els.get('dailyNowTabs').children.length,5);
});
test('unreadable family selection fails closed to transverse scope, no stored preference rewritten',()=>{
 for(const bad of ['broken','null','["maison","maison"]','["musique"]']){
  const f=fixture(bad),d=f.collect();assert.deepEqual(d.items.map(x=>x.kind),['Priorités','Captures']);
  assert.deepEqual(new Set(f.queried),new Set([K.tasks,K.captures]));f.box.render();assert.match(f.els.get('dailyNowStatus').textContent,/illisible/);assert.match(f.els.get('dailyScopeText').textContent,/Choix des outils illisible/);assert.equal(f.writes(),0);
 }
});
test('full view keeps all old sources and hides local digest; scope can be toggled without changing records',()=>{
 const f=fixture('["agenda"]');f.box.render();assert.equal(f.els.get('dailyNow').hidden,false);
 f.box.document.body.dataset.cockpitView='full';f.queried.length=0;f.box.render();
 assert.equal(f.els.get('dailyNow').hidden,true);assert.deepEqual(new Set(f.queried),new Set(Object.values(K)));assert.equal(f.writes(),0);
});

test('inactive families cannot populate empty local summary, detailed list, counters or pin chooser',()=>{
 const f=fixture('[]','local',{[K.tasks]:[],[K.captures]:[]}),d=f.collect();assert.equal(d.total,0);assert.deepEqual(d.summaryItems,[]);
 f.box.render();assert.equal(f.els.get('dailyNowList').children.length,0);assert.match(f.els.get('dailyNowStatus').textContent,/Aucune action visible/);assert.match(f.els.get('dailyScopeText').textContent,/Agenda, Maison, Cuisine, Jeux, Sport/);assert.equal(f.els.get('dailyScopeNotice').hidden,false);
 assert.deepEqual(new Set(f.queried),new Set([K.tasks,K.captures]));assert.ok(f.els.get('activePulsePinPick').children.every(x=>!String(x.value).startsWith('Maison:')&&!String(x.value).startsWith('Musique:')));
});

test('Ma journée: notice des familles inactives neutre, sans données même si des captures leur sont destinées',()=>{
 const f=fixture('[]','local',{[K.tasks]:[],[K.captures]:[{id:'c',title:'Capture fictive',target:'maison',status:'new'}],[K.agenda]:[{id:'a',title:'SECRET RDV',date:'2026-12-25'}],[K.maison]:[{id:'m',name:'SECRET MAISON',status:'todo'}]});
 f.box.render();const text=f.els.get('dailyScopeText').textContent;
 assert.match(text,/Non inclus dans Ma journée : Agenda, Maison/);assert.doesNotMatch(text,/SECRET|[0-9]/);assert.ok(!f.queried.includes(K.agenda)&&!f.queried.includes(K.maison));assert.equal(f.writes(),0);
 assert.match(f.collect().dailyGroups.captures[0].next,/Maison hors de Ma journée/);
 f.box.document.body.dataset.localPulseScope='["agenda","maison","nutrition","gaming","sport"]';f.box.render();assert.equal(f.els.get('dailyScopeNotice').hidden,true);
 f.box.document.body.dataset.cockpitView='full';f.box.render();assert.equal(f.els.get('dailyScopeNotice').hidden,true);
});
test('Ma journée: heures, dates, catégories et compteurs distincts sans dupliquer les priorités',()=>{
 const now=new Date(),date=n=>{const d=new Date(now);d.setDate(d.getDate()+n);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
 const f=fixture('["agenda","maison","nutrition","gaming"]','local',{[K.agenda]:[{id:'late',title:'Rdv hier',date:date(-1),time:'12:00'},{id:'early',title:'Rdv matin',date:date(0),time:'00:00'},{id:'lateToday',title:'Rdv soir',date:date(0),time:'23:59'},{id:'future',title:'Rdv demain',date:date(1),time:'08:30'}],[K.maison]:[{id:'late',name:'Maison en retard',status:'todo',due:date(-2)},{id:'future',name:'Maison plus tard',status:'todo',due:date(30)},{id:'none',name:'Sans date',status:'doing'},{id:'invalid',name:'Date inconnue',status:'doing',due:'invalid'}]});
 const d=f.collect('all','introuvable');assert.equal(d.items.length,0);assert.deepEqual(new Set(d.dailyGroups.today.map(x=>x.title)),new Set(['Rdv soir','Stock fictif','Rdv matin']));assert.ok(d.dailyGroups.today.some(x=>x.time==='23:59'));if(d.dailyGroups.today.find(x=>x.title==='Rdv matin').passed)assert.equal(d.dailyGroups.today.at(-1).title,'Rdv matin');
 assert.deepEqual(d.dailyGroups.late.map(x=>x.title),['Maison en retard']);assert.deepEqual(d.dailyGroups.future.map(x=>x.title),['Rdv demain','Maison plus tard']);assert.ok(d.dailyGroups.undated.some(x=>x.dateInvalid===true&&x.title==='Date inconnue'));assert.ok(d.dailyGroups.undated.some(x=>x.kind==='Jeux'));assert.deepEqual(d.dailyGroups.captures.map(x=>x.title),['Capture fictive']);assert.ok(Object.values(d.dailyGroups).flat().every(x=>x.kind!=='Priorités'&&x.title!=='Rdv hier'&&x.kind!=='Musique'));
 f.box.render();const tabs=f.els.get('dailyNowTabs');tabs.children[1].onclick();assert.equal(f.els.get('dailyNowList').children[0].href,'./maison.html#job=late');tabs.children[4].onclick();assert.equal(f.els.get('dailyNowList').children[0].href,'./capture.html#capture=c');assert.equal(f.writes(),0);
});

test('Ma journée: groupe volumineux paginé et sans utilisation du détail filtré',()=>{
 const now=new Date(),date=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');const agenda=Array.from({length:12},(_,i)=>({id:String(i),title:'Exemple '+i,date}));const f=fixture('["agenda"]','local',{[K.agenda]:agenda});f.box.render();assert.equal(f.els.get('dailyNowList').children.length,2);const more=f.els.get('dailyNowMore');assert.match(more.textContent,/2 \/ 12/);more.onclick();assert.equal(f.els.get('dailyNowList').children.length,10);more.onclick();assert.equal(f.els.get('dailyNowList').children.length,12);more.onclick();assert.equal(f.els.get('dailyNowList').children.length,2);assert.equal(f.writes(),0);
});

test('Coque locale : quatre destinations exactes, état actif et préférence illisible sans écriture',()=>{
 const source=fs.readFileSync(new URL('../big-cthu-beta/local-shell.js',import.meta.url),'utf8'),box={module:{exports:{}}};vm.runInNewContext(source,box);const shell=box.module.exports;
 const plain=x=>JSON.parse(JSON.stringify(x));let reads=[],writes=0;const store={getItem:k=>{reads.push(k);return '"local"'},setItem:()=>writes++};assert.equal(shell.mode(store),'local');assert.deepEqual(reads,['big-cthu-cockpit-view-v1']);assert.equal(writes,0);
 assert.equal(shell.mode({getItem:()=>'"full"'}),'full');for(const val of [null,'broken','{"mode":"local"}','null','"FULL"'])assert.equal(shell.mode({getItem:()=>val}),'local');assert.equal(shell.mode({getItem:()=>{throw Error('blocked')}}),'local');
 assert.deepEqual(plain(shell.items('home')).map(x=>x[2]),['#haut','#priorities','#catalogue','./capture.html']);for(const page of ['agenda','maison','capture'])assert.deepEqual(plain(shell.items(page)).map(x=>x[1]),['Accueil','To-do','Outils','Capture']);assert.equal(shell.items('capture')[3][2],'#cthu-shell-top');assert.deepEqual(plain(shell.items('tournee')),[]);
 assert.equal(shell.active('home','#catalogue'),'tools');assert.equal(shell.active('home','#priority-fictive'),'todo');assert.equal(shell.active('home','#activePulse'),'todo');assert.equal(shell.items('maison')[1][2],'./index.html#priorities');assert.equal(shell.active('home','#haut'),'home');assert.equal(shell.active('maison','#job=fictive'),'tools');assert.equal(shell.active('capture','#capture=fictive'),'capture');
 for(const page of ['index','agenda','maison','capture']){const html=fs.readFileSync(new URL('../big-cthu-beta/'+page+'.html',import.meta.url),'utf8');assert.match(html,/local-shell\.js/);assert.match(html,/local-shell\.css/);assert.match(html,/data-cthu-shell-page=/)}const sw=fs.readFileSync(new URL('../big-cthu-beta/sw.js',import.meta.url),'utf8');assert.match(sw,/'\.\/local-shell\.js'/);assert.match(sw,/'\.\/local-shell\.css'/);
});

test('Ma journée: liste partiellement cochée agrégée, lecture uniquement si Cuisine active',()=>{
 const key='big-cthu-kitchen-shopping-v1',rows=[{id:'a',group:'Sans préférence',name:'Poires fictives',done:false},{id:'b',group:'La Vie Claire · frais',name:'Œufs fictifs',done:true}];
 const f=fixture('["nutrition"]','local',{[key]:rows}),d=f.collect();
 const card=d.dailyGroups.undated.find(x=>x.kind==='Courses');
 assert.equal(card.title,'Reprendre mes courses');assert.match(card.next,/1 restant.*1 \/ 2 cochés/);assert.equal(card.url,'./kitchen.html#courses');
 assert.ok(f.queried.includes(key));assert.equal(d.items.some(x=>x.kind==='Courses'),false);assert.equal(f.writes(),0);
 for(const [scope,view] of [['[]','local'],['broken','local'],['["nutrition"]','full']]){const n=fixture(scope,view,{[key]:rows});assert.equal(n.collect().dailyGroups.undated.some(x=>x.kind==='Courses'),false);assert.equal(n.queried.includes(key),false)}
 const complete=fixture('["nutrition"]','local',{[key]:rows.map(x=>({...x,done:true}))});assert.equal(complete.collect().dailyGroups.undated.some(x=>x.kind==='Courses'),false);
 const invalid=fixture('["nutrition"]','local',{[key]:[rows[0],rows[0]]});const bad=invalid.collect();assert.ok(bad.warnings);assert.equal(bad.dailyGroups.undated.some(x=>x.kind==='Courses'),false);
});

const spHtml=fs.readFileSync(new URL('../big-cthu-beta/spartiate.html',import.meta.url),'utf8');
const dStart=spHtml.indexOf('D=[',spHtml.indexOf('const E={'))+2,dEnd=spHtml.indexOf(';\nconst $=',dStart),spDays=JSON.parse(spHtml.slice(dStart,dEnd));
const manualSource=spHtml.slice(spHtml.indexOf('function spManualStep('),spHtml.indexOf('function spRenderManualEntry('));
function manualState(state,selected,custom=false,unavailable=false){return JSON.parse(JSON.stringify(vm.runInNewContext(manualSource+'spManualEntryState(days,state,selected,custom,unavailable)',{days:spDays,state,selected,custom,unavailable})))}
const sportKey='big-cthu-spartiate-rythme-v1';
test('Spartiate à son rythme : prochaine étape distincte historique, libre et calendrier ; validation volontaire',()=>{
 const state={mode:'manual',position:1,checks:{'0':{'0':true},'1':{'0':true,'1':true}}};
 const current=manualState(state,1);assert.equal(current.title,'Étape en cours');assert.match(current.detail,/2 \/ 6/);assert.equal(current.validate,false);
 const history=manualState(state,0);assert.match(history.title,/La Lance/);assert.equal(history.resume,true);assert.equal(history.validate,false);
 const free=manualState(state,1,true);assert.equal(free.resume,true);assert.equal(free.validate,false);
 const rest=manualState({...state,position:6},6);assert.match(rest.detail,/Repos à valider/);assert.equal(rest.validate,true);
 const complete=manualState({...state,position:84},6);assert.equal(complete.title,'Cycle de 12 semaines validé');assert.equal(complete.validate,false);
 assert.equal(manualState({...state,mode:'calendar'},1),null);assert.match(manualState(state,1,false,true).title,/vérifier/);
 const prompt=vm.runInNewContext(manualSource+'spValidationPrompt(spManualStep(days,state))',{days:spDays,state});assert.match(prompt,/2 \/ 6.*partielle/);
 const full={...state,checks:{'1':Object.fromEntries(spDays[1][4].map((e,i)=>[String(i),true]))}};assert.equal(manualState(full,1).validate,true);
 assert.match(spHtml,/JSON\.stringify\(s\.checks\[expected\]\?\?\{\}\)===expectedChecks/);
});
test('Ma journée: reprise Sport strictement limitée à une famille active, plan exact et aucun compteur historique modifié',()=>{
 const state={mode:'manual',position:2,checks:{'2':{'wheel':true,'0':true}}},f=fixture('["sport"]','local',{[sportKey]:state}),d=f.collect();
 const card=d.dailyGroups.undated.find(x=>x.kind==='Sport');assert.match(card.title,/Les Piliers/);assert.match(card.next,/2 \/ 6/);assert.equal(card.url,'./spartiate.html#sp-entry');assert.equal(d.items.some(x=>x.kind==='Sport'),false);assert.equal(f.writes(),0);
 const mirror=vm.runInNewContext(script.slice(script.indexOf('const SPORT_STEPS='),script.indexOf('function sportDigest('))+'SPORT_STEPS');assert.deepEqual(JSON.parse(JSON.stringify(mirror)),spDays.map(d=>[d[1],d[4].map((e,i)=>e[0]==='wheel'?'wheel':String(i))]));
 for(const [scope,view] of [['[]','local'],['broken','local'],['["sport"]','full']]){const n=fixture(scope,view,{[sportKey]:state});assert.equal(n.collect().dailyGroups.undated.some(x=>x.kind==='Sport'),false);assert.equal(n.queried.includes(sportKey),false)}
 for(const value of [{...state,mode:'calendar'},{...state,position:84},{...state,checks:{'2':{'bogus':true}}}]){const n=fixture('["sport"]','local',{[sportKey]:value});assert.equal(n.collect().dailyGroups.undated.some(x=>x.kind==='Sport'),false)}
});
