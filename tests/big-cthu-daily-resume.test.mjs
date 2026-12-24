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

const firstGuideCore=html.slice(html.indexOf('const FIRST_GUIDE_SPARTIATE_IDS='),html.indexOf('function firstGuideSources'));
function guideRoutine(checks,mode='manual'){
 const v={mode,position:0,checks};
 return JSON.parse(JSON.stringify(runInNewContext(firstGuideCore+'firstGuideRoutine()',{dailyRead:()=>({status:'ok',value:v}),dailyKeys:K})));
}
test('Le compteur des premières actions suit les clés réellement dessinées par le programme Spartiate',()=>{
 const sp=readFileSync(new URL('../big-cthu-beta/spartiate.html',import.meta.url),'utf8');
 const start=sp.indexOf('D=[',sp.indexOf('const E={'))+2,end=sp.indexOf(';\nconst $=',start);
 assert.ok(start>2&&end>start);
 const days=JSON.parse(sp.slice(start,end)),expected=days.map(day=>day[4].map((row,i)=>row[0]==='wheel'?'wheel':String(i)));
 assert.ok(sp.includes("e[0]==='wheel'?'wheel':i"));
 const actual=JSON.parse(JSON.stringify(runInNewContext(firstGuideCore+'FIRST_GUIDE_SPARTIATE_IDS')));
 assert.deepEqual(actual,expected);
 assert.deepEqual(guideRoutine({'0':{'0':true,'4':false},'2':{'wheel':true},'5':{'wheel':true,'5':true}}),{known:true,count:4});
});
test('Le guide n’annonce aucune coche fantôme : créneaux canoniques, clés connues et vrai booléen',()=>{
 for(const bad of [{'00':{fake:true}},{'00':{'0':true}},{'0':{fake:true}},{'0':{fake:false}},{'0':{wheel:true}},{'2':{'5':true}},{'3':{'0':true}},{'84':{'0':true}},{'0':{'0':1}}])assert.deepEqual(guideRoutine(bad),{known:false,count:0});
 assert.deepEqual(guideRoutine({'3':{},'0':{'0':false}}),{known:true,count:0});
 assert.equal(guideRoutine({'0':{'0':true}},'calendar').count,0);
});

test('Les nouveaux rayons ne bloquent pas le résumé existant, ni les anciens commerces',()=>{
 for(const group of ["Sans préférence","Supermarché","Marché","Produits frais","Épicerie","Boucher","Fromager","La Vie Claire · frais","La Vie Claire · épicerie","Poissonnerie"])assert.equal(cards(['kitchen'],{[K.shop]:JSON.stringify([{...row,group}])})[0].detail,'1 article à acheter');
});
