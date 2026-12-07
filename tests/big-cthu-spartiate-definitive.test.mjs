import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=n=>readFileSync(new URL('../big-cthu-beta/'+n,import.meta.url),'utf8'),sp=read('spartiate.html'),photo=read('spartiate-suivi.html'),force=read('force.html');
test('Definitive mobile shell preserves destinations and privacy',()=>{for(const p of [sp,photo]){assert.match(p,/id="sp-definitive-style"/);assert.match(p,/aria-label="Navigation rapide Spartiate"/);assert.match(p,/env\(safe-area-inset-bottom\)/);assert.match(p,/body:has\(dialog\[open\]\)/);for(const m of p.matchAll(/href="#([^"]+)"/g))assert.ok(p.includes('id="'+m[1]+'"'),m[1])}assert.ok(sp.indexOf('id="sp-workout-panel"')<sp.indexOf('id="sp-honors"'));assert.ok(photo.indexOf('id="editorTitle"')<photo.indexOf('id="sp-vault"'));assert.match(photo,/connect-src 'none'/);assert.match(force,/href="\.\/spartiate\.html#sp-workout-panel"/);assert.match(sp,/href="\.\/nutrition\.html"/)});
