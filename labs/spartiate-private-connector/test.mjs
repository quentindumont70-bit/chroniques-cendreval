import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import service from './index.mjs';
const db=new DatabaseSync(':memory:');
db.exec(readFileSync(new URL('./0000_proposals.sql',import.meta.url),'utf8'));
const env={OWNER_EMAIL:'owner@example.invalid',SPARTIATE_DB:{prepare(sql){return {bind(...args){const s=db.prepare(sql);return {first:async()=>s.get(...args),run:async()=>s.run(...args)};}}}}};
async function call(name,args,allowed=true,owner='owner'){
 const req=new Request('https://demo.example.invalid/mcp',{method:'POST',headers:{'oai-authenticated-user-id':owner,'oai-authenticated-user-email':allowed?env.OWNER_EMAIL:'other@example.invalid'},body:JSON.stringify({id:1,method:'tools/call',params:{name,arguments:args}})});
 const out=(await (await service.fetch(req,env)).json()).result;return {...JSON.parse(out.content[0].text),isError:out.isError};
}
const scopes=['programme','performances','recuperation','full_metal_merguez','progression'];
for(const scope of scopes){const r=await call('spartiate_lire',{scope});assert.equal(r.environnement,'fictif');assert.ok(r.rapport);}
assert.equal((await call('spartiate_lire',{scope:'progression'},false)).isError,true);
assert.equal((await call('spartiate_lire',{scope:'photos'})).isError,true);
assert.equal((await call('spartiate_proposer',{kind:'programme',expectedRevision:0,photo:'unexpected'})).isError,true);
for(const [i,kind] of ['seance','programme','coach_technique','coach_recuperation','coach_progression'].entries()){
 const a=await Promise.all([call('spartiate_proposer',{kind,expectedRevision:i*2}),call('spartiate_proposer',{kind,expectedRevision:i*2})]);
 assert.equal(a.filter(x=>x.applicationReelle===false).length,1);
 assert.equal((await call('spartiate_statut',{})).proposition.type,kind.startsWith('coach_')?'coach':kind);
 assert.equal((await call('spartiate_statut',{},true,'owner2')).proposition,null);
 db.prepare('UPDATE proposals SET expires=0').run();
 const expired=await call('spartiate_statut',{});assert.equal(expired.proposition,null);assert.equal(expired.revision,2+i*2);
 assert.equal((await call('spartiate_proposer',{kind,expectedRevision:i*2})).isError,true);
}
console.log('5 lectures, 5 types et thèmes de proposition, séparation des comptes, refus des médias, accès propriétaire et concurrence : OK.');
