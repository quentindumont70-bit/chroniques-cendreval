import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../big-cthu-beta/tournee-complete.html',import.meta.url),'utf8');
const quickSource=readFileSync(new URL('../big-cthu-beta/tournee-quick-core.js',import.meta.url),'utf8');
function runSuite(source,quickSource,assert){
 const tests=[];
 function check(name,fn){fn();tests.push(name);}
 const names=['DT','cyk','onDate','list','esc','mkPer','iso','addD','suspOf','remPreviewDays','remPreviewRows','remPreviewMarkup','remPreviewOpen'];
 function declaration(name){
  const at=source.indexOf('function '+name+'(');
  if(at<0)throw Error(name);
  return source.slice(at).split(/\n(?:function |\/\*|const |let |async function |\$\()/)[0].split('\n\n')[0];
 }
 const core={exports:{}};new Function('module',quickSource)(core);
 const selected={a:'2027-01-11',z:'2027-01-17'};
 const P=[
  {id:'cycle',n:'Patient test 1',h:'09:00',cyc:{a:'2027-01-04',ch:[1,3],gr:[1,5]},a:'ADRESSE_PRIVEE',soins:'NOTE_PRIVEE',access:'CODE_PRIVE'},
  {id:'first',n:'<script>test</script>',h:'07:00',only:['2027-01-11'],routeFirst:true,ordos:['DOCUMENT_PRIVE']},
  {id:'except',n:'Patient test 2',h:'10:00',j:[],add:['2027-01-13']},
  {id:'ended',n:'PATIENT_SORTI',h:'08:00',fin:'2027-01-10'},
  {id:'future',n:'PATIENT_HORS_FENETRE',h:'08:00',deb:'2027-01-18'},
  {id:'susp',n:'PATIENT_SUSPENDU',h:'08:00',susp:[selected]},
  {id:'removed',n:'PATIENT_RETIRE',h:'08:00',j:[1],rm:['2027-01-11']},
  {id:'dated',n:'Patient test 3',h:'08:00',j:[0]}
 ];
 let malformed=false,reads=[];
 const st={get:(k,d)=>k==='ord_2027-01-11'?['cycle','first']:d};
 const api=new Function('P','st','TQ','tqWeeks','tourCommandReadRules','hxGet','absSet','tqOverride','tourCommandDays',
  'const ALL=[0,1,2,3,4,5,6];const dkey=x=>x;\n'+names.map(declaration).join('\n')+'\nreturn {remPreviewDays,remPreviewRows,remPreviewMarkup};'
 )(P,st,core.exports,()=>{if(malformed)throw Error('exceptions');},()=>{},date=>{reads.push(date);return date==='2027-01-11'?{cycle:'09:45'}:{};},date=>date==='2027-01-13'?['except']:[],()=>null,p=>p.id==='dated'?[2]:null);
 let days;
 check('Semaine du 11 au 17 incluse sans consulter les jours voisins',()=>{days=api.remPreviewRows(selected);assert(days.length===7&&days[0].date===selected.a&&days[6].date===selected.z);assert(reads.join()===days.map(x=>x.date).join());});
 check('Cycle Granocytes et ordre réel avec premier passage épinglé',()=>{assert(days[0].rows[0].time==='07:00');assert(days[0].rows[1].cycle==='gr');assert(days[4].rows[0].cycle==='gr');});
 check('Horaires modifiés, absence et exception conservés',()=>{assert(days[0].rows[1].time==='09:45'&&days[0].rows[1].changed);assert(days[2].rows[0].extra&&days[2].rows[0].absent);});
 check('Rythme daté, arrêt, suspension et retrait réellement respectés',()=>{assert(days[1].rows[0].name==='Patient test 3');assert(!JSON.stringify(days).includes('PATIENT_'));});
 check('Aucune fiche, coordonnées ou note dans le modèle projeté',()=>{const out=JSON.stringify(days);for(const field of ['ADRESSE_PRIVEE','NOTE_PRIVEE','CODE_PRIVE','DOCUMENT_PRIVE','"id":'])assert(!out.includes(field));});
 check('Dates invalides et périodes de plus de sept jours refusées',()=>{assert(api.remPreviewDays({a:'2027-02-29',z:'2027-03-03'})===null);assert(api.remPreviewDays({a:selected.a,z:'2027-01-18'})===null);assert(api.remPreviewDays({a:selected.z,z:selected.a})===null);});
 check('Les données affichées sont échappées ; aucune action patient',()=>{const html=api.remPreviewMarkup(days);assert(html.includes('&lt;script&gt;')&&!html.includes('<script>'));assert(!html.includes('onclick')&&!html.includes('href='));});
 check('Exceptions illisibles : l’aperçu s’arrête au lieu d’inventer le planning',()=>{malformed=true;let failed=false;try{api.remPreviewRows(selected)}catch(_){failed=true}assert(failed);});
 check('Une semaine peut traverser le changement d’année sans déborder',()=>{const cross=api.remPreviewDays({a:'2026-12-28',z:'2027-01-03'});assert(cross.length===7&&cross[3]==='2026-12-31'&&cross[4]==='2027-01-01'&&cross[6]==='2027-01-03');});
 return tests;
}
test('Aperçu de passation : calendrier, données minimales et lecture seule',()=>assert.equal(runSuite(source,quickSource,assert.ok).length,9));
