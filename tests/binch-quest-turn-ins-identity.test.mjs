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
  const data = {'grimoire.hub.v3':{data:{pseudo:name,realm}},'grimoire.bridge.last':input};
  const document = { readyState:'complete',
    getElementById(id){return id==='binch-resume'?resume:id==='binch-quest-turn-ins'?panel:null},
    createElement:element,
    addEventListener(event,handler){handlers[event]=handler},
  };
  const time = class extends Date { static now(){return Date.parse(now)} };
  runInNewContext(script,{document,Date:time,localStorage:{getItem:k=>JSON.stringify(data[k])}});
  return {get panel(){return panel},setRealm(realm){data['grimoire.hub.v3'].data.realm=realm;handlers['binch:profile-updated']()}};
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
