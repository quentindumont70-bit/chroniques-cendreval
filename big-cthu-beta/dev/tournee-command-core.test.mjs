import test from "node:test";
import assert from "node:assert/strict";
import {createTourneeCommandCore,createTourneeCommandAdapter} from "./tournee-command-core.mjs";
const core=createTourneeCommandCore();
const today="2026-12-05", patient={id:"fictif-a"}, from="2026-12-07";
const c={id:"test-1",op:"rythme-passages",target:patient.id,from,days:[5],version:0};
test("une règle datée ne modifie ni le passé ni une autre fiche",()=>{
 const before=core.initial(), next=core.prepare(before,c,patient,today);
 assert.equal(core.recurring(next,patient.id,"2026-12-06"),null);
 assert.deepEqual(core.recurring(next,patient.id,from),[5]);
 assert.equal(core.recurring(next,"fictif-b",from),null);
 assert.deepEqual(before,core.initial());
});
test("rejet des changements rétroactifs, cycles, fiches et dates invalides",()=>{
 for(const [command,p,t] of [
  [c,patient,"2026-12-08"],[c,{...patient,cyc:{}},today],
  [c,{id:"fictif-b"},today],[{...c,from:"2026-02-31"},patient,today],
  [{...c,extra:"refusé"},patient,today]
 ]) assert.throws(()=>core.prepare(core.initial(),command,p,t));
});
test("rejeu exact sans écriture ; conflit de version ou d’identifiant refusé",()=>{
 const next=core.prepare(core.initial(),c,patient,today);
 assert.strictEqual(core.prepare(next,c,patient,today),next);
 assert.throws(()=>core.prepare(next,{...c,id:"test-2"},patient,today));
 assert.throws(()=>core.prepare(next,{...c,days:[4]},patient,today));
});
function fixture(){
 const ctx={owner:true,patient,today,state:core.initial(),revision:0};
 const adapter=createTourneeCommandAdapter(core,{
  read:async()=>ctx,
  compareAndWrite:async(revision,state)=>{
   if(revision!==ctx.revision)return false;
   ctx.state=state;ctx.revision++;return true;
  },
 });
 return {ctx,adapter};
}
test("préparer ne publie rien ; confirmation unique ; la réponse ne retourne aucune fiche",async()=>{
 const {ctx,adapter}=fixture();
 assert.deepEqual(await adapter.stage(c),{status:"awaiting-confirmation",version:0,from,days:[5]});
 assert.equal(ctx.state.version,0);
 assert.deepEqual(await adapter.confirm(),{status:"saved",version:1});
 await assert.rejects(adapter.confirm());
});
test("annulation, changement concurrent et session non-titulaire ne modifient rien",async()=>{
 const {ctx,adapter}=fixture();
 await adapter.stage(c);adapter.cancel();await assert.rejects(adapter.confirm());
 await adapter.stage(c);ctx.revision++;await assert.rejects(adapter.confirm());
 ctx.owner=false;await assert.rejects(adapter.stage(c));
 assert.equal(ctx.state.version,0);
});
