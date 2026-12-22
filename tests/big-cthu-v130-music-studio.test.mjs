import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';

const read=name=>readFile(new URL('../big-cthu-beta/'+name,import.meta.url),'utf8');
const KEY='big-cthu-v2-passions-v1';
function fake({seed,failWrites=false,confirm=true}={}){
 const data=new Map(seed===undefined?[]:[[KEY,seed]]),nodes=new Map(),events=new Map();
 const create=()=>({value:'',textContent:'',children:[],dataset:{},listeners:{},href:'',className:'',attrs:{},
  append(...items){this.children.push(...items)},
  replaceChildren(...items){this.children=[...items]},
  removeChild(item){this.children=this.children.filter(child=>child!==item)},
  querySelector(selector){return this.children.find(child=>'.'+child.className===selector)},
  addEventListener(key,cb){this.listeners[key]=cb},
  setAttribute(key,value){this.attrs[key]=value},
  focus(){this.focused=true},classList:{add(){}}});
 for(const id of ['studio-form','studio-title','studio-next','studio-list','studio-count','studio-status','studio-view','studio-search','studio-archive-count','studio-release-count','studio-resume','studio-resume-title','studio-resume-note','studio-resume-button'])nodes.set(id,create());
 const find=(node,id)=>node.id===id?node:node.children.map(child=>find(child,id)).find(Boolean);
 const document={readyState:'complete',getElementById:id=>nodes.get(id)||find(nodes.get('studio-list'),id),createElement:create,addEventListener(){}};
 let writes=0;
 const localStorage={
  getItem:key=>data.get(key)??null,
  setItem(key,value){writes++;if(failWrites)throw Error('quota');data.set(key,value)}
 };
 return {data,nodes,document,localStorage,writes:()=>writes,confirm:()=>confirm,window:{addEventListener:(name,fn)=>events.set(name,fn)},
  event:(name,value)=>events.get(name)?.(value),
  changeView:value=>{const el=nodes.get('studio-view');el.value=value;el.listeners.change()},
  search:value=>{const el=nodes.get('studio-search');el.value=value;el.listeners.input()},
  submit(){nodes.get('studio-form').listeners.submit({preventDefault(){}})},
  list:()=>nodes.get('studio-list').children,
  rows:()=>JSON.parse(data.get(KEY)||'[]')};
}
async function setup(opts){
 const env=fake(opts),js=await read('musique-studio.js');
 runInNewContext(js,{document:env.document,localStorage:env.localStorage,window:env.window,location:opts?.location,confirm:env.confirm,JSON,Math,Date,Set,Object},{timeout:1200});
 return env;
}
const legacy={id:'old-song',mode:'musique',title:'Mix original fictif',date:'2026-11-13',metric:'174 BPM',note:'Revoir le drop',status:'planned'};
const workout={id:'training',mode:'muscu',title:'Tractions fictives',date:'2026-11-13',metric:'5',note:'',status:'done'};

test('V130: retrouver une ancienne piste et conserver les entrées non musicales',async()=>{
 const env=await setup({seed:JSON.stringify([workout,legacy])});
 assert.equal(env.list().length,1);
 assert.equal(env.list()[0].children[0].textContent,'Mix original fictif');
 assert.equal(env.list()[0].children[2].textContent,'Revoir le drop');
 assert.equal(env.writes(),0);
 assert.equal(env.rows()[0].mode,'muscu');
});

test('V130: créer une piste et prochaine action sans saisir la date ni dupliquer une base',async()=>{
 const env=await setup({seed:JSON.stringify([workout])});
 env.nodes.get('studio-title').value='Brouillon DnB fictif';
 env.nodes.get('studio-next').value='Rééquilibrer les basses';
 env.submit();
 const rows=env.rows();
 assert.equal(rows.length,2);
 assert.deepEqual(rows[0],workout);
 assert.equal(rows[1].mode,'musique');
 assert.equal(rows[1].note,'Rééquilibrer les basses');
 assert.equal(rows[1].status,'active');
 assert.match(rows[1].date,/^\d{4}-\d{2}-\d{2}$/);
 assert.equal(env.nodes.get('studio-title').value,'');
});

test('V130: terminer un projet confirmé sans toucher aux autres passions',async()=>{
 const env=await setup({seed:JSON.stringify([legacy,workout])});
 const actions=env.list()[0].children.at(-1);
 actions.children.find(button=>button.attrs['aria-label']==='Terminer le projet '+legacy.title).listeners.click();
 assert.equal(env.rows()[0].status,'done');
 assert.deepEqual(env.rows()[1],workout);
 assert.equal(env.list()[0].textContent,'Aucun projet en cours : une idée suffit pour commencer.');
});

test('V130: annulation de confirmation et stockage indisponible ne changent rien',async()=>{
 const seed=JSON.stringify([legacy]);
 const canceled=await setup({seed,confirm:false});
 canceled.list()[0].children.at(-1).children.find(button=>button.attrs['aria-label']==='Terminer le projet '+legacy.title).listeners.click();
 assert.equal(canceled.data.get(KEY),seed);
 const full=await setup({seed,failWrites:true});
 full.nodes.get('studio-title').value='Autre projet';
 full.nodes.get('studio-next').value='Prochaine action';
 full.submit();
 assert.equal(full.data.get(KEY),seed);
 assert.match(full.nodes.get('studio-status').textContent,/Sauvegarde indisponible/);
});

test('V130: stockage corrompu protégé, aucune écriture destructrice',async()=>{
 const env=await setup({seed:'{corrompu'});
 env.nodes.get('studio-title').value='Nouvelle piste';
 env.nodes.get('studio-next').value='Action';
 env.submit();
 assert.equal(env.data.get(KEY),'{corrompu');
 assert.equal(env.writes(),0);
 assert.match(env.nodes.get('studio-status').textContent,/bloquée/);
});

test('V130: route, thèmes, sauvegarde et cache sur les vraies pages existantes',async()=>{
 const [page,home,passions,sw,backup,js,tour]=await Promise.all(['musique.html','index.html','passions.html','sw.js','sauvegardes.html','musique-studio.js','tournee-complete.html'].map(read));
 assert.match(page,/data-cthu-theme-tentacle="yes"/);
 assert.match(page,/id="studio-form"/);
 assert.doesNotMatch(page,/type="date"|datetime-local/);
 assert.match(home,/location.href='\.\/musique.html'/);
 assert.match(passions,/href="\.\/musique.html"/);
 assert.match(sw,/'\.\/musique.html'/);
 assert.match(sw,/'\.\/musique-studio.js'/);
 assert.match(backup,/big-cthu-v2-passions-v1/);
 assert.doesNotMatch(js,/fetch\(|XMLHttpRequest|WebSocket|tidel_|Topaze/);
 assert.doesNotMatch(tour,/musique-studio\.js/);
});

test('Afficher plus préserve le brouillon, puis permet de l’enregistrer',async()=>{
 const records=Array.from({length:42},(_,i)=>({...legacy,id:'project-'+i,title:'Projet fictif '+i,status:'active'}));
 const env=await setup({seed:JSON.stringify(records)});
 const first=env.list()[0];
 first.children.at(-1).children[1].listeners.click();
 const form=first.querySelector('.studio-edit');
 const field=form.children[0].children[0];
 field.value="Paroles de la piste à synchroniser";
 env.list().at(-1).listeners.click();
 assert.equal(env.list()[0],first);
 assert.equal(first.querySelector('.studio-edit'),form);
 assert.equal(field.value,"Paroles de la piste à synchroniser");
 assert.equal(env.list()[20].id,'studio-project-20');
 assert.equal(env.list()[20].focused,true);
 assert.equal(env.list().length,41);
 env.list().at(-1).listeners.click();
 assert.equal(env.list().length,42);
 assert.equal(new Set(env.list().map(card=>card.id)).size,42);
 assert.equal(first.querySelector('.studio-edit'),form);
 assert.equal(env.writes(),0);
 form.listeners.submit({preventDefault(){}});
 assert.equal(env.rows()[0].note,"Paroles de la piste à synchroniser");
 assert.equal(env.writes(),1);
});

test('Le raccourci direct reste unique quand son projet rejoint la page suivante',async()=>{
 const records=Array.from({length:42},(_,i)=>({...legacy,id:'project-'+i,title:'Projet fictif '+i,status:'active'}));
 const env=await setup({seed:JSON.stringify(records),location:{hash:'#studio=project-25'}});
 const linked=env.list()[0];
 assert.equal(linked.id,'studio-project-25');
 linked.children.at(-1).children[1].listeners.click();
 const form=linked.querySelector('.studio-edit');
 form.children[0].children[0].value='Garder ce brouillon';
 env.list().at(-1).listeners.click();
 assert.equal(env.list()[0],linked);
 assert.equal(env.list().filter(card=>card.id===linked.id).length,1);
 assert.equal(linked.querySelector('.studio-edit'),form);
 assert.equal(form.children[0].children[0].value,'Garder ce brouillon');
 assert.equal(env.writes(),0);
});

const archived={...legacy,id:'archive-song',title:'Échantillon terminé fictif',status:'done',metric:'174 BPM'};
const active={...legacy,id:'active-song',title:'Mix actif fictif',status:'active'};
const titles=env=>env.list().filter(x=>x.id).map(x=>x.children[0].textContent);
test('Studio : les archives, les filtres et la recherche restent en lecture seule',async()=>{
 const seed=JSON.stringify([legacy,workout,archived,active]);
 const env=await setup({seed});
 assert.deepEqual(titles(env),[active.title,legacy.title]);
 assert.match(env.nodes.get('studio-archive-count').textContent,/1 terminé/);
 assert.match(env.nodes.get('studio-archive-count').textContent,/ne signifie pas publié/);
 env.changeView('done');assert.deepEqual(titles(env),[archived.title]);
 env.search('echantillon 174');assert.deepEqual(titles(env),[archived.title]);
 env.search('inexistant');assert.deepEqual(titles(env),[]);
 env.search('');env.changeView('planned');assert.deepEqual(titles(env),[legacy.title]);
 env.changeView('active');assert.deepEqual(titles(env),[active.title]);
 env.changeView('all');assert.deepEqual(titles(env),[active.title,legacy.title,archived.title]);
 assert.equal(env.writes(),0);assert.equal(env.data.get(KEY),seed);
});
test('Studio : réouvrir une archive ne change que son statut, ni son BPM ni les autres passions',async()=>{
 const seed=JSON.stringify([workout,archived]);
 const env=await setup({seed});env.changeView('done');
 env.list()[0].children.at(-1).children[0].listeners.click();
 assert.deepEqual(env.rows(),[workout,{...archived,status:'active'}]);
 assert.equal(env.writes(),1);assert.deepEqual(titles(env),[]);
 env.changeView('active');assert.deepEqual(titles(env),[archived.title]);
 const no=await setup({seed,confirm:false});no.changeView('done');no.list()[0].children.at(-1).children[0].listeners.click();assert.equal(no.writes(),0);
 const full=await setup({seed,failWrites:true});full.changeView('done');full.list()[0].children.at(-1).children[0].listeners.click();assert.equal(full.data.get(KEY),seed);assert.deepEqual(titles(full),[archived.title]);
});
test('Studio : une archive liée ouvre automatiquement la vue Terminés sans écrire',async()=>{
 const env=await setup({seed:JSON.stringify([legacy,archived]),location:{hash:'#studio='+archived.id}});
 assert.equal(env.nodes.get('studio-view').value,'done');assert.deepEqual(titles(env),[archived.title]);assert.equal(env.writes(),0);
});
test('Studio : ni un filtre ni une mise à jour concurrente ne détruit un brouillon ou une autre note',async()=>{
 const env=await setup({seed:JSON.stringify([active,workout,archived])});
 const card=env.list()[0];card.children.at(-1).children[1].listeners.click();
 const form=card.querySelector('.studio-edit'),input=form.children[0].children[0];input.value='Mon brouillon local';
 env.changeView('done');assert.equal(env.nodes.get('studio-view').value,'open');assert.equal(env.list()[0],card);
 env.search('absent');assert.equal(env.nodes.get('studio-search').value,'');assert.equal(input.value,'Mon brouillon local');
 env.data.set(KEY,JSON.stringify([{...active,note:'Note enregistrée ailleurs'},workout,archived]));
 env.event('storage',{key:KEY});assert.equal(env.list()[0],card);assert.equal(input.value,'Mon brouillon local');
 form.listeners.submit({preventDefault(){}});
 assert.equal(env.writes(),0);assert.equal(env.rows()[0].note,'Note enregistrée ailleurs');assert.equal(input.value,'Mon brouillon local');
 assert.match(env.nodes.get('studio-status').textContent,/brouillon est conservé/);
 form.children.at(-1).children[1].listeners.click();
 assert.equal(env.list()[0].children[2].textContent,'Note enregistrée ailleurs');assert.equal(env.writes(),0);
});
test('Studio : les nouveaux contrôles sont accessibles et l’Academy est préservée',async()=>{
 const page=await read('musique.html');
 assert.match(page,/<select id="studio-view" aria-controls="studio-list">/);
 assert.match(page,/<option value="done">Terminés<\/option>/);
 assert.match(page,/id="studio-archive-count"[^>]*aria-live="polite"/);
 assert.match(page,/bobinch-academy\.quentin-dumont70\.chatgpt\.site/);
 assert.match(page,/musique-studio\.js\?v=137/);
});

test('Studio : reprendre le dernier actif depuis les archives sans écrire ni perdre un brouillon',async()=>{
 const active={...legacy,id:'active-demo',date:'2026-11-14',status:'active',title:'Actif fictif'};
 const planned={...legacy,id:'planned-demo',date:'2026-11-15'};
 const env=await setup({seed:JSON.stringify([active,planned,workout])});
 assert.equal(env.nodes.get('studio-resume-title').textContent,active.title);
 env.changeView('done');env.search('inconnu');
 const resume=env.nodes.get('studio-resume-button');
 resume.listeners.click();
 assert.equal(env.nodes.get('studio-view').value,'open');
 assert.equal(env.nodes.get('studio-search').value,'');
 const card=env.document.getElementById('studio-active-demo');
 assert.equal(card.focused,true);
 assert.equal(env.writes(),0);
 const edit=card.children.at(-1).children.find(x=>x.textContent.includes('Modifier'));
 edit.listeners.click();
 const snapshot=env.list()[0];
 resume.listeners.click();
 assert.equal(env.list()[0],snapshot);
 assert.match(env.nodes.get('studio-status').textContent,/avant de changer/);
 assert.equal(env.writes(),0);
});

test('Studio : reprise planifiée, changement dans un autre onglet et absence de projet ouvert',async()=>{
 const active={...legacy,id:'other-tab-active',title:'Nouveau projet fictif',status:'active'};
 const env=await setup({seed:JSON.stringify([legacy,workout])});
 const panel=env.nodes.get('studio-resume'),resume=env.nodes.get('studio-resume-button');
 assert.equal(panel.hidden,false);
 assert.equal(resume.textContent,'Ouvrir le prochain projet');
 resume.listeners.click();
 assert.equal(env.document.getElementById('studio-old-song').focused,true);
 env.data.set(KEY,JSON.stringify([legacy,active,workout]));
 env.event('storage',{key:KEY});
 assert.equal(resume.textContent,'Reprendre ce projet');
 assert.equal(env.nodes.get('studio-resume-title').textContent,active.title);
 resume.listeners.click();
 assert.equal(env.document.getElementById('studio-other-tab-active').focused,true);
 env.data.set(KEY,JSON.stringify([{...legacy,status:'done'},{...active,status:'done'},workout]));
 env.event('storage',{key:KEY});
 assert.equal(panel.hidden,true);
 assert.equal(env.writes(),0);
});

test('Studio : renommer une piste sans prochaine action, protéger les changements concurrents',async()=>{
 const initial={...legacy,status:'active',note:''};
 const env=await setup({seed:JSON.stringify([initial,workout])});
 let card=env.list()[0];
 card.children.at(-1).children.find(x=>x.textContent.includes('Modifier')).listeners.click();
 let form=card.querySelector('.studio-edit'),title=form.children[1].children[0];
 assert.equal(title.value,initial.title);title.value='Nouveau titre fictif';
 form.listeners.submit({preventDefault(){}});
 assert.equal(env.rows()[0].title,'Nouveau titre fictif');assert.equal(env.rows()[0].id,initial.id);assert.equal(env.rows()[0].note,'');assert.equal(env.rows()[0].metric,initial.metric);assert.deepEqual(env.rows()[1],workout);
 card=env.list()[0];card.children.at(-1).children.find(x=>x.textContent.includes('Modifier')).listeners.click();
 form=card.querySelector('.studio-edit');title=form.children[1].children[0];title.value='Mon brouillon';
 env.data.set(KEY,JSON.stringify([{...env.rows()[0],title:'Autre onglet'},workout]));form.listeners.submit({preventDefault(){}});
 assert.equal(env.rows()[0].title,'Autre onglet');assert.equal(title.value,'Mon brouillon');assert.equal(env.writes(),1);
 assert.match(env.nodes.get('studio-status').textContent,/brouillon est conservé/);
});

const release=card=>card.children.find(x=>x.className==='studio-release');
const releaseButton=(env,name)=>release(env.list()[0]).children.flatMap(x=>[x,...x.children]).find(x=>x.textContent===name);
test('Studio : suivi facultatif jusqu’à sortie vérifiée, sans modifier statut ni date ni autres passions',async()=>{
 const original={...legacy,status:'done',extra:{keep:true}};
 const seed=JSON.stringify([workout,original]);
 const env=await setup({seed});
 env.changeView('done');assert.equal(env.writes(),0);
 releaseButton(env,'Activer le suivi').listeners.click();
 assert.deepEqual(env.rows()[1],{...original,studioReleaseV1:0});
 env.changeView('release');assert.deepEqual(titles(env),[original.title]);
 for(let i=1;i<=5;i++){
  releaseButton(env,'Valider cette étape').listeners.click();
  assert.deepEqual(env.rows(),[workout,{...original,studioReleaseV1:i}]);
 }
 assert.deepEqual(titles(env),[]);
 assert.match(env.nodes.get('studio-release-count').textContent,/1 sortie\(s\) déclarée/);
 env.changeView('done');releaseButton(env,'Corriger la dernière étape').listeners.click();
 assert.deepEqual(env.rows(),[workout,{...original,studioReleaseV1:4}]);
 env.changeView('release');assert.deepEqual(titles(env),[original.title]);
 assert.equal(env.writes(),7);
});
test('Studio : aucune écriture/recul silencieux avec confirmation refusée, conflit ou suivi inconnu',async()=>{
 const entry={...legacy,studioReleaseV1:1,extra:42};
 const seed=JSON.stringify([entry,workout]);
 const refused=await setup({seed,confirm:false});releaseButton(refused,'Valider cette étape').listeners.click();assert.equal(refused.writes(),0);
 const env=await setup({seed});
 const stale=releaseButton(env,'Valider cette étape');
 env.data.set(KEY,JSON.stringify([{...entry,studioReleaseV1:3},workout]));
 stale.listeners.click();assert.equal(env.rows()[0].studioReleaseV1,3);assert.equal(env.writes(),0);
 assert.match(env.nodes.get('studio-status').textContent,/changé ailleurs/);
 const corrupted={...entry,studioReleaseV1:{futureFormat:true}};
 const unknown=await setup({seed:JSON.stringify([corrupted,workout])});
 assert.match(release(unknown.list()[0]).children[0].textContent,/indisponible/);
 assert.equal(releaseButton(unknown,'Valider cette étape'),undefined);
 assert.equal(unknown.writes(),0);assert.deepEqual(unknown.rows()[0],corrupted);
});
test('Studio : un suivi préserve les champs concurrents non liés et respecte un brouillon actif',async()=>{
 const entry={...legacy,status:'active',studioReleaseV1:2};
 const env=await setup({seed:JSON.stringify([entry,workout])});
 const next=releaseButton(env,'Valider cette étape');
 env.data.set(KEY,JSON.stringify([{...entry,note:'Action actualisée ailleurs',newField:77},workout]));
 next.listeners.click();
 assert.deepEqual(env.rows()[0],{...entry,note:'Action actualisée ailleurs',newField:77,studioReleaseV1:3});
 const card=env.list()[0];card.children.at(-1).children.find(x=>x.textContent.includes('Modifier')).listeners.click();
 const form=card.querySelector('.studio-edit'),input=form.children[0].children[0];input.value='Note à garder';
 releaseButton(env,'Valider cette étape').listeners.click();assert.equal(env.writes(),1);
 assert.equal(input.value,'Note à garder');assert.equal(env.list()[0],card);
 assert.match(env.nodes.get('studio-status').textContent,/avant de changer/);
});
test('Studio : contrôle sortie accessible et statique, sans confondre publication et statut local',async()=>{
 const page=await read('musique.html');assert.match(page,/<option value="release">Sorties à préparer<\/option>/);assert.match(page,/id="studio-release-count"[^>]*aria-live="polite"/);
 const ss=await read('musique-studio.js');assert.match(ss,/Aucun envoi ni changement sur Suno ou YouTube/);
 assert.doesNotMatch(ss,/fetch\(|XMLHttpRequest|WebSocket/);
});
test('Studio : un interclassement entre relecture et sauvegarde est refusé',async()=>{
 const entry={...legacy,studioReleaseV1:1};
 const env=await setup({seed:JSON.stringify([entry,workout])});
 const next=releaseButton(env,'Valider cette étape'),get=env.localStorage.getItem;
 let reads=0;
 env.localStorage.getItem=key=>{
  if(key===KEY&&++reads===2)env.data.set(KEY,JSON.stringify([{...entry,studioReleaseV1:4},workout]));
  return get(key);
 };
 next.listeners.click();
 assert.equal(env.writes(),0);
 assert.equal(env.rows()[0].studioReleaseV1,4);
 assert.match(env.nodes.get('studio-status').textContent,/changé ailleurs/);
});
