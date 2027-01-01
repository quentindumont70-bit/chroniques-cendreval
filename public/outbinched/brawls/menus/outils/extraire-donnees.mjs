// node outils/extraire-donnees.mjs : régénère donnees.js depuis le moteur publié.
import {writeFileSync} from 'node:fs';
import {chargerMoteur,chargerCombat} from './moteur.mjs';
// Arrivée des gardiens du Sentier, en secondes de bataille.
function arrivees(){
 const c=chargerCombat(),run=c.launch(c.create(),'m1','2027-01-01').run,s=c.begin(run);
 return run.waves.map(w=>({t:Math.round(c.waveTime(w,s)*10)/10,voie:w.lane,type:w.type}))
}
export function donnees(){
 const m=chargerMoteur(),d=m.data,{passiveLabel,name,race,id}=d.roster.heroes[0];
 const lignes=o=>JSON.stringify(o).replace(/\},\{/g,'},\n{');
 return `// Fichier généré par outils/extraire-donnees.mjs depuis play.html. Ne pas éditer à la main.
export const UNITES=${lignes(d.roster.roster.map(({color,...u})=>({...u,signature:d.kits[u.id].signature})))};
export const DEPART=${JSON.stringify(d.roster.deckOrder)};
export const CHEF=${JSON.stringify({id,name,race,passif:passiveLabel,effet:d.kits[id].passive,...Object.fromEntries(['hp','atk','atkSpd','range','spd'].map(k=>[k,m.codeRanulf[k]]))})};
export const RANGS=${JSON.stringify(d.campaign.progression.campaignRank)};
export const PRIMES=${JSON.stringify(Object.values(d.economy.seasonPass.standard.tiers))};
export const EMBLEMES=${lignes(Object.entries(d.economy.emblems.list).map(([id,e])=>({id,...e})))};
export const CONTRATS=${lignes(d.rotations.dailyQuestPool.quests)};
export const DIFFICULTES=${JSON.stringify(Object.keys(d.roster.difficulties.tiers))};
export const REGLES=${lignes(d.campaign.missions.map(({id,baseShardReward,enemyTotemHp,feats,objectives})=>({id,prime:baseShardReward,totem:enemyTotemHp,faits:feats.map(({label,...f})=>f),but:objectives[0]})))};
export const ARRIVEES_M1=${lignes(arrivees())};
`}
if(process.argv[1]===new URL(import.meta.url).pathname){writeFileSync(new URL('../donnees.js',import.meta.url),donnees());console.log('donnees.js régénéré')}
