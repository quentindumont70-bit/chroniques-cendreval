import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const script = readFileSync(new URL('../public/binch/grimoire-turn-in.js', import.meta.url), 'utf8');
const now = '2026-12-16T03:00:00Z';
const capture = { name:'Shaaby', realm:'Royaume A', capturedAt:now, questLogAPI:'GetQuestLogTitle',
  questLog:[{id:97253,title:'Pièces détachées',complete:true}] };

function fakeDocument(name, realm, input = capture) {
  function element(tag) {
    return {tag, children:[], dataset:{}, textContent:'', append(...nodes){this.children.push(...nodes)},
      replaceChildren(...nodes){this.children=nodes},
      remove(){if(this===panel)panel=null}};
  }
  let panel = null;
  const resume = {after(node){panel=node}};
  const handlers = {};
  const storageListeners = {};
  const window = {addEventListener(kind,listener){storageListeners[kind]=listener}};
  const localStorage = {getItem:k=>JSON.stringify(data[k])};
  const data = {'grimoire.hub.v3':{data:{pseudo:name,realm}},'grimoire.bridge.last':input};
  const document = { readyState:'complete',
    getElementById(id){return id==='binch-resume'?resume:id==='binch-quest-turn-ins'?panel:null},
    createElement:element,
    addEventListener(event,handler){handlers[event]=handler},
  };
  const time = class extends Date { static now(){return Date.parse(now)} };
  runInNewContext(script,{document,window,Date:time,localStorage});
  return {get panel(){return panel},
    receiveStorage(key, value, area = localStorage) {
      if(area===localStorage){if(key===null){for(const k of Object.keys(data))delete data[k]}else data[key]=value}
      storageListeners.storage?.({key,storageArea:area});
    },
    setRealm(realm){data['grimoire.hub.v3'].data.realm=realm;handlers['binch:profile-updated']()}};
}

test('cache les quêtes si le royaume du profil manque',()=>{
  assert.equal(fakeDocument('Shaaby',undefined).panel,null);
});
test('cache les quêtes si la capture a un autre royaume ou un autre personnage',()=>{
  assert.equal(fakeDocument('Shaaby','Royaume B').panel,null);
  assert.equal(fakeDocument('Autre perso','Royaume A').panel,null);
  assert.equal(fakeDocument('Shaaby','Royaume A',{...capture,realm:''}).panel,null);
});
test('garde le lien de la quête si le nom et le royaume coïncident après normalisation',()=>{
  const {panel}=fakeDocument(' SHAABY ',' royaume a ');
  assert.equal(panel.children[0].textContent,'1 quête à rendre au dernier relevé');
  assert.equal(panel.children[2].children[0].children[0].href,'#sac-tarides');
});
test('retire les anciennes alertes quand on passe à un profil sans royaume',()=>{
  const page=fakeDocument('Shaaby','Royaume A');
  assert.ok(page.panel);
  page.setRealm(undefined);
  assert.equal(page.panel,null);
});

test('actualise le carnet si un autre onglet change le profil ou le relevé',()=>{
  const page=fakeDocument('Shaaby','Royaume A');
  assert.ok(page.panel);
  page.receiveStorage('grimoire.hub.v3',{data:{pseudo:'Autre',realm:'Royaume A'}});
  assert.equal(page.panel,null);
  page.receiveStorage('grimoire.hub.v3',{data:{pseudo:'Shaaby',realm:'Royaume A'}});
  assert.ok(page.panel);
  page.receiveStorage('grimoire.bridge.last',{...capture,questLog:[]});
  assert.equal(page.panel,null);
});
test('ignore une clé sans rapport et sessionStorage, mais masque le carnet après clear()',()=>{
  const page=fakeDocument('Shaaby','Royaume A');
  const panel=page.panel;
  page.receiveStorage('preferences', {});
  assert.equal(page.panel,panel);
  page.receiveStorage('grimoire.bridge.last',{}, {});
  assert.equal(page.panel,panel);
  page.receiveStorage(null);
  assert.equal(page.panel,null);
});

test('affiche six quêtes, puis les liens restants dans un volet repliable',()=>{
  const ready=Array.from({length:6},(_,i)=>({id:i+1,title:'Quête '+(i+1),complete:true}));
  const questLog=[...ready,{...ready[0],title:'Doublon'}, {id:123,title:'Pas finie',complete:false}, ...capture.questLog];
  const page=fakeDocument('Shaaby','Royaume A',{...capture,questLog});
  const [summary,,first,more]=page.panel.children;
  assert.equal(summary.textContent,'7 quêtes à rendre au dernier relevé');
  assert.equal(first.children.length,6);
  assert.match(first.children[0].children[0].href,/quest=1$/);
  assert.equal(more.tag,'details');
  assert.notEqual(more.open,true);
  assert.equal(more.children[0].textContent,'Voir 1 autre quête');
  assert.equal(more.children[1].children[0].children[0].href,'#sac-tarides');
  page.receiveStorage('grimoire.hub.v3',{data:{pseudo:'Shaaby',realm:'Royaume B'}});
  assert.equal(page.panel,null);
});
test('n’ajoute pas de volet inutile avec exactement six quêtes',()=>{
  const questLog=Array.from({length:6},(_,i)=>({id:i+1,title:'Quête '+(i+1),complete:true}));
  const {panel}=fakeDocument('Shaaby','Royaume A',{...capture,questLog});
  assert.equal(panel.children[2].children.length,6);
  assert.equal(panel.children.length,3);
});
