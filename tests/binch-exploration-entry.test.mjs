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
 assert.equal(href('librevent'),'../binch/#page-mille-pointes');
 assert.equal(href('cuir moyen'),'../binch/#tdc-mat-moyen');
 assert.equal(href('depecage wow'),'../binch/#binch-skinning');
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
 assert.match(binch,/ascenseur vers 47 \/ 53/);
 assert.match(binch,/Nyse, maître de vol, à 45,1 \/ 49,1/);
 assert.match(binch,/ultimate-session\.js\?v=004/);
 assert.match(binch,/src="\.\/mobile-nav\.js\?v=006"/);
 assert.match(mobile,/\['mille-pointes','Mille pointes'/);
 assert.match(mobile,/defaults=ITEMS\.slice\(0,4\)/);
});
