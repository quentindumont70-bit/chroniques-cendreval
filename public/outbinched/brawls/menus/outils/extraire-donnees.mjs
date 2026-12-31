// node outils/extraire-donnees.mjs : régénère donnees.js depuis le moteur publié.
import {writeFileSync} from 'node:fs';
import {chargerMoteur} from './moteur.mjs';
export function donnees(){
 const m=chargerMoteur(),d=m.data,{passiveLabel,name,race,id}=d.roster.heroes[0];
 const lignes=o=>JSON.stringify(o).replace(/\},\{/g,'},\n{');
 return `// Fichier généré par outils/extraire-donnees.mjs depuis play.html. Ne pas éditer à la main.
export const UNITES=${lignes(d.roster.roster.map(({color,...u})=>({...u,signature:d.kits[u.id].signature})))};
export const DEPART=${JSON.stringify(d.roster.deckOrder)};
export const CHEF=${JSON.stringify({id,name,race,passif:passiveLabel,effet:d.kits[id].passive,...Object.fromEntries(['hp','atk','atkSpd','range','spd'].map(k=>[k,m.codeRanulf[k]]))})};
export const RANGS=${JSON.stringify(d.campaign.progression.campaignRank)};
export const PRIMES=${JSON.stringify(Object.values(d.economy.seasonPass.standard.tiers))};
export const CAUCHEMAR=${lignes(d.economy.seasonPass.hardcore.tiers)};
export const EMBLEMES=${lignes(Object.entries(d.economy.emblems.list).map(([id,e])=>({id,...e})))};
export const OBJETS=${lignes(Object.entries(d.economy.bazaar.items).map(([id,o])=>({id,...o})))};
export const CONTRATS=${lignes(d.rotations.dailyQuestPool.quests)};
export const DIFFICULTES=${lignes(Object.entries(d.roster.difficulties.tiers).map(([id,t])=>({id,...t})))};
export const REGLES=${lignes(d.campaign.missions.map(({id,baseShardReward,enemyTotemHp,feats,objectives,nightmareRequirement:n,difficultyCap:c})=>({id,prime:baseShardReward,totem:enemyTotemHp,faits:feats.map(({label,...f})=>f),but:objectives[0],...(n&&{cauchemar:n}),...(c&&{plafond:c})})))};
`}
if(process.argv[1]===new URL(import.meta.url).pathname){writeFileSync(new URL('../donnees.js',import.meta.url),donnees());console.log('donnees.js régénéré')}
