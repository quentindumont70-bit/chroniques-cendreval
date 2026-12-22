import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';

const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8');
const binch=read('public/binch/index.html');
const mobile=read('public/binch/mobile-nav.js');
const cockpit=read('big-cthu-beta/index.html');
const search=vm.runInNewContext(cockpit.slice(cockpit.indexOf('const wowCompanion='),cockpit.indexOf('const dailySearch='))+'\ncockpitSearchShortcut');
const href=query=>search(query,false)?.[4];

test('the cockpit opens the exact WoW page and preserves existing shortcuts',()=>{
 for(const key of ['librevent','libre vent','ascenseur de librevent','thousand needles','freewind post'])assert.equal(href(key),'../binch/#page-mille-pointes');
 for(const key of ['cuir moyen','farm cuir moyen','medium leather'])assert.equal(href(key),'../binch/#tdc-mat-moyen');
 assert.equal(href('depecage wow'),'../binch/#binch-skinning');
 assert.equal(href('depecage'),'../binch/#binch-skinning');
 assert.equal(href('cours de piano'),'https://bobinch-academy.quentin-dumont70.chatgpt.site');
 assert.equal(search('controle des absences',true),null);
 assert.equal(href('wow'),'../binch/');
 assert.equal(href('poubelles'),'./maison.html#collectes');
 assert.equal(href('cuir inconnu'),undefined);
});

test('the expedition shortcuts and the mobile favorite use the supported routes',()=>{
 assert.match(binch,/<button type="button" data-exp-page="mille-pointes">/);
 assert.match(binch,/href="#tdc-mat-moyen">Fiche Cuir moyen/);
 assert.match(binch,/href="#binch-skinning">Guide Dépeçage/);
 assert.match(binch,/id="page-mille-pointes"/);
 assert.match(binch,/id="binch-skinning"/);
 assert.match(binch,/Itinéraire Horde.*gardes sont hostiles/);
 assert.match(binch,/ascenseur, vers 47 \/ 53 \(repère approximatif\)/);
 assert.match(binch,/href="#tdc-mat-moyen">Je veux seulement du cuir moyen/);
 assert.match(binch,/Nyse, maître de vol, à 45,1 \/ 49,1/);
 assert.match(binch,/ultimate-session\.js\?v=004/);
 assert.match(binch,/src="\.\/mobile-nav\.js\?v=006"/);
 assert.match(mobile,/\['mille-pointes','Mille pointes'/);
 assert.match(mobile,/defaults=ITEMS\.slice\(0,4\)/);
});

test('les raccourcis facultatifs s’ajoutent sans remplacer les favoris par défaut ni forcer une sélection',()=>{
 assert.match(cockpit,/\['wow-librevent','WoW · Mille pointes','\.\.\/binch\/#page-mille-pointes'\]/);
 assert.match(cockpit,/\['wow-cuir-moyen','WoW · Cuir moyen','\.\.\/binch\/#tdc-mat-moyen'\]/);
 assert.match(cockpit,/let favoriteIds=\['tour','agenda','budget'\]/);
 assert.match(mobile,/defaults=ITEMS\.slice\(0,4\)/);
 assert.doesNotMatch(binch.substring(binch.indexOf('class="binch-mille-access"'),binch.indexOf('<h3>La boucle de Librevent')),/<script|<form|onclick=/i);
 assert.match(read('package.json'),/tests\/binch-exploration-entry\.test\.mjs/);
});
