import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../big-cthu-beta/spartiate.html',import.meta.url),'utf8');
const use=html.slice(html.indexOf('function spWorkoutEntryState('),html.indexOf('function progress(){const n='));
function fixture(){
 const calls=[];
 const ids=['title','sp-entry-combat','sp-combat-open','sp-entry-label','sp-entry-title','sp-entry-progress'];
 const nodes=Object.fromEntries(ids.map(id=>[id,{textContent:'',hidden:false,disabled:false,focus(){calls.push('focus:'+id)},click(){calls.push('click:'+id)}}]));
 nodes.title.textContent='Exemple · Full Metal Merguez';
 const c=vm.createContext({$:id=>nodes[id],spCustomActive:null,selected:1,nowDay:()=>1});
 vm.runInContext(use,c);
 return {nodes,run:code=>vm.runInContext(code,c),calls};
}
test('Accueil : ouvrir la séance prévue, reprendre quand des exercices sont cochés',()=>{
 const {nodes,run}=fixture();
 run('spRenderWorkoutEntry(5,0)');
 assert.equal(nodes['sp-entry-combat'].textContent,'Ouvrir en mode combat');
 run('spRenderWorkoutEntry(5,2)');
 assert.equal(nodes['sp-entry-combat'].textContent,'Reprendre en mode combat');
 assert.equal(nodes['sp-entry-progress'].textContent,'2 / 5 exercices terminés');
 assert.equal(nodes['sp-entry-title'].textContent,'Exemple · Full Metal Merguez');
});
test('Repos et séance terminée ne suggèrent pas de démarrer le mode combat',()=>{
 const {nodes,run}=fixture();
 run('spRenderWorkoutEntry(0,0)');
 assert.match(nodes['sp-entry-progress'].textContent,/Pas de musculation/);
 assert.equal(nodes['sp-entry-combat'].hidden,true);
 run('spRenderWorkoutEntry(5,5)');
 assert.match(nodes['sp-entry-progress'].textContent,/Séance terminée/);
 assert.equal(nodes['sp-entry-combat'].hidden,true);
});
test('Le jour sélectionné et les séances personnalisées sont signalés sans modifier le jour',()=>{
 const {nodes,run}=fixture();
 run('selected=3;spRenderWorkoutEntry(3,1)');
 assert.equal(nodes['sp-entry-label'].textContent,'Séance du jour sélectionné');
 run('spCustomActive={};spRenderWorkoutEntry(3,1)');
 assert.equal(nodes['sp-entry-label'].textContent,'Séance personnalisée');
 assert.equal(run('selected'),3);
});
test('Le bouton renvoie au mode combat existant, sauf s’il est indisponible',()=>{
 const {nodes,run,calls}=fixture();
 run('spRenderWorkoutEntry(4,1)');
 nodes['sp-entry-combat'].onclick();
 assert.deepEqual(calls,['focus:sp-entry-combat','click:sp-combat-open']);
 nodes['sp-combat-open'].disabled=true;
 run('spRenderWorkoutEntry(4,1)');
 nodes['sp-entry-combat'].onclick();
 assert.equal(nodes['sp-entry-combat'].hidden,true);
 assert.equal(calls.length,2);
});
test('La progression reste reliée aux coches et l’ouverture reprend le premier exercice non coché',()=>{
 assert.match(html,/spRenderWorkoutEntry\(n,done\)/);
 assert.match(html,/index=C\.first\(rows\.map\(a=>!!a\.querySelector\('input\[type=checkbox\]'\)\?\.checked\)\)/);
 assert.match(html,/href="#sp-workout-panel">Voir la séance/);
});
