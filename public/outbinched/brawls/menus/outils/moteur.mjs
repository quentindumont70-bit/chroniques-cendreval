// Charge les règles réelles de play.html (sans le toucher) pour en extraire les données et vérifier le contrat.
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
export const PLAY=new URL('../../play.html',import.meta.url);
export function chargerMoteur(stockage={getItem:()=>null}){
 const html=readFileSync(PLAY,'utf8'),debut=html.indexOf('const data='),fin=html.indexOf('// Smooth the walkable spine once.');
 if(debut<0||fin<0)throw Error('play.html a changé de structure : revoir outils/moteur.mjs');
 const prendre=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);if(i<0||j<0)throw Error('Repère absent : '+a);return html.slice(i,j)};
 const code=html.slice(debut,fin)
  +prendre('function useItem(','function nearby(')
  +prendre('function chief(p,','function closeRun(')
  +"const keyName='outbinched.sentier.v1';"
  +prendre('const initSave=','const save=readSave()')
  +';({data,units,heroes,missions,ranks,seals,create,validate,level,threshold,ratio,rank,profile,chief,passes,daily,transact,launch,useItem,items,readSave,codeRanulf:ranulf.stats})';
 return {...vm.runInNewContext(code,{structuredClone,localStorage:stockage,Date,pullEnemy(){},challengeEnemy(){},linkAlly(){}}),html}
}
