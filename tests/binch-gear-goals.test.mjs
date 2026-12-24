import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
function load(name,shared={}){
 const mod={exports:{}};
 new Function('module','globalThis',fs.readFileSync(new URL('../public/binch/'+name+'.js',import.meta.url),'utf8'))(mod,shared);
 return mod.exports;
}
const C=load('gear-transition-core',{BinchPlayIdentity:load('play-identity')});
const G=load('gear-goals',{BINCH_GEAR_TRANSITION:C});
const p=(name='Fictif',realm='Royaume')=>({race:'Humain',classe:'Mage',data:{pseudo:name,realm}}),id=G.identity(p()),entry=(i='one',itemId=100)=>({id:i,name:'Objet fictif '+i,itemId,role:'Ours / Tank',state:'À viser',priority:'Normale',source:'Donjon fictif'});
test('personnage et royaume isolés, doublon par rôle refusé',()=>{const other=G.identity(p('Fictif','Autre'));assert.notEqual(id,other);assert.equal(G.identity(p(' FICTIF ','royaume')),id);let s=G.change(null,id,'add',entry());s=G.change(JSON.stringify(s),other,'add',entry());assert.equal(s.characters[id].length,1);assert.throws(()=>G.change(JSON.stringify(s),id,'add',entry('two')));assert.equal(G.identity(p('Fictif','')),null);});
test('observation strict ID et capture validée, aucune validation du statut',()=>{const capture=C.getCapture(p(),{name:'Fictif',realm:'Royaume',capturedAt:'2025-12-23T12:00Z',queueProfile:['Humain','Mage'],equipment:[{slot:1,id:100}],inventory:[{id:200,count:1,bag:0,slot:1}]});assert.equal(G.observation(entry(),capture),'equipped');assert.equal(G.observation(entry('b',200),capture),'bag');assert.equal(G.observation(entry('c',300),capture),'not-confirmed');assert.equal(G.observation(entry('d',null),capture),'manual');assert.equal(G.observation(entry(),{ok:false}),'unknown');assert.equal(entry().state,'À viser');assert.equal(G.observation(entry('b',200),{...capture,bag:null}),'not-confirmed');});
test('édition et retrait préservent les autres personnages et champs hérités',()=>{const other=G.identity(p('Autre','Royaume'));let s={version:1,extra:true,characters:{[id]:[{...entry(),legacy:1}],[other]:[entry()]}};s=G.change(JSON.stringify(s),id,'edit',{...entry(),state:'Obtenu'});assert.equal(s.extra,true);assert.equal(s.characters[id][0].legacy,1);assert.equal(s.characters[id][0].state,'Obtenu');s=G.change(JSON.stringify(s),id,'delete','one');assert.deepEqual(s.characters[other],[entry()]);});
test('stockage corrompu et concurrent refusé; filtre explicite, priorité',()=>{const m=new Map([['gear sets','same']]),storage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};const raw=G.persist(storage,null,id,'add',entry());assert.throws(()=>G.persist(storage,null,id,'delete','one'));assert.throws(()=>G.parse('broken'));assert.equal(m.get('gear sets'),'same');const rows=[entry(),{...entry('two',200),priority:'Haute'}];assert.equal(G.filter(rows,'Ours / Tank','À viser','donjon',false,{ok:false})[0].id,'two');assert.equal(G.filter(rows,'','','',true,{ok:false}).length,0);assert(G.parse(raw));});
test('backup autorise la clé exacte seulement et version index',()=>{const file=n=>fs.readFileSync(new URL('../public/binch/'+n,import.meta.url),'utf8'),s=file('local-backup.js'),index=file('index.html');assert.match(s,/const EXACT=\[[^\]]*'binch\.gear\.goals\.v1'/);assert.doesNotMatch(s.match(/const PREFIXES=\[[^\]]*\]/)[0],/'binch\.gear\.'|'binch\.gear\.goals/);assert.match(index,/gear-goals\.js\?v=003/);assert.match(index,/local-backup\.js\?v=007/);});
test('les anciennes cibles restent intactes et séparées des deux classes',()=>{
 const pair=encodeURIComponent(JSON.stringify(['fictif','royaume']));
 const past={version:1,characters:{[pair]:[entry()]}};
 const priest=G.identity({...p(),classe:'Prêtre'});
 const next=G.change(JSON.stringify(past),id,'add',entry());
 assert.deepEqual(next.characters[pair],past.characters[pair]);
 assert.equal(next.characters[priest],undefined);
 assert.deepEqual(G.parse(JSON.stringify(next)).characters[id],[entry()]);
});
