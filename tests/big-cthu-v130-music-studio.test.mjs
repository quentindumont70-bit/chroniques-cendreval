import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';

const read=name=>readFile(new URL('../big-cthu-beta/'+name,import.meta.url),'utf8');
const KEY='big-cthu-v2-passions-v1';
function fake({seed,failWrites=false,confirm=true}={}){
 const data=new Map(seed===undefined?[]:[[KEY,seed]]),nodes=new Map();
 const create=()=>({value:'',textContent:'',children:[],dataset:{},listeners:{},href:'',className:'',attrs:{},
  append(...items){this.children.push(...items)},
  replaceChildren(...items){this.children=[...items]},
  removeChild(item){this.children=this.children.filter(child=>child!==item)},
  querySelector(selector){return this.children.find(child=>'.'+child.className===selector)},
  addEventListener(key,cb){this.listeners[key]=cb},
  setAttribute(key,value){this.attrs[key]=value},
  focus(){this.focused=true},classList:{add(){}}});
 for(const id of ['studio-form','studio-title','studio-next','studio-list','studio-count','studio-status'])nodes.set(id,create());
 const find=(node,id)=>node.id===id?node:node.children.map(child=>find(child,id)).find(Boolean);
 const document={readyState:'complete',getElementById:id=>nodes.get(id)||find(nodes.get('studio-list'),id),createElement:create,addEventListener(){}};
 let writes=0;
 const localStorage={
  getItem:key=>data.get(key)??null,
  setItem(key,value){writes++;if(failWrites)throw Error('quota');data.set(key,value)}
 };
 return {data,nodes,document,localStorage,writes:()=>writes,confirm:()=>confirm,
  submit(){nodes.get('studio-form').listeners.submit({preventDefault(){}})},
  list:()=>nodes.get('studio-list').children,
  rows:()=>JSON.parse(data.get(KEY)||'[]')};
}
async function setup(opts){
 const env=fake(opts),js=await read('musique-studio.js');
 runInNewContext(js,{document:env.document,localStorage:env.localStorage,window:{addEventListener(){}},location:opts?.location,confirm:env.confirm,JSON,Math,Date,Set,Object},{timeout:1200});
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
