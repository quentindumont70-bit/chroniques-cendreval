import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=n=>readFileSync(new URL('../big-cthu-beta/'+n,import.meta.url),'utf8');const sp=read('spartiate.html'),s=read('spartiate-suivi.html');
test('Ascension visual skin, real navigation and privacy constraints',()=>{for(const p of [sp,s]){assert.match(p,/id="sp-ascension-style"/);assert.match(p,/prefers-reduced-motion:reduce/);assert.match(p,/class="sp-hero-art" aria-hidden="true"/);for(const m of p.matchAll(/href="#([^"]+)"/g))assert.ok(p.includes('id="'+m[1]+'"'),m[1])}assert.match(sp,/href="\.\/nutrition\.html"/);assert.match(s,/connect-src 'none'/);assert.doesNotMatch(s,/<script src=/)});
