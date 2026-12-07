import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext,Script} from 'node:vm';
import * as liveModule from '../big-cthu-beta/tournee-inbox-live.js';
const html=await readFile(new URL('../big-cthu-beta/tournee-complete.html',import.meta.url),'utf8');
const source=html.split('<script type="text/plain" id="tour-source-js">')[1].split('</script>')[0];
function cut(a,b){const x=html.indexOf(a),y=html.indexOf(b,x+a.length);assert.ok(x>=0&&y>x);return html.slice(x,y);}
const core=cut('function createTourneeCommandCore(){','function daysOf(p)');
const dateHelpers=html.match(/^function (?:iso\(d\)|addD\(s,n\)).+$/gm).join('\n');
const routeList=cut('function list(d)','function doneSet(');
const calendarGlobals="const JN=['Dimanche','Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi'],st={get:()=>null},dkey=d=>d;";
const flow=cut('function tqParseLocalRhythm(text)','/* ===== Local text commands');
function fixture(){
 const p={id:'fixture-a',n:'Personne fictive A',j:[1,2,3,4,5,6,0],rm:['2098-12-12']};
 let raw=null,writes=0;
 const els=[];
 function element(type){
  const n={type,children:[],textContent:'',value:'',isConnected:true,append(x){this.children.push(x)},replaceChildren(){this.children=[]}};
  els.push(n);return n;
 }
 const keys={getItem:()=>raw};
 const ctx={liveModule,document:{createElement:element,getElementById:()=>null},window:{},CFG:{ref:null},secureBooted:true,secureKey:{},secureConflictDetected:false,
  SECURE_KEY:'fictif',localStorage:{getItem:()=>'coffre'},secureLastWrittenRecord:'coffre',secureGen:12,P:[p],
  crypto:{randomUUID:()=> 'commande-fictive'},TOUR_STORE:keys,tqWeeks:()=>[],render(){},toast(){},
  tqCommitVaultKey:async(_key,next,old)=>{assert.equal(raw,old);writes++;raw=next;},
  ALL:[0,1,2,3,4,5,6],DT:d=>new Date(d+'T12:00:00Z'),tqOverride:()=>null,suspOf:()=>false,cyk:()=>false,
 };
 runInNewContext(calendarGlobals+dateHelpers+routeList+core+flow.replace("await import(\'./tournee-inbox-live.js\')","liveModule")+";tqRhythmToday=()=> '2098-12-01';this.check={tqParseLocalRhythm,tqPreviewLocalRhythm,tqPreviewLiveRhythm,onDate,list,tourRhythmDisplay};",ctx);
 const out=element('out'),actions=element('actions');
 const preview=()=>{ctx.check.tqPreviewLocalRhythm({day:5,from:'2098-12-07'},out,actions);const [label,save,cancel]=actions.children;const selector=label.children[0];return {selector,save,cancel}};
 return {ctx,out,preview,writes:()=>writes,p};
}
test('consigne française exacte, aucun transfert réseau et script compilable',()=>{
 const f=fixture(),parse=f.ctx.check.tqParseLocalRhythm;
 assert.doesNotThrow(()=>new Script(source));
 assert.doesNotMatch(flow,/fetch\(|XMLHttpRequest|sendBeacon|location\.|clipboard|postMessage/);
 assert.equal(parse('Rythme : vendredi seulement à partir du 11/12/2026').from,'2026-12-11');
 assert.equal(parse('Rythme : vendredi seulement à partir du 11/12/2026 sans confirmation'),null);
});
test('la fiche se choisit sur l’appareil, et seul Confirmer écrit le nouveau rythme daté',async()=>{
 const f=fixture(),{selector,save}=f.preview();
 assert.equal(save.disabled,true);
 selector.value=f.p.id;selector.onchange();
 assert.equal(f.writes(),0);
 assert.match(f.out.textContent,/fictive A/);
 await save.onclick();
 assert.equal(f.writes(),1);
 assert.equal(f.ctx.check.onDate(f.p,'2098-12-01'),true);
 assert.equal(f.ctx.check.onDate(f.p,'2098-12-08'),false);
 assert.equal(f.ctx.check.onDate(f.p,'2098-12-12'),false);
 assert.equal(f.ctx.check.onDate(f.p,'2098-12-19'),true);
});
test('un autre onglet ou l’annulation après aperçu n’écrit rien',async()=>{
 const f=fixture(),a=f.preview();a.selector.value=f.p.id;a.selector.onchange();
 f.ctx.secureGen++;
 await a.save.onclick();
 assert.match(f.out.textContent,/a changé/);assert.equal(f.writes(),0);
 const b=f.preview();b.selector.value=f.p.id;b.selector.onchange();b.cancel.onclick();await b.save.onclick();
 assert.equal(f.writes(),0);
});
test('un contexte de synchronisation ancien ne peut pas enregistrer un rythme local',()=>{
 const f=fixture(),a=f.preview();f.ctx.CFG.ref={};
 a.selector.value=f.p.id;a.selector.onchange();
 assert.equal(a.save.disabled,true);assert.match(f.out.textContent,/local à jour/);
});
test('la sauvegarde complète moderne conserve les règles datées, sans élargir la synchronisation legacy',()=>{
 const full=cut('function validVaultState(state)','async function autoOpenTournee')+
  cut("const PORTABLE_FORMAT=",'function recoveryPatientListEmpty');
 const rules=JSON.stringify({version:1,rules:[{id:'consigne-fictive',target:'fixture-a',from:'2098-12-07',days:[5]}]});
 const state={tidel_Pl:JSON.stringify([{id:'fixture-a'}]),tidel_roster_command_rules_v1:rules};
 const restored=runInNewContext(full+'readPortableVault(JSON.parse(serializePortableVault(state)))',{state});
 assert.equal(restored.tidel_roster_command_rules_v1,rules);
 assert.match(cut('const SYNC_RE=','function syncApply'),/const SYNC_RE=[^\n]+/);
 assert.doesNotMatch(cut('const SYNC_RE=','function syncApply'),/roster_command/);
});
test('le parcours de la page écrit dans le coffre chiffré natif et la sauvegarde se restaure',async()=>{
 const outer = [
  cut('const ORIGINAL_KEY=','const DEVICE_DB='),
  cut('const TOUR_STORE={',"document.getElementById('tour-save-retry').addEventListener"),
  cut('async function tqCommitVaultKey','async function tqSaveWeeks'),
  cut('function validVaultState(state)','async function autoOpenTournee'),
  cut("const PORTABLE_FORMAT=",'function recoveryPatientListEmpty'),
 ].join('\n');
 const make=new Function('localStorage',`
 const doc=tag=>({tag,children:[],textContent:'',value:'',isConnected:true,append(x){this.children.push(x)},replaceChildren(){this.children=[]}});
 const document={getElementById:()=>null,createElement:doc},window={},CFG={ref:null};
 const ALL=[0,1,2,3,4,5,6],DT=d=>new Date(d+'T12:00:00Z');
 let P=[],tqBusy=false;
 const tqWeeks=()=>[],tqOverride=()=>null,suspOf=()=>false,cyk=()=>false,render=()=>{},toast=()=>{};
 ${outer}
 ${calendarGlobals}
 ${dateHelpers}
 ${core}
 ${flow}
 return {
 async open(portable){
  const stored=localStorage.getItem(SECURE_KEY);
  secureSalt=stored?from64(JSON.parse(stored).salt):crypto.getRandomValues(new Uint8Array(16));
  secureKey=await keyFor('exemple fictif uniquement',secureSalt);
  secureLastWrittenRecord=stored;
  secureState=stored?await decryptRecord(stored,'exemple fictif uniquement'):portable?readPortableVault(portable):
   {tidel_Pl:JSON.stringify([{id:'fixture-a',n:'Personne fictive',j:[1,5],rm:['2098-12-12']}])};
  P=JSON.parse(secureState.tidel_Pl);secureBooted=true;
  if(!stored){secureGen++;await ensureVaultSaved()}
 },
 async apply(){
  const out=doc('out'),actions=doc('actions');
  tqPreviewLocalRhythm({day:5,from:'2098-12-07'},out,actions);
  const [label,save]=actions.children,selector=label.children[0];
  selector.value='fixture-a';selector.onchange();
  if(save.disabled)throw Error(out.textContent);
  const before=localStorage.getItem(SECURE_KEY);
  await save.onclick();
  return {before,after:localStorage.getItem(SECURE_KEY),message:out.textContent};
 },
 portable:()=>JSON.parse(serializePortableVault(secureState)),
 shows:d=>onDate(P[0],d)
 };
 `);
 function disk(){const state=new Map();return {getItem:k=>state.get(k)??null,setItem:(k,v)=>state.set(k,v)}}
 const initial=disk(),a=make(initial);await a.open();
 const saved=await a.apply();
 assert.notEqual(saved.before,saved.after,saved.message);
 assert.deepEqual(Object.keys(JSON.parse(saved.after)).sort(),['cipher','iv','salt','v']);
 const reopened=make(initial);await reopened.open();
 const target=make(disk());await target.open(reopened.portable());
 for(const check of [reopened,target]){
  assert.equal(check.shows('2098-12-08'),false);
  assert.equal(check.shows('2098-12-12'),false);
  assert.equal(check.shows('2098-12-19'),true);
 }
});
test('la liste réelle distingue rythme de base, date de début et ajout exceptionnel',async()=>{
 const f=fixture(),{selector,save}=f.preview();
 const {list,tourRhythmDisplay}=f.ctx.check;
 f.p.add=['2098-12-10'];
 selector.value=f.p.id;selector.onchange();
 assert.match(f.out.textContent,/passages exceptionnels restent prévus/);
 assert.equal(f.writes(),0);
 await save.onclick();
 assert.equal(list('2098-12-06').length,1);
 assert.equal(list('2098-12-07').length,0);
 assert.equal(list('2098-12-08').length,0);
 assert.equal(list('2098-12-10').length,1);
 assert.equal(list('2098-12-12').length,0);
 assert.equal(list('2098-12-19').length,1);
 assert.match(tourRhythmDisplay(f.p,'2098-12-06'),/programmé : vendredi à partir du 07\/12\/2098/);
 assert.match(tourRhythmDisplay(f.p,'2098-12-07'),/applicable : vendredi depuis le 07\/12\/2098/);
 assert.match(f.out.textContent,/Rythme enregistré. Planning du/);
 assert.equal(f.p.j.length,7);
 assert.match(html,/Rythme de base \(hors consigne datée\)/);
});
test('consigne réelle signée : aucun effet avant confirmation et aucun rejeu',async()=>{
 const f=fixture(),subtle=crypto.subtle;
 const key=await subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},false,['sign','verify']);
 const now=Date.now(),deviceId='Y'.repeat(32);
 const v={type:liveModule.LIVE_TYPE,id:'Q'.repeat(32),aud:deviceId,iat:now,exp:now+60000,day:5,from:'2098-12-07'};
 v.sig=Buffer.from(await subtle.sign({name:'ECDSA',hash:'SHA-256'},key.privateKey,liveModule.canonicalLiveRhythm(v))).toString('base64url');
 const trust={deviceId,publicKey:key.publicKey,subtle,now};
 const out={isConnected:true,textContent:''},actions={isConnected:true,children:[],append(x){this.children.push(x)},replaceChildren(){this.children=[]}};
 const open=()=>f.ctx.check.tqPreviewLiveRhythm(async()=>v,trust,out,actions);
 f.ctx.secureConflictDetected=true;
 await assert.rejects(open(),/coffre local/);
 f.ctx.secureConflictDetected=false;
 assert.equal(await open(),true);
 let [label,save]=actions.children;
 let selector=label.children[0];
 assert(save.disabled);
 selector.value=f.p.id;selector.onchange();
 assert(!save.disabled);assert.equal(f.writes(),0);
 f.ctx.secureConflictDetected=true;
 await save.onclick();assert.equal(f.writes(),0);
 f.ctx.secureConflictDetected=false;
 await open();
 [label,save]=actions.children;
 selector=label.children[0];selector.value=f.p.id;selector.onchange();
 await save.onclick();assert.equal(f.writes(),1);
 assert.equal(f.ctx.check.list('2098-12-08').length,0);
 await open();
 [label,save]=actions.children;
 selector=label.children[0];selector.value=f.p.id;selector.onchange();
 assert(save.disabled);assert.match(out.textContent,/déjà appliquée/);
});
