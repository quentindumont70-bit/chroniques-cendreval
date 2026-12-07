
const SCOPES=Object.freeze(['programme','performances','recuperation','full_metal_merguez','progression']);
const NAMES=Object.freeze({wheel:'Roue abdominale',dip:'Dips',row:'Tractions australiennes',press:'Développé au sol',mil:'Développé militaire',lat:'Élévations latérales',push:'Pompes serrées',bar:'Rowing barre',one:'Rowing unilatéral',fly:'Oiseau',curl:'Curl biceps',hammer:'Curl marteau',squat:'Squats',bulg:'Squats bulgares',rdl:'Soulevé de terre roumain',calf:'Mollets unilatéraux',knee:'Relevés de genoux',plank:'Gainage',lunge:'Fentes arrière',bridge:'Pont fessier',crunch:'Crunch inversé',side:'Gainage latéral',pull:'Tractions verticales',ell:'Elliptique',merguez:'Full Metal Merguez',farm:'Marche du fermier',dead:'Soulevé de terre',front:'Front squat',goblet:'Goblet squat',pushup:'Pompes classiques'});
const GROUPS=['Jambes','Dos','Pectoraux','Épaules','Bras','Gainage','Corps entier','Autre'];
const TIMED=['plank','side','ell','farm'];
const dateOK=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d+'T12:00:00Z'))&&new Date(d+'T12:00:00Z').toISOString().slice(0,10)===d;
const num=(v,a,b)=>typeof v==='number'&&Number.isFinite(v)&&v>=a&&v<=b;
const int=(v,a,b)=>Number.isInteger(v)&&num(v,a,b);
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const norm=x=>String(x).trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const known=x=>typeof x==='string'?Object.keys(NAMES).find(k=>norm(NAMES[k])===norm(x)):undefined;
const rowLimit=3000;
function numeric(v){return typeof v==='number'||typeof v==='string'&&/^\d+(?:\.\d+)?$/.test(v.trim())?Number(v):NaN}
function project(input,options){
 if(!obj(input)||!obj(options)||!Array.isArray(options.scopes)||options.scopes.some(s=>!SCOPES.includes(s))||new Set(options.scopes).size!==options.scopes.length)throw Error('Périmètres invalides');
 const {from,to,now}=options;
 if(![from,to,now].every(dateOK)||from>to||to>now||(Date.parse(to)-Date.parse(from))/86400000>27)throw Error('Période maximale : 28 jours, sans date future');
 const selected=new Set(options.scopes),range=d=>dateOK(d)&&d>=from&&d<=to;
 const reports={},unavailable=[],omitted={};
 function scope(s,source,mapper){
  if(!selected.has(s))return;
  if(source===null||source===undefined){unavailable.push(s);return}
  const out=mapper(source);if(out===null){unavailable.push(s);return}reports[s]=out;
 }
 function forceRows(raw){
  if(!Array.isArray(raw)||raw.length>rowLimit)return null;
  let skipped=0;const releves=[];
  for(const r of raw){
   if(!obj(r)||!range(r.date))continue;
   const k=known(r.exercise),weight=numeric(r.weight),reps=numeric(r.reps),count=numeric(r.count);
   if(!k||k==='merguez'||!GROUPS.includes(r.group)||!num(weight,0,1000)||!int(reps,1,1000)||!int(count,1,20)){skipped++;continue}
   releves.push({jour:r.date,exercice:NAMES[k],groupe:r.group,charge_kg:weight,series:count,repetitions_par_serie:reps});
  }
  return {releves,skipped};
 }
 // Never forward user-entered names, IDs, notes, pictures, raw backup or arbitrary objects.
 scope('programme',input.programme,p=>{
  if(!obj(p)||!int(p.week,1,12)||!Array.isArray(p.templates)||p.templates.length>100)return null;
  const personnalisees=[];let skipped=0;
  for(const t of p.templates){
   if(!obj(t)||t.archived!==false)continue;
   if(!Array.isArray(t.rows)||!t.rows.length||t.rows.length>12||!t.rows.every(r=>obj(r)&&Object.hasOwn(NAMES,r.key)&&int(r.sets,1,10)&&int(r.target,1,TIMED.includes(r.key)?3600:r.key==='merguez'?20:100))||new Set(t.rows.map(r=>r.key)).size!==t.rows.length){skipped++;continue}
   personnalisees.push({nom:'Modèle '+(personnalisees.length+1),mouvements:t.rows.map(r=>({exercice:NAMES[r.key],series:r.sets,objectif:r.target,unite:TIMED.includes(r.key)?'secondes':r.key==='merguez'?'cycles':'repetitions'}))});
  }
  omitted.programme=skipped;return {cycle:'Renaissance',semaine:p.week,personnalisees};
 });
 const f=selected.has('performances')||selected.has('progression')?forceRows(input.performances):null;
 if(selected.has('performances')){if(!f)unavailable.push('performances');else{reports.performances={releves:f.releves};omitted.performances=f.skipped}}
 scope('recuperation',input.recuperation,r=>{
  if(!obj(r)||!obj(r.days)||Object.keys(r.days).length>rowLimit)return null;
  let skipped=0;const bilans=[];
  for(const [jour,b] of Object.entries(r.days)){if(!range(jour))continue;if(!obj(b)||![b.sleep,b.energy,b.sore].every(v=>int(v,1,5))){skipped++;continue}bilans.push({jour,sommeil_sur_5:b.sleep,energie_sur_5:b.energy,courbatures_sur_5:b.sore})}
  omitted.recuperation=skipped;
  // No pain answers, free-text notes or measurements from the photo database in this prototype.
  return {bilans,mensurations:'non raccordees'};
 });
 scope('full_metal_merguez',input.full_metal_merguez,rows=>{
  if(!Array.isArray(rows)||rows.length>rowLimit)return null;
  const journal=[];let skipped=0;for(const r of rows){if(!obj(r)||!range(r.date))continue;if(!num(r.weight,0,300)||!int(r.cycles,1,20)||!int(r.sets,1,10)||!['clean','rough'].includes(r.quality)||![0,2,3].includes(r.rir)){skipped++;continue}journal.push({jour:r.date,charge_kg:r.weight,cycles_par_serie:r.cycles,series:r.sets,qualite_declaree:r.quality,reserve_declaree:r.rir})}
  omitted.full_metal_merguez=skipped;return {journal};
 });
 if(selected.has('progression')){
  if(!f)unavailable.push('progression');else reports.progression={statistiques:{jours_avec_series:new Set(f.releves.map(r=>r.jour)).size,series:f.releves.reduce((a,r)=>a+r.series,0)},talents:'non raccordes',hauts_faits:'non raccordes'};
 }
 return {version:1,mode:'apercu_local_non_transmis',periode:{du:from,au:to},perimetres:[...selected],rapports:reports,indisponibles:unavailable,entrees_ecartees:omitted};
}
export {SCOPES,project};
