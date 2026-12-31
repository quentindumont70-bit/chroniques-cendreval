// Profil entièrement fictif, au format du moteur. Sert aux tests et aux captures.
import {chargerMoteur} from './moteur.mjs';
export function profilFictif(jour='2026-12-31'){
 const p=JSON.parse(JSON.stringify(chargerMoteur().create()));
 Object.assign(p,{revision:41,sequence:23,xp:431,gold:265,shards:142.5,forge:['em_iron','em_flame'],equipped:{gorlok:'em_iron',cinderpocket:'em_flame'},wins:{m1:6,m2:3,m3:1},feats:['m1.clean','m1.fast','m2.clean','m3.fast'],claimed:['s1','s2']});
 Object.assign(p.training,{kevin:34,bramm:21,gorlok:48,fizzwick:17,maribel:26,willow:19,marrow:12,cinderpocket:9,ossuar:6,yuna:11,thornbark:3,sevan_leader:22});
 p.army.ids=['kevin','gorlok','maribel','yuna','bramm','willow','marrow','cinderpocket'];
 p.presets[0]={leader:'sevan_leader',ids:[...p.army.ids]};p.presets[1]={leader:'sevan_leader',ids:['thornbark','gorlok','ossuar','bramm','maribel','willow','marrow','kevin']};p.presets[3]={leader:'sevan_leader',ids:['kevin','fizzwick','yuna','cinderpocket','kevin','willow','marrow','maribel'].map((x,i)=>i===4?'gorlok':x)};
 p.days[jour]={progress:{win_any:1,win_two:1,win_hero:1,deploy_ten:7,kill_twenty:14,feat_any:1,win_diff:0,crit_five:3},paid:['win_any','win_hero','feat_any']};
 p.latest={id:23,mission:'m3',mode:'campaign',won:true,first:true,seconds:48.6,bonus:true,fresh:['En moins de 55 secondes'],pending:[],gold:45,shards:80,xp:25,training:{gorlok:2,kevin:3,maribel:1,yuna:2,sevan_leader:1},kills:9,lost:2,health:171};
 return{p,s:null,rev:41,defeats:4,sound:true}
}
