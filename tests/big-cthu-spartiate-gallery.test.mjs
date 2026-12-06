import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const page=readFileSync(new URL('../big-cthu-beta/spartiate-suivi.html',import.meta.url),'utf8'),sp=readFileSync(new URL('../big-cthu-beta/spartiate.html',import.meta.url),'utf8');const env={};vm.runInNewContext(page.match(/<script id="sp-gallery-core">([\s\S]*?)<\/script>/)[1],env);const G=env.BCSpGallery;

const a={id:'a',date:'2026-12-05',week:'1',weight:'65',waist:'78',dips:'0',photos:{face:true}},b={id:'b',date:'2026-12-12',week:'2',weight:'66.2',waist:'',dips:'8',photos:{face:true,back:true}},c={id:'c',date:'2026-12-19',photos:{back:true}},m=G.changes(a,b);
const checks=[G.timeline([c,b,a]).map(x=>x.id).join(',')==='a,b,c',G.timeline([{id:'bad',date:'2026-02-30'}]).length===0,G.timeline([a])[0].poses.join()==='face',G.defaults([c,b,a],'face').before==='a',G.defaults([c,b,a],'face').after==='b',G.defaults([c,b,a],'back').before==='b',G.defaults([c,b,a],'profile').after==='c',G.defaults([],'face').before==='',G.gap(a.date,b.date)===7,G.gap(b.date,a.date)===-7,G.gap('x',a.date)===null,m[0].delta===1.2,m[1].delta===null,m[2].delta===8,G.changes(a,a).length===0,G.changes({...a,weight:'0'},b)[0].delta===null,G.split(-1)===0,G.split(120)===100,G.split('x')===50];

test('timeline, matching poses, actual deltas, split bounds',()=>checks.forEach((v,i)=>assert.equal(v,true,'check '+i)));
test('gallery reuses local blob lifecycle and strict privacy',()=>{assert.match(page,/connect-src 'none'/);assert.match(page,/for\(const img of host.querySelectorAll\('img'\)\)showImage\(img,null\)/);assert.match(page,/object-fit:contain/);assert.match(page,/galleryMode='side'/);assert.match(sp,/href="\.\/spartiate-suivi.html#sp-gallery"/);assert.doesNotMatch(page,/<script src=/)});
