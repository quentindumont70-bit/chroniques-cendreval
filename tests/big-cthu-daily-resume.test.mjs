import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const html=readFileSync(new URL('../big-cthu-beta/index.html',import.meta.url),'utf8');
const core=html.slice(html.indexOf('const dailyKeys='),html.indexOf('function renderDailyResume'));
const K={shop:'big-cthu-kitchen-shopping-v1',cook:'big-cthu-kitchen-cook-v1',rhythm:'big-cthu-spartiate-rythme-v1'};
function cards(ids,rows={}){const storage={getItem:k=>Object.hasOwn(rows,k)?rows[k]:null,setItem(){throw Error('read only')}};return JSON.parse(JSON.stringify(runInNewContext(core+'dailyResumeCards(ids,storage)',{ids,storage})));}
const row={id:'a',group:'Boucher',name:'test',done:false,extra:1};
test('Seulement les tentacules choisies; absence distincte de liste vide',()=>{assert.equal(cards([]).length,0);assert.equal(cards(['kitchen'])[0].detail,'Créer ma vraie liste');assert.match(cards(['kitchen'],{[K.shop]:'[]'})[0].detail,/Liste vide/);assert.equal(cards(['spartiate'])[0].href,'./spartiate.html#sp-entry')});
test('Liste enregistrée, habillage texte non réinjecté et invalidité explicite',()=>{assert.equal(cards(['kitchen'],{[K.shop]:JSON.stringify([row,{...row,id:'b',done:true}])})[0].detail,'1 article à acheter');assert.match(cards(['kitchen'],{[K.shop]:JSON.stringify([row,row])})[0].detail,/vérifier/);assert.match(cards(['kitchen'],{[K.shop]:'broken'})[0].detail,/vérifier/)});
test('Session locale seule, aucune recette inventée, pas de validation auto',()=>{const v={id:'BK-001',step:2,portions:2,checked:[true]};assert.match(cards(['kitchen'],{[K.cook]:JSON.stringify(v)})[1].detail,/étape 3/);assert.equal(cards(['kitchen'],{[K.cook]:'null'}).length,1);assert.match(cards(['kitchen'],{[K.cook]:'broken'})[1].detail,/vérifier/)});
test('Rythme manuel, calendrier, fin et syntaxe illisible distincts',()=>{const x={mode:'manual',position:8,checks:{}};assert.match(cards(['spartiate'],{[K.rhythm]:JSON.stringify(x)})[0].detail,/semaine 2 · étape 2/);assert.match(cards(['spartiate'],{[K.rhythm]:JSON.stringify({...x,position:84})})[0].detail,/validé/);assert.match(cards(['spartiate'],{[K.rhythm]:JSON.stringify({...x,mode:'calendar'})})[0].detail,/séance du jour/);assert.match(cards(['spartiate'],{[K.rhythm]:'{}'})[0].detail,/vérifier/)});
