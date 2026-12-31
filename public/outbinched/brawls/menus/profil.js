// Lecture seule du profil du moteur. Aucune écriture : ni ici, ni ailleurs dans menus/.
import {UNITES,DEPART,CHEF,RANGS,PRIMES,EMBLEMES,OBJETS,CAUCHEMAR,CONTRATS,DIFFICULTES,REGLES} from './donnees.js';
export const CLE='outbinched.sentier.v1';
export const unites=Object.fromEntries(UNITES.map(u=>[u.id,u])),emblemes=Object.fromEntries(EMBLEMES.map(e=>[e.id,e]));
const a=(o,k)=>Object.prototype.hasOwnProperty.call(o,k),entier=x=>Number.isSafeInteger(x)&&x>=0,objet=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
export const connu=id=>a(unites,id)||id===CHEF.id;
// Formules du moteur, vérifiées par outils/contrat.test.mjs.
export const niveau=x=>Math.floor(.9*x**.62)+1;
export const seuil=n=>Math.ceil((Math.max(0,n-1)/.9)**(1/.62));
export const ratio=n=>1+.6*(1-1/Math.max(1,n)**.059);
export const rang=p=>RANGS.xpThresholdsCumulative.filter(n=>n<=p.xp).length;
export const possede=(p,id)=>a(p.training,id);

export const compagnieNeuve=()=>({schema:1,revision:0,xp:0,gold:0,shards:0,training:Object.fromEntries([...DEPART,CHEF.id].map(id=>[id,0])),army:{leader:CHEF.id,ids:[...DEPART]},presets:Array(10).fill(null),forge:[],equipped:{},wins:{},feats:[],claimed:[],days:{},run:null,latest:null});
const armeeValide=(p,g)=>objet(g)&&g.leader===CHEF.id&&possede(p,g.leader)&&Array.isArray(g.ids)&&g.ids.length===8&&new Set(g.ids).size===8&&g.ids.every(id=>a(unites,id)&&possede(p,id));
function valide(p){
 if(!objet(p)||p.schema!==1||![p.revision,p.gold,p.shards*2,p.xp,p.sequence].every(entier))return false;
 if(!objet(p.training)||!Object.entries(p.training).every(([id,x])=>connu(id)&&entier(x))||!armeeValide(p,p.army))return false;
 if(!Array.isArray(p.presets)||p.presets.length!==10||!p.presets.filter(Boolean).every(g=>armeeValide(p,g)))return false;
 if(!Object.entries(p.paliers||{}).every(([m,l])=>REGLES.some(r=>r.id===m)&&Array.isArray(l)&&l.every(x=>DIFFICULTES.some(d=>d.id===x))))return false;
 if(!objet(p.market)||!Object.entries(p.market).every(([id,n])=>OBJETS.some(o=>o.id===id&&Number.isSafeInteger(n)&&n>0&&n<=o.levels.length))||!objet(p.equipped)||!Array.isArray(p.forge))return false;
 return Object.entries(p.equipped).every(([id,e])=>a(unites,id)&&possede(p,id)&&a(emblemes,e)&&p.forge.includes(e))
}
function ouvrir(texte){
 const e=JSON.parse(texte);if(!objet(e)||!Number.isSafeInteger(e.rev)||!valide(e.p)||!!e.s!==!!e.p.run)return null;
 const n=e.p.run&&REGLES.findIndex(m=>m.id===e.p.run.mission)+1;
 if(e.s&&(!n||!Array.isArray(e.s.deck)||e.s.deck.length!==8||!Array.isArray(e.s.troops)))return null;
 if(e.s&&(e.s.runId!==undefined&&e.s.runId!==null&&e.s.runId!==e.p.run.id||e.s.mission!==undefined&&e.s.mission!==null&&e.s.mission!==e.p.run.mission))return null;
 return{p:e.p,defaites:entier(e.defeats)?e.defeats:0,bataille:n?{mission:n,temps:Number.isFinite(e.s.time)?Math.floor(e.s.time):null}:null}
}
// etat : 'neuf' (rien d'enregistré), 'ok', 'secours' (copie .bak, comme le moteur) ou 'illisible'.
export function lireProfil(stockage){
 let abime=false;
 for(const cle of[CLE,CLE+'.bak']){
  let texte;try{texte=(stockage??localStorage).getItem(cle)}catch{return{etat:'illisible',p:null,bataille:null,defaites:0}}
  if(!texte)continue;
  try{const r=ouvrir(texte);if(r)return{etat:cle===CLE?'ok':'secours',...r}}catch{}
  abime=true
 }
 return abime?{etat:'illisible',p:null,bataille:null,defaites:0}:{etat:'neuf',p:compagnieNeuve(),bataille:null,defaites:0}
}
// Statistiques réelles : base × niveau, puis emblème, puis passif du chef. Même ordre que le moteur.
export function stats(p,id){
 if(id===CHEF.id){const n=niveau(p.training[id]||0),x=ratio(n);return{...CHEF,level:n,hp:CHEF.hp*x,atk:CHEF.atk*x,critChance:0,heal:0}}
 const u=unites[id],n=niveau(p.training[id]??0),x=ratio(n),s={...u,level:n,hp:u.hp*x,atk:u.atk*x,heal:(u.heal||0)*x,critChance:u.critChance||0},e=emblemes[p.equipped[id]];
 if(e)switch(e.stat){case'hpPct':s.hp*=1+e.val;break;case'atkPct':s.atk*=1+e.val;break;case'spdPct':s.spd*=1+e.val;break;case'critAdd':s.critChance+=e.val;break;case'thorns':s.thorns=e.val;break;case'atkSpdPct':s.atkSpd/=1-e.val;break}
 if(u.race===CHEF.effet.race)s.hp*=1+CHEF.effet.val;
 return s
}
export const primes=p=>PRIMES.map((t,i)=>({...t,id:'s'+(i+1),rang:i+1,ouverte:rang(p)>=i+1,recue:(p.claimed||[]).includes('s'+(i+1))}));
export const jourLocal=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
function choisir(graine,liste){let h=2166136261;for(const c of graine)h=Math.imul(h^c.charCodeAt(0),16777619);return liste[(h>>>0)%liste.length]}
export function contrats(p,jour=jourLocal()){
 const reste=[...CONTRATS],j=p.days?.[jour]||{};
 return[1,2,3].map(i=>reste.splice(reste.indexOf(choisir(jour+i,reste)),1)[0]).map(q=>({...q,fait:Math.min(q.target,j.progress?.[q.id]||0),paye:(j.paid||[]).includes(q.id),impossible:q.id==='win_diff'&&!DIFFICULTES.some(d=>d.id==='difficile'||d.id==='cauchemar')}))
}
export const victoires=(p,n)=>p.wins?.['m'+n]||0;
export const faits=(p,n)=>(REGLES[n-1]?.faits||[]).map(f=>({...f,acquis:(p.feats||[]).includes('m'+n+'.'+f.id)}));
// Primes, règle d’origine : chacune se touche une seule fois, multipliée par le palier joué ce jour-là.
export const palier=id=>DIFFICULTES.find(d=>d.id===id);
export const demi=x=>Math.round(x*2)/2;
export const gagnes=(p,n)=>DIFFICULTES.filter(d=>p.paliers?.['m'+n]?.includes(d.id));
export const verrou=(p,n,id)=>{const d=palier(id),b=REGLES[n-1]?.cauchemar;return p&&d.requiresRank>rang(p)?`${d.name} s’ouvre au rang ${d.requiresRank}.`:p&&b&&id==='cauchemar'&&!p.army.ids.includes(b.key)?b.label:''};
export const piste=p=>{const n=p.nightmare||{wins:0,feats:0,noLoss:false};return CAUCHEMAR.map((t,i)=>({...t,ouverte:[n.wins>=1,n.wins>=3,n.feats>0,n.wins>=6,!!n.noLoss][i],recue:(p.claimed||[]).includes(t.id)}))};
// Conseil : bataille en cours, puis première mission non gagnée, puis haut fait manquant.
export function suite(profil){
 if(profil.bataille)return{n:profil.bataille.mission,type:'reprise'};const p=profil.p;if(!p)return{n:1,type:'neuf'};
 const nouvelle=REGLES.findIndex((_,i)=>!victoires(p,i+1))+1;if(nouvelle)return{n:nouvelle,type:'nouvelle'};
 const defi=REGLES.findIndex((_,i)=>faits(p,i+1).some(f=>!f.acquis))+1;if(defi)return{n:defi,type:'defi'};
 for(const d of['difficile','cauchemar','mythique']){const i=REGLES.findIndex((_,i)=>!verrou(p,i+1,d)&&!p.paliers?.['m'+(i+1)]?.includes(d))+1;if(i)return{n:i,type:'palier',palier:d}}
 return{n:REGLES.length,type:'rejouer'}
}
// Succès du jeu d'origine, limités à ceux que la sauvegarde actuelle permet de prouver. Calculés, jamais enregistrés.
export function succes(p){
 const gagnees=REGLES.filter((_,i)=>victoires(p,i+1)).length,recrues=UNITES.filter(u=>possede(p,u.id)).length,r=rang(p);
 return[
  ['Premier Souffle','Remporte ta première bataille.','armees',gagnees,1],
  ['Un Pied dans l’Arène','Recrute ta première figurine.','collection',recrues-DEPART.length,1],
  ['Le Bazar t’Accueille','Achète ton premier emblème à la Forge.','intendance',p.forge.length,1],
  ['Vétéran','Atteins le rang 3.','rang',r,3],
  ['Champion de Campagne','Atteins le rang 7.','rang',r,7],
  ['Éternel','Atteins le rang 13.','rang',r,13],
  ['Rassembleur','Réunis les 27 figurines.','collection',recrues,UNITES.length],
  ['Légende de la Campagne','Gagne les neuf missions.','campagne',gagnees,9,REGLES.length+' missions jouables pour l’instant'],
  ['Âme d’Acier','Gagne une bataille en Cauchemar.','armees',p.nightmare?.wins||0,1],
  ['Le Sans-Défaite','Gagne en Cauchemar sans perdre une figurine.','armees',+!!p.nightmare?.noLoss,1],
  ['Cœur de Cauchemar','Gagne les neuf missions en Cauchemar.','campagne',REGLES.filter((_,i)=>p.paliers?.['m'+(i+1)]?.includes('cauchemar')).length,9]
 ].map(([nom,texte,icone,n,but,attente])=>({nom,texte,icone,fait:Math.min(n,but),but,acquis:n>=but,attente}))
}
