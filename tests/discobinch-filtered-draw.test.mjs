import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const read=f=>readFileSync(new URL('../big-cthu-beta/'+f,import.meta.url),'utf8');
const html=read('discobinch.html');
const cut=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);assert.ok(i>=0&&j>i);return html.slice(i,j)};
const code=cut('const clean=','const isWish=')+cut('function discoFold(','const DISCO_PAGE_SIZE=')+cut("$('random').addEventListener('click'",'function discoResetList');
const album=(i,fmt='Vinyle',fav=false,art='Écho')=>Object.freeze({id:String(i),art,alb:'Album '+i,fmt,fav,edition:i===42?'Pressage bleu':'',an:'2026'});
function fixture(){
 const collection=Object.freeze(Array.from({length:43},(_,i)=>album(i,i===1?'CD':'Vinyle',i===1||i===42)));
 const wishlist=Object.freeze([Object.freeze({id:'wish',art:'Forêt',alb:'Rêve'})]);
 const nodes={filter:{value:'all'},search:{value:''},discoDraw:{hidden:true,textContent:''},random:{addEventListener(type,fn){assert.equal(type,'click');this.click=fn}}};
 const $=id=>nodes[id];vm.runInNewContext(code,{$,collection,wishlist,Math:{random:()=>.999,floor:Math.floor},Date},{timeout:1000});
 const draw=(mode,query='')=>{nodes.filter.value=mode;nodes.search.value=query;nodes.discoDraw.hidden=true;nodes.discoDraw.textContent='';nodes.random.click();return nodes.discoDraw};
 return {draw,collection,wishlist};
}
test('Draw filters accents, format and favorites, including entries past the first 36',()=>{
 const f=fixture();assert.match(f.draw('fav','echo').textContent,/Album 42.*Pressage bleu/);
 assert.match(f.draw('CD').textContent,/Album 1 ·/);assert.match(f.draw('Vinyle','album 10').textContent,/Album 10 ·/);
 assert.equal(f.collection.length,43);
});
test('Wish draw only uses wishlist; empty search leaves no result or data change',()=>{
 const f=fixture();assert.match(f.draw('wish','foret').textContent,/Forêt — Rêve/);assert.equal(f.draw('fav','absent').hidden,true);assert.equal(f.wishlist.length,1);
});
test('Result stays inline and is cleared by rendering the next view',()=>{
 assert.match(html,/id="discoDraw" role="status" hidden/);assert.match(html,/\$\('random'\)\.disabled=!list\.length;\$\('discoDraw'\)\.hidden=true/);
 assert.equal(read('sw.js').match(/const CACHE='([^']+)'/)[1],read('tournee-controle-iphone.html').match(/const CACHE_NAME='([^']+)'/)[1]);
});
