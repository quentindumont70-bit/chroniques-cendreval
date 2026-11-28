import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const path=name=>new URL('../public/binch/'+name,import.meta.url);
const read=name=>readFileSync(path(name),'utf8');
const html=read('index.html');
const css=read('forsaken-rogue-rooftops-p18.css');
const compositor=read('visual-identity-compositor.js');
const gallery=read('premium-sanctuaries-review.html');
const base={onboarded:true,race:'MortVivant',classe:'Voleur',
 jobs:['Dépeçage','Travail du cuir'],
 data:{pseudo:'Corbeau-Nocturne',level:38,objective:'Gagner des niveaux'},
 checks:[true,false],guild:{rank:'Membre'},important:'preserve'};
function harness(){
 const variables={},writes=[];
 const root={dataset:{},style:{setProperty(k,v){variables[k]=v}}};
 const document={readyState:'loading',documentElement:root,
  addEventListener(){},getElementById(){return null}};
 const window={addEventListener(){},location:{reload(){}}};
 const localStorage={getItem(k){return k==='grimoire.hub.v3'?JSON.stringify(base):null},
  setItem(k,v){writes.push([k,v])}};
 runInNewContext(compositor,{window,document,localStorage,encodeURIComponent});
 return {api:window.BinchVisualIdentity,root,variables,writes};
}

test('P18 artwork: cinematic original roof painting and independent light SVG crest',()=>{
 const buf=readFileSync(path('forsaken-rogue-rooftops-p18.webp'));
 assert.equal(buf.toString('ascii',0,4),'RIFF');
 assert.equal(buf.toString('ascii',8,12),'WEBP');
 assert.ok(buf.length>160000&&buf.length<320000,'preserve fine nocturnal artwork while optimizing delivery');
 assert.notDeepEqual(buf,readFileSync(path('forsaken-warlock-premium.webp')));
 assert.notDeepEqual(buf,readFileSync(path('gnome-mage-library-p17.webp')));
 assert.notDeepEqual(buf,readFileSync(path('tauren-shaman-storm-p16.webp')));
 const sigil=read('forsaken-rogue-roof-sigil-p18.svg');
 assert.ok(sigil.includes('<title>Clé des Toits du Silence'));
 assert.ok(sigil.includes('</svg>')&&!sigil.includes('<image '));
 assert.ok(statSync(path('forsaken-rogue-roof-sigil-p18.svg')).size<7000);
 assert.ok(!html.includes('data:image/webp;base64,'));
});

test('P18 exact saved Forsaken Rogue only; other combinations preserve their own worlds and all data',()=>{
 const h=harness();h.api.apply(base);
 assert.equal(h.root.dataset.binchRogueRoofs,'true');
 assert.equal(h.root.dataset.brRace,'forsaken');
 assert.equal(h.root.dataset.brClass,'rogue');
 for(const k of ['binchShaaby','binchForsaken','binchStorm','binchMageLibrary'])
  assert.equal(h.root.dataset[k],'false');
 for(const p of [
  {...base,classe:'Démoniste'},
  {...base,race:'Gnome'},
  {...base,race:'Tauren',classe:'Druide'},
  {...base,race:'Tauren',classe:'Chaman'},
  {...base,race:'Gnome',classe:'Mage'},
  {...base,onboarded:false},{}
 ]){
  h.api.apply(p);assert.equal(h.root.dataset.binchRogueRoofs,'false',JSON.stringify(p));
 }
 h.api.apply({...base,classe:'Démoniste'});
 assert.equal(h.root.dataset.binchForsaken,'true','warlock necropolis remains exclusive');
 h.api.apply(base);
 assert.equal(h.writes.length,0,'visual compositor never writes profile storage');
 assert.equal(base.data.level,38);assert.equal(base.guild.rank,'Membre');
 assert.equal(base.important,'preserve');assert.deepEqual(base.checks,[true,false]);
});

test('P18 real active character card, iPhone, profession layers and unsaved reforge',()=>{
 assert.ok(html.includes('./forsaken-rogue-rooftops-p18.css?v=001'));
 assert.ok(html.includes('./visual-identity-compositor.js?v=010'));
 for(const marker of [
  '#page-hub.binch-adventure-ready #binch-adventure-home .binch-character-card',
  'data-binch-rogue-roofs="true"','data-br-class="rogue"',
  'url("./forsaken-rogue-rooftops-p18.webp")',
  'url("./forsaken-rogue-roof-sigil-p18.svg")',
  'data-binch-rogue-roofs-preview="true"',
  'data-binch-preview="rogue-roofs"',
  '#onboarding:has(#race-choices [data-race="MortVivant"].selected):has(#class-choices [data-classe="Voleur"].selected)',
  '#app nav.nav','binch-priority-guard','binch-route',
  'content:var(--br-job-glyph)','content:var(--br-second-glyph)'
 ])assert.ok(css.includes(marker),'missing live component: '+marker);
 assert.ok(compositor.includes("root.dataset.binchRogueRoofs=String(Boolean(input?.onboarded&&c.profile.race==='MortVivant'&&c.profile.classe==='Voleur'))"));
 assert.ok(compositor.includes("preview.dataset.binchRogueRoofsPreview=String(c.profile.race==='MortVivant'&&c.profile.classe==='Voleur')"));
 assert.ok(compositor.includes("?'rogue-roofs'"));
 const h=harness();const c=h.api.compose({race:'MortVivant',classe:'Voleur',jobs:['Dépeçage','Travail du cuir']});
 assert.equal(c.signature,'Mort-vivant · Voleur · Dépeçage / Travail du cuir');
 assert.equal(h.writes.length,0);
 assert.ok(!css.includes('https://')&&!css.includes('@import'));
});

test('P18 mobile/desktop layout avoids three-row tabs, protects level and supports reduced FX',()=>{
 for(const marker of [
  '@media(max-width:760px)','@media(max-width:390px)',
  'min-height:clamp(608px,151vw,748px)',
  'flex-direction:column!important',
  '.binch-level strong','min-height:44px',
  '@media(min-width:761px)','overflow-x:auto!important',
  'scroll-snap-type:x proximity',
  ':focus-visible','prefers-reduced-motion:reduce',
  'data-binch-detail="lite"','forced-colors:active'
 ])assert.ok(css.includes(marker),'missing P18 accessibility/responsiveness: '+marker);
});

test('P18 gallery: five read-only original sanctuaries and functional Rogue deep link',()=>{
 assert.match(gallery,/<title>La Binch Renaissance — Cinq sanctuaires premium<\/title>/);
 for(const id of ['tauren','forsaken','storm','mage','rogue'])
  assert.ok(gallery.includes('data-pick="'+id+'"'),'gallery missing '+id);
 assert.ok(gallery.includes("rogue:{mark:'Les toits interdits"));
 assert.ok(gallery.includes("art:'./forsaken-rogue-rooftops-p18.webp'"));
 assert.ok(gallery.includes("tags:['Mort-vivant','Voleur','Dépeçage','Travail du cuir']"));
 assert.ok(gallery.includes("select(chosen==='rogue'?'rogue'"));
 assert.ok(gallery.includes('./index.html'));
 assert.ok(!gallery.includes('localStorage')&&!gallery.includes('fetch('));
});

test('P18 performance: preload exactly one matching saved flagship and never write',()=>{
 const m=html.match(/<script>(\/\* P15: preload[\s\S]*?)<\/script>/);
 assert.ok(m,'conditional preload missing');
 function loaded(profile){
  const links=[];
  const localStorage={getItem(k){assert.equal(k,'grimoire.hub.v3');return profile?JSON.stringify(profile):null},
   setItem(){throw Error('preload may never write')}};
  const document={head:{append(l){links.push(l)}},
   createElement(k){assert.equal(k,'link');return {}}};
  runInNewContext(m[1],{document,localStorage});
  return links.map(x=>x.href);
 }
 assert.deepEqual(loaded(base),['./forsaken-rogue-rooftops-p18.webp']);
 assert.deepEqual(loaded({...base,classe:'Démoniste'}),['./forsaken-warlock-premium.webp']);
 assert.deepEqual(loaded({...base,race:'Gnome',classe:'Mage'}),['./gnome-mage-library-p17.webp']);
 assert.deepEqual(loaded({...base,race:'Tauren',classe:'Druide'}),['./shaaby-mulgore.webp']);
 assert.deepEqual(loaded({...base,race:'Tauren',classe:'Chaman'}),['./tauren-shaman-storm-p16.webp']);
 assert.deepEqual(loaded({...base,race:'Orc'}),[]);
 assert.deepEqual(loaded({...base,onboarded:false}),[]);
 assert.deepEqual(loaded(null),[]);
});

test('P18 captures use ONLY a synthetic Forsaken Rogue, never published HTML',()=>{
 const fixtures=readFileSync(new URL('./helpers/binch-p14-screenshot-fixtures.mjs',import.meta.url),'utf8');
 assert.ok(fixtures.includes("race:'MortVivant',classe:'Voleur',jobs:['Dépeçage','Travail du cuir']"));
 assert.ok(fixtures.includes("'.p14-preview-'+name+'.html'"));
 assert.ok(!html.includes('.p14-preview-rogue.html'));
});
