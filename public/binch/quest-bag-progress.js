/* La Binch · Cozy Sleeping Bag progression. Reads evidence, never writes game or manual flags. */
(()=>{'use strict';
const horde=['Tauren','Orc','Troll','MortVivant'];
const route=[
 {id:79007,title:'… et cette note que vous avez trouvée',task:'Au sud du camp Taurajo, clique les Restes brûlés dans la tour calcinée (46,35 / 73,89).',inLog:'Rends la note à la ferme d’Alexston, Marche de l’Ouest (37,41 / 50,70). Prends Tort-tue à la Planche à clous toute proche. Zone Alliance : évite les patrouilles.'},
 {id:79192,title:'Tort-tue',task:'Prends le sentier au nord-est de la Retraite de Roche-Soleil (50,90 / 52,30) et suis-le jusqu’à la tente. Rends la quête à la Litière de poche (40,76 / 52,57) : Vieille boîte à outils, 12 places. Prends Décaniller.'},
 {id:79980,title:'Décaniller',task:'Au nord de la tente, grimpe jusqu’au monticule de terre (39,62 / 49,86). Ne saute pas dans la vallée. Rends la quête puis accepte Travail humide.'},
 {id:79974,title:'Travail humide',task:'Au barrage de Formepierre, au nord de Loch Modan, descends sur la corniche côté nord (49,44 / 12,87), pas au fond des Paluns. Clique la figurine sculptée, rends la quête et prends Le poing de l’aigle. Attention aux gardes Alliance.'},
 {id:79975,title:'Le poing de l’aigle',task:'Aborde le mur de Thoradin par les Contreforts de Hautebrande. Grimpe par le chariot et les gravats (87,40 / 49,70), puis suis le haut du mur jusqu’au sac de messager. Rends la quête et prends Ça doit être ici.'},
 {id:79976,title:'Ça doit être ici',task:'À côté du sac de messager, clique la Besace roulée à la hâte pour rendre la quête. Vérifie que le Sac de couchage douillet est bien dans ton inventaire.'}
];
// Zone IDs follow the in-game TomTom format. Coordinates and route stages: WoWForever Atlas.
const quest=id=>'https://www.wowhead.com/forever/fr/quest='+id;
const POINTS={
 79007:{points:[['Accepter · Restes brûlés, Tarides','/way #1413 46.35 73.89','https://wowforever.gg/fr/atlas/?focus=o415106&map=1413&zone=1413']],
        inLog:[['Rendre · Restes brûlés, Marche de l’Ouest','/way #1436 37.41 50.70','https://wowforever.gg/fr/atlas/?focus=o415107&map=1436&zone=1436'],
               ['Accepter Tort-tue · Planche à clous','/way #1436 37.43 50.85','https://wowforever.gg/fr/atlas/?focus=o424010&map=1436&zone=1436']]},
 79192:{points:[['1. Entrée du sentier · Retraite de Roche-Soleil','/way #1442 50.90 52.30',quest(79192)],
                ['2. Rendre · Litière de poche à la tente','/way #1442 40.76 52.57',quest(79192)]]},
 79980:{points:[['Rendre · Monticule de terre au-dessus du camp','/way #1442 39.62 49.86',quest(79980)]]},
 79974:{points:[['Rendre · Figurine sur la corniche du barrage','/way #1432 49.44 12.87',quest(79974)]]},
 79975:{points:[['1. Accès au mur · chariot côté Hautebrande','/way #1424 87.40 49.70',quest(79975)],
                ['2. Rendre · Sac de messager en haut du mur','/way #1417 22.48 24.19',quest(79975)]]},
 79976:{points:[['Rendre · Besace roulée à la hâte','/way #1417 22.47 24.20',quest(79976)]]}
};
function points(step,mode='route'){
 const location=Number.isInteger(step?.id)?POINTS[step.id]:null;
 if(!location)return [];
 if(mode==='active')return location.inLog||location.points;
 return [...location.points,...(mode==='all'?location.inLog||[]:[])];
}
const normalize=s=>String(s??'').trim().normalize('NFC').toLocaleLowerCase('fr');
const validId=value=>typeof value==='number'&&Number.isSafeInteger(value)||typeof value==='string'&&/^\d{1,8}$/.test(value);
function evaluate(profile,last,state){
 if(!horde.includes(profile?.race))return {supported:false};
 const name=normalize(profile.name), realm=normalize(profile.realm);
 const same=!!name&&name===normalize(last?.name)&&(!realm||realm===normalize(last?.realm));
 const done=new Set(same&&Array.isArray(last.questIdList)?last.questIdList.filter(validId).map(Number):[]);
 const log=same&&Array.isArray(last.questLog)&&!!last.questLogAPI&&last.questLogAPI!=='unavailable'?last.questLog:[];
 const steps=route.map(step=>{
  const active=!done.has(step.id)?log.find(q=>q?.id===step.id):null;
  return {...step,state:done.has(step.id)?'turned-in':active?'in-log':'unknown',objectivesReady:active?.complete===true};
 });
 const final=done.has(79976);
 const latest=steps.findLastIndex(step=>step.state==='turned-in');
 const active=state==='recent'?(steps.find(s=>s.state==='in-log')??null):null;
 const next=!final&&latest>=0?steps[latest+1]:null;
 return {supported:true,steps,active,next,final,intermediate:done.has(79192),same,state:same?state:'unknown'};
}
window.BinchBagProgress={evaluate,points};
})();
