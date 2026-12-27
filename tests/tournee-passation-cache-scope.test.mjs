import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=name=>fs.readFileSync(new URL('../big-cthu-beta/'+name,import.meta.url),'utf8');
test('la version de passation chargée par le titulaire et l’invité est la même et possède un chemin hors ancien cache',()=>{
 const html=read('tournee-complete.html'), sw=read('sw.js');
 assert.equal(read('tournee-passation-scope-v4.js'),read('tournee-passation-link.js'));
 assert.equal((html.match(/\.\/tournee-passation-scope-v4\.js/g)||[]).length,2);
 assert.equal((html.match(/\.\/tournee-passation-link\.js/g)||[]).length,0);
 for(const name of ['tournee-passation-link.js','tournee-passation-scope-v4.js','tournee-photo-diagnostic.js','tournee-photo-diagnostic-ui.js'])assert.ok(sw.includes("'./"+name+"'"));
 assert.ok(Number(/big-cthu-public-v2-v(\d+)/.exec(sw)?.[1])>=384);
});
