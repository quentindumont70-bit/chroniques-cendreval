import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const source = readFileSync(new URL('../public/binch/scroll-recovery.js', import.meta.url), 'utf8');

function start() {
  const handlers = {};
  const root = {dataset: {}, scrollHeight: 2200, scrollTop: 0};
  const button = {setAttribute(){}, addEventListener(type, cb){handlers[type] = cb}};
  const nav = {addEventListener(type, cb){handlers['nav:' + type] = cb}};
  const app = {classList:{contains:()=>false}};
  const body = {scrollHeight: 2200, append(){}};
  const scrolls = [];
  runInNewContext(source, {
    document: {
      readyState:'complete', body, documentElement:root, scrollingElement:root,
      querySelector: key => key === '#app' ? app : key === '#app nav.nav' ? nav : null,
      createElement:()=>button, addEventListener(){}
    },
    window: {scrollY:0, addEventListener(){}, scrollBy: opt => scrolls.push(opt.top)},
    innerHeight:800, getComputedStyle:()=>({overflowY:'visible'}), setTimeout(){},
    requestAnimationFrame:cb=>cb(), matchMedia:()=>({matches:true})
  });
  return {handlers, button, scrolls};
}
test('the navigation leaves vertical wheel events to the browser', () => {
  const {handlers, scrolls} = start();
  let prevented = false;
  handlers['nav:wheel']?.({deltaX:0, deltaY:3, deltaMode:1, preventDefault(){prevented=true}});
  assert.equal(prevented, false);
  assert.deepEqual(scrolls, []);
});
test('the explicit down button still scrolls one usable screen fraction', () => {
  const {handlers, button, scrolls} = start();
  assert.equal(button.hidden, false);
  handlers.click();
  assert.deepEqual(scrolls, [560]);
});
