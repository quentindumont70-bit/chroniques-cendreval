/* Spartiate nutrition planner: local, opt-in targets; no medical estimates or automatic menu writes. */
(function(root){
'use strict';
const KEY='big-cthu-spartiate-fuel-v1', B=root.BCKitchen;
function validNumber(x){return x===null||(typeof x==='number'&&Number.isFinite(x)&&x>0&&x<=10000)}
function valid(p){return !!p&&['protein','training','rest','carbs'].every(k=>validNumber(p[k]))&&p.days&&typeof p.days==='object'&&!Array.isArray(p.days)&&Object.entries(p.days).every(([d,v])=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&['training','rest'].includes(v))}
function blank(){return {protein:null,training:null,rest:null,carbs:null,days:{}}}
function read(storage){try{const raw=storage.getItem(KEY);if(raw===null)return {status:'ok',value:blank()};const p=JSON.parse(raw);return valid(p)?{status:'ok',value:p}:{status:'blocked'}}catch{return {status:'blocked'}}}
function compare(p,day,menu){
 const mode=p.days[day]||null,energy=mode?p[mode]:null;
 const targets=[energy,p.protein,null,p.carbs],known=menu.status==='planned'||menu.status==='empty';
 const total=known?menu.total:null;
 return {mode,targets,total,delta:targets.map((x,i)=>x===null||!total?null:x-total[i])};
}
function suggest(p,day,menu,recipes,maxTime=30){
 const c=compare(p,day,menu);
 if(!c.total)return [];
 const gap=c.delta[1],cap=c.delta[3],energy=c.delta[0];
 return recipes.filter(r=>r[3]<=maxTime&&(!menu.entries||!menu.entries.some(e=>e.name===r[1])))
 .map(r=>({id:r[0],name:r[1],time:r[3],macros:r[6].slice(),overCarbs:cap!==null&&r[6][3]>Math.max(0,cap),score:(gap!==null&&gap>0?Math.min(gap,r[6][1])*3-Math.max(0,r[6][1]-gap)*.15:r[6][1]*.2)-(energy!==null&&energy>0?Math.abs(energy-r[6][0])/100:0)}))
 .sort((a,b)=>Number(a.overCarbs)-Number(b.overCarbs)||b.score-a.score||a.time-b.time||a.id.localeCompare(b.id)).slice(0,4);
}
root.BCFuel={KEY,valid,blank,read,compare,suggest};
if(!root.document||!B)return;
function init(){
 const node=root.document.getElementById('sp-fuel');if(!node)return;
 const q=s=>node.querySelector(s), form=q('form'), status=q('[data-fuel-status]'), output=q('[data-fuel-output]'), list=q('[data-fuel-recipes]');
 let state,day,dirty=false;
 function line(t){const e=root.document.createElement('li');e.textContent=t;return e}
 function refresh(){
  day=B.today();state=read(root.localStorage);dirty=false;
  form.querySelectorAll('input,select,button').forEach(e=>e.disabled=state.status!=='ok');
  if(state.status!=='ok'){status.textContent='Préférences illisibles : aucune modification ni réinitialisation automatique.';output.replaceChildren();list.replaceChildren();return}
  const p=state.value;
  for(const k of ['protein','training','rest','carbs'])form.elements[k].value=p[k]===null?'':p[k];
  form.elements.mode.value=p.days[day]||'';status.textContent='Objectifs facultatifs, personnels, sur cet appareil.';
  show(p);
 }
 function show(p){
  const menu=B.read(root.localStorage,day),c=compare(p,day,menu);
  output.replaceChildren();list.replaceChildren();
  output.append(line(c.mode==='training'?'Journée entraînement':c.mode==='rest'?'Journée repos':'Type de journée non renseigné'));
  if(!c.total){output.append(line('Menu absent ou indisponible : pas de calcul du reste. Renseigne le menu dans Kitchen.'));return}
  const units=['kcal','g de protéines','','g de glucides'];
  for(const i of [0,1,3]){
   const x=c.targets[i],v=c.total[i],d=c.delta[i];
   output.append(line(v+' '+units[i]+' prévus'+(x===null?' · aucun objectif': ' / '+x+' · '+(d>=0?Math.round(d*10)/10+' restant(s)':Math.round(-d*10)/10+' au-dessus du repère'))));
  }
  output.append(line('Ce sont des repas planifiés, pas les apports consommés. Les objectifs ne sont ni des obligations ni des plafonds médicaux.'));
  if(c.delta[1]!==null&&c.delta[1]<=0&&c.delta[0]!==null&&c.delta[0]<=0){list.append(line('Objectifs protéines et énergie déjà couverts sur le papier. Aucun ajout proposé automatiquement.'));return}
  for(const r of suggest(p,day,menu,B.recipes,Number(q('[data-fuel-time]').value)||30)){
   const li=line(r.name+' · '+r.time+' min · '+r.macros[1]+' g protéines · '+r.macros[0]+' kcal · '+r.macros[3]+' g glucides'+(r.overCarbs?' · dépasse le repère glucides restant':''));
   list.append(li)
  }
  if(!list.children.length)list.append(line('Aucune suggestion disponible avec ce filtre.'));
 }
 form.addEventListener('input',()=>{dirty=true;status.textContent='Modifications non enregistrées.'});
 form.addEventListener('submit',e=>{
  e.preventDefault();if(state.status!=='ok')return;
  const fresh=read(root.localStorage);if(fresh.status!=='ok'){refresh();return}
  if(B.today()!==day){refresh();status.textContent='La date a changé : vérifie les objectifs et sélectionne à nouveau le type de journée.';return}
  const p={...fresh.value,days:{...fresh.value.days}};
  for(const k of ['protein','training','rest','carbs']){const raw=form.elements[k].value.trim();p[k]=raw===''?null:Number(raw)}
  const mode=form.elements.mode.value;if(mode)p.days[day]=mode;else delete p.days[day];
  if(!valid(p)){status.textContent='Valeurs positives ou champs vides uniquement.';return}
  try{root.localStorage.setItem(KEY,JSON.stringify(p));refresh();status.textContent='Objectifs enregistrés. Menu Kitchen inchangé.'}catch{status.textContent='Enregistrement impossible.'}
 });
 q('[data-fuel-time]').addEventListener('change',()=>{if(state.status==='ok')show(state.value)});
 root.addEventListener('storage',e=>{if((e.key===KEY||e.key===B.KEY||e.key===null)&&!dirty)refresh()});
 root.addEventListener('pageshow',()=>{if(!dirty)refresh()});
 root.document.addEventListener('visibilitychange',()=>{if(!root.document.hidden&&!dirty)refresh()});
 refresh();
}
if(root.document.readyState==='loading')root.document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})(globalThis);
