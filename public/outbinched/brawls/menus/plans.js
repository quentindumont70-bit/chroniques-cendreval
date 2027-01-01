// Deux plans indicatifs pour le Sentier (M1). Aucun bonus, aucune règle : seulement un ordre de pose.
// outils/contrat.test.mjs les rejoue sur le moteur de play.html. Un plan qui ne gagne plus fait échouer le test.
import {CHEF} from './donnees.js';
import {unites} from './profil.js';
export const VOIES=['Crête','Chaussée','Racines'];
// Une étape : [seconde, figurine, voie].
export const PLANS=[
 {id:'trois',nom:'Tenir les trois voies',resume:'Une figurine par voie dès le départ, puis des renforts.',secondes:27,
  etapes:[[0,'gorlok',1],[0,CHEF.id,0],[0,'kevin',2],[5,'bramm',0],[10,'fizzwick',2],[15,'maribel',1]],
  raisons:['Gorlok attire les coups sur la Chaussée, où arrive le premier gardien.','Ranulf et Kevin sont déjà sur les ailes quand les gardiens suivants se présentent.','Fizzwick frappe de loin sur les Racines. C’est le renfort à ne pas oublier.','La Chaussée et la Crête prises, les renforts suivants y partent de plus près.']},
 {id:'centre',nom:'Le centre d’abord',resume:'Deux poses au départ, puis tout le mana sur les Racines.',secondes:31,
  etapes:[[0,CHEF.id,1],[0,'fizzwick',0],[9,'gorlok',2],[14,'bramm',2]],
  raisons:['Ranulf ouvre la Chaussée pendant que Fizzwick garde la Crête à distance.','Gorlok doit être posé sur les Racines avant le gardien qui y arrive. Garde 3 mana pour lui.','Ce plan n’a besoin ni de relais ni de prendre Ranulf en main.','Ranulf et Fizzwick ne suffisent pas seuls : sans renfort, une voie cède.']}
];
const loin=id=>unites[id].range>60;
/** Le plan avec l'armée du joueur : même rôle et même portée quand une figurine manque, sinon une place libre. */
export function adapter(plan,ids){
 const prevues=plan.etapes.map(e=>e[1]).filter(id=>id!==CHEF.id),libres=ids.filter(id=>!prevues.includes(id)),paquet=[...ids];
 return plan.etapes.map(([t,voulue,voie])=>{
  if(voulue===CHEF.id)return{t,voulue,voie,id:voulue,chef:true,enMain:true};
  let id=voulue;
  if(!ids.includes(voulue)){
   const proches=libres.filter(x=>unites[x].role===unites[voulue].role&&loin(x)===loin(voulue))
    .sort((a,b)=>Math.abs(unites[a].cost-unites[voulue].cost)-Math.abs(unites[b].cost-unites[voulue].cost));
   id=proches[0]??null;if(id)libres.splice(libres.indexOf(id),1)
  }
  // Une carte jouée repart en fin de file et la première de la réserve entre en main.
  const place=id?paquet.indexOf(id):-1,enMain=place>=0&&place<4;
  if(enMain)paquet.push(...paquet.splice(place,1));
  return{t,voulue,voie,id,enMain}
 })
}
export function etatPlan(etapes){
 const vides=etapes.filter(e=>!e.id).length,autres=etapes.filter(e=>e.id&&e.id!==e.voulue).length,loinMain=etapes.filter(e=>e.id&&!e.enMain).length;
 return{vides,autres,loinMain,pret:!vides&&!autres&&!loinMain}
}
/** Où en est la formation : 'pret' (celle que les tests chronomètrent), 'variante' (remplaçants en main à temps, non chronométrée) ou 'arevoir'. */
export const situation=etapes=>{const e=etatPlan(etapes);return e.pret?'pret':e.vides||e.loinMain?'arevoir':'variante'};
const manques=etapes=>{const e=etatPlan(etapes);return 100*(e.vides+e.autres)+e.loinMain};
/** Le moins de gestes possible pour rendre le plan prêt : intégrer une figurine possédée ou échanger deux places. Ne modifie jamais l'armée. */
export function corriger(plan,ids,possedees=ids){
 const utiles=plan.etapes.map(e=>e[1]),essais=[...ids],gestes=[];
 const reste=liste=>PLANS.reduce((n,p)=>n+manques(adapter(p,liste)),0);
 while(gestes.length<8){
  const actuel=manques(adapter(plan,essais));if(!actuel)break;
  let choix=null;
  const juger=(geste,liste)=>{const m=manques(adapter(plan,liste));if(m<actuel){const note=[m,reste(liste)];if(!choix||note[0]<choix.note[0]||note[0]===choix.note[0]&&note[1]<choix.note[1])choix={geste,liste,note}}};
  const absente=utiles.find(id=>id!==CHEF.id&&!essais.includes(id)&&possedees.includes(id));
  if(absente)for(let k=7;k>=0;k--){if(utiles.includes(essais[k]))continue;const l=[...essais];l[k]=absente;juger({type:'integrer',id:absente,place:k,contre:essais[k]},l)}
  else for(let i=7;i>0;i--)for(let k=0;k<i;k++){const l=[...essais];[l[i],l[k]]=[l[k],l[i]];juger({type:'echanger',id:essais[i],depuis:i,place:k,contre:essais[k]},l)}
  if(!choix)break;
  gestes.push(choix.geste);essais.splice(0,8,...choix.liste)
 }
 return{gestes,ids:essais,pret:!manques(adapter(plan,essais))}
}
/** À quoi sert une figurine sur le Sentier, d'après ses vraies valeurs. */
export function usage(id){
 if(id===CHEF.id)return 'Il se pose une seule fois et part toujours de la base. Ouvre une voie avec lui, puis touche son portrait pour le contrôler.';
 const u=unites[id];
 if(u.heal)return 'Pose la figurine derrière un allié déjà engagé. Elle ne soigne que sur sa voie.';
 if(u.taunt)return 'Pose-la en premier sur la voie menacée. Les ennemis à sa portée la visent avant les autres.';
 if(u.role==='tank')return 'Pose-la en premier : elle encaisse pendant que les tireurs frappent derrière.';
 if(u.slow)return 'Elle ralentit le gardien visé. Joue-la derrière un tank.';
 if(u.atkBuffAura)return 'Elle renforce les alliés proches sur sa voie. Seule, elle sert peu.';
 if(u.shield)return 'Son bouclier absorbe les premiers coups. Garde-la derrière un tank.';
 if(loin(id))return u.splash?'Elle frappe de loin et touche les gardiens groupés. Garde-la derrière un allié.':'Elle frappe de loin. Garde-la derrière un allié ou sur une aile encore calme.';
 return u.cost===1?'Rapide et peu chère, mais fragile. Couvre une aile ou réponds à une arrivée isolée.':'Elle se bat au contact. Fais-la suivre un tank.'
}
