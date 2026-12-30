import { assertPublicCacheParity } from './helpers/tournee-public-cache.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext,Script} from 'node:vm';

const read=name=>readFile(new URL('../big-cthu-beta/'+name,import.meta.url),'utf8');
async function source(){
 const html=await read('tournee-complete.html');
 const js=html.split('<script type="text/plain" id="tour-source-js">')[1]?.split('</script>')[0];
 assert.ok(js,'code de tournée disponible');
 return {html,js};
}
const section=(js,start,end)=>{
 const i=js.indexOf(start),j=js.indexOf(end,i+start.length);
 assert.ok(i>=0&&j>i,'source métier trouvable : '+start);
 return js.slice(i,j);
};
test('V267 : Nouveau patient accessible avant recherche, indépendamment des filtres',async()=>{
 const {js}=await source();
 const code=section(js,'function viewPat(){','function psortOf(){');
 const ctx={q:'',flt:'all',FL:[['all','Tous']],esc:s=>s,patList:()=>'<div id="fictive-patients">Fictif</div>',render(){}};
 runInNewContext(code+'this.view=viewPat;',ctx,{timeout:1000});
 for(const [q,flt]of [['','all'],['filtre fictif','all'],['','tj'],['filtre fictif','res']]){
  ctx.q=q;ctx.flt=flt;
  const html=ctx.view();
  assert.match(html,/class="tq-patient-create-button"/);
  assert.match(html,/onclick="editP\(\)"/);
  assert.match(html,/＋ Nouveau patient/);
  assert.ok(html.indexOf('tq-patient-create-button')<html.indexOf('type="search"'),'bouton visible avant le champ de recherche');
 }
 assert.doesNotMatch(code,/\bEDIT\b/,'création non bloquée par le mode édition');
});
test('V267 : créer ouvre le formulaire complet existant, jamais une copie de base',async()=>{
 const {js}=await source();
 const code=section(js,'function editP(id){','function edForm(){');
 let called=0;
 const ctx={P:[],day:'2026-11-25',Date,JSON,DT:value=>new Date(value+'T12:00:00'),DR:null,edForm(){called++}};
 runInNewContext(code+'this.create=editP;',ctx,{timeout:1000});
 ctx.create();
 assert.equal(called,1);
 assert.equal(ctx.DR.n,'');
 assert.equal(ctx.DR.deb,'2026-11-25');
 assert.equal(ctx.DR._new,true);
 assert.equal(ctx.DR.h,'');
});
test('V393 : boutons Horaire et Alphabétique visibles, modes historiques accessibles',async()=>{
 const {js}=await source(),code=section(js,'function sortRow(){','function tqPatientTile(');
 for(const [mode,hour,az] of [['hour',true,false],['az',false,true],['za',false,false],['manual',false,false]]){
  const ctx={psortOf:()=>mode};
  runInNewContext(code+'this.make=sortRow;',ctx,{timeout:1000});
  const html=ctx.make();
  assert.match(html,/tq-patient-sort-btn/);
  assert.match(html,/Horaire/);
  assert.match(html,/Alphabétique/);
  assert.match(html,/aria-label="Ordre de consultation"/);
  assert.ok(html.includes('aria-pressed="'+hour+'" onclick="psortSet(\'hour\')"'));
  assert.ok(html.includes('aria-pressed="'+az+'" onclick="psortSet(\'az\')"'));
  for(const key of ['hour','az','za','manual','age_asc','age_desc'])assert.ok(html.includes('value="'+key+'"'));
  assert.doesNotMatch(html,/disabled|pointer-events:none|opacity:0/);
  assert.doesNotMatch(code,/\bEDIT\b|\bflt\b|\bq\b/);
 }
});
test('V393 : tri explicite sans toucher aux fiches, mode manuel disponible',async()=>{
 const {js}=await source(),code=section(js,'function sortRow(){','function tqPatientTile(');
 for(const mode of ['hour','az','za','manual']){
  const ctx={psortOf:()=>mode};
  runInNewContext(code+'this.make=sortRow;',ctx,{timeout:1000});
  const html=ctx.make();
  assert.ok(html.includes("psortSet('hour')"));
  assert.ok(html.includes("psortSet('az')"));
  assert.ok(html.includes('value="manual"'));
  assert.doesNotMatch(code,/TOUR_STORE|localStorage|indexedDB|fetch\s*\(/);
 }
 const setter=section(js,'function psortSet(v){','function ageDays(');
 assert.doesNotMatch(setter,/st\.set|TOUR_STORE|localStorage|indexedDB|fetch\s*\(/);
});
test('V267 : contrastes explicites des boutons normaux et sélectionnés, sur tous les thèmes',async()=>{
 const css=await read('tournee-v267-patients.css');
 assert.match(css,/\.tq-patient-sort-btn\s*\{[^}]*background:var\(--card\)!important;color:var\(--ink\)!important/);
 assert.match(css,/\.tq-patient-sort-btn\.is-active\s*\{[^}]*background:var\(--acc\)!important;color:var\(--acc-ink\)!important/);
 assert.match(css,/opacity:1!important/);
 assert.match(css,/min-height:48px/);
 assert.match(css,/\.tq-patient-create-button\s*\{[^}]*min-height:54px/);
 assert.match(css,/focus-visible/);
 assert.match(css,/@media\(max-width:360px\)/);
 assert.doesNotMatch(css,/@import|url\(|https?:\/\//);
});
test('V267 : création dédiée n exige pas le mode édition pour pouvoir ouvrir la fiche',async()=>{
 const {js}=await source(),pat=section(js,'function viewPat(){','function psortOf(){');
 const sort=section(js,'function sortRow(){','function tqPatientTile(');
 assert.match(pat,/onclick="editP\(\)"/);
 assert.doesNotMatch(sort,/Nouveau patient/,'pas de double bouton de création dans la ligne du tri');
 assert.match(js,/async function edSave\(\)/);
 assert.match(js,/if\(DR\._new&&!DR\.deb\)/);
 assert.match(js,/function edEveryDay\(\)/);
});
test('V267 : styles sans interaction avec le coffre, code JS valide',async()=>{
 const {html,js}=await source(),css=await read('tournee-v267-patients.css');
 assert.doesNotThrow(()=>new Script(js));
 assert.match(html,/<link rel="stylesheet" href="\.\/tournee-v267-patients\.css">/);
 assert.match(html,/function writeEncryptedVaultRecord\(record\)/);
 assert.match(js,/function cfgSave\(msg\)/);
 assert.doesNotMatch(css,/localStorage|indexedDB|fetch\s*\(|WebSocket|tidel_Pl/);
});
test('V267 : cache public, tests historiques et feuille de route à jour',async()=>{
 const [sw,control,pkg,plan]=await Promise.all([
  read('sw.js'),read('tournee-controle-iphone.html'),
  readFile(new URL('../package.json',import.meta.url),'utf8'),
  readFile(new URL('../docs/tournee-pro/PLAN-DE-LANCEMENT.md',import.meta.url),'utf8')
 ]);
 assert.match(sw,/'\.\/tournee-v267-patients\.css'/);
 assertPublicCacheParity(sw,control);
 assert.match(pkg,/tests\/tournee-v267-patient-actions\.test\.mjs/);
 assert.match(plan,/Golipette V267/);
});
