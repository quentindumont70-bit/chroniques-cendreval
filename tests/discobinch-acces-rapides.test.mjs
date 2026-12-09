import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../big-cthu-beta/discobinch.html',import.meta.url),'utf8');
const range=html.slice(html.indexOf('function discoFold('),html.indexOf("$('form').addEventListener('submit'"));
const hooks=html.slice(html.indexOf('function discoResetList('),html.indexOf('\nrender();',html.indexOf('function discoResetList('))+10);
function setup(){
 const elements=new Map(),interactions=[];
 const node=(tag,text='',className='')=>({tag,textContent:text,className,style:{},children:[],listeners:{},append(...a){this.children.push(...a)},replaceChildren(){this.children=[]},addEventListener(k,f){this.listeners[k]=f},
 scrollIntoView(){interactions.push('section')},focus(){interactions.push('search')}});
 const $=id=>{if(!elements.has(id))elements.set(id,node(id));return elements.get(id)};
 $('filter').value='all';$('sort').value='artist';$('search').value='';
 const collection=Array.from({length:76},(_,i)=>({id:String(i),art:'Artiste '+i,alb:'Album '+i,fmt:'Vinyle'}));collection[75].alb='Édition spéciale';collection[75].catalog='CAT-099';
 const c=vm.createContext({el:node,$,collection,wishlist:[],sleevePreview:()=>null});
 vm.runInContext(range+'\n'+hooks,c);
 return {$,run:code=>vm.runInContext(code,c),interactions};
}
test('La discothèque passe avant les formulaires et les entrées sont directes',()=>{
 assert.ok(html.indexOf('id="discotheque"')<html.indexOf('id="discoAdd"'));
 assert.match(html,/href="#discoScan">Code-barres/);
 assert.match(html,/href="#discoAdd">Ajouter une fiche/);
 assert.ok(html.indexOf('id="ficheLink"')<html.indexOf('id="discotheque"'));
});
test('Recherche sans accents et indépendante de l’ordre des mots',()=>{
 const {run}=setup();
 assert.equal(run("discoMatches({art:'Björk',alb:'Homogénic'},'homogenic bjork')"),true);
 assert.equal(run("discoMatches({art:'Björk',alb:'Homogénic'},'homogenic inconnu')"),false);
 assert.equal(run("discoMatches({alb:'Œuvres'},'oeuvres')"),true);
});
test('La recherche trouve un disque au-delà de la première page, par référence ou EAN',()=>{
 const {run,$}=setup();
 assert.equal($('records').children.length,36);
 $('search').value='speciale cat-099';$('search').listeners.input();
 assert.equal($('records').children.length,1);
 assert.equal($('discoCount').textContent,'1 résultat sur 76 disques.');
 assert.equal(run("discoMatches({barcode:'0602557770231'},'0602557770231')"),true);
});
test('Afficher plus donne accès à toute la collection, puis un filtre revient au premier lot',()=>{
 const {$}=setup();
 $('discoMore').listeners.click();assert.equal($('records').children.length,72);
 $('discoMore').listeners.click();assert.equal($('records').children.length,76);
 assert.equal($('discoMore').hidden,true);
 $('filter').value='Vinyle';$('filter').listeners.change();
 assert.equal($('records').children.length,36);
});
test('Le raccourci de recherche fait défiler puis donne le focus sans changer les filtres',()=>{
 const {$,interactions}=setup();
 $('filter').value='fav';$('discoFind').listeners.click({preventDefault(){}});
 assert.deepEqual(interactions,['section','search']);
 assert.equal($('filter').value,'fav');
});
test('Les contrôles existants de scan, photo, import et pochettes restent présents',()=>{
 for(const id of ['barcodeStart','barcodeStop','barcodePhoto','barcodeSearch','importfile','fichePaste','sleevePack'])assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1,id);
 assert.match(html,/\$\('discoBackup'\)\.append\(sleevePanel\)/);
 assert.match(html,/\$\('barcodeStart'\)\.addEventListener\('click',scanBarcodeLive\)/);
 assert.match(html,/\$\('barcodePhoto'\)\.addEventListener\('change',scanBarcodePhoto\)/);
});

test('Filtre ou recherche vide : le total local reste distinct et le retour est direct',()=>{
 const {$,run}=setup();
 assert.equal($('discoCount').textContent,'36 sur 76 disques affichés.');
 $('search').value='introuvable';$('search').listeners.input();
 assert.match($('discoCount').textContent,/collection locale contient 76 disques/);
 assert.equal($('discoClear').hidden,false);
 $('discoClear').listeners.click();
 assert.equal($('records').children.length,36);assert.equal($('discoClear').hidden,true);
 assert.match(run("discoListStatus('all','',0,0,0)"),/icône habituelle/);
 assert.match(run("discoListStatus('wish','',76,0,0)"),/liste d’envies/);
});
