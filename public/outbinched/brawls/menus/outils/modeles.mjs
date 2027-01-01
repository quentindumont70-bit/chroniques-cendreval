// Charge les figurines sculptées du Sentier (m1/) sans navigateur, pour dater les portraits par la forme réelle de chaque modèle.
import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';import vm from 'node:vm';
import {UNITES,CHEF} from '../donnees.js';
import {chargerMoteur} from './moteur.mjs';
export const SCRIPTS=['moteur3d.js','sculptures.js','figurines.js'];
/** La pose et l'angle des portraits : les mêmes pour tous. La pose de repos du jeu, arme et accessoires en vue. */
export const POSE={t:.6,marche:.9,va:0},ANGLE=.4;
/** Les figurines sculptées que le joueur peut avoir : Ranulf et les unités du catalogue, jamais les ennemis. */
export const jouables=ids=>[CHEF.id,...UNITES.map(u=>u.id)].filter(id=>ids.includes(id));
export function fiches(){const M=chargerMoteur();return JSON.parse(JSON.stringify({...M.units,...M.heroes}))}
export function empreintes(){
 const f={};f.window=f;vm.createContext(f);
 for(const s of SCRIPTS)vm.runInContext(readFileSync(new URL('../../m1/'+s,import.meta.url),'utf8'),f);
 const {Lot}=f.M1_3D,{Pile,dessinerFigurine}=f.M1_FIG;f.M1_FIG.fiches(fiches());
 return Object.fromEntries(jouables([...f.M1_SCULPT.ids]).map(id=>{
  const lot=new Lot(),m=new Pile(lot),h=createHash('sha256');
  // Arrondi au millième : deux versions de Node donnent la même empreinte.
  const noter=(nom,t)=>h.update(nom+':'+Array.from(t,x=>Math.round(x*1000)||0).join()+';');
  m.push().ry(ANGLE);dessinerFigurine(m,id,POSE,{camp:0,drap:false,socle:false});m.pop();
  lot.d.forEach((d,i)=>noter('forme'+i,d.a.subarray(0,d.n*16)));
  for(const x of lot.f.slice(0,lot.nf)){noter('os',x.os);for(const[k,v]of Object.entries(x.modele))if(ArrayBuffer.isView(v)||Array.isArray(v))noter(k,v)}
  return[id,h.digest('hex').slice(0,10)]
 }))
}
