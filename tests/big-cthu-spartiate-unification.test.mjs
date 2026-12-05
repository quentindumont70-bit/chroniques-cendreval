import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const page=readFileSync(new URL('../big-cthu-beta/spartiate.html',import.meta.url),'utf8');
const e=page.match(/const E=([\s\S]*?), D=/)[1];const lib=page.slice(page.indexOf('const SP_LIBRARY_EXTRA='),page.indexOf('function render(){const d=D[selected]'));
const data=new Function('const E='+e+';\n'+lib+'\nreturn {d:spLibraryData(),groups:SP_LIBRARY_GROUPS,alt:SP_LIBRARY_ALT,filter:spLibraryFilter}')();
test('unified library and alternate workouts',()=>{assert.equal(Object.keys(data.d).length,30);assert.ok(Object.keys(data.d).every(k=>data.groups[k]));assert.ok(data.alt.every(p=>p.rows.every(([k])=>data.d[k])));assert.ok(data.filter(data.d,'elevations','Poussée').includes('lat'));assert.equal(data.filter(data.d,'','Cardio').length,1)});
